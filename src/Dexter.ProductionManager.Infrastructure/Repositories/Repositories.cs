using DXClean.ProductionManager.Application.Interfaces;
using DXClean.ProductionManager.Domain.Entities;
using DXClean.ProductionManager.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DXClean.ProductionManager.Infrastructure.Repositories;

public class MateriaPrimaRepository(ApplicationDbContext context) : IMateriaPrimaRepository
{
    public async Task<IReadOnlyList<MateriaPrima>> GetAllAsync(CancellationToken ct = default)
        => await context.MateriasPrimas.OrderBy(m => m.Nombre).ToListAsync(ct);

    public async Task<MateriaPrima?> GetByIdAsync(int id, CancellationToken ct = default)
        => await context.MateriasPrimas.FindAsync([id], ct);

    public async Task<MateriaPrima?> GetByNombreAsync(string nombre, CancellationToken ct = default)
        => await context.MateriasPrimas
            .FirstOrDefaultAsync(m => m.Nombre.ToLower() == nombre.ToLower(), ct);

    public async Task<MateriaPrima> AddAsync(MateriaPrima entity, CancellationToken ct = default)
    {
        await context.MateriasPrimas.AddAsync(entity, ct);
        return entity;
    }

    public Task UpdateAsync(MateriaPrima entity, CancellationToken ct = default)
    {
        context.MateriasPrimas.Update(entity);
        return Task.CompletedTask;
    }

    public async Task<bool> IsInUseAsync(int id, CancellationToken ct = default)
        => await context.FormulaDetalles.AnyAsync(f => f.MateriaPrimaId == id, ct)
           || await context.LoteIngredientes.AnyAsync(l => l.MateriaPrimaId == id, ct);

    public Task DeleteAsync(MateriaPrima entity, CancellationToken ct = default)
    {
        context.MateriasPrimas.Remove(entity);
        return Task.CompletedTask;
    }
}

public class ProductoRepository(ApplicationDbContext context) : IProductoRepository
{
    public async Task<IReadOnlyList<Producto>> GetAllAsync(CancellationToken ct = default)
        => await context.Productos
            .Include(p => p.FormulaDetalles)
            .ThenInclude(d => d.MateriaPrima)
            .Include(p => p.Procedimientos)
            .Include(p => p.PreciosPresentacion)
            .Include(p => p.CostosAdicionales)
            .OrderBy(p => p.Nombre)
            .ToListAsync(ct);

    public async Task<Producto?> GetByIdWithFormulaAsync(int id, CancellationToken ct = default)
        => await context.Productos
            .Include(p => p.FormulaDetalles)
            .ThenInclude(d => d.MateriaPrima)
            .Include(p => p.Procedimientos)
            .Include(p => p.PreciosPresentacion)
            .Include(p => p.CostosAdicionales)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

    public async Task<Producto?> GetByNombreAsync(string nombre, CancellationToken ct = default)
        => await context.Productos
            .FirstOrDefaultAsync(p => p.Nombre.ToLower() == nombre.ToLower(), ct);

    public async Task<Producto> AddAsync(Producto entity, CancellationToken ct = default)
    {
        await context.Productos.AddAsync(entity, ct);
        return entity;
    }

    public Task UpdateAsync(Producto entity, CancellationToken ct = default)
    {
        context.Productos.Update(entity);
        return Task.CompletedTask;
    }

    public Task<bool> HasLotesAsync(int productoId, CancellationToken ct = default)
        => context.Lotes.AnyAsync(l => l.ProductoId == productoId, ct);

    public Task DeleteAsync(Producto entity, CancellationToken ct = default)
    {
        context.Productos.Remove(entity);
        return Task.CompletedTask;
    }
}

public class LoteRepository(ApplicationDbContext context) : ILoteRepository
{
    public async Task<IReadOnlyList<Lote>> GetAllAsync(CancellationToken ct = default)
        => await context.Lotes
            .Include(l => l.Producto)
            .Include(l => l.Ingredientes)
            .ThenInclude(i => i.MateriaPrima)
            .OrderByDescending(l => l.FechaCreacion)
            .ToListAsync(ct);

    public async Task<Lote?> GetByIdWithDetalleAsync(int id, CancellationToken ct = default)
        => await context.Lotes
            .Include(l => l.Producto)
            .Include(l => l.Ingredientes)
            .ThenInclude(i => i.MateriaPrima)
            .FirstOrDefaultAsync(l => l.Id == id, ct);

    public async Task<Lote> AddAsync(Lote entity, CancellationToken ct = default)
    {
        await context.Lotes.AddAsync(entity, ct);
        return entity;
    }

    public Task UpdateAsync(Lote entity, CancellationToken ct = default)
    {
        context.Lotes.Update(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Lote entity, CancellationToken ct = default)
    {
        context.Lotes.Remove(entity);
        return Task.CompletedTask;
    }
}

public class UnitOfWork(ApplicationDbContext context) : IUnitOfWork
{
    public Task<int> SaveChangesAsync(CancellationToken ct = default)
        => context.SaveChangesAsync(ct);

    public async Task ExecuteInTransactionAsync(Func<Task> action, CancellationToken ct = default)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(ct);
        try
        {
            await action();
            await transaction.CommitAsync(ct);
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }
    }
}
