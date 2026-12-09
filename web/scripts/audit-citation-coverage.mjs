/**
 * Checks that a citation audit covers exactly the (node, citation) pairs in an
 * id range of the corpus (#582).
 *
 *   node web/scripts/audit-citation-coverage.mjs docs/audits/citation-claims.md --before lottery-ticket-hypothesis
 *   node web/scripts/audit-citation-coverage.mjs docs/audits/citation-claims.md --from lottery-ticket-hypothesis
 *
 * An audit row is `| node | ref | verdict | reason |`, one per pair. This exits
 * 0 only when the rows whose node falls in the range are exactly the pairs the
 * corpus has there — none missing, none extra, none twice — and every one of
 * them carries an allowed verdict. Anything else exits 1 and names what
 * differs.
 *
 * WHY A RANGE. The screen is two issues, split at an id (#582 before
 * `lottery-ticket-hypothesis`, #583 from it), landing in the same file on their
 * own schedules. Each half has to be checkable without the other, so rows
 * outside the range are ignored entirely, verdict included — the same reason
 * audit-coverage.mjs ignores templates it was not asked about.
 *
 * WHAT IT DELIBERATELY DOES NOT CHECK: whether a verdict is right, or whether a
 * flag's reason says enough. That is the judgment the audit records and Ajay
 * confirms; a script that graded it would be a second audit nobody reviewed.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cellsOf, isSeparator, unquote } from './audit-coverage.mjs';

// Resolved from this file for the reason audit-coverage.mjs gives: the
// acceptance test runs this from the repo root and npm runs from /web.
const NODES_DIR = fileURLToPath(new URL('../../content/nodes/', import.meta.url));

/** The header that marks a table as audit rows. Any other table is prose. */
export const HEADER = ['node', 'ref', 'verdict', 'reason'];

/** The four verdicts #582 defines. Confirming a flag happens elsewhere. */
export const VERDICTS = ['supports', 'weak', 'flag', 'no-abstract'];

/**
 * @typedef {object} CitationRow
 * @property {string} node
 * @property {string} ref
 * @property {string} verdict
 * @property {string} reason
 * @property {number} line  1-based, so a message points where an editor does
 */

/**
 * @typedef {{ kind: 'before' | 'from', id: string }} Range
 * `before` is every id that sorts strictly below `id`; `from` is `id` and
 * everything above it, so the two halves of one split never overlap or leave a
 * gap. Sorting is JavaScript's string order, which for kebab-case ASCII ids is
 * the order `ls` and every other tool here uses.
 */

/**
 * @param {Range} range
 * @returns {(id: string) => boolean}
 */
const inRange = (range) => (range.kind === 'before' ? (id) => id < range.id : (id) => id >= range.id);

/**
 * Every row of every audit table in a markdown document.
 *
 * Same reading as audit-coverage.mjs, with this audit's header: a row with the
 * wrong number of cells is reported rather than skipped, because a row this
 * reader drops would be a pair the audit silently stops covering.
 *
 * @param {string} markdown
 * @returns {{ rows: CitationRow[], problems: string[] }}
 */
export function auditRows(markdown) {
  const lines = markdown.split('\n');
  /** @type {CitationRow[]} */
  const rows = [];
  /** @type {string[]} */
  const problems = [];

  for (let i = 0; i < lines.length; i += 1) {
    const header = cellsOf(lines[i] ?? '');
    if (header === null || header.join('|').toLowerCase() !== HEADER.join('|')) continue;

    if (!isSeparator(cellsOf(lines[i + 1] ?? ''))) {
      problems.push(`line ${i + 1}: an audit header with no |---| row under it is not a table`);
      continue;
    }

    let j = i + 2;
    for (; j < lines.length; j += 1) {
      const cells = cellsOf(lines[j] ?? '');
      if (cells === null) break;
      const [node, ref, verdict, reason = ''] = cells;
      // Three cells is a `supports` row whose empty reason has no cell of its
      // own. More than four is a reason with a bare pipe.
      if (node === undefined || ref === undefined || verdict === undefined || cells.length > HEADER.length) {
        const hint = cells.length > HEADER.length ? ' — write a pipe inside a reason as \\|' : '';
        problems.push(`line ${j + 1}: expected ${HEADER.length} cells, found ${cells.length}${hint}`);
        continue;
      }
      rows.push({ node: unquote(node), ref: unquote(ref), verdict, reason, line: j + 1 });
    }
    i = j;
  }
  return { rows, problems };
}

/**
 * What differs between an audit's rows and the corpus, inside one id range.
 *
 * @param {CitationRow[]} rows
 * @param {Range} range
 * @param {{ id: string, refs: string[] }[]} nodes
 * @returns {string[]} one message per difference; empty means an exact cover
 */
export function coverageProblems(rows, range, nodes) {
  const problems = [];
  const within = inRange(range);
  const refsOf = new Map(nodes.map((n) => [n.id, n.refs]));

  // A misspelt bound still splits the ids somewhere, so the check would pass
  // or fail for a reason nobody intended — and `--from zzz` would select no
  // pairs and no rows, which is an exact cover. The bound has to be a node.
  if (!refsOf.has(range.id)) {
    problems.push(`range: no node has the id "${range.id}" — is the name right?`);
  }

  /** @type {Map<string, number[]>} */
  const linesOf = new Map();
  for (const row of rows) {
    if (!within(row.node)) continue;
    const key = `${row.node} ${row.ref}`;
    linesOf.set(key, [...(linesOf.get(key) ?? []), row.line]);

    const refs = refsOf.get(row.node);
    if (refs === undefined) {
      problems.push(`extra: line ${row.line} names "${row.node}", which is not a node`);
    } else if (!refs.includes(row.ref)) {
      problems.push(`extra: line ${row.line} gives "${row.node}" the ref ${row.ref}, which it does not cite`);
    }
    if (!VERDICTS.includes(row.verdict)) {
      problems.push(
        `verdict: line ${row.line} gives "${row.node}" ${row.ref} the verdict "${row.verdict}" — ` +
          `it must be ${VERDICTS.join(', ')}`,
      );
    }
  }

  for (const [key, lines] of linesOf) {
    if (lines.length > 1) {
      const [node, ref] = key.split(' ');
      problems.push(`duplicate: "${node}" ${ref} has ${lines.length} rows, on lines ${lines.join(', ')}`);
    }
  }

  for (const node of nodes) {
    if (!within(node.id)) continue;
    for (const ref of node.refs) {
      if (!linesOf.has(`${node.id} ${ref}`)) problems.push(`missing: "${node.id}" cites ${ref} and has no row`);
    }
  }
  return problems;
}

/**
 * The id and citation refs of every node in a directory of node files, in id
 * order so the missing list reads in the same order as the audit.
 *
 * @param {string} dir
 * @returns {{ id: string, refs: string[] }[]}
 */
export function readNodes(dir) {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
    .map((n) => ({ id: n.id, refs: (n.citations ?? []).map((/** @type {{ ref: string }} */ c) => c.ref) }))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

const USAGE = 'usage: node web/scripts/audit-citation-coverage.mjs <audit.md> --before <id> | --from <id>';

/**
 * The command line, minus process.exit, so the suite can drive it.
 *
 * @param {string[]} args  the audit's path, then exactly one of --before <id> or --from <id>
 * @param {string} [nodesDir]
 * @returns {{ code: 0 | 1, lines: string[] }}
 */
export function run(args, nodesDir = NODES_DIR) {
  const [auditPath, flag, id, ...rest] = args;
  if (auditPath === undefined || (flag !== '--before' && flag !== '--from') || !id || rest.length > 0) {
    return { code: 1, lines: [USAGE] };
  }
  /** @type {Range} */
  const range = { kind: flag === '--before' ? 'before' : 'from', id };

  let markdown;
  try {
    markdown = readFileSync(auditPath, 'utf8');
  } catch (err) {
    return { code: 1, lines: [`✗ cannot read ${auditPath}: ${err instanceof Error ? err.message : err}`] };
  }

  const nodes = readNodes(nodesDir);
  const { rows, problems: unreadable } = auditRows(markdown);
  const problems = [...unreadable, ...coverageProblems(rows, range, nodes)];
  const where = `${range.kind} ${range.id}`;
  if (problems.length > 0) {
    return {
      code: 1,
      lines: [`✗ ${auditPath}, nodes ${where}`, ...problems.map((p) => `    ${p}`), `${problems.length} problem(s)`],
    };
  }

  const within = inRange(range);
  const covered = rows.filter((r) => within(r.node));
  const nodeCount = nodes.filter((n) => within(n.id)).length;
  const counts = VERDICTS.map((v) => `${covered.filter((r) => r.verdict === v).length} ${v}`).join(', ');
  return {
    code: 0,
    lines: [`✓ ${auditPath}: one row for each of the ${covered.length} citations of the ${nodeCount} nodes ${where} — ${counts}`],
  };
}

// CLI entry — only when run directly, so importing this stays side-effect free.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { code, lines } = run(process.argv.slice(2));
  for (const line of lines) (code === 0 ? console.log : console.error)(line);
  process.exitCode = code;
}
