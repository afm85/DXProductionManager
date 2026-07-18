# Modelo de Base de Datos — PostgreSQL

## Diagrama entidad-relación

```mermaid
erDiagram
    MATERIAS_PRIMAS ||--o{ FORMULA_DETALLES : "compone"
    PRODUCTOS ||--o{ FORMULA_DETALLES : "define"
    PRODUCTOS ||--o{ LOTES : "produce"
    LOTES ||--o{ LOTE_INGREDIENTES : "requiere"
    MATERIAS_PRIMAS ||--o{ LOTE_INGREDIENTES : "consume"

    MATERIAS_PRIMAS {
        int id PK
        varchar nombre UK
        numeric costo_por_kg
        numeric stock_actual_kg
        numeric punto_reorden
        timestamp fecha_creacion
    }

    PRODUCTOS {
        int id PK
        varchar nombre UK
        varchar descripcion
        numeric densidad_teorica
        int estado
        timestamp fecha_creacion
    }

    FORMULA_DETALLES {
        int id PK
        int producto_id FK
        int materia_prima_id FK
        numeric porcentaje
    }

    LOTES {
        int id PK
        varchar codigo_lote UK
        int producto_id FK
        numeric litros_deseados
        numeric masa_total_kg
        int estado
        numeric ph_efectivo
        numeric densidad_efectiva
        timestamp fecha_creacion
        timestamp fecha_cierre
    }

    LOTE_INGREDIENTES {
        int id PK
        int lote_id FK
        int materia_prima_id FK
        numeric kilos_requeridos
        numeric kilos_consumidos
    }
```

## Tipos de datos

Todos los campos de peso, porcentaje y costo usan **`numeric(18,4)`** (equivalente a `DECIMAL(18,4)` en SQL Server).

## Estados

### Producto (estado fórmula)
| Valor | Nombre |
|-------|--------|
| 1 | Activa |
| 2 | Inactiva |

### Lote
| Valor | Nombre |
|-------|--------|
| 1 | Planificado |
| 2 | En Proceso |
| 3 | Finalizado (inmutable) |

## Transacción de cierre de lote (UC-04)

El descuento de inventario se ejecuta dentro de `BEGIN TRANSACTION` vía `UnitOfWork.ExecuteInTransactionAsync`:

```sql
-- Pseudocódigo equivalente
BEGIN;
  -- Por cada ingrediente del lote
  UPDATE materias_primas SET stock_actual_kg = stock_actual_kg - :kilos WHERE id = :mp_id;
  UPDATE lote_ingredientes SET kilos_consumidos = kilos_requeridos WHERE id = :ing_id;
  -- Actualizar lote
  UPDATE lotes SET estado = 3, ph_efectivo = :ph, densidad_efectiva = :dens, fecha_cierre = NOW();
COMMIT;
-- ROLLBACK automático si cualquier paso falla
```

## Datos semilla

| Materia Prima | Stock (Kg) | Stock mínimo |
|---------------|------------|---------|
| Agua Desionizada | 5000 | 500 |
| Surfactante Aniónico | 800 | 100 |
| Fragancia Limón | 50 | 10 |
| Conservante | 30 | 5 |

**Producto:** Detergente Líquido Multiusos (densidad 1.0200 Kg/L)
- Agua 85% + Surfactante 10% + Fragancia 3.5% + Conservante 1.5% = **100%**

## Comandos útiles

```powershell
# Aplicar migraciones
dotnet ef database update --project src/Dexter.ProductionManager.Infrastructure/DXClean.ProductionManager.Infrastructure.csproj --startup-project src/Dexter.ProductionManager.Api/DXClean.ProductionManager.Api.csproj

# Crear nueva migración
dotnet ef migrations add NombreMigracion --project src/Dexter.ProductionManager.Infrastructure/DXClean.ProductionManager.Infrastructure.csproj --startup-project src/Dexter.ProductionManager.Api/DXClean.ProductionManager.Api.csproj
```

## Conexión

```
Host=localhost;Port=5432;Database=dxclean_production;Username=dxclean;Password=dxclean123
```
