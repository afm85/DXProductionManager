using DXClean.ProductionManager.Application.DTOs;
using DXClean.ProductionManager.Application.Interfaces;
using DXClean.ProductionManager.Domain.Entities;
using DXClean.ProductionManager.Domain.Enums;
using DXClean.ProductionManager.Domain.Exceptions;
using DXClean.ProductionManager.Domain.Services;

namespace DXClean.ProductionManager.Application.Services;

public class LoteService(
    ILoteRepository loteRepository,
    IProductoRepository productoRepository,
    IMateriaPrimaRepository materiaPrimaRepository,
    IUnitOfWork unitOfWork) : ILoteService
{
    public async Task<IReadOnlyList<LoteDto>> GetAllAsync(CancellationToken ct = default)
    {
        var lotes = await loteRepository.GetAllAsync(ct);
        return lotes.Select(Map).ToList();
    }

    public async Task<LoteDto?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        var lote = await loteRepository.GetByIdWithDetalleAsync(id, ct);
        return lote is null ? null : Map(lote);
    }

    public async Task<LoteDto> CrearLoteAsync(CreateLoteRequest request, CancellationToken ct = default)
    {
        var producto = await productoRepository.GetByIdWithFormulaAsync(request.ProductoId, ct)
            ?? throw new DomainException($"Producto {request.ProductoId} no encontrado.");

        if (producto.Estado != EstadoFormula.Activa)
            throw new DomainException("Solo se pueden producir productos con fórmula activa.");

        if (producto.FormulaDetalles.Count == 0)
            throw new DomainException("El producto no tiene fórmula definida.");

        var stockValidation = await ValidarStockAsync(request.ProductoId, request.LitrosDeseados, ct);
        if (!stockValidation.TieneStockSuficiente)
        {
            var faltante = stockValidation.Faltantes.First();
            throw new DomainException(
                $"BR-04: Stock insuficiente para '{faltante.MateriaPrimaNombre}'. " +
                $"Requerido: {faltante.RequeridoKg:F4} Kg, Disponible: {faltante.DisponibleKg:F4} Kg.");
        }

        var masaTotal = FormulaCalculator.CalcularMasaTotalKg(request.LitrosDeseados, producto.DensidadTeorica);
        var calculos = FormulaCalculator.CalcularIngredientes(producto, request.LitrosDeseados);

        var lote = new Lote
        {
            CodigoLote = GenerarCodigoLote(),
            ProductoId = producto.Id,
            LitrosDeseados = request.LitrosDeseados,
            MasaTotalKg = masaTotal,
            Estado = EstadoLote.Planificado,
            Ingredientes = calculos.Select(c => new LoteIngrediente
            {
                MateriaPrimaId = c.Detalle.MateriaPrimaId,
                KilosRequeridos = c.KilosRequeridos
            }).ToList()
        };

        await loteRepository.AddAsync(lote, ct);
        await unitOfWork.SaveChangesAsync(ct);

        var created = await loteRepository.GetByIdWithDetalleAsync(lote.Id, ct)
            ?? throw new DomainException("Error al recuperar el lote creado.");
        return Map(created);
    }

    public async Task<LoteDto> IniciarProduccionAsync(int id, CancellationToken ct = default)
    {
        var lote = await loteRepository.GetByIdWithDetalleAsync(id, ct)
            ?? throw new DomainException($"Lote {id} no encontrado.");

        if (lote.Estado != EstadoLote.Planificado)
            throw new DomainException("Solo se puede iniciar un lote en estado Planificado.");

        var stockValidation = await ValidarStockAsync(lote.ProductoId, lote.LitrosDeseados, ct);
        if (!stockValidation.TieneStockSuficiente)
        {
            var faltante = stockValidation.Faltantes.First();
            throw new DomainException(
                $"BR-04: Stock insuficiente para '{faltante.MateriaPrimaNombre}'. " +
                $"Requerido: {faltante.RequeridoKg:F4} Kg, Disponible: {faltante.DisponibleKg:F4} Kg.");
        }

        lote.Estado = EstadoLote.EnProceso;
        await loteRepository.UpdateAsync(lote, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return Map(lote);
    }

    public async Task<LoteDto> CerrarLoteAsync(int id, CerrarLoteRequest request, CancellationToken ct = default)
    {
        Lote? loteCerrado = null;

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            var lote = await loteRepository.GetByIdWithDetalleAsync(id, ct)
                ?? throw new DomainException($"Lote {id} no encontrado.");

            if (lote.EstaCerrado)
                throw new DomainException("BR-05: El lote ya está cerrado e inmutable.");

            if (lote.Estado != EstadoLote.EnProceso)
                throw new DomainException("Solo se pueden cerrar lotes en estado En Proceso.");

            foreach (var ingrediente in lote.Ingredientes)
            {
                var materiaPrima = await materiaPrimaRepository.GetByIdAsync(ingrediente.MateriaPrimaId, ct)
                    ?? throw new DomainException($"Materia prima {ingrediente.MateriaPrimaId} no encontrada.");

                if (materiaPrima.StockActualKg < ingrediente.KilosRequeridos)
                    throw new DomainException(
                        $"Stock insuficiente al cerrar lote para '{materiaPrima.Nombre}'.");

                materiaPrima.StockActualKg -= ingrediente.KilosRequeridos;
                ingrediente.KilosConsumidos = ingrediente.KilosRequeridos;
                await materiaPrimaRepository.UpdateAsync(materiaPrima, ct);
            }

            lote.PHEfectivo = request.PHEfectivo;
            lote.DensidadEfectiva = request.DensidadEfectiva;
            lote.Estado = EstadoLote.Finalizado;
            lote.FechaCierre = DateTime.UtcNow;

            await loteRepository.UpdateAsync(lote, ct);
            await unitOfWork.SaveChangesAsync(ct);
            loteCerrado = lote;
        }, ct);

        var result = await loteRepository.GetByIdWithDetalleAsync(id, ct)
            ?? throw new DomainException("Error al recuperar el lote cerrado.");
        return Map(result);
    }

    public async Task<HojaRutaPesajeDto> GenerarHojaRutaAsync(int id, CancellationToken ct = default)
    {
        var lote = await loteRepository.GetByIdWithDetalleAsync(id, ct)
            ?? throw new DomainException($"Lote {id} no encontrado.");

        return new HojaRutaPesajeDto(
            lote.CodigoLote,
            lote.Producto.Nombre,
            lote.LitrosDeseados,
            lote.MasaTotalKg,
            lote.Producto.DensidadTeorica,
            DateTime.UtcNow,
            lote.Ingredientes.Select(i => new LoteIngredienteDto(
                i.MateriaPrimaId,
                i.MateriaPrima.Nombre,
                i.KilosRequeridos,
                i.KilosConsumidos)).ToList());
    }

    public async Task<StockValidationResult> ValidarStockAsync(
        int productoId,
        decimal litrosDeseados,
        CancellationToken ct = default)
    {
        var producto = await productoRepository.GetByIdWithFormulaAsync(productoId, ct)
            ?? throw new DomainException($"Producto {productoId} no encontrado.");

        var calculos = FormulaCalculator.CalcularIngredientes(producto, litrosDeseados);
        var faltantes = new List<StockInsuficienteDto>();

        foreach (var (detalle, kilosRequeridos) in calculos)
        {
            var mp = await materiaPrimaRepository.GetByIdAsync(detalle.MateriaPrimaId, ct);
            if (mp is null || mp.StockActualKg < kilosRequeridos)
            {
                faltantes.Add(new StockInsuficienteDto(
                    detalle.MateriaPrimaId,
                    mp?.Nombre ?? detalle.MateriaPrima?.Nombre ?? "Desconocida",
                    kilosRequeridos,
                    mp?.StockActualKg ?? 0));
            }
        }

        return new StockValidationResult(faltantes.Count == 0, faltantes);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var lote = await loteRepository.GetByIdWithDetalleAsync(id, ct)
            ?? throw new DomainException($"Lote {id} no encontrado.");

        if (lote.Estado != EstadoLote.Planificado)
            throw new DomainException("Solo se pueden eliminar lotes en estado Planificado.");

        await loteRepository.DeleteAsync(lote, ct);
        await unitOfWork.SaveChangesAsync(ct);
    }

    private static string GenerarCodigoLote()
        => $"LOT-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100, 999)}";

    private static LoteDto Map(Lote l) => new(
        l.Id,
        l.CodigoLote,
        l.ProductoId,
        l.Producto?.Nombre ?? string.Empty,
        l.LitrosDeseados,
        l.MasaTotalKg,
        l.Estado,
        l.PHEfectivo,
        l.DensidadEfectiva,
        l.FechaCreacion,
        l.FechaCierre,
        l.Ingredientes.Select(i => new LoteIngredienteDto(
            i.MateriaPrimaId,
            i.MateriaPrima?.Nombre ?? string.Empty,
            i.KilosRequeridos,
            i.KilosConsumidos)).ToList());
}
