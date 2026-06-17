# DXClean Production Manager v1.0

Sistema de Control de Formulación e Inventario para producción química de higiene.

## Arquitectura

Aplicación web local con **Clean Architecture** en .NET 8:

| Capa | Proyecto | Responsabilidad |
|------|----------|-----------------|
| Dominio | `DXClean.ProductionManager.Domain` | Entidades, reglas BR-01 a BR-05 |
| Aplicación | `DXClean.ProductionManager.Application` | Casos de uso UC-01 a UC-04 |
| Infraestructura | `DXClean.ProductionManager.Infrastructure` | EF Core + PostgreSQL |
| API | `DXClean.ProductionManager.Api` | REST API |
| Web | `DXClean.ProductionManager.Web/public` | HTML + CSS + JavaScript (UI operador) |

## Requisitos

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

## Inicio rápido con Docker

```powershell
docker compose up --build -d
```

Servicios:

| Servicio | URL |
|----------|-----|
| Web (HTML/JS) | http://localhost:5173 |
| API (Swagger) | http://localhost:8080/swagger |
| PostgreSQL | localhost:5432 |

Credenciales BD: `dxclean` / `dxclean123` / `dxclean_production`

## Desarrollo local

```powershell
# 1. Base de datos
docker compose up postgres -d

# 2. API
dotnet run --project src/Dexter.ProductionManager.Api/DXClean.ProductionManager.Api.csproj

# 3. Web — servir carpeta public (otra terminal, requiere npx serve o Docker)
npx --yes serve src/DXClean.ProductionManager.Web/public -l 5173
# O usar Docker: docker compose up web -d
```

## Tests

```powershell
dotnet test DXProductionManager.sln
```

## Documentación

- [Funcionalidades para usuarios](docs/FUNCIONALIDADES_USUARIO.md)
- [Script de seguimiento de desarrollo](docs/SEGUIMIENTO_DESARROLLO.md)
- [Arquitectura](docs/ARCHITECTURE.md)
- [Etapas de construcción](docs/STAGES.md)
- [Base de datos](docs/DATABASE.md)

## Reglas de negocio implementadas

- **BR-01:** Kilogramos con 4 decimales (`numeric(18,4)`)
- **BR-02:** Fórmulas deben sumar 100.0000%
- **BR-03:** Masa = Litros × Densidad teórica
- **BR-04:** Validación de stock antes de producción
- **BR-05:** Lotes finalizados inmutables; descuento transaccional de inventario
