namespace DXClean.ProductionManager.Domain.Entities;

public class ProductoPrecioPresentacion
{
    public int Id { get; set; }
    public int ProductoId { get; set; }
    public string Concepto { get; set; } = string.Empty;
    public decimal? CostoReferencia { get; set; }
    public decimal? PrecioMin { get; set; }
    public decimal? PrecioMax { get; set; }
    public decimal? PrecioPromedio { get; set; }
    public decimal? MargenPct { get; set; }
    public string? MargenTexto { get; set; }
    /// <summary>Precios por nivel de margen (JSON serializado), p. ej. Detercon.</summary>
    public string? PreciosVentaJson { get; set; }

    public Producto Producto { get; set; } = null!;
}
