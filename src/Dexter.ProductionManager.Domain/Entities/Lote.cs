using DXClean.ProductionManager.Domain.Enums;

namespace DXClean.ProductionManager.Domain.Entities;

public class Lote
{
    public int Id { get; set; }
    public string CodigoLote { get; set; } = string.Empty;
    public int ProductoId { get; set; }
    public decimal LitrosDeseados { get; set; }
    public decimal MasaTotalKg { get; set; }
    public EstadoLote Estado { get; set; } = EstadoLote.Planificado;
    public decimal? PHEfectivo { get; set; }
    public decimal? DensidadEfectiva { get; set; }
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
    public DateTime? FechaCierre { get; set; }

    public Producto Producto { get; set; } = null!;
    public ICollection<LoteIngrediente> Ingredientes { get; set; } = [];

    public bool EstaCerrado => Estado == EstadoLote.Finalizado;
}
