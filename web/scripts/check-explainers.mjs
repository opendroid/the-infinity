/**
 * Checks that every `explainers` entry is real, reachable, and attributed to
 * the person who actually made it (ADR-0017).
 *
 *   node scripts/check-explainers.mjs            # structural checks + network
 *   node scripts/check-explainers.mjs --offline  # structural checks only
 *   node scripts/check-explainers.mjs --fast     # skip hosts that ask a crawl-delay
 *   node scripts/check-explainers.mjs --warn-unverified  # exit 0 + a warning when nothing is dead (#591)
 *
 * THIS IS A STRONGER CHECK THAN check:citations, AND THAT IS THE POINT.
 *
 * `check:citations` can only ask whether a URL answers. A retracted paper still
 * answers 200, which is why PLAN.md §8 calls a source that resolves and supports
 * nothing "the most common defect by a wide margin".
 *
 * A video can do better. YouTube's oEmbed endpoint answers 404 for a video that
 * is gone or private, and returns the real title and channel for one that is
 * live — so this compares what the node CLAIMS against what YouTube SAYS. A
 * fabricated video id fails because nothing is there; a real id under someone
 * else's name fails because the names disagree. Neither is catchable by asking
 * whether a URL loads.
 *
 * A `read` entry has no oEmbed, so it is fetched and its page title is compared
 * against the recorded one. That is the same question asked a weaker way: is the
 * thing at this URL the thing this node says is there.
 *
 * Like its neighbour, this NEVER reports success for work it did not do. If
 * every entry failed the same way the network is the explanation, and it says so
 * and exits 2 rather than reporting the corpus as dead.
 *
 * THIS IS THE FAST HALF OF ADR-0020, AND THAT IS NOT LUCK BUT IT IS NOT
 * PERMANENT EITHER. None of the seven hosts the allowlist admits today publishes
 * a crawl-delay, so `--fast` skips nothing and the pull-request gate covers the
 * whole corpus in about two seconds. The flag is here for the first host added
 * that does publish one — it should slow the weekly sweep, not the gate.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { URL } from 'node:url';
import { EXPLAINER_HOSTS, hostOf } from './explainer-hosts.mjs';
import {
  byUrl,
  crawlDelays,
  everyFailureWasSilent,
  partitionByDelay,
  politeFetch,
  pool,
  THROTTLED,
  skippedNotice,
  unreachableHosts,
  verifiedCount,
} from './fetch-pool.mjs';

const ROOT = resolve(process.cwd(), '..');
const NODES_DIR = join(ROOT, 'content/nodes');

const OFFLINE = process.argv.includes('--offline');
const FAST = process.argv.includes('--fast');
const WARN_UNVERIFIED = process.argv.includes('--warn-unverified');

export function readExplainers() {
  return readdirSync(NODES_DIR)
    .filter((f) => f.endsWith('.json'))
    .flatMap((file) => {
      const node = JSON.parse(readFileSync(join(NODES_DIR, file), 'utf8'));
      return (node.explainers ?? []).map((e) => ({ ...e, node: node.id }));
    });
}

/**
 * The video id, or null if the URL is not a shape YouTube serves.
 *
 * Three forms, because all three get pasted: the watch URL, the youtu.be short
 * link, and the embed path. Anything else is rejected rather than guessed at —
 * a URL this cannot parse is one oEmbed cannot check either.
 */
export function videoId(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = hostOf(url);
  if (host === 'youtu.be') return u.pathname.slice(1) || null;
  if (host !== 'youtube.com') return null;
  if (u.pathname === '/watch') return u.searchParams.get('v');
  if (u.pathname.startsWith('/embed/')) return u.pathname.slice('/embed/'.length) || null;
  return null;
}

/** Loose enough to survive punctuation, strict enough that a different video fails. */
const normalise = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[‘’“”]/g, "'")
    .replace(/[^a-z0-9']+/g, ' ')
    .trim();

/**
 * Checks that do not need the network.
 *
 * @returns {string[]} one message per problem
 */
export function structuralProblems(explainers) {
  const problems = [];
  const seen = new Map();

  for (const e of explainers) {
    const where = `${e.node} → ${e.title}`;

    if (!e.url?.startsWith('https://')) {
      problems.push(`${where}: url is not https — ${e.url}`);
      continue;
    }

    let host;
    try {
      host = hostOf(e.url);
    } catch {
      problems.push(`${where}: url does not parse — ${e.url}`);
      continue;
    }

    // Duplicated from validate:content deliberately, off the SAME table, so this
    // script is correct when run on its own. A host it cannot verify is worse
    // than a missing entry: it looks checked and is not.
    const allowed = EXPLAINER_HOSTS[e.kind] ?? [];
    if (!allowed.includes(host)) {
      problems.push(`${where}: kind "${e.kind}" at ${host}, which this cannot verify`);
      continue;
    }

    // Duplicated from the schema for the same reason as the host table: this
    // script has to be right when run on its own, and an entry with no scope is
    // one whose page cannot say what it covers.
    if (e.scope !== 'concept' && e.scope !== 'domain') {
      problems.push(`${where}: scope is "${e.scope}" — must be "concept" or "domain"`);
      continue;
    }

    if (e.kind === 'video' && !videoId(e.url)) {
      problems.push(`${where}: no video id in ${e.url} — oEmbed has nothing to ask about`);
    }

    // The same resource under two different titles or authors means at least one
    // of them was written from memory rather than from the page.
    const prior = seen.get(e.url);
    if (prior && (prior.title !== e.title || prior.author !== e.author)) {
      problems.push(
        `${where}: ${e.url} is also on ${prior.node} as "${prior.title}" by ${prior.author} — ` +
          `the same resource described two ways`,
      );
    } else if (!prior) {
      seen.set(e.url, e);
    }
  }

  return problems;
}

/** The handful of entities that turn up in a page title. */
const unescape = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&(amp|quot|apos|nbsp|ndash|mdash|lsquo|rsquo|ldquo|rdquo);/g, ' ');

/** The page's own <title>, or null if it has none. */
export function titleOf(html) {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? unescape(m[1]) : null;
}

/**
 * What every verifier answers with — and the reason `sortFailures` can sort at
 * all. THE THREE FLAGS ARE NOT INTERCHANGEABLE: `throttled` is a host saying
 * "slow down" (#408) or refusing every request (#577), `unverifiable` is an
 * entry nothing available could check (#493), and neither is a dead link. A
 * verdict carrying only `ok` and `status` is a plain HTTP failure with nothing
 * more to say about it.
 *
 * Written down rather than inferred because the union crosses a function
 * boundary — `verifyVideo` returns `verifyVideoByApi`'s verdict as its own —
 * and an inferred union of object literals stops normalising when it does.
 *
 * @typedef {object} Verdict
 * @property {boolean} ok
 * @property {number} status
 * @property {boolean} [throttled] the host refused to answer, not the page
 * @property {boolean} [unverifiable] nothing to hand could check it
 * @property {boolean} [viaApi] checked against videos.list, not oEmbed
 * @property {string} [error] what is wrong, for a reader of the report
 */

/**
 * Existence AND identity, for a `read`.
 *
 * A GET alone proves only that SOMETHING answers at that URL, which is exactly
 * the weakness of check:citations that ADR-0017 set out not to inherit — a
 * moved post, a domain that changed hands, a 200-serving error page all pass it.
 * So the page's own <title> has to contain the recorded title.
 *
 * Substring rather than equality, because a title carries the site with it:
 * "The Illustrated Transformer – Jay Alammar – Visualizing machine learning one
 * concept at a time." and "11.5. Multi-Head Attention — Dive into Deep Learning
 * 1.0.3 documentation" both have to match what a reader would sensibly write
 * down (ADR-0018).
 *
 * @returns {Promise<Verdict>}
 */
export async function verifyRead(e, opts = {}) {
  let res;
  try {
    res = await politeFetch(e.url, { redirect: 'follow', signal: AbortSignal.timeout(20_000) }, opts);
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : String(err) };
  }
  // A host that is still saying "slow down" after the retries has told us
  // nothing about the page (#408). Marked, not condemned.
  if (THROTTLED.has(res.status)) return { ok: false, status: res.status, throttled: true };
  if (!res.ok) return { ok: false, status: res.status };

  let body;
  try {
    body = await res.text();
  } catch (err) {
    return { ok: false, status: res.status, error: err instanceof Error ? err.message : String(err) };
  }

  const page = titleOf(body);
  if (page === null) {
    return { ok: false, status: res.status, error: 'the page has no <title> to check against' };
  }
  if (!normalise(page).includes(normalise(e.title))) {
    return { ok: false, status: res.status, error: `the page is titled "${page.trim()}"` };
  }
  return { ok: true, status: res.status };
}

/**
 * The same check as oEmbed, through the Data API, for a video that refuses to
 * be embedded (#493).
 *
 * ONE UNIT against the hundred a search costs, and only for entries oEmbed has
 * already refused — so a corpus with none of them makes no calls at all. The
 * key is optional here: without it the entry is reported as UNVERIFIABLE rather
 * than as invented, which is the distinction #408 drew for 429 and this extends
 * to a refusal that is permanent instead of transient.
 *
 * @returns {Promise<Verdict>}
 */
export async function verifyVideoByApi(e, id, key = process.env.YOUTUBE_API_KEY) {
  if (!key) {
    return {
      ok: false,
      status: 401,
      unverifiable: true,
      error: 'embedding disabled, so oEmbed cannot answer — set YOUTUBE_API_KEY to check it against videos.list',
    };
  }

  const url = new URL('https://www.googleapis.com/youtube/v3/videos');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('id', id);
  url.searchParams.set('key', key);

  let body;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (THROTTLED.has(res.status)) return { ok: false, status: res.status, throttled: true };
    if (!res.ok) {
      return { ok: false, status: res.status, unverifiable: true, error: `videos.list answered HTTP ${res.status}` };
    }
    body = await res.json();
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : String(err) };
  }

  // AN EMPTY LIST IS THE DELETION. This is the half a watch-page GET cannot do,
  // and the reason this path is worth an API call at all.
  const snippet = body?.items?.[0]?.snippet;
  if (!snippet) {
    return { ok: false, status: 404, error: 'no such video — deleted, private, or invented (videos.list returned nothing)' };
  }

  const mismatches = [];
  if (normalise(snippet.title) !== normalise(e.title)) mismatches.push(`title is "${snippet.title}"`);
  if (normalise(snippet.channelTitle) !== normalise(e.author)) mismatches.push(`author is "${snippet.channelTitle}"`);
  if (mismatches.length) {
    return { ok: false, status: 200, error: `YouTube says ${mismatches.join(' and ')}` };
  }
  return { ok: true, status: 200, viaApi: true };
}

/**
 * Existence AND attribution, for a `video`.
 *
 * oEmbed 404s for a video that is gone, deleted or private — the states a plain
 * GET of the watch page cannot distinguish, because YouTube serves 200 and an
 * apology for all of them.
 *
 * @returns {Promise<Verdict>}
 */
export async function verifyVideo(e, opts = {}) {
  const target = `https://www.youtube.com/watch?v=${videoId(e.url)}`;
  const api = `https://www.youtube.com/oembed?url=${encodeURIComponent(target)}&format=json`;

  let res;
  try {
    res = await politeFetch(api, { redirect: 'follow', signal: AbortSignal.timeout(20_000) }, opts);
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : String(err) };
  }
  if (res.status === 404) return { ok: false, status: 404, error: 'no such video — deleted, private, or invented' };
  if (THROTTLED.has(res.status)) return { ok: false, status: res.status, throttled: true };

  // A 401 IS THE OWNER REFUSING EMBEDDING, NOT A DEAD VIDEO (#493). We link to
  // explainers and never embed them, so it says nothing about whether a reader
  // can go and watch. Three live Stanford and Northwestern lectures answered
  // `oembed=401, watch=200` on 2026-09-13 and were reported as invented.
  //
  // THE WATCH PAGE CANNOT STAND IN, which is the whole reason this calls an API
  // rather than a URL: YouTube serves 200 and an apology for a deleted video,
  // as the note above verifyVideo already records. videos.list distinguishes
  // them — an empty `items` IS the deletion — and returns title and channel, so
  // the full ADR-0017 guarantee survives rather than degrading to liveness.
  if (res.status === 401) return verifyVideoByApi(e, videoId(e.url));

  if (!res.ok) return { ok: false, status: res.status };

  let body;
  try {
    body = await res.json();
  } catch {
    return { ok: false, status: res.status, error: 'oEmbed did not return JSON' };
  }

  const mismatches = [];
  if (normalise(body.title) !== normalise(e.title)) {
    mismatches.push(`title is "${body.title}"`);
  }
  if (normalise(body.author_name) !== normalise(e.author)) {
    mismatches.push(`author is "${body.author_name}"`);
  }
  if (mismatches.length) {
    return { ok: false, status: res.status, error: `YouTube says ${mismatches.join(' and ')}` };
  }
  return { ok: true, status: res.status };
}

const verify = (e) => (e.kind === 'video' ? verifyVideo(e) : verifyRead(e));

/**
 * Failures, sorted by what they actually tell us (#408).
 *
 * THREE OUTCOMES, NOT TWO. A 429 is neither "verified" nor "gone": the host
 * declined to answer, which is the information a refused connection carries and
 * the opposite of what a 404 carries. Every non-zero status used to land in
 * `real` together, so CI reported a rate-limited Wikipedia page as an
 * unresolvable one affecting eleven concepts — and the fix a reader would draw
 * from that message is to delete eleven working entries.
 *
 * FOUR NOW, AND THE FOURTH IS PERMANENT (#493). `unverifiable` is a video whose
 * owner disabled embedding, checked without a YOUTUBE_API_KEY. Unlike a 429 it
 * will not succeed on a retry — re-running changes nothing — so it is reported
 * separately from throttling, which tells a reader to try again.
 *
 * `real` is what still fails the build. Keeping 404 there is the entire point:
 * this check exists to catch invented references, and a softer version of it is
 * the invented-reference rule quietly stopping.
 */
export function sortFailures(urls, results) {
  const blocked = [];
  const throttled = [];
  const unverifiable = [];
  const real = [];
  for (const url of urls) {
    const r = results.get(url);
    if (!r || r.ok) continue;
    if (r.status === 0) blocked.push(url);
    else if (r.throttled === true) throttled.push(url);
    else if (r.unverifiable === true) unverifiable.push(url);
    else real.push(url);
  }
  return { blocked, throttled, unverifiable, real };
}

const answered403 = (r) => !r.ok && r.status === 403;

/** A page that got no answer to read: no response at all, or still throttled after the retries (#586). */
const neutral = (r) => !r.ok && (r.status === 0 || THROTTLED.has(r.status));

/**
 * Hosts that answered 403 on two pages or more and answered nothing else: a
 * host refusing us, not that many dead pages (#577, #586).
 *
 * The links run of 28 Nov 2026 reported 46 d2l.ai pages as dead, index.html
 * among them, every one HTTP 403 — while each of them loaded for a reader.
 * That is d2l.ai declining GitHub's runners, the case #408 already reads as
 * "unverified" for 429 and 503, and calling it 46 broken references invites
 * someone to delete 134 working entries.
 *
 * BOTH LIMITS ARE THE DECISION, NOT TUNING (Ajay, 28 Nov). One page answering
 * 403 cannot be told from a page that really went away behind one, so a host
 * with a single page is never excused. A host whose other pages answer is
 * plainly talking to us, so its 403s are claims about those pages and stay
 * dead. Only a host that refused two or more requests, and answered no other
 * page, is refusing us rather than the page. A page is one request — one fetch
 * per page (#373) — so the count is pages, which is what the 46 above counts.
 *
 * A PAGE THAT GOT NO ANSWER IS NEUTRAL (Ajay, 6 Dec, #586). No response at all
 * (status 0, a timeout) or a 429/503 that outlasted `politeFetch`'s retries says
 * nothing about the host's opinion of us, so it neither breaks a refusal nor
 * counts toward the two. Without that, one timeout among 45 403s brought back
 * the exact false report #577 fixed. Neutral pages are not in `urls`: they keep
 * their own verdicts, and only the 403s are the refusal.
 *
 * Read after every fetch has finished, because a refusal belongs to the host:
 * no single verdict can see it.
 *
 * @param {Map<string, Verdict>} results url → verdict, one per page fetched
 * @returns {{ host: string, urls: string[], status: number }[]}
 */
export function refusingHosts(results) {
  const byHost = new Map();
  for (const [url, r] of results) {
    const host = hostOf(url);
    const pages = byHost.get(host);
    if (pages) pages.push([url, r]);
    else byHost.set(host, [[url, r]]);
  }

  const refusing = [];
  for (const [host, pages] of byHost) {
    const refused = pages.filter(([, r]) => answered403(r));
    if (refused.length >= 2 && pages.every(([, r]) => answered403(r) || neutral(r))) {
      refusing.push({ host, urls: refused.map(([url]) => url), status: 403 });
    }
  }
  return refusing;
}

/**
 * The verdicts again, with every 403 on a refusing host marked `throttled` —
 * unverified, never dead (#577). A neutral page beside them is not in the
 * refusal and keeps the verdict it came back with (#586). `sortFailures` then files those pages beside
 * 429 and 503, and the exit code follows from that: 2 when nothing else failed,
 * 1 when something really is gone.
 *
 * A new map rather than an edit, so the fetches' own record stays as it came back.
 *
 * @param {Map<string, Verdict>} results url → verdict, one per page fetched
 * @param {{ urls: string[] }[]} refusing from `refusingHosts`
 * @returns {Map<string, Verdict>}
 */
export function markRefusals(results, refusing) {
  const marked = new Map(results);
  for (const { urls } of refusing) {
    for (const url of urls) marked.set(url, { ...results.get(url), throttled: true });
  }
  return marked;
}

/**
 * The one GitHub annotation `--warn-unverified` prints in place of exit 2 (#591).
 *
 * Pages, not entries, because a page is what a host declined; hosts once each,
 * sorted, so the same run reads the same way every Sunday.
 *
 * @param {string[]} urls every page left unverified
 */
export function unverifiedWarning(urls) {
  const hosts = [...new Set(urls.map(hostOf))].sort();
  return `::warning title=explainers unverified::${urls.length} page(s) unverified: ${hosts.join(', ')}`;
}

/**
 * Where a run that checked everything it could, and found nothing dead, ends.
 *
 * EXIT 2 BY DEFAULT, because work was left undone and nobody asked to skip it
 * (#390, #408). `links` passes `--warn-unverified` (Ajay, 6 Dec, #591): d2l.ai
 * refusing GitHub's runners every week made the job red on pages that load for
 * readers, and a failure people learn to ignore is worse than none. So there
 * an unverified page is a warning and a dead one is still red — exit 1 is made
 * before this is ever reached, flag or no flag.
 *
 * @param {string[]} urls every page left unverified
 */
function incomplete(urls) {
  if (!WARN_UNVERIFIED) process.exit(2);
  console.log(unverifiedWarning(urls));
  process.exit(0);
}

async function main() {
  const explainers = readExplainers();
  const problems = structuralProblems(explainers);

  for (const p of problems) console.error(`  ✗ ${p}`);
  if (problems.length > 0) {
    console.error(`\n${problems.length} structural problem(s).`);
    process.exit(1);
  }

  // AN EMPTY CORPUS IS SAID OUT LOUD RATHER THAN REPORTED AS A PASS. This gate
  // shipped before any content used it, so "✓ 0 verified" would have been its
  // normal output — a green line for a check that had nothing to do, which is
  // the exact shape #357 caught this repository writing twice.
  if (explainers.length === 0) {
    console.log('· no explainers in /content/nodes — nothing to verify (this is not a pass)');
    process.exit(0);
  }

  if (OFFLINE) {
    // Not "valid": nothing here proved a single video exists.
    console.log(`✓ ${explainers.length} explainer(s) structurally consistent — NOT verified (--offline)`);
    process.exit(0);
  }

  // ONE FETCH PER PAGE, NOT PER ENTRY (#373). A domain fallback is one URL
  // shared across a whole domain, so 482 entries are 126 pages. Every entry
  // sharing a URL carries the same title and author — structuralProblems
  // rejects any that do not — so one of them stands for all of them.
  const groups = byUrl(explainers);

  // WHAT EACH HOST ASKS FOR, READ FROM THE HOST (ADR-0020) rather than from a
  // table here that would be wrong the day one of them changed its mind — and
  // that would already be wrong about Wikipedia, whose Crawl-delay belongs to a
  // named crawler and not to `*`.
  const delays = await crawlDelays([...groups.keys()].map(hostOf));
  const { checking, skipped } = FAST
    ? partitionByDelay([...groups.keys()], delays)
    : { checking: [...groups.keys()], skipped: new Map() };

  if (skipped.size > 0) {
    console.log(skippedNotice(skipped, delays, groups, 'explainer'));
  }

  if (checking.length === 0) {
    console.log(
      `· ${explainers.length} explainer(s) structurally consistent — NOT verified, ` +
        `every url is on a host --fast skips`,
    );
    process.exit(0);
  }

  const fetched = await pool(checking, (url) => verify(groups.get(url)[0]), { perHost: 4, delays });

  // A HOST REFUSING EVERY PAGE IS READ ONLY NOW, with every answer in (#577):
  // forty-six 403s from one host are one refusal, and no single fetch knew it.
  const refusing = refusingHosts(fetched);
  const results = markRefusals(fetched, refusing);

  const failed = checking.filter((url) => !results.get(url).ok);

  // Which hosts answered nothing, as opposed to which pages are gone. The old
  // version of this asked whether the WHOLE corpus failed identically, which
  // stopped meaning anything once the corpus spanned seven hosts.
  const dead = unreachableHosts(results);
  const { blocked, throttled, unverifiable, real } = sortFailures(failed, results);

  for (const url of real) {
    const r = results.get(url);
    const entries = groups.get(url);
    const detail = r.error ?? `HTTP ${r.status}`;
    console.error(`  ✗ ${url}\n      ${detail}`);
    // Blast radius, because a dead domain fallback is one page and many
    // concepts, and the count is the thing a reader needs first.
    console.error(
      `      ${entries.length} concept(s): ${entries.slice(0, 6).map((e) => e.node).join(', ')}` +
        `${entries.length > 6 ? `, and ${entries.length - 6} more` : ''}`,
    );
  }

  if (dead.length > 0) {
    const affected = blocked.reduce((n, url) => n + groups.get(url).length, 0);
    // BOTH NUMBERS, BECAUSE ONE OF THEM ALONE MISLEADS (#390). Reporting only
    // what went unverified reads as though nothing was; reporting only what
    // passed hides the gap. 126 of 134 pages verified with 8 unreachable is a
    // different situation from 0 of 134, and the exit code is the same for both.
    const ok = verifiedCount(results);
    console.error(
      `\n${dead.length} host(s) answered nothing, which is the network rather than the content:\n` +
        dead.map((d) => `  ${d.host} — ${d.urls} url(s), no response at all`).join('\n') +
        `\n\n${ok} of ${results.size} page(s) verified; ${affected} explainer(s) went unverified.\n` +
        `Re-run where those hosts are reachable — CI is, and an authoring sandbox may not be —\n` +
        `or use --offline and say plainly that they are unverified.`,
    );
    // EXIT 2 EVEN THOUGH MOST OF THE RUN SUCCEEDED, and that is deliberate.
    // Nobody asked to skip these hosts: `--offline` and `--fast` exit 0 because
    // there the skip was requested. An unreachable host leaves work undone, and
    // a check that goes green because it could not look is PLAN.md §8's named
    // failure. A genuine 404 alongside it makes this false, and exit 1 below
    // reports the dead page instead.
    if (everyFailureWasSilent(results)) incomplete(blocked);
  }

  if (throttled.length > 0) {
    // A REFUSING HOST IS NAMED ONCE (#577). Forty-six lines of "HTTP 403" is
    // the shape that read as forty-six dead pages in the first place.
    const refused = new Set(refusing.flatMap((h) => h.urls));
    // A PAGE THAT GOT NO RESPONSE ON A REFUSING HOST IS LISTED HERE (#586).
    // It keeps its own verdict rather than joining the refusal, and the
    // "answered nothing" section above only names a host whose every failure
    // was silent, which a refusing host never is — so without this line the
    // page would be in no section and no count at all.
    const silentOn = (host) => blocked.filter((url) => hostOf(url) === host);
    const declined = [...throttled, ...refusing.flatMap((h) => silentOn(h.host))];
    const affected = declined.reduce((n, url) => n + groups.get(url).length, 0);
    const ok = verifiedCount(results);
    const lines = [
      ...refusing.flatMap((h) => {
        // "all 46" stays the wording when there is nothing else on the host,
        // so the 28 Nov and 6 Dec reports read as they did.
        const pages = [...results.keys()].filter((url) => hostOf(url) === h.host).length;
        const count = pages === h.urls.length ? `all ${pages}` : `${h.urls.length} of ${pages}`;
        return [
          `  ${h.host} refused ${count} requests (HTTP ${h.status}) — unverified, not dead`,
          ...silentOn(h.host).map((url) => `  ${url} — no response, unverified`),
        ];
      }),
      ...throttled
        .filter((url) => !refused.has(url))
        .map((url) => `  ${url} — HTTP ${results.get(url).status}, after retrying`),
    ];
    console.error(
      `\n${declined.length} page(s) were declined by their host and NOT verified:\n` +
        lines.join('\n') +
        `\n\nThat is a host declining to answer, NOT a broken link — nothing here says a page is gone,\n` +
        `so do not remove the entries. ${ok} of ${results.size} page(s) verified; ` +
        `${affected} explainer(s) went unverified.\n` +
        `Re-run; a shared CI address is the usual reason a host declines.`,
    );
  }

  if (unverifiable.length > 0) {
    const affected = unverifiable.reduce((n, url) => n + groups.get(url).length, 0);
    console.error(
      `\n${unverifiable.length} video(s) disable embedding, so oEmbed cannot answer for them:\n` +
        unverifiable.map((url) => `  ${url} — ${results.get(url).error}`).join('\n') +
        `\n\nThat is the owner's embedding setting, NOT a broken link — we link to explainers\n` +
        `and never embed them, so do not remove the entries. ${affected} explainer(s) affected.\n` +
        `Set YOUTUBE_API_KEY and these are checked against videos.list instead, title and\n` +
        `author both, which is what CI does.`,
    );
  }

  // A GENUINE DEAD PAGE OUTRANKS AN INCOMPLETE RUN. Exit 1 is the stronger
  // claim and it is made first: if anything is actually broken, that is what
  // the build should report, with the throttling noted above it.
  if (real.length > 0) {
    const affected = real.reduce((n, url) => n + groups.get(url).length, 0);
    console.error(`\n${real.length} of ${checking.length} page(s) could not be verified, affecting ${affected} explainer(s).`);
    process.exit(1);
  }

  // Nobody asked to skip these, so the run is incomplete rather than green —
  // the same reading #390 gave an unreachable host. An unverifiable video is
  // the same shape: work left undone, and a check that goes green because it
  // could not look is PLAN.md §8's named failure.
  if (throttled.length > 0 || unverifiable.length > 0) incomplete([...blocked, ...throttled, ...unverifiable]);

  // Counted over the pages actually reached. A --fast run that reported the
  // corpus size would be claiming the entries it skipped.
  const reached = checking.flatMap((url) => groups.get(url));
  const videos = reached.filter((e) => e.kind === 'video').length;
  const domain = reached.filter((e) => e.scope === 'domain').length;
  const unchecked = explainers.length - reached.length;
  console.log(
    `✓ ${reached.length} explainer(s) across ${checking.length} page(s) verified by title — ` +
      `${videos} also by author against YouTube; ${domain} scoped to a domain rather than a concept` +
      (unchecked > 0 ? `; ${unchecked} NOT verified (--fast)` : ''),
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
