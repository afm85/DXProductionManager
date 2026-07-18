document.addEventListener('DOMContentLoaded', () => {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  const page = document.body.dataset.page || 'inicio';
  const allLinks = [
    { id: 'inicio', href: 'index.html', icon: '🏠', label: 'Inicio', desc: 'Cola de hoy' },
    { id: 'elaborar', href: 'elaborar.html', icon: '⚗️', label: 'Elaborar', desc: 'Guía por volumen' },
    { id: 'materias', href: 'materias-primas.html', icon: '📦', label: 'Inventario', desc: 'Stock MP' },
    { id: 'formulas', href: 'formulas.html', icon: '🧪', label: 'Fórmulas', desc: 'Recetas' },
    {
      id: 'lotes', href: 'lotes.html', icon: '⚖️', label: 'Lotes', desc: 'Trazabilidad',
      feature: 'loteControl'
    }
  ];

  const links = allLinks.filter(l => !l.feature || DXCleanFeatures.isEnabled(l.feature));

  const continueHtml = DXCleanFeatures.isEnabled('loteControl') && DXCleanApp.storageGet('lastLoteId')
    ? `<a href="${DXCleanApp.buildUrl('lotes.html', { lote: DXCleanApp.storageGet('lastLoteId') })}" class="sidebar__continue btn btn--warning btn--sm">↩ Continuar lote</a>`
    : '';

  sidebar.innerHTML = `
    <div class="brand">
      <div class="brand__logo">DXC</div>
      <div>
        <strong>DXClean</strong>
        <small>Producción v1.1 UX</small>
      </div>
    </div>
    ${continueHtml}
    <nav class="nav" aria-label="Menú principal">
      ${links.map(l => `
        <a href="${l.href}" class="nav__link ${page === l.id ? 'nav__link--active' : ''}">
          <span class="nav__icon">${l.icon}</span>
          <span class="nav__text">
            <span class="nav__label">${l.label}</span>
            <span class="nav__desc">${l.desc}</span>
          </span>
        </a>`).join('')}
    </nav>
    <div class="sidebar__help">
      <p><strong>Atajos</strong></p>
      <p><kbd>/</kbd> buscar · <kbd>N</kbd> nuevo · <kbd>E</kbd> editar · <kbd>Ctrl+↵</kbd> guardar · <kbd>P</kbd> imprimir</p>
    </div>`;

  DXCleanFeatures.applyDom(sidebar);

  const toggle = document.getElementById('menu-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => document.body.classList.toggle('sidebar-open'));
  }
});
