import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { ROOT } from './lib.mjs';

const execFileAsync = promisify(execFile);
let fallbackPromise;

async function preparePortableBrowser() {
  const packageFile = new URL('../package.json', import.meta.resolve('@sparticuz/chromium'));
  const { version } = JSON.parse(await readFile(fileURLToPath(packageFile), 'utf8'));
  const cacheRoot = path.join(ROOT, '.build/browser-cache');
  const cache = path.join(cacheRoot, `chromium-${version}`);
  const executablePath = path.join(cache, 'chromium');
  if (!existsSync(path.join(cache, '.ready')) || !existsSync(executablePath)) {
    await mkdir(cacheRoot, { recursive: true });
    const staging = await mkdtemp(path.join(cacheRoot, `.chromium-${version}-`));
    try {
      // Scope the package's extraction directory to this child only. Never reuse
      // or replace a shared /tmp/chromium from another package version/session.
      await execFileAsync(process.execPath, ['--input-type=module', '-e',
        "import chromium from '@sparticuz/chromium'; await chromium.executablePath();"],
      { cwd: ROOT, env: { ...process.env, TMPDIR: staging }, timeout: 60000 });
      await writeFile(path.join(staging, '.ready'), `${version}\n`);
      try {
        await rename(staging, cache);
      } catch (error) {
        // A concurrent worker can finish first; only a completed extraction wins.
        if (!['EEXIST', 'ENOTEMPTY'].includes(error.code) || !existsSync(path.join(cache, '.ready')) || !existsSync(executablePath)) throw error;
      }
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  }
  // Playwright's launch defaults paint these layouts correctly. The portable
  // package's forced SwiftShader/compositor flags can omit whole page layers.
  return { executablePath, args: ['--no-sandbox'] };
}

export async function browserOptions() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) return { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH };
  if (existsSync(chromium.executablePath())) return {};
  return fallbackPromise ??= preparePortableBrowser();
}
