# Funcionalidades disponibles para usuarios — DXClean Production Manager v1.0

Documento orientado a operadores de planta, supervisores de producción y stakeholders que necesitan entender qué puede hacer el sistema hoy, sin entrar en detalle técnico de implementación.

**Última actualización:** 2026-06-17  
**Versión del producto:** 1.0  
**Acceso:** aplicación web local (sin login; red LAN o PC local)

---

## Perfil de usuario objetivo

Operador o supervisor de producción química de higiene que necesita:

- Controlar inventario de materias primas en kilogramos
- Definir y mantener fórmulas de producto (recetas al 100 %)
- Planificar lotes de producción, imprimir hojas de pesaje y cerrar lotes con trazabilidad

---

## Resumen de módulos

| Módulo | Página | Propósito principal |
|--------|--------|---------------------|
| Inicio | `index.html` | Panel operativo con pendientes y alertas |
| Inventario | `materias-primas.html` | Catálogo y stock de materias primas |
| Fórmulas | `formulas.html` | Recetas, procedimientos y precios de producto |
| Producción | `lotes.html` | Órdenes de pesaje, pipeline de lotes e impresión |

**Navegación:** menú lateral fijo (Inicio → Inventario → Fórmulas → Producción). En móvil, menú colapsable.

**Atajos de teclado globales:**

| Atajo | Acción |
|-------|--------|
| `/` | Enfocar búsqueda del catálogo activo |
| `N` | Crear nuevo registro (según página) |
| `E` | Editar registro seleccionado |
| `Ctrl + Enter` | Guardar formulario abierto |

---

## 1. Inicio (Dashboard)

**URL:** http://localhost:5173/ (o `index.html`)

### Qué ve el usuario

- **Contadores:** cantidad de materias primas, fórmulas activas y lotes en proceso
- **Pendientes operativos:**
  - Lotes planificados → acciones para iniciar o imprimir hoja de ruta
  - Lotes en proceso → acción para cerrar con datos de calidad
  - Alertas de stock bajo → enlace directo al ajuste de inventario
- **Acciones rápidas:** accesos directos a crear materia prima, fórmula o lote

### Flujo guiado

El panel refuerza el orden operativo recomendado:

1. Verificar / reabastecer inventario  
2. Confirmar fórmulas activas  
3. Crear y ejecutar lotes de producción  

---

## 2. Inventario (Materias primas)

**URL:** `materias-primas.html`  
**Caso de uso:** UC-01 — Gestión de inventario

### Funcionalidades

| Acción | Descripción |
|--------|-------------|
| Listar catálogo | Tabla con nombre, stock actual y estado (sin columna de stock mínimo) |
| Buscar y ordenar | Búsqueda por texto; orden por columnas |
| Filtrar | Todas / Stock bajo / Stock OK |
| Crear materia prima | Nombre, stock inicial; **stock mínimo** y costo en opciones colapsadas |
| Editar | Nombre, costo; **stock mínimo** (umbral de alerta) en opciones avanzadas |
| Ajustar stock | Incremento o decremento rápido en kg (+/−) |
| Eliminar | Solo si la materia prima no está referenciada en fórmulas o lotes |

### Indicadores visuales

- Barra de nivel de stock respecto al **stock mínimo** configurado
- Destacado visual cuando el stock está por debajo del umbral configurado

### Enlaces directos (deep links)

| Parámetro URL | Efecto |
|---------------|--------|
| `?nuevo=1` | Abre formulario de alta |
| `?stock=bajo` | Activa filtro de stock bajo |
| `?ajustar={id}&sugerido={kg}` | Abre ajuste con cantidad sugerida |

### Reglas que aplica el sistema

- **BR-01:** todos los pesos se manejan con precisión de 4 decimales (kg)
- El stock no puede quedar negativo al cerrar un lote (validación en producción)

---

## 3. Fórmulas (Productos)

**URL:** `formulas.html`  
**Caso de uso:** UC-02 — Definición y validación de fórmulas

### Funcionalidades

| Acción | Descripción |
|--------|-------------|
| Listar productos | Catálogo con densidad, suma de porcentajes y estado |
| Ver detalle | Panel lateral (drawer) con fórmula completa |
| Crear / editar producto | Asistente multi-paso |
| Gestionar ingredientes | Materia prima + porcentaje; validación al 100 % |
| Procedimientos | Pasos de fabricación (número, proceso, instrucción) |
| Precios por presentación | Concepto, rangos de precio, márgenes, precios de venta |
| Validar fórmula | Comprobación explícita de que los porcentajes suman 100 % |
| Eliminar producto | Solo si no tiene lotes asociados |
| Cálculos de referencia | Conversión ml/g según densidad del producto |

### Asistente de creación/edición (pasos)

1. **Datos del producto** — nombre, descripción, enfoque, densidad teórica, márgenes  
2. **Ingredientes** — medidor visual del 100 %; bloqueo si la suma es incorrecta  
3. **Procedimiento y precios** — pasos de fabricación y presentaciones comerciales  

### Reglas que aplica el sistema

- **BR-02:** la suma de porcentajes de ingredientes debe ser exactamente 100,0000 %
- Un producto puede estar **Activa** o **Inactiva** (estado en dominio; desactivación desde UI pendiente en v1.1)

### Datos precargados (seed)

El sistema incluye **15 fórmulas** y **72 materias primas** importadas desde Excel (`database/seed_formulas.json`), listas para operación en planta.

### Enlaces directos

| Parámetro URL | Efecto |
|---------------|--------|
| `?nuevo=1` | Abre asistente de nueva fórmula |

---

## 4. Producción (Lotes)

**URL:** `lotes.html`  
**Casos de uso:** UC-03 (orden de pesaje) y UC-04 (cierre de lote)

### Funcionalidades

| Acción | Descripción |
|--------|-------------|
| Crear lote | Seleccionar producto + litros deseados (presets: 100 L, etc.) |
| Vista previa en vivo | Masa total, desglose de ingredientes en kg, validación de stock |
| Listar lotes | Catálogo con código, producto, volumen, estado y fechas |
| Filtrar por estado | Planificado / En proceso / Finalizado |
| Iniciar lote | Transición Planificado → En proceso |
| Cerrar lote | Registrar pH y densidad efectiva; descuenta inventario |
| Imprimir hoja de ruta | Plantilla optimizada para impresión (`window.print()`) |
| Eliminar lote | Solo en estado Planificado |

### Pipeline de estados

```
Planificado  →  En proceso  →  Finalizado (inmutable)
```

| Estado | Qué puede hacer el operador |
|--------|------------------------------|
| Planificado | Imprimir hoja, iniciar producción, eliminar |
| En proceso | Cerrar con datos de calidad |
| Finalizado | Solo consulta; no admite modificaciones |

### Hoja de ruta de pesaje

Documento imprimible con:

- Código de lote y producto
- Litros y masa total calculada
- Lista de ingredientes con kilos requeridos
- Espacio para anotaciones de pH y densidad en planta

### Reglas que aplica el sistema

- **BR-03:** Masa (kg) = Litros × Densidad teórica del producto  
- **BR-04:** no permite crear lote si falta stock de algún ingrediente  
- **BR-05:** al cerrar, descuenta inventario en transacción atómica; lote finalizado no se modifica  

### Trazabilidad disponible

Por cada lote finalizado queda registrado:

- Código único de lote
- Producto y fórmula aplicada en ese momento
- Ingredientes con kg requeridos y kg consumidos
- pH efectivo y densidad efectiva medidos
- Fechas de creación y cierre

### Enlaces directos

| Parámetro URL | Efecto |
|---------------|--------|
| `?estado=2` | Filtra lotes en proceso |
| `?lote={id}` | Abre detalle de un lote |
| `?print=1` | Dispara impresión de hoja de ruta |
| `?crear={productoId}` | Preselecciona producto al crear lote |

---

## 5. API REST (uso indirecto vía interfaz)

El usuario final no interactúa con la API directamente; la interfaz web consume estos recursos. Referencia para integraciones futuras:

| Recurso | Operaciones principales |
|---------|-------------------------|
| `/api/materiasprimas` | CRUD + ajuste de stock |
| `/api/productos` | CRUD + validación de fórmula |
| `/api/lotes` | CRUD parcial + iniciar, cerrar, hoja de ruta, validar stock |

Documentación interactiva (solo entorno Development): http://localhost:8080/swagger

---

## Limitaciones conocidas en v1.0

Funcionalidades **no disponibles** hoy para el usuario:

| Área | Limitación |
|------|------------|
| Acceso | Sin autenticación ni roles; cualquiera en la red puede operar |
| Inventario | Sin historial de movimientos ni motivo persistido en ajustes |
| Fórmulas | No hay UI para marcar fórmula como Inactiva |
| Reportes | Solo impresión HTML; no hay PDF formal de trazabilidad |
| Auditoría | Sin registro de quién realizó cada operación |
| HTTPS | No configurado; uso previsto en red local de confianza |

Estas brechas están planificadas en el [script de seguimiento de desarrollo](SEGUIMIENTO_DESARROLLO.md).

---

## Mapa de reglas de negocio ↔ experiencia de usuario

| Regla | Dónde la percibe el usuario |
|-------|------------------------------|
| BR-01 (4 decimales) | Valores de kg en inventario, ingredientes y lotes |
| BR-02 (100 %) | Medidor en asistente de fórmulas; error si no cuadra |
| BR-03 (masa) | Cálculo automático al crear lote |
| BR-04 (stock) | Alerta en dashboard; bloqueo al crear lote sin stock |
| BR-05 (inmutabilidad) | Lote finalizado no editable; inventario se descuenta al cerrar |

---

## Documentación relacionada

- [Arquitectura](ARCHITECTURE.md)
- [Base de datos](DATABASE.md)
- [Etapas de construcción completadas](STAGES.md)
- [Script de seguimiento de desarrollo](SEGUIMIENTO_DESARROLLO.md)
