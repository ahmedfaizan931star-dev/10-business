import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { unzipSync } from 'fflate';
import { chromium } from '@playwright/test';
import { ROOT, catalogue, write } from './lib.mjs';
import { browserOptions } from './browser.mjs';

const execFileAsync = promisify(execFile);
const stacks = ['HTML', 'React', 'Vue', 'Svelte', 'Astro'];
const entries = await catalogue();
// Use different visual families as well as different native compilers.
const sample = stacks.map(stack => {
  const template = entries.find(entry => entry.stack === stack && entry.variant === 0);
  assert(template, `No representative template for ${stack}`);
  return template;
});
const temporary = await mkdtemp(path.join(tmpdir(), 'artifactloop-downloads-'));
const results = [];
let browser;

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.woff': 'font/woff', '.woff2': 'font/woff2'
};

async function serve(directory) {
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      const resolved = path.resolve(directory, `.${pathname}`);
      if (resolved !== directory && !resolved.startsWith(`${directory}${path.sep}`)) {
        response.writeHead(403).end('Forbidden');
        return;
      }
      const file = (await stat(resolved)).isDirectory() ? path.join(resolved, 'index.html') : resolved;
      const body = await readFile(file);
      response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      response.end(body);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  return { server, origin };
}

try {
  // Builds are isolated from the repository and require no package downloads.
  for (const template of sample) {
    const directory = path.join(temporary, template.slug);
    await mkdir(directory, { recursive: true });
    const bytes = await readFile(path.join(ROOT, 'dist/downloads', `${template.slug}.zip`));
    const files = unzipSync(bytes);
    for (const [name, content] of Object.entries(files)) {
      assert(!path.isAbsolute(name) && !name.split(/[\\/]/).includes('..'), `Unsafe ZIP path: ${name}`);
      const target = path.join(directory, name);
      if (name.endsWith('/')) { await mkdir(target, { recursive: true }); continue; }
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, content);
    }
    await symlink(path.join(ROOT, 'node_modules'), path.join(directory, 'node_modules'), 'dir');
    try {
      await execFileAsync('npm', ['run', 'build'], {
        cwd: directory, timeout: 120_000, maxBuffer: 4 * 1024 * 1024,
        env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' }
      });
    } catch (error) {
      throw new Error(`${template.stack} standalone build failed (${template.slug}):\n${error.stdout || ''}\n${error.stderr || error.message}`);
    }
    console.log(`Built standalone ${template.stack}: ${template.slug}`);
  }

  browser = await chromium.launch({ ...await browserOptions(), headless: true });
  for (const template of sample) {
    const directory = path.join(temporary, template.slug, 'dist');
    const { server, origin } = await serve(directory);
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    const failedRequests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => failedRequests.push(`${request.url()}: ${request.failure()?.errorText}`));
    page.on('response', response => {
      if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`);
    });
    try {
      const response = await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200, `${template.slug}: missing landing page`);
      const heading = (await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim();
      assert.equal(heading, template.headline, `${template.slug}: wrong rendered headline`);
      // Force every lazy image to load, including those below the initial viewport.
      const images = await page.evaluate(async () => {
        const elements = Array.from(document.images);
        for (const image of elements) image.loading = 'eager';
        await Promise.all(elements.map(image => image.decode().catch(() => {})));
        return elements.map(image => ({ src: image.getAttribute('src'), loaded: image.complete && image.naturalWidth > 0 }));
      });
      assert(images.length > 0, `${template.slug}: expected a local photograph`);
      assert.deepEqual(images.filter(image => !image.loaded), [], `${template.slug}: broken runtime images`);
      assert.deepEqual(errors, [], `${template.slug}: browser errors`);
      assert.deepEqual(failedRequests, [], `${template.slug}: missing resources or failed requests`);
      results.push({ slug: template.slug, stack: template.stack, build: 'passed', browser: 'passed', images: images.length });
      console.log(`Verified standalone ${template.stack}: ${images.length} image elements loaded, no browser/resource errors.`);
    } finally {
      await page.close();
      await new Promise(resolve => server.close(resolve));
    }
  }
  await write('reports/downloads.json', JSON.stringify({ checked: results.length, results }, null, 2));
  console.log('PASS: five isolated source ZIP builds and rendered runtime asset checks.');
} finally {
  if (browser) await browser.close();
  await rm(temporary, { recursive: true, force: true });
}
