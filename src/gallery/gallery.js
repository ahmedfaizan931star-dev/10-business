const manifestElement = document.getElementById('template-data');

if (manifestElement) {
  let payload;
  try {
    payload = JSON.parse(manifestElement.textContent);
  } catch {
    // The server-rendered collection remains usable if its manifest is unavailable.
  }

  if (payload && Array.isArray(payload.templates)) {
    initializeGallery(payload);
  }
}

function initializeGallery({ templates, repoUrl }) {
  const byId = new Map(templates.map((template) => [String(template.id), template]));
  const categories = new Map(templates.map((template) => [template.category, template.categoryLabel]));
  const stacks = new Set(templates.map((template) => template.stack));
  const cards = new Map([...document.querySelectorAll('[data-template-id]')].map((card) => [card.dataset.templateId, card]));
  const search = document.getElementById('template-search');
  const categorySelect = document.getElementById('category-filter');
  const stackSelect = document.getElementById('stack-filter');
  const sortSelect = document.getElementById('sort-filter');
  const savedToggle = document.getElementById('saved-toggle');
  const grid = document.getElementById('template-grid');
  const resultCount = document.getElementById('result-count');
  const showingCount = document.getElementById('showing-count');
  const loadMore = document.getElementById('load-more');
  const empty = document.getElementById('empty-state');
  const announcement = document.getElementById('gallery-announcement');
  const dialog = document.getElementById('template-dialog');
  const dialogImage = document.getElementById('dialog-image');
  const storageKey = 'artifactloop:templates:saved:v1';
  const batchSize = 18;
  let limit = batchSize;
  let lastDialogTrigger = null;
  let storageWorks = true;
  let searchTimer;
  let favoriteIds = readFavorites();
  let state = readState();
  let matching = [];
  const normalize = (value) => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const searchIndex = new Map(templates.map((template) => [String(template.id), normalize([template.name, template.headline, template.description, template.categoryLabel, template.stack, ...(template.tags || [])].join(' '))]));

  function readFavorites() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Set(Array.isArray(stored) ? stored.map(String).filter((id) => byId.has(id)) : []);
    } catch {
      storageWorks = false;
      return new Set();
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...favoriteIds]));
      storageWorks = true;
    } catch {
      storageWorks = false;
    }
  }

  function readState() {
    const params = new URLSearchParams(location.search);
    const category = params.get('category');
    const stack = params.get('stack');
    const sort = params.get('sort');
    return {
      query: (params.get('q') || '').slice(0, 200),
      category: categories.has(category) ? category : 'all',
      stack: stacks.has(stack) ? stack : 'all',
      sort: ['name', 'category'].includes(sort) ? sort : 'featured',
      saved: params.get('saved') === '1',
    };
  }

  function writeState() {
    const url = new URL(location.href);
    const values = { q: state.query, category: state.category === 'all' ? '' : state.category, stack: state.stack === 'all' ? '' : state.stack, sort: state.sort === 'featured' ? '' : state.sort, saved: state.saved ? '1' : '' };
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    try {
      history.replaceState(null, '', url);
    } catch {
      // Filtering also works from an offline file URL or a restricted embedding.
    }
  }

  function synchronizeControls() {
    search.value = state.query;
    categorySelect.value = state.category;
    stackSelect.value = state.stack;
    sortSelect.value = state.sort;
    savedToggle.setAttribute('aria-pressed', String(state.saved));
    document.querySelectorAll('[data-category-filter]').forEach((button) => {
      const active = button.dataset.categoryFilter === state.category;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function updateFavoriteButtons() {
    document.getElementById('saved-count').textContent = String(favoriteIds.size);
    document.querySelectorAll('[data-save-template]').forEach((button) => {
      const id = button.dataset.saveTemplate;
      const saved = favoriteIds.has(id);
      const template = byId.get(id);
      button.setAttribute('aria-pressed', String(saved));
      button.setAttribute('aria-label', `${saved ? 'Unsave' : 'Save'} ${template?.name || 'template'}`);
      button.title = saved ? 'Remove from saved templates' : 'Save this template';
    });
  }

  function update({ resetLimit = true, updateUrl = true } = {}) {
    if (resetLimit) limit = batchSize;
    const terms = normalize(state.query.trim()).split(/\s+/).filter(Boolean);
    matching = templates.filter((template) => {
      const id = String(template.id);
      return (state.category === 'all' || template.category === state.category)
        && (state.stack === 'all' || template.stack === state.stack)
        && (!state.saved || favoriteIds.has(id))
        && terms.every((term) => searchIndex.get(id).includes(term));
    });
    matching.sort((a, b) => {
      if (state.sort === 'name') return a.name.localeCompare(b.name);
      if (state.sort === 'category') return a.categoryLabel.localeCompare(b.categoryLabel) || a.name.localeCompare(b.name);
      return (Number(a.variant) || 0) - (Number(b.variant) || 0) || Number(a.id) - Number(b.id);
    });
    const visibleIds = new Set(matching.slice(0, limit).map((template) => String(template.id)));
    cards.forEach((card, id) => { card.hidden = !visibleIds.has(id); });
    const fragment = document.createDocumentFragment();
    matching.forEach((template) => {
      const card = cards.get(String(template.id));
      if (card) fragment.append(card);
    });
    grid.append(fragment);
    const visibleCount = Math.min(limit, matching.length);
    resultCount.textContent = `${matching.length} ${matching.length === 1 ? 'template' : 'templates'}`;
    showingCount.textContent = matching.length ? `Showing ${visibleCount} of ${matching.length} templates` : '';
    document.getElementById('active-category').textContent = state.saved ? 'Saved templates' : (categories.get(state.category) || 'All templates');
    empty.hidden = matching.length > 0;
    grid.hidden = matching.length === 0;
    document.getElementById('empty-message').textContent = state.saved && favoriteIds.size === 0
      ? 'Save the templates that catch your eye using the bookmark on each preview. Your favorites will be collected here.'
      : 'We couldn’t find a template with those filters. Try a different word or explore the whole collection.';
    loadMore.hidden = visibleCount >= matching.length;
    loadMore.setAttribute('aria-label', `Show more templates — ${Math.min(batchSize, matching.length - visibleCount)} in the next group`);
    const filters = [state.query.trim() ? `“${state.query.trim()}”` : '', categories.get(state.category) || '', state.stack === 'all' ? '' : state.stack, state.saved ? 'Saved templates' : ''].filter(Boolean);
    document.getElementById('active-filters').hidden = !filters.length;
    document.getElementById('active-filter-description').textContent = filters.join(' / ');
    synchronizeControls();
    updateFavoriteButtons();
    if (updateUrl) writeState();
  }

  function resetFilters() {
    clearTimeout(searchTimer);
    state = { query: '', category: 'all', stack: 'all', sort: 'featured', saved: false };
    update();
  }

  function showTemplate(id, trigger) {
    const template = byId.get(String(id));
    if (!template) return;
    const previewUrl = `./templates/${encodeURIComponent(template.slug)}/`;
    document.getElementById('dialog-category').textContent = `${template.categoryLabel} / Template ${String(template.id).padStart(3, '0')}`;
    document.getElementById('dialog-title').textContent = template.name;
    document.getElementById('dialog-description').textContent = template.description;
    document.getElementById('dialog-stack').textContent = template.stack;
    document.getElementById('dialog-stack').className = `stack-badge stack-badge--${template.stack.toLowerCase()}`;
    dialogImage.hidden = false;
    dialogImage.alt = `${template.name} website preview`;
    dialogImage.dataset.fallback = `./${String(template.image).replace(/^\.?\//, '')}`;
    dialogImage.dataset.usedFallback = 'false';
    dialogImage.src = `./previews/${encodeURIComponent(template.slug)}.webp`;
    document.getElementById('dialog-preview-link').href = previewUrl;
    document.getElementById('dialog-demo').href = previewUrl;
    document.getElementById('dialog-download').href = `./downloads/${encodeURIComponent(template.slug)}.zip`;
    document.getElementById('dialog-download').download = `${template.slug}.zip`;
    document.getElementById('dialog-source').href = `${repoUrl}/tree/main/templates/${encodeURIComponent(template.slug)}`;
    const tags = document.getElementById('dialog-tags');
    tags.replaceChildren(...(template.tags || []).map((tag) => {
      const item = document.createElement('span');
      item.textContent = tag;
      return item;
    }));
    const features = document.getElementById('dialog-features');
    const featureTitles = (template.features || []).slice(0, 3).map((feature) => typeof feature === 'string' ? feature : feature.title).filter(Boolean);
    features.replaceChildren(...(featureTitles.length ? featureTitles : ['Responsive desktop and mobile layouts', 'Editable source files', 'Local demo interactions']).map((text) => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    lastDialogTrigger = trigger;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
      document.getElementById('close-dialog').focus({ preventScroll: true });
    } else {
      location.href = previewUrl;
    }
  }

  search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const query = search.value.slice(0, 200);
    searchTimer = setTimeout(() => {
      state.query = query;
      update();
    }, 120);
  });
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && search.value) {
      clearTimeout(searchTimer);
      state.query = '';
      update();
    }
  });
  categorySelect.addEventListener('change', () => { state.category = categorySelect.value; update(); });
  stackSelect.addEventListener('change', () => { state.stack = stackSelect.value; update(); });
  sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; update(); });
  savedToggle.addEventListener('click', () => { state.saved = !state.saved; update(); });
  document.querySelectorAll('[data-category-filter]').forEach((button) => {
    button.addEventListener('click', () => { state.category = button.dataset.categoryFilter; update(); });
  });
  document.querySelectorAll('[data-collection]').forEach((link) => {
    link.addEventListener('click', () => {
      clearTimeout(searchTimer);
      state = { query: '', category: link.dataset.collection, stack: 'all', sort: 'featured', saved: false };
      update();
    });
  });
  document.querySelectorAll('[data-clear-filters]').forEach((button) => button.addEventListener('click', resetFilters));
  document.querySelectorAll('[data-save-template]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.saveTemplate;
      const saved = !favoriteIds.has(id);
      if (saved) favoriteIds.add(id);
      else favoriteIds.delete(id);
      saveFavorites();
      update({ resetLimit: false, updateUrl: false });
      announcement.textContent = `${byId.get(id).name} ${saved ? 'saved' : 'removed from saved templates'}.${saved && !storageWorks ? ' Saved for this session; browser storage is unavailable.' : ''}`;
      if (state.saved && !saved) savedToggle.focus({ preventScroll: true });
    });
  });
  document.querySelectorAll('[data-open-template]').forEach((button) => {
    button.addEventListener('click', () => showTemplate(button.dataset.openTemplate, button));
  });
  loadMore.addEventListener('click', () => {
    const nextTemplate = matching[limit];
    limit += batchSize;
    update({ resetLimit: false, updateUrl: false });
    if (loadMore.hidden && nextTemplate) cards.get(String(nextTemplate.id))?.querySelector('a')?.focus({ preventScroll: true });
  });
  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (lastDialogTrigger?.isConnected && !lastDialogTrigger.closest('[hidden]')) lastDialogTrigger.focus({ preventScroll: true });
  });
  dialogImage.addEventListener('error', () => {
    if (dialogImage.dataset.usedFallback !== 'true') {
      dialogImage.dataset.usedFallback = 'true';
      dialogImage.src = dialogImage.dataset.fallback;
    } else {
      dialogImage.hidden = true;
    }
  });
  document.querySelectorAll('.template-screenshot').forEach((image) => {
    const markMissing = () => {
      image.classList.add('is-unavailable');
      const fallback = image.closest('.card-preview, .collection-preview')?.querySelector('[data-fallback-src]');
      if (fallback && !fallback.dataset.loaded) {
        fallback.dataset.loaded = 'true';
        fallback.src = fallback.dataset.fallbackSrc;
      }
    };
    image.addEventListener('error', markMissing);
    if (image.complete && !image.naturalWidth) markMissing();
  });
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const typing = target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    if (event.key === '/' && !typing && !dialog.open && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      search.focus();
    }
  });
  window.addEventListener('popstate', () => { state = readState(); update({ updateUrl: false }); });
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey || event.key === null) {
      favoriteIds = readFavorites();
      update({ resetLimit: false, updateUrl: false });
    }
  });
  document.documentElement.classList.add('is-enhanced');
  update({ updateUrl: false });
}
