import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { catalogue, ROOT, stacks } from '../scripts/lib.mjs';
import { renderTemplate } from '../src/templates/render.mjs';
import { htmlToJsx } from '../scripts/native-source.mjs';

const templates = await catalogue();
test('catalogue contains exactly 100 unique, complete website concepts', () => {
  assert.equal(templates.length, 100);
  for (const property of ['id', 'slug', 'name', 'headline']) assert.equal(new Set(templates.map(t => t[property])).size, 100, `Duplicate ${property}`);
  for (const t of templates) {
    assert.match(t.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    for (const field of ['name','headline','description','category','categoryLabel','eyebrow','cta','secondaryCta','imageAlt']) assert.ok(t[field]?.length >= 2, `${t.slug}: missing ${field}`);
    assert.ok(t.description.length >= 40);
    assert.ok(t.features.length >= 3);
    assert.ok(t.stats.length >= 3);
    assert.ok((t.items || t.products).length >= 3);
    assert.ok(t.testimonial.quote.length > 30);
    assert.ok(stacks.includes(t.stack));
    assert.ok(t.variant >= 0 && t.variant < 5);
    assert.match(t.image, /^images\/[a-z0-9-]+\.(?:jpg|webp)$/);
    for (const color of ['accent','background','foreground','muted']) assert.match(t[color], /^#[0-9a-f]{6}$/i);
    assert.doesNotMatch(JSON.stringify(t), /lorem ipsum|your company|TODO|placeholder text/i);
  }
});
test('all 20 categories include 5 concepts and all 5 stacks include 20', () => {
  const categories = [...new Set(templates.map(t => t.category))];
  assert.equal(categories.length, 20);
  for (const c of categories) assert.equal(templates.filter(t => t.category === c).length, 5, c);
  for (const stack of stacks) assert.equal(templates.filter(t => t.stack === stack).length, 20, stack);
});
test('every template references a real local, size-budgeted image', async () => {
  for (const image of new Set(templates.map(t => t.image))) {
    const s = await stat(path.join(ROOT, 'public', image));
    assert.ok(s.size > 1500, `Empty image: ${image}`);
    assert.ok(s.size < 550000, `Oversized image: ${image}`);
  }
});
test('template rendering escapes hostile content and does not inject executable attributes', () => {
  const hostile = { ...templates[0], name: '\"><img src=x onerror=alert(1)>', headline: '<script>alert(1)</script>', imageAlt: '\" onload=alert(1) x=\"', accent: 'red;position:fixed' };
  const html = renderTemplate(hostile);
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<img src=x onerror='));
  assert.ok(!html.includes('red;position:fixed'));
});
test('native JSX preserves escaped text, SVG attributes and CSS custom properties', () => {
  const jsx = htmlToJsx('<div class="box" style="--color:#fff;padding-top:2px"><label for="email">A &amp; B</label><input id="email" required><svg viewBox="0 0 24 24" stroke-width="2"></svg></div>');
  assert.ok(jsx.includes('className='));
  assert.ok(jsx.includes('htmlFor='));
  assert.ok(jsx.includes('"--color":"#fff"'));
  assert.ok(jsx.includes('"paddingTop":"2px"'));
  assert.ok(jsx.includes('strokeWidth='));
  assert.ok(jsx.includes('A & B'));
});
