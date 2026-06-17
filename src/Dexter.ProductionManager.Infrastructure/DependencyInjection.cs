using DXClean.ProductionManager.Application.Interfaces;
using DXClean.ProductionManager.Infrastructure.Persistence;
using DXClean.ProductionManager.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace DXClean.ProductionManager.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");

        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(connectionString));

        services.AddScoped<IMateriaPrimaRepository, MateriaPrimaRepository>();
        services.AddScoped<IProductoRepository, ProductoRepository>();
        services.AddScoped<ILoteRepository, LoteRepository>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        return services;
    }
}
