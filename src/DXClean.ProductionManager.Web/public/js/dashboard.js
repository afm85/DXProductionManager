document.addEventListener('DOMContentLoaded', async () => {
  const queueEl = document.getElementById('task-queue');
  const contextualEl = document.getElementById('contextual-actions');
  const loteControl = DXCleanFeatures.isEnabled('loteControl');

  DXCleanFeatures.applyDom(document);

  try {
    const materiasPromise = DXCleanApi.getMateriasPrimas();
    const productosPromise = DXCleanApi.getProductos();
    const lotesPromise = loteControl ? DXCleanApi.getLotes() : Promise.resolve([]);

    const [materias, productos, lotes] = await Promise.all([
      materiasPromise, productosPromise, lotesPromise
    ]);

    const enProceso = lotes.filter(l => l.estado === 2);
    const alertas = materias.filter(m => m.requiereReabastecimiento);
    const tasks = DXCleanOps.priorityTasks(loteControl ? lotes : [], materias);

    document.getElementById('stat-materias').textContent = materias.length;
    document.getElementById('stat-productos').textContent = productos.length;

    const statsGrid = document.getElementById('stats-grid');
    if (!loteControl) {
      statsGrid?.classList.remove('grid-3');
      statsGrid?.classList.add('grid-2');
    } else {
      document.getElementById('stat-lotes').textContent = enProceso.length;
      document.getElementById('stat-link-lotes').querySelector('.stat-card__label').innerHTML = enProceso.length
        ? `En proceso <span class="stat-card__hint">${enProceso.length} activo${enProceso.length !== 1 ? 's' : ''}</span>`
        : 'Lotes en proceso';
    }

    const statMaterias = document.getElementById('stat-link-materias');
    statMaterias.href = alertas.length ? 'materias-primas.html?stock=bajo' : 'materias-primas.html';
    statMaterias.querySelector('.stat-card__label').innerHTML = alertas.length
      ? `Materias primas <span class="stat-card__hint">${alertas.length} bajo stock</span>`
      : 'Materias primas';

    if (tasks.length) {
      document.getElementById('queue-section').hidden = false;
      queueEl.innerHTML = DXCleanOps.renderTaskQueue(tasks);
      DXCleanOps.bindTaskRow(queueEl, refreshDashboard);
    }

    if (contextualEl) {
      const lastProdId = DXCleanApp.storageGet('lastProductoId');
      const prod = productos.find(p => p.id === lastProdId) || productos[0];
      if (prod) {
        contextualEl.innerHTML = `
          <a href="${DXCleanApp.buildUrl('elaborar.html', { formula: prod.id, litros: DXCleanApp.storageGet('lastElaborarLitros', prod.volumenReferenciaLitros || 1) })}" class="workflow-card workflow-card--compact workflow-card--primary">
            <span class="workflow-card__step">⚗️</span>
            <h3>Elaborar ${DXCleanUI.escapeHtml(prod.nombre)}</h3>
            <p>Guía de fabricación por volumen</p>
          </a>
          <a href="materias-primas.html?nuevo=1" class="workflow-card workflow-card--compact">
            <span class="workflow-card__step">+</span>
            <h3>Nueva materia prima</h3>
            <p>Registro rápido de insumo</p>
          </a>`;
      }
    }

    DXCleanApp.showPageTip('inicio', 'Cola unificada: complete acciones aquí sin cambiar de página.');
  } catch (e) {
    DXCleanUI.toast('No se pudo conectar con el servidor. Verifique que la API esté activa.', 'error');
  }

  async function refreshDashboard() {
    window.location.reload();
  }
});
