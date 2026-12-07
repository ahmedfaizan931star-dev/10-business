import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const templates = JSON.parse(await readFile(new URL('../../data/templates.json', import.meta.url), 'utf8'));
const inCategory = category => `templates/${templates.find(t => t.category === category).slug}/`;

test('ecommerce bag, saved products and empty states are functional', async ({ page }) => {
  await page.goto(inCategory('ecommerce'));
  await page.locator('[data-action="cart-add"]').first().click();
  await expect(page.locator('[data-cart-count]').first()).toHaveText('1');
  await page.locator('[data-action="cart-open"]').click();
  await expect(page.locator('[data-cart-dialog]')).toBeVisible();
  await expect(page.locator('[data-cart-items]')).not.toBeEmpty();
  await page.locator('[data-action="cart-remove"]').first().click();
  await expect(page.locator('[data-cart-count]').first()).toHaveText('0');
  await page.getByRole('button', { name: 'Close shopping bag', exact: true }).click();
  await page.locator('[data-action="product-filter"][data-filter="favorite"]').click();
  await expect(page.locator('[data-product-card]:visible')).toHaveCount(0);
  await page.locator('[data-action="product-filter"][data-filter="all"]').click();
  await page.locator('[data-action="product-save"]').first().click();
  await page.locator('[data-action="product-filter"][data-filter="favorite"]').click();
  await expect(page.locator('[data-product-card]:visible')).toHaveCount(1);
});

test('SaaS pricing toggles update the displayed plan values', async ({ page }) => {
  await page.goto(inCategory('saas'));
  const prices = page.locator('[data-price]');
  const monthly = await prices.allTextContents();
  await page.locator('[data-action="billing"][data-period="year"]').click();
  const yearly = await prices.allTextContents();
  expect(yearly).not.toEqual(monthly);
  await page.locator('[data-action="billing"][data-period="month"]').click();
  await expect(prices).toHaveText(monthly);
});

test('property filters show matching listings and restore all', async ({ page }) => {
  await page.goto(inCategory('real-estate'));
  const total = await page.locator('[data-property-card]').count();
  const featured = await page.locator('[data-property-card][data-featured="true"]').count();
  await page.locator('[data-action="property-filter"][data-filter="featured"]').click();
  await expect(page.locator('[data-property-card]:visible')).toHaveCount(featured);
  await page.locator('[data-action="property-filter"][data-filter="all"]').click();
  await expect(page.locator('[data-property-card]:visible')).toHaveCount(total);
});

test('FAQ disclosures work with the keyboard', async ({ page }) => {
  await page.goto(inCategory('finance'));
  const details = page.locator('details').first();
  await details.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(details).toHaveAttribute('open', '');
  await expect(details.locator('p')).toBeVisible();
});

test('invalid form input cannot submit or leave the local demonstration', async ({ page }) => {
  await page.goto(inCategory('agency'));
  const form = page.locator('[data-demo-form]').first();
  await form.locator('input[name="name"]').fill('Alex Example');
  await form.locator('input[name="email"]').fill('not-an-email');
  await form.locator('button[type="submit"]').click();
  expect(await form.locator('input[name="email"]').evaluate(input => input.validity.valid)).toBe(false);
  await expect(form.locator('[data-form-status]')).toHaveAttribute('data-state', 'error');
  await expect(form.locator('[data-form-status]')).toContainText(/required fields|valid email/i);
  expect(new URL(page.url()).pathname).toContain('/templates/');
});
