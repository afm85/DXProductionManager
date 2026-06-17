using DXClean.ProductionManager.Application.DTOs;
using DXClean.ProductionManager.Application.Interfaces;
using DXClean.ProductionManager.Domain.Entities;
using DXClean.ProductionManager.Domain.Exceptions;

namespace DXClean.ProductionManager.Application.Services;

public class MateriaPrimaService(
    IMateriaPrimaRepository repository,
    IUnitOfWork unitOfWork) : IMateriaPrimaService
{
    public async Task<IReadOnlyList<MateriaPrimaDto>> GetAllAsync(CancellationToken ct = default)
    {
        var items = await repository.GetAllAsync(ct);
        return items.Select(Map).ToList();
    }

    public async Task<MateriaPrimaDto> CreateAsync(CreateMateriaPrimaRequest request, CancellationToken ct = default)
    {
        var existente = await repository.GetByNombreAsync(request.Nombre.Trim(), ct);
        if (existente is not null)
            throw new DomainException($"Ya existe una materia prima con el nombre '{request.Nombre}'.");

        var entity = new MateriaPrima
        {
            Nombre = request.Nombre.Trim(),
            CostoPorKg = request.CostoPorKg,
            StockActualKg = request.StockInicialKg,
            PuntoReorden = request.PuntoReorden
        };

        await repository.AddAsync(entity, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return Map(entity);
    }

    public async Task<MateriaPrimaDto> UpdateAsync(int id, UpdateMateriaPrimaRequest request, CancellationToken ct = default)
    {
        var entity = await repository.GetByIdAsync(id, ct)
            ?? throw new DomainException($"Materia prima {id} no encontrada.");

        var duplicado = await repository.GetByNombreAsync(request.Nombre.Trim(), ct);
        if (duplicado is not null && duplicado.Id != id)
            throw new DomainException($"Ya existe otra materia prima con el nombre '{request.Nombre}'.");

        entity.Nombre = request.Nombre.Trim();
        entity.CostoPorKg = request.CostoPorKg;
        entity.PuntoReorden = request.PuntoReorden;

        await repository.UpdateAsync(entity, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return Map(entity);
    }

    public async Task<MateriaPrimaDto> AjustarStockAsync(int id, AjusteStockRequest request, CancellationToken ct = default)
    {
        var entity = await repository.GetByIdAsync(id, ct)
            ?? throw new DomainException($"Materia prima {id} no encontrada.");

        var nuevoStock = entity.StockActualKg + request.CantidadKg;
        if (nuevoStock < 0)
            throw new DomainException("El ajuste dejaría el stock en negativo.");

        entity.StockActualKg = nuevoStock;
        await repository.UpdateAsync(entity, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return Map(entity);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var entity = await repository.GetByIdAsync(id, ct)
            ?? throw new DomainException($"Materia prima {id} no encontrada.");

        if (await repository.IsInUseAsync(id, ct))
            throw new DomainException("No se puede eliminar: la materia prima está en fórmulas o lotes de producción.");

        await repository.DeleteAsync(entity, ct);
        await unitOfWork.SaveChangesAsync(ct);
    }

    private static MateriaPrimaDto Map(MateriaPrima m) => new(
        m.Id, m.Nombre, m.CostoPorKg, m.StockActualKg, m.PuntoReorden, m.RequiereReabastecimiento);
}
