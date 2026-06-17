namespace DXClean.ProductionManager.Application.DTOs;

public record MateriaPrimaDto(
    int Id,
    string Nombre,
    decimal CostoPorKg,
    decimal StockActualKg,
    decimal PuntoReorden,
    bool RequiereReabastecimiento);

public record CreateMateriaPrimaRequest(
    string Nombre,
    decimal CostoPorKg,
    decimal StockInicialKg,
    decimal PuntoReorden);

public record UpdateMateriaPrimaRequest(
    string Nombre,
    decimal CostoPorKg,
    decimal PuntoReorden);

public record AjusteStockRequest(decimal CantidadKg, string? Motivo = null);
