using DXClean.ProductionManager.Domain.Entities;
using DXClean.ProductionManager.Domain.Enums;
using DXClean.ProductionManager.Domain.Services;

namespace DXClean.ProductionManager.Domain.Tests;

public class CostoElaboracionCalculatorTests
{
    [Fact]
    public void CalcularCostoAdicional_PorLitro_EscalaConVolumen()
    {
        var linea = new ProductoCostoAdicional
        {
            Concepto = "Mano de obra",
            Monto = 2.5m,
            TipoCalculo = TipoCostoAdicional.PorLitroElaborado
        };
        var costo100 = CostoElaboracionCalculator.CalcularCostoAdicionalLinea(linea, 100m, 1m);
        var costo50 = CostoElaboracionCalculator.CalcularCostoAdicionalLinea(linea, 50m, 1m);
        Assert.Equal(250m, costo100);
        Assert.Equal(125m, costo50);
    }

    [Fact]
    public void CalcularCostoAdicional_PorUnidad_UsaLitrosPorPresentacion()
    {
        var linea = new ProductoCostoAdicional
        {
            Concepto = "Envase 1L",
            Monto = 3m,
            TipoCalculo = TipoCostoAdicional.PorUnidadPresentacion,
            LitrosPorUnidad = 1m
        };
        Assert.Equal(30m, CostoElaboracionCalculator.CalcularCostoAdicionalLinea(linea, 10m, 1m));
        Assert.Equal(33m, CostoElaboracionCalculator.CalcularCostoAdicionalLinea(linea, 11m, 1m));
    }

    [Fact]
    public void CalcularCostoUnitario_DivideEntreVolumen()
    {
        Assert.Equal(15m, CostoElaboracionCalculator.CalcularCostoUnitarioPorLitro(150m, 10m));
    }

    [Fact]
    public void FormatearCantidadMateriaPrima_UsaGramosSiMenorA1Kg()
    {
        var (cant, unidad) = CostoElaboracionCalculator.FormatearCantidadMateriaPrima(0.85m);
        Assert.Equal(UnidadRequisicion.Gramo, unidad);
        Assert.Equal(850m, cant);
    }
}
