const DXCleanApi = (() => {
  const base = () => (window.DXCLEAN_CONFIG?.apiBase ?? '').replace(/\/?$/, '/');

  async function request(path, options = {}) {
    const url = `${base()}api/${path.replace(/^\//, '')}`;
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options
    });

    if (!res.ok) {
      let message = `Error ${res.status}`;
      try {
        const body = await res.json();
        if (body.errors) {
          const first = Object.values(body.errors).flat()[0];
          if (first) message = first;
        } else {
          message = body.error || body.title || message;
        }
      } catch { /* ignore */ }
      throw new Error(message);
    }

    if (res.status === 204) return null;
    return res.json();
  }

  return {
    getMateriasPrimas: () => request('materiasprimas'),
    createMateriaPrima: (data) => request('materiasprimas', { method: 'POST', body: JSON.stringify(data) }),
    updateMateriaPrima: (id, data) => request(`materiasprimas/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    ajustarStock: (id, data) => request(`materiasprimas/${id}/ajustar-stock`, { method: 'POST', body: JSON.stringify(data) }),
    deleteMateriaPrima: (id) => request(`materiasprimas/${id}`, { method: 'DELETE' }),

    getProductos: () => request('productos'),
    getProducto: (id) => request(`productos/${id}`),
    createProducto: (data) => request('productos', { method: 'POST', body: JSON.stringify(data) }),
    updateProducto: (id, data) => request(`productos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteProducto: (id) => request(`productos/${id}`, { method: 'DELETE' }),
    validarFormula: (ingredientes) => request('productos/validar-formula', { method: 'POST', body: JSON.stringify(ingredientes) }),
    getGuiaElaboracion: (id, litros) => request(`productos/${id}/guia-elaboracion?volumenLitros=${litros}`),

    getLotes: () => request('lotes'),
    getLote: (id) => request(`lotes/${id}`),
    createLote: (data) => request('lotes', { method: 'POST', body: JSON.stringify(data) }),
    deleteLote: (id) => request(`lotes/${id}`, { method: 'DELETE' }),
    iniciarLote: (id) => request(`lotes/${id}/iniciar`, { method: 'POST' }),
    cerrarLote: (id, data) => request(`lotes/${id}/cerrar`, { method: 'POST', body: JSON.stringify(data) }),
    getHojaRuta: (id) => request(`lotes/${id}/hoja-ruta`),
    validarStock: (productoId, litros) => request(`lotes/validar-stock?productoId=${productoId}&litrosDeseados=${litros}`)
  };
})();
