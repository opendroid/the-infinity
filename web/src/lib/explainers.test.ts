import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  markRefusals,
  readExplainers,
  refusingHosts,
  sortFailures,
  structuralProblems,
  verifyRead,
  verifyVideo,
  verifyVideoByApi,
  videoId,
} from '../../scripts/check-explainers.mjs';
import { EXPLAINER_HOSTS, hostOf } from '../../scripts/explainer-hosts.mjs';

/**
 * The offline half of the explainer check (ADR-0017).
 *
 * The half that needs YouTube — comparing a recorded title and author against
 * what oEmbed reports — cannot run here, and cannot run in an authoring sandbox
 * either: `www.youtube.com` is denied by the egress policy where this corpus is
 * written. CI is where that half runs. Everything reachable without a network
 * is asserted here instead, so a bad entry fails `npm test` rather than waiting
 * for a step that talks to a third party.
 */

interface Explainer {
  kind: string;
  scope: string;
  title: string;
  author: string;
  url: string;
  node: string;
}

const real: Explainer = {
  node: 'attention',
  kind: 'video',
  scope: 'concept',
  title: 'Attention in transformers, step-by-step',
  author: '3Blue1Brown',
  url: 'https://www.youtube.com/watch?v=eMlx5fFNoYc',
};

describe('videoId reads the three shapes people paste', () => {
  it.each([
    ['https://www.youtube.com/watch?v=eMlx5fFNoYc', 'eMlx5fFNoYc'],
    ['https://youtu.be/eMlx5fFNoYc', 'eMlx5fFNoYc'],
    ['https://www.youtube.com/embed/eMlx5fFNoYc', 'eMlx5fFNoYc'],
  ])('%s', (url, id) => {
    expect(videoId(url)).toBe(id);
  });

  it.each([
    ['a playlist, which is not a video', 'https://www.youtube.com/playlist?list=PLabc'],
    ['a channel', 'https://www.youtube.com/@karpathy'],
    ['somewhere else entirely', 'https://vimeo.com/12345'],
    ['not a url at all', 'nonsense'],
  ])('rejects %s rather than guessing', (_name, url) => {
    // A URL this cannot parse is one oEmbed cannot be asked about, so guessing
    // an id would produce a check that silently verifies the wrong video.
    expect(videoId(url)).toBeNull();
  });
});

describe('structuralProblems accepts what is well-formed', () => {
  it('a video with a parseable id on an allowed host', () => {
    expect(structuralProblems([real])).toEqual([]);
  });

  it('a read on an allowed host', () => {
    const page = { ...real, kind: 'read', url: 'https://jalammar.github.io/illustrated-transformer/' };
    expect(structuralProblems([page])).toEqual([]);
  });

  it('the same resource on two concepts, described identically', () => {
    // Two concepts pointing at one talk is ordinary. Only a DISAGREEMENT about
    // what that talk is called means somebody wrote it from memory.
    expect(structuralProblems([real, { ...real, node: 'self-attention' }])).toEqual([]);
  });
});

describe('structuralProblems catches', () => {
  const cases: { name: string; explainer: Explainer; match: RegExp }[] = [
    {
      name: 'an http url',
      explainer: { ...real, url: 'http://www.youtube.com/watch?v=eMlx5fFNoYc' },
      match: /not https/,
    },
    {
      name: 'a video on a host oEmbed cannot answer for',
      explainer: { ...real, url: 'https://vimeo.com/12345' },
      match: /cannot verify/,
    },
    {
      name: 'a read on a host nobody allowed',
      explainer: { ...real, kind: 'read', url: 'https://some-blog.example/post' },
      match: /cannot verify/,
    },
    {
      name: 'a youtube url carrying no video id',
      explainer: { ...real, url: 'https://www.youtube.com/playlist?list=PLabc' },
      match: /no video id/,
    },
    {
      name: 'a kind nothing knows how to check',
      explainer: { ...real, kind: 'podcast' },
      match: /cannot verify/,
    },
    {
      name: 'a missing scope — the page could not say what it covers',
      explainer: { ...real, scope: undefined as unknown as string },
      match: /must be "concept" or "domain"/,
    },
  ];

  for (const c of cases) {
    it(c.name, () => {
      const problems = structuralProblems([c.explainer]);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toMatch(c.match);
    });
  }

  it('one resource described two different ways', () => {
    const problems = structuralProblems([real, { ...real, node: 'self-attention', author: 'Someone Else' }]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/described two ways/);
  });
});

describe('the committed corpus', () => {
  const explainers = readExplainers();

  it('is structurally clean', () => {
    expect(structuralProblems(explainers)).toEqual([]);
  });

  it('points only at hosts the checker can verify', () => {
    // Belt-and-braces with validate:content, which enforces the same table. The
    // point of asserting it twice is that the table is shared: if it were
    // copied, one of these two would eventually accept what the other refuses.
    const hosts = EXPLAINER_HOSTS as Record<string, string[] | undefined>;
    for (const e of explainers) {
      expect(hosts[e.kind] ?? [], `${e.node} → ${e.title}`).toContain(hostOf(e.url));
    }
  });
});

/**
 * A rate limit is not a dead link (#408).
 *
 * CI failed on #407 — a PR touching no content — with
 * `✗ https://en.wikipedia.org/wiki/AI_alignment / HTTP 429 / 11 concept(s)` and
 * the line "1 of 164 page(s) could not be verified". The page answered 200 from
 * another network minutes later. The message named eleven concepts and read as
 * a broken reference, so the obvious response to it was to delete eleven
 * working entries.
 *
 * These use an injected fetch, so nothing here touches the network — which is
 * the point, since what is being tested is how a misbehaving host is read.
 */
const response = (status: number, body = '', retryAfter?: string) => ({
  status,
  ok: status >= 200 && status < 300,
  headers: { get: (n: string) => (n.toLowerCase() === 'retry-after' ? (retryAfter ?? null) : null) },
  text: async () => body,
  json: async () => JSON.parse(body || '{}'),
});

const entry = {
  node: 'deceptive-alignment',
  url: 'https://en.wikipedia.org/wiki/AI_alignment',
  title: 'AI alignment',
  author: 'Wikipedia contributors',
  kind: 'read' as const,
};

describe('a host saying "slow down" is not a page saying "I am gone"', () => {
  const stub = (queue: ReturnType<typeof response>[]) => {
    let i = 0;
    return {
      fetchImpl: async () => queue[Math.min(i++, queue.length - 1)],
      sleep: async () => {},
    };
  };

  it('marks a surviving 429 as throttled rather than failed', async () => {
    const r = await verifyRead(entry, stub([response(429)]));
    expect(r.ok).toBe(false);
    expect(r.throttled).toBe(true);
    expect(r.status).toBe(429);
  });

  it('treats 503 the same way — the host cannot answer yet', async () => {
    const r = await verifyRead(entry, stub([response(503)]));
    expect(r.throttled).toBe(true);
  });

  it('verifies normally once the host relents', async () => {
    const r = await verifyRead(entry, stub([
      response(429),
      response(200, '<title>AI alignment - Wikipedia</title>'),
    ]));
    expect(r.ok).toBe(true);
  });

  it('still fails a 404, which IS a claim about the page', async () => {
    const r = await verifyRead(entry, stub([response(404)]));
    expect(r.ok).toBe(false);
    expect(r.throttled).toBeUndefined();
  });

  it('still fails a page whose title does not match what we recorded', async () => {
    const r = await verifyRead(entry, stub([response(200, '<title>Something else entirely</title>')]));
    expect(r.ok).toBe(false);
    expect(r.throttled).toBeUndefined();
    expect(r.error).toContain('Something else entirely');
  });

  /**
   * #493. A video whose owner disabled embedding answers oEmbed with 401 while
   * the video itself is public — three live Stanford and Northwestern lectures
   * did exactly that, and were reported as invented references.
   *
   * The watch page cannot stand in: YouTube serves 200 and an apology for a
   * deleted video, which is why this path calls videos.list rather than a URL.
   */
  describe('a video that disables embedding (#493)', () => {
    const video = { kind: 'video' as const, scope: 'concept' as const, node: 'n',
      title: 'Feature Attribution', author: 'Stanford Online',
      url: 'https://www.youtube.com/watch?v=RFE6xdfJvag' };

    const api = (body: unknown, status = 200) =>
      () => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) } as Response);

    it('is not reported as invented when the attribution checks out', async () => {
      globalThis.fetch = api({ items: [{ snippet: { title: 'Feature Attribution', channelTitle: 'Stanford Online' } }] }) as never;
      const r = await verifyVideoByApi(video, 'RFE6xdfJvag', 'key');
      expect(r.ok).toBe(true);
      expect(r.viaApi).toBe(true);
    });

    it('AN EMPTY items IS THE DELETION — the half a watch-page GET cannot do', async () => {
      globalThis.fetch = api({ items: [] }) as never;
      const r = await verifyVideoByApi(video, 'RFE6xdfJvag', 'key');
      expect(r.ok).toBe(false);
      expect(r.unverifiable).toBeUndefined(); // a real failure, not a soft one
      expect(r.error).toContain('no such video');
    });

    it('still catches attribution drift, which is the whole of ADR-0017', async () => {
      globalThis.fetch = api({ items: [{ snippet: { title: 'Something else', channelTitle: 'Stanford Online' } }] }) as never;
      const r = await verifyVideoByApi(video, 'RFE6xdfJvag', 'key');
      expect(r.ok).toBe(false);
      expect(r.error).toContain('Something else');
    });

    it('without a key says so, rather than calling a live lecture invented', async () => {
      const r = await verifyVideoByApi(video, 'RFE6xdfJvag', undefined);
      expect(r.ok).toBe(false);
      expect(r.unverifiable).toBe(true);
      expect(r.error).toContain('YOUTUBE_API_KEY');
    });
  });

  it('marks a throttled oEmbed the same way, and still calls a 404 a missing video', async () => {
    const video = { ...entry, kind: 'video' as const, url: 'https://www.youtube.com/watch?v=eMlx5fFNoYc' };
    expect((await verifyVideo(video, stub([response(429)]))).throttled).toBe(true);

    const missing = await verifyVideo(video, stub([response(404)]));
    expect(missing.throttled).toBeUndefined();
    expect(missing.error).toContain('no such video');
  });
});

describe('sortFailures separates the network, the host, and the page', () => {
  const urls = ['a', 'b', 'c', 'd', 'e', 'f'];
  const results = new Map<
    string,
    { ok: boolean; status: number; throttled?: boolean; unverifiable?: boolean }
  >([
    ['a', { ok: true, status: 200 }],
    ['b', { ok: false, status: 0 }],
    ['c', { ok: false, status: 429, throttled: true }],
    ['d', { ok: false, status: 404 }],
    ['e', { ok: false, status: 503, throttled: true }],
    ['f', { ok: false, status: 401, unverifiable: true }],
  ]);

  it('puts a rate limit with neither the unreachable nor the dead', () => {
    const { blocked, throttled, real } = sortFailures(urls, results);
    expect(blocked).toEqual(['b']);
    expect(throttled).toEqual(['c', 'e']);
    // The one that must keep failing the build. Fold `throttled` back into this
    // and CI reports a rate-limited page as an unresolvable one again.
    expect(real).toEqual(['d']);
  });

  it('separates a permanent refusal from a transient one (#493)', () => {
    const { throttled, unverifiable, real } = sortFailures(urls, results);
    // A video whose owner disabled embedding will not succeed on a retry, so it
    // must not be reported alongside throttling, which tells a reader to re-run.
    expect(unverifiable).toEqual(['f']);
    expect(throttled).not.toContain('f');
    // And above all not here: `real` is the invented-reference bucket, and a
    // live Stanford lecture landing in it is the defect #493 was filed for.
    expect(real).not.toContain('f');
  });

  it('does not report a success as any kind of failure', () => {
    const { blocked, throttled, unverifiable, real } = sortFailures(['a'], results);
    expect([...blocked, ...throttled, ...unverifiable, ...real]).toEqual([]);
  });
});

/**
 * A host refusing every request is one refusal, not that many dead pages (#577).
 *
 * The links run of 28 Nov 2026 reported 46 d2l.ai pages as dead — every one
 * HTTP 403, index.html among them, while each loaded for a reader. The rule has
 * two limits, and each is pinned from the side that would break it: a lone 403
 * stays dead, and so does a 403 on a host whose other pages answer.
 */
describe('a host refusing every request is not that many dead pages (#577)', () => {
  type Verdict = { ok: boolean; status: number; throttled?: boolean };
  const verdicts = (entries: [string, Verdict][]) => new Map<string, Verdict>(entries);
  const sorted = (results: Map<string, Verdict>) =>
    sortFailures([...results.keys()], markRefusals(results, refusingHosts(results)));

  const adam = 'https://d2l.ai/chapter_optimization/adam.html';
  const index = 'https://d2l.ai/index.html';
  const transformer = 'https://jalammar.github.io/illustrated-transformer/';
  const bert = 'https://jalammar.github.io/illustrated-bert/';
  const gpt2 = 'https://jalammar.github.io/illustrated-gpt2/';

  it('reads two pages on one host, both 403, as the host refusing — unverified, never dead', () => {
    const results = verdicts([
      [adam, { ok: false, status: 403 }],
      [index, { ok: false, status: 403 }],
      [transformer, { ok: true, status: 200 }],
    ]);
    expect(refusingHosts(results)).toEqual([{ host: 'd2l.ai', urls: [adam, index], status: 403 }]);
    const { throttled, real } = sorted(results);
    expect(throttled).toEqual([adam, index]);
    expect(real).toEqual([]);
  });

  it('carries the refusal on the existing throttled flag, and leaves the fetched verdicts alone', () => {
    const results = verdicts([
      [adam, { ok: false, status: 403 }],
      [index, { ok: false, status: 403 }],
    ]);
    const marked = markRefusals(results, refusingHosts(results));
    expect(marked.get(adam)).toEqual({ ok: false, status: 403, throttled: true });
    expect(results.get(adam)?.throttled).toBeUndefined();
  });

  it('keeps a lone 403 dead — one page cannot tell a refusal from a page gone', () => {
    const lone = 'https://distill.pub/2016/augmented-rnns/';
    const results = verdicts([[lone, { ok: false, status: 403 }]]);
    expect(refusingHosts(results)).toEqual([]);
    expect(sorted(results).real).toEqual([lone]);
  });

  it('keeps each 403 dead on a host whose other pages answer', () => {
    const results = verdicts([
      [transformer, { ok: false, status: 403 }],
      [bert, { ok: true, status: 200 }],
      [gpt2, { ok: false, status: 403 }],
    ]);
    expect(refusingHosts(results)).toEqual([]);
    const { throttled, real } = sorted(results);
    expect(real).toEqual([transformer, gpt2]);
    expect(throttled).toEqual([]);
  });

  it('asks for every page to answer 403, not most of them — a 404 beside them keeps them dead', () => {
    const results = verdicts([
      [adam, { ok: false, status: 403 }],
      [index, { ok: false, status: 404 }],
    ]);
    expect(refusingHosts(results)).toEqual([]);
    expect(sorted(results).real).toEqual([adam, index]);
  });

  it('reads a page that got no response as neutral, so the 403s beside it are still the host refusing (#586)', () => {
    // Flipped by #586 (Ajay, 6 Dec): a timeout neither breaks a refusal nor
    // joins it. The 403s are the refusal; the timeout keeps its own verdict.
    const extra = 'https://d2l.ai/chapter_optimization/sgd.html';
    const results = verdicts([
      [adam, { ok: false, status: 403 }],
      [index, { ok: false, status: 403 }],
      [extra, { ok: false, status: 0 }],
    ]);
    expect(refusingHosts(results)).toEqual([{ host: 'd2l.ai', urls: [adam, index], status: 403 }]);
    const { blocked, throttled, real } = sorted(results);
    expect(throttled).toEqual([adam, index]);
    expect(blocked).toEqual([extra]);
    expect(real).toEqual([]);
  });
});

/**
 * The same rule through the command line, which is where the report and the
 * exit code live (#577, acceptance tests 2 and 5).
 *
 * A preload stands in for the network. Every page answers 200 with the title
 * its node recorded — oEmbed answers with the recorded title and author — unless
 * STUB_403, STUB_404 or STUB_429 names its url or its host, or STUB_0 does, and
 * then the request gets no response at all; robots.txt answers 404; every timer
 * fires at once. So nothing here reaches anything, and the
 * 429 retries cost no time.
 *
 * The fixture has one host per rule, and two of them have more entries than
 * pages, because the rule counts pages: d2l.ai with two pages carrying three
 * entries, the host that refuses; distill.pub with ONE page that two concepts
 * share, so a lone 403 stays dead however many concepts point at it; jalammar
 * with three pages, a host that answers; and colah with one page that can
 * really go.
 */
describe('the command line, against a host refusing every request (#577)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'explainers-refused-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  const preload = join(dir, 'no-network.mjs');
  writeFileSync(
    preload,
    [
      "import { readdirSync, readFileSync } from 'node:fs';",
      "import { join } from 'node:path';",
      'const timer = globalThis.setTimeout;',
      'globalThis.setTimeout = (fn, _ms, ...rest) => timer(fn, 0, ...rest);',
      "const hostOf = (url) => new URL(url).hostname.toLowerCase().replace(/^www\\./, '');",
      "const named = (name, url) => (process.env[name] ?? '').split(',').some((s) => s === url || s === hostOf(url));",
      "const nodes = join(process.cwd(), '..', 'content', 'nodes');",
      'const pages = new Map();',
      'const videos = new Map();',
      "for (const f of readdirSync(nodes).filter((f) => f.endsWith('.json'))) {",
      "  for (const e of JSON.parse(readFileSync(join(nodes, f), 'utf8')).explainers ?? []) {",
      '    pages.set(e.url, e);',
      '    const u = new URL(e.url);',
      "    if (e.kind === 'video') videos.set(u.searchParams.get('v') ?? u.pathname.split('/').pop(), e);",
      '  }',
      '}',
      'globalThis.fetch = async (input) => {',
      '  const url = String(input);',
      '  const u = new URL(url);',
      "  if (u.pathname === '/robots.txt') return new Response('', { status: 404 });",
      "  if (named('STUB_0', url)) throw new TypeError('fetch failed');",
      '  for (const status of [403, 404, 429]) {',
      "    if (named('STUB_' + status, url)) return new Response('', { status });",
      '  }',
      "  if (u.pathname === '/oembed') {",
      "    const e = videos.get(new URL(u.searchParams.get('url')).searchParams.get('v'));",
      '    return new Response(JSON.stringify({ title: e.title, author_name: e.author }), { status: 200 });',
      '  }',
      "  return new Response('<title>' + pages.get(url).title + '</title>', { status: 200 });",
      '};',
    ].join('\n'),
  );

  const adam = 'https://d2l.ai/chapter_optimization/adam.html';
  const index = 'https://d2l.ai/index.html';
  const distill = 'https://distill.pub/2016/augmented-rnns/';
  const transformer = 'https://jalammar.github.io/illustrated-transformer/';
  const bert = 'https://jalammar.github.io/illustrated-bert/';
  const gpt2 = 'https://jalammar.github.io/illustrated-gpt2/';
  const lstm = 'https://colah.github.io/posts/2015-08-Understanding-LSTMs/';

  const read = (url: string, title: string) => ({ kind: 'read', scope: 'concept', title, author: 'Fixture', url });
  const shared = read(distill, 'Attention and Augmented Recurrent Neural Networks');
  const book = read(index, 'Dive into Deep Learning');
  const corpus = join(dir, 'corpus');
  mkdirSync(join(corpus, 'content', 'nodes'), { recursive: true });
  mkdirSync(join(corpus, 'web'));
  writeFileSync(
    join(corpus, 'content', 'nodes', 'fixture-a.json'),
    JSON.stringify({
      id: 'fixture-a',
      explainers: [
        read(adam, 'Adam'),
        book,
        shared,
        read(transformer, 'The Illustrated Transformer'),
        read(bert, 'The Illustrated BERT'),
        read(gpt2, 'The Illustrated GPT-2'),
        read(lstm, 'Understanding LSTM Networks'),
      ],
    }),
  );
  writeFileSync(
    join(corpus, 'content', 'nodes', 'fixture-b.json'),
    JSON.stringify({ id: 'fixture-b', explainers: [shared, book] }),
  );

  // The script resolves /content from the working directory, as `npm run`
  // runs it from web/ (CLAUDE.md §7), so a fixture corpus is a directory with
  // a web/ beside its content/.
  const script = join(process.cwd(), 'scripts', 'check-explainers.mjs');
  const run = (cwd: string, stubs: Record<string, string> = {}, args: string[] = []) =>
    spawnSync(process.execPath, ['--import', pathToFileURL(preload).href, script, ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, STUB_0: '', STUB_403: '', STUB_404: '', STUB_429: '', ...stubs },
    });
  const fixture = (stubs?: Record<string, string>, args?: string[]) => run(join(corpus, 'web'), stubs, args);

  // The unverified section's heading and list, up to the blank line that ends
  // it — so "in the same section" is asserted, not merely "somewhere after".
  const unverified = (stderr: string) => {
    const lines = stderr.split('\n');
    const at = lines.findIndex((line) => / page\(s\) were declined by their host and NOT verified:$/.test(line));
    if (at === -1) return [];
    const end = lines.indexOf('', at);
    return lines.slice(at, end === -1 ? undefined : end);
  };

  it('verifies the whole fixture when nothing refuses — so a failure below is the rule, not the harness', () => {
    const r = fixture();
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('✓ 9 explainer(s) across 7 page(s) verified by title');
  });

  it('exits 2 for a refusing host alone, naming it once in the unverified section', () => {
    const r = fixture({ STUB_403: 'd2l.ai' });
    expect(r.status).toBe(2);
    expect(unverified(r.stderr)).toEqual([
      '2 page(s) were declined by their host and NOT verified:',
      '  d2l.ai refused all 2 requests (HTTP 403) — unverified, not dead',
    ]);
    // Once: the host, never its pages one by one.
    expect(r.stderr.match(/d2l\.ai/g)).toHaveLength(1);
    // Pages in the refusal, entries in the blast radius: 2 pages carry 3.
    expect(r.stderr).toContain('5 of 7 page(s) verified; 3 explainer(s) went unverified.');
    expect(r.stderr).not.toContain('✗');
    expect(r.stdout).not.toContain('✓');
  });

  it('reports the refusal in the same section as a 429', () => {
    const r = fixture({ STUB_403: 'd2l.ai', STUB_429: transformer });
    expect(r.status).toBe(2);
    expect(unverified(r.stderr)).toEqual([
      '3 page(s) were declined by their host and NOT verified:',
      '  d2l.ai refused all 2 requests (HTTP 403) — unverified, not dead',
      `  ${transformer} — HTTP 429, after retrying`,
    ]);
  });

  it('exits 1 when a page is really gone, and still reports the refusal as unverified', () => {
    const r = fixture({ STUB_403: 'd2l.ai', STUB_404: lstm });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(`✗ ${lstm}\n      HTTP 404`);
    expect(r.stderr).toContain('d2l.ai refused all 2 requests (HTTP 403) — unverified, not dead');
    expect(r.stderr).toContain('1 of 7 page(s) could not be verified, affecting 1 explainer(s).');
  });

  it('keeps a lone 403 dead and exits 1, even with two concepts on the page', () => {
    const r = fixture({ STUB_403: distill });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(`✗ ${distill}\n      HTTP 403\n      2 concept(s)`);
    expect(r.stderr).not.toContain('refused all');
  });

  it('keeps each 403 dead and exits 1 on a host whose other pages answer', () => {
    const r = fixture({ STUB_403: `${transformer},${gpt2}` });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(`✗ ${transformer}\n      HTTP 403`);
    expect(r.stderr).toContain(`✗ ${gpt2}\n      HTTP 403`);
    expect(r.stderr).not.toContain('refused all');
  });

  it('replays the links run of 28 Nov on the real corpus: a whole host refused, not its pages dead', () => {
    // The host with the most `read` pages, which today is d2l.ai — 46 pages
    // carrying 134 explainers, the run itself. Chosen by size rather than by
    // name, so a later content PR that replaces d2l.ai's explainers does not
    // fail a web test.
    const explainers = readExplainers();
    const pagesOn = (host: string) => new Set(explainers.filter((e) => hostOf(e.url) === host).map((e) => e.url));
    const largest = [...new Set(explainers.filter((e) => e.kind === 'read').map((e) => hostOf(e.url)))].reduce(
      (a, b) => (pagesOn(b).size > pagesOn(a).size ? b : a),
    );
    const pages = pagesOn(largest).size;
    const entries = explainers.filter((e) => hostOf(e.url) === largest).length;
    const allPages = new Set(explainers.map((e) => e.url)).size;
    // The rule's own minimum. Below it this replay would prove nothing.
    expect(pages).toBeGreaterThanOrEqual(2);

    const r = run(process.cwd(), { STUB_403: largest });
    expect(r.status).toBe(2);
    expect(unverified(r.stderr)).toEqual([
      `${pages} page(s) were declined by their host and NOT verified:`,
      `  ${largest} refused all ${pages} requests (HTTP 403) — unverified, not dead`,
    ]);
    expect(r.stderr).toContain(
      `${allPages - pages} of ${allPages} page(s) verified; ${entries} explainer(s) went unverified.`,
    );
    expect(r.stderr).not.toContain('✗');
  });

  /**
   * `links` reads unverified as a warning and dead as a failure (#591, Ajay,
   * 6 Dec). The flag turns exit 2 into exit 0 plus one GitHub annotation, and
   * touches nothing that exits 1.
   */
  describe('--warn-unverified: an unverified page is a warning, a dead one still fails (#591)', () => {
    const warn = ['--warn-unverified'];
    const annotations = (stdout: string) =>
      stdout.split('\n').filter((line) => line.startsWith('::warning title=explainers unverified::'));

    it('all pages verified: exit 0, no warning', () => {
      const r = fixture({}, warn);
      expect(r.status).toBe(0);
      expect(r.stdout).toContain('✓ 9 explainer(s) across 7 page(s) verified by title');
      expect(r.stdout + r.stderr).not.toContain('::warning');
    });

    it('a host refusing every request: exit 0, one warning naming the host and the count', () => {
      const r = fixture({ STUB_403: 'd2l.ai' }, warn);
      expect(r.status).toBe(0);
      expect(annotations(r.stdout)).toEqual(['::warning title=explainers unverified::2 page(s) unverified: d2l.ai']);
      // The report is the same one exit 2 prints.
      expect(unverified(r.stderr)).toEqual([
        '2 page(s) were declined by their host and NOT verified:',
        '  d2l.ai refused all 2 requests (HTTP 403) — unverified, not dead',
      ]);
      expect(r.stdout).not.toContain('✓');
    });

    it('the same refusal without the flag still exits 2, with no warning', () => {
      const r = fixture({ STUB_403: 'd2l.ai' });
      expect(r.status).toBe(2);
      expect(r.stdout + r.stderr).not.toContain('::warning');
    });

    it.each([
      ['a lone 403', { STUB_403: `d2l.ai,${distill}` }, distill],
      ['a 404', { STUB_403: 'd2l.ai', STUB_404: lstm }, lstm],
    ])('a dead page (%s) beside a refusing host: exit 1, flag or not', (_, stubs, gone) => {
      const r = fixture(stubs, warn);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain(`✗ ${gone}`);
      expect(r.stderr).toContain('d2l.ai refused all 2 requests (HTTP 403) — unverified, not dead');
      expect(r.stdout + r.stderr).not.toContain('::warning');
    });

    it('429 on every page of a host: exit 0 with the warning', () => {
      const r = fixture({ STUB_429: 'jalammar.github.io' }, warn);
      expect(r.status).toBe(0);
      expect(annotations(r.stdout)).toEqual([
        '::warning title=explainers unverified::3 page(s) unverified: jalammar.github.io',
      ]);
    });
  });

  /**
   * A page with no answer is neutral (#586, decided by Ajay on #584, 6 Dec).
   *
   * The numbers are the issue's own: 45 403s and one more page, on a host of 46,
   * because that is the d2l.ai run one timeout would have turned back into 45
   * dead pages. jalammar carries four pages of its own, for the case where the
   * only 403 on a host sits beside timeouts and nothing else.
   */
  describe('a page that got no answer neither breaks a refusal nor counts toward one (#586)', () => {
    const book = Array.from({ length: 46 }, (_, i) => `https://d2l.ai/chapter_${String(i).padStart(2, '0')}/index.html`);
    const posts = ['transformer', 'bert', 'gpt2', 'word2vec'].map((p) => `https://jalammar.github.io/illustrated-${p}/`);
    const last = book[45] ?? '';
    const refusals = book.slice(0, 45).join(',');

    const big = join(dir, 'big');
    mkdirSync(join(big, 'content', 'nodes'), { recursive: true });
    mkdirSync(join(big, 'web'));
    writeFileSync(
      join(big, 'content', 'nodes', 'fixture-big.json'),
      JSON.stringify({
        id: 'fixture-big',
        explainers: [
          ...book.map((url, i) => read(url, `Dive into Deep Learning, chapter ${String(i).padStart(2, '0')}`)),
          ...posts.map((url, i) => read(url, `The Illustrated Post ${i}`)),
        ],
      }),
    );
    const bigRun = (stubs: Record<string, string>) => run(join(big, 'web'), stubs);

    it('45 × 403 and 1 timeout: the host is refusing, the timeout is listed on its own, exit 2', () => {
      const r = bigRun({ STUB_403: refusals, STUB_0: last });
      expect(r.status).toBe(2);
      expect(unverified(r.stderr)).toEqual([
        '46 page(s) were declined by their host and NOT verified:',
        '  d2l.ai refused 45 of 46 requests (HTTP 403) — unverified, not dead',
        `  ${last} — no response, unverified`,
      ]);
      expect(r.stderr).toContain('4 of 50 page(s) verified; 46 explainer(s) went unverified.');
      expect(r.stderr).not.toContain('✗');
    });

    it('45 × 403 and 1 × 429: the host is refusing, the 429 keeps its own verdict, exit 2', () => {
      const r = bigRun({ STUB_403: refusals, STUB_429: last });
      expect(r.status).toBe(2);
      expect(unverified(r.stderr)).toEqual([
        '46 page(s) were declined by their host and NOT verified:',
        '  d2l.ai refused 45 of 46 requests (HTTP 403) — unverified, not dead',
        `  ${last} — HTTP 429, after retrying`,
      ]);
      expect(r.stderr).not.toContain('✗');
    });

    it('1 × 403 and 3 timeouts: not refusing — timeouts never count toward the two, so the 403 stays dead, exit 1', () => {
      const [lone, ...silent] = posts;
      const r = bigRun({ STUB_403: lone ?? '', STUB_0: silent.join(',') });
      expect(r.status).toBe(1);
      expect(r.stderr).toContain(`✗ ${lone}\n      HTTP 403`);
      expect(r.stderr).not.toContain('refused');
    });

    it('45 × 403 and 1 × 200: not refusing — a page that answers breaks it, so all 45 stay dead, exit 1', () => {
      const r = bigRun({ STUB_403: refusals });
      expect(r.status).toBe(1);
      expect(r.stderr.match(/✗ https:\/\/d2l\.ai\//g)).toHaveLength(45);
      expect(r.stderr).not.toContain('refused');
    });
  });
});

/**
 * #594. d2l.ai reorganised the book: 19 of its 46 pages now carry a different
 * title, covering 59 explainer entries (#592's laptop check). GitHub's runners
 * cannot see it — d2l.ai answers them 403 (#577) — so this pins the retitle
 * against what the pages said on 7 Dec instead.
 *
 * The fixture is #592's table, copied verbatim, section number and all: the
 * stored title deliberately drops both the number and the site suffix, and
 * `verifyRead`'s substring match is what lets the two meet.
 */
describe('the d2l.ai explainers match the reorganised book (#594)', () => {
  const D2L_TITLES: Record<string, string> = {
    'chapter_optimization/optimization-intro.html': '9.1  Landscapes and Gradient Descent',
    'chapter_computational-performance/hybridize.html': '13.3  Computation Graphs and Compilation',
    'chapter_multilayer-perceptrons/backprop.html': '4.3  Backpropagation',
    'chapter_convolutional-modern/batch-norm.html': '7.3  Normalization Layers',
    'chapter_optimization/minibatch-sgd.html': '9.2  Stochastic and Minibatch Gradient Descent',
    'chapter_recurrent-modern/beam-search.html': '8.6  Decoding and Generation',
    'chapter_attention-mechanisms-and-transformers/transformer.html': '11.1  The Transformer Block',
    'chapter_recurrent-modern/machine-translation-and-dataset.html': '12.2  Sequence-to-Sequence Learning',
    'chapter_recurrent-modern/encoder-decoder.html': '12.2  Sequence-to-Sequence Learning',
    'chapter_optimization/lr-scheduler.html': '9.7  Schedules',
    'chapter_reinforcement-learning/mdp.html': '14.1  Markov Decision Processes',
    'chapter_attention-mechanisms-and-transformers/multihead-attention.html': '10.3  Self-Attention and Multiple Heads',
    'chapter_attention-mechanisms-and-transformers/vision-transformer.html': '11.5  Vision Transformer (ViT)',
    'chapter_attention-mechanisms-and-transformers/self-attention-and-positional-encoding.html': '10.4  Positional Information',
    'chapter_reinforcement-learning/qlearning.html': '14.3  Temporal-Difference Learning',
    'chapter_convolutional-modern/resnet.html': '7.4  Residual Networks',
    'chapter_recurrent-modern/seq2seq.html': '12.2  Sequence-to-Sequence Learning',
    'chapter_optimization/sgd.html': '9.2  Stochastic and Minibatch Gradient Descent',
    'chapter_recurrent-neural-networks/text-sequence.html': '8.2  From Text to Tokens',
  };
  const page = (url: string) => D2L_TITLES[url.replace('https://d2l.ai/', '')];

  const checked: { node: string; url: string; scope: string; ok: boolean; error?: string }[] = [];

  beforeAll(async () => {
    const entries = (readExplainers() as Explainer[]).filter(
      (e) => e.url.startsWith('https://d2l.ai/') && page(e.url) !== undefined,
    );
    for (const e of entries) {
      const title = page(e.url) ?? '';
      const r = await verifyRead(e, {
        fetchImpl: async () => response(200, `<title>${title} – Dive into Deep Learning</title>`),
        sleep: async () => {},
      });
      checked.push({ node: e.node, url: e.url, scope: e.scope, ok: r.ok, error: r.error });
    }
  });

  it('passes every entry on the 19 retitled pages', () => {
    const failing = checked.filter((c) => !c.ok).map((c) => `${c.node}: ${c.url} — ${c.error ?? ''}`);
    expect(failing).toEqual([]);
  });

  it('verified exactly 59 entries: 37 domain, 22 concept', () => {
    const ok = checked.filter((c) => c.ok);
    expect({
      total: ok.length,
      domain: ok.filter((c) => c.scope === 'domain').length,
      concept: ok.filter((c) => c.scope === 'concept').length,
    }).toEqual({ total: 59, domain: 37, concept: 22 });
  });
});
