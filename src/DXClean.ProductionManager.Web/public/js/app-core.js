/** Utilidades compartidas: URL, atajos, almacenamiento local, breadcrumbs. */

/** Etiquetas de dominio para operadores (campo BD: punto_reorden). */
const DXCleanLabels = {
  stockMinimo: 'Stock mínimo',
  stockMinimoHint: 'Umbral en Kg; por debajo se marca como stock bajo en alertas.'
};

const DXCleanApp = (() => {
  const PAGE_LABELS = {
    inicio: 'Inicio',
    lotes: 'Lotes',
    elaborar: 'Elaborar',
    materias: 'Inventario',
    formulas: 'Fórmulas'
  };

  function getParams() {
    return Object.fromEntries(new URLSearchParams(window.location.search));
  }

  function buildUrl(path, params = {}) {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v != null && v !== '') q.set(k, String(v));
    });
    const qs = q.toString();
    return qs ? `${path}?${qs}` : path;
  }

  function isTyping() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function storageGet(key, fallback = null) {
    try {
      const v = localStorage.getItem(`dxclean:${key}`);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(`dxclean:${key}`, JSON.stringify(value));
    } catch { /* ignore */ }
  }

  let shortcutHandlers = {};

  function registerShortcuts(handlers) {
    shortcutHandlers = { ...shortcutHandlers, ...handlers };
  }

  function setupGlobalShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (isTyping()) return;
        e.preventDefault();
        const input = document.querySelector('.catalog__search');
        if (input) { input.focus(); input.select(); }
        return;
      }

      if (isTyping()) return;

      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        const saveBtn = document.getElementById('btn-save-formula')
          || document.getElementById('mp-save')
          || document.getElementById('mp-ajuste-btn')
          || document.getElementById('btn-lote-primary');
        saveBtn?.click();
        return;
      }

      const key = e.key.toLowerCase();
      if (shortcutHandlers[key]) {
        e.preventDefault();
        shortcutHandlers[key](e);
      }
    });
  }

  function scrollToEl(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderBreadcrumb(extra = []) {
    const page = document.body.dataset.page || 'inicio';
    const root = document.getElementById('breadcrumb');
    if (!root) return;
    const crumbs = [{ label: PAGE_LABELS.inicio, href: 'index.html' }];
    if (page !== 'inicio') {
      const label = PAGE_LABELS[page] || page;
      const href = { lotes: 'lotes.html', materias: 'materias-primas.html', formulas: 'formulas.html' }[page];
      if (href) crumbs.push({ label, href });
    }
    extra.forEach(c => crumbs.push(c));
    root.innerHTML = crumbs.map((c, i) => {
      const isLast = i === crumbs.length - 1;
      if (isLast || !c.href) return `<span class="breadcrumb__current">${c.label}</span>`;
      return `<a href="${c.href}" class="breadcrumb__link">${c.label}</a><span class="breadcrumb__sep">›</span>`;
    }).join('');
  }

  function toggleCompactMode(catalog) {
    const compact = !document.body.classList.contains('compact-mode');
    document.body.classList.toggle('compact-mode', compact);
    storageSet('compactMode', compact);
    catalog?.classList?.toggle('catalog--compact', compact);
    return compact;
  }

  function initCompactMode(catalogEl) {
    if (storageGet('compactMode', false)) {
      document.body.classList.add('compact-mode');
      catalogEl?.classList?.add('catalog--compact');
    }
  }

  function showPageTip(page, message) {
    if (storageGet(`tip:${page}`, false)) return;
    setTimeout(() => {
      DXCleanUI.toast(message, 'info');
      storageSet(`tip:${page}`, true);
    }, 600);
  }

  return {
    getParams, buildUrl, isTyping, storageGet, storageSet,
    registerShortcuts, setupGlobalShortcuts, scrollToEl,
    renderBreadcrumb, toggleCompactMode, initCompactMode, showPageTip,
    PAGE_LABELS
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  DXCleanApp.setupGlobalShortcuts();
  DXCleanApp.renderBreadcrumb();
  DXCleanApp.registerShortcuts({
    n: () => document.querySelector('.catalog__add:not([hidden])')?.click()
  });
});
