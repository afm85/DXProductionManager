using DXClean.ProductionManager.Domain.Enums;

namespace DXClean.ProductionManager.Domain.Entities;

/// <summary>
/// Costo de elaboración que no es materia prima (envase, etiqueta, mano de obra, energía, etc.).
/// </summary>
public class ProductoCostoAdicional
{
    public int Id { get; set; }
    public int ProductoId { get; set; }
    public string Concepto { get; set; } = string.Empty;
    public decimal Monto { get; set; }
    public TipoCostoAdicional TipoCalculo { get; set; } = TipoCostoAdicional.PorLitroElaborado;
    /// <summary>Litros por unidad de presentación cuando TipoCalculo = PorUnidadPresentacion.</summary>
    public decimal? LitrosPorUnidad { get; set; }
    public int Orden { get; set; }

    public Producto Producto { get; set; } = null!;
}
