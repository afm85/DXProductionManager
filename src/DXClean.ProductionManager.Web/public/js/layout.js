document.addEventListener('DOMContentLoaded', () => {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  const page = document.body.dataset.page || 'inicio';
  const links = [
    { id: 'inicio', href: 'index.html', icon: '🏠', label: 'Inicio', desc: 'Panel y guía' },
    { id: 'materias', href: 'materias-primas.html', icon: '📦', label: 'Inventario', desc: 'Materias primas' },
    { id: 'formulas', href: 'formulas.html', icon: '🧪', label: 'Fórmulas', desc: 'Recetas de producto' },
    { id: 'lotes', href: 'lotes.html', icon: '⚖️', label: 'Producción', desc: 'Pesaje y lotes' }
  ];

  sidebar.innerHTML = `
    <div class="brand">
      <div class="brand__logo">DXC</div>
      <div>
        <strong>DXClean</strong>
        <small>Producción v1.0</small>
      </div>
    </div>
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
      <p><kbd>/</kbd> buscar · <kbd>N</kbd> nuevo · <kbd>E</kbd> editar · <kbd>Ctrl+↵</kbd> guardar</p>
    </div>`;

  const toggle = document.getElementById('menu-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => document.body.classList.toggle('sidebar-open'));
  }
});
