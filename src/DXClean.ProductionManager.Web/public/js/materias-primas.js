document.addEventListener('DOMContentLoaded', () => {
  let catalog;
  let cache = [];
  const catalogRoot = document.getElementById('catalog-materias');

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
        render: m => `<span class="${m.requiereReabastecimiento ? 'text-warning' : ''}" title="Reorden: ${DXCleanUI.fmtDetail(m.puntoReorden)} Kg">${DXCleanUI.fmtPlant(m.stockActualKg)} Kg</span>`,
        sortValue: m => m.stockActualKg
      },
      {
        key: 'agregarStock', label: 'Agregar Stock', align: 'right', width: '9rem', sortable: false,
        render: m => `<input type="number" class="input-touch input-stock-add catalog__inline-input"
          data-id="${m.id}" step="0.0001" placeholder="0" title="Kg a sumar (+) o restar (−). Enter para confirmar." autocomplete="off">`
      },
      {
        key: 'estado', label: 'Estado',
        render: m => m.requiereReabastecimiento ? '<span class="badge badge--warning">Reabastecer</span>' : '<span class="badge badge--success">OK</span>',
        searchValue: m => m.requiereReabastecimiento ? 'reabastecer' : 'ok'
      }
    ],
    rowClass: m => m.requiereReabastecimiento ? 'row-alert' : '',
    actions: [
      { id: 'edit', icon: '✎', title: 'Editar datos', onClick: (m) => openEditDialog(m) },
      { id: 'delete', icon: '🗑', title: 'Eliminar', danger: true, onClick: (m) => eliminar(m) }
    ]
  });

  setupStockAddInputs();
  cargar().then(handleDeepLinks);
  DXCleanApp.renderBreadcrumb();
  DXCleanApp.showPageTip('materias', 'Ingrese Kg en «Agregar Stock» y pulse Enter para confirmar.');

  function setupStockAddInputs() {
    catalogRoot.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const input = e.target.closest('.input-stock-add');
      if (!input) return;
      e.preventDefault();
      e.stopPropagation();
      const qty = parseFloat(input.value);
      if (!Number.isFinite(qty) || qty === 0) {
        DXCleanUI.toast('Indique una cantidad distinta de cero.', 'warning');
        return;
      }
      const m = cache.find(x => x.id === +input.dataset.id);
      if (m) confirmAddStock(m, qty, input);
    });
    catalogRoot.addEventListener('click', (e) => {
      if (e.target.closest('.input-stock-add')) e.stopPropagation();
    }, true);
  }

  function confirmAddStock(m, qty, input) {
    const nuevo = m.stockActualKg + qty;
    const accion = qty > 0 ? 'Agregar' : 'Descontar';
    const cant = Math.abs(qty);
    DXCleanUI.openDialog({
      title: 'Confirmar ajuste de stock',
      bodyHtml: `<p>${accion} <strong>${DXCleanUI.fmtPlant(cant)} Kg</strong> en <strong>${DXCleanUI.escapeHtml(m.nombre)}</strong></p>
        <p class="hint">${DXCleanUI.fmtPlant(m.stockActualKg)} Kg → <strong>${DXCleanUI.fmtPlant(nuevo)} Kg</strong></p>
        ${nuevo < 0 ? '<p class="text-warning">El stock quedaría negativo. Ajuste la cantidad.</p>' : ''}`,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-dialog-close>Cancelar</button>
        <button type="button" class="btn btn--primary btn-touch" id="confirm-stock-add" ${nuevo < 0 ? 'disabled' : ''}>Confirmar</button>`
    });
    document.getElementById('confirm-stock-add')?.addEventListener('click', async () => {
      if (await DXCleanOps.ajustarStock(m.id, qty, cargar, 'Agregar stock (tabla)')) {
        DXCleanUI.closeDialog();
        input.value = '';
      }
    });
  }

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
      if (m) {
        const input = catalogRoot.querySelector(`.input-stock-add[data-id="${m.id}"]`);
        if (input) {
          input.value = p.sugerido || '';
          input.focus();
          input.select();
        }
      }
    }
    if (p.stock === 'bajo') catalog.focusSearch();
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
        <p class="hint">Stock actual: <strong>${DXCleanUI.fmtPlant(m.stockActualKg)} Kg</strong> — use la columna «Agregar Stock» y Enter para ajustes.</p>
      </form>`,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-dialog-close>Cancelar</button>
        <button type="button" class="btn btn--primary" id="mp-save">Actualizar</button>`
    });
    document.getElementById('mp-save').onclick = () => guardar(m.id);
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
