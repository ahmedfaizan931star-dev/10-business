import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
const templates = JSON.parse(await readFile(new URL('../../data/templates.json', import.meta.url), 'utf8'));

for (const t of templates) {
  test(`${String(t.id).padStart(3,'0')} ${t.name} · ${t.stack}: desktop, mobile, menu and form`, async ({ page }) => {
    const errors = [];
    const failedRequests = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('response', r => { if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`); });
    const response = await page.goto(`templates/${t.slug}/`);
    expect(response.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toContainText(t.headline);
    await expect(page.locator('.template-site')).toBeVisible();
    await expect.poll(() => page.evaluate(() => [...document.images].filter(img => img.getBoundingClientRect().top < innerHeight).every(img => img.complete && img.naturalWidth > 0))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
    await page.setViewportSize({ width: 360, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
    const menu = page.locator('[data-action="menu-toggle"]');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#mobile-navigation')).toBeVisible();
    await page.locator('#mobile-navigation a[href="#contact"]').click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    const form = page.locator('[data-demo-form]').first();
    await form.locator('input[name="name"]').fill('Alex Example');
    await form.locator('input[name="email"]').fill('alex@example.com');
    if (await form.locator('input[type="date"]').count()) await form.locator('input[type="date"]').fill('2099-12-30');
    if (await form.locator('textarea').count()) await form.locator('textarea').fill('I would like to learn more about this demonstration.');
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[data-form-status]')).not.toBeEmpty();
    await expect(form.locator('[data-form-status]')).toContainText(/demo|preview|locally|not sent/i);
    expect(errors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });
}

for (const t of templates.filter(t => t.variant === 0)) {
  test(`Accessibility · ${t.categoryLabel}`, async ({ page }) => {
    await page.goto(`templates/${t.slug}/`);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(results.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
  });
}
