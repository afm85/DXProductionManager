namespace DXClean.ProductionManager.Domain.Entities;

public class ProcedimientoFabricacion
{
    public int Id { get; set; }
    public int ProductoId { get; set; }
    public int Paso { get; set; }
    public string Proceso { get; set; } = string.Empty;
    public string Instruccion { get; set; } = string.Empty;

    public Producto Producto { get; set; } = null!;
}
