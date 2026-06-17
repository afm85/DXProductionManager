namespace DXClean.ProductionManager.Domain.Entities;

public class MateriaPrima
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public decimal CostoPorKg { get; set; }
    public decimal StockActualKg { get; set; }
    public decimal PuntoReorden { get; set; }
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

    public bool RequiereReabastecimiento => StockActualKg < PuntoReorden;

    public ICollection<FormulaDetalle> FormulaDetalles { get; set; } = [];
    public ICollection<LoteIngrediente> LoteIngredientes { get; set; } = [];
}
