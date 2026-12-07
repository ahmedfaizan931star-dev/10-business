import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const templates = JSON.parse(await readFile(new URL('../../data/templates.json', import.meta.url), 'utf8'));
const visibleCards = (page) => page.locator('.template-card:visible');
const curated = [...templates].sort((a, b) => a.variant - b.variant || a.id - b.id);

async function openGallery(page) {
  await page.goto('./');
  await expect(page.locator('html')).toHaveClass(/is-enhanced/);
}

test('gallery renders the complete catalogue and progressively shows eighteen varied templates', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openGallery(page);
  await expect(page).toHaveTitle(/ArtifactLoop Templates/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/A better.*starting point/);
  await expect(page.locator('.template-card')).toHaveCount(100);
  await expect(visibleCards(page)).toHaveCount(18);
  await expect(page.locator('#result-count')).toHaveText('100 templates');
  await expect(page.locator('#showing-count')).toHaveText('Showing 18 of 100 templates');
  const firstIds = await visibleCards(page).evaluateAll((cards) => cards.map((card) => Number(card.dataset.templateId)));
  expect(firstIds).toEqual(curated.slice(0, 18).map((template) => template.id));
  expect(errors).toEqual([]);
});

test('search, an empty result, and clear filters keep the collection usable', async ({ page }) => {
  await openGallery(page);
  await page.keyboard.press('/');
  await expect(page.locator('#template-search')).toBeFocused();
  await page.locator('#template-search').fill(templates[0].name);
  await expect(visibleCards(page)).toHaveCount(1);
  await expect(visibleCards(page).first()).toHaveAttribute('data-template-id', String(templates[0].id));
  await expect(page).toHaveURL(new RegExp(`q=${encodeURIComponent(templates[0].name).replace(/%20/g, '\\+')}`));
  await page.locator('#template-search').fill('unlikely-no-matching-template-62417');
  await expect(page.locator('#empty-state')).toBeVisible();
  await expect(visibleCards(page)).toHaveCount(0);
  await page.locator('#empty-state [data-clear-filters]').click();
  await expect(visibleCards(page)).toHaveCount(18);
  await expect(page.locator('#template-search')).toHaveValue('');
  await expect(page.locator('#empty-state')).toBeHidden();
});

test('category and stack filters combine, survive reload, and clear together', async ({ page }) => {
  await openGallery(page);
  await page.locator('[data-category-filter="restaurant"]').click();
  await expect(visibleCards(page)).toHaveCount(5);
  await expect(page.locator('#category-filter')).toHaveValue('restaurant');
  const target = templates.find((template) => template.category === 'restaurant' && template.stack === 'React');
  expect(target).toBeTruthy();
  await page.locator('#stack-filter').selectOption('React');
  await expect(visibleCards(page)).toHaveCount(1);
  await expect(visibleCards(page).first()).toHaveAttribute('data-template-id', String(target.id));
  await page.reload();
  await expect(page.locator('#stack-filter')).toHaveValue('React');
  await expect(page.locator('#category-filter')).toHaveValue('restaurant');
  await expect(visibleCards(page)).toHaveCount(1);
  await page.locator('#active-filters [data-clear-filters]').click();
  await expect(page.locator('#result-count')).toHaveText('100 templates');
  await expect(page.locator('#stack-filter')).toHaveValue('all');
});

test('every stack has twenty templates and name sorting is alphabetical', async ({ page }) => {
  await openGallery(page);
  for (const stack of ['HTML', 'React', 'Vue', 'Svelte', 'Astro']) {
    await page.locator('#stack-filter').selectOption(stack);
    await expect(page.locator('#result-count')).toHaveText('20 templates');
    const actualStacks = await visibleCards(page).evaluateAll((cards) => [...new Set(cards.map((card) => card.dataset.stack))]);
    expect(actualStacks).toEqual([stack]);
  }
  await page.locator('#stack-filter').selectOption('all');
  await page.locator('#sort-filter').selectOption('name');
  const displayedNames = await visibleCards(page).locator('h3').allTextContents();
  expect(displayedNames).toEqual([...templates].sort((a, b) => a.name.localeCompare(b.name)).slice(0, 18).map((template) => template.name));
});

test('saving favorites persists after reload and can be undone', async ({ page }) => {
  await openGallery(page);
  const template = curated[0];
  const saveButton = page.locator(`[data-save-template="${template.id}"]`);
  await saveButton.click();
  await expect(saveButton).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#saved-count')).toHaveText('1');
  await page.locator('#saved-toggle').click();
  await expect(visibleCards(page)).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#saved-count')).toHaveText('1');
  await expect(page.locator('#saved-toggle')).toHaveAttribute('aria-pressed', 'true');
  await expect(visibleCards(page).first()).toHaveAttribute('data-template-id', String(template.id));
  await page.locator(`[data-save-template="${template.id}"]`).click();
  await expect(page.locator('#saved-count')).toHaveText('0');
  await expect(page.locator('#empty-state')).toBeVisible();
  await expect(page.locator('#empty-message')).toContainText('bookmark');
});

test('load more eventually displays all one hundred cards without duplication', async ({ page }) => {
  await openGallery(page);
  for (const count of [36, 54, 72, 90, 100]) {
    await page.locator('#load-more').click();
    await expect(visibleCards(page)).toHaveCount(count);
  }
  await expect(page.locator('#load-more')).toBeHidden();
  await expect(page.locator('#showing-count')).toHaveText('Showing 100 of 100 templates');
  const ids = await visibleCards(page).evaluateAll((cards) => cards.map((card) => card.dataset.templateId));
  expect(new Set(ids).size).toBe(100);
});

test('template details open with correct destinations and return focus on Escape', async ({ page, request }) => {
  await openGallery(page);
  const template = curated[0];
  const trigger = page.locator(`[data-open-template="${template.id}"]`);
  await trigger.click();
  await expect(page.locator('#template-dialog')).toBeVisible();
  await expect(page.locator('#dialog-title')).toHaveText(template.name);
  await expect(page.locator('#dialog-stack')).toHaveText(template.stack);
  await expect(page.locator('#dialog-demo')).toHaveAttribute('href', `./templates/${template.slug}/`);
  await expect(page.locator('#dialog-download')).toHaveAttribute('href', `./downloads/${template.slug}.zip`);
  await expect(page.locator('#dialog-source')).toHaveAttribute('href', new RegExp(`/templates/${template.slug}$`));
  const response = await request.get(`./templates/${template.slug}/`);
  expect(response.ok()).toBeTruthy();
  const archive = await request.get(`./downloads/${template.slug}.zip`);
  expect(archive.ok()).toBeTruthy();
  expect((await archive.body()).subarray(0, 2).toString()).toBe('PK');
  await page.keyboard.press('Escape');
  await expect(page.locator('#template-dialog')).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('the collection and individual source downloads are real ZIP files', async ({ page, request }) => {
  await openGallery(page);
  await expect(page.locator('.repo-button')).toHaveAttribute('href', './downloads/artifactloop-100.zip');
  const collection = await request.get('./downloads/artifactloop-100.zip');
  expect(collection.ok()).toBeTruthy();
  const bytes = await collection.body();
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  expect(bytes.length).toBeGreaterThan(100_000);
  const template = curated[0];
  const downloadPromise = page.waitForEvent('download');
  await page.locator(`[data-template-id="${template.id}"] .card-bottom a`).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`${template.slug}.zip`);
  expect(await download.failure()).toBeNull();
});

test('curated collection shortcuts select the corresponding category', async ({ page }) => {
  await openGallery(page);
  for (const category of ['agency', 'architecture', 'ecommerce']) {
    await page.locator(`[data-collection="${category}"]`).click();
    await expect(page.locator('#category-filter')).toHaveValue(category);
    await expect(visibleCards(page)).toHaveCount(5);
    await expect(page.locator('#active-category')).toHaveText(templates.find((template) => template.category === category).categoryLabel);
  }
});

test('mobile filters work and the gallery does not overflow at key viewport widths', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openGallery(page);
  await expect(page.locator('#category-filter')).toBeVisible();
  await page.locator('#category-filter').selectOption('photography');
  await expect(visibleCards(page)).toHaveCount(5);
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
    expect(dimensions.document).toBeLessThanOrEqual(dimensions.width + 1);
    expect(dimensions.body).toBeLessThanOrEqual(dimensions.width + 1);
  }
});

test('the static collection still exposes every demo with JavaScript disabled', async ({ browser }, testInfo) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: testInfo.project.use.baseURL });
  const page = await context.newPage();
  await page.goto('./');
  await expect(page.locator('.template-card:visible')).toHaveCount(100);
  await expect(page.locator('.template-card .preview-link')).toHaveCount(100);
  await expect(page.locator('#template-search')).toBeHidden();
  await expect(page.locator('.no-script-note')).toContainText('All 100 templates');
  await context.close();
});

test('gallery and its details dialog pass WCAG A and AA automated checks', async ({ page }) => {
  await openGallery(page);
  const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
  const gallery = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(gallery.violations).toEqual([]);
  await page.locator('[data-open-template]:visible').first().click();
  const details = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(details.violations).toEqual([]);
});
