/** Utilidades compartidas: URL, atajos, almacenamiento local. */
const DXCleanApp = (() => {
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

      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && document.body.classList.contains('drawer-open')) {
        e.preventDefault();
        const saveBtn = document.getElementById('btn-save-formula')
          || document.getElementById('mp-save')
          || document.getElementById('mp-ajuste-btn');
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

  return {
    getParams,
    buildUrl,
    isTyping,
    storageGet,
    storageSet,
    registerShortcuts,
    setupGlobalShortcuts,
    scrollToEl
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  DXCleanApp.setupGlobalShortcuts();
  DXCleanApp.registerShortcuts({
    n: () => document.querySelector('.catalog__add:not([hidden])')?.click()
  });
});
