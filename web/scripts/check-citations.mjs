/**
 * Checks that every citation in /content/nodes is real and resolvable.
 *
 *   node scripts/check-citations.mjs            # structural checks + network
 *   node scripts/check-citations.mjs --offline  # structural checks only
 *   node scripts/check-citations.mjs --fast     # skip hosts that ask a crawl-delay
 *   node scripts/check-citations.mjs --identity # stored titles against arXiv's own
 *
 * CLAUDE.md §4: "Citations are real, resolvable links. No invented references."
 * A generated node's citations are the single most likely thing in it to be
 * fabricated, and the failure is invisible — a plausible arXiv id for a paper
 * that does not exist reads exactly like a real one.
 *
 * TWO KINDS OF CHECK, AND WHY BOTH
 *
 * Structural checks need no network and catch the commonest fabrication shape:
 * a `ref` and a `url` that disagree, or an arXiv id whose date could not exist.
 * They are cheap, deterministic, and run anywhere.
 *
 * The network check is the only one that answers the actual question. It is
 * also the one that cannot run everywhere: a sandbox with a restrictive egress
 * policy cannot reach arxiv.org at all.
 *
 * WHICH IS WHY IT NEVER REPORTS WORK IT DID NOT DO. If the network is
 * unreachable it says so and exits 2; `--offline` and `--fast` say in the
 * success line itself what they left unresolved. A checker that reports success
 * because it could not check is worse than no checker: it converts "nobody
 * looked" into "someone looked and it was fine".
 *
 * THIS IS THE SLOW HALF OF ADR-0020, AND TODAY IT IS ALL OF IT. Every citation
 * in the corpus is an arxiv.org url, and arxiv.org asks fifteen seconds between
 * requests — so a full sweep of 485 papers is a two-hour job, which is why this
 * runs weekly from links.yml rather than on a pull request. `--fast` is what a
 * pull request would use, and today it checks nothing at all and says so.
 *
 * AND A THIRD QUESTION, ASKED ON ITS OWN (#558). Resolving answers "does this
 * URL load", which a real-but-wrong paper passes — and that is the defect every
 * verification batch has found most. `--identity` asks whether the paper at the
 * id is the one the node names, by comparing each stored title with the title
 * arXiv's export API gives that id. It is a third check in the same weekly job,
 * never a pull-request gate; ADR-0020's addendum says why.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  byUrl,
  crawlDelays,
  everyFailureWasSilent,
  hostOf,
  partitionByDelay,
  politeFetch,
  pool,
  starGroupDelay,
  THROTTLED,
  skippedNotice,
  unreachableHosts,
  verifiedCount,
} from './fetch-pool.mjs';

const ROOT = resolve(process.cwd(), '..');
const NODES_DIR = join(ROOT, 'content/nodes');

const OFFLINE = process.argv.includes('--offline');
const FAST = process.argv.includes('--fast');
const IDENTITY = process.argv.includes('--identity');

/** arXiv ids are YYMM.NNNNN (or the pre-2007 `archive/YYMMNNN` form). */
const ARXIV_REF = /^arXiv:(\d{4})\.(\d{4,5})(v\d+)?$/;
const ARXIV_OLD = /^arXiv:([a-z-]+(\.[A-Z]{2})?\/\d{7})$/;

export function readCitations() {
  return readdirSync(NODES_DIR)
    .filter((f) => f.endsWith('.json'))
    .flatMap((file) => {
      const node = JSON.parse(readFileSync(join(NODES_DIR, file), 'utf8'));
      return node.citations.map((c) => ({ ...c, node: node.id }));
    });
}

/**
 * Checks that do not need the network.
 *
 * @returns {string[]} one message per problem
 */
export function structuralProblems(citations, today = new Date()) {
  const problems = [];
  const seen = new Map();

  for (const c of citations) {
    const where = `${c.node} → ${c.ref}`;

    if (!c.url.startsWith('https://')) {
      problems.push(`${where}: url is not https`);
    }

    const m = ARXIV_REF.exec(c.ref);
    if (m) {
      const [, yymm, num] = m;
      const year = 2000 + Number(yymm.slice(0, 2));
      const month = Number(yymm.slice(2));

      // A fabricated id usually looks right and dates wrong. Month 00 or 13
      // cannot exist, and a paper cannot be published after today.
      if (month < 1 || month > 12) {
        problems.push(`${where}: arXiv month ${month} does not exist`);
      } else if (new Date(year, month - 1, 1) > today) {
        problems.push(`${where}: arXiv id is dated in the future (${year}-${String(month).padStart(2, '0')})`);
      }

      // The ref and the url have to name the same paper. When a model invents a
      // citation it frequently invents them independently.
      const expected = `${yymm}.${num}`;
      if (!c.url.includes(expected)) {
        problems.push(`${where}: url does not contain the arXiv id ${expected} — ${c.url}`);
      }
    } else if (!ARXIV_OLD.test(c.ref) && c.url.includes('arxiv.org')) {
      problems.push(`${where}: arxiv.org url with a ref that is not an arXiv id`);
    }

    // The same paper cited under two different urls is a sign one was invented.
    const prior = seen.get(c.ref);
    if (prior && prior !== c.url) {
      problems.push(`${where}: cited elsewhere as ${prior}, here as ${c.url}`);
    }
    seen.set(c.ref, c.url);
  }

  return problems;
}

async function resolves(url) {
  // HEAD first: arXiv answers it and it costs nothing. Some hosts refuse HEAD,
  // so a 405 falls through to a ranged GET rather than being read as dead.
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await politeFetch(url, {
        method,
        redirect: 'follow',
        headers: method === 'GET' ? { Range: 'bytes=0-0' } : {},
        signal: AbortSignal.timeout(20_000),
      });
      if (res.status === 405 || res.status === 501) continue;
      // Still throttled after the retries (#408). arxiv.org holds every url in
      // this corpus and the sweep is a two-hour job, so it is the run most
      // exposed to a host saying "not now" — and reporting that as a retracted
      // paper is the mistake this file's own note calls the expensive one.
      if (THROTTLED.has(res.status)) return { ok: false, status: res.status, throttled: true };
      return { ok: res.ok, status: res.status };
    } catch (err) {
      return { ok: false, status: 0, error: err instanceof Error ? err.message : String(err) };
    }
  }
  return { ok: false, status: 0, error: 'HEAD and GET both refused' };
}

/*
 * ── IDENTITY (#558) ──────────────────────────────────────────────────────────
 *
 * Is the paper at this id the paper this node names? The export API answers
 * with the title arXiv holds for each id, a batch of ids to a request, so the
 * whole corpus is twenty requests where the sweep above is 485.
 *
 * NETWORK ONLY, AND NEVER ON A PULL REQUEST (ADR-0020's addendum). Like the
 * sweep it reaches a third party, which is the reason a gate fails for causes
 * the pull request cannot fix — and arXiv is exactly the host an authoring
 * sandbox cannot reach. Everything below takes an injected fetch and sleep, so
 * the tests prove the batching, the spacing and the exit codes offline.
 */

/** The export API, which answers in Atom: one `<entry>` per paper. */
export const ARXIV_API = 'https://export.arxiv.org/api/query';

/**
 * Ids per request, at most (#576). #558 sent a hundred, and its first real run,
 * links run 46116024529, lost 310 citations to that: a ~97-paper answer from a
 * slow export API overran the timeout, and one timeout cost every paper in its
 * request. A quarter of the ids is a quarter of the answer, for twenty requests
 * where there were five — about a minute of spacing.
 */
export const ARXIV_BATCH = 25;

/**
 * Seconds between requests, as a FLOOR: the API manual asks clients to "play
 * nice and incorporate a 3 second delay". The host's robots.txt is read too, as
 * ADR-0020 requires, and a longer `Crawl-delay` there wins; nothing lowers this.
 */
export const ARXIV_GAP_SECONDS = 3;

/** Named, so arXiv can see whose script this is and where to say so. */
export const USER_AGENT =
  'the-infinity check:citations --identity (+https://github.com/opendroid/the-infinity)';

/** A title that is not exact, but at least this similar, warns rather than fails. */
export const WARN_AT = 0.9;

/**
 * Tries at a batch whose answer holds none of its papers. An empty page is the
 * API's known flaky answer — other clients retry it — and three of them in a
 * row is the service, not a verdict on a batch of titles.
 */
const EMPTY_TRIES = 3;

/** How many results a title search reads for an exact match. */
const SEARCH_RESULTS = 25;

/**
 * Per attempt (#576). #558 allowed 30 s for a hundred-paper answer, and the
 * first real run overran it. This is double, for an answer a quarter of that
 * size: the margin is both changes together. An attempt that overruns even this
 * is asked again and then split (`lookUp`) rather than costing every paper in
 * it the check.
 */
export const TIMEOUT_MS = 60_000;

/**
 * Seconds a batch waits before its one retry, ON TOP OF the gap (#576). The
 * request it retries met a service that could not answer it, and three seconds
 * later is too soon to expect that to have changed.
 */
export const RETRY_BACKOFF_SECONDS = 10;

/**
 * The whole identity run, from its start (#579). links.yml gives the step
 * `timeout-minutes: 20`, and GitHub killing it leaves an empty log, because the
 * report prints only after the last lookup. Nothing else bounds the run: when
 * arXiv answers nothing every batch splits to single papers, ~1,900 requests,
 * hours at the spacing. So no request starts after this, and every paper not
 * yet asked is reported unchecked instead. It has to fit, TOGETHER WITH ONE
 * IN-FLIGHT TIMEOUT_MS — a request started just before it may run its full
 * minute — under those 20 minutes, with the report still to print: 15 + 1.
 */
export const IDENTITY_DEADLINE_MS = 15 * 60_000;

/** Thrown where a request would start after the deadline, so none does. */
class DeadlineReached extends Error {}

/** Resolves after `ms`, on the global timer — which a test can run instantly. */
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * @typedef {object} Citation
 * @property {string} node
 * @property {string} ref
 * @property {string} title
 * @property {string} url
 */

/**
 * The part of a `fetch` Response this reads, which is all a test's fake must be.
 *
 * @typedef {object} FetchAnswer
 * @property {boolean} ok
 * @property {number} status
 * @property {{ get(name: string): string | null }} [headers]
 * @property {() => Promise<string>} text
 */

/**
 * @typedef {object} IdentityOptions
 * @property {(url: string, init: { headers: Record<string, string>, signal: AbortSignal }) => Promise<FetchAnswer>} [fetchImpl]
 * @property {(ms: number) => Promise<unknown>} [sleep] injected so a test proves
 *   the gap without spending it
 * @property {() => number} [now] the clock the deadline is read on, in ms —
 *   injected so a test reaches it without waiting fifteen minutes
 * @property {number} [deadlineMs] how long the run may start requests for
 * @property {(line: string) => void} [out] stdout, for what does not fail the run
 * @property {(line: string) => void} [err] stderr, for what does
 */

/**
 * The id a ref names, spelled the way the API takes it — `2502.16982`,
 * `2502.16982v3`, `cs/9605103` — or null for a ref that is not an arXiv id.
 *
 * @param {string} ref
 * @returns {string | null}
 */
export function arxivId(ref) {
  const m = ARXIV_REF.exec(ref);
  if (m) return `${m[1]}.${m[2]}${m[3] ?? ''}`;
  return ARXIV_OLD.exec(ref)?.[1] ?? null;
}

/**
 * An id the way it is sent: a pre-2007 subject class dropped — `math.GT/0309136`
 * goes as `math/0309136`, the shape the API manual's own examples use
 * (`cs/9901002v1`) — and any version kept, since a ref that names one means it.
 */
export const asSent = (id) => id.replace(/^([a-z-]+)\.[A-Za-z]{2}\//, '$1/');

/**
 * One paper however it is spelled: as sent, and without a version. An
 * answer's `<id>` is an abs url ending in a version, so a request and its
 * answer meet only here.
 *
 * @param {string} id
 * @returns {string}
 */
export function paperKey(id) {
  return asSent(id).replace(/v\d+$/, '');
}

/**
 * A title reduced to what two honest copies of it share (#558): case,
 * punctuation, Unicode dashes, LaTeX and whitespace are not the title.
 *
 * LATEX FIRST, while a backslash or a dollar still means something. arXiv keeps
 * a title the way its authors typed it — `$k$-means`, `\emph{Attention}`,
 * `Schr\"odinger` — where the corpus stores what a reader sees. Math delimiters
 * go and what they held stays, so `$k$NN` is `kNN`; `\cmd{x}` becomes `x`; an
 * old font switch like `{\em …}` goes; an accent command keeps its letter, and
 * NFKD makes a Unicode accent do the same, so `Schr\"odinger` and `Schrödinger`
 * agree. A backslash left after that is a separator like any other, which is
 * how `$\alpha$` comes to read as "alpha".
 *
 * THEN ANYTHING THAT IS NOT A LETTER OR A DIGIT IS ONE SEPARATOR. That is where
 * every dash goes — hyphen, en, em, minus — and every space, tab, and the line
 * breaks arXiv wraps a long title with. Letters are Unicode letters, not a–z:
 * dropping one this did not recognise could make two different titles equal,
 * which is the permissive direction of the mistake.
 *
 * @param {string} title
 * @returns {string}
 */
export function normalize(title) {
  let s = String(title)
    .replace(/\\([ij])(?![A-Za-z])/g, '$1') // dotless i and j, as in \'{\i}
    .replace(/\\[`'^"~=.]\s*\{?\s*([A-Za-z])\s*\}?/g, '$1') // \"o, \'{e}
    .replace(/\\(?:em|it|bf|sc|rm|tt|sl|sf)(?![A-Za-z])\s*/g, '') // {\em …}
    .replace(/\$/g, ''); // $…$ and $$…$$
  // \cmd{x} → x, innermost first, so \textbf{\emph{x}} unwraps in two passes.
  // Never \cmd{}: `\LaTeX{}` would vanish, and a vanished word is the
  // permissive direction again.
  for (let before = ''; before !== s; ) {
    before = s;
    s = s.replace(/\\[A-Za-z]+\s*\{([^{}]+)\}/g, '$1');
  }
  return s
    .replace(/[{}]/g, '') // BibTeX case protection: {B}ayesian
    .normalize('NFKD') // before lowercasing, which a styled 𝐀 only reaches as A
    .toLowerCase()
    .replace(/\p{M}/gu, '') // the accent NFKD split off: é → e
    .replace(/\p{Cf}/gu, '') // soft hyphen, zero-width space: invisible, so no break
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * How alike two titles are, from 0 to 1 — meant for `normalize`d ones.
 *
 * THE MEASURE IS LEVENSHTEIN SIMILARITY: one minus the edit distance (the
 * fewest single-character insertions, deletions and substitutions that turn one
 * string into the other) divided by the length of the longer string. Over
 * characters rather than words, so "pretraining" against "pre training" costs
 * one edit, and a dropped "BERT:" prefix costs the five characters it was.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function similarity(a, b) {
  const x = [...a];
  const y = [...b];
  const longer = Math.max(x.length, y.length);
  if (longer === 0) return 1;
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= y.length; j += 1) {
      const swap = prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1);
      row.push(Math.min(prev[j] + 1, row[j - 1] + 1, swap));
    }
    prev = row;
  }
  return 1 - prev[y.length] / longer;
}

/**
 * A stored title against arXiv's, decided the way #558 settled it: exact after
 * `normalize` passes; a similarity of WARN_AT or more warns, printed but never
 * red, because a dropped prefix or a hyphen is a person's call to make; anything
 * else fails. So does no title at all — arXiv holding nothing for an id is not
 * a near match to anything.
 *
 * @param {string} stored
 * @param {string | null} arxiv
 * @returns {'pass' | 'warn' | 'fail'}
 */
export function classify(stored, arxiv) {
  const a = normalize(stored);
  const b = arxiv === null ? '' : normalize(arxiv);
  if (a === '' || b === '') return 'fail';
  if (a === b) return 'pass';
  return similarity(a, b) >= WARN_AT ? 'warn' : 'fail';
}

/** A code point from a numeric reference, or U+FFFD for one that cannot be. */
const codePoint = (n) =>
  Number.isInteger(n) && n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : String.fromCodePoint(0xfffd);

export const oneLine = (s) => s.replace(/\s+/g, ' ').trim();

/** XML's five entities and numeric references; `&amp;` last, so `&amp;lt;` stays `&lt;`. */
const decodeXml = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => codePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => codePoint(Number(dec)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

/** Each `<entry>` of an Atom answer, as the text between its tags. */
const ENTRY = /<entry\b[^>]*>([\s\S]*?)<\/entry>/g;

/** The text of the first `<tag>` in an entry, undefined if it has none. */
const textOf = (entry, tag) => new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`).exec(entry)?.[1];

/**
 * The decoded, trimmed text of an entry's first `<tag>`, or null if it has none
 * or it is empty. Exported for fetch-abstracts.mjs (#581), which reads
 * `<summary>` the way this reads `<title>`.
 *
 * @param {string} entry
 * @param {string} tag
 * @returns {string | null}
 */
export function entryText(entry, tag) {
  const raw = textOf(entry, tag);
  return raw === undefined ? null : decodeXml(raw).trim() || null;
}

/**
 * Paper titles from an arXiv Atom answer, keyed by `paperKey`, in the order the
 * answer gives them — relevance, for a search. `read` is what is kept of each
 * entry: its title, unless a caller asks for more (#581).
 *
 * ENTRIES ONLY. The feed carries a `<title>` of its own, the query echoed back,
 * and reading that as a paper's would compare every citation with a sentence
 * about the request. An entry whose `<id>` is not an abs url is arXiv reporting
 * an error, titled "Error" — `feedError` reads those — and is skipped rather
 * than read as a paper by that name. A regex, not an XML parser, because this
 * is all that is read, and an XML dependency would cost more than it is worth:
 * the call ci-workflow.test.ts makes about YAML.
 *
 * @template [T=string | null]
 * @param {string} xml
 * @param {(entry: string) => T} [read]
 * @returns {Map<string, T>} paper → its title, null if it has none
 */
export function parseFeed(xml, read = (entry) => entryText(entry, 'title')) {
  const titles = new Map();
  for (const [, entry] of xml.matchAll(ENTRY)) {
    const abs = /^https?:\/\/arxiv\.org\/abs\/(\S+)$/.exec(textOf(entry, 'id')?.trim() ?? '');
    if (!abs) continue;
    const paper = paperKey(abs[1]);
    if (titles.has(paper)) continue;
    titles.set(paper, read(entry));
  }
  return titles;
}

/**
 * arXiv's own message when an answer is an error, or null when it is not.
 *
 * ONE BAD ID REFUSES THE WHOLE REQUEST. The API manual: "Errors are returned as
 * Atom feeds with a single entry representing the error" — so a malformed id
 * among a hundred returns no paper at all, and its entry is the only thing
 * that says why. The entry's `<id>` sits under `arxiv.org/api/errors`; its
 * `<summary>` is the message, which for an id reads "incorrect id format for
 * 1234.12345" and so names the id to take out.
 *
 * @param {string} xml
 * @returns {string | null}
 */
export function feedError(xml) {
  for (const [, entry] of xml.matchAll(ENTRY)) {
    if (!/arxiv\.org\/api\/errors/.test(textOf(entry, 'id') ?? '')) continue;
    const message = textOf(entry, 'summary') ?? textOf(entry, 'title') ?? '';
    return oneLine(decodeXml(message)) || 'an error entry with no message';
  }
  return null;
}

/**
 * One serial client for the export API. Every request it sends — robots.txt,
 * the lookups and the title searches alike — waits the gap after the one
 * before, and says whose it is.
 *
 * THE HOST'S POLICY IS READ THROUGH IT, before the first query (ADR-0020), so
 * even that request is named and spaced: the first lookup still waits after it.
 *
 * THE GAP WRAPS EACH ATTEMPT, NOT EACH CALL. `politeFetch` retries a 429 or a
 * 503, and a `Retry-After: 0` would otherwise send the retry straight back:
 * spacing the fetch it retries through keeps the gap true of the requests arXiv
 * actually receives.
 *
 * A BACKOFF IS ON TOP OF THE GAP, NEVER INSTEAD OF IT (#576). A caller asking
 * again after a failure passes `backoffMs`, waited before the request; the gap
 * is still waited inside it, so the floor holds for a retry like anything else.
 *
 * NO REQUEST STARTS AT OR AFTER `endsAt` (#579). It is read before every wait
 * and again after it, so a gap or a backoff that crosses it sends nothing; a
 * request already in flight may finish. An answer the deadline stopped carries
 * `deadline`, with its reason as the `error`.
 *
 * An answer is `titles` and `refusal` — arXiv's error message, which may come
 * with a 4xx — or `error`, for the network and the service: no answer, a 5xx,
 * still throttled after retrying. That last one alone carries `throttled`.
 *
 * SHARED WITH fetch-abstracts.mjs (#581), which imports this and `lookUp`
 * rather than copying them, so both scripts batch, space, retry, split and stop
 * the same way. It passes its own `parse` — the default reads titles — and its
 * own `userAgent`, so arXiv sees which script is asking.
 *
 * @param {IdentityOptions & { parse?: (xml: string) => Map<string, unknown>, userAgent?: string }} opts
 * @param {number} endsAt when, on `now`, the run stops starting requests
 * @param {string} late the reason a paper the deadline stopped is unchecked
 */
export function arxivClient(
  { fetchImpl = fetch, sleep = wait, now = Date.now, parse = parseFeed, userAgent = USER_AGENT },
  endsAt,
  late,
) {
  let gapMs = ARXIV_GAP_SECONDS * 1000;
  let sent = 0;
  const inTime = () => {
    if (now() >= endsAt) throw new DeadlineReached(late);
  };
  const spaced = async (url) => {
    inTime();
    if (sent > 0) await sleep(gapMs);
    inTime();
    sent += 1;
    return fetchImpl(url, {
      headers: { 'User-Agent': userAgent },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  };

  const readPolicy = async () => {
    try {
      const res = await spaced(`https://${hostOf(ARXIV_API)}/robots.txt`);
      const seconds = res.ok ? starGroupDelay(await res.text()) : null;
      if (seconds !== null) gapMs = Math.max(gapMs, seconds * 1000);
    } catch {
      // Unread is the same as unstated: the floor holds either way.
    }
  };
  let policy = null;

  return async (url, { backoffMs = 0 } = {}) => {
    policy ??= readPolicy();
    await policy;
    try {
      inTime();
      if (backoffMs > 0) await sleep(backoffMs);
      const res = await politeFetch(url, {}, { fetchImpl: spaced, sleep });
      const refusable = res.status >= 400 && res.status < 500 && !THROTTLED.has(res.status);
      if (res.ok || refusable) {
        const xml = await res.text();
        const refusal = feedError(xml);
        if (res.ok || refusal !== null) return { titles: parse(xml), refusal };
      }
      if (THROTTLED.has(res.status)) {
        return {
          error: `${hostOf(url)} still asked us to slow down after retrying (HTTP ${res.status})`,
          throttled: true,
        };
      }
      return { error: `${hostOf(url)} answered HTTP ${res.status}` };
    } catch (err) {
      if (err instanceof DeadlineReached) return { error: err.message, deadline: true };
      return { error: `could not reach ${hostOf(url)} (${err instanceof Error ? err.message : String(err)})` };
    }
  };
}

/** The ids of `batch` that arXiv's message names, as whole words. */
const namedIn = (message, batch) => {
  const words = new Set(message.split(/[\s,;:]+/).map((w) => w.replace(/\.$/, '')));
  return batch.filter((id) => words.has(id));
};

/**
 * Every paper's title from arXiv, or why there is none (#558).
 *
 * BALANCED BATCHES, at most ARXIV_BATCH each, cut so no two differ by more than
 * one paper: 485 papers go as twenty requests of 24 or 25, not nineteen of 25
 * and one of 10, so no paper starts out in a request of its own unless the
 * corpus is one paper — the one request where "arXiv returned nothing" cannot
 * tell a missing paper from a flaky page. Cut the way ceil(n / ceil(n / 25))
 * used to cut them, 601 papers would go as twenty-four of 25 and one of 1.
 *
 * A REFUSAL NAMES ITS ID, and the batch goes again without it, so one
 * malformed id costs one paper a verdict rather than its batch their check. A
 * refusal that names none of the batch leaves the batch unchecked, quoting
 * arXiv, rather than guessing which id it meant.
 *
 * A REQUEST THAT TIMES OUT OR ERRORS IS ASKED ONCE MORE, after the backoff, and
 * a batch that fails both times is split in half, each half asked the same way
 * (#576). So a slow answer costs a retry rather than a batch its check, and the
 * only paper left unchecked this way is one that failed twice on its own. A
 * split is also how a paper comes to be asked alone after all: one alone that
 * comes back empty is left unchecked, never called missing, for the reason the
 * batches are balanced.
 *
 * WHAT THAT COSTS WHEN NOTHING ANSWERS: every batch splits to single papers,
 * and a batch of s papers is 2(2s − 1) requests. A run that reaches nothing
 * asks about four times per paper where it used to ask once per batch — 1,900
 * requests for 485 papers, over four hours at the spacing — which is why the
 * client stops starting requests at IDENTITY_DEADLINE_MS (#579).
 *
 * NOT A BATCH ARXIV IS THROTTLING. politeFetch has asked three times by the
 * time "slow down" arrives here (#408), and more requests, however small, are
 * the wrong answer to it: that batch is left unchecked, as it always was.
 *
 * `titles` holds whatever the client's `parse` kept of each paper: its title,
 * unless fetch-abstracts.mjs asked for more (#581).
 *
 * @returns {Promise<{ titles: Map<string, unknown>, refused: Map<string, string>, unchecked: Map<string, string> }>}
 */
export async function lookUp(ids, ask) {
  const titles = new Map();
  const refused = new Map();
  const unchecked = new Map();

  /** Asks for `asked` until every id in it has a title or a reason it has none. */
  const settle = async (asked) => {
    let batch = asked;
    let empty = 0;
    let failures = 0;
    let backoffMs = 0;
    const leave = (why) => batch.forEach((id) => unchecked.set(paperKey(id), why));
    while (batch.length > 0) {
      // max_results goes with every id_list: the API stops at ten results
      // unless told otherwise, which would leave the rest of a batch absent.
      const answer = await ask(`${ARXIV_API}?id_list=${batch.join(',')}&start=0&max_results=${batch.length}`, {
        backoffMs,
      });
      backoffMs = 0;
      if (answer.error !== undefined) {
        // Neither a throttled batch nor one the deadline stopped is asked again.
        if (answer.throttled === true || answer.deadline === true) {
          leave(answer.error);
          return;
        }
        failures += 1;
        if (failures === 1) {
          backoffMs = RETRY_BACKOFF_SECONDS * 1000;
          continue;
        }
        if (batch.length === 1) {
          leave(`${answer.error} — asked on its own, twice`);
          return;
        }
        const half = Math.ceil(batch.length / 2);
        await settle(batch.slice(0, half));
        await settle(batch.slice(half));
        return;
      }
      if (answer.refusal !== null) {
        const named = namedIn(answer.refusal, batch);
        if (named.length === 0) {
          leave(`arXiv refused the request — "${answer.refusal}" — and one bad id refuses every paper asked with it`);
          return;
        }
        named.forEach((id) => refused.set(paperKey(id), answer.refusal));
        batch = batch.filter((id) => !named.includes(id));
        continue;
      }
      const papers = batch.map(paperKey);
      if (papers.some((p) => answer.titles.has(p))) {
        papers.forEach((p) => titles.set(p, answer.titles.get(p) ?? null));
        return;
      }
      empty += 1;
      if (empty < EMPTY_TRIES) continue;
      leave(`${EMPTY_TRIES} answers in a row held none of the ${batch.length} paper(s) asked for — the service, not a verdict`);
      return;
    }
  };

  const count = Math.ceil(ids.length / ARXIV_BATCH);
  for (let b = 0; b < count; b += 1) {
    await settle(ids.slice(Math.floor((b * ids.length) / count), Math.floor(((b + 1) * ids.length) / count)));
  }
  return { titles, refused, unchecked };
}

/**
 * The search a failure's candidate comes from: arXiv's title search for the
 * stored title as a phrase, read for an EXACT normalized match. A near match is
 * not a candidate — it is how a sibling paper would get proposed in this one's
 * place, which is the defect this check exists to find. Two papers carrying
 * the very same title are both named, because picking one is a person's call.
 *
 * @returns {Promise<string>} what follows `candidate:` on the failure
 */
async function candidateFor(want, ask) {
  if (want === '') return 'none';
  const phrase = want.split(' ').map(encodeURIComponent).join('+');
  const answer = await ask(
    `${ARXIV_API}?search_query=ti:%22${phrase}%22&start=0&max_results=${SEARCH_RESULTS}`,
  );
  // "none" alone would say a search ran and found nothing. It did not run.
  if (answer.deadline === true) return 'none (the title search was not run — the run deadline came first)';
  if (answer.error !== undefined) return `none (the title search failed: ${answer.error})`;
  if (answer.refusal !== null) return `none (arXiv refused the title search: "${answer.refusal}")`;
  const exact = [...answer.titles]
    .filter(([, title]) => title !== null && normalize(title) === want)
    .map(([paper]) => `arXiv:${paper}`);
  if (exact.length === 0) return 'none';
  return exact.length === 1 ? exact[0] : `${exact.join(' or ')} — ${exact.length} papers carry this exact title`;
}

const byRef = (a, b) => (a.ref < b.ref ? -1 : a.ref > b.ref ? 1 : 0);
const cited = (groups) => groups.reduce((n, g) => n + g.nodes.length, 0);

/**
 * Every citation's stored title against arXiv's own, printed as it goes; the
 * promise resolves to the exit code (#558).
 *
 *   0  every title is arXiv's — some only nearly, and those were printed
 *   1  at least one is not, printed with its nodes, the ref, both titles and a
 *      candidate id, which only an exact title search can supply
 *   2  something could not be checked and nothing failed. No success line:
 *      "nobody looked" must never read as "someone looked and it was fine".
 *
 * @param {Citation[]} citations
 * @param {IdentityOptions} [opts]
 * @returns {Promise<0 | 1 | 2>}
 */
export async function identityCheck(citations, opts = {}) {
  const { out = console.log, err = console.error } = opts;

  // An empty corpus is said out loud, not reported as a pass (#357).
  if (citations.length === 0) {
    out('· no citations in /content/nodes — nothing to check (this is not a pass)');
    return 0;
  }

  // ONE LOOKUP PER PAPER, the way the sweep fetches once per url (#373), and
  // one verdict per ref-and-title, so a paper cited on twelve nodes reports
  // once — unless two nodes disagree about what it is called.
  const groups = new Map();
  const ids = new Map();
  const notArxiv = [];
  for (const c of citations) {
    const id = arxivId(c.ref);
    if (id === null) {
      notArxiv.push(c);
      continue;
    }
    const paper = paperKey(id);
    if (!ids.has(paper)) ids.set(paper, id);
    const key = `${c.ref}\n${c.title}`;
    const group = groups.get(key) ?? { ref: c.ref, title: c.title, paper, nodes: [] };
    group.nodes.push(c.node);
    groups.set(key, group);
  }

  // THE DEADLINE RUNS FROM HERE (#579), and the report below prints however the
  // lookups ended: a paper the deadline stopped is one more unchecked reason.
  const { now = Date.now, deadlineMs = IDENTITY_DEADLINE_MS } = opts;
  const late = `run deadline (${deadlineMs / 60_000} min) reached before this paper was asked`;
  const ask = arxivClient(opts, now() + deadlineMs, late);
  const { titles, refused, unchecked } = await lookUp([...ids.values()].map(asSent), ask);

  const passed = [];
  const warned = [];
  const failed = [];
  const skipped = [];
  for (const g of groups.values()) {
    if (unchecked.has(g.paper)) {
      skipped.push(g);
      continue;
    }
    const arxiv = titles.get(g.paper) ?? null;
    const verdict = refused.has(g.paper) ? 'fail' : classify(g.title, arxiv);
    (verdict === 'pass' ? passed : verdict === 'warn' ? warned : failed).push({ ...g, arxiv });
  }

  for (const g of warned.sort(byRef)) {
    // Floored, not rounded: 0.996 printed as "1.00" would read as an exact match.
    const score = Math.floor(similarity(normalize(g.title), normalize(g.arxiv)) * 100) / 100;
    out(
      `  ~ ${g.ref} — nearly arXiv's title (similarity ${score.toFixed(2)}), so a warning\n` +
        `      node(s): ${g.nodes.join(', ')}\n` +
        `      stored:  ${g.title}\n` +
        `      arXiv:   ${oneLine(g.arxiv)}`,
    );
  }

  // THE COUNT BEFORE THE SEARCHES, which are a request each: a step that runs
  // out of time halfway down this list has still said how long it was.
  if (failed.length > 0) {
    const papers = new Set(failed.map((g) => g.paper)).size;
    err(
      `${cited(failed)} citation(s) on ${papers} paper(s) carry a title arXiv does not give that id. ` +
        `Each, with a candidate from arXiv's title search:`,
    );
  }

  // One search per distinct stored title, however many papers share it.
  const candidates = new Map();
  for (const g of failed.sort(byRef)) {
    const want = normalize(g.title);
    if (!candidates.has(want)) candidates.set(want, await candidateFor(want, ask));
    const arxiv = refused.has(g.paper)
      ? `(none — arXiv refused this id: "${refused.get(g.paper)}")`
      : g.arxiv === null
        ? '(none — arXiv returned no title for this id)'
        : oneLine(g.arxiv);
    err(
      `  ✗ ${g.ref} — the stored title is not arXiv's title for this id\n` +
        `      node(s):   ${g.nodes.join(', ')}\n` +
        `      stored:    ${g.title}\n` +
        `      arXiv:     ${arxiv}\n` +
        `      candidate: ${candidates.get(want)}`,
    );
  }

  if (skipped.length > 0 || notArxiv.length > 0) {
    const reasons = new Map();
    for (const g of skipped) {
      const why = unchecked.get(g.paper);
      reasons.set(why, (reasons.get(why) ?? 0) + g.nodes.length);
    }
    if (notArxiv.length > 0) {
      reasons.set('not an arXiv id, so this check has no title to compare it with', notArxiv.length);
    }
    err(
      `\n${cited(skipped) + notArxiv.length} citation(s) NOT checked for identity:\n` +
        [...reasons].map(([why, n]) => `  ${n} citation(s): ${why}`).join('\n') +
        `\nThat says nothing about whether those titles are right — only that this run could not compare them.`,
    );
  }

  // A WRONG TITLE OUTRANKS AN INCOMPLETE RUN, as a dead page does in the sweep.
  if (failed.length > 0) return 1;
  if (skipped.length > 0 || notArxiv.length > 0) return 2;

  const near = cited(warned);
  out(
    `✓ ${cited(passed) + near} citation(s) across ${titles.size} paper(s) carry arXiv's own title` +
      (near > 0 ? ` — ${near} only nearly, warned above` : ''),
  );
  return 0;
}

async function main() {
  const citations = readCitations();
  const problems = structuralProblems(citations);

  for (const p of problems) console.error(`  ✗ ${p}`);

  if (OFFLINE) {
    if (problems.length > 0) {
      console.error(`\n${problems.length} structural problem(s).`);
      process.exit(1);
    }
    // Deliberately not "all citations valid": nothing here proved any paper
    // exists. Saying otherwise is the failure this script is built to avoid.
    console.log(`✓ ${citations.length} citation(s) structurally consistent — NOT resolved (--offline)`);
    process.exit(0);
  }

  // AFTER --offline, so a run asked to reach nothing still reaches nothing, and
  // instead of the sweep below, which identity does not need. A structural
  // problem stops it first: `npm test` fails on one already, so this should not
  // fire on main, and a ref that is not well formed is not one to look up.
  if (IDENTITY) {
    if (problems.length > 0) {
      console.error(`\n${problems.length} structural problem(s).`);
      process.exit(1);
    }
    // exitCode, not exit(): exit() ends the process with writes to a pipe still
    // queued, and a CI log is a pipe. The end of this report is the list of
    // wrong titles a follow-up applies, so it has to arrive whole.
    process.exitCode = await identityCheck(citations);
    return;
  }

  // ONE FETCH PER PAPER, NOT PER CITATION (#373). 800 citations are 485
  // distinct arXiv URLs — a well-cited paper appears on up to twelve concepts —
  // and the fetch only ever asked whether the URL answers, which does not depend
  // on which node is asking.
  const groups = byUrl(citations);

  // WHAT EACH HOST ASKS FOR, READ FROM THE HOST (ADR-0020). arxiv.org's
  // robots.txt states 15 seconds between requests and, at the top, that
  // "indiscriminate automated downloads from this site are not permitted".
  // A host in this map runs serially with that gap; the rest keep the pool.
  const delays = await crawlDelays([...groups.keys()].map(hostOf));
  const { checking, skipped } = FAST
    ? partitionByDelay([...groups.keys()], delays)
    : { checking: [...groups.keys()], skipped: new Map() };

  if (skipped.size > 0) {
    console.log(skippedNotice(skipped, delays, groups, 'citation'));
  }

  // Nothing left to ask about is not a pass, and on this corpus it is the
  // NORMAL --fast outcome: all 485 papers are on arxiv.org, so skipping the
  // delayed hosts skips everything. Said plainly rather than dressed as a tick.
  if (checking.length === 0) {
    const structural = `${citations.length} citation(s) structurally consistent`;
    console.log(`· ${structural} — NOT resolved, every url is on a host --fast skips`);
    process.exit(0);
  }

  const results = await pool(checking, resolves, { perHost: 4, delays });
  const failed = checking.filter((url) => !results.get(url).ok);

  // An egress proxy that denies a host answers the CONNECT with its own status,
  // so "arxiv.org is blocked here" arrives looking exactly like "this paper was
  // retracted". Told apart by breadth, not by status: a host where EVERY url
  // fails the same way is describing the network, not the content.
  //
  // Getting this backwards is the expensive direction. Reporting a blocked
  // sandbox as nine dead papers invites someone to delete nine real citations.
  //
  // Per host rather than per corpus since #373. This corpus is single-host —
  // all 800 citations are arxiv.org — so the two are the same answer here; the
  // shared helper is what keeps this checker and check:explainers agreeing.
  const dead = unreachableHosts(results);

  if (everyFailureWasSilent(results)) {
    const [{ host, urls }] = dead;
    // DERIVED, NOT ASSERTED (#390). This used to print "Nothing was verified"
    // unconditionally, which is true only while every citation is on one host.
    // Add a citation elsewhere and the sentence becomes false with nothing to
    // catch it — the same shape as the helper above claiming to read successes
    // it never looked at.
    const ok = verifiedCount(results);
    console.error(
      `\nAll ${urls} url(s) on ${host} got no response at all.\n` +
        `That is the network, not the content — an egress policy denying arxiv.org looks the\n` +
        `same as every paper vanishing at once, and only one of those is plausible.\n\n` +
        `${ok === 0 ? 'Nothing was verified' : `Only ${ok} of ${results.size} url(s) were verified`}. ` +
        `Re-run where ${host} is reachable, or use --offline and say\n` +
        `plainly that the corpus is unresolved.`,
    );
    process.exit(2);
  }

  // A host that declined to answer has said nothing about the paper (#408).
  const throttled = failed.filter((url) => results.get(url).throttled === true);
  const gone = failed.filter((url) => results.get(url).throttled !== true);

  for (const url of gone) {
    const r = results.get(url);
    const cites = groups.get(url);
    const detail = r.status === 0 ? `could not reach (${r.error})` : `HTTP ${r.status}`;
    console.error(`  ✗ ${cites[0].ref}: ${detail} — ${url}`);
    console.error(
      `      ${cites.length} node(s): ${cites.slice(0, 6).map((c) => c.node).join(', ')}` +
        `${cites.length > 6 ? `, and ${cites.length - 6} more` : ''}`,
    );
  }

  if (throttled.length > 0) {
    const affected = throttled.reduce((n, url) => n + groups.get(url).length, 0);
    console.error(
      `\n${throttled.length} paper(s) asked us to slow down and were NOT resolved:\n` +
        throttled.map((url) => `  ${url} — HTTP ${results.get(url).status}, after retrying`).join('\n') +
        `\n\nThat is rate limiting, NOT a missing paper. ${affected} citation(s) went unresolved.`,
    );
  }

  if (problems.length > 0 || gone.length > 0) {
    const affected = gone.reduce((n, url) => n + groups.get(url).length, 0);
    console.error(`\n${problems.length} structural, ${gone.length} unresolvable page(s) affecting ${affected} citation(s).`);
    process.exit(1);
  }

  // Nobody asked to skip these, so the sweep is incomplete rather than clean.
  if (throttled.length > 0) process.exit(2);

  // Counts the entries actually reached, not the corpus. A --fast run that
  // printed the corpus size would be claiming the papers it skipped.
  const checked = checking
    .filter((url) => results.get(url).ok)
    .reduce((n, url) => n + groups.get(url).length, 0);
  const unchecked = citations.length - checked;
  console.log(
    `✓ ${checked} citation(s) across ${checking.length} paper(s) resolve` +
      (unchecked > 0 ? ` — ${unchecked} NOT resolved (--fast)` : ''),
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
