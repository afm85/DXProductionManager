using DXClean.ProductionManager.Application.DTOs;
using DXClean.ProductionManager.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace DXClean.ProductionManager.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LotesController(ILoteService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<LoteDto>>> GetAll(CancellationToken ct)
        => Ok(await service.GetAllAsync(ct));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<LoteDto>> GetById(int id, CancellationToken ct)
    {
        var lote = await service.GetByIdAsync(id, ct);
        return lote is null ? NotFound() : Ok(lote);
    }

    [HttpPost]
    public async Task<ActionResult<LoteDto>> Create([FromBody] CreateLoteRequest request, CancellationToken ct)
    {
        var result = await service.CrearLoteAsync(request, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPost("{id:int}/iniciar")]
    public async Task<ActionResult<LoteDto>> Iniciar(int id, CancellationToken ct)
        => Ok(await service.IniciarProduccionAsync(id, ct));

    [HttpPost("{id:int}/cerrar")]
    public async Task<ActionResult<LoteDto>> Cerrar(int id, [FromBody] CerrarLoteRequest request, CancellationToken ct)
        => Ok(await service.CerrarLoteAsync(id, request, ct));

    [HttpGet("{id:int}/hoja-ruta")]
    public async Task<ActionResult<HojaRutaPesajeDto>> HojaRuta(int id, CancellationToken ct)
        => Ok(await service.GenerarHojaRutaAsync(id, ct));

    [HttpGet("validar-stock")]
    public async Task<ActionResult<StockValidationResult>> ValidarStock(
        [FromQuery] int productoId,
        [FromQuery] decimal litrosDeseados,
        CancellationToken ct)
        => Ok(await service.ValidarStockAsync(productoId, litrosDeseados, ct));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}
