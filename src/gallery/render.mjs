const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const jsonForHtml = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const safeColor = (value, fallback) => /^#[a-f\d]{3,8}$/i.test(value || '') ? value : fallback;
const accentInk = (color) => {
  const hex = safeColor(color, '#e9654a').slice(1);
  const rgb = (hex.length === 3 ? [...hex].map((char) => char + char).join('') : hex).slice(0, 6);
  const channels = [0, 2, 4].map((offset) => parseInt(rgb.slice(offset, offset + 2), 16) / 255).map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 > 0.179 ? '#000000' : '#ffffff';
};
const icons = {
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  diagonal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M6.5 20V4.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1V20L12 16.5 6.5 20Z"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/></svg>',
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-14-2 18"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>',
};

const brandMark = '<svg class="brand-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M10 7a7 7 0 0 1 12 5c0 6-12 6-12 12a7 7 0 0 1 0-14c6 0 6 12 12 12a7 7 0 0 1-5-12" stroke="currentColor" stroke-width="3.3" stroke-linecap="round"/></svg>';
const stackClass = (stack) => String(stack || 'HTML').toLowerCase();
const localImage = (path) => './' + String(path || '').replace(/^\.?\//, '');

function fallback(t, mode = 'card') {
  return `<div class="preview-fallback preview-fallback--${mode}" aria-hidden="true" style="--preview-bg:${safeColor(t.background, '#e9e5de')};--preview-fg:${safeColor(t.foreground, '#22251f')};--preview-accent:${safeColor(t.accent, '#e9654a')};--preview-accent-ink:${accentInk(t.accent)}">
    <div class="mini-nav"><span>${escapeHtml(t.name)}</span><i></i><i></i><i></i></div>
    <div class="mini-composition"><div class="mini-copy"><span>${escapeHtml(t.categoryLabel)}</span><strong>${escapeHtml(t.headline)}</strong><i></i><i></i><b>${escapeHtml(t.cta || 'Explore')}</b></div><img data-fallback-src="${escapeHtml(localImage(t.image))}" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='360' height='460'/%3E" alt="" width="360" height="460" loading="lazy" decoding="async"></div>
    <div class="mini-footer"><i></i><i></i><i></i></div>
  </div>`;
}

function card(t, index) {
  const name = escapeHtml(t.name);
  const slug = escapeHtml(t.slug);
  return `<article class="template-card" data-template-id="${escapeHtml(t.id)}" data-category="${escapeHtml(t.category)}" data-stack="${escapeHtml(t.stack)}">
    <div class="card-preview" style="--preview-accent:${safeColor(t.accent, '#e9654a')};--preview-accent-ink:${accentInk(t.accent)}">
      <a class="preview-link" href="./templates/${slug}/">
        ${fallback(t)}
        <img class="template-screenshot" src="./previews/${slug}.webp" data-fallback-image="${escapeHtml(localImage(t.image))}" alt="${name} website preview" width="720" height="480" loading="${index < 3 ? 'eager' : 'lazy'}" decoding="async">
        <span class="preview-open">Open live demo<span class="sr-only">: ${name}</span> ${icons.diagonal}</span>
      </a>
      <span class="stack-badge stack-badge--${stackClass(t.stack)}"><i></i>${escapeHtml(t.stack)}</span>
      <button class="save-button js-control" type="button" data-save-template="${escapeHtml(t.id)}" aria-label="Save ${name}" aria-pressed="false">${icons.bookmark}</button>
    </div>
    <div class="card-copy">
      <div class="card-meta"><span>${escapeHtml(t.categoryLabel)}</span><span class="card-number">${String(t.id).padStart(3, '0')}</span></div>
      <div class="card-title-row"><h3><a href="./templates/${slug}/">${name}</a></h3><button class="card-details js-control" type="button" data-open-template="${escapeHtml(t.id)}" aria-label="View ${name} details">${icons.diagonal}</button></div>
      <p>${escapeHtml(t.description)}</p>
      <div class="card-bottom"><span>${escapeHtml((t.tags || []).slice(0, 2).join(' · '))}</span><a href="./downloads/${slug}.zip" download aria-label="Download ${name} source">${icons.download}</a></div>
    </div>
  </article>`;
}

function collection(t, { label, title, description, number, className }) {
  if (!t) return '';
  return `<a class="collection-card ${className}" href="#explore" data-collection="${escapeHtml(t.category)}">
    <div class="collection-copy"><span class="eyebrow">${escapeHtml(label)}</span><h3>${escapeHtml(title)}</h3><span class="collection-description">${escapeHtml(description)}</span></div>
    <div class="collection-preview" aria-hidden="true">${fallback(t, 'collection')}<img class="template-screenshot" src="./previews/${escapeHtml(t.slug)}.webp" alt="" width="720" height="480" loading="lazy" decoding="async"></div>
    <span class="collection-number">${number}</span><span class="collection-arrow">${icons.diagonal}</span>
  </a>`;
}

export function renderGallery(templates, { repoUrl = 'https://github.com/ahmedfaizan931star-dev/10-business', basePath = '/10-business/' } = {}) {
  const categories = [...new Map(templates.map((t) => [t.category, { id: t.category, label: t.categoryLabel }])).values()];
  const stacks = ['HTML', 'React', 'Vue', 'Svelte', 'Astro'].filter((stack) => templates.some((t) => t.stack === stack));
  const countCategory = (id) => templates.filter((t) => t.category === id).length;
  const safeRepoUrl = /^https:\/\/github\.com\/[a-zA-Z\d_.-]+\/[a-zA-Z\d_.-]+\/?$/.test(repoUrl) ? repoUrl.replace(/\/$/, '') : 'https://github.com/ahmedfaizan931star-dev/10-business';
  const total = templates.length;
  const collectionTemplates = {
    creative: templates.find((t) => t.category === 'agency') || templates[0],
    architecture: templates.find((t) => t.category === 'architecture') || templates[1],
    commerce: templates.find((t) => t.category === 'ecommerce') || templates[2],
  };
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f6f5f1">
  <meta name="description" content="Explore ${total} thoughtfully designed, responsive website templates for ArtifactLoop. Discover ${categories.length} categories across ${stacks.join(', ')} with live demos and source downloads.">
  <meta property="og:title" content="ArtifactLoop Templates — A better starting point.">
  <meta property="og:description" content="${total} considered websites. ${categories.length} categories. ${stacks.length} ways to build. Find your next beginning.">
  <meta property="og:type" content="website">
  <title>ArtifactLoop Templates — A better starting point.</title>
  <link rel="icon" type="image/svg+xml" href="./favicon.svg">
  <link rel="stylesheet" href="./assets/gallery.css">
  <script type="module" src="./assets/gallery.js"></script>
</head>
<body data-base-path="${escapeHtml(basePath)}">
  <a class="skip-link" href="#explore">Skip to templates</a>
  <header class="site-header">
    <div class="header-inner shell">
      <a class="brand" href="./" aria-label="ArtifactLoop Templates home">${brandMark}<span>ArtifactLoop <span class="brand-label">Templates</span></span></a>
      <nav class="main-nav" aria-label="Main navigation"><a class="nav-current" href="#explore">Explore</a><a href="#collections">Collections</a><a href="#about">The details</a></nav>
      <a class="repo-button" href="./downloads/artifactloop-100.zip" download>Get the collection ${icons.download}</a>
    </div>
  </header>
  <main>
    <section class="hero shell" aria-labelledby="hero-title">
      <div class="hero-topline"><p class="eyebrow"><span class="status-dot"></span> A collection for the next thing</p><span class="edition-label">Vol. 001 / ${total} templates</span></div>
      <div class="hero-content">
        <h1 id="hero-title">A better<br><span>starting point.</span><svg class="hero-asterisk" viewBox="0 0 80 80" aria-hidden="true"><path d="M40 7v66M7 40h66M17 17l46 46M17 63l46-46" stroke="currentColor" stroke-width="12"/></svg></h1>
        <div class="hero-note"><p>For the idea you can’t stop<br class="desktop-break"> thinking about.</p><p class="hero-description">Thoughtfully designed websites for ambitious beginnings. Find a look you love, choose your stack, and make it yours.</p><a class="text-link" href="#explore">Find your template ${icons.down}</a></div>
      </div>
      <div class="hero-bottom"><p><span class="small-cross" aria-hidden="true">+</span> Good design. Less starting from scratch.</p><div class="hero-stats" aria-label="Collection summary"><span><strong>${total}</strong> templates</span><span><strong>${categories.length}</strong> categories</span><span><strong>${stacks.length}</strong> stacks</span></div></div>
    </section>

    <section id="collections" class="collections shell" aria-labelledby="collections-title">
      <div class="section-topline"><h2 id="collections-title" class="eyebrow">A few places to begin</h2><span>Made for different kinds of good ideas</span></div>
      <div class="collection-grid">
        ${collection(collectionTemplates.creative, { label: 'For independent minds', title: 'Make your mark.', description: 'Studios & creative agencies', number: '01', className: 'collection--creative' })}
        ${collection(collectionTemplates.architecture, { label: 'For considered spaces', title: 'Room for an idea.', description: 'Architecture & interiors', number: '02', className: 'collection--spaces' })}
        ${collection(collectionTemplates.commerce, { label: 'For things worth finding', title: 'Open for possibility.', description: 'Shops & independent brands', number: '03', className: 'collection--commerce' })}
      </div>
    </section>

    <section id="explore" class="explore shell" aria-labelledby="explore-title">
      <div class="explore-heading"><div><p class="eyebrow">The template library</p><h2 id="explore-title">Find your next beginning<span>.</span></h2></div><p class="collection-count">${total} perspectives.<br>One is yours.</p></div>
      <div class="search-toolbar filter-controls">
        <div class="search-field">${icons.search}<label class="sr-only" for="template-search">Search templates</label><input id="template-search" type="search" placeholder="A business, a style, an idea…" autocomplete="off" spellcheck="false"><kbd aria-hidden="true">/</kbd></div>
        <button id="saved-toggle" class="saved-toggle" type="button" aria-pressed="false">${icons.bookmark}<span>Saved</span><span id="saved-count">0</span></button>
      </div>
      <noscript><p class="no-script-note">All ${total} templates are shown below. Enable JavaScript to search, filter, save favorites, and open template details.</p></noscript>
      <div class="library-layout">
        <aside class="category-sidebar filter-controls" aria-label="Template categories">
          <div class="sidebar-heading"><h3>Categories</h3><span>${categories.length}</span></div>
          <div class="category-list"><button type="button" class="category-button is-active" data-category-filter="all" aria-pressed="true"><span>All templates</span><span>${total}</span></button>${categories.map((category) => `<button type="button" class="category-button" data-category-filter="${escapeHtml(category.id)}" aria-pressed="false"><span>${escapeHtml(category.label)}</span><span>${countCategory(category.id)}</span></button>`).join('')}</div>
          <div class="sidebar-note"><span class="sidebar-note-icon">${icons.code}</span><h4>Your stack.<br>Your starting point.</h4><p>Every template comes with source files you can make your own.</p><a href="#about">A few useful details ${icons.diagonal}</a></div>
        </aside>
        <div class="library-content">
          <div class="results-toolbar"><div class="results-heading"><h3 id="active-category">All templates</h3><p id="result-count" role="status" aria-live="polite">${total} templates</p></div><div class="select-filters filter-controls"><label class="mobile-category"><span class="sr-only">Category</span><select id="category-filter"><option value="all">All categories</option>${categories.map((category) => `<option value="${escapeHtml(category.id)}">${escapeHtml(category.label)}</option>`).join('')}</select></label><label><span class="sr-only">Technology stack</span><select id="stack-filter"><option value="all">All stacks</option>${stacks.map((stack) => `<option value="${escapeHtml(stack)}">${escapeHtml(stack)}</option>`).join('')}</select></label><label><span class="sr-only">Sort templates</span><select id="sort-filter"><option value="featured">Curated order</option><option value="name">Name: A–Z</option><option value="category">Category: A–Z</option></select></label></div></div>
          <div id="active-filters" class="active-filters" hidden><span id="active-filter-description"></span><button type="button" data-clear-filters>Clear filters ${icons.close}</button></div>
          <div id="template-grid" class="template-grid">${templates.map(card).join('')}</div>
          <div id="empty-state" class="empty-state" hidden><div>${icons.search}</div><h3>A new direction, perhaps?</h3><p id="empty-message">We couldn’t find a template with those filters. Try a different word or explore the whole collection.</p><button class="button button-dark" type="button" data-clear-filters>Explore all templates ${icons.arrow}</button></div>
          <div class="load-more-wrap"><button id="load-more" class="button button-outline" type="button" hidden>Show more templates ${icons.down}</button><p id="showing-count"></p></div>
        </div>
      </div>
    </section>

    <section id="about" class="about-section" aria-labelledby="about-title">
      <div class="shell about-inner"><div class="about-intro"><span class="eyebrow">A little less friction</span><h2 id="about-title">From “what if”<br>to <em>what’s next.</em></h2><p>Start with a considered foundation. Put your own story into every detail.</p><a class="text-link" href="#explore">Back to the collection ${icons.arrow}</a></div><div class="about-steps"><article><span>01</span><div><h3>Find your direction</h3><p>Browse ${categories.length} categories, save your favorites, and open each live demo to explore the details.</p></div></article><article><span>02</span><div><h3>Start with your stack</h3><p>Choose from ${stacks.join(', ')}. Download a self-contained starter and follow the included setup instructions.</p></div></article><article><span>03</span><div><h3>Make it yours</h3><p>Add your content and connect your services. Forms, bookings, and shopping interactions demonstrate the experience locally.</p></div></article></div></div>
    </section>
  </main>
  <footer class="site-footer shell"><div class="footer-top"><a class="brand" href="./">${brandMark}<span>ArtifactLoop <span class="brand-label">Templates</span></span></a><p>A considered beginning.<br>Whatever you’re building.</p><nav aria-label="Footer navigation"><a href="${safeRepoUrl}" target="_blank" rel="noreferrer">Repository ${icons.diagonal}</a><a href="./credits/">Image credits ${icons.diagonal}</a><a href="#explore">All templates ${icons.diagonal}</a></nav></div><div class="footer-bottom"><span>Built for ArtifactLoop · Collection 001</span><span>Demo brands & content · Made to be made yours</span><a href="#hero-title">Back to top ↑</a></div></footer>
  <dialog id="template-dialog" class="template-dialog" aria-labelledby="dialog-title"><div class="dialog-shell"><div class="dialog-topbar"><span id="dialog-category" class="eyebrow">Template details</span><button id="close-dialog" class="icon-button" type="button" aria-label="Close template details">${icons.close}</button></div><div class="dialog-body"><div class="dialog-preview"><img id="dialog-image" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='720' height='480'/%3E" alt="" width="720" height="480"><a id="dialog-preview-link" href="#explore" target="_blank" rel="noreferrer">Explore the live demo ${icons.diagonal}</a></div><div class="dialog-details"><span id="dialog-stack" class="stack-badge"></span><h2 id="dialog-title">A new beginning</h2><p id="dialog-description"></p><div id="dialog-tags" class="dialog-tags"></div><h3>A foundation to make your own</h3><ul id="dialog-features"></ul><div class="dialog-actions"><a id="dialog-demo" class="button button-dark" href="#explore" target="_blank" rel="noreferrer">Open live demo ${icons.diagonal}</a><a id="dialog-download" class="button button-outline" href="#explore" download>Download source ${icons.download}</a><a id="dialog-source" class="dialog-source-link" href="${safeRepoUrl}" target="_blank" rel="noreferrer">Repository source (access required) ${icons.code}</a></div><p class="dialog-note">Responsive layout · Local demo interactions<br>Setup instructions included with the source.</p></div></div></div></dialog>
  <div id="gallery-announcement" class="sr-only" role="status" aria-live="polite"></div>
  <script id="template-data" type="application/json">${jsonForHtml({ templates: templates.map(({ id, slug, name, category, categoryLabel, stack, variant, headline, description, image, tags, features }) => ({ id, slug, name, category, categoryLabel, stack, variant, headline, description, image, tags, features: (features || []).map((feature) => typeof feature === 'string' ? feature : feature.title) })), repoUrl: safeRepoUrl })}</script>
</body>
</html>`;
}
