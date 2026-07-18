document.addEventListener('DOMContentLoaded', () => {
  if (!DXCleanFeatures.guardPage('loteControl', 'elaborar.html')) return;

  let productos = [];
  let lotesCache = [];
  let previewData = null;
  let catalog;
  let previewTimer = null;

  document.getElementById('btn-lote-primary').onclick = () => crearLote(true);
  document.getElementById('btn-lote-secondary').onclick = () => crearLote(false);
  document.getElementById('lote-producto').addEventListener('change', onProductoChange);
  document.getElementById('lote-litros').addEventListener('input', schedulePreview);
  document.querySelectorAll('.preset-litros').forEach(btn => {
    btn.onclick = () => {
      document.getElementById('lote-litros').value = btn.dataset.litros;
      schedulePreview();
    };
  });

  init();

  function onProductoChange() {
    const pid = +document.getElementById('lote-producto').value;
    if (pid) {
      const p = productos.find(x => x.id === pid);
      if (p?.volumenReferenciaLitros) {
        document.getElementById('lote-litros').value = p.volumenReferenciaLitros;
      }
    }
    schedulePreview();
  }

  function schedulePreview() {
    clearTimeout(previewTimer);
    const previewEl = document.getElementById('pesaje-preview');
    DXCleanUI.showLoading(previewEl);
    previewTimer = setTimeout(calcularPreview, 280);
  }

  async function init() {
    try {
      productos = await DXCleanApi.getProductos();
      const sel = document.getElementById('lote-producto');
      sel.innerHTML = '<option value="">— Seleccione —</option>' +
        productos.map(p => `<option value="${p.id}">${DXCleanUI.escapeHtml(p.nombre)}</option>`).join('');

      const params = DXCleanApp.getParams();
      const lastLitros = DXCleanApp.storageGet('lastLitros', 100);
      document.getElementById('lote-litros').value = params.litros || lastLitros;
      if (params.crear) sel.value = params.crear;
      if (params.producto) {
        const prodFilter = +params.producto;
        DXCleanApp.renderBreadcrumb([{ label: 'Filtro producto' }]);
      }

      catalog = DXCleanCatalog.create('catalog-lotes', {
        searchPlaceholder: 'Buscar lote, producto… (/)',
        compactToggle: true,
        emptyIcon: '⚖️',
        emptyTitle: 'Sin lotes',
        emptyDesc: 'Use el formulario superior para crear la primera orden.',
        defaultSort: { key: 'fechaCreacion', dir: 'desc' },
        defaultChip: params.estado || 'all',
        filters: [
          { id: 'all', label: 'Todos' },
          { id: '1', label: 'Planificado', match: l => l.estado === 1 },
          { id: '2', label: 'En proceso', match: l => l.estado === 2 },
          { id: '3', label: 'Finalizado', match: l => l.estado === 3 }
        ],
        shouldExpand: l => l.estado === 1 || l.estado === 2,
        renderExpand: renderLoteExpand,
        bindExpand: bindLoteExpand,
        onRowClick: (l) => {
          if (l.estado === 3) openLoteDialog(l);
        },
        onRowDblClick: (l) => {
          if (l.estado === 1) imprimirHoja(l.id, true);
        },
        onDblClickPrint: (l) => imprimirHoja(l.id, true),
        filterFn: (l, q) => {
          const est = DXCleanUI.estadoLote(l.estado).text;
          const blob = [l.codigoLote, l.productoNombre, est, l.litrosDeseados, l.masaTotalKg,
            ...l.ingredientes.map(i => i.materiaPrimaNombre)].join(' ').toLowerCase();
          return blob.includes(q);
        },
        columns: [
          { key: 'codigoLote', label: 'Lote', render: l => `<strong>${DXCleanUI.escapeHtml(l.codigoLote)}</strong>${l.estado === 1 ? ' <span class="cell-sub" title="Doble clic imprime">🖨</span>' : ''}` },
          { key: 'productoNombre', label: 'Producto' },
          { key: 'litrosDeseados', label: 'Litros', align: 'right', nowrap: true, render: l => DXCleanUI.fmtPlant(l.litrosDeseados) },
          { key: 'masaTotalKg', label: 'Masa', align: 'right', render: l => `${DXCleanUI.fmtPlant(l.masaTotalKg)} Kg` },
          {
            key: 'estado', label: 'Estado',
            render: l => { const e = DXCleanUI.estadoLote(l.estado); return `<span class="badge ${e.cls}">${e.text}</span>`; },
            searchValue: l => DXCleanUI.estadoLote(l.estado).text
          }
        ],
        actions: [
          { id: 'iniciar', label: '▶', title: 'Iniciar', primary: true, visible: l => l.estado === 1,
            onClick: (l) => DXCleanOps.iniciarLote(l, cargarLotes) },
          { id: 'hoja', icon: '🖨', title: 'Hoja de ruta', visible: l => l.estado !== 3, onClick: l => imprimirHoja(l.id, true) },
          { id: 'delete', icon: '🗑', title: 'Eliminar', danger: true, visible: l => l.estado === 1, onClick: l => eliminarLote(l) }
        ]
      });

      await cargarLotes();

      if (params.crear) {
        schedulePreview();
        document.querySelector('.quick-create')?.scrollIntoView({ behavior: 'smooth' });
      }
      if (params.lote) {
        const l = lotesCache.find(x => x.id === +params.lote);
        if (l) {
          DXCleanApp.storageSet('lastLoteId', l.id);
          if (params.print === '1') setTimeout(() => imprimirHoja(l.id, true), 400);
          else if (l.estado === 2 || l.estado === 1) {
            catalog.focusSearch();
          }
        }
      }

      DXCleanApp.registerShortcuts({
        p: () => {
          const first = catalog.getData().find(l => l.estado === 1);
          if (first) imprimirHoja(first.id, true);
        }
      });
      DXCleanApp.showPageTip('lotes', 'Clic en fila expande acciones · doble clic en planificado imprime.');
      DXCleanApp.renderBreadcrumb();
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    }
  }

  function renderLoteExpand(l) {
    const dens = productos.find(p => p.id === l.productoId)?.densidadTeorica ?? 1.02;
    if (l.estado === 2) {
      return `<div class="catalog__expand-panel">
        <div class="inline-fields inline-fields--compact">
          <div class="form-group"><label>pH</label><input type="number" data-ph step="0.01" value="7" class="input-touch"></div>
          <div class="form-group"><label>Densidad</label><input type="number" data-dens step="0.0001" value="${dens}" class="input-touch"></div>
        </div>
        <div class="btn-group">
          <button type="button" class="btn btn--success btn--sm btn-touch" data-expand-cerrar data-id="${l.id}" data-codigo="${DXCleanUI.escapeAttr(l.codigoLote)}">✓ Cerrar lote</button>
          <button type="button" class="btn btn--ghost btn--sm" data-expand-detalle data-id="${l.id}">Ver detalle</button>
        </div>
      </div>`;
    }
    if (l.estado === 1) {
      return `<div class="catalog__expand-panel">
        <div class="btn-group">
          <button type="button" class="btn btn--warning btn--sm btn-touch" data-expand-iniciar data-id="${l.id}" data-codigo="${DXCleanUI.escapeAttr(l.codigoLote)}">▶ Iniciar</button>
          <button type="button" class="btn btn--ghost btn--sm btn-touch" data-expand-print data-id="${l.id}">🖨 Imprimir hoja</button>
          <button type="button" class="btn btn--ghost btn--sm" data-expand-detalle data-id="${l.id}">Ver detalle</button>
        </div>
      </div>`;
    }
    return '';
  }

  function bindLoteExpand(tbody) {
    tbody.querySelectorAll('[data-expand-cerrar]').forEach(btn => {
      btn.onclick = async () => {
        const panel = btn.closest('.catalog__expand-panel');
        const ph = parseFloat(panel.querySelector('[data-ph]')?.value || '7');
        const dens = parseFloat(panel.querySelector('[data-dens]')?.value || '1.02');
        const l = { id: +btn.dataset.id, codigoLote: btn.dataset.codigo };
        if (await DXCleanOps.cerrarLote(l, ph, dens, cargarLotes)) catalog.collapseExpand();
      };
    });
    tbody.querySelectorAll('[data-expand-iniciar]').forEach(btn => {
      btn.onclick = async () => {
        const l = { id: +btn.dataset.id, codigoLote: btn.dataset.codigo };
        await DXCleanOps.iniciarLote(l, cargarLotes);
        catalog.collapseExpand();
      };
    });
    tbody.querySelectorAll('[data-expand-print]').forEach(btn => {
      btn.onclick = () => imprimirHoja(+btn.dataset.id, true);
    });
    tbody.querySelectorAll('[data-expand-detalle]').forEach(btn => {
      btn.onclick = () => {
        const l = lotesCache.find(x => x.id === +btn.dataset.id);
        if (l) openLoteDialog(l);
      };
    });
  }

  async function calcularPreview() {
    const productoId = +document.getElementById('lote-producto').value;
    const litros = parseFloat(document.getElementById('lote-litros').value);
    const btnPrimary = document.getElementById('btn-lote-primary');
    const btnSecondary = document.getElementById('btn-lote-secondary');
    const alertEl = document.getElementById('stock-alert');
    const previewEl = document.getElementById('pesaje-preview');

    if (!productoId || !litros || litros <= 0) {
      previewData = null;
      btnPrimary.disabled = true;
      btnSecondary.disabled = true;
      alertEl.hidden = true;
      previewEl.innerHTML = '<p class="hint">Seleccione producto y litros para ver el pesaje.</p>';
      return;
    }

    const producto = productos.find(p => p.id === productoId);
    const masaTotal = Math.round(litros * producto.densidadTeorica * 10000) / 10000;
    const refParaLitros = { ...producto, volumenReferenciaLitros: litros };
    const ingredientes = producto.ingredientes.map(i => ({
      materiaPrimaId: i.materiaPrimaId,
      materiaPrimaNombre: i.materiaPrimaNombre,
      porcentaje: i.porcentaje,
      kilosRequeridos: Math.round(masaTotal * i.porcentaje / 100 * 10000) / 10000,
      gramos: Math.round(DXCleanFormulaCalc.cantidadG(i.porcentaje, refParaLitros) * 100) / 100,
      mililitros: Math.round(DXCleanFormulaCalc.cantidadMl(i.porcentaje, refParaLitros) * 100) / 100
    }));

    let stockResult;
    try {
      stockResult = await DXCleanApi.validarStock(productoId, litros);
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
      return;
    }

    previewData = { productoId, litros, producto, masaTotal, stockResult, ingredientes };
    DXCleanApp.storageSet('lastLitros', litros);
    DXCleanApp.storageSet('lastProductoId', productoId);

    if (!stockResult.tieneStockSuficiente) {
      alertEl.hidden = false;
      alertEl.innerHTML = `<strong>⚠ Stock insuficiente</strong><ul class="stock-alert-list">
        ${stockResult.faltantes.map(f => {
          const falta = f.requeridoKg - f.disponibleKg;
          const sug = Math.ceil(falta);
          return `<li>${DXCleanUI.escapeHtml(f.materiaPrimaNombre)}: falta ${DXCleanUI.fmtPlant(falta)} Kg
            <button type="button" class="btn btn--warning btn--sm btn-touch" data-ajustar-mp="${f.materiaPrimaId}" data-sug="${sug}">+${sug} Kg</button></li>`;
        }).join('')}
      </ul>`;
      alertEl.querySelectorAll('[data-ajustar-mp]').forEach(btn => {
        btn.onclick = () => openAjusteDialog(+btn.dataset.ajustarMp, +btn.dataset.sug);
      });
      btnPrimary.disabled = true;
      btnSecondary.disabled = true;
    } else {
      alertEl.hidden = true;
      btnPrimary.disabled = false;
      btnSecondary.disabled = false;
    }

    previewEl.innerHTML = `
      <p class="ref-banner"><strong>Escala:</strong> ${DXCleanUI.fmtPlant(litros)} L · masa ${DXCleanUI.fmtPlant(masaTotal)} Kg
        <button type="button" class="btn btn--ghost btn--sm" id="btn-ver-pesaje">Ver tabla completa</button></p>
      <div class="pesaje-preview-compact">${ingredientes.slice(0, 4).map(i =>
        `<span class="pesaje-chip">${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}: <strong>${DXCleanUI.fmtPlant(i.kilosRequeridos)} Kg</strong></span>`
      ).join('')}${ingredientes.length > 4 ? `<span class="pesaje-chip">+${ingredientes.length - 4} más…</span>` : ''}</div>`;

    document.getElementById('btn-ver-pesaje')?.addEventListener('click', () => showPesajeDialog(ingredientes, litros, masaTotal));
  }

  function showPesajeDialog(ingredientes, litros, masaTotal) {
    DXCleanUI.openDialog({
      title: 'Desglose de pesaje',
      wide: true,
      bodyHtml: `<p class="ref-banner">${DXCleanUI.fmtPlant(litros)} L · ${DXCleanUI.fmtPlant(masaTotal)} Kg</p>
        <div class="catalog__table-wrap"><table class="data-table"><thead><tr>
          <th>Ingrediente</th><th>%</th><th>g</th><th>ml</th><th>Kg</th>
        </tr></thead><tbody>${ingredientes.map(i => `<tr>
          <td>${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td>
          <td>${DXCleanUI.fmtPlant(i.porcentaje)}%</td>
          <td>${DXCleanUI.fmtPlant(i.gramos, 2)}</td>
          <td>${DXCleanUI.fmtPlant(i.mililitros, 2)}</td>
          <td><strong>${DXCleanUI.fmtDetail(i.kilosRequeridos)}</strong></td>
        </tr>`).join('')}</tbody></table></div>`
    });
  }

  function openAjusteDialog(materiaId, sugerido) {
    DXCleanUI.openDialog({
      title: 'Ajuste rápido de stock',
      bodyHtml: `<div class="form-group">
        <label>Cantidad a ingresar (Kg)</label>
        <input type="number" id="dialog-ajuste" step="0.0001" value="${sugerido}" class="input-touch" autofocus>
      </div>`,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-dialog-close>Cancelar</button>
        <button type="button" class="btn btn--primary" id="dialog-ajuste-ok">Aplicar</button>`
    });
    document.getElementById('dialog-ajuste-ok').onclick = async () => {
      const qty = parseFloat(document.getElementById('dialog-ajuste').value);
      if (await DXCleanOps.ajustarStock(materiaId, qty, () => schedulePreview())) {
        DXCleanUI.closeDialog();
      }
    };
  }

  async function crearLote(imprimir) {
    if (!previewData) return;
    const btn = imprimir ? document.getElementById('btn-lote-primary') : document.getElementById('btn-lote-secondary');
    DXCleanUI.setLoading(btn, true);
    try {
      const lote = await DXCleanApi.createLote({ productoId: previewData.productoId, litrosDeseados: previewData.litros });
      DXCleanApp.storageSet('lastLoteId', lote.id);
      DXCleanUI.toast(`Lote ${lote.codigoLote} creado.`, 'success');
      await cargarLotes();
      if (imprimir) await imprimirHoja(lote.id, true);
      else schedulePreview();
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    } finally {
      DXCleanUI.setLoading(btn, false);
    }
  }

  async function cargarLotes() {
    lotesCache = await DXCleanApi.getLotes();
    catalog.setData(lotesCache);
  }

  function openLoteDialog(l) {
    const est = DXCleanUI.estadoLote(l.estado);
    const ingRows = l.ingredientes.map(i => {
      const ref = { densidadTeorica: l.densidadEfectiva || productos.find(p => p.id === l.productoId)?.densidadTeorica || 1.02, volumenReferenciaLitros: l.litrosDeseados };
      const pct = i.porcentaje ?? (l.masaTotalKg ? i.kilosRequeridos / l.masaTotalKg * 100 : 0);
      return `<tr>
        <td>${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td>
        <td>${DXCleanUI.fmtPlant(pct)}%</td>
        <td>${DXCleanUI.fmtDetail(i.kilosRequeridos)} Kg</td>
        <td>${i.kilosConsumidos != null ? DXCleanUI.fmtDetail(i.kilosConsumidos) : '—'}</td>
      </tr>`;
    }).join('');

    DXCleanUI.openDialog({
      title: l.codigoLote,
      wide: true,
      bodyHtml: `
        <p><span class="badge ${est.cls}">${est.text}</span> · ${DXCleanUI.escapeHtml(l.productoNombre)}</p>
        <p class="ref-banner">${DXCleanUI.fmtPlant(l.litrosDeseados)} L · ${DXCleanUI.fmtPlant(l.masaTotalKg)} Kg</p>
        <table class="data-table"><thead><tr><th>Ingrediente</th><th>%</th><th>Kg req.</th><th>Kg cons.</th></tr></thead>
        <tbody>${ingRows}</tbody></table>
        ${l.estado === 3 ? `<p class="detail-text">pH ${DXCleanUI.fmtPlant(l.phEfectivo)} · Densidad ${DXCleanUI.fmtPlant(l.densidadEfectiva)}</p>` : ''}`,
      footerHtml: l.estado !== 3
        ? `<button type="button" class="btn btn--ghost" id="dlg-print">🖨 Imprimir</button>`
        : ''
    });
    document.getElementById('dlg-print')?.addEventListener('click', () => imprimirHoja(l.id, true));
  }

  async function eliminarLote(l) {
    try {
      await DXCleanApi.deleteLote(l.id);
      DXCleanUI.toastUndo(`Lote ${l.codigoLote} eliminado.`, async () => {
        await DXCleanApi.createLote({ productoId: l.productoId, litrosDeseados: l.litrosDeseados });
        await cargarLotes();
      });
      await cargarLotes();
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    }
  }

  async function imprimirHoja(id, preview = false) {
    try {
      const hoja = await DXCleanApi.getHojaRuta(id);
      const html = `
        <h2 style="margin:0 0 1rem;text-align:center">HOJA DE RUTA DE PESAJE</h2>
        <p><strong>Lote:</strong> ${DXCleanUI.escapeHtml(hoja.codigoLote)} · <strong>Producto:</strong> ${DXCleanUI.escapeHtml(hoja.productoNombre)}</p>
        <p><strong>Litros:</strong> ${DXCleanUI.fmtPlant(hoja.litrosDeseados)} · <strong>Masa:</strong> ${DXCleanUI.fmtPlant(hoja.masaTotalKg)} Kg</p>
        <table style="margin-top:1rem;width:100%"><thead><tr><th>Ingrediente</th><th>Kg</th><th>☐</th></tr></thead>
        <tbody>${hoja.ingredientes.map(i => `<tr><td>${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td><td><strong>${DXCleanUI.fmtDetail(i.kilosRequeridos)}</strong></td><td></td></tr>`).join('')}</tbody></table>`;

      if (preview) {
        DXCleanUI.openDialog({
          title: 'Vista previa — Hoja de ruta',
          size: 'lg',
          bodyHtml: `<div class="print-preview">${html}</div>`,
          footerHtml: `
            <button type="button" class="btn btn--secondary" data-dialog-close>Cerrar</button>
            <button type="button" class="btn btn--primary" id="dlg-do-print">🖨 Imprimir</button>`
        });
        document.getElementById('dlg-do-print').onclick = () => {
          const el = document.getElementById('hoja-ruta');
          el.hidden = false;
          el.innerHTML = html;
          DXCleanUI.closeDialog();
          setTimeout(() => window.print(), 300);
        };
      } else {
        const el = document.getElementById('hoja-ruta');
        el.hidden = false;
        el.innerHTML = html;
        setTimeout(() => window.print(), 300);
      }
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    }
  }
});
