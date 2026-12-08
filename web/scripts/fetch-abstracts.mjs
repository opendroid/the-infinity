/**
 * Saves every cited paper's arXiv title and abstract to one JSON file (#581).
 *
 *   node scripts/fetch-abstracts.mjs                      # → citation-abstracts.json
 *   node scripts/fetch-abstracts.mjs --out <path>
 *
 * WHAT IT IS FOR. #562 read 20 random citations and found 3 wrong, so every one
 * of the 800 is to be screened against its paper's abstract (#582, #583). The
 * session that screens them cannot reach arXiv; GitHub Actions can. So this runs
 * from `.github/workflows/citation-abstracts.yml`, by hand only, and the file it
 * writes is uploaded as a workflow artifact — third-party text, needed for days,
 * kept out of the repository. web/.gitignore ignores the default path.
 *
 * IT FETCHES TEXT AND NOTHING ELSE. No LLM is called here or anywhere downstream
 * of it in this repository (CLAUDE.md §3).
 *
 * THE SAME CLIENT AS `check:citations --identity`, imported rather than copied:
 * batches of at most ARXIV_BATCH ids, at least ARXIV_GAP_SECONDS apart (longer
 * if robots.txt says so), a retry after RETRY_BACKOFF_SECONDS, a split in half
 * after that, and no request started after IDENTITY_DEADLINE_MS. Only the parse
 * differs — this keeps `<summary>` too — and the User-Agent, which names this
 * script.
 *
 * IT NEVER REPORTS A PAPER IT DID NOT FETCH. Exit 0 only when every arXiv ref in
 * the corpus has a title and an abstract in the file. Anything else — refused,
 * unanswered, stopped by the deadline, answered without a summary — goes in
 * `missing` with its reason, and the run exits 2. The file is written either
 * way, so a partial run is still usable and says what it lacks.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  IDENTITY_DEADLINE_MS,
  arxivClient,
  arxivId,
  asSent,
  entryText,
  lookUp,
  oneLine,
  paperKey,
  parseFeed,
  readCitations,
} from './check-citations.mjs';

/** Named, so arXiv can see whose script this is and where to say so. */
export const USER_AGENT = 'the-infinity fetch-abstracts (+https://github.com/opendroid/the-infinity)';

/** Where the file goes when `--out` does not say: web/, as `npm run` runs it. */
export const DEFAULT_OUT = 'citation-abstracts.json';

/**
 * @typedef {object} Abstract
 * @property {string | null} title
 * @property {string | null} abstract
 */

/**
 * Each paper's title and abstract from an arXiv Atom answer, keyed by
 * `paperKey`. The abstract is the entry's `<summary>`; both have every run of
 * whitespace — arXiv wraps long text across lines — collapsed to one space.
 * Nothing else in the entry is kept.
 *
 * @param {string} xml
 * @returns {Map<string, Abstract>}
 */
export function parseAbstracts(xml) {
  const collapsed = (/** @type {string | null} */ text) => (text === null ? null : oneLine(text) || null);
  return parseFeed(xml, (entry) => ({
    title: collapsed(entryText(entry, 'title')),
    abstract: collapsed(entryText(entry, 'summary')),
  }));
}

/**
 * @typedef {object} Report
 * @property {string} generated_at
 * @property {number} count papers in `papers`, each with a title and an abstract
 * @property {Record<string, { title: string, abstract: string }>} papers by ref, as the nodes spell it
 * @property {Record<string, string>} missing by ref: why there is no abstract for it
 */

/**
 * Every arXiv ref's title and abstract, or why there is none, as the file this
 * script writes; `code` is the exit code: 0 when `missing` is empty, else 2.
 *
 * ONE LOOKUP PER PAPER: a ref cited on twelve nodes is asked once and written
 * once, keyed by the ref exactly as the nodes spell it.
 *
 * @param {{ ref: string }[]} citations
 * @param {import('./check-citations.mjs').IdentityOptions} [opts]
 * @returns {Promise<{ code: 0 | 2, report: Report }>}
 */
export async function fetchAbstracts(citations, opts = {}) {
  const refs = [...new Set(citations.map((c) => c.ref).filter((ref) => ref.startsWith('arXiv:')))].sort();
  /** @type {Report['papers']} */
  const papers = {};
  /** @type {Report['missing']} */
  const missing = {};

  // A ref that says arXiv but is not an id is not dropped: it is missing, and
  // says why. `check:citations --offline` already fails a pull request on one.
  const ids = new Map();
  for (const ref of refs) {
    const id = arxivId(ref);
    if (id === null) missing[ref] = 'not a well-formed arXiv id, so it was not asked for';
    else if (!ids.has(paperKey(id))) ids.set(paperKey(id), id);
  }

  if (ids.size > 0) {
    const { now = Date.now, deadlineMs = IDENTITY_DEADLINE_MS } = opts;
    const late = `run deadline (${deadlineMs / 60_000} min) reached before this paper was asked`;
    const ask = arxivClient({ ...opts, parse: parseAbstracts, userAgent: USER_AGENT }, now() + deadlineMs, late);
    const { titles, refused, unchecked } = await lookUp([...ids.values()].map(asSent), ask);

    for (const ref of refs) {
      const id = arxivId(ref);
      if (id === null) continue;
      const paper = paperKey(id);
      const got = /** @type {Abstract | null | undefined} */ (titles.get(paper));
      if (refused.has(paper)) missing[ref] = `arXiv refused this id: "${refused.get(paper)}"`;
      else if (unchecked.has(paper)) missing[ref] = /** @type {string} */ (unchecked.get(paper));
      else if (got == null) missing[ref] = 'arXiv returned no entry for this id';
      else if (got.abstract === null) missing[ref] = 'arXiv returned this id with no abstract';
      else if (got.title === null) missing[ref] = 'arXiv returned this id with no title';
      else papers[ref] = { title: got.title, abstract: got.abstract };
    }
  }

  const count = Object.keys(papers).length;
  return {
    code: Object.keys(missing).length === 0 ? 0 : 2,
    report: { generated_at: new Date().toISOString(), count, papers, missing },
  };
}

/**
 * The line a run ends on. A partial run never reads as a complete one.
 *
 * @param {Report} report
 * @returns {string}
 */
export function summaryLine(report) {
  const lacking = Object.keys(report.missing).length;
  const total = report.count + lacking;
  if (total === 0) return '· no arXiv citations in /content/nodes — nothing to fetch (this is not a pass)';
  if (lacking === 0) return `✓ ${report.count} of ${total} arXiv ref(s) have a title and an abstract`;
  return `✗ ${lacking} of ${total} arXiv ref(s) have NO abstract in the file — see "missing" for why; ${report.count} do`;
}

/** `--out <path>`, or the default. */
function outPath(argv) {
  const at = argv.indexOf('--out');
  if (at === -1) return DEFAULT_OUT;
  const path = argv[at + 1];
  if (path === undefined || path.startsWith('--')) throw new Error('--out needs a path');
  return path;
}

async function main() {
  const out = resolve(process.cwd(), outPath(process.argv.slice(2)));
  const { code, report } = await fetchAbstracts(readCitations());
  writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  for (const [ref, why] of Object.entries(report.missing)) console.error(`  ✗ ${ref}: ${why}`);
  (code === 0 ? console.log : console.error)(summaryLine(report));
  console.log(`  written to ${out}`);
  // exitCode, not exit(): exit() can drop output still queued for a pipe.
  process.exitCode = code;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
