import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import type { Check, Matrix } from './matrix.ts';

export type Fixture = { id: string; input: string; response: string; tags?: string[] };
export type CaseResult = { variant: string; fixture: string; prompt: string; passed: number; total: number; failures: string[] };

export async function* readFixtures(path: string): AsyncGenerator<Fixture> {
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  let lineNo = 0;
  for await (const line of rl) {
    lineNo += 1;
    if (!line.trim()) continue;
    const value = JSON.parse(line) as Partial<Fixture>;
    if (!value.id || !value.input || typeof value.response !== 'string') {
      throw new Error(`invalid fixture on line ${lineNo}`);
    }
    yield { id: value.id, input: value.input, response: value.response, tags: value.tags };
  }
}

export function renderPrompt(template: string, input: string): string {
  return template.split('%input%').join(input);
}

export function scoreChecks(checks: Check[], response: string): { passed: number; failures: string[] } {
  const failures: string[] = [];
  let passed = 0;
  for (const check of checks) {
    const found = response.includes(check.value);
    if (check.kind === 'contains' ? found : !found) passed += 1;
    else failures.push(`${check.kind}:${check.value}`);
  }
  return { passed, failures };
}

export function runMatrix(matrix: Matrix, fixtures: Fixture[]): CaseResult[] {
  const results: CaseResult[] = [];
  for (const variant of matrix.variants) {
    for (const fixture of fixtures) {
      const score = scoreChecks(variant.checks, fixture.response);
      results.push({
        variant: variant.name,
        fixture: fixture.id,
        prompt: renderPrompt(variant.prompt, fixture.input),
        passed: score.passed,
        total: variant.checks.length,
        failures: score.failures,
      });
    }
  }
  return results;
}
