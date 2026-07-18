using DXClean.ProductionManager.Domain.Entities;
using DXClean.ProductionManager.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace DXClean.ProductionManager.Infrastructure.Persistence;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{
    public DbSet<MateriaPrima> MateriasPrimas => Set<MateriaPrima>();
    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<FormulaDetalle> FormulaDetalles => Set<FormulaDetalle>();
    public DbSet<ProcedimientoFabricacion> ProcedimientosFabricacion => Set<ProcedimientoFabricacion>();
    public DbSet<ProductoPrecioPresentacion> ProductoPreciosPresentacion => Set<ProductoPrecioPresentacion>();
    public DbSet<ProductoCostoAdicional> ProductoCostosAdicionales => Set<ProductoCostoAdicional>();
    public DbSet<Lote> Lotes => Set<Lote>();
    public DbSet<LoteIngrediente> LoteIngredientes => Set<LoteIngrediente>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        ConfigureMateriaPrima(modelBuilder);
        ConfigureProducto(modelBuilder);
        ConfigureFormulaDetalle(modelBuilder);
        ConfigureProcedimiento(modelBuilder);
        ConfigurePrecioPresentacion(modelBuilder);
        ConfigureCostoAdicional(modelBuilder);
        ConfigureLote(modelBuilder);
        ConfigureLoteIngrediente(modelBuilder);
    }

    private static void ConfigureMateriaPrima(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<MateriaPrima>(entity =>
        {
            entity.ToTable("materias_primas");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Nombre).HasColumnName("nombre").HasMaxLength(200).IsRequired();
            entity.HasIndex(e => e.Nombre).IsUnique();
            entity.Property(e => e.CostoPorKg).HasColumnName("costo_por_kg").HasColumnType("numeric(18,4)");
            entity.Property(e => e.StockActualKg).HasColumnName("stock_actual_kg").HasColumnType("numeric(18,4)");
            entity.Property(e => e.PuntoReorden).HasColumnName("punto_reorden").HasColumnType("numeric(18,4)");
            entity.Property(e => e.FechaCreacion).HasColumnName("fecha_creacion");
        });
    }

    private static void ConfigureProducto(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Producto>(entity =>
        {
            entity.ToTable("productos");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Nombre).HasColumnName("nombre").HasMaxLength(200).IsRequired();
            entity.HasIndex(e => e.Nombre).IsUnique();
            entity.Property(e => e.Descripcion).HasColumnName("descripcion").HasMaxLength(500);
            entity.Property(e => e.Enfoque).HasColumnName("enfoque");
            entity.Property(e => e.Caracteristicas).HasColumnName("caracteristicas");
            entity.Property(e => e.UsoRecomendado).HasColumnName("uso_recomendado");
            entity.Property(e => e.DensidadTeorica).HasColumnName("densidad_teorica").HasColumnType("numeric(18,4)");
            entity.Property(e => e.VolumenReferenciaLitros).HasColumnName("volumen_referencia_litros").HasColumnType("numeric(18,4)");
            entity.Property(e => e.LoteReferenciaLitros).HasColumnName("lote_referencia_litros").HasColumnType("numeric(18,4)");
            entity.Property(e => e.CostoTotalFormula).HasColumnName("costo_total_formula").HasColumnType("numeric(18,4)");
            entity.Property(e => e.CostoProduccionProv1).HasColumnName("costo_produccion_prov1").HasColumnType("numeric(18,4)");
            entity.Property(e => e.CostoProduccionProv2).HasColumnName("costo_produccion_prov2").HasColumnType("numeric(18,4)");
            entity.Property(e => e.CostoProduccionProv3).HasColumnName("costo_produccion_prov3").HasColumnType("numeric(18,4)");
            entity.Property(e => e.CostoFinalProv1).HasColumnName("costo_final_prov1").HasColumnType("numeric(18,4)");
            entity.Property(e => e.CostoFinalProv2).HasColumnName("costo_final_prov2").HasColumnType("numeric(18,4)");
            entity.Property(e => e.CostoFinalProv3).HasColumnName("costo_final_prov3").HasColumnType("numeric(18,4)");
            entity.Property(e => e.Adicionales).HasColumnName("adicionales").HasColumnType("numeric(18,4)");
            entity.Property(e => e.MargenObjetivoPct).HasColumnName("margen_objetivo_pct").HasColumnType("numeric(18,4)");
            entity.Property(e => e.Estado).HasColumnName("estado").HasConversion<int>();
            entity.Property(e => e.FechaCreacion).HasColumnName("fecha_creacion");
        });
    }

    private static void ConfigureFormulaDetalle(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<FormulaDetalle>(entity =>
        {
            entity.ToTable("formula_detalles");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ProductoId).HasColumnName("producto_id");
            entity.Property(e => e.MateriaPrimaId).HasColumnName("materia_prima_id");
            entity.Property(e => e.Porcentaje).HasColumnName("porcentaje").HasColumnType("numeric(18,4)");
            entity.HasIndex(e => new { e.ProductoId, e.MateriaPrimaId }).IsUnique();

            entity.HasOne(e => e.Producto)
                .WithMany(p => p.FormulaDetalles)
                .HasForeignKey(e => e.ProductoId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.MateriaPrima)
                .WithMany(m => m.FormulaDetalles)
                .HasForeignKey(e => e.MateriaPrimaId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void ConfigureProcedimiento(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ProcedimientoFabricacion>(entity =>
        {
            entity.ToTable("procedimientos_fabricacion");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ProductoId).HasColumnName("producto_id");
            entity.Property(e => e.Paso).HasColumnName("paso");
            entity.Property(e => e.Proceso).HasColumnName("proceso").HasMaxLength(200).IsRequired();
            entity.Property(e => e.Instruccion).HasColumnName("instruccion").IsRequired();
            entity.HasIndex(e => new { e.ProductoId, e.Paso }).IsUnique();

            entity.HasOne(e => e.Producto)
                .WithMany(p => p.Procedimientos)
                .HasForeignKey(e => e.ProductoId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigurePrecioPresentacion(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ProductoPrecioPresentacion>(entity =>
        {
            entity.ToTable("producto_precios_presentacion");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ProductoId).HasColumnName("producto_id");
            entity.Property(e => e.Concepto).HasColumnName("concepto").HasMaxLength(300).IsRequired();
            entity.Property(e => e.CostoReferencia).HasColumnName("costo_referencia").HasColumnType("numeric(18,4)");
            entity.Property(e => e.PrecioMin).HasColumnName("precio_min").HasColumnType("numeric(18,4)");
            entity.Property(e => e.PrecioMax).HasColumnName("precio_max").HasColumnType("numeric(18,4)");
            entity.Property(e => e.PrecioPromedio).HasColumnName("precio_promedio").HasColumnType("numeric(18,4)");
            entity.Property(e => e.MargenPct).HasColumnName("margen_pct").HasColumnType("numeric(18,4)");
            entity.Property(e => e.MargenTexto).HasColumnName("margen_texto").HasMaxLength(100);
            entity.Property(e => e.PreciosVentaJson).HasColumnName("precios_venta_json");

            entity.HasOne(e => e.Producto)
                .WithMany(p => p.PreciosPresentacion)
                .HasForeignKey(e => e.ProductoId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigureCostoAdicional(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ProductoCostoAdicional>(entity =>
        {
            entity.ToTable("producto_costos_adicionales");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ProductoId).HasColumnName("producto_id");
            entity.Property(e => e.Concepto).HasColumnName("concepto").HasMaxLength(200).IsRequired();
            entity.Property(e => e.Monto).HasColumnName("monto").HasColumnType("numeric(18,4)");
            entity.Property(e => e.TipoCalculo).HasColumnName("tipo_calculo").HasConversion<int>();
            entity.Property(e => e.LitrosPorUnidad).HasColumnName("litros_por_unidad").HasColumnType("numeric(18,4)");
            entity.Property(e => e.Orden).HasColumnName("orden");

            entity.HasOne(e => e.Producto)
                .WithMany(p => p.CostosAdicionales)
                .HasForeignKey(e => e.ProductoId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigureLote(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Lote>(entity =>
        {
            entity.ToTable("lotes");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CodigoLote).HasColumnName("codigo_lote").HasMaxLength(50).IsRequired();
            entity.HasIndex(e => e.CodigoLote).IsUnique();
            entity.Property(e => e.ProductoId).HasColumnName("producto_id");
            entity.Property(e => e.LitrosDeseados).HasColumnName("litros_deseados").HasColumnType("numeric(18,4)");
            entity.Property(e => e.MasaTotalKg).HasColumnName("masa_total_kg").HasColumnType("numeric(18,4)");
            entity.Property(e => e.Estado).HasColumnName("estado").HasConversion<int>();
            entity.Property(e => e.PHEfectivo).HasColumnName("ph_efectivo").HasColumnType("numeric(18,4)");
            entity.Property(e => e.DensidadEfectiva).HasColumnName("densidad_efectiva").HasColumnType("numeric(18,4)");
            entity.Property(e => e.FechaCreacion).HasColumnName("fecha_creacion");
            entity.Property(e => e.FechaCierre).HasColumnName("fecha_cierre");

            entity.HasOne(e => e.Producto)
                .WithMany(p => p.Lotes)
                .HasForeignKey(e => e.ProductoId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void ConfigureLoteIngrediente(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<LoteIngrediente>(entity =>
        {
            entity.ToTable("lote_ingredientes");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LoteId).HasColumnName("lote_id");
            entity.Property(e => e.MateriaPrimaId).HasColumnName("materia_prima_id");
            entity.Property(e => e.KilosRequeridos).HasColumnName("kilos_requeridos").HasColumnType("numeric(18,4)");
            entity.Property(e => e.KilosConsumidos).HasColumnName("kilos_consumidos").HasColumnType("numeric(18,4)");

            entity.HasOne(e => e.Lote)
                .WithMany(l => l.Ingredientes)
                .HasForeignKey(e => e.LoteId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.MateriaPrima)
                .WithMany(m => m.LoteIngredientes)
                .HasForeignKey(e => e.MateriaPrimaId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
