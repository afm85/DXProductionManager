# Etapas de Construcción — DXClean Production Manager

Cada etapa se construye, compila, prueba y despliega de forma independiente antes de integrar al repositorio.

---

## Etapa 1 — Infraestructura y esquema de datos ✅

**Entregables:**
- `docker-compose.yml` con PostgreSQL 16
- Esquema relacional con EF Core Migrations
- Datos semilla (4 materias primas + 1 producto con fórmula al 100%)
- Solución .NET 8 con estructura de proyectos

**Verificación:**
```powershell
docker compose up postgres -d
dotnet build DXProductionManager.sln
dotnet ef database update --project src/Dexter.ProductionManager.Infrastructure/DXClean.ProductionManager.Infrastructure.csproj --startup-project src/Dexter.ProductionManager.Api/DXClean.ProductionManager.Api.csproj
```

**Criterio de aceptación:** BD accesible, tablas creadas, datos semilla presentes.

---

## Etapa 2 — Dominio y reglas de negocio ✅

**Entregables:**
- Entidades: `MateriaPrima`, `Producto`, `FormulaDetalle`, `Lote`, `LoteIngrediente`
- `FormulaCalculator` con BR-02 y BR-03
- Servicios de aplicación con BR-04 y BR-05
- Tests unitarios de dominio y aplicación

**Verificación:**
```powershell
dotnet test DXProductionManager.sln
```

**Criterio de aceptación:** 6 tests unitarios pasando; fórmulas inválidas rechazadas.

---

## Etapa 3 — API REST ✅

**Entregables:**
- Controllers: MateriasPrimas, Productos, Lotes
- Middleware de excepciones de dominio
- Swagger en desarrollo
- CORS para frontend

**Endpoints principales:**

| Método | Ruta | UC |
|--------|------|-----|
| GET/POST | `/api/materiasprimas` | UC-01 |
| GET/POST/PUT | `/api/productos` | UC-02 |
| POST | `/api/productos/validar-formula` | UC-02 |
| GET/POST | `/api/lotes` | UC-03 |
| POST | `/api/lotes/{id}/iniciar` | UC-03 |
| POST | `/api/lotes/{id}/cerrar` | UC-04 |
| GET | `/api/lotes/{id}/hoja-ruta` | UC-03 |

**Verificación:**
```powershell
dotnet run --project src/Dexter.ProductionManager.Api/DXClean.ProductionManager.Api.csproj
# Abrir http://localhost:8080/swagger
```

---

## Etapa 4 — Frontend Web HTML/JS ✅

**Entregables:**
- Dashboard con flujo guiado 1→2→3
- Inventario con barras visuales de stock y alertas
- Fórmulas con asistente de 3 pasos y medidor de 100%
- Producción con wizard secuencial, pipeline de estado e impresión de hoja de ruta

**Verificación:**
```powershell
docker compose up web -d --build
# Abrir http://localhost:5173
```

---

## Etapa 5 — Testing e integración ✅

**Entregables:**
- `DXClean.ProductionManager.Domain.Tests` — 4 tests
- `DXClean.ProductionManager.Application.Tests` — 2 tests
- `DXClean.ProductionManager.Integration.Tests` — Testcontainers + flujo E2E

**Verificación:**
```powershell
dotnet test DXProductionManager.sln
```

---

## Etapa 6 — Despliegue Docker completo ✅

**Entregables:**
- Dockerfiles para API y Web
- Nginx como reverse proxy
- Auto-migración al iniciar API

**Verificación:**
```powershell
docker compose up --build -d
docker compose ps
curl http://localhost:8080/api/materiasprimas
```

---

## Próximas etapas sugeridas (v1.1+)

El detalle de fases, roles, compuertas de calidad y registro de avance vive en **[SEGUIMIENTO_DESARROLLO.md](SEGUIMIENTO_DESARROLLO.md)** (documento vivo — actualizar al completar cada fase).

Resumen:

1. Autenticación y roles por actor (Administrador, Operador, Calidad)
2. Reportes PDF de trazabilidad por lote
3. Historial de movimientos de inventario
4. CI/CD con GitHub Actions (build + test + docker push)
