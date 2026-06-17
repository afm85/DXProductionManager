document.addEventListener('DOMContentLoaded', () => {
  let catalog;
  let cache = [];

  const params = DXCleanApp.getParams();
  const productoFilter = params.producto ? +params.producto : null;

  catalog = DXCleanCatalog.create('catalog-materias', {
    searchPlaceholder: 'Buscar materia, stock… (/)',
    addLabel: '+ Nueva materia',
    compactToggle: true,
    emptyIcon: '📦',
    emptyTitle: 'Sin materias primas',
    emptyDesc: 'Registre las materias primas que usa su planta.',
    defaultSort: { key: 'nombre', dir: 'asc' },
    defaultChip: params.stock === 'bajo' ? 'bajo' : 'all',
    filters: [
      { id: 'all', label: 'Todas' },
      { id: 'bajo', label: 'Stock bajo', match: m => m.requiereReabastecimiento },
      { id: 'ok', label: 'OK', match: m => !m.requiereReabastecimiento }
    ],
    onAdd: () => openQuickForm(null),
    onRowClick: (item) => openStockPanel(item),
    onRowDblClick: (item) => openEditDialog(item),
    filterFn: (m, q) => {
      if (productoFilter && m.productoIds && !m.productoIds.includes(productoFilter)) return false;
      const blob = [m.nombre, m.stockActualKg, m.costoPorKg, m.puntoReorden].join(' ').toLowerCase();
      return blob.includes(q);
    },
    columns: [
      { key: 'nombre', label: 'Materia prima', render: m => `<strong>${DXCleanUI.escapeHtml(m.nombre)}</strong>`, searchValue: m => m.nombre },
      {
        key: 'stockActualKg', label: 'Stock', align: 'right',
        render: m => `<span class="${m.requiereReabastecimiento ? 'text-warning' : ''}" title="${DXCleanUI.fmtDetail(m.stockActualKg)} Kg">${DXCleanUI.fmtPlant(m.stockActualKg)} Kg</span>`,
        sortValue: m => m.stockActualKg
      },
      { key: 'puntoReorden', label: 'Reorden', align: 'right', render: m => DXCleanUI.fmtPlant(m.puntoReorden), sortValue: m => m.puntoReorden },
      {
        key: 'estado', label: 'Estado',
        render: m => m.requiereReabastecimiento ? '<span class="badge badge--warning">Reabastecer</span>' : '<span class="badge badge--success">OK</span>',
        searchValue: m => m.requiereReabastecimiento ? 'reabastecer' : 'ok'
      }
    ],
    rowClass: m => m.requiereReabastecimiento ? 'row-alert' : '',
    actions: [
      { id: 'plus', label: '+', title: 'Ingreso rápido', onClick: (m) => quickAdjust(m, DXCleanOps.sugeridoAjuste(m) || 50) },
      { id: 'minus', label: '−', title: 'Salida rápida', onClick: (m) => quickAdjust(m, -10) },
      { id: 'edit', icon: '✎', title: 'Editar datos', onClick: (m) => openEditDialog(m) },
      { id: 'delete', icon: '🗑', title: 'Eliminar', danger: true, onClick: (m) => eliminar(m) }
    ]
  });

  cargar().then(handleDeepLinks);
  DXCleanApp.renderBreadcrumb();
  DXCleanApp.showPageTip('materias', 'Clic: ajuste rápido · Doble clic: editar datos completos.');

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
    if (p.nuevo === '1') openQuickForm(null);
    if (p.ajustar) {
      const m = cache.find(x => x.id === +p.ajustar);
      if (m) openStockPanel(m, p.sugerido ? +p.sugerido : null);
    }
    if (p.stock === 'bajo') catalog.focusSearch();
  }

  function openStockPanel(m, sugerido = null) {
    const sug = sugerido ?? DXCleanOps.sugeridoAjuste(m);
    DXCleanUI.openDrawer({
      title: m.nombre,
      bodyHtml: `<div class="stock-panel">
        <p class="hint">Stock: <strong>${DXCleanUI.fmtPlant(m.stockActualKg)} Kg</strong> · Reorden: ${DXCleanUI.fmtPlant(m.puntoReorden)} Kg</p>
        <div class="inline-fields inline-fields--compact">
          <div class="form-group">
            <label>Ajuste (+/− Kg)</label>
            <input type="number" id="panel-ajuste" step="0.0001" value="${sug}" class="input-touch" autofocus>
          </div>
          <div class="form-group" style="align-self:end">
            <button type="button" class="btn btn--primary btn-touch" id="panel-aplicar">Aplicar</button>
          </div>
        </div>
        <p class="hint"><button type="button" class="btn btn--ghost btn--sm" id="panel-edit-full">Editar datos completos…</button></p>
      </div>`,
      footerHtml: `<button type="button" class="btn btn--secondary" data-drawer-close>Cerrar</button>`
    });
    document.querySelector('#app-drawer [data-drawer-close]').onclick = DXCleanUI.closeDrawer;
    document.getElementById('panel-aplicar').onclick = async () => {
      const qty = parseFloat(document.getElementById('panel-ajuste').value);
      if (await DXCleanOps.ajustarStock(m.id, qty, cargar)) DXCleanUI.closeDrawer();
    };
    document.getElementById('panel-edit-full').onclick = () => {
      DXCleanUI.closeDrawer();
      openEditDialog(m);
    };
  }

  function openQuickForm(item) {
    DXCleanUI.openDrawer({
      title: 'Nueva materia prima',
      bodyHtml: `<form id="mp-quick" class="form-compact">
        <div class="form-group">
          <label>Nombre *</label>
          <input type="text" id="mp-nombre" required autocomplete="off">
        </div>
        <div class="inline-fields">
          <div class="form-group">
            <label>Stock inicial (Kg) *</label>
            <input type="number" id="mp-stock" step="0.0001" min="0" value="0" class="input-touch">
          </div>
          <div class="form-group">
            <label>Punto reorden (Kg) *</label>
            <input type="number" id="mp-reorden" step="0.0001" min="0" value="0" class="input-touch">
          </div>
        </div>
        <details class="form-compact__secondary">
          <summary>Costo y opciones</summary>
          <div class="form-group" style="margin-top:0.75rem">
            <label>Costo/Kg ($)</label>
            <input type="number" id="mp-costo" step="0.0001" min="0" value="0">
          </div>
        </details>
      </form>`,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-drawer-close>Cancelar</button>
        <button type="button" class="btn btn--primary btn-touch" id="mp-save">Guardar</button>`
    });
    document.querySelector('#app-drawer [data-drawer-close]').onclick = DXCleanUI.closeDrawer;
    DXCleanUI.setDrawerDirty(false);
    document.getElementById('mp-quick').addEventListener('input', () => DXCleanUI.setDrawerDirty(true));
    document.getElementById('mp-save').onclick = () => guardar(null);
  }

  function openEditDialog(m) {
    DXCleanUI.openDialog({
      title: `Editar: ${m.nombre}`,
      bodyHtml: `<form id="mp-form" class="form-compact">
        <div class="form-group">
          <label>Nombre *</label>
          <input type="text" id="mp-nombre" value="${DXCleanUI.escapeAttr(m.nombre)}">
        </div>
        <div class="inline-fields">
          <div class="form-group">
            <label>Costo/Kg ($)</label>
            <input type="number" id="mp-costo" step="0.0001" min="0" value="${m.costoPorKg}">
          </div>
          <div class="form-group">
            <label>Punto reorden (Kg)</label>
            <input type="number" id="mp-reorden" step="0.0001" min="0" value="${m.puntoReorden}">
          </div>
        </div>
        <p class="hint">Stock actual: <strong>${DXCleanUI.fmtPlant(m.stockActualKg)} Kg</strong> — use el panel rápido (clic en fila) para ajustes.</p>
      </form>`,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-dialog-close>Cancelar</button>
        <button type="button" class="btn btn--primary" id="mp-save">Actualizar</button>`
    });
    document.getElementById('mp-save').onclick = () => guardar(m.id);
  }

  async function quickAdjust(m, qty) {
    const label = qty > 0 ? 'Ingreso rápido (+)' : 'Salida rápida (−)';
    await DXCleanOps.ajustarStock(m.id, qty, cargar, label);
  }

  async function guardar(id) {
    const root = id ? document.getElementById('mp-form') : document.getElementById('mp-quick');
    const nombre = root.querySelector('#mp-nombre').value.trim();
    if (!nombre) { DXCleanUI.toast('Escriba el nombre.', 'warning'); return; }

    const payload = {
      nombre,
      costoPorKg: parseFloat(root.querySelector('#mp-costo')?.value) || 0,
      puntoReorden: parseFloat(root.querySelector('#mp-reorden').value) || 0
    };

    try {
      if (id) {
        await DXCleanApi.updateMateriaPrima(id, payload);
        DXCleanUI.toast('Materia prima actualizada.', 'success');
        DXCleanUI.closeDialog();
      } else {
        await DXCleanApi.createMateriaPrima({
          ...payload,
          stockInicialKg: parseFloat(document.getElementById('mp-stock').value) || 0
        });
        DXCleanUI.toast('Materia prima registrada.', 'success');
        DXCleanUI.closeDrawer();
      }
      await cargar();
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    }
  }

  async function eliminar(m) {
    try {
      await DXCleanApi.deleteMateriaPrima(m.id);
      DXCleanUI.toastUndo(`«${m.nombre}» eliminada.`, async () => {
        await DXCleanApi.createMateriaPrima({
          nombre: m.nombre,
          costoPorKg: m.costoPorKg,
          puntoReorden: m.puntoReorden,
          stockInicialKg: m.stockActualKg
        });
        await cargar();
      });
      await cargar();
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    }
  }
});
