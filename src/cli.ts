import { parseArgs } from 'node:util';
import { writeFile } from 'node:fs/promises';
import { loadMatrix } from './matrix.ts';
import { readFixtures, runMatrix } from './runner.ts';
import { buildReport } from './report.ts';

const usage = 'usage: evalmatrix matrix.ini --out report.md [--jsonl results.jsonl]';

async function main(argv: string[]): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      options: { out: { type: 'string' }, jsonl: { type: 'string' } },
      allowPositionals: true,
    });
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n${usage}\n`);
    return 2;
  }
  const input = parsed.positionals[0];
  const out = parsed.values.out;
  if (!input || !out) {
    process.stderr.write(`${usage}\n`);
    return 2;
  }
  try {
    const matrix = await loadMatrix(input);
    const fixturePath = matrix.defaults.fixtures;
    if (!fixturePath) throw new Error('defaults.fixtures is required');
    const fixtures = [];
    for await (const fixture of readFixtures(fixturePath)) fixtures.push(fixture);
    if (fixtures.length === 0) throw new Error('no fixtures found');
    const results = runMatrix(matrix, fixtures);
    await writeFile(out, buildReport(matrix, fixtures, results), 'utf8');
    if (parsed.values.jsonl) {
      const body = results.map((result) => JSON.stringify(result)).join('\n') + '\n';
      await writeFile(parsed.values.jsonl, body, 'utf8');
    }
    process.stdout.write(`wrote ${out}\n`);
    return 0;
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    return 1;
  }
}

const code = await main(process.argv.slice(2));
process.exitCode = code;
