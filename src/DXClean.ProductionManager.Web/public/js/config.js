/** Configuración de la API y feature flags por defecto (versión Free). */
(function () {
  const { hostname, port, protocol } = window.location;

  const DEFAULT_FEATURES = {
    loteControl: false,
    pedidoProduccion: false,
    requisicionProveedor: false,
    exportRequisicion: false
  };

  let apiBase = '';

  // Docker/nginx: mismo origen, proxy /api/ → backend
  if (port === '5173' || (port === '8080' && hostname !== 'localhost')) {
    apiBase = '';
  } else if (hostname === 'localhost' || hostname === '127.0.0.1') {
    // Desarrollo local: frontend en otro puerto, API en 8080
    apiBase = `${protocol}//${hostname}:8080/`;
  }

  window.DXCLEAN_CONFIG = {
    apiBase,
    features: DEFAULT_FEATURES
  };
})();
