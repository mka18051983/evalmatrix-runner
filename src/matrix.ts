import { readFile } from 'node:fs/promises';

export type Check = { kind: 'contains' | 'absent'; value: string };
export type Variant = { name: string; prompt: string; checks: Check[] };
export type Matrix = { defaults: Record<string, string>; variants: Variant[] };

export function parseChecks(raw: string): Check[] {
  const parts = raw.split(',').map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) throw new Error('checks must not be empty');
  return parts.map((part) => {
    const idx = part.indexOf(':');
    if (idx < 1) throw new Error(`invalid check: ${part}`);
    const kind = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (kind !== 'contains' && kind !== 'absent') throw new Error(`unknown check: ${kind}`);
    if (!value) throw new Error(`empty check value: ${part}`);
    return { kind, value };
  });
}

type RawVariant = { name: string; values: Record<string, string> };

export function parseMatrix(text: string): Matrix {
  const defaults: Record<string, string> = {};
  const rawVariants: RawVariant[] = [];
  let current: Record<string, string> | null = null;
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith(';')) return;
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      const section = trimmed.slice(1, -1).trim();
      if (section === 'defaults') {
        current = defaults;
      } else if (section.startsWith('variant ')) {
        const name = section.slice(8).trim();
        if (!name) throw new Error(`missing variant name on line ${index + 1}`);
        current = {};
        rawVariants.push({ name, values: current });
      } else {
        throw new Error(`unknown section on line ${index + 1}`);
      }
      return;
    }
    if (!current) throw new Error(`key outside section on line ${index + 1}`);
    const eq = trimmed.indexOf('=');
    if (eq < 1) throw new Error(`invalid key on line ${index + 1}`);
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    current[key] = value;
  });
  if (rawVariants.length === 0) throw new Error('matrix needs at least one variant');
  const variants = rawVariants.map((raw) => {
    const prompt = raw.values.prompt ?? defaults.prompt;
    const checksRaw = raw.values.checks ?? defaults.checks;
    if (!prompt) throw new Error(`variant ${raw.name} needs a prompt`);
    if (!checksRaw) throw new Error(`variant ${raw.name} needs checks`);
    return { name: raw.name, prompt, checks: parseChecks(checksRaw) };
  });
  return { defaults, variants };
}

export async function loadMatrix(path: string): Promise<Matrix> {
  return parseMatrix(await readFile(path, 'utf8'));
}
