document.addEventListener('DOMContentLoaded', async () => {
  try {
    const [materias, productos, lotes] = await Promise.all([
      DXCleanApi.getMateriasPrimas(),
      DXCleanApi.getProductos(),
      DXCleanApi.getLotes()
    ]);

    const alertas = materias.filter(m => m.requiereReabastecimiento);
    const enProceso = lotes.filter(l => l.estado === 2);
    const planificados = lotes.filter(l => l.estado === 1);

    document.getElementById('stat-materias').textContent = materias.length;
    document.getElementById('stat-productos').textContent = productos.length;
    document.getElementById('stat-lotes').textContent = enProceso.length;

    if (alertas.length) {
      document.getElementById('stat-link-materias').href = 'materias-primas.html?stock=bajo';
    }

    const pendientes = [];
    planificados.forEach(l => {
      pendientes.push({
        icon: '📋',
        title: `${l.codigoLote} — ${l.productoNombre}`,
        desc: `${DXCleanUI.fmt(l.litrosDeseados)} L · listo para iniciar`,
        actions: [
          { label: 'Iniciar', href: `lotes.html?lote=${l.id}`, cls: 'btn--warning btn--sm' },
          { label: 'Imprimir', href: `lotes.html?lote=${l.id}&print=1`, cls: 'btn--ghost btn--sm' }
        ]
      });
    });
    enProceso.forEach(l => {
      pendientes.push({
        icon: '⚙️',
        title: `${l.codigoLote} — ${l.productoNombre}`,
        desc: `${DXCleanUI.fmt(l.litrosDeseados)} L · en producción, pendiente de cierre`,
        actions: [
          { label: 'Cerrar', href: `lotes.html?lote=${l.id}`, cls: 'btn--success btn--sm' }
        ]
      });
    });
    alertas.forEach(m => {
      const faltante = Math.max(0, m.puntoReorden - m.stockActualKg);
      const sugerido = Math.ceil(faltante + m.puntoReorden);
      pendientes.push({
        icon: '📦',
        title: m.nombre,
        desc: `Stock ${DXCleanUI.fmt(m.stockActualKg)} Kg · reorden ${DXCleanUI.fmt(m.puntoReorden)} Kg`,
        actions: [
          { label: `+${DXCleanUI.fmt(sugerido, 0)} Kg`, href: `materias-primas.html?ajustar=${m.id}&sugerido=${sugerido}`, cls: 'btn--warning btn--sm' }
        ]
      });
    });

    if (pendientes.length) {
      document.getElementById('pendientes-section').hidden = false;
      document.getElementById('pendientes-list').innerHTML = pendientes.map(p => `
        <div class="task-row">
          <span class="task-row__icon">${p.icon}</span>
          <div class="task-row__body">
            <strong>${DXCleanUI.escapeHtml(p.title)}</strong>
            <span class="cell-sub">${DXCleanUI.escapeHtml(p.desc)}</span>
          </div>
          <div class="task-row__actions">${p.actions.map(a =>
            `<a href="${a.href}" class="btn ${a.cls}">${DXCleanUI.escapeHtml(a.label)}</a>`
          ).join('')}</div>
        </div>`).join('');
    }

    if (alertas.length > 0) {
      document.getElementById('alertas-section').hidden = false;
      document.getElementById('alertas-list').innerHTML = alertas.map(m => {
        const sugerido = Math.ceil(Math.max(0, m.puntoReorden - m.stockActualKg) + m.puntoReorden);
        return `<div class="task-row">
          <span class="task-row__icon">⚠</span>
          <div class="task-row__body">
            <strong>${DXCleanUI.escapeHtml(m.nombre)}</strong>
            <span class="cell-sub">Stock ${DXCleanUI.fmt(m.stockActualKg)} Kg (reorden: ${DXCleanUI.fmt(m.puntoReorden)} Kg)</span>
          </div>
          <div class="task-row__actions">
            <a href="materias-primas.html?ajustar=${m.id}&sugerido=${sugerido}" class="btn btn--warning btn--sm">Ajustar stock</a>
          </div>
        </div>`;
      }).join('');
    }
  } catch (e) {
    DXCleanUI.toast('No se pudo conectar con el servidor. Verifique que la API esté activa.', 'error');
  }
});
