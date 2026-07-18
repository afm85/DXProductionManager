using DXClean.ProductionManager.Domain.Enums;

namespace DXClean.ProductionManager.Domain.Entities;

public class Producto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string? Descripcion { get; set; }
    public string? Enfoque { get; set; }
    public string? Caracteristicas { get; set; }
    public string? UsoRecomendado { get; set; }
    public decimal DensidadTeorica { get; set; }
    public decimal VolumenReferenciaLitros { get; set; } = 1m;
    public decimal? LoteReferenciaLitros { get; set; }
    public decimal? CostoTotalFormula { get; set; }
    public decimal? CostoProduccionProv1 { get; set; }
    public decimal? CostoProduccionProv2 { get; set; }
    public decimal? CostoProduccionProv3 { get; set; }
    public decimal? CostoFinalProv1 { get; set; }
    public decimal? CostoFinalProv2 { get; set; }
    public decimal? CostoFinalProv3 { get; set; }
    public decimal? Adicionales { get; set; }
    public decimal? MargenObjetivoPct { get; set; }
    public EstadoFormula Estado { get; set; } = EstadoFormula.Activa;
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

    public ICollection<FormulaDetalle> FormulaDetalles { get; set; } = [];
    public ICollection<ProcedimientoFabricacion> Procedimientos { get; set; } = [];
    public ICollection<ProductoPrecioPresentacion> PreciosPresentacion { get; set; } = [];
    public ICollection<ProductoCostoAdicional> CostosAdicionales { get; set; } = [];
    public ICollection<Lote> Lotes { get; set; } = [];
}
