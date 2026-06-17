using DXClean.ProductionManager.Domain.Common;
using DXClean.ProductionManager.Domain.Entities;

namespace DXClean.ProductionManager.Domain.Services;

/// <summary>
/// BR-02: Valida suma de porcentajes = 100%.
/// BR-03: Calcula masa = litros × densidad teórica.
/// </summary>
public static class FormulaCalculator
{
    public static decimal CalcularMasaTotalKg(decimal litrosDeseados, decimal densidadTeorica)
        => Math.Round(litrosDeseados * densidadTeorica, DecimalPrecision.Scale);

    public static decimal CalcularKilosIngrediente(decimal masaTotalKg, decimal porcentaje)
        => Math.Round(masaTotalKg * porcentaje / 100m, DecimalPrecision.Scale);

    public static (bool EsValida, decimal SumaActual, decimal Diferencia) ValidarPorcentajes(
        IEnumerable<decimal> porcentajes)
    {
        var suma = Math.Round(porcentajes.Sum(), DecimalPrecision.Scale);
        var diferencia = Math.Round(DecimalPrecision.TargetPercentage - suma, DecimalPrecision.Scale);
        var esValida = Math.Abs(diferencia) <= DecimalPrecision.PercentageTolerance;
        return (esValida, suma, diferencia);
    }

    public static IReadOnlyList<(FormulaDetalle Detalle, decimal KilosRequeridos)> CalcularIngredientes(
        Producto producto,
        decimal litrosDeseados)
    {
        var masaTotal = CalcularMasaTotalKg(litrosDeseados, producto.DensidadTeorica);

        return producto.FormulaDetalles
            .Select(d => (Detalle: d, KilosRequeridos: CalcularKilosIngrediente(masaTotal, d.Porcentaje)))
            .ToList();
    }
}
