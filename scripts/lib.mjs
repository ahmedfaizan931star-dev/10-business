import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REPO = 'https://github.com/ahmedfaizan931star-dev/10-business';
export const SITE = 'https://ahmedfaizan931star-dev.github.io/10-business/';
export const BASE = '/10-business/';
export const stacks = ['HTML', 'React', 'Vue', 'Svelte', 'Astro'];
export const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
export const readJson = async file => JSON.parse(await readFile(path.join(ROOT, file), 'utf8'));
export const catalogue = () => readJson('data/templates.json');
export async function write(file, content) {
  const absolute = path.isAbsolute(file) ? file : path.join(ROOT, file);
  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, content);
}
export async function walk(dir) {
  const result = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) result.push(...await walk(file));
    else if (item.isFile()) result.push(file);
  }
  return result;
}
export function documentHead(t) {
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(t.name)} — ${escape(t.categoryLabel)} template · ArtifactLoop</title><meta name="description" content="${escape(t.description)}"><meta name="theme-color" content="${escape(t.background)}"><meta name="generator" content="ArtifactLoop · ${escape(t.stack)}"><link rel="icon" href="../../favicon.svg" type="image/svg+xml">`;
}
