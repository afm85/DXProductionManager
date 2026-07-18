/**
 * Feature flags — habilitar/deshabilitar capacidades PRO en la UI.
 * Ver docs/FEATURES_PRO.md
 */
(function () {
  const FEATURE_DEFAULTS = {
    /** Control por lote: planificar, iniciar, cerrar, trazabilidad, hoja de pesaje */
    loteControl: false,
    /** Carrito multi-fórmula (fase 11.1) */
    pedidoProduccion: false,
    /** Requisición consolidada a proveedor (fase 11.1) */
    requisicionProveedor: false,
    /** Export PDF/CSV requisición y white-label avanzado */
    exportRequisicion: false
  };

  const FEATURE_META = {
    loteControl: {
      label: 'Control por lote',
      tier: 'pro',
      navId: 'lotes',
      pages: ['lotes.html']
    },
    pedidoProduccion: {
      label: 'Pedido de producción',
      tier: 'pro',
      navId: 'pedido'
    },
    requisicionProveedor: {
      label: 'Requisición a proveedor',
      tier: 'pro',
      navId: 'requisiciones'
    },
    exportRequisicion: {
      label: 'Export requisición / marca',
      tier: 'pro'
    }
  };

  function loadFlags() {
    let flags = { ...FEATURE_DEFAULTS, ...(window.DXCLEAN_CONFIG?.features || {}) };

    const qs = new URLSearchParams(window.location.search);
    const enable = qs.get('features');
    if (enable) {
      enable.split(',').map(s => s.trim()).filter(Boolean).forEach(k => {
        if (k in FEATURE_DEFAULTS) flags[k] = true;
      });
    }
    const disable = qs.get('featuresOff');
    if (disable) {
      disable.split(',').map(s => s.trim()).filter(Boolean).forEach(k => {
        if (k in FEATURE_DEFAULTS) flags[k] = false;
      });
    }

    try {
      const raw = localStorage.getItem('dxclean:featuresOverride');
      if (raw) flags = { ...flags, ...JSON.parse(raw) };
    } catch { /* ignore */ }

    return flags;
  }

  const flags = loadFlags();

  window.DXCleanFeatures = {
    isEnabled(key) {
      return !!flags[key];
    },
    all() {
      return { ...flags };
    },
    meta(key) {
      return FEATURE_META[key] || null;
    },
    /** Redirige si la feature está deshabilitada (páginas PRO). */
    guardPage(key, redirect = 'index.html') {
      if (flags[key]) return true;
      window.location.replace(redirect);
      return false;
    },
    /** Oculta elementos con data-feature="clave" o data-feature-required="clave". */
    applyDom(root = document) {
      root.querySelectorAll('[data-feature]').forEach(el => {
        el.hidden = !flags[el.dataset.feature];
      });
      root.querySelectorAll('[data-feature-required]').forEach(el => {
        if (!flags[el.dataset.featureRequired]) el.remove();
      });
    }
  };
})();
