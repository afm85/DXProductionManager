document.addEventListener('DOMContentLoaded', () => {

  let productos = [];

  let lotesCache = [];

  let previewData = null;

  let catalog;

  let previewTimer = null;



  document.getElementById('btn-lote-crear').onclick = () => crearLote(false);

  document.getElementById('btn-lote-crear-print').onclick = () => crearLote(true);

  document.getElementById('lote-producto').addEventListener('change', schedulePreview);

  document.getElementById('lote-litros').addEventListener('input', schedulePreview);

  document.querySelectorAll('.preset-litros').forEach(btn => {

    btn.onclick = () => {

      document.getElementById('lote-litros').value = btn.dataset.litros;

      schedulePreview();

    };

  });



  init();



  function schedulePreview() {

    clearTimeout(previewTimer);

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



      catalog = DXCleanCatalog.create('catalog-lotes', {

        searchPlaceholder: 'Buscar lote, producto, estado… (/)',

        emptyIcon: '⚖️',

        emptyTitle: 'Sin lotes',

        emptyDesc: 'Use el formulario de arriba para crear la primera orden.',

        defaultSort: { key: 'fechaCreacion', dir: 'desc' },

        defaultChip: params.estado || 'all',

        filters: [

          { id: 'all', label: 'Todos' },

          { id: '1', label: 'Planificado', match: l => l.estado === 1 },

          { id: '2', label: 'En proceso', match: l => l.estado === 2 },

          { id: '3', label: 'Finalizado', match: l => l.estado === 3 }

        ],

        onRowClick: (l) => openLoteDrawer(l),

        onRowDblClick: (l) => {

          if (l.estado === 1) imprimirHoja(l.id);

          else if (l.estado === 2) openLoteDrawer(l);

        },

        filterFn: (l, q) => {

          const est = DXCleanUI.estadoLote(l.estado).text;

          const blob = [l.codigoLote, l.productoNombre, est, l.litrosDeseados, l.masaTotalKg,

            ...l.ingredientes.map(i => i.materiaPrimaNombre)].join(' ').toLowerCase();

          return blob.includes(q);

        },

        columns: [

          { key: 'codigoLote', label: 'Lote', render: l => `<strong>${DXCleanUI.escapeHtml(l.codigoLote)}</strong>` },

          { key: 'productoNombre', label: 'Producto' },

          { key: 'litrosDeseados', label: 'Litros', align: 'right', nowrap: true, render: l => DXCleanUI.fmt(l.litrosDeseados) },

          { key: 'masaTotalKg', label: 'Masa (Kg)', align: 'right', render: l => DXCleanUI.fmt(l.masaTotalKg) },

          {

            key: 'estado', label: 'Estado',

            render: l => { const e = DXCleanUI.estadoLote(l.estado); return `<span class="badge ${e.cls}">${e.text}</span>`; },

            searchValue: l => DXCleanUI.estadoLote(l.estado).text

          },

          {

            key: 'fechaCreacion', label: 'Creado', nowrap: true,

            render: l => new Date(l.fechaCreacion).toLocaleDateString('es-MX'),

            sortValue: l => new Date(l.fechaCreacion).getTime()

          }

        ],

        actions: [

          { id: 'iniciar', label: '▶', title: 'Iniciar producción', primary: true, visible: l => l.estado === 1,

            onClick: (l, btn) => DXCleanUI.confirmButton(btn, '¿Confirmar?', () => iniciarLote(l)) },

          { id: 'hoja', icon: '🖨', title: 'Hoja de ruta', visible: l => l.estado !== 3, onClick: l => imprimirHoja(l.id) },

          { id: 'cerrar', label: '✓', title: 'Cerrar lote', visible: l => l.estado === 2, onClick: l => openLoteDrawer(l) },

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
          openLoteDrawer(l);
          if (params.print === '1') setTimeout(() => imprimirHoja(l.id), 500);
        }

      }



      DXCleanApp.registerShortcuts({ p: () => {

        const first = catalog.getData().find(l => l.estado !== 3);

        if (first) imprimirHoja(first.id);

      }});

    } catch (e) {

      DXCleanUI.toast(e.message, 'error');

    }

  }



  async function calcularPreview() {

    const productoId = +document.getElementById('lote-producto').value;

    const litros = parseFloat(document.getElementById('lote-litros').value);

    const btnCrear = document.getElementById('btn-lote-crear');

    const btnPrint = document.getElementById('btn-lote-crear-print');

    const alertEl = document.getElementById('stock-alert');

    const previewEl = document.getElementById('pesaje-preview');



    if (!productoId || !litros || litros <= 0) {

      previewData = null;

      btnCrear.disabled = true;

      btnPrint.disabled = true;

      alertEl.hidden = true;

      previewEl.innerHTML = '<p class="hint">Seleccione producto y litros para ver el pesaje.</p>';

      return;

    }



    const producto = productos.find(p => p.id === productoId);

    const masaTotal = Math.round(litros * producto.densidadTeorica * 10000) / 10000;

    const refParaLitros = { ...producto, volumenReferenciaLitros: litros };

    const ingredientes = producto.ingredientes.map(i => ({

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



    previewData = { productoId, litros, producto, masaTotal, stockResult };

    DXCleanApp.storageSet('lastLitros', litros);



    if (!stockResult.tieneStockSuficiente) {

      alertEl.hidden = false;

      alertEl.innerHTML = `<strong>⚠ Stock insuficiente</strong><ul style="margin:0.5rem 0 0;padding-left:1.25rem">

        ${stockResult.faltantes.map(f => `<li>${DXCleanUI.escapeHtml(f.materiaPrimaNombre)}: falta ${DXCleanUI.fmt(f.requeridoKg - f.disponibleKg)} Kg</li>`).join('')}

      </ul>`;

      btnCrear.disabled = true;

      btnPrint.disabled = true;

    } else {

      alertEl.hidden = true;

      btnCrear.disabled = false;

      btnPrint.disabled = false;

    }



    previewEl.innerHTML = `

      <p class="ref-banner" style="margin-bottom:0.75rem"><strong>Escala:</strong> ${DXCleanUI.fmt(litros)} L (${DXCleanUI.fmt(litros * 1000, 0)} ml) · masa ${DXCleanUI.fmt(masaTotal)} Kg</p>

      <div class="catalog__table-wrap" style="max-height:min(40vh,20rem)">

      <table class="data-table"><thead><tr><th>Ingrediente</th><th>%</th><th>Gramos</th><th>Mililitros</th><th>Kg a pesar</th></tr></thead>

      <tbody>${ingredientes.map(i => `<tr>

        <td>${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td>

        <td>${DXCleanUI.fmt(i.porcentaje)}%</td>

        <td>${DXCleanUI.fmt(i.gramos, 2)} g</td>

        <td>${DXCleanUI.fmt(i.mililitros, 2)} ml</td>

        <td><strong>${DXCleanUI.fmt(i.kilosRequeridos)} Kg</strong></td>

      </tr>`).join('')}

      </tbody></table></div>`;

  }



  async function crearLote(imprimir) {

    if (!previewData) return;

    const btn = imprimir ? document.getElementById('btn-lote-crear-print') : document.getElementById('btn-lote-crear');

    DXCleanUI.setLoading(btn, true);

    try {

      const lote = await DXCleanApi.createLote({ productoId: previewData.productoId, litrosDeseados: previewData.litros });

      DXCleanUI.toast(`Lote ${lote.codigoLote} creado.`, 'success');

      previewData = null;

      document.getElementById('lote-producto').value = '';

      document.getElementById('pesaje-preview').innerHTML = '<p class="hint">Seleccione producto y litros para ver el pesaje.</p>';

      document.getElementById('btn-lote-crear').disabled = true;

      document.getElementById('btn-lote-crear-print').disabled = true;

      await cargarLotes();

      if (imprimir) await imprimirHoja(lote.id);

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



  async function iniciarLote(l) {

    try {

      await DXCleanApi.iniciarLote(l.id);

      DXCleanUI.toast(`Lote ${l.codigoLote} en producción.`, 'success');

      await cargarLotes();

    } catch (e) { DXCleanUI.toast(e.message, 'error'); }

  }



  function openLoteDrawer(l) {

    const est = DXCleanUI.estadoLote(l.estado);

    const ingRows = l.ingredientes.map(i => {

      const ref = { densidadTeorica: l.densidadEfectiva || productos.find(p => p.id === l.productoId)?.densidadTeorica || 1.02, volumenReferenciaLitros: l.litrosDeseados };

      const pct = i.porcentaje ?? (l.masaTotalKg ? i.kilosRequeridos / l.masaTotalKg * 100 : 0);

      const g = DXCleanFormulaCalc.cantidadG(pct, ref);

      const ml = DXCleanFormulaCalc.cantidadMl(pct, ref);

      return `<tr>

        <td>${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td>

        <td>${DXCleanUI.fmt(pct)}%</td>

        <td>${DXCleanUI.fmt(g, 2)} g</td>

        <td>${DXCleanUI.fmt(ml, 2)} ml</td>

        <td>${DXCleanUI.fmt(i.kilosRequeridos)} Kg</td>

        <td>${i.kilosConsumidos != null ? DXCleanUI.fmt(i.kilosConsumidos) : '—'}</td>

      </tr>`;

    }).join('');



    let actionsHtml = '';

    if (l.estado === 1) {

      actionsHtml = `<button type="button" class="btn btn--warning btn--sm" id="drawer-iniciar">▶ Iniciar</button>`;

    }

    if (l.estado !== 3) {

      actionsHtml += `<button type="button" class="btn btn--ghost btn--sm" id="drawer-hoja">🖨 Hoja de ruta</button>`;

    }



    let cierreHtml = '';

    if (l.estado === 2) {

      cierreHtml = `<div class="detail-block detail-block--highlight">

        <h4>Cerrar lote</h4>

        <div class="inline-fields">

          <div class="form-group"><label>pH</label><input type="number" id="drawer-ph" step="0.0001" value="7"></div>

          <div class="form-group"><label>Densidad (Kg/L)</label><input type="number" id="drawer-dens" step="0.0001" value="1.02"></div>

        </div>

        <button type="button" class="btn btn--success btn--sm" id="drawer-cerrar">✓ Cerrar lote</button>

      </div>`;

    }

    if (l.estado === 3) {

      cierreHtml = `<p class="detail-text">Cerrado · pH ${DXCleanUI.fmt(l.phEfectivo)} · Densidad ${DXCleanUI.fmt(l.densidadEfectiva)} Kg/L</p>`;

    }



    DXCleanUI.openDrawer({

      title: l.codigoLote,

      wide: true,

      bodyHtml: `

        <p><span class="badge ${est.cls}">${est.text}</span> · ${DXCleanUI.escapeHtml(l.productoNombre)}</p>

        <p class="ref-banner"><strong>Escala:</strong> ${DXCleanUI.fmt(l.litrosDeseados)} L (${DXCleanUI.fmt(l.litrosDeseados * 1000, 0)} ml) · masa ${DXCleanUI.fmt(l.masaTotalKg)} Kg</p>

        <div class="catalog__table-wrap" style="max-height:280px">

        <table class="data-table"><thead><tr><th>Ingrediente</th><th>%</th><th>Gramos</th><th>Mililitros</th><th>Kg req.</th><th>Kg cons.</th></tr></thead><tbody>${ingRows}</tbody></table>

        </div>${cierreHtml}`,

      footerHtml: `<button type="button" class="btn btn--secondary" data-drawer-close>Cerrar</button>${actionsHtml}`

    });



    document.querySelector('#app-drawer [data-drawer-close]').onclick = DXCleanUI.closeDrawer;

    document.getElementById('drawer-iniciar')?.addEventListener('click', (ev) => {

      const btn = ev.currentTarget;

      DXCleanUI.confirmButton(btn, '¿Iniciar?', async () => {

        await iniciarLote(l);

        DXCleanUI.closeDrawer();

      });

    });

    document.getElementById('drawer-hoja')?.addEventListener('click', () => imprimirHoja(l.id));

    document.getElementById('drawer-cerrar')?.addEventListener('click', (ev) => {

      const btn = ev.currentTarget;

      DXCleanUI.confirmButton(btn, '¿Cerrar?', async () => {

        const ph = parseFloat(document.getElementById('drawer-ph').value);

        const dens = parseFloat(document.getElementById('drawer-dens').value);

        try {

          await DXCleanApi.cerrarLote(l.id, { phEfectivo: ph, densidadEfectiva: dens });

          DXCleanUI.toast('Lote cerrado.', 'success');

          DXCleanUI.closeDrawer();

          await cargarLotes();

        } catch (e) { DXCleanUI.toast(e.message, 'error'); }

      });

    });

  }



  async function eliminarLote(l) {

    const snapshot = { ...l };

    try {

      await DXCleanApi.deleteLote(l.id);

      DXCleanUI.toastUndo(`Lote ${l.codigoLote} eliminado.`, async () => {

        try {

          await DXCleanApi.createLote({ productoId: snapshot.productoId, litrosDeseados: snapshot.litrosDeseados });

          DXCleanUI.toast('Lote restaurado.', 'success');

          await cargarLotes();

        } catch (e) { DXCleanUI.toast(e.message, 'error'); }

      });

      await cargarLotes();

    } catch (e) {

      DXCleanUI.toast(e.message, 'error');

    }

  }



  async function imprimirHoja(id) {

    try {

      const hoja = await DXCleanApi.getHojaRuta(id);

      const el = document.getElementById('hoja-ruta');

      el.hidden = false;

      el.innerHTML = `

        <h2 style="margin:0 0 1rem;text-align:center">HOJA DE RUTA DE PESAJE</h2>

        <p><strong>Lote:</strong> ${DXCleanUI.escapeHtml(hoja.codigoLote)} · <strong>Producto:</strong> ${DXCleanUI.escapeHtml(hoja.productoNombre)}</p>

        <p><strong>Litros:</strong> ${DXCleanUI.fmt(hoja.litrosDeseados)} · <strong>Masa:</strong> ${DXCleanUI.fmt(hoja.masaTotalKg)} Kg</p>

        <table style="margin-top:1rem"><thead><tr><th>Ingrediente</th><th>Kg</th><th>☐</th></tr></thead>

        <tbody>${hoja.ingredientes.map(i => `<tr><td>${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td><td><strong>${DXCleanUI.fmt(i.kilosRequeridos)}</strong></td><td></td></tr>`).join('')}</tbody></table>`;

      setTimeout(() => window.print(), 300);

    } catch (e) {

      DXCleanUI.toast(e.message, 'error');

    }

  }

});

