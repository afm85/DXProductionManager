using System.Text.Json;
using DXClean.ProductionManager.Application.DTOs;
using DXClean.ProductionManager.Application.Interfaces;
using DXClean.ProductionManager.Domain.Entities;
using DXClean.ProductionManager.Domain.Enums;
using DXClean.ProductionManager.Domain.Exceptions;
using DXClean.ProductionManager.Domain.Services;

namespace DXClean.ProductionManager.Application.Services;

public class ProductoService(
    IProductoRepository repository,
    IMateriaPrimaRepository materiaPrimaRepository,
    IUnitOfWork unitOfWork) : IProductoService
{
    public async Task<IReadOnlyList<ProductoDto>> GetAllAsync(CancellationToken ct = default)
    {
        var items = await repository.GetAllAsync(ct);
        return items.Select(Map).ToList();
    }

    public async Task<ProductoDto?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        var producto = await repository.GetByIdWithFormulaAsync(id, ct);
        return producto is null ? null : Map(producto);
    }

    public async Task<ProductoDto> CreateAsync(CreateProductoRequest request, CancellationToken ct = default)
    {
        await ValidarNombreUnicoAsync(request.Nombre, null, ct);
        var validation = await ValidarFormulaInternaAsync(request.Ingredientes, ct);
        if (!validation.EsValida)
            throw new DomainException(
                $"BR-02: La suma de porcentajes debe ser 100%. Suma actual: {validation.SumaActual:F4}%, diferencia: {validation.Diferencia:F4}%.");

        var producto = MapRequestToEntity(request);
        producto.Estado = EstadoFormula.Activa;

        await repository.AddAsync(producto, ct);
        await unitOfWork.SaveChangesAsync(ct);

        var created = await repository.GetByIdWithFormulaAsync(producto.Id, ct)
            ?? throw new DomainException("Error al recuperar el producto creado.");
        return Map(created);
    }

    public async Task<ProductoDto> UpdateAsync(int id, UpdateProductoRequest request, CancellationToken ct = default)
    {
        var producto = await repository.GetByIdWithFormulaAsync(id, ct)
            ?? throw new DomainException($"Producto {id} no encontrado.");

        await ValidarNombreUnicoAsync(request.Nombre, id, ct);
        var validation = await ValidarFormulaInternaAsync(request.Ingredientes, ct);
        if (!validation.EsValida)
            throw new DomainException(
                $"BR-02: La suma de porcentajes debe ser 100%. Suma actual: {validation.SumaActual:F4}%, diferencia: {validation.Diferencia:F4}%.");

        ApplyRequestToEntity(producto, request);
        await repository.UpdateAsync(producto, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return Map(producto);
    }

    public Task<FormulaValidationResult> ValidarFormulaAsync(
        IReadOnlyList<FormulaIngredienteRequest> ingredientes,
        CancellationToken ct = default)
    {
        var (esValida, suma, diferencia) = FormulaCalculator.ValidarPorcentajes(
            ingredientes.Select(i => i.Porcentaje));
        return Task.FromResult(new FormulaValidationResult(esValida, suma, diferencia));
    }

    private async Task<FormulaValidationResult> ValidarFormulaInternaAsync(
        IReadOnlyList<FormulaIngredienteRequest> ingredientes,
        CancellationToken ct)
    {
        if (ingredientes.Count == 0)
            throw new DomainException("La fórmula debe incluir al menos una materia prima.");

        var duplicados = ingredientes.GroupBy(i => i.MateriaPrimaId).Where(g => g.Count() > 1).ToList();
        if (duplicados.Count > 0)
            throw new DomainException("No se permiten materias primas duplicadas en la fórmula.");

        foreach (var ing in ingredientes)
        {
            var mp = await materiaPrimaRepository.GetByIdAsync(ing.MateriaPrimaId, ct);
            if (mp is null)
                throw new DomainException($"Materia prima {ing.MateriaPrimaId} no existe.");
        }

        return await ValidarFormulaAsync(ingredientes, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var producto = await repository.GetByIdWithFormulaAsync(id, ct)
            ?? throw new DomainException($"Producto {id} no encontrado.");

        if (await repository.HasLotesAsync(id, ct))
            throw new DomainException("No se puede eliminar: el producto tiene lotes de producción registrados.");

        await repository.DeleteAsync(producto, ct);
        await unitOfWork.SaveChangesAsync(ct);
    }

    private async Task ValidarNombreUnicoAsync(string nombre, int? excludeId, CancellationToken ct)
    {
        var existente = await repository.GetByNombreAsync(nombre.Trim(), ct);
        if (existente is not null && existente.Id != excludeId)
            throw new DomainException($"Ya existe un producto con el nombre '{nombre}'.");
    }

    private static Producto MapRequestToEntity(CreateProductoRequest request)
    {
        var producto = new Producto
        {
            Nombre = request.Nombre.Trim(),
            Descripcion = TrimOrNull(request.Descripcion),
            Enfoque = TrimOrNull(request.Enfoque),
            Caracteristicas = TrimOrNull(request.Caracteristicas),
            UsoRecomendado = TrimOrNull(request.UsoRecomendado),
            DensidadTeorica = request.DensidadTeorica,
            VolumenReferenciaLitros = request.VolumenReferenciaLitros > 0 ? request.VolumenReferenciaLitros : 1m,
            LoteReferenciaLitros = request.LoteReferenciaLitros
        };
        ApplyCostos(producto, request.Costos);
        ApplyIngredientes(producto, request.Ingredientes);
        ApplyProcedimientos(producto, request.Procedimientos);
        ApplyPrecios(producto, request.PreciosPresentacion);
        return producto;
    }

    private static void ApplyRequestToEntity(Producto producto, UpdateProductoRequest request)
    {
        producto.Nombre = request.Nombre.Trim();
        producto.Descripcion = TrimOrNull(request.Descripcion);
        producto.Enfoque = TrimOrNull(request.Enfoque);
        producto.Caracteristicas = TrimOrNull(request.Caracteristicas);
        producto.UsoRecomendado = TrimOrNull(request.UsoRecomendado);
        producto.DensidadTeorica = request.DensidadTeorica;
        producto.VolumenReferenciaLitros = request.VolumenReferenciaLitros > 0 ? request.VolumenReferenciaLitros : 1m;
        producto.LoteReferenciaLitros = request.LoteReferenciaLitros;
        ApplyCostos(producto, request.Costos);

        producto.FormulaDetalles.Clear();
        ApplyIngredientes(producto, request.Ingredientes);

        producto.Procedimientos.Clear();
        ApplyProcedimientos(producto, request.Procedimientos);

        producto.PreciosPresentacion.Clear();
        ApplyPrecios(producto, request.PreciosPresentacion);
    }

    private static void ApplyCostos(Producto producto, ProductoCostosRequest? costos)
    {
        if (costos is null) return;
        producto.CostoTotalFormula = costos.CostoTotalFormula;
        producto.CostoProduccionProv1 = costos.CostoProduccionProv1;
        producto.CostoProduccionProv2 = costos.CostoProduccionProv2;
        producto.CostoProduccionProv3 = costos.CostoProduccionProv3;
        producto.CostoFinalProv1 = costos.CostoFinalProv1;
        producto.CostoFinalProv2 = costos.CostoFinalProv2;
        producto.CostoFinalProv3 = costos.CostoFinalProv3;
        producto.Adicionales = costos.Adicionales;
        producto.MargenObjetivoPct = costos.MargenObjetivoPct;
    }

    private static void ApplyIngredientes(Producto producto, IReadOnlyList<FormulaIngredienteRequest> ingredientes)
    {
        foreach (var i in ingredientes)
        {
            producto.FormulaDetalles.Add(new FormulaDetalle
            {
                MateriaPrimaId = i.MateriaPrimaId,
                Porcentaje = i.Porcentaje
            });
        }
    }

    private static void ApplyProcedimientos(Producto producto, IReadOnlyList<ProcedimientoFabricacionRequest>? procedimientos)
    {
        if (procedimientos is null) return;
        foreach (var p in procedimientos.OrderBy(x => x.Paso))
        {
            producto.Procedimientos.Add(new ProcedimientoFabricacion
            {
                Paso = p.Paso,
                Proceso = p.Proceso.Trim(),
                Instruccion = p.Instruccion.Trim()
            });
        }
    }

    private static void ApplyPrecios(Producto producto, IReadOnlyList<ProductoPrecioPresentacionRequest>? precios)
    {
        if (precios is null) return;
        foreach (var p in precios)
        {
            producto.PreciosPresentacion.Add(new ProductoPrecioPresentacion
            {
                Concepto = p.Concepto.Trim(),
                CostoReferencia = p.CostoReferencia,
                PrecioMin = p.PrecioMin,
                PrecioMax = p.PrecioMax,
                PrecioPromedio = p.PrecioPromedio,
                MargenPct = p.MargenPct,
                MargenTexto = TrimOrNull(p.MargenTexto),
                PreciosVentaJson = p.PreciosVenta is { Count: > 0 }
                    ? JsonSerializer.Serialize(p.PreciosVenta)
                    : null
            });
        }
    }

    private static string? TrimOrNull(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static ProductoDto Map(Producto p)
    {
        var ingredientes = p.FormulaDetalles
            .Select(d => new FormulaIngredienteDto(
                d.MateriaPrimaId,
                d.MateriaPrima?.Nombre ?? string.Empty,
                d.Porcentaje))
            .ToList();

        var procedimientos = p.Procedimientos
            .OrderBy(x => x.Paso)
            .Select(x => new ProcedimientoFabricacionDto(x.Paso, x.Proceso, x.Instruccion))
            .ToList();

        var precios = p.PreciosPresentacion
            .Select(x => new ProductoPrecioPresentacionDto(
                x.Id,
                x.Concepto,
                x.CostoReferencia,
                x.PrecioMin,
                x.PrecioMax,
                x.PrecioPromedio,
                x.MargenPct,
                x.MargenTexto,
                ParsePreciosVenta(x.PreciosVentaJson)))
            .ToList();

        var costos = new ProductoCostosDto(
            p.CostoTotalFormula,
            p.CostoProduccionProv1,
            p.CostoProduccionProv2,
            p.CostoProduccionProv3,
            p.CostoFinalProv1,
            p.CostoFinalProv2,
            p.CostoFinalProv3,
            p.Adicionales,
            p.MargenObjetivoPct);

        var suma = ingredientes.Sum(i => i.Porcentaje);
        return new ProductoDto(
            p.Id,
            p.Nombre,
            p.Descripcion,
            p.Enfoque,
            p.Caracteristicas,
            p.UsoRecomendado,
            p.DensidadTeorica,
            p.VolumenReferenciaLitros,
            p.LoteReferenciaLitros,
            costos,
            p.Estado,
            ingredientes,
            procedimientos,
            precios,
            suma);
    }

    private static IReadOnlyList<decimal>? ParsePreciosVenta(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        return JsonSerializer.Deserialize<List<decimal>>(json);
    }
}
