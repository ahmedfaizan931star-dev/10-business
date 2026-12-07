import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { parse } from 'parse5';
import { unzipSync, strFromU8 } from 'fflate';
import { ROOT, BASE, catalogue, walk, write } from './lib.mjs';

const dist = path.join(ROOT, 'dist');
const templates = await catalogue();
const errors = [];
const files = await walk(dist);
const htmlFiles = files.filter(file => file.endsWith('.html'));
let linksChecked = 0;
let assetsChecked = 0;
let maxGzip = 0;
const manifests = JSON.parse(await readFile(path.join(dist, 'manifest.json'), 'utf8'));
assert.equal(manifests.count, 100);
assert.equal(manifests.templates.length, 100);
const nodes = tree => [tree, ...(tree.childNodes || []).flatMap(nodes), ...(tree.content ? nodes(tree.content) : [])];
const attrs = node => Object.fromEntries((node.attrs || []).map(a => [a.name, a.value]));
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const all = nodes(parse(html));
  const rel = path.relative(dist, file);
  const page = new URL(BASE + rel, 'https://example.test');
  const ids = new Set();
  for (const n of all) {
    const a = attrs(n);
    if (a.id) { if (ids.has(a.id)) errors.push(`${rel}: duplicate id ${a.id}`); ids.add(a.id); }
  }
  if (all.filter(n => n.tagName === 'h1').length !== 1) errors.push(`${rel}: expected one h1`);
  if (!all.some(n => n.tagName === 'meta' && attrs(n).name === 'viewport')) errors.push(`${rel}: missing viewport`);
  if (!all.some(n => n.tagName === 'html' && attrs(n).lang === 'en')) errors.push(`${rel}: missing document language`);
  const compressed = gzipSync(html).length;
  maxGzip = Math.max(maxGzip, compressed);
  if (compressed > 120 * 1024) errors.push(`${rel}: HTML gzip ${compressed} exceeds 120KB`);
  for (const n of all) {
    const a = attrs(n);
    if (n.tagName === 'img') {
      if (!('alt' in a)) errors.push(`${rel}: missing image alt`);
      if (!a.width || !a.height) errors.push(`${rel}: image lacks intrinsic dimensions`);
    }
    const references = [];
    if (a.href && !a.href.startsWith('mailto:') && !a.href.startsWith('tel:')) references.push(['href', a.href]);
    if (a.src) references.push(['src', a.src]);
    for (const [kind, ref] of references) {
      if (/^(?:data:|https?:|blob:)/.test(ref)) {
        if (kind === 'src' && /^https?:/.test(ref)) errors.push(`${rel}: unexpected remote runtime dependency ${ref}`);
        continue;
      }
      if (!ref || ref === '#') { errors.push(`${rel}: empty link`); continue; }
      const target = new URL(ref, page);
      if (!target.pathname.startsWith(BASE)) { errors.push(`${rel}: link escapes project base: ${ref}`); continue; }
      let filename = path.join(dist, decodeURIComponent(target.pathname.slice(BASE.length)));
      try {
        if ((await stat(filename)).isDirectory()) filename = path.join(filename, 'index.html');
        await stat(filename);
        if (kind === 'src') assetsChecked++; else linksChecked++;
        if (target.hash && filename === file && !ids.has(decodeURIComponent(target.hash.slice(1)))) errors.push(`${rel}: missing anchor ${target.hash}`);
      } catch { errors.push(`${rel}: broken ${kind} ${ref}`); }
    }
  }
}
for (const t of templates) {
  const preview = path.join(dist, 'templates', t.slug, 'index.html');
  try { await stat(preview); await stat(path.join(dist, 'previews', `${t.slug}.webp`)); } catch { errors.push(`${t.slug}: missing page or screenshot`); }
  const zip = unzipSync(await readFile(path.join(dist, 'downloads', `${t.slug}.zip`)));
  const pkg = JSON.parse(strFromU8(zip['package.json']));
  if (!zip['README.md'] || !zip['LICENSE'] || !zip['IMAGE-CREDITS.md'] || !zip['template.css'] || !zip['interactions.js']) errors.push(`${t.slug}: incomplete source archive`);
  const imagePath = t.stack === 'Astro' ? `public/${t.image}` : t.image;
  if (!zip[imagePath]?.length) errors.push(`${t.slug}: source archive missing local photo`);
  if (!pkg.scripts.build) errors.push(`${t.slug}: missing standalone build command`);
  const entry = { HTML:'index.html', React:'App.jsx', Vue:'App.vue', Svelte:'App.svelte', Astro:'src/pages/index.astro' }[t.stack];
  if (!zip[entry]?.length) errors.push(`${t.slug}: missing native framework source`);
}
const collection = unzipSync(await readFile(path.join(dist, 'downloads/artifactloop-100.zip')));
assert.ok(collection['artifactloop-templates/package-lock.json']);
assert.ok(collection['artifactloop-templates/data/templates.json']);
const report = { status: errors.length ? 'failed' : 'passed', templates: templates.length, htmlPages: htmlFiles.length, linksChecked, assetsChecked, standaloneDownloads: templates.length, maxHtmlGzipBytes: maxGzip, errors };
await write('reports/static.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
