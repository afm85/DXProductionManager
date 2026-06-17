/** Configuración de la API según el entorno de ejecución. */
(function () {
  const { hostname, port, protocol } = window.location;

  // Docker/nginx: mismo origen, proxy /api/ → backend
  if (port === '5173' || (port === '8080' && hostname !== 'localhost')) {
    window.DXCLEAN_CONFIG = { apiBase: '' };
    return;
  }

  // Desarrollo local: frontend en otro puerto, API en 8080
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    window.DXCLEAN_CONFIG = { apiBase: `${protocol}//${hostname}:8080/` };
    return;
  }

  window.DXCLEAN_CONFIG = { apiBase: '' };
})();
