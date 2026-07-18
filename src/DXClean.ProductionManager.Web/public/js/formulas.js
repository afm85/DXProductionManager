document.addEventListener('DOMContentLoaded', () => {

  let catalog;

  let materias = [];

  let productosCache = [];

  let editId = null;

  let drawerMode = 'view';

  let currentProduct = null;

  let ingredientes = [{ materiaPrimaId: 0, porcentaje: 0 }];

  let procedimientos = [{ paso: 1, proceso: '', instruccion: '' }];

  let precios = [{ concepto: '', costoReferencia: '', precioMin: '', precioMax: '' }];

  let costosAdicionales = [{ concepto: '', monto: 0, tipoCalculo: 1, litrosPorUnidad: '' }];

  let validation = null;



  init();



  async function init() {

    try {

      materias = await DXCleanApi.getMateriasPrimas();

      catalog = DXCleanCatalog.create('catalog-formulas', {
        searchPlaceholder: 'Buscar producto, ingrediente… (/)',
        addLabel: '+ Nueva fórmula',
        compactToggle: true,
        emptyIcon: '🧪',
        emptyTitle: 'Sin fórmulas',
        emptyDesc: 'Cree la primera fórmula de producto.',
        defaultSort: { key: 'nombre', dir: 'asc' },
        onAdd: () => openDetail(null, 'edit'),
        onRowClick: (p) => openDetail(p, 'view'),
        onRowDblClick: (p) => openDetail(p, 'edit'),

        filterFn: (p, q) => {

          const blob = [

            p.nombre, p.descripcion, p.enfoque, DXCleanFormulaCalc.refLabel(p),

            ...p.ingredientes.flatMap(i => [i.materiaPrimaNombre, i.porcentaje])

          ].join(' ').toLowerCase();

          return blob.includes(q);

        },

        columns: [

          {

            key: 'nombre', label: 'Producto',

            render: p => `<strong>${DXCleanUI.escapeHtml(p.nombre)}</strong>

              <span class="cell-sub">${DXCleanUI.escapeHtml(p.descripcion || p.enfoque || '—')}</span>`

          },

          {

            key: 'volumenReferenciaLitros', label: 'Lote ref.', align: 'right', nowrap: true,

            render: p => `<span class="cantidad-cell">${DXCleanUI.fmt(p.volumenReferenciaLitros ?? 1, 2)} L<br>${DXCleanUI.fmt(DXCleanFormulaCalc.refVolumeMl(p), 0)} ml</span>`,

            sortValue: p => p.volumenReferenciaLitros ?? 1

          },

          { key: 'densidadTeorica', label: 'Densidad', align: 'right', nowrap: true, render: p => `${DXCleanUI.fmt(p.densidadTeorica)} Kg/L` },

          { key: 'ingredientes', label: 'Ing.', align: 'center', render: p => p.ingredientes.length, sortValue: p => p.ingredientes.length },

          {

            key: 'sumaPorcentajes', label: 'Σ %', align: 'right',

            render: p => {

              const ok = Math.abs(p.sumaPorcentajes - 100) < 0.01;

              return `<span class="badge ${ok ? 'badge--success' : 'badge--danger'}">${DXCleanUI.fmt(p.sumaPorcentajes)}%</span>`;

            },

            sortValue: p => p.sumaPorcentajes

          }

        ],

        actions: [

          ...(DXCleanFeatures.isEnabled('loteControl') ? [{
            id: 'lote', label: '⚖', title: 'Producir lote', primary: true, onClick: p => {
              window.location.href = DXCleanApp.buildUrl('lotes.html', { crear: p.id, litros: DXCleanApp.storageGet('lastLitros', 100) });
            }
          }] : []),

          { id: 'elaborar', label: '⚗', title: 'Elaborar por volumen', primary: !DXCleanFeatures.isEnabled('loteControl'), onClick: p => {

            window.location.href = DXCleanApp.buildUrl('elaborar.html', { formula: p.id, litros: p.volumenReferenciaLitros || 1 });

          }},

          { id: 'edit', icon: '✎', title: 'Editar', onClick: p => openDetail(p, 'edit') },

          { id: 'delete', icon: '🗑', title: 'Eliminar', danger: true, onClick: p => eliminar(p) }

        ]

      });

      await cargar();

      handleDeepLinks();
      DXCleanApp.renderBreadcrumb();
      DXCleanApp.showPageTip('formulas', 'Clic: resumen · Doble clic o E: editar receta.');

      DXCleanApp.registerShortcuts({ e: () => {
        if (currentProduct && drawerMode === 'view') openDetail(currentProduct, 'edit');
      }});

    } catch (e) {

      DXCleanUI.toast(e.message, 'error');

    }

  }



  function handleDeepLinks() {

    const p = DXCleanApp.getParams();

    if (p.nuevo === '1') openDetail(null, 'edit');

    if (p.edit) {

      const prod = productosCache.find(x => x.id === +p.edit);

      if (prod) openDetail(prod, 'edit');

    }

    if (p.ver) {

      const prod = productosCache.find(x => x.id === +p.ver);

      if (prod) openDetail(prod, 'view');

    }

  }



  async function cargar() {

    productosCache = await DXCleanApi.getProductos();

    catalog.setData(productosCache);

  }



  function openDetail(p, mode) {

    drawerMode = mode;

    currentProduct = p;

    if (mode === 'edit') {

      editId = p?.id ?? null;

      resetFormState(p);

      renderEditorDrawer(p);

    } else {

      editId = p?.id ?? null;

      renderViewerDrawer(p);

    }

  }



  function renderViewerDrawer(p) {
    currentProduct = p;
    drawerMode = 'view';
    editId = p.id;

    const sumaOk = Math.abs(p.sumaPorcentajes - 100) < 0.01;
    const meterCls = sumaOk ? 'percent-meter--ok' : 'percent-meter--bad';

    const elaborarUrl = DXCleanApp.buildUrl('elaborar.html', {
      formula: p.id,
      litros: p.volumenReferenciaLitros || DXCleanApp.storageGet('lastElaborarLitros', 1)
    });
    const loteBtn = DXCleanFeatures.isEnabled('loteControl')
      ? `<a href="${DXCleanApp.buildUrl('lotes.html', { crear: p.id, litros: p.volumenReferenciaLitros || DXCleanApp.storageGet('lastLitros', 100) })}" class="btn btn--warning btn-touch">⚖ Producir</a>`
      : `<a href="${elaborarUrl}" class="btn btn--primary btn-touch">⚗ Elaborar</a>`;

    DXCleanUI.openDrawer({
      title: p.nombre,
      wide: true,
      tabs: [
        { id: 'resumen', label: 'Resumen' },
        { id: 'proc', label: 'Fabricación' },
        { id: 'precios', label: 'Precios' }
      ],
      bodyHtml: DXCleanUI.renderDrawerTabs([
        { id: 'resumen', html: renderResumenTab(p) },
        { id: 'proc', html: renderProcTab(p) },
        { id: 'precios', html: renderPreciosTab(p) }
      ]),
      footerHtml: `
        <div class="percent-meter ${meterCls}" style="flex:1;text-align:left;margin:0">
          Σ ${DXCleanUI.fmtPlant(p.sumaPorcentajes)}%
        </div>
        <button type="button" class="btn btn--secondary" data-drawer-close>Cerrar</button>
        ${loteBtn}
        <button type="button" class="btn btn--primary btn-touch" id="btn-switch-edit">Editar receta</button>`
    });

    bindDrawerClose();
    document.getElementById('btn-switch-edit').onclick = () => openDetail(p, 'edit');
    setTimeout(() => {
      document.getElementById('btn-ver-ingredientes')?.addEventListener('click', () => {
        DXCleanUI.openDialog({
          title: `Ingredientes — ${p.nombre}`,
          wide: true,
          bodyHtml: `<table class="data-table"><thead><tr><th>#</th><th>Materia prima</th><th>%</th><th>g</th><th>ml</th></tr></thead><tbody>
            ${p.ingredientes.map((i, n) => `<tr>
              <td>${n + 1}</td>
              <td>${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td>
              <td>${DXCleanUI.fmtPlant(i.porcentaje)}%</td>
              <td>${DXCleanUI.fmtPlant(DXCleanFormulaCalc.cantidadG(i.porcentaje, p), 2)}</td>
              <td>${DXCleanUI.fmtPlant(DXCleanFormulaCalc.cantidadMl(i.porcentaje, p), 2)}</td>
            </tr>`).join('')}
          </tbody></table>`
        });
      });
    }, 0);
  }

  function renderResumenTab(p) {
    const ing = p.ingredientes.slice(0, 6).map((i, n) => `<tr>
      <td>${n + 1}</td>
      <td>${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td>
      <td>${DXCleanUI.fmtPlant(i.porcentaje)}%</td>
      <td>${DXCleanUI.fmtPlant(DXCleanFormulaCalc.cantidadG(i.porcentaje, p), 2)} g</td>
    </tr>`).join('');
    const more = p.ingredientes.length > 6
      ? `<button type="button" class="btn btn--ghost btn--sm" id="btn-ver-ingredientes">Ver los ${p.ingredientes.length} ingredientes…</button>`
      : '';
    return `
      <div class="ref-banner">${DXCleanFormulaCalc.refLabel(p)} · ${DXCleanUI.fmtPlant(p.densidadTeorica)} Kg/L</div>
      ${p.descripcion ? `<p class="detail-text">${DXCleanUI.escapeHtml(p.descripcion)}</p>` : ''}
      <table class="data-table data-table--compact"><thead><tr><th>#</th><th>Materia prima</th><th>%</th><th>g</th></tr></thead>
      <tbody>${ing}</tbody></table>
      ${more}`;
  }

  function renderProcTab(p) {
    if (!p.procedimientos.length) return '<p class="detail-text">Sin procedimientos. <button type="button" class="btn btn--ghost btn--sm" id="btn-add-proc-from-view">Añadir en editor…</button></p>';
    return `<ol class="proc-list">${p.procedimientos.map(x =>
      `<li><strong>${DXCleanUI.escapeHtml(x.proceso || `Paso ${x.paso}`)}</strong><br>${DXCleanUI.escapeHtml(x.instruccion)}</li>`
    ).join('')}</ol>`;
  }

  function renderPreciosTab(p) {
    if (!p.preciosPresentacion.length) return '<p class="detail-text">Sin precios configurados.</p>';
    return `<table class="data-table"><thead><tr><th>Concepto</th><th>Costo</th><th>Precio</th></tr></thead>
      <tbody>${p.preciosPresentacion.map(x => `<tr>
        <td>${DXCleanUI.escapeHtml(x.concepto)}</td>
        <td>${x.costoReferencia != null ? '$'+DXCleanUI.fmtPlant(x.costoReferencia) : '—'}</td>
        <td>${x.precioMin != null ? '$'+DXCleanUI.fmtPlant(x.precioMin) : '—'}</td>
      </tr>`).join('')}</tbody></table>`;
  }



  function renderEditorDrawer(p) {

    DXCleanUI.openDrawer({

      title: editId ? `Editar: ${p?.nombre || ''}` : 'Nueva fórmula',

      wide: true,

      bodyHtml: editorScrollHtml(p),

      footerHtml: `

        <div id="percent-meter-bar" class="percent-meter percent-meter--bad" style="flex:1;text-align:left;margin:0">Suma: 0%</div>

        <button type="button" class="btn btn--secondary" data-drawer-close>Cancelar</button>

        ${editId ? `<button type="button" class="btn btn--ghost" id="btn-view-mode">Ver</button>` : ''}

        <button type="button" class="btn btn--success" id="btn-save-formula">Guardar</button>`

    });

    bindDrawerClose();

    bindEditorEvents();
    document.getElementById('btn-save-formula').onclick = guardar;
    document.querySelector('.drawer__body')?.addEventListener('input', () => DXCleanUI.setDrawerDirty(true));

    document.getElementById('btn-view-mode')?.addEventListener('click', () => {

      const prod = productosCache.find(x => x.id === editId);

      if (prod) openDetail(prod, 'view');

    });

  }



  function bindDrawerClose() {

    document.querySelector('#app-drawer [data-drawer-close]').onclick = DXCleanUI.closeDrawer;

  }



  function editorScrollHtml(p) {

    const c = p?.costos;

    return `<div class="editor-scroll">

      <section class="editor-section" id="sec-general">

        <h3 class="editor-section__title">Datos generales</h3>

        <div class="form-compact">

          <div class="inline-fields">

            <div class="form-group"><label>Nombre *</label><input type="text" id="prod-nombre" value="${DXCleanUI.escapeAttr(p?.nombre || '')}"></div>

            <div class="form-group"><label>Densidad (Kg/L) *</label><input type="number" id="prod-densidad" step="0.0001" min="0.0001" value="${p?.densidadTeorica ?? 1.02}"></div>

            <div class="form-group"><label title="Litros de producto terminado">Vol. ref. (L) *</label><input type="number" id="prod-volumen" step="0.0001" min="0.0001" value="${p?.volumenReferenciaLitros ?? 1}"></div>

          </div>

          <div class="form-group"><label>Descripción</label><textarea id="prod-desc" rows="2">${DXCleanUI.escapeHtml(p?.descripcion || '')}</textarea></div>

          <div class="inline-fields">

            <div class="form-group"><label>Enfoque</label><textarea id="prod-enfoque" rows="2">${DXCleanUI.escapeHtml(p?.enfoque || '')}</textarea></div>

            <div class="form-group"><label>Uso recomendado</label><textarea id="prod-uso" rows="2">${DXCleanUI.escapeHtml(p?.usoRecomendado || '')}</textarea></div>

          </div>

        </div>

      </section>



      <section class="editor-section" id="sec-ingredientes">

        <h3 class="editor-section__title">Ingredientes *</h3>

        ${refBannerHtml(getProductoRef())}

        <div id="ingredientes-list" class="catalog__table-wrap" style="max-height:min(40vh,18rem);padding:0;margin-bottom:0.5rem;border:none"></div>

        <div class="ingredient-toolbar">
          <button type="button" class="btn btn--ghost btn--sm" id="btn-add-ing">+ Ingrediente</button>
          <button type="button" class="btn btn--ghost btn--sm" id="btn-create-mp">+ Nueva materia prima</button>
        </div>

      </section>



      <section class="editor-section" id="sec-costos-adicionales">

        <h3 class="editor-section__title">Costos adicionales <span class="cell-sub">(envase, mano de obra, etiqueta…)</span></h3>

        <p class="hint" style="margin-bottom:0.75rem">Insumos que no son materia prima. Se suman al costo de MP para calcular el costo unitario ($/L) en la guía de elaboración.</p>

        <div id="costos-adicionales-list"></div>

        <button type="button" class="btn btn--ghost btn--sm" id="btn-add-costo-ad">+ Insumo adicional</button>

      </section>



      <details class="editor-section editor-section--collapse">

        <summary class="editor-section__title">Fabricación <span class="cell-sub">(opcional)</span></summary>

        <div id="procedimientos-list"></div>

        <button type="button" class="btn btn--ghost btn--sm" id="btn-add-proc">+ Paso</button>

      </details>



      <details class="editor-section editor-section--collapse">

        <summary class="editor-section__title">Precios <span class="cell-sub">(opcional)</span></summary>

        <div class="inline-fields" style="margin-bottom:0.75rem">

          <div class="form-group"><label>Costo total</label><input type="number" id="costo-total" step="0.0001" value="${c?.costoTotalFormula ?? ''}"></div>

          <div class="form-group"><label>Margen obj. (%)</label><input type="number" id="margen-obj" step="0.01" value="${c?.margenObjetivoPct ?? ''}"></div>

        </div>

        <div id="precios-list"></div>

        <button type="button" class="btn btn--ghost btn--sm" id="btn-add-precio">+ Presentación</button>

      </details>

    </div>`;

  }



  function resetFormState(p) {

    if (p) {

      ingredientes = p.ingredientes.map(i => ({ materiaPrimaId: i.materiaPrimaId, porcentaje: i.porcentaje }));

      procedimientos = p.procedimientos.length

        ? p.procedimientos.map(x => ({ paso: x.paso, proceso: x.proceso, instruccion: x.instruccion }))

        : [{ paso: 1, proceso: '', instruccion: '' }];

      precios = p.preciosPresentacion.length

        ? p.preciosPresentacion.map(x => ({ concepto: x.concepto, costoReferencia: x.costoReferencia ?? '', precioMin: x.precioMin ?? '', precioMax: x.precioMax ?? '' }))

        : [{ concepto: '', costoReferencia: '', precioMin: '', precioMax: '' }];

      const ad = p.costos?.costosAdicionales;
      costosAdicionales = ad?.length
        ? ad.map(x => ({
            concepto: x.concepto,
            monto: x.monto,
            tipoCalculo: x.tipoCalculo,
            litrosPorUnidad: x.litrosPorUnidad ?? ''
          }))
        : [{ concepto: '', monto: 0, tipoCalculo: 1, litrosPorUnidad: '' }];

    } else {

      ingredientes = [{ materiaPrimaId: 0, porcentaje: 0 }];

      procedimientos = [{ paso: 1, proceso: '', instruccion: '' }];

      precios = [{ concepto: '', costoReferencia: '', precioMin: '', precioMax: '' }];

      costosAdicionales = [{ concepto: '', monto: 0, tipoCalculo: 1, litrosPorUnidad: '' }];

    }

    validation = null;

  }



  function getProductoRef() {

    return {

      volumenReferenciaLitros: parseFloat(document.getElementById('prod-volumen')?.value) || 1,

      densidadTeorica: parseFloat(document.getElementById('prod-densidad')?.value) || 1.02

    };

  }



  function refBannerHtml(ref) {

    const vol = ref.volumenReferenciaLitros ?? 1;

    return `<div class="ref-banner" id="ref-banner">

      <strong>Lote de referencia:</strong> ${DXCleanFormulaCalc.refLabel(ref)}

      <span class="cell-sub" style="display:block;margin-top:0.25rem">Cantidades por ${DXCleanUI.fmt(vol, 2)} L (${DXCleanUI.fmt(vol * 1000, 0)} ml) de producto terminado.</span>

    </div>`;

  }



  function bindEditorEvents() {

    renderIngredientes();

    renderCostosAdicionales();

    renderProcedimientos();

    renderPrecios();

    ['prod-densidad', 'prod-volumen'].forEach(id => {

      document.getElementById(id)?.addEventListener('input', () => {

        const banner = document.getElementById('ref-banner');

        if (banner) banner.outerHTML = refBannerHtml(getProductoRef());

        renderIngredientes();

      });

    });

    document.getElementById('btn-add-ing').onclick = () => { ingredientes.push({ materiaPrimaId: 0, porcentaje: 0 }); renderIngredientes(); };

    document.getElementById('btn-create-mp').onclick = () => openCreateMateriaPrima(null);

    document.getElementById('btn-add-proc').onclick = () => {

      const next = procedimientos.length ? Math.max(...procedimientos.map(x => x.paso)) + 1 : 1;

      procedimientos.push({ paso: next, proceso: '', instruccion: '' });

      renderProcedimientos();

    };

    document.getElementById('btn-add-precio').onclick = () => {

      precios.push({ concepto: '', costoReferencia: '', precioMin: '', precioMax: '' });

      renderPrecios();

    };

    document.getElementById('btn-add-costo-ad').onclick = () => {

      costosAdicionales.push({ concepto: '', monto: 0, tipoCalculo: 1, litrosPorUnidad: '' });

      renderCostosAdicionales();

    };

  }



  function renderCostosAdicionales() {

    const container = document.getElementById('costos-adicionales-list');

    if (!container) return;

    container.innerHTML = costosAdicionales.map((c, i) => `

      <div class="costo-ad-row" data-idx="${i}">

        <div class="form-group" style="margin:0"><label>Concepto</label>

          <input type="text" class="cad-concepto" data-idx="${i}" value="${DXCleanUI.escapeAttr(c.concepto)}" placeholder="Ej. Envase, Etiqueta, Mano de obra"></div>

        <div class="form-group" style="margin:0"><label>Monto ($)</label>

          <input type="number" class="cad-monto" data-idx="${i}" step="0.0001" min="0" value="${c.monto}"></div>

        <div class="form-group" style="margin:0"><label>Modo</label>

          <select class="cad-tipo" data-idx="${i}">

            <option value="1" ${c.tipoCalculo === 1 ? 'selected' : ''}>Por litro elaborado</option>

            <option value="2" ${c.tipoCalculo === 2 ? 'selected' : ''}>Por lote de referencia</option>

            <option value="3" ${c.tipoCalculo === 3 ? 'selected' : ''}>Por unidad (envase)</option>

          </select></div>

        <div class="form-group" style="margin:0"><label>L/Lote unidad</label>

          <input type="number" class="cad-litros" data-idx="${i}" step="0.0001" min="0" value="${c.litrosPorUnidad}" placeholder="Solo si por unidad" title="Litros por envase o presentación"></div>

        <button type="button" class="btn btn--secondary btn--sm cad-del" data-idx="${i}" ${costosAdicionales.length <= 1 ? 'disabled' : ''}>✕</button>

      </div>`).join('');

    container.querySelectorAll('.cad-concepto').forEach(el => el.oninput = () => { costosAdicionales[+el.dataset.idx].concepto = el.value; });

    container.querySelectorAll('.cad-monto').forEach(el => el.oninput = () => { costosAdicionales[+el.dataset.idx].monto = parseFloat(el.value) || 0; });

    container.querySelectorAll('.cad-tipo').forEach(el => el.onchange = () => { costosAdicionales[+el.dataset.idx].tipoCalculo = parseInt(el.value, 10); });

    container.querySelectorAll('.cad-litros').forEach(el => el.oninput = () => { costosAdicionales[+el.dataset.idx].litrosPorUnidad = el.value; });

    container.querySelectorAll('.cad-del').forEach(el => el.onclick = () => { costosAdicionales.splice(+el.dataset.idx, 1); renderCostosAdicionales(); });

  }



  function mpNombre(id) {
    return materias.find(m => m.id === id)?.nombre || '';
  }

  function usedMpIds(excludeIdx = -1) {
    return new Set(
      ingredientes
        .map((ing, i) => (i !== excludeIdx && ing.materiaPrimaId > 0 ? ing.materiaPrimaId : 0))
        .filter(Boolean)
    );
  }

  function cantidadHint(ing, ref) {
    return ing.materiaPrimaId > 0 && ing.porcentaje
      ? DXCleanFormulaCalc.formatCantidad(ing.porcentaje, ref)
      : '—';
  }

  async function refreshMaterias() {
    materias = await DXCleanApi.getMateriasPrimas();
  }

  function updateIngredientRow(idx, syncInput = true) {
    const row = document.querySelector(`.ingredient-row[data-idx="${idx}"]`);
    if (!row) return;
    const ing = ingredientes[idx];
    if (syncInput) {
      const input = row.querySelector('.mp-ac__input');
      if (input) input.value = mpNombre(ing.materiaPrimaId);
    }
    const hint = row.querySelector('.ing-cantidad-hint');
    if (hint) hint.textContent = cantidadHint(ing, getProductoRef());
    row.classList.toggle('ingredient-row--empty', !ing.materiaPrimaId);
    const ac = row.querySelector('.mp-ac');
    if (ac) {
      ac.classList.toggle('mp-ac--empty', !ing.materiaPrimaId);
      if (ing.materiaPrimaId) ac.classList.remove('mp-ac--draft');
    }
  }

  function mpItemsForRow(rowIdx, query) {
    const used = usedMpIds(rowIdx);
    const q = query.trim().toLowerCase();
    return materias
      .filter(m => {
        if (used.has(m.id) && m.id !== ingredientes[rowIdx].materiaPrimaId) return false;
        return !q || m.nombre.toLowerCase().includes(q);
      })
      .map(m => ({
        id: m.id,
        label: m.nombre,
        meta: `${DXCleanUI.fmtPlant(m.stockActualKg)} Kg en stock`
      }));
  }

  function bindIngredientAutocompletes(container) {
    container.querySelectorAll('.mp-ac').forEach(root => {
      const idx = +root.dataset.idx;
      const input = root.querySelector('.mp-ac__input');
      const menu = root.querySelector('.mp-ac__menu');

      DXCleanUI.attachAutocomplete({
        root,
        input,
        menu,
        getItems: (q) => mpItemsForRow(idx, q),
        getCreateSuggestion: (q) => {
          const t = q.trim();
          if (!t) return null;
          if (materias.some(m => m.nombre.toLowerCase() === t.toLowerCase())) return null;
          return { label: `+ Crear «${t}»`, hint: 'Registrar en inventario y usar aquí' };
        },
        getDisplayValue: () => mpNombre(ingredientes[idx].materiaPrimaId),
        onDraft: () => {
          ingredientes[idx].materiaPrimaId = 0;
          updateIngredientRow(idx, false);
          validarSuma();
        },
        onSelect: (item) => {
          ingredientes[idx].materiaPrimaId = item.id;
          root.classList.remove('mp-ac--empty', 'mp-ac--draft');
          updateIngredientRow(idx);
          validarSuma();
        },
        onCreateRequest: (q) => openCreateMateriaPrima(idx, q)
      });
    });
  }

  function openCreateMateriaPrima(forRowIdx, prefillNombre = '') {
    DXCleanUI.openDialog({
      title: 'Nueva materia prima',
      bodyHtml: `<form id="mp-inline-form" class="form-compact">
        <div class="form-group">
          <label for="mp-inline-nombre">Nombre *</label>
          <input type="text" id="mp-inline-nombre" required autocomplete="off" value="${DXCleanUI.escapeAttr(prefillNombre)}">
        </div>
        <div class="form-group">
          <label for="mp-inline-stock">Stock inicial (Kg)</label>
          <input type="number" id="mp-inline-stock" step="0.0001" min="0" value="0">
        </div>
        <details class="form-compact__secondary">
          <summary>Opciones</summary>
          <div class="form-group" style="margin-top:0.75rem">
            <label for="mp-inline-costo">Costo/Kg ($)</label>
            <input type="number" id="mp-inline-costo" step="0.0001" min="0" value="0">
          </div>
          <div class="form-group">
            <label for="mp-inline-minimo">${DXCleanLabels.stockMinimo} (Kg)</label>
            <input type="number" id="mp-inline-minimo" step="0.0001" min="0" value="0">
          </div>
        </details>
        <p class="hint">Quedará disponible de inmediato en el catálogo de ingredientes.</p>
      </form>`,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-dialog-close>Cancelar</button>
        <button type="button" class="btn btn--primary" id="mp-inline-save">Registrar y seleccionar</button>`
    });

    document.getElementById('mp-inline-nombre').focus();
    document.getElementById('mp-inline-save').onclick = () => saveInlineMateria(forRowIdx);
  }

  async function saveInlineMateria(forRowIdx) {
    const nombre = document.getElementById('mp-inline-nombre').value.trim();
    if (!nombre) {
      DXCleanUI.toast('Escriba el nombre de la materia prima.', 'warning');
      return;
    }
    if (materias.some(m => m.nombre.toLowerCase() === nombre.toLowerCase())) {
      DXCleanUI.toast('Ya existe una materia prima con ese nombre. Selecciónela del catálogo.', 'warning');
      return;
    }

    const btn = document.getElementById('mp-inline-save');
    DXCleanUI.setLoading(btn, true);
    try {
      const created = await DXCleanApi.createMateriaPrima({
        nombre,
        costoPorKg: parseFloat(document.getElementById('mp-inline-costo').value) || 0,
        puntoReorden: parseFloat(document.getElementById('mp-inline-minimo').value) || 0,
        stockInicialKg: parseFloat(document.getElementById('mp-inline-stock').value) || 0
      });
      await refreshMaterias();
      DXCleanUI.closeDialog();
      DXCleanUI.toast(`«${nombre}» registrada en inventario.`, 'success');

      if (forRowIdx != null && ingredientes[forRowIdx]) {
        ingredientes[forRowIdx].materiaPrimaId = created.id;
      } else {
        const emptyIdx = ingredientes.findIndex(i => !i.materiaPrimaId);
        if (emptyIdx >= 0) {
          ingredientes[emptyIdx].materiaPrimaId = created.id;
        } else {
          ingredientes.push({ materiaPrimaId: created.id, porcentaje: 0 });
        }
      }
      renderIngredientes();
      validarSuma();
      const focusIdx = forRowIdx ?? ingredientes.findIndex(i => i.materiaPrimaId === created.id);
      if (focusIdx >= 0) {
        setTimeout(() => document.querySelector(`.ingredient-row[data-idx="${focusIdx}"] .ing-pct`)?.focus(), 50);
      }
      if (forRowIdx != null) {
        setTimeout(() => {
          const input = document.querySelector(`.ingredient-row[data-idx="${forRowIdx}"] .mp-ac__input`);
          input?.focus();
        }, 50);
      }
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
    } finally {
      DXCleanUI.setLoading(btn, false);
    }
  }

  function renderIngredientes() {

    const container = document.getElementById('ingredientes-list');

    if (!container) return;

    const ref = getProductoRef();

    const rows = ingredientes.map((ing, i) => {
      const nombre = mpNombre(ing.materiaPrimaId);
      const cant = cantidadHint(ing, ref);
      const empty = !ing.materiaPrimaId;
      return `<div class="ingredient-row ${empty ? 'ingredient-row--empty' : ''}" data-idx="${i}">
        <span class="ingredient-row__num" aria-hidden="true">${i + 1}</span>
        <div class="mp-ac ${empty ? 'mp-ac--empty' : ''}" data-idx="${i}">
          <input type="text" class="mp-ac__input" placeholder="Buscar en inventario…" value="${nombre ? DXCleanUI.escapeAttr(nombre) : ''}" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-label="Materia prima ${i + 1}">
          <div class="mp-ac__menu" hidden role="listbox"></div>
        </div>
        <input type="number" class="ing-pct" data-idx="${i}" step="0.0001" min="0" value="${ing.porcentaje}" aria-label="Porcentaje ingrediente ${i + 1}">
        <div class="ing-cantidad-hint">${cant}</div>
        <button type="button" class="btn btn--secondary btn--sm ing-del" data-idx="${i}" title="Quitar" ${ingredientes.length <= 1 ? 'disabled' : ''}>✕</button>
      </div>`;
    }).join('');

    container.innerHTML = `
      <div class="ingredient-table">
        <div class="ingredient-table__head">
          <span>#</span>
          <span>Materia prima</span>
          <span>%</span>
          <span>Cantidad ref.</span>
          <span></span>
        </div>
        ${rows}
      </div>`;

    bindIngredientAutocompletes(container);

    container.querySelectorAll('.ing-pct').forEach(el => {
      el.oninput = () => {
        const idx = +el.dataset.idx;
        ingredientes[idx].porcentaje = parseFloat(el.value) || 0;
        const row = el.closest('.ingredient-row');
        row.querySelector('.ing-cantidad-hint').textContent = cantidadHint(ingredientes[idx], getProductoRef());
        validarSuma();
      };
    });

    container.querySelectorAll('.ing-del').forEach(el => el.onclick = () => {

      ingredientes.splice(+el.dataset.idx, 1);

      renderIngredientes();

    });

    validarSuma();

  }



  function renderProcedimientos() {

    const container = document.getElementById('procedimientos-list');

    if (!container) return;

    container.innerHTML = procedimientos.map((p, i) => `

      <div class="procedure-row" data-idx="${i}">

        <div class="form-group" style="margin:0"><label>#</label><input type="number" class="proc-paso" data-idx="${i}" min="1" value="${p.paso}"></div>

        <div class="form-group" style="margin:0"><label>Proceso</label><input type="text" class="proc-proceso" data-idx="${i}" value="${DXCleanUI.escapeAttr(p.proceso)}"></div>

        <div class="form-group" style="margin:0"><label>Instrucción</label><input type="text" class="proc-inst" data-idx="${i}" value="${DXCleanUI.escapeAttr(p.instruccion)}"></div>

        <button type="button" class="btn btn--secondary btn--sm proc-del" data-idx="${i}" ${procedimientos.length <= 1 ? 'disabled' : ''}>✕</button>

      </div>`).join('');

    container.querySelectorAll('.proc-paso').forEach(el => el.oninput = () => { procedimientos[+el.dataset.idx].paso = parseInt(el.value, 10) || 1; });

    container.querySelectorAll('.proc-proceso').forEach(el => el.oninput = () => { procedimientos[+el.dataset.idx].proceso = el.value; });

    container.querySelectorAll('.proc-inst').forEach(el => el.oninput = () => { procedimientos[+el.dataset.idx].instruccion = el.value; });

    container.querySelectorAll('.proc-del').forEach(el => el.onclick = () => { procedimientos.splice(+el.dataset.idx, 1); renderProcedimientos(); });

  }



  function renderPrecios() {

    const container = document.getElementById('precios-list');

    if (!container) return;

    container.innerHTML = precios.map((p, i) => `

      <div class="precio-row" data-idx="${i}">

        <div class="form-group" style="margin:0"><label>Concepto</label><input type="text" class="pre-concepto" data-idx="${i}" value="${DXCleanUI.escapeAttr(p.concepto)}"></div>

        <div class="form-group" style="margin:0"><label>Costo</label><input type="number" class="pre-costo" data-idx="${i}" step="0.01" value="${p.costoReferencia}"></div>

        <div class="form-group" style="margin:0"><label>Min</label><input type="number" class="pre-min" data-idx="${i}" step="0.01" value="${p.precioMin}"></div>

        <div class="form-group" style="margin:0"><label>Max</label><input type="number" class="pre-max" data-idx="${i}" step="0.01" value="${p.precioMax}"></div>

        <button type="button" class="btn btn--secondary btn--sm pre-del" data-idx="${i}" ${precios.length <= 1 ? 'disabled' : ''}>✕</button>

      </div>`).join('');

    bindPrecio('.pre-concepto', 'concepto');

    bindPrecio('.pre-costo', 'costoReferencia', true);

    bindPrecio('.pre-min', 'precioMin', true);

    bindPrecio('.pre-max', 'precioMax', true);

    container.querySelectorAll('.pre-del').forEach(el => el.onclick = () => { precios.splice(+el.dataset.idx, 1); renderPrecios(); });

    function bindPrecio(sel, field, num) {

      container.querySelectorAll(sel).forEach(el => el.oninput = () => {

        precios[+el.dataset.idx][field] = num ? (el.value === '' ? '' : parseFloat(el.value)) : el.value;

      });

    }

  }



  async function validarSuma() {

    const meter = document.getElementById('percent-meter-bar');

    if (!meter) return;

    const validos = ingredientes.filter(i => i.materiaPrimaId > 0);

    if (!validos.length) { meter.className = 'percent-meter percent-meter--bad'; meter.textContent = 'Suma: 0%'; return; }

    try {

      validation = await DXCleanApi.validarFormula(validos.map(i => ({ materiaPrimaId: i.materiaPrimaId, porcentaje: i.porcentaje })));

      meter.className = `percent-meter ${validation.esValida ? 'percent-meter--ok' : 'percent-meter--bad'}`;

      meter.textContent = validation.esValida

        ? `✓ ${DXCleanUI.fmt(validation.sumaActual)}%`

        : `${DXCleanUI.fmt(validation.sumaActual)}% (faltan ${DXCleanUI.fmt(Math.abs(validation.diferencia))}%)`;

    } catch { meter.className = 'percent-meter percent-meter--bad'; }

  }



  function buildPayload() {

    const validos = ingredientes.filter(i => i.materiaPrimaId > 0);

    const procs = procedimientos.filter(p => p.proceso.trim() || p.instruccion.trim())

      .map(p => ({ paso: p.paso, proceso: p.proceso.trim(), instruccion: p.instruccion.trim() }));

    const precs = precios.filter(p => p.concepto.trim()).map(p => ({

      concepto: p.concepto.trim(),

      costoReferencia: numOrNull(p.costoReferencia),

      precioMin: numOrNull(p.precioMin),

      precioMax: numOrNull(p.precioMax),

      precioPromedio: numOrNull(p.precioMin),

      margenPct: null, margenTexto: null, preciosVenta: null

    }));

    return {

      nombre: document.getElementById('prod-nombre').value.trim(),

      descripcion: valOrNull('prod-desc'),

      enfoque: valOrNull('prod-enfoque'),

      caracteristicas: null,

      usoRecomendado: valOrNull('prod-uso'),

      densidadTeorica: parseFloat(document.getElementById('prod-densidad').value),

      volumenReferenciaLitros: parseFloat(document.getElementById('prod-volumen').value) || 1,

      loteReferenciaLitros: null,

      costos: {

        costoTotalFormula: numOrNull(document.getElementById('costo-total')?.value),

        costoProduccionProv1: null, costoProduccionProv2: null, costoProduccionProv3: null,

        costoFinalProv1: null, costoFinalProv2: null, costoFinalProv3: null,

        adicionales: null,

        margenObjetivoPct: numOrNull(document.getElementById('margen-obj')?.value),

        costosAdicionales: costosAdicionales.filter(c => c.concepto.trim()).map((c, i) => ({

          concepto: c.concepto.trim(),

          monto: parseFloat(c.monto) || 0,

          tipoCalculo: c.tipoCalculo || 1,

          litrosPorUnidad: c.litrosPorUnidad === '' ? null : parseFloat(c.litrosPorUnidad),

          orden: i + 1

        }))

      },

      ingredientes: validos.map(i => ({ materiaPrimaId: i.materiaPrimaId, porcentaje: i.porcentaje })),

      procedimientos: procs.length ? procs : null,

      preciosPresentacion: precs.length ? precs : null

    };

  }



  async function guardar() {

    const sinMp = ingredientes.filter(i => !i.materiaPrimaId);
    if (sinMp.length) {
      DXCleanUI.toast('Seleccione una materia prima del catálogo en cada ingrediente.', 'warning');
      DXCleanApp.scrollToEl('sec-ingredientes');
      return;
    }

    const ids = ingredientes.map(i => i.materiaPrimaId);
    if (new Set(ids).size !== ids.length) {
      DXCleanUI.toast('No repita la misma materia prima en la fórmula.', 'warning');
      DXCleanApp.scrollToEl('sec-ingredientes');
      return;
    }

    if (!validation?.esValida) {

      DXCleanUI.toast('Los ingredientes deben sumar 100%.', 'warning');

      DXCleanApp.scrollToEl('sec-ingredientes');

      return;

    }

    const btn = document.getElementById('btn-save-formula');

    DXCleanUI.setLoading(btn, true);

    try {

      const payload = buildPayload();

      if (editId) {

        await DXCleanApi.updateProducto(editId, payload);

        DXCleanUI.toast('Fórmula actualizada.', 'success');

      } else {

        const created = await DXCleanApi.createProducto(payload);

        editId = created?.id ?? null;

        DXCleanUI.toast('Fórmula creada.', 'success');

      }

      await cargar();

      const updated = editId ? productosCache.find(x => x.id === editId) : null;

      if (updated) openDetail(updated, 'view');

      else DXCleanUI.closeDrawer();

    } catch (e) {

      DXCleanUI.toast(e.message, 'error');

    } finally {

      DXCleanUI.setLoading(btn, false);

    }

  }



  async function eliminar(p) {

    try {

      await DXCleanApi.deleteProducto(p.id);

      DXCleanUI.toast('Fórmula eliminada.', 'success');

      DXCleanUI.closeDrawer();

      await cargar();

    } catch (e) {

      DXCleanUI.toast(e.message, 'error');

    }

  }



  function renderDetalleHtml(p) {

    const ing = p.ingredientes.map((i, n) => `<tr>

      <td>${n + 1}</td>

      <td>${DXCleanUI.escapeHtml(i.materiaPrimaNombre)}</td>

      <td class="nowrap">${DXCleanUI.fmt(i.porcentaje)}%</td>

      <td class="nowrap">${DXCleanUI.fmt(DXCleanFormulaCalc.cantidadG(i.porcentaje, p), 2)} g</td>

      <td class="nowrap">${DXCleanUI.fmt(DXCleanFormulaCalc.cantidadMl(i.porcentaje, p), 2)} ml</td>

    </tr>`).join('');

    const totalG = DXCleanFormulaCalc.refMassG(p);

    const totalMl = DXCleanFormulaCalc.refVolumeMl(p);

    const proc = p.procedimientos.length

      ? `<table class="data-table"><thead><tr><th>#</th><th>Proceso</th><th>Instrucción</th></tr></thead><tbody>

        ${p.procedimientos.map(x => `<tr><td>${x.paso}</td><td>${DXCleanUI.escapeHtml(x.proceso)}</td><td>${DXCleanUI.escapeHtml(x.instruccion)}</td></tr>`).join('')}

        </tbody></table>` : '<p class="detail-text">Sin procedimientos.</p>';

    const pre = p.preciosPresentacion.length

      ? `<table class="data-table"><thead><tr><th>Concepto</th><th>Costo</th><th>Precio</th></tr></thead><tbody>

        ${p.preciosPresentacion.map(x => `<tr><td>${DXCleanUI.escapeHtml(x.concepto)}</td><td>${x.costoReferencia != null ? '$'+DXCleanUI.fmt(x.costoReferencia) : '—'}</td>

        <td>${x.precioMin != null ? '$'+DXCleanUI.fmt(x.precioMin) : '—'}</td></tr>`).join('')}</tbody></table>`

      : '<p class="detail-text">Sin precios.</p>';

    return `

      <div class="ref-banner"><strong>Lote de referencia:</strong> ${DXCleanFormulaCalc.refLabel(p)}</div>

      <div class="detail-block"><p><strong>Densidad:</strong> ${DXCleanUI.fmt(p.densidadTeorica)} Kg/L · <strong>Σ:</strong> ${DXCleanUI.fmt(p.sumaPorcentajes)}%</p></div>

      ${block('Descripción', p.descripcion)}${block('Enfoque', p.enfoque)}${block('Uso', p.usoRecomendado)}

      <div class="detail-block"><h4>Ingredientes</h4>

        <div class="catalog__table-wrap" style="max-height:280px">

        <table class="data-table"><thead><tr><th>#</th><th>Materia prima</th><th>%</th><th>g</th><th>ml</th></tr></thead>

        <tbody>${ing}

        <tr style="font-weight:600;background:#f8fafc"><td>Total</td><td>${DXCleanUI.fmt(p.sumaPorcentajes)}%</td><td>${DXCleanUI.fmt(totalG, 2)} g</td><td>${DXCleanUI.fmt(totalMl, 0)} ml</td></tr>

        </tbody></table></div>

      </div>

      <div class="detail-block"><h4>Fabricación</h4>${proc}</div>

      <div class="detail-block"><h4>Precios</h4>${pre}</div>`;

  }



  function block(title, val) {

    return val ? `<div class="detail-block"><h4>${title}</h4><p class="detail-text">${DXCleanUI.escapeHtml(val)}</p></div>` : '';

  }



  function valOrNull(id) { const v = document.getElementById(id)?.value?.trim(); return v || null; }

  function numOrNull(v) { if (v === '' || v == null) return null; const n = parseFloat(v); return Number.isFinite(n) ? n : null; }

});

