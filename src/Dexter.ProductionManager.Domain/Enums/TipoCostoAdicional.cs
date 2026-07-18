namespace DXClean.ProductionManager.Domain.Enums;

/// <summary>
/// Modo de escalado de un costo que no proviene de materia prima (envase, mano de obra, etiqueta, etc.).
/// </summary>
public enum TipoCostoAdicional
{
    /// <summary>Monto × litros elaborados (ej. mano de obra $/L).</summary>
    PorLitroElaborado = 1,

    /// <summary>Monto definido para el lote de referencia, escalado por (V / vol. ref.).</summary>
    PorLoteReferencia = 2,

    /// <summary>Monto × unidades enteras; unidades = ceil(V / litros por unidad).</summary>
    PorUnidadPresentacion = 3
}
