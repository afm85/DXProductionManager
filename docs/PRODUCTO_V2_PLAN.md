# Plan de producto v2 — DXClean Production Manager

> **Documento de visión, arquitectura y roadmap.**  
> **Última actualización:** 2026-06-17  
> **Estado:** Propuesta para revisión del equipo

---

## 1. Reposicionamiento del producto

### 1.1.1 Propuesta de valor (versión base)

**Facilitar la elaboración por volumen de una formulación**, sin fricción operativa:

1. El usuario elige una **fórmula** (receta validada al 100 %).
2. Indica el **volumen a producir** (litros).
3. El sistema genera una **guía de elaboración** clara:
   - Materias primas y cantidades exactas (Kg, g, ml según aplique).
   - Pasos de fabricación escalados al volume.
   - Recomendaciones de uso, enfoque y notas de la fórmula.
   - **Costo estimado** de la formulación de referencia (1 L) y del volumen indicado.
4. La guía puede **visualizarse e imprimirse** en un formato limpio, legible en planta (sin saturación visual).

### 1.2 Qué deja de ser el foco (versión base)

| Funcionalidad actual | Decisión v2 base | Versión PRO |
|---------------------|----------------|-------------|
| Lotes planificados / en proceso / finalizados | Oculto o marcado como «Próximamente PRO» | Control por lote completo |
| Descuento automático de inventario al cerrar lote | No en flujo principal | Sí, con trazabilidad |
| Trazabilidad pH / densidad efectiva por lote | No en flujo principal | Sí |
| Códigos de lote únicos | No en flujo principal | Sí |

El módulo de lotes **permanece en el código** como base técnica; la UI y la documentación de usuario lo tratan como funcionalidad PRO futura.

### 1.3 Flujo principal propuesto (UX)

```
Inicio → Elaborar (nuevo módulo estrella)
           ├── 1. Seleccionar fórmula
           ├── 2. Indicar volumen (L) + vista previa en vivo
           ├── 3. Guía de elaboración (pantalla + impresión)
           └── [Opcional] Ajustar stock manualmente desde inventario

Inventario → Catálogo MP + stock + costos/Kg
Fórmulas   → Definir / editar recetas + procedimientos + costos ref.
```

**Nombre sugerido del módulo:** «Elaborar» o «Producción por volumen» (evitar confusión con «lotes PRO»).

---

## 2. Guía de elaboración — requisitos funcionales

### 2.1 Contenido de la guía (pantalla e impresión)

| Sección | Contenido |
|---------|-----------|
| Encabezado | Marca del cliente (logo, nombre), fórmula, fecha, volumen objetivo |
| Resumen | Volumen (L / ml), masa total estimada (Kg), densidad teórica |
| Lista de materias primas | #, nombre, %, Kg, g, ml; orden sugerido de pesaje |
| Costos | Costo ref. 1 L, costo del volumen indicado, desglose por MP (opcional colapsado) |
| Procedimiento | Pasos numerados escalados (texto de instrucción; volúmenes en notas si aplica) |
| Recomendaciones | Uso recomendado, enfoque, descripción (desde fórmula) |
| Pie | «Generado por [marca app]» — configurable en PRO / white-label |

### 2.2 Reglas de cálculo (reutilizar dominio existente)

- **BR-01:** precisión 4 decimales en Kg.
- **BR-02:** fórmula al 100 %.
- **BR-03:** masa = litros × densidad teórica.
- **Escalado:** `cantidad = cantidad_ref × (volumen_objetivo / volumen_referencia)`.
- **Costo MP:** `costo_ingrediente = kilos_requeridos × costo_por_kg` (de catálogo).
- **Costo total:** suma de ingredientes + adicionales configurables (fase posterior).

### 2.3 Impresión

- Hoja CSS `@media print` dedicada (`print-elaboracion.css` o bloque en `styles.css`).
- Una o dos páginas máximo para volúmenes típicos.
- Sin menú lateral, sin botones, tipografía legible (11–12 pt).
- Opción «Imprimir» y «Vista previa de impresión» en navegador.
- Fase PRO: exportar PDF con logo del cliente (server-side o print-to-PDF).

### 2.4 Entregables técnicos (fase 10.0 — Elaboración por volumen)

- [ ] Página `elaborar.html` (o refactor de `lotes.html` como wizard sin persistencia de lote).
- [ ] Endpoint `GET /api/productos/{id}/guia-elaboracion?volumenLitros=X` (DTO unificado).
- [ ] Servicio `GuiaElaboracionService` (cálculos + costos + procedimientos).
- [ ] Vista impresión optimizada.
- [ ] Dashboard: CTA principal «Elaborar fórmula» en lugar de «Crear lote».
- [ ] Documentar UC-05 «Generar guía de elaboración por volumen».
- [ ] Tests: escalado, costos, suma 100 %.

---

## 3. Control por lote — definición PRO (pendiente de implementación)

> **Estado:** Documentado. **No implementar en versión base.**  
> **Código existente:** entidades `Lote`, `LoteIngrediente`, UC-03/UC-04, reglas BR-04/BR-05.

### 3.1 Propósito del módulo PRO

Registrar la **ejecución real** de una producción: qué se pesó, cuándo, con qué calidad, y actualizar inventario con trazabilidad auditable.

### 3.2 Flujo PRO propuesto

```
Planificar lote (volumen + fórmula)
    → Hoja de pesaje impresa / en pantalla
    → Iniciar lote (estado: En proceso)
    → Cierre con QC (pH, densidad medida, observaciones)
    → Descuento transaccional de inventario (BR-05)
    → Lote finalizado (inmutable)
    → Consulta histórica / trazabilidad inversa
```

### 3.3 Datos adicionales PRO (respecto a guía simple)

| Campo | Descripción |
|-------|-------------|
| Código de lote | Identificador único (ej. `LT-2026-00123`) |
| Estado | Planificado → En proceso → Finalizado / Cancelado |
| Fechas | Creación, inicio, cierre |
| Ingredientes consumidos | Kg requeridos vs Kg consumidos (ajuste manual) |
| QC | pH efectivo, densidad efectiva |
| Operador | Usuario que inició / cerró (requiere auth) |
| Auditoría | Log de cambios de estado |

### 3.4 Criterios de activación PRO

- Licencia o flag `Features:LoteControl=true` en configuración del tenant.
- UI: pestaña o módulo «Lotes» visible solo si PRO activo.
- API: endpoints de lotes retornan `403` si tenant no tiene feature.

### 3.5 Valor para el cliente PRO

- Cumplimiento y trazabilidad ante auditorías.
- Conciliación inventario vs producción real.
- Historial por producto / periodo.
- Base para etiquetas con código de lote (fase PRO+).

---

## 4. Costos de producción

### 4.1 Versión base (incluir en guía de elaboración)

| Métrica | Fórmula |
|---------|---------|
| Costo ingredientes (1 L ref.) | Σ (kg_ingrediente_ref × costo_por_kg) |
| Costo total volumen V | costo_ref × (V / volumen_referencia) |
| Costo unitario ($/L) | costo_total / V |

**Fuente de datos:** `MateriaPrima.CostoPorKg` (ya existe). Si costo = 0, mostrar «—» y sugerir completar en inventario.

### 4.2 Vista en UI

- En fórmulas (resumen): costo estimado por 1 L.
- En elaborar: costo del volumen indicado + tabla opcional por ingrediente.
- En inventario: indicador si falta costo para calcular.

### 4.3 PRO (extensiones)

- Múltiples proveedores con costos alternativos.
- Costos indirectos (energía, mano de obra, empaque).
- Margen objetivo vs precio de venta por presentación.
- Histórico de costo (variación en el tiempo).

---

## 5. Multi-usuario y multi-tenant

### 5.1 Modelo conceptual

Un **usuario = un cliente (tenant)** que:

- Tiene sus propias materias primas, fórmulas y configuración.
- **No ve ni conoce** a otros tenants (aislamiento estricto).
- Puede personalizar marca (nombre, logo, colores) — white-label lite.

No hay red social, directorio de usuarios ni datos compartidos entre clientes.

### 5.2 Estrategia de despliegue (dos modos, un código)

| Modo | Descripción | Internet | Ideal para |
|------|-------------|----------|------------|
| **Standalone** | Docker local / LAN, 1 tenant implícito | No requerido | Taller, planta pequeña, implementador onsite |
| **SaaS multi-tenant** | API central, muchos tenants | Requerido | Suscripción, actualizaciones centralizadas |

**Principio:** el mismo binario/API; el modo se elige por configuración (`Deployment:Mode=Standalone|Saas`).

### 5.3 Modelo de datos — tenant

Nueva entidad:

```text
Tenant
  Id (uuid)
  NombreComercial
  Slug (único, para login SaaS)
  Plan (Free | Pro)
  FeaturesJson (flags: LoteControl, MultiUsuario, etc.)
  FechaCreacion

TenantBranding
  TenantId
  LogoUrl / LogoBlob
  ColorPrimario
  NombreAppMostrado
```

**Columna `TenantId`** (uuid, NOT NULL, indexada) en:

- `MateriaPrima`
- `Producto` (+ cascada lógica en detalles vía FK)
- `Lote` (PRO)
- `Usuario` (cuando exista auth)

**EF Core:** filtro global `HasQueryFilter(e => e.TenantId == _currentTenantId)`.

### 5.4 Autenticación (fase 7.0 revisada)

| Modo | Auth |
|------|------|
| Standalone | Usuario admin local opcional; o sin login (MVP LAN confiable) + tenant fijo en env |
| SaaS | JWT con claims `sub`, `tenant_id`, `plan` |

Roles **por tenant** (no globales):

- `Admin` — config, branding, usuarios, todo el catálogo.
- `Operador` — elaborar, ver fórmulas, ajustar stock (sin borrar tenant).
- `SoloLectura` — ver guías e inventario (PRO).

### 5.5 Aislamiento y seguridad

- Todo query de negocio filtrado por `TenantId`.
- Tests de integración: tenant A no accede datos de tenant B (IDOR).
- Subida de logo: almacenamiento por tenant (`/storage/{tenantId}/logo.png`).
- Rate limiting por tenant en SaaS.

### 5.6 Standalone sin internet

| Componente | Offline |
|------------|---------|
| PostgreSQL en Docker | ✅ |
| API + Web en LAN | ✅ |
| Login (credenciales locales) | ✅ |
| Actualizaciones | Manual (nueva imagen Docker) |
| SaaS / licencia online | Opcional phone-home (PRO); no bloquear uso base offline |

**Alternativa portable (fase futura):** SQLite embebido + single exe (más complejo; evaluar después de tenant abstraction).

### 5.7 Fases de implementación multi-tenant

| Fase | Entregable |
|------|------------|
| **7.0a** | Entidad `Tenant`, migración, seed tenant default standalone |
| **7.0b** | `TenantId` en MP y Producto + query filters |
| **7.0c** | JWT + registro/login SaaS (opcional) |
| **7.0d** | `TenantBranding` + UI (logo, título, color CSS variables) |
| **7.0e** | Feature flags (`Plan`, `FeaturesJson`) |
| **7.0f** | Tests aislamiento cross-tenant |

---

## 6. Funcionalidades PRO — propuesta comercial

### 6.1 Tier sugerido

| | **Base (Free / standalone)** | **PRO** |
|---|------------------------------|---------|
| Catálogo MP + fórmulas | ✅ | ✅ |
| Guía elaboración por volumen + impresión | ✅ | ✅ |
| Costos estimados | ✅ | ✅ |
| Branding básico (nombre) | ✅ | ✅ |
| Control por lote + trazabilidad | ❌ | ✅ |
| Planificador multi-fórmula + lista compras proveedor | ❌ | ✅ | Ver [PRO_PEDIDOS_Y_REQUISICIONES.md](PRO_PEDIDOS_Y_REQUISICIONES.md) |
| Histórico movimientos inventario | ❌ | ❌ / ✅ |
| Multi-usuario por tenant | 1 usuario | ✅ |
| Logo + colores white-label | Limitado | ✅ |
| PDF export branded | ❌ | ✅ |
| Backup / export datos tenant | Manual BD | ✅ asistido |
| Soporte / actualizaciones | Comunidad | Prioritario |

### 6.2 PRO destacado: carrito de producción y requisición a proveedor

> **Especificación completa:** [PRO_PEDIDOS_Y_REQUISICIONES.md](PRO_PEDIDOS_Y_REQUISICIONES.md)

Metáfora **carrito de compras / Generar pedido**:

1. Por cada fórmula + volumen: generar guía de fabricación y/o **Agregar al pedido**.
2. El **pedido de producción** acumula N fórmulas (líneas independientes).
3. **Generar requisición** consolida todas las MP (BR-06): misma MP en varias fórmulas → una sola cantidad total.
4. Preview con desglose por fórmula + tabla consolidada para proveedor; export PDF/CSV.

**Valor:** sustituye el Excel semanal de compras; diferenciador principal del tier PRO.

### 6.3 Otras ideas PRO atractivas

| Feature | Por qué vende |
|---------|---------------|
| Versionado de fórmulas | Historial «qué receta se usó el día X» |
| Etiquetas con QR/código lote | Trazabilidad retail / B2B |
| Alertas stock + sugerencia compra | Operación proactiva |
| Roles y auditoría por usuario | Plantas con varios operadores |
| Integración email/WhatsApp lista compras | Flujo real del cliente |
| Plantillas de fórmula sector higiene | Onboarding rápido (marketplace interno) |
| API read-only para ERP | Integraciones enterprise |
| Modo kiosko en tablet | Planta sin teclado |

---

## 7. Cambios concretos sobre el código actual

### 7.1 Prioridad alta (v2.0 — núcleo de producto)

1. **Nuevo UC-05** — Guía de elaboración por volumen (API + UI + impresión).
2. **Reorientar dashboard** — CTA «Elaborar» como acción principal.
3. **Ocultar / etiquetar lotes** — `lotes.html` → badge PRO o ruta deshabilitada en plan Free.
4. **Costos en guía** — servicio de costeo usando `CostoPorKg`.
5. **Documentación usuario** — actualizar `FUNCIONALIDADES_USUARIO.md` con nuevo flujo.

### 7.2 Prioridad media (v2.1 — tenant + branding)

1. Migración multi-tenant (`TenantId`).
2. Config standalone: `TENANT_ID` fijo en docker-compose.
3. Pantalla configuración: nombre empresa, logo.
4. CSS variables desde branding.

### 7.3 Prioridad posterior (v2 PRO)

1. Feature flags y módulo lotes reactivado.
2. Planificador multi-fórmula + export compras.
3. Auth multi-usuario por tenant.
4. PDF server-side.

### 7.4 Qué NO hacer ahora

- No eliminar código de lotes (base PRO).
- No over-engineer SaaS antes de standalone sólido.
- No sincronización cloud compleja hasta definir licenciamiento.

---

## 8. Roadmap resumido

```text
v1.1 UX (actual)     → inventario + fórmulas pulidas
v2.0 Elaborar        → guía por volumen + impresión + costos  ★ foco
v2.1 Tenant          → aislamiento + branding standalone
v2.2 Auth            → login por tenant (SaaS-ready)
v3.0 PRO Lotes       → control por lote (código existente + flags)
v3.1 PRO Compras     → carrito + requisición consolidada (UC-06 a UC-11)
v3.2 PRO Analytics   → históricos, márgenes, export PDF
```

---

## 9. Riesgos y mitigaciones

| Riesgo | Mitigación |
|--------|------------|
| Confusión lotes vs elaborar | Renombrar UI; documentación clara; PRO badge |
| Multi-tenant tarde = refactor costoso | Introducir `TenantId` antes de SaaS; default en standalone |
| Impresión inconsistente entre navegadores | CSS print probado Chrome/Edge; PDF PRO |
| Cliente espera offline total | Docker standalone documentado; no depender de CDN externo |
| Scope creep PRO | Feature flags; una feature PRO por release |

---

## 10. Decisiones abiertas (requieren acuerdo)

1. ¿Renombrar `lotes.html` → `elaborar.html` o convivencia temporal?
2. ¿Standalone sin login (LAN) es aceptable para v2.0 o auth es obligatorio?
3. ¿Plan Free incluye límite de fórmulas/MP?
4. ¿Licencia PRO: activación online vs clave offline?
5. ¿Moneda única (MXN/USD) configurable por tenant?

---

## Referencias

- [FUNCIONALIDADES_USUARIO.md](FUNCIONALIDADES_USUARIO.md) — estado v1.0
- [SEGUIMIENTO_DESARROLLO.md](SEGUIMIENTO_DESARROLLO.md) — fases técnicas
- [ARCHITECTURE.md](ARCHITECTURE.md) — capas y UC actuales
- Entidades PRO existentes: `Lote`, `LoteIngrediente`, `EstadoLote`
