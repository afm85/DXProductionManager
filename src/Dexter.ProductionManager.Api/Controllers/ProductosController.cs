using DXClean.ProductionManager.Application.DTOs;
using DXClean.ProductionManager.Application.Interfaces;
using DXClean.ProductionManager.Domain.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace DXClean.ProductionManager.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductosController(IProductoService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductoDto>>> GetAll(CancellationToken ct)
        => Ok(await service.GetAllAsync(ct));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductoDto>> GetById(int id, CancellationToken ct)
    {
        var producto = await service.GetByIdAsync(id, ct);
        return producto is null ? NotFound() : Ok(producto);
    }

    [HttpPost]
    public async Task<ActionResult<ProductoDto>> Create([FromBody] CreateProductoRequest request, CancellationToken ct)
    {
        var result = await service.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ProductoDto>> Update(int id, [FromBody] UpdateProductoRequest request, CancellationToken ct)
        => Ok(await service.UpdateAsync(id, request, ct));

    [HttpPost("validar-formula")]
    public async Task<ActionResult<FormulaValidationResult>> ValidarFormula(
        [FromBody] IReadOnlyList<FormulaIngredienteRequest> ingredientes,
        CancellationToken ct)
        => Ok(await service.ValidarFormulaAsync(ingredientes, ct));

    [HttpGet("{id:int}/guia-elaboracion")]
    public async Task<ActionResult<GuiaElaboracionDto>> GetGuiaElaboracion(
        int id,
        [FromQuery] decimal volumenLitros,
        CancellationToken ct)
    {
        try
        {
            return Ok(await service.GetGuiaElaboracionAsync(id, volumenLitros, ct));
        }
        catch (DomainException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}
