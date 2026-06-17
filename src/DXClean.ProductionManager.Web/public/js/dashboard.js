document.addEventListener('DOMContentLoaded', async () => {
  const queueEl = document.getElementById('task-queue');
  const statsSection = document.getElementById('stats-grid');
  const contextualEl = document.getElementById('contextual-actions');

  try {
    const [materias, productos, lotes] = await Promise.all([
      DXCleanApi.getMateriasPrimas(),
      DXCleanApi.getProductos(),
      DXCleanApi.getLotes()
    ]);

    const enProceso = lotes.filter(l => l.estado === 2);
    const planificados = lotes.filter(l => l.estado === 1);
    const alertas = materias.filter(m => m.requiereReabastecimiento);
    const tasks = DXCleanOps.priorityTasks(lotes, materias);

    document.getElementById('stat-materias').textContent = materias.length;
    document.getElementById('stat-productos').textContent = productos.length;
    document.getElementById('stat-lotes').textContent = enProceso.length;

    const statMaterias = document.getElementById('stat-link-materias');
    statMaterias.href = alertas.length ? 'materias-primas.html?stock=bajo' : 'materias-primas.html';
    statMaterias.querySelector('.stat-card__label').innerHTML = alertas.length
      ? `Materias primas <span class="stat-card__hint">${alertas.length} bajo stock</span>`
      : 'Materias primas';

    document.getElementById('stat-link-lotes').querySelector('.stat-card__label').innerHTML = enProceso.length
      ? `En proceso <span class="stat-card__hint">${enProceso.length} activo${enProceso.length !== 1 ? 's' : ''}</span>`
      : 'Lotes en proceso';

    if (tasks.length) {
      document.getElementById('queue-section').hidden = false;
      queueEl.innerHTML = DXCleanOps.renderTaskQueue(tasks);
      DXCleanOps.bindTaskRow(queueEl, refreshDashboard);
    }

    if (contextualEl) {
      const topProduct = productos[0];
      const lastProdId = DXCleanApp.storageGet('lastProductoId');
      const prod = productos.find(p => p.id === lastProdId) || topProduct;
      if (prod) {
        contextualEl.innerHTML = `
          <a href="${DXCleanApp.buildUrl('lotes.html', { crear: prod.id, litros: DXCleanApp.storageGet('lastLitros', 100) })}" class="workflow-card workflow-card--compact">
            <span class="workflow-card__step">⚖</span>
            <h3>Producir ${DXCleanUI.escapeHtml(prod.nombre)}</h3>
            <p>Último volumen: ${DXCleanUI.fmtPlant(DXCleanApp.storageGet('lastLitros', 100))} L</p>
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
