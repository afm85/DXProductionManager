document.addEventListener('DOMContentLoaded', () => {
  let productos = [];
  let debounceTimer = null;

  const sel = document.getElementById('elab-producto');
  const litrosEl = document.getElementById('elab-litros');
  const container = document.getElementById('guia-container');
  const btnPrint = document.getElementById('btn-print');
  const btnPrintCostos = document.getElementById('btn-print-costos');

  const fmt2 = (n) => DXCleanUI.fmtPlant(n, 2);

  init();

  async function init() {
    try {
      productos = await DXCleanApi.getProductos();
      sel.innerHTML = '<option value="">— Seleccione fórmula —</option>' +
        productos.map(p => `<option value="${p.id}">${DXCleanUI.escapeHtml(p.nombre)}</option>`).join('');

      const params = DXCleanApp.getParams();
      if (params.formula) sel.value = params.formula;
      if (params.litros) litrosEl.value = params.litros;
      else {
        const last = DXCleanApp.storageGet('lastElaborarLitros', null);
        if (last) litrosEl.value = last;
      }

      sel.addEventListener('change', onParamsChange);
      litrosEl.addEventListener('input', onParamsChange);
      document.querySelectorAll('.preset-vol').forEach(b => {
        b.onclick = () => { litrosEl.value = b.dataset.litros; onParamsChange(); };
      });
      btnPrint.onclick = () => printSection('fabricacion');
      btnPrintCostos.onclick = () => printSection('costos');

      DXCleanApp.renderBreadcrumb();
      DXCleanApp.showPageTip('elaborar', 'La guía impresa es solo para planta. Los costos están en la sección aparte.');
      DXCleanApp.registerShortcuts({
        p: () => { if (!btnPrint.disabled) printSection('fabricacion'); }
      });

      if (sel.value) scheduleGuia();
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    }
  }

  function printSection(mode) {
    document.body.dataset.printMode = mode;
    window.print();
    window.addEventListener('afterprint', () => {
      delete document.body.dataset.printMode;
    }, { once: true });
  }

  function onParamsChange() {
    DXCleanApp.storageSet('lastElaborarLitros', parseFloat(litrosEl.value) || 1);
    scheduleGuia();
  }

  function scheduleGuia() {
    clearTimeout(debounceTimer);
    container.innerHTML = '<p class="hint hint--loading"><span class="spinner"></span> Calculando guía…</p>';
    btnPrint.disabled = true;
    btnPrintCostos.disabled = true;
    debounceTimer = setTimeout(loadGuia, 300);
  }

  async function loadGuia() {
    const id = +sel.value;
    const litros = parseFloat(litrosEl.value);
    if (!id || !Number.isFinite(litros) || litros <= 0) {
      container.innerHTML = '<p class="hint">Seleccione fórmula y un volumen válido.</p>';
      btnPrint.disabled = true;
      btnPrintCostos.disabled = true;
      return;
    }

    try {
      const guia = await DXCleanApi.getGuiaElaboracion(id, litros);
      container.innerHTML = renderGuiaFabricacion(guia) + renderCostosVolumen(guia);
      btnPrint.disabled = false;
      btnPrintCostos.disabled = false;
    } catch (e) {
      container.innerHTML = `<p class="hint text-warning">${DXCleanUI.escapeHtml(e.message)}</p>`;
      btnPrint.disabled = true;
      btnPrintCostos.disabled = true;
    }
  }

  /** Kg si ≥ 1; si no, cantidad en gr/ml (≈ 1 g ≈ 1 ml en limpieza). */
  function cantidadCeldas(kilos, gramos) {
    if (kilos >= 1) {
      return {
        kg: fmt2(kilos),
        grml: '<span class="guia-table__dash">·</span>'
      };
    }
    const v = fmt2(gramos);
    return { kg: '<span class="guia-table__dash">·</span>', grml: v };
  }

  function renderGuiaFabricacion(g) {
    const fecha = new Date().toLocaleDateString('es-MX', { dateStyle: 'long' });

    const ingRows = g.ingredientes.map((i, n) => {
      const { kg, grml } = cantidadCeldas(i.kilosRequeridos, i.gramos);
      return `<tr>
        <td class="col-idx">${n + 1}</td>
        <td class="col-mp">${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td>
        <td class="col-num">${fmt2(i.porcentaje)}</td>
        <td class="col-num">${kg}</td>
        <td class="col-num">${grml}</td>
      </tr>`;
    }).join('');

    const proc = g.procedimientos.length
      ? `<ol class="guia-proc">${g.procedimientos.map(p =>
          `<li><span class="guia-proc__paso">${DXCleanUI.escapeHtml(p.proceso || `Paso ${p.paso}`)}</span>${DXCleanUI.escapeHtml(p.instruccion)}</li>`
        ).join('')}</ol>`
      : '<p class="guia-empty">Sin procedimiento registrado.</p>';

    const notas = [g.descripcion, g.enfoque, g.usoRecomendado].filter(Boolean);

    return `
      <article class="guia-elaboracion guia-elaboracion--fabricacion" id="guia-print">
        <header class="guia-elaboracion__head">
          <div class="guia-elaboracion__brand">
            <h2 class="guia-elaboracion__title">${DXCleanUI.escapeHtml(g.productoNombre)}</h2>
            <p class="guia-elaboracion__meta">Guía de fabricación · ${fecha}</p>
          </div>
          <div class="guia-elaboracion__vol-badge">
            <span class="guia-elaboracion__vol-value">${fmt2(g.volumenLitros)} L</span>
            <span class="guia-elaboracion__vol-sub">${fmt2(g.masaTotalKg)} Kg masa · ref. ${fmt2(g.volumenReferenciaLitros)} L</span>
          </div>
        </header>

        <div class="guia-stats">
          <span class="guia-stat">Densidad <strong>${fmt2(g.densidadTeorica)}</strong> Kg/L</span>
          <span class="guia-stat">Ingredientes <strong>${g.ingredientes.length}</strong></span>
          <span class="guia-stat">Σ fórmula <strong>100%</strong></span>
        </div>

        <section class="guia-panel">
          <h3 class="guia-panel__title">Materias primas</h3>
          <div class="guia-table-wrap">
            <table class="guia-table guia-table--fabricacion">
              <colgroup>
                <col class="col-idx">
                <col class="col-mp">
                <col class="col-pct">
                <col class="col-kg">
                <col class="col-grml">
              </colgroup>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Materia prima</th>
                  <th class="col-num">%</th>
                  <th class="col-num">Kg</th>
                  <th class="col-num" title="Gramos ≈ mililitros (productos de limpieza)">gr/ml ≈</th>
                </tr>
              </thead>
              <tbody>${ingRows}</tbody>
            </table>
          </div>
        </section>

        <section class="guia-panel">
          <h3 class="guia-panel__title">Procedimiento</h3>
          ${proc}
        </section>

        ${notas.length ? `<section class="guia-panel guia-panel--notes">
          <h3 class="guia-panel__title">Recomendaciones</h3>
          ${notas.map(t => `<p class="guia-note">${DXCleanUI.escapeHtml(t)}</p>`).join('')}
        </section>` : ''}

        <footer class="guia-elaboracion__foot">
          Guía de fabricación · Cantidades según fórmula al 100% · gr/ml ≈ asume 1 g ≈ 1 ml
        </footer>
      </article>`;
  }

  function renderCostosVolumen(g) {
    const fecha = new Date().toLocaleDateString('es-MX', { dateStyle: 'long' });

    const ingRows = g.ingredientes.map((i, n) => `<tr>
      <td class="col-idx">${n + 1}</td>
      <td class="col-mp">${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td>
      <td class="col-num">${fmt2(i.porcentaje)}</td>
      <td class="col-num col-costo">${i.costoDisponible ? fmt2(i.costoIngrediente) : '—'}</td>
    </tr>`).join('');

    const adicBlock = g.costos.lineasAdicionales.length
      ? `<div class="guia-adicionales">
          <h4 class="guia-adicionales__title">Insumos adicionales</h4>
          <table class="guia-table guia-table--adic">
            <thead><tr><th>Concepto</th><th>Modo</th><th class="col-num">Costo</th></tr></thead>
            <tbody>${g.costos.lineasAdicionales.map(l => `<tr>
              <td>${DXCleanUI.escapeHtml(l.concepto)}</td>
              <td><span class="guia-tag">${tipoCostoLabel(l.tipoCalculo)}</span></td>
              <td class="col-num">${fmt2(l.costoCalculado)}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>`
      : '';

    return `
      <article class="guia-elaboracion guia-elaboracion--costos" id="costos-volumen">
        <header class="guia-elaboracion__head guia-elaboracion__head--costos">
          <div class="guia-elaboracion__brand">
            <h2 class="guia-elaboracion__title">Costo de fabricación</h2>
            <p class="guia-elaboracion__meta">${DXCleanUI.escapeHtml(g.productoNombre)} · ${fmt2(g.volumenLitros)} L · ${fecha}</p>
          </div>
          <p class="guia-costos-hint">Estimación administrativa. No forma parte de la guía de planta.</p>
        </header>

        <section class="guia-panel guia-panel--costos">
          <div class="guia-costos-grid">
            <div class="guia-costo-card">
              <span class="guia-costo-card__label">Materias primas</span>
              <strong class="guia-costo-card__value">$${fmt2(g.costos.costoMateriasPrimas)}</strong>
            </div>
            <div class="guia-costo-card">
              <span class="guia-costo-card__label">Insumos adicionales</span>
              <strong class="guia-costo-card__value">$${fmt2(g.costos.costoAdicionales)}</strong>
            </div>
            <div class="guia-costo-card guia-costo-card--total">
              <span class="guia-costo-card__label">Total elaboración</span>
              <strong class="guia-costo-card__value">$${fmt2(g.costos.costoTotal)}</strong>
            </div>
            <div class="guia-costo-card guia-costo-card--accent">
              <span class="guia-costo-card__label">Costo unitario</span>
              <strong class="guia-costo-card__value">$${fmt2(g.costos.costoUnitarioPorLitro)}<small>/L</small></strong>
            </div>
          </div>
        </section>

        <section class="guia-panel">
          <h3 class="guia-panel__title">Desglose por materia prima</h3>
          <div class="guia-table-wrap">
            <table class="guia-table">
              <colgroup>
                <col class="col-idx">
                <col class="col-mp">
                <col class="col-pct">
                <col class="col-costo">
              </colgroup>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Materia prima</th>
                  <th class="col-num">%</th>
                  <th class="col-num">$</th>
                </tr>
              </thead>
              <tbody>${ingRows}</tbody>
              <tfoot>
                <tr class="guia-table__foot">
                  <td colspan="3">Subtotal materias primas</td>
                  <td class="col-num">$${fmt2(g.costos.costoMateriasPrimas)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          ${adicBlock}
        </section>

        <footer class="guia-elaboracion__foot">
          Costos según catálogo MP y adicionales configurados en la fórmula · Volumen ${fmt2(g.volumenLitros)} L
        </footer>
      </article>`;
  }

  function tipoCostoLabel(t) {
    return { 1: 'Por litro', 2: 'Por lote ref.', 3: 'Por unidad' }[t] || '—';
  }
});
