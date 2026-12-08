import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { ARXIV_BATCH, ARXIV_GAP_SECONDS, readCitations } from '../../scripts/check-citations.mjs';
import {
  USER_AGENT,
  fetchAbstracts,
  parseAbstracts,
  summaryLine,
} from '../../scripts/fetch-abstracts.mjs';

/**
 * The abstracts fetch (#581): every cited paper's arXiv title and abstract, for
 * the screening in #582 and #583.
 *
 * NONE OF THIS TOUCHES THE NETWORK, for the reason citation-identity.test.ts
 * gives: the fetch is injected, the clock is fake, and the first dispatched run
 * of citation-abstracts.yml is what tests arXiv itself. The batching, spacing,
 * retry and deadline are check:citations' own and are proved there; this proves
 * that they are the ones used, and what the file says.
 */

const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name), 'utf8');

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** An Atom answer holding these papers, each with a title and a summary. */
function feed(entries: [id: string, title: string, summary: string | null][]): string {
  const body = entries
    .map(
      ([id, title, summary]) =>
        `<entry><id>http://arxiv.org/abs/${id}v2</id><title>${escapeXml(title)}</title>` +
        (summary === null ? '' : `<summary>${escapeXml(summary)}</summary>`) +
        '</entry>',
    )
    .join('');
  return `<feed xmlns="http://www.w3.org/2005/Atom"><title type="html">ArXiv Query: a test</title>${body}</feed>`;
}

interface Call {
  url: string;
  at: number;
  headers: Record<string, string>;
}

/**
 * A fake export API: answers each lookup with the papers in `held` it asks
 * about, on a fake clock. robots.txt is a 404; `fail` makes every request throw.
 */
function fakeArxiv(held: Record<string, [title: string, summary: string | null]>, fail?: Error) {
  let now = 0;
  const calls: Call[] = [];
  const answer = (status: number, body: string) => ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    text: async () => body,
  });
  const fetchImpl = async (url: string, init: { headers: Record<string, string> }) => {
    calls.push({ url, at: now, headers: init.headers });
    if (fail) throw fail;
    if (url.endsWith('/robots.txt')) return answer(404, '');
    const ids = (new URL(url).searchParams.get('id_list') ?? '').split(',');
    return answer(
      200,
      feed(ids.flatMap((id) => (held[id] === undefined ? [] : [[id, ...held[id]] as [string, string, string | null]]))),
    );
  };
  const sleep = async (ms: number) => {
    now += ms;
  };
  return { fetchImpl, sleep, calls, now: () => now };
}

const cite = (ref: string) => ({ ref });

describe('parseAbstracts reads each entry’s <summary> as its abstract', () => {
  it('keeps the title and the summary of every entry in arXiv’s own answer shape', () => {
    const papers = parseAbstracts(fixture('arxiv-id-list.xml'));
    expect([...papers.keys()]).toEqual(['1706.03762', '1810.04805', 'cs/9605103']);
    expect(papers.get('1706.03762')).toEqual({
      title: 'Attention Is All You Need',
      abstract: '(abstract elided from the fixture)',
    });
  });

  it('collapses every run of whitespace — the line breaks arXiv wraps with — to one space', () => {
    const papers = parseAbstracts(
      feed([['2001.00001', ' A  Long\n  Title\tHere ', '  We propose\n  a thing.\n\n  It\t works.  \n']]),
    );
    expect(papers.get('2001.00001')).toEqual({ title: 'A Long Title Here', abstract: 'We propose a thing. It works.' });
    // The fixture's BERT title is wrapped across two lines, the way arXiv sends it.
    expect(parseAbstracts(fixture('arxiv-id-list.xml')).get('1810.04805')?.title).toBe(
      'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
    );
  });

  it('decodes XML entities in the abstract', () => {
    const papers = parseAbstracts(feed([['2001.00001', 'T', 'a < b & c']]));
    expect(papers.get('2001.00001')?.abstract).toBe('a < b & c');
  });

  it('gives an entry with no <summary> a null abstract, never the feed’s or another entry’s', () => {
    const papers = parseAbstracts(feed([['2001.00001', 'T', null]]));
    expect(papers.get('2001.00001')).toEqual({ title: 'T', abstract: null });
  });

  it('reads no paper from an error answer', () => {
    expect(parseAbstracts(fixture('arxiv-error.xml')).size).toBe(0);
  });
});

describe('fetchAbstracts writes what it fetched, and only that', () => {
  const held: Record<string, [string, string | null]> = {
    '1706.03762': ['Attention Is All You Need', 'The dominant sequence\n transduction models…'],
    '1810.04805': ['BERT', 'We introduce a new language representation model.'],
  };

  it('exits 0 with every ref in `papers`, keyed as the nodes spell it, holding title and abstract alone', async () => {
    const arxiv = fakeArxiv(held);
    const { code, report } = await fetchAbstracts(
      [cite('arXiv:1810.04805'), cite('arXiv:1706.03762'), cite('arXiv:1706.03762')],
      arxiv,
    );
    expect(code).toBe(0);
    expect(Object.keys(report).sort()).toEqual(['count', 'generated_at', 'missing', 'papers']);
    expect(report.count).toBe(2);
    expect(report.missing).toEqual({});
    expect(report.papers).toEqual({
      'arXiv:1706.03762': { title: 'Attention Is All You Need', abstract: 'The dominant sequence transduction models…' },
      'arXiv:1810.04805': { title: 'BERT', abstract: 'We introduce a new language representation model.' },
    });
    expect(new Date(report.generated_at).toISOString()).toBe(report.generated_at);
    expect(summaryLine(report)).toBe('✓ 2 of 2 arXiv ref(s) have a title and an abstract');
  });

  it('puts a ref arXiv does not return in `missing`, with why, and exits 2', async () => {
    const arxiv = fakeArxiv(held);
    const { code, report } = await fetchAbstracts([cite('arXiv:1706.03762'), cite('arXiv:2401.99999')], arxiv);
    expect(code).toBe(2);
    expect(report.count).toBe(1);
    expect(Object.keys(report.papers)).toEqual(['arXiv:1706.03762']);
    expect(report.missing).toEqual({ 'arXiv:2401.99999': 'arXiv returned no entry for this id' });
    expect(summaryLine(report)).toMatch(/^✗ 1 of 2 arXiv ref\(s\) have NO abstract/);
  });

  it('exits 2 for an entry arXiv returns without a summary — a title alone is not an abstract', async () => {
    const arxiv = fakeArxiv({ '2001.00001': ['A Title', null] });
    const { code, report } = await fetchAbstracts([cite('arXiv:2001.00001')], arxiv);
    expect(code).toBe(2);
    expect(report.papers).toEqual({});
    expect(report.missing).toEqual({ 'arXiv:2001.00001': 'arXiv returned this id with no abstract' });
  });

  it('exits 2 with every ref missing, and no success line, when nothing can be reached', async () => {
    const arxiv = fakeArxiv(held, new TypeError('fetch failed'));
    const { code, report } = await fetchAbstracts([cite('arXiv:1706.03762'), cite('arXiv:1810.04805')], {
      ...arxiv,
      deadlineMs: 60_000,
    });
    expect(code).toBe(2);
    expect(report.count).toBe(0);
    expect(Object.keys(report.missing)).toEqual(['arXiv:1706.03762', 'arXiv:1810.04805']);
    expect(summaryLine(report)).not.toContain('✓');
  });

  it('a ref that says arXiv but is no id is missing, not dropped', async () => {
    const { code, report } = await fetchAbstracts([cite('arXiv:not-an-id')], fakeArxiv({}));
    expect(code).toBe(2);
    expect(report.missing['arXiv:not-an-id']).toMatch(/not a well-formed arXiv id/);
  });

  it('asks through check:citations’ client: its batches and its gap, under this script’s name', async () => {
    // Fifty-one papers: three balanced batches of 17, as --identity cuts them.
    const many: Record<string, [string, string]> = {};
    for (let i = 1; i <= 51; i += 1) many[`2001.${String(i).padStart(5, '0')}`] = [`Paper ${i}`, `Abstract ${i}`];
    const arxiv = fakeArxiv(many);
    const { code, report } = await fetchAbstracts(
      Object.keys(many).map((id) => cite(`arXiv:${id}`)),
      arxiv,
    );
    expect(code).toBe(0);
    expect(report.count).toBe(51);
    const lookups = arxiv.calls.filter((c) => c.url.includes('id_list='));
    expect(lookups.map((c) => new URL(c.url).searchParams.get('id_list')!.split(',').length)).toEqual([17, 17, 17]);
    expect(lookups.every((c) => new URL(c.url).searchParams.get('id_list')!.split(',').length <= ARXIV_BATCH)).toBe(true);
    const at = arxiv.calls.map((c) => c.at);
    expect(at.slice(1).every((t, i) => t - at[i]! >= ARXIV_GAP_SECONDS * 1000)).toBe(true);
    expect(arxiv.calls.every((c) => c.headers['User-Agent'] === USER_AGENT)).toBe(true);
  });
});

describe('the command line (#581)', () => {
  // The real script on the real corpus, with a preload standing in for arXiv:
  // it answers every lookup with each paper it is asked for EXCEPT the corpus's
  // first ref, and runs every timer at once. So the run is twenty lookups, and
  // the file it writes must say exactly one paper is missing.
  const dir = mkdtempSync(join(tmpdir(), 'citation-abstracts-'));
  const preload = join(dir, 'stub-arxiv.mjs');
  const refs = [...new Set(readCitations().map((c: { ref: string }) => c.ref))].sort();
  const absent = refs[0]!.slice('arXiv:'.length);
  writeFileSync(
    preload,
    [
      'globalThis.setTimeout = (fn, ms, ...rest) => setImmediate(fn, ...rest);',
      'globalThis.fetch = async (url) => {',
      '  const u = new URL(String(url));',
      "  if (u.pathname.endsWith('/robots.txt')) return new Response('', { status: 404 });",
      `  const ids = (u.searchParams.get('id_list') ?? '').split(',').filter((id) => id && id !== ${JSON.stringify(absent)});`,
      "  const entry = (id) => '<entry><id>http://arxiv.org/abs/' + id + 'v1</id><title>T ' + id + '</title><summary>\\n  A ' + id + '\\n</summary></entry>';",
      "  return new Response('<feed>' + ids.map(entry).join('') + '</feed>', { status: 200 });",
      '};',
    ].join('\n'),
  );
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('writes the file even when it exits 2, with the missing ref named and the rest fetched', () => {
    const out = join(dir, 'abstracts.json');
    const r = spawnSync(
      process.execPath,
      ['--import', pathToFileURL(preload).href, 'scripts/fetch-abstracts.mjs', '--out', out],
      { cwd: process.cwd(), encoding: 'utf8' },
    );
    expect(r.status).toBe(2);
    const report = JSON.parse(readFileSync(out, 'utf8'));
    expect(report.count).toBe(refs.length - 1);
    expect(Object.keys(report.missing)).toEqual([refs[0]]);
    expect(Object.keys(report.papers)).toHaveLength(refs.length - 1);
    expect(report.papers[refs[1]!]).toEqual({ title: `T ${refs[1]!.slice(6)}`, abstract: `A ${refs[1]!.slice(6)}` });
    expect(r.stderr).toContain(`✗ ${refs[0]}: arXiv returned no entry for this id`);
    expect(r.stderr).toMatch(new RegExp(`✗ 1 of ${refs.length} arXiv ref\\(s\\) have NO abstract`));
    expect(r.stdout).not.toContain('✓');
  });
});
