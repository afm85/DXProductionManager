using System.Text.Json;
using System.Text.Json.Serialization;
using DXClean.ProductionManager.Domain.Entities;
using DXClean.ProductionManager.Domain.Enums;
using DXClean.ProductionManager.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace DXClean.ProductionManager.Infrastructure.Seeding;

public static class FormulaSeedExtensions
{
    public static async Task SeedFormulasFromJsonAsync(this IServiceProvider services, CancellationToken ct = default)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<FormulaSeedRunner>>();
        var productoCount = await db.Productos.CountAsync(ct);
        const int expectedProducts = 15;

        if (productoCount >= expectedProducts)
        {
            logger.LogInformation("Formulaciones del Excel ya cargadas ({Count} productos).", productoCount);
            return;
        }

        if (productoCount > 0)
        {
            logger.LogWarning("Detectados {Count} productos (seed incompleto). Recargando formulaciones del Excel.", productoCount);
            await db.Database.ExecuteSqlRawAsync("""
                TRUNCATE TABLE lote_ingredientes, lotes, formula_detalles,
                procedimientos_fabricacion, producto_precios_presentacion, productos
                RESTART IDENTITY CASCADE;
                """, ct);
            await db.Database.ExecuteSqlRawAsync("TRUNCATE TABLE materias_primas RESTART IDENTITY CASCADE;", ct);
        }

        var seedPath = ResolveSeedPath();
        if (!File.Exists(seedPath))
        {
            logger.LogWarning("No se encontró {SeedPath}; omitiendo seed.", seedPath);
            return;
        }

        var json = await File.ReadAllTextAsync(seedPath, ct);
        var payload = JsonSerializer.Deserialize<SeedPayload>(json, JsonOptions)
            ?? throw new InvalidOperationException("seed_formulas.json inválido.");

        var mpByName = new Dictionary<string, MateriaPrima>(StringComparer.OrdinalIgnoreCase);
        foreach (var mp in payload.MateriasPrimas)
        {
            var entity = new MateriaPrima
            {
                Nombre = mp.Nombre.Trim(),
                CostoPorKg = mp.CostoPorKg,
                StockActualKg = mp.StockInicialKg,
                PuntoReorden = mp.PuntoReorden,
                FechaCreacion = DateTime.UtcNow
            };
            db.MateriasPrimas.Add(entity);
            mpByName[entity.Nombre] = entity;
        }
        await db.SaveChangesAsync(ct);

        foreach (var p in payload.Productos)
        {
            var producto = new Producto
            {
                Nombre = p.Nombre.Trim(),
                Descripcion = NullIfEmpty(p.Descripcion),
                Enfoque = NullIfEmpty(p.Enfoque),
                Caracteristicas = NullIfEmpty(p.Caracteristicas),
                UsoRecomendado = NullIfEmpty(p.UsoRecomendado),
                DensidadTeorica = p.DensidadTeorica,
                VolumenReferenciaLitros = p.VolumenReferenciaLitros,
                LoteReferenciaLitros = p.LoteReferenciaLitros,
                CostoTotalFormula = p.CostoTotalFormula,
                CostoProduccionProv1 = p.CostoProduccion?.Proveedor1,
                CostoProduccionProv2 = p.CostoProduccion?.Proveedor2,
                CostoProduccionProv3 = p.CostoProduccion?.Proveedor3,
                CostoFinalProv1 = p.CostoFinal?.Proveedor1,
                CostoFinalProv2 = p.CostoFinal?.Proveedor2,
                CostoFinalProv3 = p.CostoFinal?.Proveedor3,
                Adicionales = p.Adicionales,
                MargenObjetivoPct = p.MargenObjetivoPct,
                Estado = EstadoFormula.Activa,
                FechaCreacion = DateTime.UtcNow
            };

            foreach (var ing in p.Ingredientes)
            {
                var mp = await EnsureMateriaPrimaAsync(db, mpByName, ing, ct);
                producto.FormulaDetalles.Add(new FormulaDetalle
                {
                    MateriaPrimaId = mp.Id,
                    Porcentaje = ing.Porcentaje
                });
            }

            foreach (var proc in p.Procedimientos.OrderBy(x => x.Paso))
            {
                producto.Procedimientos.Add(new ProcedimientoFabricacion
                {
                    Paso = proc.Paso,
                    Proceso = proc.Proceso.Trim(),
                    Instruccion = proc.Instruccion.Trim()
                });
            }

            foreach (var precio in p.Precios)
            {
                producto.PreciosPresentacion.Add(new ProductoPrecioPresentacion
                {
                    Concepto = precio.Concepto.Trim(),
                    CostoReferencia = precio.CostoReferencia,
                    PrecioMin = precio.PrecioMin,
                    PrecioMax = precio.PrecioMax,
                    PrecioPromedio = precio.PrecioPromedio,
                    MargenPct = precio.MargenPct,
                    MargenTexto = NullIfEmpty(precio.MargenTexto),
                    PreciosVentaJson = precio.PreciosVenta is { Count: > 0 }
                        ? JsonSerializer.Serialize(precio.PreciosVenta, JsonOptions)
                        : null
                });
            }

            db.Productos.Add(producto);
        }

        await db.SaveChangesAsync(ct);
        logger.LogInformation(
            "Seed completado: {MpCount} materias primas, {ProdCount} productos.",
            payload.MateriasPrimas.Count,
            payload.Productos.Count);
    }

    private static async Task<MateriaPrima> EnsureMateriaPrimaAsync(
        ApplicationDbContext db,
        Dictionary<string, MateriaPrima> cache,
        SeedIngrediente ing,
        CancellationToken ct)
    {
        var name = ing.NombreMp.Trim();
        if (cache.TryGetValue(name, out var existing))
            return existing;

        var created = new MateriaPrima
        {
            Nombre = name,
            CostoPorKg = ing.PrecioUnitario ?? 0m,
            StockActualKg = 500m,
            PuntoReorden = 50m,
            FechaCreacion = DateTime.UtcNow
        };
        db.MateriasPrimas.Add(created);
        await db.SaveChangesAsync(ct);
        cache[name] = created;
        return created;
    }

    private static string? NullIfEmpty(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string ResolveSeedPath()
    {
        var candidates = new[]
        {
            Path.Combine(AppContext.BaseDirectory, "database", "seed_formulas.json"),
            Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "database", "seed_formulas.json"),
            Path.Combine(Directory.GetCurrentDirectory(), "database", "seed_formulas.json"),
            Path.Combine(Directory.GetCurrentDirectory(), "..", "database", "seed_formulas.json")
        };
        return candidates.Select(Path.GetFullPath).FirstOrDefault(File.Exists)
            ?? Path.GetFullPath(candidates[0]);
    }

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        NumberHandling = JsonNumberHandling.AllowReadingFromString
    };

    private sealed class SeedPayload
    {
        public List<SeedMateriaPrima> MateriasPrimas { get; set; } = [];
        public List<SeedProducto> Productos { get; set; } = [];
    }

    private sealed class SeedMateriaPrima
    {
        public string Nombre { get; set; } = string.Empty;
        public decimal CostoPorKg { get; set; }
        public decimal StockInicialKg { get; set; }
        public decimal PuntoReorden { get; set; }
    }

    private sealed class SeedProducto
    {
        public string Nombre { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
        public string? Enfoque { get; set; }
        public string? Caracteristicas { get; set; }
        public string? UsoRecomendado { get; set; }
        public decimal DensidadTeorica { get; set; } = 1.02m;
        public decimal VolumenReferenciaLitros { get; set; } = 1m;
        public decimal? LoteReferenciaLitros { get; set; }
        public decimal? CostoTotalFormula { get; set; }
        public SeedCostosProveedor? CostoProduccion { get; set; }
        public SeedCostosProveedor? CostoFinal { get; set; }
        public decimal? Adicionales { get; set; }
        public decimal? MargenObjetivoPct { get; set; }
        public List<SeedIngrediente> Ingredientes { get; set; } = [];
        public List<SeedProcedimiento> Procedimientos { get; set; } = [];
        public List<SeedPrecio> Precios { get; set; } = [];
    }

    private sealed class SeedCostosProveedor
    {
        public decimal? Proveedor1 { get; set; }
        public decimal? Proveedor2 { get; set; }
        public decimal? Proveedor3 { get; set; }
    }

    private sealed class SeedIngrediente
    {
        public string NombreMp { get; set; } = string.Empty;
        public decimal Porcentaje { get; set; }
        public decimal? PrecioUnitario { get; set; }
    }

    private sealed class SeedProcedimiento
    {
        public int Paso { get; set; }
        public string Proceso { get; set; } = string.Empty;
        public string Instruccion { get; set; } = string.Empty;
    }

    private sealed class SeedPrecio
    {
        public string Concepto { get; set; } = string.Empty;
        public decimal? CostoReferencia { get; set; }
        public decimal? PrecioMin { get; set; }
        public decimal? PrecioMax { get; set; }
        public decimal? PrecioPromedio { get; set; }
        public decimal? MargenPct { get; set; }
        public string? MargenTexto { get; set; }
        public List<decimal>? PreciosVenta { get; set; }
    }

    private sealed class FormulaSeedRunner;
}
