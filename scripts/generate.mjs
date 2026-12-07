import { rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, catalogue, readJson, write } from './lib.mjs';
import { projectFiles } from './native-source.mjs';
import { renderTemplate } from '../src/templates/render.mjs';

export async function generate() {
  const templates = await catalogue();
  const { devDependencies: versions } = await readJson('package.json');
  // This directory is generated from reviewed catalogue data and render modules.
  // Regeneration is deterministic; edit those sources for changes that must persist.
  await rm(path.join(ROOT, 'templates'), { recursive: true, force: true });
  for (const t of templates) {
    const markup = renderTemplate(t, { assetBase: '../../', galleryHref: '../../' });
    const files = projectFiles(t, markup, { versions });
    for (const [file, content] of Object.entries(files)) await write(`templates/${t.slug}/${file}`, content);
  }
  console.log(`Generated ${templates.length} native template projects.`);
  return templates;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await generate();
