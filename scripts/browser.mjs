import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import portableChromium from '@sparticuz/chromium';

// Prefer Playwright's pinned browser; a system Chrome is useful on managed hosts
// whose network policy prevents downloading the browser archive.
export async function browserOptions() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) return { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH };
  if (existsSync(chromium.executablePath())) return {};
  // Bundled portable Chromium is pinned by package-lock.json and contains no
  // user session/profile. It only opens this project's localhost test server.
  return { executablePath: await portableChromium.executablePath(), args: portableChromium.args };
}
