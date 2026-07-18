const DXCleanUI = (() => {
  const fmt = (n, dec = 4) => Number(n).toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const fmtPlant = (n, dec = 2) => fmt(n, dec);
  const fmtDetail = (n) => fmt(n, 4);

  let drawerEl = null;
  let drawerDirty = false;
  let dialogEl = null;

  function escapeHtml(s) {
    if (s == null) return '';
    const d = document.createElement('div');
    d.textContent = String(s);
    return d.innerHTML;
  }

  function escapeAttr(s) {
    return escapeHtml(s).replace(/"/g, '&quot;');
  }

  function debounce(fn, ms = 200) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  function toast(message, type = 'info') {
    const container = document.getElementById('toast-container') || createToastContainer();
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.innerHTML = `<span>${escapeHtml(message)}</span><button type="button" aria-label="Cerrar">&times;</button>`;
    el.querySelector('button').onclick = () => el.remove();
    container.appendChild(el);
    setTimeout(() => el.classList.add('toast--visible'), 10);
    setTimeout(() => { el.classList.remove('toast--visible'); setTimeout(() => el.remove(), 300); }, 5000);
  }

  function createToastContainer() {
    const c = document.createElement('div');
    c.id = 'toast-container';
    c.setAttribute('aria-live', 'polite');
    document.body.appendChild(c);
    return c;
  }

  function setLoading(btn, loading, labelLoading = 'Procesando…') {
    if (!btn) return;
    if (loading) {
      btn.dataset.originalText = btn.textContent;
      btn.textContent = labelLoading;
      btn.disabled = true;
      btn.classList.add('btn--loading');
    } else {
      btn.textContent = btn.dataset.originalText || btn.textContent;
      btn.disabled = false;
      btn.classList.remove('btn--loading');
    }
  }

  function confirmAction(message) {
    return window.confirm(message);
  }

  /** Confirmación en el mismo botón (2 clics → 1 flujo sin modal nativo). */
  function confirmButton(btn, message, onConfirm, resetMs = 4000) {
    if (btn.dataset.confirmPending === '1') {
      clearTimeout(btn._confirmTimer);
      btn.dataset.confirmPending = '0';
      btn.textContent = btn.dataset.confirmOriginal || btn.textContent;
      btn.classList.remove('btn--danger');
      onConfirm();
      return;
    }
    btn.dataset.confirmOriginal = btn.textContent;
    btn.dataset.confirmPending = '1';
    btn.textContent = message;
    btn.classList.add('btn--danger');
    btn._confirmTimer = setTimeout(() => {
      btn.dataset.confirmPending = '0';
      btn.textContent = btn.dataset.confirmOriginal;
      btn.classList.remove('btn--danger');
    }, resetMs);
  }

  function toastUndo(message, onUndo, ms = 6000) {
    const container = document.getElementById('toast-container') || createToastContainer();
    const el = document.createElement('div');
    el.className = 'toast toast--info';
    el.innerHTML = `<span>${escapeHtml(message)}</span>
      <button type="button" class="btn btn--ghost btn--sm toast__undo">Deshacer</button>
      <button type="button" aria-label="Cerrar">&times;</button>`;
    let undone = false;
    el.querySelector('.toast__undo').onclick = () => {
      undone = true;
      onUndo?.();
      el.remove();
    };
    el.querySelector('button:last-child').onclick = () => el.remove();
    container.appendChild(el);
    setTimeout(() => el.classList.add('toast--visible'), 10);
    setTimeout(() => {
      el.classList.remove('toast--visible');
      setTimeout(() => { if (!undone) el.remove(); }, 300);
    }, ms);
  }

  function renderSteps(steps, current) {
    return steps.map((s, i) => {
      const n = i + 1;
      let cls = 'step';
      if (n < current) cls += ' step--done';
      else if (n === current) cls += ' step--active';
      return `<div class="${cls}"><span class="step__num">${n}</span><span class="step__label">${escapeHtml(s)}</span></div>`;
    }).join('');
  }

  function showPanel(id, panels) {
    panels.forEach(p => {
      const el = document.getElementById(p);
      if (el) el.hidden = p !== id;
    });
  }

  function estadoLote(estado) {
    const map = {
      1: { text: 'Planificado', cls: 'badge--neutral' },
      2: { text: 'En proceso', cls: 'badge--warning' },
      3: { text: 'Finalizado', cls: 'badge--success' }
    };
    return map[estado] || { text: 'Desconocido', cls: 'badge--neutral' };
  }

  function emptyState(icon, title, desc, actionHtml = '') {
    return `<div class="empty-state">
      <div class="empty-state__icon">${icon}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(desc)}</p>
      ${actionHtml}
    </div>`;
  }

  function setDrawerDirty(dirty = true) { drawerDirty = dirty; }

  function ensureDrawer() {
    if (drawerEl) return drawerEl;
    drawerEl = document.createElement('div');
    drawerEl.id = 'app-drawer';
    drawerEl.className = 'drawer';
    drawerEl.hidden = true;
    drawerEl.innerHTML = `
      <div class="drawer__backdrop" data-drawer-close tabindex="-1"></div>
      <aside class="drawer__panel" role="dialog" aria-modal="true">
        <header class="drawer__header">
          <h2 class="drawer__title"></h2>
          <button type="button" class="btn btn--ghost btn--sm" data-drawer-close aria-label="Cerrar">✕</button>
        </header>
        <div class="drawer__tabs" hidden></div>
        <div class="drawer__body"></div>
        <footer class="drawer__footer"></footer>
      </aside>`;
    document.body.appendChild(drawerEl);
    drawerEl.querySelectorAll('[data-drawer-close]').forEach(el => {
      el.onclick = closeDrawer;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawerEl && !drawerEl.hidden) closeDrawer();
    });
    return drawerEl;
  }

  function openDrawer({ title, bodyHtml, footerHtml = '', tabs = null, wide = false }) {
    const d = ensureDrawer();
    d.querySelector('.drawer__title').textContent = title;
    d.querySelector('.drawer__body').innerHTML = bodyHtml;
    const footer = d.querySelector('.drawer__footer');
    footer.innerHTML = footerHtml;
    footer.hidden = !footerHtml;

    const panel = d.querySelector('.drawer__panel');
    panel.classList.toggle('drawer__panel--wide', wide);

    const tabsEl = d.querySelector('.drawer__tabs');
    if (tabs?.length) {
      tabsEl.hidden = false;
      tabsEl.innerHTML = tabs.map((t, i) =>
        `<button type="button" class="drawer__tab ${i === 0 ? 'drawer__tab--active' : ''}" data-tab="${t.id}">${escapeHtml(t.label)}</button>`
      ).join('');
      tabs.forEach((t, i) => {
        const section = d.querySelector(`#drawer-tab-${t.id}`);
        if (section) section.hidden = i !== 0;
      });
      tabsEl.querySelectorAll('.drawer__tab').forEach(btn => {
        btn.onclick = () => activateDrawerTab(btn.dataset.tab);
      });
    } else {
      tabsEl.hidden = true;
      tabsEl.innerHTML = '';
    }

    d.hidden = false;
    document.body.classList.add('drawer-open');
    drawerDirty = false;
    d.querySelectorAll('[data-drawer-close]').forEach(el => { el.onclick = closeDrawer; });
    d.querySelector('.drawer__panel').focus();
  }

  function activateDrawerTab(tabId) {
    if (!drawerEl) return;
    drawerEl.querySelectorAll('.drawer__tab').forEach(t => {
      t.classList.toggle('drawer__tab--active', t.dataset.tab === tabId);
    });
    drawerEl.querySelectorAll('[data-drawer-panel]').forEach(p => {
      p.hidden = p.dataset.drawerPanel !== tabId;
    });
  }

  function closeDrawer(force = false) {
    if (!drawerEl) return;
    if (drawerDirty && !force) {
      openDialog({
        title: 'Cambios sin guardar',
        bodyHtml: '<p>¿Descartar los cambios realizados?</p>',
        footerHtml: `
          <button type="button" class="btn btn--secondary" data-dialog-close>Seguir editando</button>
          <button type="button" class="btn btn--danger" id="dialog-discard">Descartar</button>`
      });
      document.getElementById('dialog-discard').onclick = () => {
        drawerDirty = false;
        closeDialog();
        closeDrawer(true);
      };
      return;
    }
    drawerEl.hidden = true;
    document.body.classList.remove('drawer-open');
    drawerDirty = false;
  }

  function ensureDialog() {
    if (dialogEl) return dialogEl;
    dialogEl = document.createElement('div');
    dialogEl.id = 'app-dialog';
    dialogEl.className = 'dialog';
    dialogEl.hidden = true;
    dialogEl.innerHTML = `
      <div class="dialog__backdrop" data-dialog-close tabindex="-1"></div>
      <div class="dialog__panel" role="dialog" aria-modal="true">
        <header class="dialog__header">
          <h2 class="dialog__title"></h2>
          <button type="button" class="btn btn--ghost btn--sm" data-dialog-close aria-label="Cerrar">✕</button>
        </header>
        <div class="dialog__body"></div>
        <footer class="dialog__footer"></footer>
      </div>`;
    document.body.appendChild(dialogEl);
    dialogEl.querySelectorAll('[data-dialog-close]').forEach(el => {
      el.onclick = closeDialog;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dialogEl && !dialogEl.hidden) closeDialog();
    });
    return dialogEl;
  }

  function openDialog({ title, bodyHtml, footerHtml = '', size = 'md', wide = false }) {
    const d = ensureDialog();
    d.querySelector('.dialog__title').textContent = title;
    d.querySelector('.dialog__body').innerHTML = bodyHtml;
    const footer = d.querySelector('.dialog__footer');
    footer.innerHTML = footerHtml;
    footer.hidden = !footerHtml;
    const panel = d.querySelector('.dialog__panel');
    panel.classList.toggle('dialog__panel--wide', wide);
    panel.classList.toggle('dialog__panel--lg', size === 'lg');
    d.hidden = false;
    document.body.classList.add('dialog-open');
    d.querySelectorAll('[data-dialog-close]').forEach(el => { el.onclick = closeDialog; });
    panel.focus();
  }

  function closeDialog() {
    if (!dialogEl) return;
    dialogEl.hidden = true;
    document.body.classList.remove('dialog-open');
  }

  function showLoading(el, msg = 'Calculando…') {
    if (!el) return;
    el.innerHTML = `<p class="hint hint--loading"><span class="spinner"></span> ${DXCleanUI.escapeHtml(msg)}</p>`;
  }

  function renderDrawerTabs(panels) {
    return panels.map((p, i) =>
      `<div id="drawer-tab-${p.id}" data-drawer-panel="${p.id}" class="drawer__panel-section" ${i ? 'hidden' : ''}>${p.html}</div>`
    ).join('');
  }

  function attachAutocomplete({
    root,
    input,
    menu,
    getItems,
    getCreateSuggestion,
    getDisplayValue,
    onSelect,
    onCreateRequest,
    onDraft,
    maxVisible = 8
  }) {
    let highlight = -1;
    let open = false;

    function positionMenu() {
      const rect = input.getBoundingClientRect();
      menu.style.position = 'fixed';
      menu.style.left = `${rect.left}px`;
      menu.style.width = `${Math.max(rect.width, 240)}px`;
      menu.style.zIndex = '3500';
      menu.hidden = false;
      const menuH = menu.offsetHeight || 160;
      const spaceBelow = window.innerHeight - rect.bottom;
      if (spaceBelow >= menuH + 8 || spaceBelow >= rect.top) {
        menu.style.top = `${rect.bottom + 4}px`;
        menu.style.bottom = 'auto';
      } else {
        menu.style.top = 'auto';
        menu.style.bottom = `${window.innerHeight - rect.top + 4}px`;
      }
    }

    function highlightMatch(text, query) {
      const q = query.trim();
      if (!q) return escapeHtml(text);
      const i = text.toLowerCase().indexOf(q.toLowerCase());
      if (i < 0) return escapeHtml(text);
      return `${escapeHtml(text.slice(0, i))}<mark class="mp-ac__mark">${escapeHtml(text.slice(i, i + q.length))}</mark>${escapeHtml(text.slice(i + q.length))}`;
    }

    function optionCount() {
      return menu.querySelectorAll('.mp-ac__option').length;
    }

    function setHighlight(n) {
      highlight = n;
      menu.querySelectorAll('.mp-ac__option').forEach((el, i) => {
        el.classList.toggle('is-highlight', i === highlight);
        if (i === highlight) el.scrollIntoView({ block: 'nearest' });
      });
    }

    function renderMenu() {
      const query = input.value.trim();
      const items = getItems(query).slice(0, maxVisible);
      const create = getCreateSuggestion?.(query) ?? null;
      const parts = items.map((item, i) => `
        <button type="button" class="mp-ac__option" data-id="${item.id}" data-opt="${i}" role="option">
          <span class="mp-ac__option-name">${highlightMatch(item.label, query)}</span>
          ${item.meta ? `<span class="mp-ac__option-meta">${escapeHtml(item.meta)}</span>` : ''}
        </button>`);

      if (create) {
        parts.push(`
          <button type="button" class="mp-ac__option mp-ac__option--create" data-action="create" data-opt="${items.length}" role="option">
            <span class="mp-ac__option-name">${escapeHtml(create.label)}</span>
            ${create.hint ? `<span class="mp-ac__option-meta">${escapeHtml(create.hint)}</span>` : ''}
          </button>`);
      }

      if (!parts.length) {
        menu.innerHTML = '<div class="mp-ac__empty">Sin coincidencias — escriba para buscar o crear</div>';
      } else {
        menu.innerHTML = parts.join('');
      }

      open = true;
      root.classList.add('is-open');
      input.setAttribute('aria-expanded', 'true');
      highlight = -1;
      positionMenu();
    }

    function closeMenu(revert = false) {
      menu.hidden = true;
      root.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
      highlight = -1;
      open = false;
      if (revert) input.value = getDisplayValue() || '';
    }

    function pickOption(el) {
      if (!el) return;
      if (el.dataset.action === 'create') {
        closeMenu(false);
        onCreateRequest?.(input.value.trim());
        return;
      }
      const id = +el.dataset.id;
      let item = getItems(input.value.trim()).find(x => x.id === id);
      if (!item) item = getItems('').find(x => x.id === id);
      if (item) {
        input.value = item.label;
        onSelect(item);
      }
      closeMenu(false);
    }

    function pickHighlighted() {
      const el = menu.querySelector(`[data-opt="${highlight}"]`);
      if (el) pickOption(el);
      else {
        const first = menu.querySelector('.mp-ac__option');
        if (first) pickOption(first);
      }
    }

    menu.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const opt = e.target.closest('.mp-ac__option');
      if (opt) pickOption(opt);
    });

    input.addEventListener('focus', () => {
      renderMenu();
    });

    input.addEventListener('input', () => {
      renderMenu();
      root.classList.add('mp-ac--draft');
      onDraft?.();
    });

    input.addEventListener('keydown', (e) => {
      if (!open) {
        if (e.key === 'ArrowDown' || e.key === 'Enter') {
          renderMenu();
          e.preventDefault();
        }
        return;
      }
      const count = optionCount();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlight(highlight < count - 1 ? highlight + 1 : 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlight(highlight > 0 ? highlight - 1 : count - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (highlight >= 0) pickHighlighted();
        else pickHighlighted();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
      }
    });

    input.addEventListener('blur', () => {
      setTimeout(() => {
        if (!root.classList.contains('is-open')) return;
        closeMenu(true);
      }, 120);
    });

    const scrollParent = root.closest('.drawer__body') || root.closest('#ingredientes-list');
    scrollParent?.addEventListener('scroll', () => { if (open) closeMenu(true); }, { passive: true });
    window.addEventListener('resize', () => { if (open) positionMenu(); });

    return { close: () => closeMenu(true), refresh: renderMenu };
  }

  return {
    fmt, fmtPlant, fmtDetail, escapeHtml, escapeAttr, debounce, toast, toastUndo, setLoading,
    confirmAction, confirmButton, renderSteps, showPanel, estadoLote, emptyState,
    openDrawer, closeDrawer, setDrawerDirty, activateDrawerTab, renderDrawerTabs,
    openDialog, closeDialog, showLoading, attachAutocomplete
  };
})();
