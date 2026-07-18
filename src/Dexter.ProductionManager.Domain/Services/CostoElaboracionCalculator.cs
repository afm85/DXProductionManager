using DXClean.ProductionManager.Domain.Common;
using DXClean.ProductionManager.Domain.Entities;
using DXClean.ProductionManager.Domain.Enums;

namespace DXClean.ProductionManager.Domain.Services;

/// <summary>
/// Costo total de elaboración: materias primas + insumos adicionales → costo unitario ($/L).
/// </summary>
public static class CostoElaboracionCalculator
{
    public static decimal CalcularCostoMateriasPrimas(
        Producto producto,
        decimal volumenLitros,
        IReadOnlyDictionary<int, decimal> costoPorKgPorMateria)
    {
        var ingredientes = FormulaCalculator.CalcularIngredientes(producto, volumenLitros);
        decimal total = 0m;
        foreach (var (detalle, kilos) in ingredientes)
        {
            if (costoPorKgPorMateria.TryGetValue(detalle.MateriaPrimaId, out var costoKg) && costoKg > 0)
                total += kilos * costoKg;
        }
        return Math.Round(total, DecimalPrecision.Scale);
    }

    public static decimal CalcularCostoAdicionalLinea(
        ProductoCostoAdicional linea,
        decimal volumenLitros,
        decimal volumenReferenciaLitros)
    {
        var volRef = volumenReferenciaLitros > 0 ? volumenReferenciaLitros : 1m;
        return linea.TipoCalculo switch
        {
            TipoCostoAdicional.PorLitroElaborado =>
                Math.Round(linea.Monto * volumenLitros, DecimalPrecision.Scale),
            TipoCostoAdicional.PorLoteReferencia =>
                Math.Round(linea.Monto * (volumenLitros / volRef), DecimalPrecision.Scale),
            TipoCostoAdicional.PorUnidadPresentacion => CalcularPorUnidad(linea, volumenLitros),
            _ => 0m
        };
    }

    public static decimal CalcularCostosAdicionales(
        IEnumerable<ProductoCostoAdicional> lineas,
        decimal volumenLitros,
        decimal volumenReferenciaLitros)
    {
        return Math.Round(lineas.Sum(l =>
            CalcularCostoAdicionalLinea(l, volumenLitros, volumenReferenciaLitros)), DecimalPrecision.Scale);
    }

    public static decimal CalcularCostoTotal(
        decimal costoMateriasPrimas,
        decimal costosAdicionales)
        => Math.Round(costoMateriasPrimas + costosAdicionales, DecimalPrecision.Scale);

    public static decimal CalcularCostoUnitarioPorLitro(decimal costoTotal, decimal volumenLitros)
    {
        if (volumenLitros <= 0) return 0m;
        return Math.Round(costoTotal / volumenLitros, DecimalPrecision.Scale);
    }

    /// <summary>Normaliza el costo total al equivalente por 1 L de producto terminado.</summary>
    public static decimal CalcularCostoPorLitroReferencia(
        decimal costoTotal,
        decimal volumenLitros)
        => CalcularCostoUnitarioPorLitro(costoTotal, volumenLitros);

    public static (decimal Cantidad, UnidadRequisicion Unidad) FormatearCantidadMateriaPrima(decimal kilos)
    {
        if (kilos >= 1m)
            return (Math.Round(kilos, DecimalPrecision.Scale), UnidadRequisicion.Kilogramo);
        var gramos = Math.Round(kilos * 1000m, DecimalPrecision.Scale);
        return (gramos, UnidadRequisicion.Gramo);
    }

    public static string EtiquetaUnidad(UnidadRequisicion unidad) => unidad switch
    {
        UnidadRequisicion.Kilogramo => "Kg",
        UnidadRequisicion.Gramo => "g",
        UnidadRequisicion.Litro => "L",
        UnidadRequisicion.Mililitro => "ml",
        UnidadRequisicion.Pieza => "pza",
        UnidadRequisicion.Unidad => "ud",
        _ => "—"
    };

    private static decimal CalcularPorUnidad(ProductoCostoAdicional linea, decimal volumenLitros)
    {
        var litrosPorUnidad = linea.LitrosPorUnidad ?? 1m;
        if (litrosPorUnidad <= 0) litrosPorUnidad = 1m;
        var unidades = Math.Ceiling(volumenLitros / litrosPorUnidad);
        return Math.Round(linea.Monto * unidades, DecimalPrecision.Scale);
    }
}
