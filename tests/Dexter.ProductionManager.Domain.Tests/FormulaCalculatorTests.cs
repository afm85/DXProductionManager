using DXClean.ProductionManager.Domain.Common;
using DXClean.ProductionManager.Domain.Services;

namespace DXClean.ProductionManager.Domain.Tests;

public class FormulaCalculatorTests
{
    [Fact]
    public void CalcularMasaTotalKg_AplicaBR03_LitrosPorDensidad()
    {
        var masa = FormulaCalculator.CalcularMasaTotalKg(100m, 1.0200m);
        Assert.Equal(102.0000m, masa);
    }

    [Fact]
    public void ValidarPorcentajes_BR02_AceptaSumaExacta100()
    {
        var (esValida, suma, diferencia) = FormulaCalculator.ValidarPorcentajes(
            [85.0000m, 10.0000m, 3.5000m, 1.5000m]);

        Assert.True(esValida);
        Assert.Equal(100.0000m, suma);
        Assert.Equal(0.0000m, diferencia);
    }

    [Fact]
    public void ValidarPorcentajes_BR02_RechazaSumaDistinta100()
    {
        var (esValida, suma, _) = FormulaCalculator.ValidarPorcentajes([50m, 40m]);

        Assert.False(esValida);
        Assert.Equal(90.0000m, suma);
    }

    [Fact]
    public void CalcularKilosIngrediente_UsaCuatroDecimales()
    {
        var kilos = FormulaCalculator.CalcularKilosIngrediente(102.0000m, 10.0000m);
        Assert.Equal(10.2000m, kilos);
    }
}
