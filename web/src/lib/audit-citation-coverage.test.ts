import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { auditRows, coverageProblems, readNodes, run } from '../../scripts/audit-citation-coverage.mjs';

/**
 * The coverage check behind docs/audits/citation-claims.md (#582).
 *
 * As in audit-coverage.test.ts, the functions take rows and nodes as
 * arguments, so each failure the issue names is shown on a small fixture
 * rather than on the real audit. The fixture splits at `kv-cache`: two nodes
 * sort before it, two from it.
 */

const nodes = [
  { id: 'adam', refs: ['arXiv:1412.6980', 'arXiv:1904.09237'] },
  { id: 'dropout', refs: ['arXiv:1207.0580'] },
  { id: 'kv-cache', refs: ['arXiv:1911.02150'] },
  { id: 'lora', refs: ['arXiv:2106.09685'] },
];
const BEFORE = { kind: 'before', id: 'kv-cache' } as const;
const FROM = { kind: 'from', id: 'kv-cache' } as const;

const HEAD = ['| node | ref | verdict | reason |', '|---|---|---|---|'];
const table = (...rows: string[]) => [...HEAD, ...rows].join('\n');

const ADAM = '| adam | arXiv:1412.6980 | supports | |';
const AMSGRAD = '| adam | arXiv:1904.09237 | weak | Covers the convergence flaw, not the update. |';
const DROPOUT = '| dropout | arXiv:1207.0580 | flag | About something else. |';
const KV = '| kv-cache | arXiv:1911.02150 | supports | |';
const LORA = '| lora | arXiv:2106.09685 | no-abstract | |';
const FIRST_HALF = [ADAM, AMSGRAD, DROPOUT];

const problemsIn = (markdown: string, range: { kind: 'before' | 'from'; id: string } = BEFORE) => {
  const { rows, problems } = auditRows(markdown);
  return [...problems, ...coverageProblems(rows, range, nodes)];
};

describe('auditRows reads citation audit tables and nothing else', () => {
  it('reads node, ref, verdict and reason, numbering lines as an editor does', () => {
    const { rows, problems } = auditRows(['# Audit', '', table(ADAM, AMSGRAD)].join('\n'));
    expect(problems).toEqual([]);
    expect(rows).toEqual([
      { node: 'adam', ref: 'arXiv:1412.6980', verdict: 'supports', reason: '', line: 5 },
      { node: 'adam', ref: 'arXiv:1904.09237', verdict: 'weak', reason: 'Covers the convergence flaw, not the update.', line: 6 },
    ]);
  });

  it('ignores a table with any other header, the figure-caption audit included', () => {
    const md = ['| id | template | verdict | reason |', '|---|---|---|---|', '| adam | update-spectrum | pass | |'].join('\n');
    expect(auditRows(md)).toEqual({ rows: [], problems: [] });
  });

  it('reads `adam` and adam as the same node, and the same for a ref', () => {
    expect(auditRows(table('| `adam` | `arXiv:1412.6980` | supports | |')).rows[0]).toMatchObject({
      node: 'adam',
      ref: 'arXiv:1412.6980',
    });
  });

  it('reads an escaped pipe as part of the reason, and reports a bare one', () => {
    expect(auditRows(table('| adam | arXiv:1412.6980 | weak | a \\| b |')).rows[0]?.reason).toBe('a | b');
    expect(auditRows(table('| adam | arXiv:1412.6980 | weak | a | b |')).problems).toEqual([
      'line 3: expected 4 cells, found 5 — write a pipe inside a reason as \\|',
    ]);
  });
});

describe('coverageProblems is empty only for an exact cover of the range', () => {
  it('passes one row per pair before the bound', () => {
    expect(problemsIn(table(...FIRST_HALF))).toEqual([]);
  });

  it('passes one row per pair from the bound, which is inclusive', () => {
    expect(problemsIn(table(KV, LORA), FROM)).toEqual([]);
  });

  it('names a pair with no row — the sabotage of deleting one row', () => {
    expect(problemsIn(table(ADAM, DROPOUT))).toEqual(['missing: "adam" cites arXiv:1904.09237 and has no row']);
  });

  it('names a row for a ref its node does not cite — the sabotage of inventing a pair', () => {
    expect(problemsIn(table(...FIRST_HALF, '| dropout | arXiv:1412.6980 | supports | |'))).toEqual([
      'extra: line 6 gives "dropout" the ref arXiv:1412.6980, which it does not cite',
    ]);
  });

  it('names a row for a node that does not exist', () => {
    expect(problemsIn(table(...FIRST_HALF, '| bogus | arXiv:1412.6980 | supports | |'))).toEqual([
      'extra: line 6 names "bogus", which is not a node',
    ]);
  });

  it('names a pair with two rows, and both lines', () => {
    expect(problemsIn(table(...FIRST_HALF, ADAM))).toEqual([
      'duplicate: "adam" arXiv:1412.6980 has 2 rows, on lines 3, 6',
    ]);
  });

  it('names a verdict outside the four, case included — the sabotage of a made-up verdict', () => {
    expect(
      problemsIn(table('| adam | arXiv:1412.6980 | wrong | |', '| adam | arXiv:1904.09237 | Weak | |', DROPOUT)),
    ).toEqual([
      'verdict: line 3 gives "adam" arXiv:1412.6980 the verdict "wrong" — it must be supports, weak, flag, no-abstract',
      'verdict: line 4 gives "adam" arXiv:1904.09237 the verdict "Weak" — it must be supports, weak, flag, no-abstract',
    ]);
  });

  it('ignores rows outside the range, verdicts and phantom nodes included', () => {
    // #583 fills the other half of the same file on its own schedule.
    const md = table(...FIRST_HALF, '| lora | arXiv:2106.09685 | maybe | |', '| zebra | arXiv:0000.00000 | | |');
    expect(problemsIn(md)).toEqual([]);
  });

  it('does not let the other half pass this one', () => {
    expect(problemsIn(table(KV, LORA))).toEqual([
      'missing: "adam" cites arXiv:1412.6980 and has no row',
      'missing: "adam" cites arXiv:1904.09237 and has no row',
      'missing: "dropout" cites arXiv:1207.0580 and has no row',
    ]);
  });

  it('fails a bound that is not a node, rather than calling zero rows for zero pairs a cover', () => {
    expect(problemsIn(table(), { kind: 'from', id: 'zzz' })).toEqual([
      'range: no node has the id "zzz" — is the name right?',
    ]);
  });
});

describe('run, the command line without process.exit', () => {
  let dir: string;
  let nodesDir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'audit-citation-coverage-'));
    nodesDir = join(dir, 'nodes');
    mkdirSync(nodesDir);
    for (const n of nodes) {
      const citations = n.refs.map((ref) => ({ ref }));
      writeFileSync(join(nodesDir, `${n.id}.json`), JSON.stringify({ id: n.id, citations }));
    }
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const audit = (markdown: string) => {
    const path = join(dir, 'audit.md');
    writeFileSync(path, markdown);
    return path;
  };

  it('exits 0 on an exact cover and reports the counts', () => {
    const path = audit(table(...FIRST_HALF));
    expect(run([path, '--before', 'kv-cache'], nodesDir)).toEqual({
      code: 0,
      lines: [
        `✓ ${path}: one row for each of the 3 citations of the 2 nodes before kv-cache — ` +
          '1 supports, 1 weak, 1 flag, 0 no-abstract',
      ],
    });
  });

  it('exits 1 and names every difference', () => {
    const path = audit(table(ADAM, DROPOUT, '| dropout | arXiv:9999.99999 | maybe | |'));
    const { code, lines } = run([path, '--before', 'kv-cache'], nodesDir);
    expect(code).toBe(1);
    expect(lines).toEqual([
      `✗ ${path}, nodes before kv-cache`,
      '    extra: line 5 gives "dropout" the ref arXiv:9999.99999, which it does not cite',
      '    verdict: line 5 gives "dropout" arXiv:9999.99999 the verdict "maybe" — it must be supports, weak, flag, no-abstract',
      '    missing: "adam" cites arXiv:1904.09237 and has no row',
      '3 problem(s)',
    ]);
  });

  it('exits 1 with a usage line unless exactly one range is given', () => {
    const path = audit(table(...FIRST_HALF));
    const usage = ['usage: node web/scripts/audit-citation-coverage.mjs <audit.md> --before <id> | --from <id>'];
    for (const args of [[], [path], [path, '--before'], [path, '--after', 'kv-cache'], [path, '--before', 'kv-cache', '--from', 'adam']]) {
      expect(run(args, nodesDir)).toEqual({ code: 1, lines: usage });
    }
  });

  it('exits 1 on an audit it cannot read', () => {
    const { code, lines } = run([join(dir, 'absent.md'), '--from', 'kv-cache'], nodesDir);
    expect(code).toBe(1);
    expect(lines[0]).toMatch(/^✗ cannot read .*absent\.md/);
  });
});

describe('the real entry point', () => {
  const SCRIPT = fileURLToPath(new URL('../../scripts/audit-citation-coverage.mjs', import.meta.url));
  const CORPUS = fileURLToPath(new URL('../../../content/nodes/', import.meta.url));
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'audit-citation-coverage-cli-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('exits 0 on a complete audit of a real range and 1 once a row is gone', () => {
    // Built from the corpus rather than hard-coded, so a new citation changes
    // the fixture instead of breaking the test. `adam` is a narrow range with
    // more than one node in it.
    const rows = readNodes(CORPUS)
      .filter((n: { id: string }) => n.id < 'adam')
      .flatMap((n: { id: string; refs: string[] }) => n.refs.map((ref) => `| ${n.id} | ${ref} | supports | |`));
    expect(rows.length).toBeGreaterThan(1);

    const path = join(dir, 'audit.md');
    writeFileSync(path, table(...rows));
    const whole = spawnSync(process.execPath, [SCRIPT, path, '--before', 'adam'], { encoding: 'utf8' });
    expect(whole.status, whole.stderr).toBe(0);
    expect(whole.stdout).toContain(`one row for each of the ${rows.length} citations`);

    writeFileSync(path, table(...rows.slice(1)));
    const short = spawnSync(process.execPath, [SCRIPT, path, '--before', 'adam'], { encoding: 'utf8' });
    expect(short.status).toBe(1);
    expect(short.stderr).toContain('missing: "');
  });
});
