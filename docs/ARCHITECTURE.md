# Arquitectura de Software — DXClean Production Manager v1.0

## Visión general

Sistema web local para automatizar el cálculo de masa en producción química, gestionar inventario por lotes y garantizar trazabilidad de control de calidad.

```
┌─────────────────────────────────────────────────────────────┐
│                    Navegador (LAN/PC local)                  │
│              HTML + CSS + JavaScript (DXClean.Web)           │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP/JSON (REST)
┌──────────────────────────▼──────────────────────────────────┐
│              ASP.NET Core 8 Web API (DXClean.Api)          │
│  Controllers → Application Services → Domain Services        │
└──────────────────────────┬──────────────────────────────────┘
                           │ EF Core
┌──────────────────────────▼──────────────────────────────────┐
│                    PostgreSQL 16 (Docker)                    │
│         Transacciones ACID · numeric(18,4) · FK              │
└─────────────────────────────────────────────────────────────┘
```

## Principios arquitectónicos

### Clean Architecture (capas concéntricas)

1. **Domain** — Sin dependencias externas. Contiene entidades y lógica pura (`FormulaCalculator`).
2. **Application** — Orquesta casos de uso, define interfaces de repositorio, DTOs.
3. **Infrastructure** — Implementa persistencia con EF Core y PostgreSQL.
4. **Presentation** — API REST + UI estática HTML/JS.

### Decisiones de diseño

| Decisión | Justificación |
|----------|---------------|
| Web (Blazor) vs Escritorio | Acceso multi-estación en red local sin instalación por PC |
| HTML/JS estático vs Blazor | Más ligero, UX guiada paso a paso, fácil de mantener para operadores |
| PostgreSQL vs SQL Server | Requerimiento del proyecto; Docker gratuito y portable |
| EF Core Migrations | Versionado de esquema reproducible en CI/CD |
| Transacción explícita en cierre de lote | Garantiza BR-05 y atomicidad del descuento de inventario |
| `numeric(18,4)` | Elimina errores de punto flotante (BR-01) |

## Flujo de datos por caso de uso

### UC-03: Orden de pesaje

```
Operador → Web → POST /api/lotes
         → LoteService.CrearLoteAsync()
         → FormulaCalculator (BR-03)
         → ValidarStock (BR-04)
         → Persistir lote Planificado
```

### UC-04: Cierre de lote

```
Operador → POST /api/lotes/{id}/cerrar
         → UnitOfWork.ExecuteInTransactionAsync()
            ├── Validar estado En Proceso
            ├── Descontar stock por ingrediente
            ├── Registrar pH y densidad efectiva
            └── Marcar Finalizado (inmutable)
         → COMMIT o ROLLBACK completo
```

## Trazabilidad (BR-05)

Un lote finalizado mantiene:

- Código de lote único
- Producto y fórmula aplicada
- Ingredientes con kilos requeridos y consumidos
- pH efectivo y densidad efectiva medidos
- Fechas de creación y cierre

Consulta inversa: `Lote → LoteIngredientes → MateriasPrimas` con cantidades exactas.

## Seguridad (fase futura)

La v1.0 opera en red local confiable. Extensiones recomendadas:

- Autenticación JWT con roles (Administrador, Producción, Calidad)
- HTTPS con certificado local
- Auditoría de cambios

## Despliegue Docker

`docker-compose.yml` orquesta tres servicios:

- **postgres** — Base de datos persistente
- **api** — Backend .NET con auto-migración al iniciar
- **web** — Nginx sirviendo HTML/CSS/JS con proxy `/api/` → API
