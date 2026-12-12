# evalmatrix-runner

Score prompt variants against JSONL fixtures and write a markdown table.

```sh
node --experimental-strip-types src/cli.ts matrix.ini --out report.md
```

The command prints one line when the report is written:

```text
wrote report.md
```

The report starts with a variant summary:

```text
| Variant | Cases | Checks passed | Score |
| --- | ---: | ---: | ---: |
| baseline | 2 | 2/2 | 100% |
| strict | 2 | 1/2 | 50% |
```

## How it works

`evalmatrix-runner` reads an INI matrix and a JSONL fixture stream. Each fixture has an `id`, `input`, and pre-recorded `response`. A variant renders its prompt with the fixture input, then scores the response against its checks.

Checks are `contains:<text>` or `absent:<text>`. A case passes when every check passes. The report totals checks per variant and lists failed checks per case.

## Matrix file

```ini
[defaults]
fixtures = fixtures/ssh.jsonl
checks = contains:ProxyJump

[variant baseline]
prompt = Answer directly: %input%

[variant strict]
prompt = Reply with directives only: %input%
checks = contains:ProxyJump, absent:PasswordAuthentication
```

Variant checks override the default checks. The default prompt is used when a variant omits one.

## Fixture stream

Use one JSON object per line with `id`, `input`, and `response`. Blank lines are ignored. Keep fixtures focused on one scenario so failed checks are easy to read.

## CLI

```text
evalmatrix matrix.ini --out report.md [--jsonl results.jsonl]
```

`--out` writes the markdown table. `--jsonl` writes one result object per case.

Exit codes: `0` report written, `1` runtime or input error, `2` missing arguments.

## Development

```sh
npm test
npm run check
```

The test suite uses `node:test` and covers the matrix parser, prompt rendering, check scoring, and report output.

## Limits

The scorer is lexical. It does not call a model, so fixtures should include the response text you want to evaluate. Keep checks specific and matrices small.
