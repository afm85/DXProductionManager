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

  return {
    fmt, fmtPlant, fmtDetail, escapeHtml, escapeAttr, debounce, toast, toastUndo, setLoading,
    confirmAction, confirmButton, renderSteps, showPanel, estadoLote, emptyState,
    openDrawer, closeDrawer, setDrawerDirty, activateDrawerTab, renderDrawerTabs,
    openDialog, closeDialog, showLoading
  };
})();
