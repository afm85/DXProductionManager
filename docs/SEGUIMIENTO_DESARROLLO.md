# Script de seguimiento de desarrollo — DXClean Production Manager

> **Documento vivo.** Actualizar este archivo cada vez que se complete una fase, se implemente una funcionalidad nueva o cambien las fases consecuentes planificadas.

**Última actualización:** 2026-06-17  
**Versión actual del producto:** 1.0  
**Estado general:** MVP operativo desplegable en Docker — listo para evolución v1.1+

---

## Propósito

Este script permite a un equipo multidisciplinario retomar el desarrollo con contexto claro sobre:

- Qué está hecho y verificado
- Qué falta por implementar y en qué orden
- Qué rol lidera cada fase
- Qué pruebas **obligatorias** ejecutar antes de integrar cambios al repositorio

### Roles del equipo

| Rol | Responsabilidad principal en este proyecto |
|-----|---------------------------------------------|
| **Desarrollador senior** | Implementación en .NET 8, API, servicios, tests, integración frontend |
| **Arquitecto de software** | Decisiones de capas, contratos API, seguridad, CI/CD, revisión de acoplamiento |
| **Experto en BD** | Esquema PostgreSQL, migraciones EF Core, índices, transacciones, auditoría |
| **Experto en UX** | Flujos operador, accesibilidad, feedback visual, impresión, usabilidad en planta |

---

## Protocolo obligatorio antes de integrar al repositorio

> **Ningún cambio se mergea sin pasar las tres compuertas.** Documentar la fecha y resultado en la sección de la fase correspondiente.

### Compuerta 1 — Compilación

```powershell
dotnet build DXProductionManager.sln --configuration Release
```

**Criterio:** exit code 0, sin errores de compilación.

### Compuerta 2 — Pruebas unitarias e integración

```powershell
dotnet test DXProductionManager.sln --configuration Release --no-build
```

**Criterio:** todos los tests existentes en verde; nuevos tests obligatorios para lógica de negocio y endpoints nuevos.

### Compuerta 3 — Despliegue Docker

```powershell
docker compose down
docker compose up --build -d
docker compose ps
```

**Verificación funcional mínima post-despliegue:**

```powershell
# API responde
curl http://localhost:8080/api/materiasprimas

# Web accesible (navegador)
# http://localhost:5173
```

**Criterio:** los tres servicios (`postgres`, `api`, `web`) en estado healthy/running; smoke test manual o automatizado según la fase.

### Plantilla de registro por fase completada

Copiar y rellenar al cerrar cada fase:

```markdown
#### Verificación de cierre — Fase X.Y
- **Fecha:**
- **Responsable:**
- **Build Release:** ✅ / ❌
- **Tests (total / passing):**
- **Docker compose:** ✅ / ❌
- **Notas / incidencias:**
- **Commit / PR:**
```

---

## Inventario de fases — v1.0 (completadas)

| Fase | Nombre | Estado | Fecha cierre |
|------|--------|--------|--------------|
| 1.0 | Infraestructura y esquema de datos | ✅ Completada | 2026-06-17 |
| 2.0 | Dominio y reglas de negocio (BR-01 a BR-05) | ✅ Completada | 2026-06-17 |
| 3.0 | API REST (UC-01 a UC-04) | ✅ Completada | 2026-06-17 |
| 4.0 | Frontend web HTML/JS (4 páginas) | ✅ Completada | 2026-06-17 |
| 5.0 | Testing (9 tests: dominio, aplicación, integración E2E) | ✅ Completada | 2026-06-17 |
| 6.0 | Despliegue Docker completo (API + Web + PostgreSQL) | ✅ Completada | 2026-06-17 |
| **8.4** | UX operador v1.1 (cola unificada, pipeline producción, dialogs, compacto) | ✅ Completada | 2026-06-17 |

Detalle histórico de etapas 1–6: [STAGES.md](STAGES.md)

### Entregables v1.0 verificados

- Clean Architecture .NET 8 (Domain → Application → Infrastructure → Api)
- PostgreSQL 16 con `numeric(18,4)` y migraciones EF Core
- 3 controladores REST (~20 endpoints)
- 4 páginas web con UX operador (dashboard, inventario, fórmulas, producción)
- Flujo E2E: crear lote → iniciar → cerrar → descuento inventario
- Docker Compose funcional en puertos 5173 (web), 8080 (api), 5432 (postgres)

### Deuda técnica identificada en v1.0

| ID | Descripción | Impacto | Fase objetivo |
|----|-------------|---------|---------------|
| DT-01 | Sin autenticación ni autorización | Alto (seguridad) | 7.0 |
| DT-02 | Nomenclatura carpetas `Dexter.*` vs namespaces `DXClean.*` | Bajo (mantenimiento) | 7.4 |
| DT-03 | Campo `Motivo` en ajuste de stock no persistido | Medio (auditoría) | 8.0 |
| DT-04 | `EstadoFormula.Inactiva` sin UI/API | Medio (operación) | 8.1 |
| DT-05 | Swagger desactivado en entorno Docker | Bajo (DX) | 7.4 |
| DT-06 | Sin CI/CD automatizado | Alto (calidad continua) | 9.0 |
| DT-07 | Sin tests de frontend | Medio | 9.1 |

---

## Roadmap — fases consecuentes (v1.1+)

Las fases están ordenadas por dependencias. **No iniciar una fase sin haber cerrado la anterior** salvo acuerdo explícito del arquitecto.

---

### Fase 7.0 — Autenticación y autorización

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Alta |
| **Líder** | Arquitecto + Desarrollador senior |
| **Apoyo** | BD (tablas usuario/rol), UX (pantallas login, sesión expirada) |

**Objetivo:** proteger la API y la web con identidad y roles.

**Entregables propuestos:**

- [ ] ASP.NET Core Identity o JWT Bearer
- [ ] Roles: `Administrador`, `OperadorProduccion`, `Calidad`
- [ ] Matriz de permisos por endpoint (UC-01 a UC-04)
- [ ] Pantalla de login en frontend
- [ ] Middleware `[Authorize]` en controladores
- [ ] Migración BD: usuarios, roles, refresh tokens (si aplica)
- [ ] Tests de integración con usuario autenticado

**Criterios de aceptación UX:**

- Operador solo ve/edita módulos según rol
- Sesión expirada muestra mensaje claro y redirige a login
- No se expone información sensible en errores 401/403

**Fases consecuentes desbloqueadas:** 7.1 (HTTPS), 8.2 (auditoría por usuario)

#### Verificación de cierre — Fase 7.0
- **Fecha:** _pendiente_
- **Responsable:** _pendiente_
- **Build Release:** —
- **Tests:** —
- **Docker compose:** —
- **Notas:** —
- **Commit / PR:** —

---

### Fase 7.1 — HTTPS y hardening de despliegue

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Media |
| **Depende de** | 7.0 |
| **Líder** | Arquitecto |

**Entregables:**

- [ ] Certificado TLS (dev: self-signed; prod: reverse proxy o Let's Encrypt)
- [ ] Nginx terminación SSL
- [ ] Variables de entorno para secretos (no hardcodear `dxclean123` en prod)
- [ ] Documentar rotación de credenciales BD

**Fases consecuentes:** despliegue en LAN segura, 9.0 (CI con secrets)

---

### Fase 7.4 — Deuda técnica y DX (Developer Experience)

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Baja |
| **Líder** | Desarrollador senior |

**Entregables:**

- [ ] Unificar nomenclatura carpetas `Dexter.*` → `DXClean.*` (o documentar convención definitiva)
- [ ] Swagger disponible en Docker con flag de configuración
- [ ] `GET /api/materiasprimas/{id}` si el frontend lo requiere

---

### Fase 8.0 — Historial de movimientos de inventario

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Alta |
| **Líder** | Experto BD + Desarrollador senior |
| **Apoyo** | UX (vista timeline en inventario) |

**Objetivo:** trazabilidad completa de entradas/salidas de stock.

**Entregables:**

- [ ] Tabla `movimientos_inventario` (tipo, cantidad, motivo, referencia_lote_id nullable, usuario_id, timestamp)
- [ ] Persistir `Motivo` en ajustes manuales (DT-03)
- [ ] Descuento automático al cerrar lote genera movimiento de salida
- [ ] Endpoint `GET /api/materiasprimas/{id}/movimientos`
- [ ] UI: panel de historial por materia prima
- [ ] Tests de integración del flujo ajuste + cierre lote

**Modelo BD (borrador para revisión del experto BD):**

```
movimientos_inventario
  id, materia_prima_id, tipo (ENTRADA|SALIDA|AJUSTE),
  cantidad_kg, motivo, lote_id (FK nullable),
  usuario_id (FK nullable hasta fase 7.0),
  created_at
```

**Fases consecuentes:** 8.2 (auditoría completa), reportes de consumo por periodo

---

### Fase 8.1 — Gestión de estado de fórmulas (Activa/Inactiva)

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Media |
| **Depende de** | — (independiente) |
| **Líder** | UX + Desarrollador senior |

**Entregables:**

- [ ] Toggle o acción en UI de fórmulas
- [ ] Endpoint `PATCH /api/productos/{id}/estado`
- [ ] Bloquear creación de lotes con fórmulas inactivas (BR nueva)
- [ ] Filtro en catálogo: Activas / Inactivas / Todas
- [ ] Tests de regla de negocio

---

### Fase 8.2 — Auditoría de operaciones

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Media |
| **Depende de** | 7.0, 8.0 |
| **Líder** | Experto BD + Arquitecto |

**Entregables:**

- [ ] Tabla de eventos de auditoría (entidad, acción, usuario, payload JSON, timestamp)
- [ ] Registro en CREATE/UPDATE/DELETE de entidades críticas
- [ ] Vista de solo lectura para rol Calidad/Administrador

---

---

### Fase 8.3 — Reportes PDF de trazabilidad

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Media |
| **Líder** | Desarrollador senior + UX |
| **Apoyo** | Arquitecto (librería PDF, almacenamiento) |

**Entregables:**

- [ ] Generación PDF de hoja de ruta (alternativa/complemento a `window.print()`)
- [ ] Certificado de trazabilidad por lote finalizado (ingredientes, fechas, QC)
- [ ] Endpoint `GET /api/lotes/{id}/reporte-trazabilidad.pdf`
- [ ] Botón de descarga en UI de lotes finalizados

**Opciones técnicas a evaluar (Arquitecto):** QuestPDF, iTextSharp, DinkToPdf

---

#### Verificación de cierre — Fase 8.4
- **Fecha:** 2026-06-17
- **Responsable:** Implementación UX v1.1
- **Build Release:** ✅
- **Tests:** 9/9 passing
- **Docker compose:** pendiente verificación manual
- **Notas:** Cola unificada en Inicio, pipeline producción, dialogs secundarios, ajustes rápidos inventario, fórmulas con pestañas
- **Commit / PR:** pendiente integración usuario

---

### Fase 8.5 — Pulido UX post-feedback (opcional)

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Baja |
| **Líder** | Experto UX |

**Entregables propuestos:**

- [ ] Modo solo lectura en planta (requiere Fase 7.0 roles)
- [ ] Tutorial contextual primera visita por módulo
- [ ] Métricas de tiempo por operación en dashboard

---

### Fase 9.0 — CI/CD con GitHub Actions

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Alta |
| **Líder** | Arquitecto + Desarrollador senior |

**Entregables:**

- [ ] Workflow `.github/workflows/ci.yml`:
  - `dotnet build --configuration Release`
  - `dotnet test`
  - Build imágenes Docker (api, web)
- [ ] Workflow opcional de push a registry
- [ ] Badge de estado en README
- [ ] Falla el PR si alguna compuerta no pasa

**Nota:** esta fase automatiza el protocolo de tres compuertas definido arriba.

---

### Fase 9.1 — Tests de frontend y regresión visual

| Campo | Detalle |
|-------|---------|
| **Estado** | 🔲 Pendiente |
| **Prioridad** | Baja |
| **Líder** | UX + Desarrollador senior |

**Entregables:**

- [ ] Tests E2E con Playwright o Cypress (flujos críticos: crear MP, fórmula, lote)
- [ ] Checklist de regresión UX por release

---

## Matriz de responsabilidades por fase

| Fase | Dev Senior | Arquitecto | Experto BD | Experto UX |
|------|:----------:|:----------:|:----------:|:----------:|
| 7.0 Auth | ● | ● | ○ | ○ |
| 7.1 HTTPS | ○ | ● | — | — |
| 7.4 DX | ● | ○ | — | — |
| 8.0 Historial inventario | ● | ○ | ● | ○ |
| 8.1 Estado fórmulas | ● | — | ○ | ● |
| 8.2 Auditoría | ○ | ● | ● | ○ |
| 8.3 PDF trazabilidad | ● | ○ | ○ | ● |
| 9.0 CI/CD | ● | ● | — | — |
| 9.1 Tests frontend | ● | — | — | ● |

**Leyenda:** ● líder / ○ apoyo / — no requerido

---

## Orden de implementación recomendado

```mermaid
flowchart TD
    V10[v1.0 Completada] --> F70[Fase 7.0 Auth]
    F70 --> F71[Fase 7.1 HTTPS]
    F70 --> F82[Fase 8.2 Auditoría]
    V10 --> F80[Fase 8.0 Historial inventario]
    F80 --> F82
    V10 --> F81[Fase 8.1 Estado fórmulas]
    V10 --> F83[Fase 8.3 PDF trazabilidad]
    V10 --> F90[Fase 9.0 CI/CD]
    F90 --> F91[Fase 9.1 Tests frontend]
    V10 --> F74[Fase 7.4 DX - paralelo]
```

**Secuencia sugerida para retomar desarrollo:**

1. **Fase 9.0** (CI/CD) — si el equipo quiere compuertas automatizadas antes de features grandes  
2. **Fase 7.0** (Auth) — prerequisito de seguridad y auditoría  
3. **Fase 8.0** (Historial inventario) — valor operativo inmediato  
4. **Fase 8.1** (Estado fórmulas) — quick win independiente  
5. **Fase 8.3** (PDF) — entregable visible para calidad  
6. **Fase 8.2** (Auditoría) — consolidación  
7. **Fase 7.1, 7.4, 9.1** — según capacidad  

---

## Instrucciones de mantenimiento de este documento

### Cuándo actualizar

- Al **completar** cualquier fase (marcar ✅, rellenar verificación de cierre)
- Al **añadir** una nueva funcionalidad no prevista (crear sub-fase o incrementar número)
- Al **repriorizar** o **cancelar** fases (documentar motivo y fecha)
- Al **cambiar** criterios de aceptación acordados en reunión de equipo

### Qué actualizar

1. Tabla **Inventario de fases** (estado y fecha)
2. Sección de la fase: checkboxes `[x]`, bloque **Verificación de cierre**
3. Tabla **Deuda técnica** (cerrar ítems resueltos, añadir nuevos)
4. **Fases consecuentes** dentro de cada fase si el alcance cambió
5. [FUNCIONALIDADES_USUARIO.md](FUNCIONALIDADES_USUARIO.md) si hay impacto visible para operadores
6. [STAGES.md](STAGES.md) solo para hitos mayores de versión (v1.1, v2.0)

### Convención de estados

| Icono | Significado |
|-------|-------------|
| ✅ | Completada y verificada (3 compuertas) |
| 🔄 | En progreso |
| 🔲 | Pendiente |
| ⏸️ | Pausada / bloqueada |
| ❌ | Cancelada (documentar motivo) |

---

## Contexto rápido para onboarding (15 min)

```powershell
# Clonar y levantar stack completo
docker compose up --build -d

# Ejecutar tests
dotnet test DXProductionManager.sln

# URLs
# Web:     http://localhost:5173
# API:     http://localhost:8080/api/materiasprimas
# Swagger: http://localhost:8080/swagger  (solo Development local)
```

**Documentos de lectura obligatoria:**

1. [FUNCIONALIDADES_USUARIO.md](FUNCIONALIDADES_USUARIO.md) — qué hace el producto hoy  
2. [ARCHITECTURE.md](ARCHITECTURE.md) — capas y flujos UC-03/UC-04  
3. [DATABASE.md](DATABASE.md) — ER, transacciones, migraciones  
4. Este documento — qué hacer a continuación  

---

## Registro de cambios del script

| Fecha | Versión doc | Cambio | Autor |
|-------|-------------|--------|-------|
| 2026-06-17 | 1.0 | Creación inicial: inventario v1.0 + roadmap v1.1 (fases 7–9) | — |
