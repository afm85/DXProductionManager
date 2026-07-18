using DXClean.ProductionManager.Domain.Enums;

namespace DXClean.ProductionManager.Application.DTOs;

public record FormulaIngredienteDto(
    int MateriaPrimaId,
    string MateriaPrimaNombre,
    decimal Porcentaje);

public record ProcedimientoFabricacionDto(
    int Paso,
    string Proceso,
    string Instruccion);

public record ProductoPrecioPresentacionDto(
    int Id,
    string Concepto,
    decimal? CostoReferencia,
    decimal? PrecioMin,
    decimal? PrecioMax,
    decimal? PrecioPromedio,
    decimal? MargenPct,
    string? MargenTexto,
    IReadOnlyList<decimal>? PreciosVenta);

public record ProductoCostosDto(
    decimal? CostoTotalFormula,
    decimal? CostoProduccionProv1,
    decimal? CostoProduccionProv2,
    decimal? CostoProduccionProv3,
    decimal? CostoFinalProv1,
    decimal? CostoFinalProv2,
    decimal? CostoFinalProv3,
    decimal? Adicionales,
    decimal? MargenObjetivoPct,
    IReadOnlyList<ProductoCostoAdicionalDto> CostosAdicionales);

public record ProductoDto(
    int Id,
    string Nombre,
    string? Descripcion,
    string? Enfoque,
    string? Caracteristicas,
    string? UsoRecomendado,
    decimal DensidadTeorica,
    decimal VolumenReferenciaLitros,
    decimal? LoteReferenciaLitros,
    ProductoCostosDto Costos,
    EstadoFormula Estado,
    IReadOnlyList<FormulaIngredienteDto> Ingredientes,
    IReadOnlyList<ProcedimientoFabricacionDto> Procedimientos,
    IReadOnlyList<ProductoPrecioPresentacionDto> PreciosPresentacion,
    decimal SumaPorcentajes);

public record ProcedimientoFabricacionRequest(
    int Paso,
    string Proceso,
    string Instruccion);

public record ProductoPrecioPresentacionRequest(
    string Concepto,
    decimal? CostoReferencia,
    decimal? PrecioMin,
    decimal? PrecioMax,
    decimal? PrecioPromedio,
    decimal? MargenPct,
    string? MargenTexto,
    IReadOnlyList<decimal>? PreciosVenta);

public record ProductoCostosRequest(
    decimal? CostoTotalFormula,
    decimal? CostoProduccionProv1,
    decimal? CostoProduccionProv2,
    decimal? CostoProduccionProv3,
    decimal? CostoFinalProv1,
    decimal? CostoFinalProv2,
    decimal? CostoFinalProv3,
    decimal? Adicionales,
    decimal? MargenObjetivoPct,
    IReadOnlyList<ProductoCostoAdicionalRequest>? CostosAdicionales);

public record CreateProductoRequest(
    string Nombre,
    string? Descripcion,
    string? Enfoque,
    string? Caracteristicas,
    string? UsoRecomendado,
    decimal DensidadTeorica,
    decimal VolumenReferenciaLitros,
    decimal? LoteReferenciaLitros,
    ProductoCostosRequest? Costos,
    IReadOnlyList<FormulaIngredienteRequest> Ingredientes,
    IReadOnlyList<ProcedimientoFabricacionRequest>? Procedimientos,
    IReadOnlyList<ProductoPrecioPresentacionRequest>? PreciosPresentacion);

public record UpdateProductoRequest(
    string Nombre,
    string? Descripcion,
    string? Enfoque,
    string? Caracteristicas,
    string? UsoRecomendado,
    decimal DensidadTeorica,
    decimal VolumenReferenciaLitros,
    decimal? LoteReferenciaLitros,
    ProductoCostosRequest? Costos,
    IReadOnlyList<FormulaIngredienteRequest> Ingredientes,
    IReadOnlyList<ProcedimientoFabricacionRequest>? Procedimientos,
    IReadOnlyList<ProductoPrecioPresentacionRequest>? PreciosPresentacion);

public record FormulaIngredienteRequest(int MateriaPrimaId, decimal Porcentaje);

public record FormulaValidationResult(
    bool EsValida,
    decimal SumaActual,
    decimal Diferencia);
