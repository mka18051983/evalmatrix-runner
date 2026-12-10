import test from 'node:test';
import assert from 'node:assert/strict';
import { parseChecks, parseMatrix } from '../src/matrix.ts';
import { renderPrompt, runMatrix, scoreChecks } from '../src/runner.ts';
import { buildReport } from '../src/report.ts';
import type { Fixture } from '../src/runner.ts';

const matrixText = [
  '[defaults]',
  'fixtures = fixtures/ssh.jsonl',
  'checks = contains:ProxyJump',
  '',
  '[variant baseline]',
  'prompt = Answer: %input%',
  '',
  '[variant strict]',
  'prompt = Reply exactly: %input%',
  'checks = contains:ProxyJump, absent:PasswordAuthentication',
].join('\n');

const fixtures: Fixture[] = [
  { id: 'jump', input: 'bastion?', response: 'Use ProxyJump bastion' },
  { id: 'auth', input: 'password?', response: 'Use keys' },
];

test('parses defaults and variants', () => {
  const matrix = parseMatrix(matrixText);
  assert.equal(matrix.variants.length, 2);
  assert.equal(matrix.variants[1].name, 'strict');
  assert.equal(matrix.variants[0].checks[0].value, 'ProxyJump');
});

test('renders prompt input', () => {
  assert.equal(renderPrompt('Q: %input%', 'jump'), 'Q: jump');
});

test('scores contains and absent checks', () => {
  const score = scoreChecks(parseChecks('contains:ProxyJump, absent:PasswordAuthentication'), 'Use ProxyJump bastion');
  assert.equal(score.passed, 2);
  assert.deepEqual(score.failures, []);
});

test('runs matrix across fixtures', () => {
  const matrix = parseMatrix(matrixText);
  const results = runMatrix(matrix, fixtures);
  assert.equal(results.length, 4);
  assert.equal(results[0].variant, 'baseline');
  assert.equal(results[0].passed, 1);
});

test('builds markdown report', () => {
  const matrix = parseMatrix(matrixText);
  const results = runMatrix(matrix, fixtures);
  const report = buildReport(matrix, fixtures, results);
  assert.match(report, /# Eval Matrix/);
  assert.match(report, /\| baseline \| 2 \|/);
});
