namespace DXClean.ProductionManager.Domain.Entities;

public class LoteIngrediente
{
    public int Id { get; set; }
    public int LoteId { get; set; }
    public int MateriaPrimaId { get; set; }
    public decimal KilosRequeridos { get; set; }
    public decimal? KilosConsumidos { get; set; }

    public Lote Lote { get; set; } = null!;
    public MateriaPrima MateriaPrima { get; set; } = null!;
}
