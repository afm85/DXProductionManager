# Feature flags — habilitar / deshabilitar capacidades PRO

> **Estado:** implementado en frontend (v10.2). Backend y permisos por tenant: fase 7.x.  
> **Relacionado:** [PRODUCTO_V2_PLAN.md](PRODUCTO_V2_PLAN.md), [PRO_PEDIDOS_Y_REQUISICIONES.md](PRO_PEDIDOS_Y_REQUISICIONES.md)

---

## 1. Objetivo

Separar la **versión Free** (elaboración por volumen, inventario, fórmulas, costos) de las **capacidades PRO** (lotes, carrito, requisiciones) sin eliminar código del repositorio.

La UI debe ocultar por completo lo PRO cuando la feature está deshabilitada. El código PRO permanece para activarse por configuración, tenant o rol más adelante.

---

## 2. Catálogo de features

| Clave | Tier | Descripción | Estado UI |
|-------|------|-------------|-----------|
| `loteControl` | PRO | Planificar / iniciar / cerrar lotes, hoja de pesaje, trazabilidad pH/densidad, descuento inventario | Oculto por defecto |
| `pedidoProduccion` | PRO | Carrito multi-fórmula (pedido de producción) | No implementado (flag reservado) |
| `requisicionProveedor` | PRO | Requisición consolidada a proveedor | No implementado (flag reservado) |
| `exportRequisicion` | PRO | Export PDF/CSV requisición, white-label avanzado | No implementado (flag reservado) |

---

## 3. Comportamiento actual (Free)

Con todas las features en `false` (valor por defecto):

| Elemento | Acción |
|----------|--------|
| Menú **Lotes** | No aparece |
| Botón **Continuar lote** (sidebar) | No aparece |
| Tarjeta **Lotes en proceso** (Inicio) | Eliminada; grid pasa a 2 columnas |
| Cola de pendientes | Solo alertas de stock bajo (sin tareas de lote) |
| Fórmulas — acción ⚖ Producir | Oculta; ⚗ Elaborar es la acción principal |
| Drawer fórmula — botón Producir | Sustituido por **Elaborar** |
| Página `lotes.html` | Redirige a `elaborar.html` |

La API de lotes (`/api/lotes/*`) **sigue existiendo**; no se expone en la UI Free. En fase multi-tenant se protegerá también en backend.

---

## 4. Cómo habilitar features (hoy)

### 4.1 Configuración estática — `config.js`

Archivo: `src/DXClean.ProductionManager.Web/public/js/config.js`

```javascript
window.DXCLEAN_CONFIG = {
  apiBase: '...',
  features: {
    loteControl: true,        // activa módulo Lotes
    pedidoProduccion: false,
    requisicionProveedor: false,
    exportRequisicion: false
  }
};
```

Tras cambiar, reconstruir contenedor web o recargar con Ctrl+F5.

### 4.2 Query string (pruebas rápidas)

Activar una o más features en la URL actual:

```
http://localhost:5173/index.html?features=loteControl
http://localhost:5173/formulas.html?features=loteControl,pedidoProduccion
```

Desactivar explícitamente:

```
?featuresOff=loteControl
```

### 4.3 localStorage (override de desarrollo)

En consola del navegador:

```javascript
localStorage.setItem('dxclean:featuresOverride', JSON.stringify({ loteControl: true }));
location.reload();
```

Para volver al default Free:

```javascript
localStorage.removeItem('dxclean:featuresOverride');
location.reload();
```

---

## 5. Implementación técnica (frontend)

| Archivo | Rol |
|---------|-----|
| `js/features.js` | Resuelve flags: defaults → `config.js` → query string → localStorage |
| `js/config.js` | Defaults Free (`features.* = false`) |
| `js/layout.js` | Filtra ítems de menú por `feature` |
| `js/dashboard.js` | Omite API lotes y tarjeta estadística |
| `js/ops-shared.js` | Cola sin tareas de lote si `loteControl` off |
| `js/formulas.js` | Acciones y botones condicionados |
| `js/lotes.js` | `guardPage('loteControl')` al cargar |

### API JavaScript

```javascript
DXCleanFeatures.isEnabled('loteControl');     // boolean
DXCleanFeatures.all();                         // objeto con todos los flags
DXCleanFeatures.guardPage('loteControl', url); // redirect si off
DXCleanFeatures.applyDom(root);                // [data-feature] / [data-feature-required]
```

### Atributos HTML (opcional)

```html
<button data-feature="loteControl">Solo PRO</button>
<section data-feature-required="pedidoProduccion">Se elimina del DOM si off</section>
```

---

## 6. Propuesta futura — tenant, permisos y backend

### 6.1 Modelo de datos (fase 7.x)

```
Tenant
  ├── Plan: Free | Pro | Enterprise
  ├── Features: { loteControl, pedidoProduccion, ... }  // override fino
  └── Usuarios con roles
```

| Rol | Free típico | PRO típico |
|-----|-------------|------------|
| Operador | Elaborar, inventario | + lotes, carrito |
| Administrador | + fórmulas, costos | + requisiciones, export |
| Calidad | — | + cierre QC lotes |

### 6.2 Flujo de resolución de flags (propuesto)

```
1. GET /api/me  →  { tenantId, plan, features: { ... }, roles: [...] }
2. Frontend: merge(api.features, config.localDevOverrides)
3. DXCleanFeatures.init(sessionFeatures)
4. Backend: [Authorize(Policy = "Feature:LoteControl")] en LotesController
```

### 6.3 Prioridad de overrides (de menor a mayor)

1. Defaults en `features.js` (todo PRO = false)
2. `config.js` (despliegue / standalone)
3. Respuesta API `/api/me` o `/api/tenant/features` (producción)
4. Query string / localStorage (solo desarrollo; deshabilitar en prod)

### 6.4 UI upgrade (cuando exista billing)

Si el usuario Free pulsa una acción PRO futura:

- Mostrar diálogo «Disponible en plan PRO» con enlace a upgrade
- No redirigir silenciosamente (solo en páginas directas como `lotes.html`)

---

## 7. Mapa UI ↔ feature

| UI | Feature |
|----|---------|
| Nav Lotes | `loteControl` |
| Continuar lote | `loteControl` |
| Stat lotes inicio | `loteControl` |
| Cola cerrar/iniciar lote | `loteControl` |
| Producir lote (fórmulas) | `loteControl` |
| Icono carrito topbar (futuro) | `pedidoProduccion` |
| Generar requisición (futuro) | `requisicionProveedor` |
| Export PDF requisición (futuro) | `exportRequisicion` |

---

## 8. Checklist al añadir una feature PRO

- [ ] Registrar clave en `FEATURE_DEFAULTS` y `FEATURE_META` (`features.js`)
- [ ] Documentar en este archivo y en `PRODUCTO_V2_PLAN.md`
- [ ] Envolver navegación, botones y páginas con `isEnabled` / `guardPage`
- [ ] Añadir policy en API cuando exista auth
- [ ] Test: UI Free no muestra la feature; con `?features=...` sí aparece

---

## 9. Resumen

| Pregunta | Respuesta |
|----------|-----------|
| ¿Qué ve el usuario Free hoy? | Elaborar, inventario, fórmulas, costos — sin lotes ni menciones PRO |
| ¿Cómo activo PRO en dev? | `config.js`, `?features=loteControl` o localStorage |
| ¿Cuándo permisos reales? | Fase 7.x multi-tenant + `/api/me` |
| ¿Se borró código de lotes? | No — solo oculto en UI |
