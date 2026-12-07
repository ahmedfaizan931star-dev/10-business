/**
 * Progressive, local-only template interactions.
 * Usage: const dispose = initInteractions(document); dispose() on framework unmount.
 * Contracts: data-action, data-demo-form, data-form-status, data-cart-count,
 * data-cart-dialog, data-product-card, data-property-card and data-price.
 * No requests, cookies, analytics, payments, or persistent personal data.
 */
const mounted = new WeakMap();

export function initInteractions(root = document) {
  const sites = root.matches?.('.template-site') ? [root] : [...root.querySelectorAll('.template-site')];
  const disposers = sites.map(site => {
    if (mounted.has(site)) return () => {};
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const doc = site.ownerDocument;
    const win = doc.defaultView;
    const cart = [];
    let toastTimer;
    let returnFocus;

    const toast = message => {
      const region = site.querySelector('[data-toast]');
      if (!region) return;
      win.clearTimeout(toastTimer);
      region.textContent = message;
      region.hidden = false;
      toastTimer = win.setTimeout(() => { region.hidden = true; }, 3600);
    };

    const setMenu = expanded => {
      const toggle = site.querySelector('[data-action="menu-toggle"]');
      const menu = site.querySelector('#mobile-navigation');
      if (!toggle || !menu) return;
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
      menu.hidden = !expanded;
    };

    const updateFilters = (kind, filter) => {
      const selector = kind === 'product' ? '[data-product-card]' : '[data-property-card]';
      let visible = 0;
      site.querySelectorAll(selector).forEach(card => {
        const show = filter === 'all' || (kind === 'product' ? card.dataset.favorite === 'true' : card.dataset.featured === 'true');
        card.hidden = !show;
        if (show) visible += 1;
      });
      site.querySelectorAll(`[data-action="${kind}-filter"]`).forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
      const empty = site.querySelector('[data-filter-empty]');
      if (empty && kind === 'product') empty.hidden = visible > 0;
    };

    const updateCart = () => {
      const total = cart.reduce((n, item) => n + item.quantity, 0);
      site.querySelectorAll('[data-cart-count]').forEach(node => { node.textContent = String(total); });
      const list = site.querySelector('[data-cart-items]');
      if (list) {
        list.replaceChildren();
        if (!cart.length) {
          const empty = doc.createElement('li');
          empty.textContent = 'Your demo bag is empty. Find something you love in the collection.';
          list.append(empty);
        }
        cart.forEach((item, index) => {
          const row = doc.createElement('li');
          const name = doc.createElement('span');
          name.textContent = `${item.name} × ${item.quantity}`;
          const price = doc.createElement('span');
          price.textContent = item.price;
          const remove = doc.createElement('button');
          remove.type = 'button';
          remove.className = 'cart-remove';
          remove.dataset.action = 'cart-remove';
          remove.dataset.index = String(index);
          remove.textContent = 'Remove';
          remove.setAttribute('aria-label', `Remove ${item.name} from the demo bag`);
          row.append(name, price, remove);
          list.append(row);
        });
      }
      const summary = site.querySelector('[data-cart-total]');
      if (summary) summary.textContent = total ? `${total} ${total === 1 ? 'item' : 'items'} in this demo bag. No payment or order will be processed.` : '';
      return total;
    };

    const closeCart = () => {
      const dialog = site.querySelector('[data-cart-dialog]');
      if (dialog?.open) dialog.close();
      if (returnFocus?.isConnected) returnFocus.focus();
    };

    const click = event => {
      const button = event.target.closest?.('[data-action]');
      if (button && site.contains(button)) {
        const action = button.dataset.action;
        if (action === 'menu-toggle') {
          setMenu(button.getAttribute('aria-expanded') !== 'true');
        } else if (action === 'billing') {
          const yearly = button.dataset.period === 'year';
          site.querySelectorAll('[data-action="billing"]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
          site.querySelectorAll('[data-price]').forEach(item => { item.textContent = '$' + (yearly ? item.dataset.year : item.dataset.month); });
          const note = site.querySelector('[data-billing-note]');
          if (note) note.textContent = yearly ? 'Illustrative monthly equivalents with annual billing. No payment service is connected.' : 'Illustrative monthly pricing. No payment service is connected.';
        } else if (action === 'product-filter' || action === 'property-filter') {
          updateFilters(action === 'product-filter' ? 'product' : 'property', button.dataset.filter || 'all');
        } else if (action === 'product-save') {
          const saved = button.getAttribute('aria-pressed') !== 'true';
          button.setAttribute('aria-pressed', String(saved));
          const card = button.closest('[data-product-card]');
          if (card) card.dataset.favorite = String(saved);
          toast(saved ? 'Added to your favorites for this visit.' : 'Removed from your favorites.');
          const current = site.querySelector('[data-action="product-filter"][aria-pressed="true"]');
          if (current?.dataset.filter === 'favorite') updateFilters('product', 'favorite');
        } else if (action === 'cart-add') {
          const name = button.dataset.product || 'A considered essential';
          const existing = cart.find(item => item.name === name);
          if (existing) existing.quantity += 1;
          else cart.push({ name, price: button.dataset.price || 'Price on enquiry', quantity: 1 });
          const total = updateCart();
          const region = site.querySelector('[data-cart-status]');
          if (region) region.textContent = `${name} added. ${total} ${total === 1 ? 'item' : 'items'} in your demo bag.`;
          toast(`${name} added to your demo bag.`);
        } else if (action === 'cart-open') {
          updateCart();
          const dialog = site.querySelector('[data-cart-dialog]');
          returnFocus = button;
          if (dialog && !dialog.open) dialog.showModal();
        } else if (action === 'cart-close') {
          closeCart();
        } else if (action === 'cart-clear') {
          cart.length = 0;
          updateCart();
        } else if (action === 'cart-remove') {
          const index = Number(button.dataset.index);
          if (Number.isInteger(index) && index >= 0 && index < cart.length) cart.splice(index, 1);
          updateCart();
          const nextRemove = site.querySelector('[data-action="cart-remove"]');
          (nextRemove || site.querySelector('[data-action="cart-close"]'))?.focus();
        }
      }
      const navLink = event.target.closest?.('.mobile-nav a');
      if (navLink) setMenu(false);
      if (!event.target.closest?.('.mobile-nav, [data-action="menu-toggle"]')) setMenu(false);
      const dialog = site.querySelector('[data-cart-dialog]');
      if (event.target === dialog) {
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeCart();
      }
    };

    const submit = event => {
      const form = event.target.closest?.('[data-demo-form]');
      if (!form || !site.contains(form)) return;
      event.preventDefault();
      const status = form.querySelector('[data-form-status]');
      if (!form.reportValidity()) {
        if (status) {
          status.textContent = 'Please complete the required fields so you can preview your request.';
          status.dataset.state = 'error';
        }
        return;
      }
      if (status) {
        const name = new FormData(form).get('name')?.toString().trim().split(/\s+/)[0] || 'there';
        status.textContent = `Thanks, ${name}. Your ${form.dataset.formType || 'request'} preview is ready. This is a local demo; nothing was sent or stored. Connect your own service to accept real requests.`;
        status.dataset.state = 'success';
      }
    };

    const invalid = event => {
      const form = event.target.closest?.('[data-demo-form]');
      const status = form?.querySelector('[data-form-status]');
      if (status) {
        status.textContent = 'Please complete the required fields with a valid name, email, and the requested details.';
        status.dataset.state = 'error';
      }
    };

    const keydown = event => {
      if (event.key === 'Escape') {
        const menu = site.querySelector('[data-action="menu-toggle"]');
        if (menu?.getAttribute('aria-expanded') === 'true') {
          setMenu(false);
          menu.focus();
        }
      }
    };

    site.addEventListener('click', click, options);
    site.addEventListener('submit', submit, options);
    site.addEventListener('invalid', invalid, { ...options, capture: true });
    site.addEventListener('keydown', keydown, options);
    site.querySelector('[data-cart-dialog]')?.addEventListener('close', () => { if (returnFocus?.isConnected) returnFocus.focus(); }, options);
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    site.querySelectorAll('input[type="date"]').forEach(input => { input.min = today; });
    site.querySelectorAll('[data-demo-form] button[type="submit"]').forEach(button => { button.disabled = false; });
    updateCart();

    const dispose = () => {
      controller.abort();
      win.clearTimeout(toastTimer);
      const dialog = site.querySelector('[data-cart-dialog]');
      if (dialog?.open) dialog.close();
      mounted.delete(site);
    };
    mounted.set(site, dispose);
    return dispose;
  });
  return () => disposers.forEach(dispose => dispose());
}
