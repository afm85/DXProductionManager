/** Operaciones inline compartidas (dashboard, lotes, inventario). */
const DXCleanOps = (() => {
  async function iniciarLote(l, onRefresh) {
    try {
      await DXCleanApi.iniciarLote(l.id);
      DXCleanApp.storageSet('lastLoteId', l.id);
      DXCleanUI.toastUndo(`Lote ${l.codigoLote} en producción.`, async () => {
        try {
          await DXCleanApi.deleteLote(l.id);
          await onRefresh?.();
        } catch (e) { DXCleanUI.toast(e.message, 'error'); }
      }, 8000);
      await onRefresh?.();
    } catch (e) { DXCleanUI.toast(e.message, 'error'); }
  }

  async function cerrarLote(l, ph, dens, onRefresh) {
    try {
      await DXCleanApi.cerrarLote(l.id, { phEfectivo: ph, densidadEfectiva: dens });
      DXCleanUI.toast(`Lote ${l.codigoLote} cerrado.`, 'success');
      await onRefresh?.();
      return true;
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
      return false;
    }
  }

  async function ajustarStock(materiaId, qty, onRefresh, motivo = null) {
    if (!qty) { DXCleanUI.toast('Indique cantidad.', 'warning'); return false; }
    try {
      const payload = { cantidadKg: qty };
      if (motivo) payload.motivo = motivo;
      await DXCleanApi.ajustarStock(materiaId, payload);
      DXCleanUI.toast('Stock actualizado.', 'success');
      await onRefresh?.();
      return true;
    } catch (e) {
      DXCleanUI.toast(e.message, 'error');
      return false;
    }
  }

  function sugeridoAjuste(m) {
    const faltante = Math.max(0, m.puntoReorden - m.stockActualKg);
    return Math.ceil(faltante + m.puntoReorden);
  }

  function priorityTasks(lotes, materias) {
    const tasks = [];
    const lotesEnabled = typeof DXCleanFeatures !== 'undefined' && DXCleanFeatures.isEnabled('loteControl');
    if (lotesEnabled) {
      lotes.filter(l => l.estado === 2).forEach(l => {
        tasks.push({
          priority: 1,
          type: 'cerrar',
          icon: '⚙️',
          title: `${l.codigoLote} — ${l.productoNombre}`,
          desc: `${DXCleanUI.fmtPlant(l.litrosDeseados)} L · pendiente de cierre`,
          lote: l
        });
      });
      lotes.filter(l => l.estado === 1).forEach(l => {
        tasks.push({
          priority: 2,
          type: 'planificado',
          icon: '📋',
          title: `${l.codigoLote} — ${l.productoNombre}`,
          desc: `${DXCleanUI.fmtPlant(l.litrosDeseados)} L · listo para iniciar`,
          lote: l
        });
      });
    }
    materias.filter(m => m.requiereReabastecimiento).forEach(m => {
      const sug = sugeridoAjuste(m);
      tasks.push({
        priority: 3,
        type: 'stock',
        icon: '📦',
        title: m.nombre,
        desc: `Stock ${DXCleanUI.fmtPlant(m.stockActualKg)} Kg · ${DXCleanLabels.stockMinimo.toLowerCase()} ${DXCleanUI.fmtPlant(m.puntoReorden)} Kg`,
        materia: m,
        sugerido: sug
      });
    });
    return tasks.sort((a, b) => a.priority - b.priority);
  }

  function bindTaskRow(container, onRefresh) {
    container.querySelectorAll('[data-op]').forEach(btn => {
      btn.onclick = async (ev) => {
        ev.preventDefault();
        const op = btn.dataset.op;
        const id = +btn.dataset.id;
        if (op === 'iniciar') {
          const l = { id, codigoLote: btn.dataset.codigo };
          await iniciarLote(l, onRefresh);
        } else if (op === 'print') {
          window.location.href = DXCleanApp.buildUrl('lotes.html', { lote: id, print: '1' });
        } else if (op === 'cerrar') {
          const row = btn.closest('.task-row');
          const ph = parseFloat(row.querySelector('[data-ph]')?.value || '7');
          const dens = parseFloat(row.querySelector('[data-dens]')?.value || '1.02');
          const l = { id, codigoLote: btn.dataset.codigo };
          if (await cerrarLote(l, ph, dens, onRefresh)) row.remove();
        } else if (op === 'ajustar') {
          const row = btn.closest('.task-row');
          const qty = parseFloat(row?.querySelector('[data-ajuste]')?.value || btn.dataset.qty);
          const materiaId = +btn.dataset.materia;
          if (await ajustarStock(materiaId, qty, onRefresh)) {
            btn.closest('.task-row')?.remove();
          }
        } else if (op === 'continuar') {
          window.location.href = DXCleanApp.buildUrl('lotes.html', { lote: id });
        }
      };
    });
  }

  function rowQuery(btn, sel) {
    return btn.closest('.task-row')?.querySelector(sel);
  }

  function renderTaskQueue(tasks, opts = {}) {
    if (!tasks.length) {
      return opts.emptyHtml || `<p class="hint">Sin pendientes urgentes. Todo al día.</p>`;
    }
    return tasks.map(t => {
      if (t.type === 'cerrar') {
        const dens = t.lote.densidadTeorica ?? 1.02;
        return `<div class="task-row task-row--urgent" data-task="cerrar">
          <span class="task-row__icon">${t.icon}</span>
          <div class="task-row__body">
            <strong>${DXCleanUI.escapeHtml(t.title)}</strong>
            <span class="cell-sub">${DXCleanUI.escapeHtml(t.desc)}</span>
            <div class="inline-fields inline-fields--compact task-row__inline">
              <div class="form-group"><label>pH</label><input type="number" data-ph step="0.01" value="7" class="input-touch"></div>
              <div class="form-group"><label>Dens.</label><input type="number" data-dens step="0.0001" value="${dens}" class="input-touch" title="Kg/L"></div>
            </div>
          </div>
          <div class="task-row__actions">
            <button type="button" class="btn btn--success btn--sm btn-touch" data-op="cerrar" data-id="${t.lote.id}" data-codigo="${DXCleanUI.escapeAttr(t.lote.codigoLote)}">✓ Cerrar</button>
          </div>
        </div>`;
      }
      if (t.type === 'planificado') {
        return `<div class="task-row" data-task="planificado">
          <span class="task-row__icon">${t.icon}</span>
          <div class="task-row__body">
            <strong>${DXCleanUI.escapeHtml(t.title)}</strong>
            <span class="cell-sub">${DXCleanUI.escapeHtml(t.desc)} · doble clic en fila imprime</span>
          </div>
          <div class="task-row__actions">
            <button type="button" class="btn btn--warning btn--sm btn-touch" data-op="iniciar" data-id="${t.lote.id}" data-codigo="${DXCleanUI.escapeAttr(t.lote.codigoLote)}">▶ Iniciar</button>
            <button type="button" class="btn btn--ghost btn--sm btn-touch" data-op="print" data-id="${t.lote.id}">🖨</button>
          </div>
        </div>`;
      }
      if (t.type === 'stock') {
        return `<div class="task-row row-alert" data-task="stock">
          <span class="task-row__icon">${t.icon}</span>
          <div class="task-row__body">
            <strong>${DXCleanUI.escapeHtml(t.title)}</strong>
            <span class="cell-sub">${DXCleanUI.escapeHtml(t.desc)}</span>
          </div>
          <div class="task-row__actions">
            <input type="number" data-ajuste class="input-touch input-touch--narrow" value="${t.sugerido}" step="1" title="Kg a ingresar">
            <button type="button" class="btn btn--warning btn--sm btn-touch" data-op="ajustar" data-materia="${t.materia.id}" data-qty="${t.sugerido}">Aplicar</button>
          </div>
        </div>`;
      }
      return '';
    }).join('');
  }

  return {
    iniciarLote, cerrarLote, ajustarStock, sugeridoAjuste, priorityTasks,
    bindTaskRow, renderTaskQueue
  };
})();
