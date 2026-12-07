import type { Matrix } from './matrix.ts';
import type { CaseResult, Fixture } from './runner.ts';

type Row = { variant: string; cases: number; passed: number; total: number };

function totalByVariant(results: CaseResult[]): Row[] {
  const rows = new Map<string, Row>();
  for (const result of results) {
    const row = rows.get(result.variant) ?? { variant: result.variant, cases: 0, passed: 0, total: 0 };
    row.cases += 1;
    row.passed += result.passed;
    row.total += result.total;
    rows.set(result.variant, row);
  }
  return [...rows.values()];
}

export function buildReport(matrix: Matrix, fixtures: Fixture[], results: CaseResult[]): string {
  const rows = totalByVariant(results);
  const lines = [
    '# Eval Matrix',
    '',
    `${matrix.variants.length} variants across ${fixtures.length} fixtures.`,
    '',
    '| Variant | Cases | Checks passed | Score |',
    '| --- | ---: | ---: | ---: |',
  ];
  for (const row of rows) {
    const pct = row.total === 0 ? 0 : Math.round((row.passed / row.total) * 100);
    lines.push(`| ${row.variant} | ${row.cases} | ${row.passed}/${row.total} | ${pct}% |`);
  }
  lines.push('', '## Case results', '', '| Variant | Fixture | Result | Failures |', '| --- | --- | --- | --- |');
  for (const result of results) {
    const state = result.passed === result.total ? 'pass' : 'fail';
    lines.push(`| ${result.variant} | ${result.fixture} | ${state} | ${result.failures.join(', ') || '-'} |`);
  }
  return `${lines.join('\n')}\n`;
}
