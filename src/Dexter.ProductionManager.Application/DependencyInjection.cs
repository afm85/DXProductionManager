using DXClean.ProductionManager.Application.Interfaces;
using DXClean.ProductionManager.Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace DXClean.ProductionManager.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IMateriaPrimaService, MateriaPrimaService>();
        services.AddScoped<IProductoService, ProductoService>();
        services.AddScoped<ILoteService, LoteService>();
        return services;
    }
}
