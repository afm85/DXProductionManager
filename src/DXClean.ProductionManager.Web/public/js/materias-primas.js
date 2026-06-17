document.addEventListener('DOMContentLoaded', () => {
  let catalog;
  let cache = [];

  catalog = DXCleanCatalog.create('catalog-materias', {
    searchPlaceholder: 'Buscar materia, stock, costo… (/)',
    addLabel: '+ Nueva materia',
    emptyIcon: '📦',
    emptyTitle: 'Sin materias primas',
    emptyDesc: 'Registre las materias primas que usa su planta.',
    defaultSort: { key: 'nombre', dir: 'asc' },
    defaultChip: DXCleanApp.getParams().stock === 'bajo' ? 'bajo' : 'all',
    filters: [
      { id: 'all', label: 'Todas' },
      { id: 'bajo', label: 'Stock bajo', match: m => m.requiereReabastecimiento },
      { id: 'ok', label: 'OK', match: m => !m.requiereReabastecimiento }
    ],
    onAdd: () => openForm(null),
    onRowClick: (item) => openForm(item),
    columns: [
      { key: 'nombre', label: 'Materia prima', render: m => `<strong>${DXCleanUI.escapeHtml(m.nombre)}</strong>`, searchValue: m => m.nombre },
      { key: 'costoPorKg', label: 'Costo/Kg', align: 'right', nowrap: true, render: m => `$${DXCleanUI.fmt(m.costoPorKg)}`, sortValue: m => m.costoPorKg },
      {
        key: 'stockActualKg', label: 'Stock (Kg)', align: 'right',
        render: m => `<span class="${m.requiereReabastecimiento ? 'text-warning' : ''}">${DXCleanUI.fmt(m.stockActualKg)}</span>`,
        sortValue: m => m.stockActualKg
      },
      { key: 'puntoReorden', label: 'Reorden', align: 'right', render: m => DXCleanUI.fmt(m.puntoReorden), sortValue: m => m.puntoReorden },
      {
        key: 'estado', label: 'Estado',
        render: m => m.requiereReabastecimiento ? '<span class="badge badge--warning">Reabastecer</span>' : '<span class="badge badge--success">OK</span>',
        searchValue: m => m.requiereReabastecimiento ? 'reabastecer' : 'ok'
      }
    ],
    rowClass: m => m.requiereReabastecimiento ? 'row-alert' : '',
    actions: [
      { id: 'stock', label: '±', title: 'Ajuste rápido de stock', onClick: (m) => openStockAdjust(m) },
      { id: 'delete', icon: '🗑', title: 'Eliminar', danger: true, onClick: (m) => eliminar(m) }
    ]
  });

  cargar().then(handleDeepLinks);

  async function cargar() {
    try {
      cache = await DXCleanApi.getMateriasPrimas();
      catalog.setData(cache);
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    }
  }

  function handleDeepLinks() {
    const p = DXCleanApp.getParams();
    if (p.nuevo === '1') openForm(null);
    if (p.ajustar) {
      const m = cache.find(x => x.id === +p.ajustar);
      if (m) openStockAdjust(m, p.sugerido ? +p.sugerido : null);
    }
    if (p.edit) {
      const m = cache.find(x => x.id === +p.edit);
      if (m) openForm(m);
    }
  }

  function formHtml(m, isNew) {
    return `<form id="mp-form" class="form-compact">
      <div class="form-group">
        <label for="mp-nombre">Nombre *</label>
        <input type="text" id="mp-nombre" required value="${DXCleanUI.escapeAttr(m?.nombre || '')}" autocomplete="off">
      </div>
      <div class="inline-fields">
        <div class="form-group">
          <label for="mp-costo">Costo/Kg ($)</label>
          <input type="number" id="mp-costo" step="0.0001" min="0" value="${m?.costoPorKg ?? 0}">
        </div>
        <div class="form-group">
          <label for="mp-reorden">Punto reorden (Kg) *</label>
          <input type="number" id="mp-reorden" step="0.0001" min="0" required value="${m?.puntoReorden ?? 0}">
        </div>
      </div>
      ${isNew ? `<div class="form-group">
        <label for="mp-stock">Stock inicial (Kg) *</label>
        <input type="number" id="mp-stock" step="0.0001" min="0" required value="0">
      </div>` : `<div class="form-group stock-inline">
        <label>Stock actual</label>
        <p class="hint" style="margin:0 0 0.5rem">Actual: <strong id="mp-stock-display">${DXCleanUI.fmt(m.stockActualKg)} Kg</strong></p>
        <div class="inline-fields">
          <div class="form-group" style="margin:0">
            <label for="mp-ajuste-inline">Ajuste (+/− Kg)</label>
            <input type="number" id="mp-ajuste-inline" step="0.0001" value="0" placeholder="Ej. +50">
          </div>
          <div class="form-group" style="margin:0;align-self:end">
            <button type="button" class="btn btn--secondary btn--sm" id="mp-ajuste-inline-btn">Aplicar ajuste</button>
          </div>
        </div>
      </div>`}
    </form>`;
  }

  function openForm(item) {
    const isNew = !item;
    DXCleanUI.openDrawer({
      title: isNew ? 'Nueva materia prima' : `Editar: ${item.nombre}`,
      bodyHtml: formHtml(item, isNew),
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-drawer-close>Cancelar</button>
        <button type="button" class="btn btn--primary" id="mp-save">${isNew ? 'Guardar' : 'Actualizar'}</button>`
    });
    document.querySelector('#app-drawer [data-drawer-close]').onclick = DXCleanUI.closeDrawer;
    document.getElementById('mp-save').onclick = () => guardar(item?.id);

    if (!isNew) {
      document.getElementById('mp-ajuste-inline-btn').onclick = async () => {
        const qty = parseFloat(document.getElementById('mp-ajuste-inline').value);
        if (!qty) { DXCleanUI.toast('Indique cantidad de ajuste.', 'warning'); return; }
        try {
          await DXCleanApi.ajustarStock(item.id, { cantidadKg: qty });
          DXCleanUI.toast('Stock actualizado.', 'success');
          await cargar();
          const updated = cache.find(x => x.id === item.id);
          if (updated) document.getElementById('mp-stock-display').textContent = `${DXCleanUI.fmt(updated.stockActualKg)} Kg`;
          document.getElementById('mp-ajuste-inline').value = '0';
        } catch (e) { DXCleanUI.toast(e.message, 'error'); }
      };
    }
  }

  function openStockAdjust(m, sugerido = null) {
    DXCleanUI.openDrawer({
      title: `Ajustar stock: ${m.nombre}`,
      bodyHtml: `<form id="mp-stock-form" class="form-compact">
        <p class="hint">Stock actual: <strong>${DXCleanUI.fmt(m.stockActualKg)} Kg</strong></p>
        <div class="form-group">
          <label for="mp-ajuste">Cantidad (+ ingreso / − salida) en Kg</label>
          <input type="number" id="mp-ajuste" step="0.0001" value="${sugerido ?? 0}" autofocus>
        </div>
      </form>`,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-drawer-close>Cancelar</button>
        <button type="button" class="btn btn--primary" id="mp-ajuste-btn">Aplicar ajuste</button>`
    });
    document.querySelector('#app-drawer [data-drawer-close]').onclick = DXCleanUI.closeDrawer;
    document.getElementById('mp-ajuste-btn').onclick = async () => {
      const qty = parseFloat(document.getElementById('mp-ajuste').value);
      if (!qty) { DXCleanUI.toast('Indique cantidad.', 'warning'); return; }
      const btn = document.getElementById('mp-ajuste-btn');
      DXCleanUI.setLoading(btn, true);
      try {
        await DXCleanApi.ajustarStock(m.id, { cantidadKg: qty });
        DXCleanUI.toast('Stock actualizado.', 'success');
        DXCleanUI.closeDrawer();
        await cargar();
      } catch (e) {
        DXCleanUI.toast(e.message, 'error');
      } finally {
        DXCleanUI.setLoading(btn, false);
      }
    };
  }

  async function guardar(id) {
    const nombre = document.getElementById('mp-nombre').value.trim();
    if (!nombre) { DXCleanUI.toast('Escriba el nombre.', 'warning'); return; }

    const payload = {
      nombre,
      costoPorKg: parseFloat(document.getElementById('mp-costo').value) || 0,
      puntoReorden: parseFloat(document.getElementById('mp-reorden').value) || 0
    };

    const btn = document.getElementById('mp-save');
    DXCleanUI.setLoading(btn, true);
    try {
      if (id) {
        await DXCleanApi.updateMateriaPrima(id, payload);
        DXCleanUI.toast('Materia prima actualizada.', 'success');
      } else {
        await DXCleanApi.createMateriaPrima({
          ...payload,
          stockInicialKg: parseFloat(document.getElementById('mp-stock').value) || 0
        });
        DXCleanUI.toast('Materia prima registrada.', 'success');
      }
      DXCleanUI.closeDrawer();
      await cargar();
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    } finally {
      DXCleanUI.setLoading(btn, false);
    }
  }

  async function eliminar(m) {
    const snapshot = { ...m };
    try {
      await DXCleanApi.deleteMateriaPrima(m.id);
      DXCleanUI.toastUndo(`«${m.nombre}» eliminada.`, async () => {
        try {
          await DXCleanApi.createMateriaPrima({
            nombre: snapshot.nombre,
            costoPorKg: snapshot.costoPorKg,
            puntoReorden: snapshot.puntoReorden,
            stockInicialKg: snapshot.stockActualKg
          });
          await cargar();
        } catch (e) { DXCleanUI.toast(e.message, 'error'); }
      });
      await cargar();
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    }
  }
});
