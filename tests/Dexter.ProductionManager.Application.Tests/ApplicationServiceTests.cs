using DXClean.ProductionManager.Application.DTOs;
using DXClean.ProductionManager.Application.Interfaces;
using DXClean.ProductionManager.Application.Services;
using DXClean.ProductionManager.Domain.Entities;
using DXClean.ProductionManager.Domain.Enums;
using DXClean.ProductionManager.Domain.Exceptions;

namespace DXClean.ProductionManager.Application.Tests;

public class ProductoServiceTests
{
    [Fact]
    public async Task CreateAsync_RechazaFormulaQueNoSuma100()
    {
        var service = new ProductoService(
            new FakeProductoRepository(),
            new FakeMateriaPrimaRepository { Materias = [new MateriaPrima { Id = 1 }, new MateriaPrima { Id = 2 }] },
            new FakeUnitOfWork());

        var request = new CreateProductoRequest(
            "Test", null, null, null, null, 1.0m, 1.0m, null, null,
            [new FormulaIngredienteRequest(1, 50m), new FormulaIngredienteRequest(2, 40m)],
            null, null);

        var ex = await Assert.ThrowsAsync<DomainException>(() => service.CreateAsync(request));
        Assert.Contains("BR-02", ex.Message);
    }
}

public class LoteServiceStockTests
{
    [Fact]
    public async Task CrearLoteAsync_RechazaStockInsuficiente_BR04()
    {
        var producto = new Producto
        {
            Id = 1,
            Nombre = "Detergente",
            DensidadTeorica = 1.02m,
            Estado = EstadoFormula.Activa,
            FormulaDetalles =
            [
                new FormulaDetalle
                {
                    MateriaPrimaId = 1,
                    Porcentaje = 100m,
                    MateriaPrima = new MateriaPrima { Id = 1, Nombre = "Agua" }
                }
            ]
        };

        var service = new LoteService(
            new FakeLoteRepository(),
            new FakeProductoRepository { Producto = producto },
            new FakeMateriaPrimaRepository
            {
                Materias = [new MateriaPrima { Id = 1, Nombre = "Agua", StockActualKg = 1m }]
            },
            new FakeUnitOfWork());

        var ex = await Assert.ThrowsAsync<DomainException>(() =>
            service.CrearLoteAsync(new CreateLoteRequest(1, 1000m)));

        Assert.Contains("BR-04", ex.Message);
    }
}

internal class FakeMateriaPrimaRepository : IMateriaPrimaRepository
{
    public List<MateriaPrima> Materias { get; set; } = [];

    public Task<IReadOnlyList<MateriaPrima>> GetAllAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<MateriaPrima>>(Materias);

    public Task<MateriaPrima?> GetByIdAsync(int id, CancellationToken ct = default)
        => Task.FromResult(Materias.FirstOrDefault(m => m.Id == id));

    public Task<MateriaPrima?> GetByNombreAsync(string nombre, CancellationToken ct = default)
        => Task.FromResult(Materias.FirstOrDefault(m => m.Nombre.Equals(nombre, StringComparison.OrdinalIgnoreCase)));

    public Task<MateriaPrima> AddAsync(MateriaPrima entity, CancellationToken ct = default)
    {
        Materias.Add(entity);
        return Task.FromResult(entity);
    }

    public Task UpdateAsync(MateriaPrima entity, CancellationToken ct = default) => Task.CompletedTask;
    public Task<bool> IsInUseAsync(int id, CancellationToken ct = default) => Task.FromResult(false);
    public Task DeleteAsync(MateriaPrima entity, CancellationToken ct = default) => Task.CompletedTask;
}

internal class FakeProductoRepository : IProductoRepository
{
    public Producto? Producto { get; set; }

    public Task<IReadOnlyList<Producto>> GetAllAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Producto>>(Producto is null ? [] : [Producto]);

    public Task<Producto?> GetByIdWithFormulaAsync(int id, CancellationToken ct = default)
        => Task.FromResult(Producto?.Id == id ? Producto : null);

    public Task<Producto?> GetByNombreAsync(string nombre, CancellationToken ct = default)
        => Task.FromResult<Producto?>(null);

    public Task<Producto> AddAsync(Producto entity, CancellationToken ct = default) => Task.FromResult(entity);
    public Task UpdateAsync(Producto entity, CancellationToken ct = default) => Task.CompletedTask;
    public Task<bool> HasLotesAsync(int productoId, CancellationToken ct = default) => Task.FromResult(false);
    public Task DeleteAsync(Producto entity, CancellationToken ct = default) => Task.CompletedTask;
}

internal class FakeLoteRepository : ILoteRepository
{
    public Task<IReadOnlyList<Lote>> GetAllAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Lote>>([]);

    public Task<Lote?> GetByIdWithDetalleAsync(int id, CancellationToken ct = default)
        => Task.FromResult<Lote?>(null);

    public Task<Lote> AddAsync(Lote entity, CancellationToken ct = default) => Task.FromResult(entity);
    public Task UpdateAsync(Lote entity, CancellationToken ct = default) => Task.CompletedTask;
    public Task DeleteAsync(Lote entity, CancellationToken ct = default) => Task.CompletedTask;
}

internal class FakeUnitOfWork : IUnitOfWork
{
    public Task<int> SaveChangesAsync(CancellationToken ct = default) => Task.FromResult(1);

    public async Task ExecuteInTransactionAsync(Func<Task> action, CancellationToken ct = default)
        => await action();
}
