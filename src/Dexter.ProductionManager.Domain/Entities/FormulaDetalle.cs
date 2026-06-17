namespace DXClean.ProductionManager.Domain.Entities;

public class FormulaDetalle
{
    public int Id { get; set; }
    public int ProductoId { get; set; }
    public int MateriaPrimaId { get; set; }
    public decimal Porcentaje { get; set; }

    public Producto Producto { get; set; } = null!;
    public MateriaPrima MateriaPrima { get; set; } = null!;
}
