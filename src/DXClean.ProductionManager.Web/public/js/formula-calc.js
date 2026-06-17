/** Cálculos de cantidad por lote de referencia (1 L = 1000 ml de producto terminado). */
const DXCleanFormulaCalc = (() => {
  const ML_POR_LITRO = 1000;

  function refVolumeMl(producto) {
    return (producto?.volumenReferenciaLitros ?? 1) * ML_POR_LITRO;
  }

  function refMassG(producto) {
    const vol = producto?.volumenReferenciaLitros ?? 1;
    const dens = producto?.densidadTeorica ?? 1.02;
    return vol * dens * ML_POR_LITRO;
  }

  function cantidadMl(porcentaje, producto) {
    return (porcentaje / 100) * refVolumeMl(producto);
  }

  function cantidadG(porcentaje, producto) {
    return (porcentaje / 100) * refMassG(producto);
  }

  function refLabel(producto) {
    const vol = producto?.volumenReferenciaLitros ?? 1;
    const ml = refVolumeMl(producto);
    const g = refMassG(producto);
    return `${vol} L (${DXCleanUI.fmt(ml, 0)} ml) · masa ref. ${DXCleanUI.fmt(g, 2)} g`;
  }

  function formatCantidad(porcentaje, producto, dec = 2) {
    const g = cantidadG(porcentaje, producto);
    const ml = cantidadMl(porcentaje, producto);
    return `${DXCleanUI.fmt(g, dec)} g · ${DXCleanUI.fmt(ml, dec)} ml`;
  }

  function formatPctCantidad(porcentaje, producto, dec = 2) {
    return `${DXCleanUI.fmt(porcentaje)}% · ${formatCantidad(porcentaje, producto, dec)}`;
  }

  return {
    ML_POR_LITRO,
    refVolumeMl,
    refMassG,
    cantidadMl,
    cantidadG,
    refLabel,
    formatCantidad,
    formatPctCantidad
  };
})();
