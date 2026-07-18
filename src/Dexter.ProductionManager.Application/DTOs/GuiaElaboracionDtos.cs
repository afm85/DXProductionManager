using DXClean.ProductionManager.Domain.Enums;

namespace DXClean.ProductionManager.Application.DTOs;

public record ProductoCostoAdicionalDto(
    int Id,
    string Concepto,
    decimal Monto,
    TipoCostoAdicional TipoCalculo,
    decimal? LitrosPorUnidad,
    int Orden);

public record ProductoCostoAdicionalRequest(
    string Concepto,
    decimal Monto,
    TipoCostoAdicional TipoCalculo,
    decimal? LitrosPorUnidad,
    int Orden);

public record GuiaIngredienteDto(
    int MateriaPrimaId,
    string MateriaPrimaNombre,
    decimal Porcentaje,
    decimal KilosRequeridos,
    decimal Gramos,
    decimal Mililitros,
    string UnidadRequisicion,
    decimal CantidadRequisicion,
    decimal? CostoIngrediente,
    bool CostoDisponible);

public record CostoAdicionalCalculadoDto(
    string Concepto,
    TipoCostoAdicional TipoCalculo,
    decimal MontoBase,
    decimal CostoCalculado);

public record CostoElaboracionDto(
    decimal CostoMateriasPrimas,
    decimal CostoAdicionales,
    decimal CostoTotal,
    decimal CostoUnitarioPorLitro,
    decimal CostoPorLitroReferencia,
    IReadOnlyList<CostoAdicionalCalculadoDto> LineasAdicionales);

public record GuiaElaboracionDto(
    int ProductoId,
    string ProductoNombre,
    string? Descripcion,
    string? Enfoque,
    string? UsoRecomendado,
    decimal VolumenLitros,
    decimal VolumenReferenciaLitros,
    decimal DensidadTeorica,
    decimal MasaTotalKg,
    decimal VolumenMl,
    IReadOnlyList<GuiaIngredienteDto> Ingredientes,
    IReadOnlyList<ProcedimientoFabricacionDto> Procedimientos,
    CostoElaboracionDto Costos);
