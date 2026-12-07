import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, BASE, catalogue } from './lib.mjs';
import { browserOptions } from './browser.mjs';

const server = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, PORT: '4174' } });
await new Promise((resolve, reject) => { server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => { if (code) reject(new Error(`Preview server exited ${code}`)); }); });
const browser = await chromium.launch({ headless: true, ...await browserOptions() });
try {
  const templates = await catalogue();
  await mkdir(path.join(ROOT, 'dist/previews'), { recursive: true });
  let cursor = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    while (cursor < templates.length) {
      const t = templates[cursor++];
      await page.goto(`http://127.0.0.1:4174${BASE}templates/${t.slug}/`, { waitUntil: 'networkidle' });
      await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].filter(i => i.loading !== 'lazy').map(i => i.decode().catch(() => {}))); });
      const screenshot = await page.screenshot({ type: 'png', animations: 'disabled' });
      await sharp(screenshot).resize({ width: 720 }).webp({ quality: 76 }).toFile(path.join(ROOT, 'dist/previews', `${t.slug}.webp`));
    }
    await page.close();
  }));
  const gallery = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await gallery.goto(`http://127.0.0.1:4174${BASE}`, { waitUntil: 'networkidle' });
  await mkdir(path.join(ROOT, 'reports'), { recursive: true });
  await gallery.screenshot({ path: path.join(ROOT, 'reports/gallery-desktop.png'), fullPage: true, animations: 'disabled' });
  await gallery.setViewportSize({ width: 390, height: 844 });
  await gallery.screenshot({ path: path.join(ROOT, 'reports/gallery-mobile.png'), fullPage: true, animations: 'disabled' });
  console.log(`Captured ${templates.length} real website previews plus desktop/mobile gallery screenshots.`);
} finally {
  await browser.close();
  server.kill('SIGTERM');
}
