using DXClean.ProductionManager.Domain.Enums;

namespace DXClean.ProductionManager.Application.DTOs;

public record LoteIngredienteDto(
    int MateriaPrimaId,
    string MateriaPrimaNombre,
    decimal KilosRequeridos,
    decimal? KilosConsumidos);

public record LoteDto(
    int Id,
    string CodigoLote,
    int ProductoId,
    string ProductoNombre,
    decimal LitrosDeseados,
    decimal MasaTotalKg,
    EstadoLote Estado,
    decimal? PHEfectivo,
    decimal? DensidadEfectiva,
    DateTime FechaCreacion,
    DateTime? FechaCierre,
    IReadOnlyList<LoteIngredienteDto> Ingredientes);

public record CreateLoteRequest(int ProductoId, decimal LitrosDeseados);

public record CerrarLoteRequest(decimal PHEfectivo, decimal DensidadEfectiva);

public record HojaRutaPesajeDto(
    string CodigoLote,
    string ProductoNombre,
    decimal LitrosDeseados,
    decimal MasaTotalKg,
    decimal DensidadTeorica,
    DateTime FechaGeneracion,
    IReadOnlyList<LoteIngredienteDto> Ingredientes);

public record StockValidationResult(
    bool TieneStockSuficiente,
    IReadOnlyList<StockInsuficienteDto> Faltantes);

public record StockInsuficienteDto(
    int MateriaPrimaId,
    string MateriaPrimaNombre,
    decimal RequeridoKg,
    decimal DisponibleKg);
