import path from 'node:path';
import { cp, readFile, rm, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { build as viteBuild } from 'vite';
import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { zipSync, strToU8 } from 'fflate';
import { ROOT, REPO, SITE, BASE, readJson, write, escape, walk } from './lib.mjs';
import { generate } from './generate.mjs';
import { projectFiles } from './native-source.mjs';
import { renderTemplate } from '../src/templates/render.mjs';
import { renderGallery } from '../src/gallery/render.mjs';

const start = performance.now();
const templates = await generate();
const { devDependencies: versions } = await readJson('package.json');
const dist = path.join(ROOT, 'dist');
const temp = path.join(ROOT, '.build');
await rm(dist, { recursive: true, force: true });
await rm(temp, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(path.join(ROOT, 'public'), dist, { recursive: true });

const viteRoot = path.join(temp, 'vite');
await cp(path.join(ROOT, 'templates'), path.join(viteRoot, 'templates'), { recursive: true });
await cp(path.join(ROOT, 'src/templates'), path.join(viteRoot, 'src/templates'), { recursive: true });
await cp(path.join(ROOT, 'public/images'), path.join(viteRoot, 'images'), { recursive: true });
await cp(path.join(ROOT, 'public/favicon.svg'), path.join(viteRoot, 'favicon.svg'));

const buildReport = { templates: templates.length, stacks: {}, base: BASE, startedAt: new Date().toISOString() };
for (const [stack, plugins] of [['HTML', []], ['React', [react()]], ['Vue', [vue()]], ['Svelte', [svelte()]]]) {
  const members = templates.filter(t => t.stack === stack);
  const inputs = members.map(t => path.join(viteRoot, 'templates', t.slug, 'index.html'));
  await viteBuild({
    configFile: false, root: viteRoot, base: './', publicDir: false,
    plugins, logLevel: 'warn',
    build: { outDir: dist, emptyOutDir: false, sourcemap: false, target: 'es2022',
      rolldownOptions: { input: inputs, output: { chunkFileNames: `assets/${stack.toLowerCase()}-[name]-[hash].js`, entryFileNames: `assets/${stack.toLowerCase()}-[name]-[hash].js` } }
    }
  });
  buildReport.stacks[stack] = { count: members.length, compiler: 'Vite', status: 'passed' };
  console.log(`Built ${members.length} ${stack} websites.`);
}

const astroRoot = path.join(temp, 'astro');
await cp(path.join(ROOT, 'src/templates'), path.join(astroRoot, 'shared'), { recursive: true });
await write(path.join(astroRoot, 'package.json'), '{"name":"artifactloop-astro-build","private":true,"type":"module"}\n');
await write(path.join(astroRoot, 'astro.config.mjs'), `import { defineConfig } from 'astro/config';\nexport default defineConfig({ output: 'static', base: '${BASE}', site: '${SITE}', trailingSlash: 'always', build: { format: 'directory' } });\n`);
for (const t of templates.filter(t => t.stack === 'Astro')) {
  const source = await readFile(path.join(ROOT, 'templates', t.slug, 'src/pages/index.astro'), 'utf8');
  await write(path.join(astroRoot, 'src/pages/templates', t.slug, 'index.astro'), source.replaceAll('../../../../src/templates/', '../../../../shared/'));
}
const astro = spawnSync(process.execPath, [path.join(ROOT, 'node_modules/astro/bin/astro.mjs'), 'build', '--root', astroRoot], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
if (astro.status !== 0) throw new Error(`Astro build failed with exit code ${astro.status}`);
await cp(path.join(astroRoot, 'dist'), dist, { recursive: true });
buildReport.stacks.Astro = { count: templates.filter(t => t.stack === 'Astro').length, compiler: 'Astro', status: 'passed' };

await write('dist/index.html', renderGallery(templates, { repoUrl: REPO, basePath: BASE }));
await cp(path.join(ROOT, 'src/gallery/gallery.css'), path.join(dist, 'assets/gallery.css'));
await cp(path.join(ROOT, 'src/gallery/gallery.js'), path.join(dist, 'assets/gallery.js'));
await write('dist/.nojekyll', '');
const manifest = templates.map(t => ({ ...t, previewUrl: `templates/${t.slug}/`, sourceUrl: `${REPO}/tree/main/templates/${t.slug}`, downloadUrl: `downloads/${t.slug}.zip` }));
await write('dist/manifest.json', JSON.stringify({ version: 1, count: 100, templates: manifest }, null, 2));
await write('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
await write('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'credits/', ...templates.map(t => `templates/${t.slug}/`)].map(p => `<url><loc>${SITE}${p}</loc></url>`).join('')}</urlset>`);
const credits = await readFile(path.join(ROOT, 'docs/image-credits.md'), 'utf8');
await write('dist/credits/index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Image credits · ArtifactLoop</title><style>body{max-width:900px;margin:0 auto;padding:48px 24px;background:#f6f5f1;color:#24251f;font:16px/1.7 system-ui}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}a{color:#a43520}</style></head><body><a href="../">← Back to ArtifactLoop</a><main><h1>Image credits & licensing</h1><pre>${escape(credits).replace(/https:\/\/[^\s)<>]+/g, url => `<a href="${url}" rel="noopener noreferrer">${url}</a>`)}</pre></main></body></html>`);
await write('dist/404.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found · ArtifactLoop</title><style>body{padding:12vw 8vw;font:20px/1.6 system-ui;background:#f6f5f1;color:#24251f}h1{font-size:clamp(42px,7vw,80px)}a{color:#a43520}</style></head><body><main><p>ARTIFACTLOOP / 404</p><h1>Take a fresh start.</h1><p>This page is not in the collection.</p><a href="${BASE}">Explore all 100 templates →</a></main></body></html>`);

const css = await readFile(path.join(ROOT, 'src/templates/template.css'));
const interactions = await readFile(path.join(ROOT, 'src/templates/interactions.js'));
const license = await readFile(path.join(ROOT, 'LICENSE'));
const favicon = await readFile(path.join(ROOT, 'public/favicon.svg'));
for (const t of templates) {
  const files = projectFiles(t, renderTemplate(t, { assetBase: './', galleryHref: SITE }), { standalone: true, versions });
  const bytes = Object.fromEntries(Object.entries(files).map(([file, content]) => [file, strToU8(content)]));
  bytes['template.css'] = css; bytes['interactions.js'] = interactions;
  bytes.LICENSE = license; bytes['IMAGE-CREDITS.md'] = strToU8(credits);
  const photo = await readFile(path.join(ROOT, 'public', t.image));
  if (t.stack === 'Astro') {
    bytes[`public/${t.image}`] = photo;
    bytes['public/favicon.svg'] = favicon;
  } else {
    bytes[t.image] = photo;
    bytes['favicon.svg'] = favicon;
  }
  await write(`dist/downloads/${t.slug}.zip`, zipSync(bytes, { level: 6 }));
}
buildReport.durationSeconds = Number(((performance.now() - start) / 1000).toFixed(2));
const collection = {};
for (const directory of ['.github', 'data', 'src', 'scripts', 'tests', 'templates', 'public', 'docs']) {
  for (const file of await walk(path.join(ROOT, directory))) collection[`artifactloop-templates/${path.relative(ROOT, file)}`] = new Uint8Array(await readFile(file));
}
for (const file of ['package.json', 'package-lock.json', 'LICENSE', 'README.md', 'playwright.config.mjs', '.gitignore', '.nvmrc']) {
  collection[`artifactloop-templates/${file}`] = new Uint8Array(await readFile(path.join(ROOT, file)));
}
await write('dist/downloads/artifactloop-100.zip', zipSync(collection, { level: 6 }));
await write('reports/build.json', JSON.stringify(buildReport, null, 2));
console.log(`Built gallery + ${templates.length} websites + ${templates.length} standalone source ZIPs in ${buildReport.durationSeconds}s.`);
