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

## Despliegue local con Docker Desktop

Este proyecto está preparado para ejecutarse localmente con Docker Desktop usando
`docker compose`. El despliegue levanta PostgreSQL, la API .NET y la web estática
en Nginx.

### Requisitos previos

- Docker Desktop instalado y en ejecución.
- WSL 2 habilitado si Docker Desktop lo requiere en Windows.
- Puertos locales disponibles: `5173`, `8080` y `5432`.

### Iniciar el sitio

```powershell
docker compose up --build -d
```

El primer arranque puede tardar más porque Docker descarga las imágenes base de
.NET, Nginx y PostgreSQL. En ejecuciones posteriores normalmente reutiliza la
caché local.

### Servicios publicados

| Servicio | URL |
|----------|-----|
| Web HTML/JS | http://localhost:5173 |
| API REST | http://localhost:8080 |
| PostgreSQL | localhost:5432 |

Contenedores esperados:

| Contenedor | Servicio | Descripción |
|------------|----------|-------------|
| `dxclean-web` | `web` | Nginx sirviendo `src/DXClean.ProductionManager.Web/public` |
| `dxclean-api` | `api` | ASP.NET Core escuchando en el puerto `8080` |
| `dxclean-postgres` | `postgres` | PostgreSQL 16 con healthcheck |

Credenciales de base de datos local:

| Campo | Valor |
|-------|-------|
| Host | `localhost` |
| Puerto | `5432` |
| Base de datos | `dxclean_production` |
| Usuario | `dxclean` |
| Password | `dxclean123` |

### Validar estado

```powershell
docker compose ps
```

Los servicios deben aparecer como `Up`; PostgreSQL debe mostrar estado
`healthy`.

Pruebas de humo desde PowerShell:

```powershell
# Web
(Invoke-WebRequest -UseBasicParsing http://localhost:5173).StatusCode

# API
(Invoke-WebRequest -UseBasicParsing http://localhost:8080/api/productos).StatusCode
```

Ambos comandos deben devolver `200`.

### Logs y diagnóstico

```powershell
# Ver logs de todos los servicios
docker compose logs -f

# Ver logs solo de la API
docker compose logs -f api

# Ver logs solo de la web
docker compose logs -f web

# Ver logs solo de PostgreSQL
docker compose logs -f postgres
```

### Reiniciar o detener

```powershell
# Reiniciar servicios
docker compose restart

# Detener sin eliminar datos locales
docker compose down

# Detener y eliminar volumen de PostgreSQL local
# Usar solo si se quiere reiniciar la base de datos desde cero.
docker compose down -v
```

### Swagger en Docker

En el despliegue Docker la API usa `ASPNETCORE_ENVIRONMENT=Docker`. Actualmente
Swagger solo se habilita en ambiente `Development`, por lo que
`http://localhost:8080/swagger` devuelve `404` cuando se ejecuta con
`docker compose`.

Para usar Swagger, ejecutar la API en modo desarrollo con `dotnet run` o ajustar
explícitamente la configuración del ambiente si se desea exponer Swagger en
Docker local.

## Endpoints principales

Base URL local con Docker: `http://localhost:8080`.

### Productos

| Método | Ruta | Uso |
|--------|------|-----|
| `GET` | `/api/productos` | Listar productos |
| `GET` | `/api/productos/{id}` | Obtener producto por id |
| `POST` | `/api/productos` | Crear producto |
| `PUT` | `/api/productos/{id}` | Actualizar producto |
| `POST` | `/api/productos/validar-formula` | Validar composición de fórmula |
| `GET` | `/api/productos/{id}/guia-elaboracion?volumenLitros={valor}` | Generar guía de elaboración |
| `DELETE` | `/api/productos/{id}` | Eliminar producto |

### Materias primas

| Método | Ruta | Uso |
|--------|------|-----|
| `GET` | `/api/materiasprimas` | Listar materias primas |
| `POST` | `/api/materiasprimas` | Crear materia prima |
| `PUT` | `/api/materiasprimas/{id}` | Actualizar materia prima |
| `POST` | `/api/materiasprimas/{id}/ajustar-stock` | Ajustar inventario |
| `DELETE` | `/api/materiasprimas/{id}` | Eliminar materia prima |

### Lotes

| Método | Ruta | Uso |
|--------|------|-----|
| `GET` | `/api/lotes` | Listar lotes |
| `GET` | `/api/lotes/{id}` | Obtener lote por id |
| `POST` | `/api/lotes` | Crear lote |
| `POST` | `/api/lotes/{id}/iniciar` | Iniciar producción |
| `POST` | `/api/lotes/{id}/cerrar` | Cerrar lote |
| `GET` | `/api/lotes/{id}/hoja-ruta` | Generar hoja de ruta de pesaje |
| `GET` | `/api/lotes/validar-stock?productoId={id}&litrosDeseados={valor}` | Validar stock para producción |
| `DELETE` | `/api/lotes/{id}` | Eliminar lote |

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

- [Feature flags PRO (habilitar/deshabilitar)](docs/FEATURES_PRO.md)
- [Plan de producto v2 (elaboración, multi-tenant, PRO)](docs/PRODUCTO_V2_PLAN.md)
- [Costos de elaboración (Free)](docs/COSTOS_ELABORACION.md)
- [PRO — Pedidos, carrito y requisición a proveedor](docs/PRO_PEDIDOS_Y_REQUISICIONES.md)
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
