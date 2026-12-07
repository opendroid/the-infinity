import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it, vi } from 'vitest';
import {
  ARXIV_BATCH,
  ARXIV_GAP_SECONDS,
  IDENTITY_DEADLINE_MS,
  RETRY_BACKOFF_SECONDS,
  TIMEOUT_MS,
  USER_AGENT,
  WARN_AT,
  arxivId,
  classify,
  feedError,
  identityCheck,
  normalize,
  paperKey,
  parseFeed,
  readCitations,
  similarity,
} from '../../scripts/check-citations.mjs';

/**
 * The identity half of the citation check (#558): is the paper at each id the
 * paper the node names?
 *
 * NONE OF THIS TOUCHES THE NETWORK. The check talks to export.arxiv.org, which
 * the sandbox this was written in cannot reach and which a pull request must
 * not depend on (ADR-0020). Every request goes through an injected fetch and
 * every wait through an injected sleep on a fake clock — or, for the command
 * line, through a preload that refuses every fetch and runs every timer at
 * once — so the batching, the spacing and the exit codes are proved here, and
 * the first links.yml run is what tests arXiv itself.
 */

const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name), 'utf8');

interface Citation {
  node: string;
  ref: string;
  title: string;
  url: string;
}

const cite = (node: string, ref: string, title: string): Citation => ({
  node,
  ref,
  title,
  url: `https://arxiv.org/abs/${ref.replace(/^arXiv:/, '')}`,
});

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** An answer in the shape arxiv-id-list.xml documents, holding these papers. */
function feed(entries: [id: string, title: string][]): string {
  const body = entries
    .map(([id, title]) => `  <entry>\n    <id>http://arxiv.org/abs/${id}v1</id>\n    <title>${escapeXml(title)}</title>\n  </entry>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="html">ArXiv Query: a test</title>\n${body}\n</feed>\n`;
}

/** An error answer in the shape arxiv-error.xml documents: one entry, nothing else. */
const errorFeed = (message: string) =>
  `<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="html">ArXiv Query: a test</title>\n` +
  `  <entry>\n    <id>http://arxiv.org/api/errors#${message.replace(/ /g, '_')}</id>\n` +
  `    <title>Error</title>\n    <summary>${escapeXml(message)}</summary>\n  </entry>\n</feed>\n`;

interface Call {
  url: string;
  at: number;
  headers: Record<string, string>;
}

/**
 * A fake export API on a fake clock.
 *
 * `held` is what arXiv holds for each id. A lookup holding an id in `malformed`
 * is refused, naming that id, the way the manual's example is; `refuseWith`
 * refuses every lookup with a message that names nothing; either comes with
 * `refusalStatus`, 200 unless set. The first `emptyLookups` lookups come back
 * holding nothing — the API's flaky page. A title search is answered from
 * `search`, keyed by the phrase it asked for. robots.txt answers `robots`, or
 * 404. `statuses` are answered first, in order, each with `Retry-After: 0` —
 * the header that would send a retry straight back. `fail` makes every request
 * throw, as a blocked host does. `timeOut` is asked about every lookup, with
 * its ids and its place among the lookups from 1, and true makes that one
 * reject the way fetch does when `AbortSignal.timeout` fires — at once, on the
 * fake clock, so the gaps measured are only the waits the check itself adds.
 * `latency` is how long every request takes on that clock, timeouts included,
 * and `now` reads it — the clock a run's deadline is measured on (#579).
 */
function fakeArxiv(
  opts: {
    held?: Record<string, string>;
    malformed?: string[];
    refuseWith?: string;
    refusalStatus?: number;
    emptyLookups?: number;
    search?: Record<string, [id: string, title: string][]>;
    robots?: string;
    statuses?: number[];
    fail?: Error;
    timeOut?: (ids: string[], lookup: number) => boolean;
    latency?: number;
  } = {},
) {
  let now = 0;
  let lookups = 0;
  let asked = 0;
  const calls: Call[] = [];
  const statuses = [...(opts.statuses ?? [])];
  const answer = (status: number, body: string, retryAfter: string | null = null) => ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => (name.toLowerCase() === 'retry-after' ? retryAfter : null) },
    text: async () => body,
  });
  const fetchImpl = async (url: string, init: { headers: Record<string, string> }) => {
    calls.push({ url, at: now, headers: init.headers });
    now += opts.latency ?? 0;
    if (opts.fail) throw opts.fail;
    if (url.endsWith('/robots.txt')) return opts.robots === undefined ? answer(404, '') : answer(200, opts.robots);
    const status = statuses.shift();
    if (status !== undefined) return answer(status, '', '0');
    const query = new URL(url).searchParams;
    const list = query.get('id_list');
    if (list === null) {
      const phrase = /^ti:"(.*)"$/.exec(query.get('search_query') ?? '')?.[1] ?? '';
      return answer(200, feed(opts.search?.[phrase] ?? []));
    }
    const ids = list.split(',');
    asked += 1;
    if (opts.timeOut?.(ids, asked)) throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    const bad = ids.find((id) => opts.malformed?.includes(id));
    if (opts.refuseWith !== undefined) return answer(opts.refusalStatus ?? 200, errorFeed(opts.refuseWith));
    if (bad !== undefined) return answer(opts.refusalStatus ?? 200, errorFeed(`incorrect id format for ${bad}`));
    lookups += 1;
    if (lookups <= (opts.emptyLookups ?? 0)) return answer(200, feed([]));
    return answer(
      200,
      feed(
        ids.flatMap((id): [string, string][] => {
          const title = opts.held?.[id];
          return title === undefined ? [] : [[id, title]];
        }),
      ),
    );
  };
  const sleep = async (ms: number) => {
    now += ms;
  };
  return { fetchImpl, sleep, calls, now: () => now };
}

/** stdout and stderr, as the check writes them. */
function capture() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    out,
    err,
    all: () => [...out, ...err].join('\n'),
    io: { out: (line: string) => out.push(line), err: (line: string) => err.push(line) },
  };
}

const gaps = (calls: Call[]) => calls.slice(1).map((c, i) => c.at - calls[i]!.at);
const lookupsIn = (calls: Call[]) => calls.filter((c) => c.url.includes('id_list='));
const searchesIn = (calls: Call[]) => calls.filter((c) => c.url.includes('search_query='));

describe('normalize drops what is not the title', () => {
  // Acceptance test 2 of #558, one row per thing a title may differ by and
  // still be the same title.
  const same: [what: string, a: string, b: string][] = [
    ['case', 'Attention Is All You Need', 'attention is all you need'],
    ['punctuation', 'Reinforcement Learning: A Survey', 'Reinforcement Learning, a survey.'],
    ['an apostrophe of either shape', "Don't Stop Pretraining", 'Don’t Stop Pretraining'],
    ['an en dash', 'Self–Attention', 'Self-Attention'],
    ['an em dash', 'Scaling Laws — Revisited', 'Scaling Laws - Revisited'],
    ['a non-breaking hyphen', 'Pre‑training', 'Pre-training'],
    ['a minus sign', 'Leaky−ReLU', 'Leaky-ReLU'],
    ['$…$ around a symbol, which stays', '$k$-Means Clustering', 'k-Means Clustering'],
    // Dropped, not read as a separator: only inside a word do the two differ.
    ['$…$ inside a word', '$k$NN-Prompting', 'kNN-Prompting'],
    ['$…$ around a command', '$\\mathcal{O}(n)$ Connections', 'O(n) Connections'],
    ['\\command{…}, whose argument stays', '\\emph{Attention} Is All You Need', 'Attention Is All You Need'],
    ['nested \\command{…}', '\\textbf{\\emph{Deep}} Learning', 'Deep Learning'],
    ['a \\command{} with nothing in it, which stays a word', '\\LaTeX{} for Everyone', 'LaTeX for Everyone'],
    ['a bare command, read as its name', '$\\alpha$-Divergence', 'alpha-Divergence'],
    ['BibTeX case protection', '{B}ayesian Optimization of {GPT}-3', 'Bayesian Optimization of GPT-3'],
    ['an old font switch', '{\\em Neural} Networks', 'Neural Networks'],
    ['a LaTeX accent, against a Unicode one', 'Schr\\"odinger Bridges', 'Schrödinger Bridges'],
    ['an accent on a dotless i', "Mart\\'{\\i}nez", 'Martínez'],
    ['a styled mathematical letter', '𝐀ttention Sinks', 'Attention Sinks'],
    ['the line break arXiv wraps a long title with', 'Deep Bidirectional Transformers for Language\n  Understanding', 'Deep Bidirectional Transformers for Language Understanding'],
    ['tabs and doubled spaces', ' Deep  Residual\tLearning ', 'Deep Residual Learning'],
    ['an invisible soft hyphen', 'Pre­training', 'Pretraining'],
  ];

  it.each(same)('ignores %s', (_what, a, b) => {
    expect(normalize(a)).toBe(normalize(b));
  });

  it('leaves the words, lowercased, one space apart', () => {
    // Without this, a normalize that returned "" for everything passes every
    // row above.
    expect(normalize('  BERT: Pre-training — of\n  Deep  $k$-NN \\emph{Models} ')).toBe(
      'bert pre training of deep k nn models',
    );
  });

  it.each([
    ['a different word', 'Attention Is All You Need', 'Attention Is All You Want'],
    ['a negation', 'Attention Is Not All You Need', 'Attention Is All You Need'],
    ['a different number', 'GPT-3', 'GPT-4'],
    ['different math', '$k$-Means', '$n$-Means'],
    ['a letter outside a–z', 'α-Divergence', 'β-Divergence'],
  ])('keeps %s', (_what, a, b) => {
    expect(normalize(a)).not.toBe(normalize(b));
  });
});

describe('similarity is Levenshtein similarity', () => {
  it('kitten to sitting is three edits over seven characters', () => {
    expect(similarity('kitten', 'sitting')).toBeCloseTo(1 - 3 / 7, 12);
  });

  it('is symmetric, 1 for identical strings and 0 for nothing in common', () => {
    expect(similarity('sitting', 'kitten')).toBe(similarity('kitten', 'sitting'));
    expect(similarity('abc', 'abc')).toBe(1);
    expect(similarity('abc', 'xyz')).toBe(0);
  });
});

describe('classify, against the titles in the fixture', () => {
  const held = parseFeed(fixture('arxiv-id-list.xml'));
  // Change any stored title here by one word and its row fails (#558, sabotage 1).
  const rows: { ref: string; stored: string; want: 'pass' | 'warn' | 'fail' }[] = [
    { ref: 'arXiv:1706.03762', stored: 'Attention Is All You Need', want: 'pass' },
    // arXiv wraps this one across two lines.
    {
      ref: 'arXiv:1810.04805',
      stored: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
      want: 'pass',
    },
    { ref: 'arXiv:cs/9605103', stored: 'Reinforcement learning — a survey', want: 'pass' },
    // The prefix dropped: five characters in seventy-nine, similarity 0.94.
    {
      ref: 'arXiv:1810.04805',
      stored: 'Pre-training of Deep Bidirectional Transformers for Language Understanding',
      want: 'warn',
    },
    // A real paper, under the wrong id: the defect this check exists for.
    { ref: 'arXiv:1706.03762', stored: 'Deep Residual Learning for Image Recognition', want: 'fail' },
  ];

  it.each(rows)('$ref stored as "$stored" is $want', ({ ref, stored, want }) => {
    const arxiv = held.get(paperKey(arxivId(ref)!));
    expect(arxiv, `the fixture holds no title for ${ref}`).toBeTypeOf('string');
    expect(classify(stored, arxiv ?? null)).toBe(want);
  });
});

describe('classify draws the warn band at 0.90, inclusive', () => {
  it('passes only an exact match after normalization', () => {
    expect(classify('Attention Is All You Need', 'ATTENTION is all you need.')).toBe('pass');
  });

  it('warns at exactly 0.90 — one edit in ten characters', () => {
    expect(similarity('abcdefghij', 'abcdefghiz')).toBe(0.9);
    expect(classify('abcdefghij', 'abcdefghiz')).toBe('warn');
  });

  it('fails just below it — two edits in ten characters', () => {
    expect(similarity('abcdefghij', 'abcdefghyz')).toBeCloseTo(0.8, 12);
    expect(classify('abcdefghij', 'abcdefghyz')).toBe('fail');
  });

  it('fails a one-word change on a short title: length decides, not word count', () => {
    // need → want is four edits in twenty-five characters, 0.84.
    expect(classify('Attention Is All You Need', 'Attention Is All You Want')).toBe('fail');
  });

  it('fails when arXiv holds no title, or one that normalizes to nothing', () => {
    expect(classify('Attention Is All You Need', null)).toBe('fail');
    expect(classify('Attention Is All You Need', ' — ')).toBe('fail');
    // Two titles that are both nothing are not a match: "" equals "".
    expect(classify(' — ', ' – ')).toBe('fail');
  });

  it('is the threshold #558 settled', () => {
    expect(WARN_AT).toBe(0.9);
  });
});

describe('parseFeed and feedError read the answers the arXiv API documents', () => {
  const held = parseFeed(fixture('arxiv-id-list.xml'));

  it('keys each paper without the version its <id> carries', () => {
    expect([...held.keys()]).toEqual(['1706.03762', '1810.04805', 'cs/9605103']);
  });

  it('reads no title but the papers’ — not the query echo, not the pdf link’s', () => {
    expect([...held.values()]).toEqual([
      'Attention Is All You Need',
      'BERT: Pre-training of Deep Bidirectional Transformers for Language\n  Understanding',
      'Reinforcement Learning: A Survey',
    ]);
  });

  it('reads an error answer as no paper at all, and its message as the error', () => {
    // The manual: one entry, the error. A paper called "Error" would be the
    // permissive direction of misreading it.
    expect(parseFeed(fixture('arxiv-error.xml')).size).toBe(0);
    expect(feedError(fixture('arxiv-error.xml'))).toBe('incorrect id format for 1234.12345');
  });

  it('finds no error in an answer that has none', () => {
    expect(feedError(fixture('arxiv-id-list.xml'))).toBeNull();
  });

  it('decodes entities', () => {
    const t = parseFeed(
      '<feed><entry><id>http://arxiv.org/abs/2401.00001v2</id>' +
        '<title>Q&amp;A, &lt;tags&gt;, &#8220;quotes&#8221; &#x2014; and &amp;lt;</title></entry></feed>',
    );
    expect(t.get('2401.00001')).toBe('Q&A, <tags>, “quotes” — and &lt;');
  });

  it('records an entry with no title as null rather than inventing one', () => {
    const t = parseFeed('<feed><entry><id>https://arxiv.org/abs/2401.00001</id><title/></entry></feed>');
    expect(t.has('2401.00001')).toBe(true);
    expect(t.get('2401.00001')).toBeNull();
  });
});

describe('arxivId and paperKey name one paper however it is spelled', () => {
  it.each([
    ['arXiv:2502.16982', '2502.16982'],
    ['arXiv:2502.16982v3', '2502.16982v3'],
    ['arXiv:cs/9605103', 'cs/9605103'],
    ['arXiv:cs.LG/0701001', 'cs.LG/0701001'],
  ])('arxivId(%s) is %s', (ref, id) => {
    expect(arxivId(ref)).toBe(id);
  });

  it('arxivId is null for a ref that is not an arXiv id', () => {
    expect(arxivId('Vaswani 2017')).toBeNull();
  });

  it.each([
    ['2502.16982v3', '2502.16982'],
    ['cs/9605103v1', 'cs/9605103'],
    ['cs.LG/0701001', 'cs/0701001'],
  ])('paperKey(%s) is %s', (id, paper) => {
    expect(paperKey(id)).toBe(paper);
  });
});

describe('the requests arXiv receives (#558, acceptance test 4)', () => {
  // 250 papers make ten lookups. Every fiftieth stored title is wrong, so
  // title searches run too and the spacing covers every kind of request.
  const ids = Array.from({ length: 250 }, (_, i) => `2401.${String(i).padStart(5, '0')}`);
  const held = Object.fromEntries(ids.map((id, i) => [id, `Paper number ${i}`]));
  const citations = ids.map((id, i) =>
    cite(`node-${i}`, `arXiv:${id}`, i % 50 === 0 ? `Something else entirely, ${i}` : `Paper number ${i}`),
  );

  async function run(robots?: string) {
    const arxiv = fakeArxiv({ held, robots });
    const code = await identityCheck(citations, { fetchImpl: arxiv.fetchImpl, sleep: arxiv.sleep, ...capture().io });
    return { calls: arxiv.calls, code };
  }

  it('asks for at most 25 ids a request, and for as many results as ids', async () => {
    const { calls, code } = await run();
    expect(code).toBe(1);
    const asked = lookupsIn(calls).map((c) => new URL(c.url).searchParams);
    expect(asked).toHaveLength(10);
    for (const q of asked) {
      const batch = q.get('id_list')!.split(',');
      expect(batch.length).toBeLessThanOrEqual(25);
      // The API stops at ten results unless told otherwise.
      expect(q.get('max_results')).toBe(String(batch.length));
    }
    expect(asked.flatMap((q) => q.get('id_list')!.split(',')).sort()).toEqual([...ids].sort());
    expect(ARXIV_BATCH).toBe(25);
  });

  it.each([
    [51, 3, 17],
    // The corpus today: never nineteen of 25 and one of 10.
    [485, 20, 24],
    // The old cut, ceil(n / ceil(n / 25)), made this twenty-four of 25 and one of 1.
    [601, 25, 24],
  ])('balances %i papers as %i lookups of %i or one more, so none is left to a request of its own', async (n, lookups, smallest) => {
    const many = Array.from({ length: n }, (_, i) => cite(`n${i}`, `arXiv:2401.${String(i).padStart(5, '0')}`, `P ${i}`));
    const arxiv = fakeArxiv({ held: Object.fromEntries(many.map((c) => [c.ref.slice(6), c.title])) });
    expect(await identityCheck(many, { fetchImpl: arxiv.fetchImpl, sleep: arxiv.sleep, ...capture().io })).toBe(0);
    const sizes = lookupsIn(arxiv.calls).map((c) => new URL(c.url).searchParams.get('id_list')!.split(',').length);
    expect(sizes).toHaveLength(lookups);
    expect(new Set(sizes)).toEqual(new Set(smallest * lookups === n ? [smallest] : [smallest, smallest + 1]));
  });

  it('leaves at least 3 s between requests — robots.txt, lookups and searches alike', async () => {
    const { calls } = await run();
    expect(calls[0]!.url).toBe('https://export.arxiv.org/robots.txt');
    expect(searchesIn(calls)).toHaveLength(5);
    expect(gaps(calls).every((ms) => ms >= 3000)).toBe(true);
    expect(ARXIV_GAP_SECONDS).toBe(3);
  });

  it('names the repository in the User-Agent of every request, robots.txt included', async () => {
    const { calls } = await run();
    expect(USER_AGENT).toContain('github.com/opendroid/the-infinity');
    for (const c of calls) expect(c.headers['User-Agent']).toBe(USER_AGENT);
  });

  it('waits longer when the host’s robots.txt asks for longer', async () => {
    const { calls } = await run('User-agent: *\nCrawl-delay: 15\n');
    expect(gaps(calls).every((ms) => ms >= 15_000)).toBe(true);
  });

  it('never waits less than 3 s, whatever the host states', async () => {
    const { calls } = await run('User-agent: *\nCrawl-delay: 1\n');
    expect(gaps(calls).every((ms) => ms >= 3000)).toBe(true);
  });

  it('spaces a retry too, even when Retry-After says 0', async () => {
    // politeFetch retries a 503; the gap has to wrap each attempt, or this
    // header would send the retry straight back. One paper whose title
    // matches, so the requests are robots.txt, the refused lookup and its retry.
    const arxiv = fakeArxiv({ held, statuses: [503] });
    const code = await identityCheck(citations.slice(1, 2), {
      fetchImpl: arxiv.fetchImpl,
      sleep: arxiv.sleep,
      ...capture().io,
    });
    expect(code).toBe(0);
    expect(arxiv.calls).toHaveLength(3);
    expect(gaps(arxiv.calls)).toEqual([3000, 3000]);
  });
});

describe('a request that times out is asked again, then split (#576)', () => {
  // The first real run (links run 46116024529) lost 310 citations to answers
  // that overran the timeout, because one timeout cost a whole batch. Eight
  // papers make one batch here, and each holds its own title.
  const ids = Array.from({ length: 8 }, (_, i) => `2402.${String(i).padStart(5, '0')}`);
  const held = Object.fromEntries(ids.map((id, i) => [id, `Paper number ${i}`]));
  const citations = ids.map((id, i) => cite(`node-${i}`, `arXiv:${id}`, `Paper number ${i}`));
  const [a, b, c, d] = ids as [string, string, string, string];
  const timedOut = 'could not reach export.arxiv.org (The operation was aborted due to timeout)';

  /** What a request asked for: robots.txt, an id list, or a title search. */
  const asked = (call: Call) =>
    call.url.endsWith('/robots.txt') ? 'robots.txt' : (new URL(call.url).searchParams.get('id_list') ?? 'title search');

  async function check(timeOut: (ids: string[], lookup: number) => boolean, cs: Citation[] = citations) {
    const arxiv = fakeArxiv({ held, timeOut });
    const out = capture();
    const code = await identityCheck(cs, { fetchImpl: arxiv.fetchImpl, sleep: arxiv.sleep, ...out.io });
    return { code, ...out, calls: arxiv.calls };
  }

  it('gives every attempt 60 s, a retry among them, and a request at most 25 ids (acceptance test 1)', async () => {
    expect(TIMEOUT_MS).toBe(60_000);
    expect(ARXIV_BATCH).toBe(25);
    // The constants alone would still pass with a literal 30 s where the
    // signal is made, so the signal each request carries is what is checked.
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    try {
      const r = await check((_ids, lookup) => lookup === 1);
      expect(r.calls.map(asked)).toEqual(['robots.txt', ids.join(','), ids.join(',')]);
      expect(timeout.mock.calls).toEqual([[60_000], [60_000], [60_000]]);
    } finally {
      timeout.mockRestore();
    }
  });

  it('asks a batch that timed out once more, and checks every paper in it', async () => {
    const r = await check((_ids, lookup) => lookup === 1);
    expect(r.code).toBe(0);
    // The same request again, not a half of it, and not given up on.
    expect(lookupsIn(r.calls).map(asked)).toEqual([ids.join(','), ids.join(',')]);
    expect(r.out).toEqual(["✓ 8 citation(s) across 8 paper(s) carry arXiv's own title"]);
    expect(r.err).toEqual([]);
  });

  it('splits a batch that always times out down to single papers, each left unchecked with the error', async () => {
    const r = await check(() => true, citations.slice(0, 4));
    expect(r.code).toBe(2);
    // Every piece asked twice, halves before the papers in them.
    expect(lookupsIn(r.calls).map(asked)).toEqual([
      `${a},${b},${c},${d}`,
      `${a},${b},${c},${d}`,
      `${a},${b}`,
      `${a},${b}`,
      a,
      a,
      b,
      b,
      `${c},${d}`,
      `${c},${d}`,
      c,
      c,
      d,
      d,
    ]);
    const report = r.err.join('\n');
    expect(report).toContain('4 citation(s) NOT checked for identity');
    expect(report).toContain(`  4 citation(s): ${timedOut} — asked on its own, twice`);
    expect(r.all()).not.toContain('✓');
    expect(r.all()).not.toContain('✗');
  });

  it('leaves only the paper whose own request always times out unchecked', async () => {
    // Any request holding the sixth paper times out; the other seven answer
    // once a split has taken them away from it.
    const slow = ids[5]!;
    const r = await check((list) => list.includes(slow));
    expect(r.code).toBe(2);
    expect(r.err.join('\n')).toContain(`\n1 citation(s) NOT checked for identity:\n  1 citation(s): ${timedOut} — asked on its own, twice\n`);
    expect(lookupsIn(r.calls).filter((call) => asked(call) === slow)).toHaveLength(2);
    // Nothing warned, nothing failed: the seven were compared and passed.
    expect(r.out).toEqual([]);
    expect(r.all()).not.toContain('✗');
  });

  it('leaves at least 3 s before every request, and 10 s more before a retry', async () => {
    // b's request always times out, and c's stored title is wrong, so a title
    // search follows the lookups: every kind of request, retries among them.
    const r = await check(
      (list) => list.includes(b),
      [citations[0]!, citations[1]!, cite('node-2', `arXiv:${c}`, 'Something else entirely')],
    );
    expect(r.code).toBe(1);
    expect(r.calls.map(asked)).toEqual([
      'robots.txt',
      `${a},${b},${c}`,
      `${a},${b},${c}`,
      `${a},${b}`,
      `${a},${b}`,
      a,
      b,
      b,
      c,
      'title search',
    ]);
    // A retry waits the gap and the backoff; everything else, the gap.
    const retry = (ARXIV_GAP_SECONDS + RETRY_BACKOFF_SECONDS) * 1000;
    expect(gaps(r.calls)).toEqual([3000, retry, 3000, retry, 3000, 3000, retry, 3000, 3000]);
    expect(RETRY_BACKOFF_SECONDS).toBeGreaterThanOrEqual(10);
  });

  it('neither retries nor splits a batch arXiv is still throttling', async () => {
    // politeFetch has asked three times by then (#408), and a fourth request
    // of any size would be answered here — so the count is the claim.
    const arxiv = fakeArxiv({ held, statuses: [503, 503, 503] });
    const out = capture();
    const code = await identityCheck(citations.slice(0, 4), { fetchImpl: arxiv.fetchImpl, sleep: arxiv.sleep, ...out.io });
    expect(code).toBe(2);
    expect(lookupsIn(arxiv.calls)).toHaveLength(3);
    expect(out.err.join('\n')).toContain(
      '  4 citation(s): export.arxiv.org still asked us to slow down after retrying (HTTP 503)\n',
    );
  });
});

describe('the run stops starting requests at a 15-minute deadline (#579)', () => {
  // A hundred papers make four batches of 25, each holding its own title.
  const ids = Array.from({ length: 100 }, (_, i) => `2403.${String(i).padStart(5, '0')}`);
  const held = Object.fromEntries(ids.map((id, i) => [id, `Paper number ${i}`]));
  const citations = ids.map((id, i) => cite(`node-${i}`, `arXiv:${id}`, `Paper number ${i}`));
  const late = 'run deadline (15 min) reached before this paper was asked';

  async function check(arxiv: ReturnType<typeof fakeArxiv>, cs: Citation[] = citations) {
    const out = capture();
    const code = await identityCheck(cs, {
      fetchImpl: arxiv.fetchImpl,
      sleep: arxiv.sleep,
      now: arxiv.now,
      deadlineMs: IDENTITY_DEADLINE_MS,
      ...out.io,
    });
    return { code, ...out, calls: arxiv.calls };
  }

  it('is 15 minutes, and fits with one in-flight request under the step’s 20', () => {
    expect(IDENTITY_DEADLINE_MS).toBe(15 * 60_000);
    // links.yml's `timeout-minutes: 20` kills the step, report and all.
    expect(IDENTITY_DEADLINE_MS + TIMEOUT_MS).toBeLessThan(20 * 60_000);
  });

  it('total outage: starts no request after the deadline, and reports every paper it did not reach', async () => {
    // Every request hangs to the timeout, so every batch splits toward single
    // papers — the ~1,900-request run that, unbounded, outlived its step.
    const r = await check(fakeArxiv({ held, latency: TIMEOUT_MS, timeOut: () => true }));
    expect(r.code).toBe(2);
    expect(r.calls.length).toBeGreaterThan(1);
    expect(Math.max(...r.calls.map((c) => c.at))).toBeLessThan(IDENTITY_DEADLINE_MS);
    // The last one started in time and was allowed to run past it.
    expect(r.calls.at(-1)!.at + TIMEOUT_MS).toBeGreaterThan(IDENTITY_DEADLINE_MS);
    // Batches two to four were never asked at all.
    for (const id of ids.slice(25)) expect(lookupsIn(r.calls).some((c) => c.url.includes(id))).toBe(false);
    const report = r.err.join('\n');
    const stopped = Number(new RegExp(`  (\\d+) citation\\(s\\): ${late.replace(/[()]/g, '\\$&')}`).exec(report)?.[1]);
    expect(stopped).toBeGreaterThanOrEqual(75);
    // The report printed anyway, and accounts for all hundred.
    expect(report).toContain('\n100 citation(s) NOT checked for identity:\n');
    expect(report).toContain('That says nothing about whether those titles are right');
    expect(r.all()).not.toContain('✓');
  });

  it('slow answers that cross it: what was answered is reported, the rest unchecked', async () => {
    // Five minutes an answer: robots.txt, then lookups at 303 s and 606 s.
    // The second is in flight at 900 s and finishes; the third would start
    // at 909 s, so it never does.
    const r = await check(fakeArxiv({ held, latency: 5 * 60_000 }), [
      ...citations,
      cite('wrong', `arXiv:${ids[0]!}`, 'Something else entirely'),
    ]);
    expect(lookupsIn(r.calls).map((c) => c.at)).toEqual([303_000, 606_000]);
    expect(r.calls.every((c) => c.at < IDENTITY_DEADLINE_MS)).toBe(true);
    const report = r.err.join('\n');
    // The checked results first: the wrong title, with its search not run.
    expect(report).toContain("✗ arXiv:2403.00000 — the stored title is not arXiv's title for this id");
    expect(report).toContain('candidate: none (the title search was not run — the run deadline came first)');
    expect(searchesIn(r.calls)).toEqual([]);
    // Then the unchecked list: the fifty papers of batches three and four.
    expect(report.indexOf('✗')).toBeLessThan(report.indexOf('NOT checked for identity'));
    expect(report).toContain(`\n50 citation(s) NOT checked for identity:\n  50 citation(s): ${late}\n`);
    // A wrong title outranks an incomplete run, as it always has.
    expect(r.code).toBe(1);
  });

  it('slow answers that cross it, every title right: exits 2 with no success line', async () => {
    const r = await check(fakeArxiv({ held, latency: 5 * 60_000 }));
    expect(r.code).toBe(2);
    expect(r.out).toEqual([]);
    expect(r.err.join('\n')).toContain(`\n50 citation(s) NOT checked for identity:\n  50 citation(s): ${late}\n`);
  });

  it('deadline never reached: every paper checked, the same report as without one', async () => {
    const r = await check(fakeArxiv({ held, latency: 1000 }));
    expect(r.code).toBe(0);
    expect(lookupsIn(r.calls)).toHaveLength(4);
    expect(r.out).toEqual(["✓ 100 citation(s) across 100 paper(s) carry arXiv's own title"]);
    expect(r.err).toEqual([]);
  });
});

describe('identityCheck exits the way this script always has (#558, acceptance tests 5 and 6)', () => {
  const held = {
    '1706.03762': 'Attention Is All You Need',
    '1810.04805': 'BERT: Pre-training of Deep Bidirectional Transformers for Language\n  Understanding',
    '1512.03385': 'Deep Residual Learning for Image Recognition',
  };
  const attention = cite('attention', 'arXiv:1706.03762', 'Attention Is All You Need');
  const resnet = cite('resnet', 'arXiv:1706.03762', 'Deep Residual Learning for Image Recognition');
  const notArxiv = {
    node: 'transformer',
    ref: 'Vaswani 2017',
    title: 'Attention Is All You Need',
    url: 'https://papers.nips.cc/paper/7181',
  };

  async function check(citations: Citation[], arxiv = fakeArxiv({ held })) {
    const out = capture();
    const code = await identityCheck(citations, { fetchImpl: arxiv.fetchImpl, sleep: arxiv.sleep, ...out.io });
    return { code, ...out, calls: arxiv.calls };
  }

  it('exits 0 when every title is arXiv’s, printing the near ones as warnings', async () => {
    const r = await check([
      attention,
      cite('transformer', 'arXiv:1706.03762', 'Attention Is All You Need'),
      cite('bert', 'arXiv:1810.04805', 'Pre-training of Deep Bidirectional Transformers for Language Understanding'),
    ]);
    expect(r.code).toBe(0);
    expect(r.out.join('\n')).toMatch(/~ arXiv:1810\.04805 — nearly arXiv's title \(similarity 0\.93\), so a warning/);
    expect(r.out.at(-1)).toBe("✓ 3 citation(s) across 2 paper(s) carry arXiv's own title — 1 only nearly, warned above");
    expect(r.err).toEqual([]);
  });

  it('exits 1 on a wrong title, naming the node, the ref, both titles and the candidate', async () => {
    // A real paper under another paper's id. The search finds it exactly, and
    // first finds a sibling within the warn band (0.97); only the exact one is
    // a candidate.
    const arxiv = fakeArxiv({
      held,
      search: {
        'deep residual learning for image recognition': [
          ['2401.99999', 'Deep Residual Learnings for Image Recognition'],
          ['1512.03385', 'Deep Residual Learning for Image Recognition'],
        ],
      },
    });
    const r = await check([cite('residual-connection', 'arXiv:1706.03762', 'Deep Residual Learning for Image Recognition')], arxiv);
    expect(r.code).toBe(1);
    const report = r.err.join('\n');
    expect(report).toContain('1 citation(s) on 1 paper(s) carry a title arXiv does not give that id.');
    expect(report).toContain("✗ arXiv:1706.03762 — the stored title is not arXiv's title for this id");
    expect(report).toContain('node(s):   residual-connection');
    expect(report).toContain('stored:    Deep Residual Learning for Image Recognition');
    expect(report).toContain('arXiv:     Attention Is All You Need');
    expect(report).toContain('candidate: arXiv:1512.03385');
    expect(r.all()).not.toContain('✓');
  });

  it('prints candidate: none when the search finds only a near match', async () => {
    // Near enough to warn as a stored title — similarity 0.97 — and still not
    // a candidate: only an exact normalized match is.
    const near = 'Deep Residual Learnings for Image Recognition';
    expect(classify('Deep Residual Learning for Image Recognition', near)).toBe('warn');
    const arxiv = fakeArxiv({
      held,
      search: { 'deep residual learning for image recognition': [['2401.99999', near]] },
    });
    const r = await check([resnet], arxiv);
    expect(r.code).toBe(1);
    expect(r.err.join('\n')).toMatch(/candidate: none$/m);
  });

  it('names both when two papers carry the very same title', async () => {
    const arxiv = fakeArxiv({
      held,
      search: {
        'deep residual learning for image recognition': [
          ['1512.03385', 'Deep Residual Learning for Image Recognition'],
          ['2401.99999', 'Deep residual learning for image recognition.'],
        ],
      },
    });
    const r = await check([resnet], arxiv);
    expect(r.err.join('\n')).toContain(
      'candidate: arXiv:1512.03385 or arXiv:2401.99999 — 2 papers carry this exact title',
    );
  });

  it('says the search failed rather than that it found nothing', async () => {
    // The lookup answers; the search cannot reach the host.
    const arxiv = fakeArxiv({ held });
    const r = await check([resnet], {
      ...arxiv,
      fetchImpl: async (url, init) => {
        if (url.includes('search_query=')) throw new TypeError('fetch failed');
        return arxiv.fetchImpl(url, init);
      },
    });
    expect(r.code).toBe(1);
    expect(r.err.join('\n')).toContain(
      'candidate: none (the title search failed: could not reach export.arxiv.org (fetch failed))',
    );
  });

  it('searches once per stored title, however many nodes carry it', async () => {
    const r = await check([resnet, cite('skip-connection', 'arXiv:1706.03762', 'Deep Residual Learning for Image Recognition')]);
    expect(r.code).toBe(1);
    expect(searchesIn(r.calls)).toHaveLength(1);
    expect(r.err.join('\n')).toContain('node(s):   resnet, skip-connection');
  });

  it.each([200, 400])(
    'names a malformed id from arXiv’s own refusal (HTTP %i), and checks the rest without it',
    async (status) => {
      // The manual's error answer is the whole answer, so one bad id would
      // otherwise cost every paper in its batch the check.
      const bad = cite('made-up', 'arXiv:2301.1234', 'A Paper That Does Not Exist');
      const r = await check([attention, bad], fakeArxiv({ held, malformed: ['2301.1234'], refusalStatus: status }));
      expect(r.code).toBe(1);
      expect(lookupsIn(r.calls).map((c) => new URL(c.url).searchParams.get('id_list'))).toEqual([
        '1706.03762,2301.1234',
        '1706.03762',
      ]);
      const report = r.err.join('\n');
      expect(report).toContain('✗ arXiv:2301.1234');
      expect(report).toContain('arXiv:     (none — arXiv refused this id: "incorrect id format for 2301.1234")');
      expect(report).not.toContain('✗ arXiv:1706.03762');
      expect(report).not.toContain('NOT checked');
    },
  );

  it('leaves a batch unchecked, quoting arXiv, when the refusal names none of its ids', async () => {
    const r = await check([attention], fakeArxiv({ held, refuseWith: 'malformed id - see arxiv identifier explanation' }));
    expect(r.code).toBe(2);
    expect(r.err.join('\n')).toContain('"malformed id - see arxiv identifier explanation"');
    expect(r.all()).not.toContain('✗');
    expect(r.all()).not.toContain('✓');
  });

  it('asks again when arXiv’s answer is its flaky empty page', async () => {
    const r = await check([attention], fakeArxiv({ held, emptyLookups: 2 }));
    expect(r.code).toBe(0);
    expect(lookupsIn(r.calls)).toHaveLength(3);
  });

  it('exits 2, with no success line, when the fetch throws', async () => {
    // #558, sabotage 4: expecting 0 here instead must fail.
    const r = await check(
      [attention, cite('bert', 'arXiv:1810.04805', 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding')],
      fakeArxiv({ fail: new TypeError('fetch failed') }),
    );
    expect(r.code).toBe(2);
    expect(r.all()).not.toContain('✓');
    expect(r.err.join('\n')).toContain('2 citation(s) NOT checked for identity');
    expect(r.err.join('\n')).toContain('could not reach export.arxiv.org (fetch failed)');
  });

  it('exits 2 when every answer, asked three times, holds none of the papers', async () => {
    const r = await check([attention], fakeArxiv({ held: {} }));
    expect(r.code).toBe(2);
    expect(lookupsIn(r.calls)).toHaveLength(3);
    expect(r.err.join('\n')).toContain('3 answers in a row held none of the 1 paper(s) asked for');
    expect(r.all()).not.toContain('✗');
    expect(r.all()).not.toContain('✓');
  });

  it('exits 2 when arXiv is still asking us to slow down after the retries', async () => {
    const r = await check([attention], fakeArxiv({ held, statuses: [503, 503, 503] }));
    expect(r.code).toBe(2);
    expect(r.err.join('\n')).toContain('still asked us to slow down after retrying (HTTP 503)');
  });

  it('exits 2 for a citation that is not an arXiv id, and says why', async () => {
    const r = await check([attention, notArxiv]);
    expect(r.code).toBe(2);
    expect(r.err.join('\n')).toContain('1 citation(s): not an arXiv id, so this check has no title to compare it with');
    expect(r.all()).not.toContain('✓');
  });

  it('exits 1, not 2, when a wrong title and an unchecked citation come together', async () => {
    const r = await check([resnet, notArxiv]);
    expect(r.code).toBe(1);
    expect(r.err.join('\n')).toContain('NOT checked for identity');
  });

  it('says out loud that an empty corpus is not a pass', async () => {
    const r = await check([]);
    expect(r.code).toBe(0);
    expect(r.out).toEqual(['· no citations in /content/nodes — nothing to check (this is not a pass)']);
    expect(r.calls).toEqual([]);
  });
});

describe('the command line (#558, acceptance test 1)', () => {
  // The real script on the real corpus, with a preload standing in for the
  // network: every fetch is recorded and refused, and every timer fires at
  // once and records what it was asked to wait. So each run reaches nothing
  // and spends no time, and the record says what it would have done.
  //
  // AT ONCE MEANS setImmediate, NOT A ZERO TIMEOUT. Node holds a timer for a
  // millisecond at least, and since #576 a run that reaches nothing waits
  // thousands of times — three seconds of this suite, spent on nothing.
  //
  // THE RECORD GOES TO A FILE, NOT STDERR. Five hundred lines fill a pipe, and
  // process.exit() then drops what is still queued — the script's own last
  // line with it, which made this flaky until it was written down here.
  //
  // STUB_MODE=near-titles answers instead of refusing: every lookup comes back
  // holding each paper's stored title with an "s" on the end — a near miss,
  // so every paper warns.
  const dir = mkdtempSync(join(tmpdir(), 'citation-identity-'));
  const preload = join(dir, 'no-network.mjs');
  writeFileSync(
    preload,
    [
      "import { appendFileSync, readdirSync, readFileSync } from 'node:fs';",
      "import { join } from 'node:path';",
      "const say = (line) => appendFileSync(process.env.STUB_LOG, line + '\\n');",
      "globalThis.setTimeout = (fn, ms, ...rest) => { say('wait ' + ms); return setImmediate(fn, ...rest); };",
      "const nodes = join(process.cwd(), '..', 'content', 'nodes');",
      'const held = new Map();',
      "for (const f of readdirSync(nodes).filter((f) => f.endsWith('.json'))) {",
      "  for (const c of JSON.parse(readFileSync(join(nodes, f), 'utf8')).citations) held.set(c.ref.slice(6), c.title);",
      '}',
      "const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');",
      'globalThis.fetch = async (url, init) => {',
      "  say('fetch ' + String(url) + ' ' + JSON.stringify(init?.headers?.['User-Agent'] ?? null));",
      "  if (process.env.STUB_MODE !== 'near-titles') throw new TypeError('fetch failed');",
      '  const u = new URL(String(url));',
      "  if (u.pathname.endsWith('/robots.txt')) return new Response('', { status: 404 });",
      "  const ids = (u.searchParams.get('id_list') ?? '').split(',').filter(Boolean);",
      "  const entry = (id) => '<entry><id>http://arxiv.org/abs/' + id + 'v1</id><title>' + xml(held.get(id) + 's') + '</title></entry>';",
      "  return new Response('<feed>' + ids.map(entry).join('') + '</feed>', { status: 200 });",
      '};',
    ].join('\n'),
  );
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  // From web/, as `npm run` runs it: the script resolves /content from the
  // working directory (CLAUDE.md §7).
  let runs = 0;
  const runWith = (env: Record<string, string>, ...flags: string[]) => {
    runs += 1;
    const log = join(dir, `run-${runs}.log`);
    writeFileSync(log, '');
    const r = spawnSync(
      process.execPath,
      ['--import', pathToFileURL(preload).href, 'scripts/check-citations.mjs', ...flags],
      { cwd: process.cwd(), encoding: 'utf8', env: { ...process.env, ...env, STUB_LOG: log } },
    );
    const lines = readFileSync(log, 'utf8').split('\n');
    const stub = (kind: string) =>
      lines.filter((line) => line.startsWith(`${kind} `)).map((line) => line.slice(kind.length + 1));
    return { ...r, fetches: stub('fetch'), waits: stub('wait').map(Number) };
  };
  const run = (...flags: string[]) => runWith({}, ...flags);

  it('--offline still runs only the structural checks, and reaches nothing', () => {
    const r = run('--offline');
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^✓ \d+ citation\(s\) structurally consistent — NOT resolved \(--offline\)$/m);
    expect(r.fetches).toEqual([]);
  });

  it('--offline wins over --identity, so an offline run still reaches nothing', () => {
    const r = run('--offline', '--identity');
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/NOT resolved \(--offline\)/);
    expect(r.fetches).toEqual([]);
  });

  it('--identity runs the identity check against the export API, and not the sweep', () => {
    const r = run('--identity');
    // Every fetch refused: nothing checked, so exit 2 and no success line.
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/\d+ citation\(s\) NOT checked for identity/);
    expect(r.stdout).not.toContain('✓');
    expect(r.fetches[0]).toBe(`https://export.arxiv.org/robots.txt ${JSON.stringify(USER_AGENT)}`);
    const lookups = r.fetches.slice(1);
    for (const f of lookups) {
      expect(f).toMatch(/^https:\/\/export\.arxiv\.org\/api\/query\?id_list=/);
      expect(f.endsWith(JSON.stringify(USER_AGENT))).toBe(true);
    }
    // NOTHING ANSWERS, SO EVERY BATCH IS SPLIT DOWN TO SINGLE PAPERS (#576),
    // each piece asked twice: a batch of s papers is 2s − 1 pieces. Counted
    // here, on the real corpus, because it is the price of the split — paid in
    // full when arXiv cannot be reached at all, at three seconds a request and
    // ten more before every retry.
    const papers = new Set(
      readCitations()
        .map((cited: Citation) => arxivId(cited.ref))
        .filter((id: string | null): id is string => id !== null)
        .map(paperKey),
    ).size;
    const pieces = 2 * papers - Math.ceil(papers / ARXIV_BATCH);
    expect(lookups).toHaveLength(2 * pieces);
    expect(r.waits).toHaveLength(2 * pieces + pieces);
    expect(r.waits.filter((ms) => ms === RETRY_BACKOFF_SECONDS * 1000)).toHaveLength(pieces);
    expect(r.waits.every((ms) => ms >= 3000)).toBe(true);
  });

  it('--identity exits 0 with every near miss warned, all of it down a pipe', () => {
    // Every title a near miss: a warning per paper, 130 KB down a pipe — which
    // is what a CI log is — and the success line last. Identity mode sets
    // exitCode rather than calling exit() because exit() can drop piped output
    // still queued (Node documents it; a 200 KB burst lost its tail in 20 of 20
    // runs here). This report is not the burst that shows it, so this asserts
    // that the whole of it arrives, not why.
    const r = runWith({ STUB_MODE: 'near-titles' }, '--identity');
    expect(r.status).toBe(0);
    const blocks = new Set(readCitations().map((c: Citation) => `${c.ref}\n${c.title}`)).size;
    expect(r.stdout.match(/^ {2}~ arXiv:/gm) ?? []).toHaveLength(blocks);
    expect(r.stdout.trimEnd().split('\n').at(-1)).toMatch(
      /^✓ \d+ citation\(s\) across \d+ paper\(s\) carry arXiv's own title — \d+ only nearly, warned above$/,
    );
  });

  it('the default run is still the sweep that resolves every url', () => {
    const r = run();
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/All \d+ url\(s\) on arxiv\.org got no response at all/);
    expect(r.fetches.some((f) => f.startsWith('https://arxiv.org/abs/'))).toBe(true);
    expect(r.fetches.some((f) => f.includes('export.arxiv.org'))).toBe(false);
  });
});
