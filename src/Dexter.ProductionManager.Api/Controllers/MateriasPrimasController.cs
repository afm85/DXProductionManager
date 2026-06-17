using DXClean.ProductionManager.Application.DTOs;
using DXClean.ProductionManager.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace DXClean.ProductionManager.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MateriasPrimasController(IMateriaPrimaService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<MateriaPrimaDto>>> GetAll(CancellationToken ct)
        => Ok(await service.GetAllAsync(ct));

    [HttpPost]
    public async Task<ActionResult<MateriaPrimaDto>> Create([FromBody] CreateMateriaPrimaRequest request, CancellationToken ct)
    {
        var result = await service.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = result.Id }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<MateriaPrimaDto>> Update(int id, [FromBody] UpdateMateriaPrimaRequest request, CancellationToken ct)
        => Ok(await service.UpdateAsync(id, request, ct));

    [HttpPost("{id:int}/ajustar-stock")]
    public async Task<ActionResult<MateriaPrimaDto>> AjustarStock(int id, [FromBody] AjusteStockRequest request, CancellationToken ct)
        => Ok(await service.AjustarStockAsync(id, request, ct));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}
