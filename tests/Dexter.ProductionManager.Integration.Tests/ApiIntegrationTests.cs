using System.Net;
using System.Net.Http.Json;
using DXClean.ProductionManager.Application.DTOs;
using DXClean.ProductionManager.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.PostgreSql;

namespace DXClean.ProductionManager.Integration.Tests;

public class ApiIntegrationTests : IAsyncLifetime
{
    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder()
        .WithImage("postgres:16-alpine")
        .WithDatabase("dxclean_test")
        .WithUsername("dxclean")
        .WithPassword("dxclean123")
        .Build();

    private WebApplicationFactory<Program> _factory = null!;
    private HttpClient _client = null!;

    public async Task InitializeAsync()
    {
        await _postgres.StartAsync();

        _factory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder =>
            {
                builder.ConfigureServices(services =>
                {
                    var descriptor = services.SingleOrDefault(
                        d => d.ServiceType == typeof(DbContextOptions<ApplicationDbContext>));
                    if (descriptor is not null) services.Remove(descriptor);

                    services.AddDbContext<ApplicationDbContext>(options =>
                        options.UseNpgsql(_postgres.GetConnectionString()));
                });
            });

        _client = _factory.CreateClient();

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await db.Database.MigrateAsync();
    }

    public async Task DisposeAsync()
    {
        _client.Dispose();
        await _factory.DisposeAsync();
        await _postgres.DisposeAsync();
    }

    [Fact]
    public async Task GetMateriasPrimas_RetornaDatosSemilla()
    {
        var response = await _client.GetAsync("/api/materiasprimas");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var items = await response.Content.ReadFromJsonAsync<List<MateriaPrimaDto>>();
        Assert.NotNull(items);
        Assert.True(items!.Count >= 70);
    }

    [Fact]
    public async Task ValidarFormula_RechazaSumaIncorrecta()
    {
        var ingredientes = new[]
        {
            new FormulaIngredienteRequest(1, 50m),
            new FormulaIngredienteRequest(2, 40m)
        };

        var response = await _client.PostAsJsonAsync("/api/productos/validar-formula", ingredientes);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<FormulaValidationResult>();
        Assert.NotNull(result);
        Assert.False(result!.EsValida);
    }

    [Fact]
    public async Task FlujoCompleto_CrearLoteIniciarYCerrar_DescuentaInventario()
    {
        var productos = await _client.GetFromJsonAsync<List<ProductoDto>>("/api/productos");
        Assert.NotNull(productos);
        var producto = productos!.First(p => p.Ingredientes.Count > 0);
        var materiaPrimaId = producto.Ingredientes[0].MateriaPrimaId;

        var stockInicial = await ObtenerStockAsync(materiaPrimaId);

        var createResponse = await _client.PostAsJsonAsync("/api/lotes",
            new CreateLoteRequest(producto.Id, 10m));
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var lote = await createResponse.Content.ReadFromJsonAsync<LoteDto>();
        Assert.NotNull(lote);

        var iniciarResponse = await _client.PostAsync($"/api/lotes/{lote!.Id}/iniciar", null);
        Assert.Equal(HttpStatusCode.OK, iniciarResponse.StatusCode);

        var cerrarResponse = await _client.PostAsJsonAsync($"/api/lotes/{lote.Id}/cerrar",
            new CerrarLoteRequest(7.0m, producto.DensidadTeorica));
        Assert.Equal(HttpStatusCode.OK, cerrarResponse.StatusCode);

        var stockFinal = await ObtenerStockAsync(materiaPrimaId);
        Assert.True(stockFinal < stockInicial);
    }

    [Fact]
    public async Task GetGuiaElaboracion_RetornaCostosEIngredientes()
    {
        var productos = await _client.GetFromJsonAsync<List<ProductoDto>>("/api/productos");
        Assert.NotNull(productos);
        var producto = productos!.First(p => p.Ingredientes.Count > 0);

        var response = await _client.GetAsync(
            $"/api/productos/{producto.Id}/guia-elaboracion?volumenLitros=10");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var guia = await response.Content.ReadFromJsonAsync<GuiaElaboracionDto>();
        Assert.NotNull(guia);
        Assert.Equal(10m, guia!.VolumenLitros);
        Assert.NotEmpty(guia.Ingredientes);
        Assert.True(guia.Costos.CostoTotal >= guia.Costos.CostoMateriasPrimas);
    }

    private async Task<decimal> ObtenerStockAsync(int materiaPrimaId)
    {
        var response = await _client.GetAsync("/api/materiasprimas");
        var items = await response.Content.ReadFromJsonAsync<List<MateriaPrimaDto>>();
        return items!.First(m => m.Id == materiaPrimaId).StockActualKg;
    }
}
