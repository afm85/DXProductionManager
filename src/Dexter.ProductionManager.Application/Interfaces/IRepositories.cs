using DXClean.ProductionManager.Application.DTOs;
using DXClean.ProductionManager.Domain.Entities;

namespace DXClean.ProductionManager.Application.Interfaces;

public interface IMateriaPrimaRepository
{
    Task<IReadOnlyList<MateriaPrima>> GetAllAsync(CancellationToken ct = default);
    Task<MateriaPrima?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<MateriaPrima?> GetByNombreAsync(string nombre, CancellationToken ct = default);
    Task<MateriaPrima> AddAsync(MateriaPrima entity, CancellationToken ct = default);
    Task UpdateAsync(MateriaPrima entity, CancellationToken ct = default);
    Task<bool> IsInUseAsync(int id, CancellationToken ct = default);
    Task DeleteAsync(MateriaPrima entity, CancellationToken ct = default);
}

public interface IProductoRepository
{
    Task<IReadOnlyList<Producto>> GetAllAsync(CancellationToken ct = default);
    Task<Producto?> GetByIdWithFormulaAsync(int id, CancellationToken ct = default);
    Task<Producto?> GetByNombreAsync(string nombre, CancellationToken ct = default);
    Task<Producto> AddAsync(Producto entity, CancellationToken ct = default);
    Task UpdateAsync(Producto entity, CancellationToken ct = default);
    Task<bool> HasLotesAsync(int productoId, CancellationToken ct = default);
    Task DeleteAsync(Producto entity, CancellationToken ct = default);
}

public interface ILoteRepository
{
    Task<IReadOnlyList<Lote>> GetAllAsync(CancellationToken ct = default);
    Task<Lote?> GetByIdWithDetalleAsync(int id, CancellationToken ct = default);
    Task<Lote> AddAsync(Lote entity, CancellationToken ct = default);
    Task UpdateAsync(Lote entity, CancellationToken ct = default);
    Task DeleteAsync(Lote entity, CancellationToken ct = default);
}

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken ct = default);
    Task ExecuteInTransactionAsync(Func<Task> action, CancellationToken ct = default);
}

public interface IMateriaPrimaService
{
    Task<IReadOnlyList<MateriaPrimaDto>> GetAllAsync(CancellationToken ct = default);
    Task<MateriaPrimaDto> CreateAsync(CreateMateriaPrimaRequest request, CancellationToken ct = default);
    Task<MateriaPrimaDto> UpdateAsync(int id, UpdateMateriaPrimaRequest request, CancellationToken ct = default);
    Task<MateriaPrimaDto> AjustarStockAsync(int id, AjusteStockRequest request, CancellationToken ct = default);
    Task DeleteAsync(int id, CancellationToken ct = default);
}

public interface IProductoService
{
    Task<IReadOnlyList<ProductoDto>> GetAllAsync(CancellationToken ct = default);
    Task<ProductoDto?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<ProductoDto> CreateAsync(CreateProductoRequest request, CancellationToken ct = default);
    Task<ProductoDto> UpdateAsync(int id, UpdateProductoRequest request, CancellationToken ct = default);
    Task<FormulaValidationResult> ValidarFormulaAsync(IReadOnlyList<FormulaIngredienteRequest> ingredientes, CancellationToken ct = default);
    Task<GuiaElaboracionDto> GetGuiaElaboracionAsync(int productoId, decimal volumenLitros, CancellationToken ct = default);
    Task DeleteAsync(int id, CancellationToken ct = default);
}

public interface ILoteService
{
    Task<IReadOnlyList<LoteDto>> GetAllAsync(CancellationToken ct = default);
    Task<LoteDto?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<LoteDto> CrearLoteAsync(CreateLoteRequest request, CancellationToken ct = default);
    Task<LoteDto> IniciarProduccionAsync(int id, CancellationToken ct = default);
    Task<LoteDto> CerrarLoteAsync(int id, CerrarLoteRequest request, CancellationToken ct = default);
    Task<HojaRutaPesajeDto> GenerarHojaRutaAsync(int id, CancellationToken ct = default);
    Task<StockValidationResult> ValidarStockAsync(int productoId, decimal litrosDeseados, CancellationToken ct = default);
    Task DeleteAsync(int id, CancellationToken ct = default);
}
