import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { spawn } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, BASE, catalogue } from './lib.mjs';
import { browserOptions } from './browser.mjs';

// Every page in this collection has an opaque background. Validate the actual
// screenshot before encoding; flattening an incomplete frame would hide damage.
export async function assertPaintedCapture(buffer, label) {
  const metadata = await sharp(buffer).metadata();
  const { channels } = await sharp(buffer).stats();
  const pixels = metadata.width * metadata.height;
  if (metadata.hasAlpha && channels.at(-1).min < 255) {
    const { data } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let nonopaquePixels = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 255) nonopaquePixels++;
    throw new Error(`${label}: incomplete screenshot: ${nonopaquePixels}/${pixels} pixels (${(nonopaquePixels / pixels * 100).toFixed(2)}%) are nonopaque. Check the browser compositor; do not flatten this capture.`);
  }
  if (channels.slice(0, 3).every(channel => channel.stdev < 0.1)) {
    throw new Error(`${label}: blank screenshot: the rendered image has no visible variation.`);
  }
  return { width: metadata.width, height: metadata.height, nonopaquePixels: 0, pixels };
}

async function prepareCapture(page, fullPage = false) {
  await page.evaluate(async (captureFullPage) => {
    await document.fonts.ready;
    const images = [...document.images].filter(image => image.getClientRects().length && (captureFullPage || image.getBoundingClientRect().top < innerHeight));
    // Full-page screenshots do not reliably load images below the viewport.
    // Eagerly decode only images participating in the current layout (18 cards).
    for (const image of images) image.loading = 'eager';
    await Promise.all(images.map(async (image) => {
      try { await image.decode(); }
      catch { if (image.getClientRects().length) throw new Error(`Image did not decode: ${image.currentSrc || image.src}`); }
    }));
    const missingPreviews = [...document.querySelectorAll('.template-screenshot')].filter(image => {
      const card = image.closest('.template-card');
      return (!card || !card.hidden) && (!image.complete || !image.naturalWidth || image.classList.contains('is-unavailable'));
    });
    if (missingPreviews.length) throw new Error(`Gallery screenshots are unavailable: ${missingPreviews.map(image => image.getAttribute('src')).join(', ')}`);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, fullPage);
}

async function capture(page, label, fullPage = false) {
  await prepareCapture(page, fullPage);
  const buffer = await page.screenshot({ type: 'png', fullPage, animations: 'disabled', omitBackground: false });
  const stats = await assertPaintedCapture(buffer, label);
  return { buffer, stats };
}

export async function main() {
  const galleryOnly = process.argv.includes('--gallery-only');
  const port = process.env.SCREENSHOT_PORT || '4174';
  const server = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, PORT: port } });
  let browser;
  try {
    await new Promise((resolve, reject) => { server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => { if (code) reject(new Error(`Preview server exited ${code}`)); }); });
    browser = await chromium.launch({ headless: true, ...await browserOptions() });
    const templates = await catalogue();
    const previews = path.join(ROOT, 'dist/previews');
    const reports = path.join(ROOT, 'reports');
    await mkdir(previews, { recursive: true });
    await mkdir(reports, { recursive: true });
    if (!galleryOnly) {
      let cursor = 0;
      await Promise.all(Array.from({ length: 4 }, async () => {
        const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
        try {
          while (cursor < templates.length) {
            const template = templates[cursor++];
            await page.goto(`http://127.0.0.1:${port}${BASE}templates/${template.slug}/`, { waitUntil: 'networkidle' });
            const { buffer } = await capture(page, template.slug);
            const thumbnail = await sharp(buffer).resize({ width: 720 }).webp({ quality: 76 }).toBuffer();
            await assertPaintedCapture(thumbnail, `${template.slug}.webp`);
            await writeFile(path.join(previews, `${template.slug}.webp`), thumbnail);
          }
        } finally { await page.close(); }
      }));
    }
    // This is also a cheap audit when --gallery-only reuses existing thumbnails.
    const previewFiles = (await readdir(previews)).filter(file => file.endsWith('.webp'));
    if (previewFiles.length !== templates.length) throw new Error(`Expected ${templates.length} template previews; found ${previewFiles.length}.`);
    for (const template of templates) await assertPaintedCapture(await readFile(path.join(previews, `${template.slug}.webp`)), `${template.slug}.webp`);
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await desktop.goto(`http://127.0.0.1:${port}${BASE}`, { waitUntil: 'networkidle' });
    const desktopCapture = await capture(desktop, 'Gallery desktop', true);
    await writeFile(path.join(reports, 'gallery-desktop.png'), desktopCapture.buffer);
    const previewHeight = Math.min(desktopCapture.stats.height, Math.round(desktopCapture.stats.width * 1100 / 1200));
    const documentationPreview = await sharp(desktopCapture.buffer).extract({ left: 0, top: 0, width: desktopCapture.stats.width, height: previewHeight }).resize({ width: 1200 }).webp({ quality: 82 }).toBuffer();
    const documentationStats = await assertPaintedCapture(documentationPreview, 'README gallery preview');
    await mkdir(path.join(ROOT, 'docs'), { recursive: true });
    await writeFile(path.join(ROOT, 'docs/gallery-preview.webp'), documentationPreview);
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await mobile.goto(`http://127.0.0.1:${port}${BASE}`, { waitUntil: 'networkidle' });
    const mobileCapture = await capture(mobile, 'Gallery mobile', true);
    await writeFile(path.join(reports, 'gallery-mobile.png'), mobileCapture.buffer);
    const report = { status: 'passed', browserVersion: browser.version(), mode: galleryOnly ? 'gallery-only' : 'all', templatePreviewsAudited: previewFiles.length, nonopaqueTemplatePreviews: 0, desktop: desktopCapture.stats, mobile: mobileCapture.stats, documentationPreview: documentationStats, galleryImagesDecoded: true };
    await writeFile(path.join(reports, 'screenshots.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report));
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
