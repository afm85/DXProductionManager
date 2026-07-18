# PRO — Pedidos, carrito de producción y requisición a proveedor

> **Módulo comercial diferenciador de la versión PRO.**  
> **Última actualización:** 2026-06-17  
> **Estado:** Especificación funcional — pendiente de implementación  
> **Relacionado:** [PRODUCTO_V2_PLAN.md](PRODUCTO_V2_PLAN.md)

---

## 1. Resumen ejecutivo

La versión **Free** resuelve: *«¿Cómo elaboro X litros de **una** fórmula?»*

La versión **PRO** resuelve además: *«¿Qué debo **comprar** y **producir** esta semana si voy a fabricar **varias** fórmulas en distintos volúmenes?»*

El mecanismo central es un **carrito de producción** (metáfora de e-commerce):

| Concepto e-commerce | Equivalente en la app |
|---------------------|------------------------|
| Producto | Fórmula + volumen a producir (L) |
| Carrito | **Pedido de producción** (borrador) |
| Añadir al carrito | Agregar fórmula con volumen al pedido |
| Ver carrito | Listado de fórmulas incluidas + totales parciales |
| Checkout | **Generar requisición** consolidada al proveedor |
| Ticket / factura proforma | Requisición imprimible o exportable (PDF/CSV) |

Cada ítem del carrito puede, además, generar su **formato de fabricación** (guía de elaboración) de forma independiente.

---

## 2. Propuesta de valor — Free vs PRO

### 2.1 Mensaje comercial en una frase

| Plan | Mensaje |
|------|---------|
| **Free** | Elabora con precisión **una fórmula a la vez**. |
| **PRO** | Planifica **toda tu producción**, consolida **una sola lista de compra** y controla **lotes con trazabilidad**. |

### 2.2 Matriz de capacidades (lo esencial)

| Capacidad | Free | PRO | Valor PRO |
|-----------|:----:|:---:|-----------|
| Catálogo materia prima + stock | ✅ | ✅ | Base común |
| Fórmulas con procedimiento y costos | ✅ | ✅ | Base común |
| **Guía de elaboración** (1 fórmula + 1 volumen) | ✅ | ✅ | Núcleo Free — sustituye Excel para pesaje |
| Impresión guía de fabricación | ✅ | ✅ | Operación en planta |
| Costo estimado por volumen | ✅ | ✅ | Visibilidad económica básica |
| **Carrito / pedido multi-fórmula** | ❌ | ✅ | Planificar semana de producción |
| **Requisición consolidada a proveedor** | ❌ | ✅ | **Un solo pedido** sumando todas las MP |
| Desglose por fórmula + total consolidado | ❌ | ✅ | Trazabilidad del cálculo |
| Comparar requisición vs stock (faltantes) | ❌ | ✅ | Comprar solo lo necesario |
| Export PDF/CSV requisición con marca | ❌ | ✅ | Enviar al proveedor sin reescribir |
| Datos del proveedor en requisición | ❌ | ✅ | Flujo real de compras |
| Historial de pedidos / requisiciones | ❌ | ✅ | Repetir pedido anterior |
| Control por lote + descuento inventario | ❌ | ✅ | Trazabilidad y auditoría |
| Multi-usuario + roles | ❌ | ✅ | Equipos en planta |
| White-label (logo, colores) | Básico | ✅ | Imagen profesional |

### 2.3 Lo que NO debe hacer Free (límites intencionales)

- No acumular más de **una** fórmula activa en un «pedido».
- No consolidar materias primas entre fórmulas.
- No exportar requisición formal a proveedor (máximo copiar/pegar manual desde guía única).
- No guardar historial de pedidos.

> **Free debe ser útil y completo para el operador diario de una sola producción.**  
> **PRO debe ahorrar horas de planificación y compras cuando hay mezcla de productos.**

### 2.4 Perfil de cliente que paga PRO

| Perfil | Dolor actual | Por qué paga PRO |
|--------|--------------|------------------|
| Micro-planta con 5–20 fórmulas | Consolidar compras en Excel toma horas y hay errores de suma | Requisición automática consolidada |
| Comprador / dueño | Envía listas distintas por WhatsApp al proveedor | Un PDF claro por semana |
| Operador + comprador (misma persona) | Alterna entre «pesar» y «pedir» sin conexión | Carrito une producción y compras |
| Planta con auditoría | Necesita lote + trazabilidad | PRO incluye lotes además del carrito |

---

## 3. Modelo de dominio — Pedido y requisición

### 3.1 Entidades propuestas

```text
PedidoProduccion (carrito)
  Id
  TenantId
  Estado: Borrador | Confirmado | Archivado
  Nombre (opcional, ej. "Semana 24 — Junio")
  FechaCreacion
  FechaConfirmacion (nullable)
  Notas

PedidoProduccionItem (línea del carrito)
  Id
  PedidoProduccionId
  ProductoId (fórmula)
  VolumenLitros
  Orden (posición en carrito)
  SnapshotNombreProducto (opcional, para historial)
  NotasItem (opcional)

RequisicionProveedor (checkout del carrito)
  Id
  TenantId
  PedidoProduccionId
  Codigo (ej. REQ-2026-0042)
  ProveedorNombre, ProveedorContacto (opcional)
  Estado: Generada | Enviada | Recibida | Cancelada
  FechaGeneracion
  Notas

RequisicionLinea (MP consolidada)
  Id
  RequisicionId
  MateriaPrimaId
  CantidadKg (numeric 18,4) — total consolidado
  CantidadSolicitarKg — puede incluir redondeo comercial / mínimo compra
  StockActualKg (snapshot al generar)
  FaltanteKg (calculado)
  CostoEstimado (opcional)

RequisicionDetalleOrigen (trazabilidad del consolidado) — PRO
  Id
  RequisicionLineaId
  PedidoProduccionItemId
  MateriaPrimaId
  CantidadKg — aporte de esa fórmula a esa MP
```

### 3.2 Regla de consolidación (BR-06 propuesta)

**BR-06 — Consolidación de requisición:**  
Para un pedido con ítems `{ (fórmulaᵢ, volumenᵢ) }`, la cantidad consolidada de cada materia prima `m` es:

```text
total_kg(m) = Σᵢ kilos_requeridos(m, fórmulaᵢ, volumenᵢ)
```

Donde `kilos_requeridos` usa las reglas existentes BR-01, BR-02, BR-03 y escalado por volumen de referencia.

**Precisión:** sumar en `decimal` con 4 decimales; mostrar en UI según contexto (g en requisición pequeña, Kg en planta).

**Ejemplo documentado:**

| Origen | Materia prima | Cantidad |
|--------|---------------|----------|
| Suavizante Telas 1L × 100 L | Agua purificada | 500,0000 Kg |
| Detergente Multiusos × 50 L | Agua purificada | 350,0000 Kg |
| **Consolidado requisición** | **Agua purificada** | **850,0000 Kg** |

### 3.3 Unidades de medida en requisición (BR-07)

La requisición consolidada **no asume que todo es Kg**. Cada línea lleva cantidad + unidad según la naturaleza del ítem:

| Tipo de ítem | Unidad en requisición | Regla de visualización |
|--------------|----------------------|-------------------------|
| Materia prima sólida / líquida (catálogo MP) | **Kg** o **g** | Si cantidad ≥ 1 Kg → Kg (4 dec.); si &lt; 1 Kg → **g** |
| Materia prima volumétrica (futuro) | **L** o **ml** | Según campo de catálogo o densidad |
| Envase, tapa, etiqueta | **pza** (pieza) | Desde costo adicional «Por unidad» o catálogo empaque |
| Servicios (flete, análisis) | **ud** o **lote** | Línea manual en requisición PRO |

**Consolidación con unidades distintas:** solo se suman cantidades de la **misma materia prima** (mismo `MateriaPrimaId`) en **Kg**. No mezclar Kg con L en una sola fila — si un insumo se pide por piezas, va como línea separada (no es MP).

**Implementación v2 base:** guía de elaboración expone `unidadRequisicion` + `cantidadRequisicion` por ingrediente (UC-05). Requisición PRO (UC-08) reutiliza la misma lógica al consolidar.

### 3.4 Desglose vs consolidado (transparencia)

La requisición PRO muestra **dos vistas**:

1. **Por fórmula** — qué aporta cada ítem del carrito (auditoría interna).
2. **Consolidado proveedor** — una fila por MP, cantidad total a solicitar (lo que se envía).

El proveedor recibe solo la vista consolidada (+ datos de contacto y notas). El cliente puede imprimir ambas.

---

## 4. Casos de uso

### UC-05 — Generar guía de elaboración (Free y PRO)

| Campo | Detalle |
|-------|---------|
| **Actor** | Operador de producción |
| **Plan** | Free ✅ / PRO ✅ |
| **Precondición** | Fórmula activa al 100 %; catálogo MP completo |
| **Flujo** | 1. Seleccionar fórmula → 2. Indicar volumen (L) → 3. Ver guía → 4. Imprimir |
| **Postcondición** | Guía visible; sin persistencia obligatoria |
| **Salida** | MP, cantidades, procedimiento, costos, recomendaciones |

---

### UC-06 — Agregar fórmula al pedido de producción (PRO)

| Campo | Detalle |
|-------|---------|
| **Actor** | Planificador / operador |
| **Plan** | PRO únicamente |
| **Precondición** | Tenant con feature `PedidoProduccion=true` |
| **Flujo principal** | 1. Desde «Elaborar» o ficha de fórmula, indicar volumen → 2. Clic **«Agregar al pedido»** → 3. Sistema añade línea al carrito borrador → 4. Toast con enlace «Ver pedido (N ítems)» |
| **Flujo alterno A** | Mismo producto ya en carrito con otro volumen → **nueva línea** (no fusionar automáticamente; el consolidado de MP sí suma) |
| **Flujo alterno B** | Usuario Free → botón visible con badge PRO; diálogo upgrade |
| **Postcondición** | `PedidoProduccionItem` persistido o en `localStorage` hasta confirmar (ver 5.2) |
| **Reglas** | Volumen > 0; fórmula válida |

**Valor:** acumular intención de producción sin perder el contexto de cada fórmula.

---

### UC-07 — Gestionar carrito de producción (PRO)

| Campo | Detalle |
|-------|---------|
| **Actor** | Planificador |
| **Plan** | PRO |
| **Pantalla** | `pedido.html` o panel lateral persistente «Mi pedido» |
| **Acciones** | Ver ítems; editar volumen; quitar ítem; duplicar ítem; vaciar carrito; renombrar pedido |
| **Por cada ítem** | Nombre fórmula, volumen, costo estimado, botón **«Guía de fabricación»** (UC-05) |
| **Resumen carrito** | N fórmulas, volumen total combinado (informativo), costo total estimado |

---

### UC-08 — Generar requisición consolidada a proveedor (PRO) ★

| Campo | Detalle |
|-------|---------|
| **Actor** | Comprador / dueño |
| **Plan** | PRO |
| **Precondición** | Carrito con ≥ 1 ítem |
| **Flujo principal** | 1. Clic **«Generar requisición»** → 2. Sistema calcula consolidado MP (BR-06) → 3. Cruza con stock actual → 4. Muestra preview editable → 5. Confirmar → 6. Persiste `RequisicionProveedor` → 7. Opción imprimir / exportar |
| **Flujo alterno** | MP con stock suficiente → línea marcada «No solicitar» por defecto o cantidad = faltante |
| **Postcondición** | Requisición con código único; pedido pasa a Confirmado o Archivado |
| **Salidas** | PDF/CSV/imprimible; desglose por fórmula + tabla consolidada |

**Este UC es el corazón del valor PRO comercial.**

---

### UC-09 — Ajustar cantidades antes de enviar requisición (PRO)

| Campo | Detalle |
|-------|---------|
| **Actor** | Comprador |
| **Plan** | PRO |
| **Motivación** | Redondeo a presentación comercial (ej. comprar sacos de 25 Kg), mínimos del proveedor, stock de seguridad |
| **Flujo** | En preview de requisición, editar `CantidadSolicitarKg` por línea; recalcular costo estimado |
| **Regla** | Cambios no alteran el desglose por fórmula (solo la cantidad a pedir) |

---

### UC-10 — Exportar / enviar requisición (PRO)

| Campo | Detalle |
|-------|---------|
| **Actor** | Comprador |
| **Plan** | PRO |
| **Formatos** | Imprimir; PDF con logo tenant; CSV (MP, Kg, costo); copiar texto plano WhatsApp |
| **Contenido mínimo** | Código requisición, fecha, proveedor, tabla MP × Kg, notas, pie con marca |
| **Fase posterior** | Email directo desde app |

---

### UC-11 — Consultar historial de requisiciones (PRO)

| Campo | Detalle |
|-------|---------|
| **Actor** | Admin / comprador |
| **Plan** | PRO |
| **Flujo** | Listar requisiciones pasadas; reabrir; duplicar como nuevo pedido; marcar Recibida |
| **Valor** | Repetir pedido semanal sin recalcular Excel |

---

### UC-12 — Generar guías de fabricación desde el carrito (PRO)

| Campo | Detalle |
|-------|---------|
| **Actor** | Operador |
| **Plan** | PRO (pero cada guía individual equivale a UC-05 Free) |
| **Flujo** | Desde carrito, «Imprimir todas las guías» o guía por ítem |
| **Salida** | N documentos de fabricación, uno por fórmula/volumen del pedido |

**Nota:** Imprimir **una** guía sigue siendo Free. Imprimir **lote de guías del pedido** es conveniencia PRO.

---

### UC-13 — Control por lote post-producción (PRO, módulo separado)

| Campo | Detalle |
|-------|---------|
| **Actor** | Operador / calidad |
| **Plan** | PRO (`LoteControl=true`) |
| **Relación con carrito** | Opcional: al confirmar pedido, sugerir «Crear lotes planificados» por cada ítem |
| **Documentación** | Ver [PRODUCTO_V2_PLAN.md §3](PRODUCTO_V2_PLAN.md) |

---

## 5. Experiencia de usuario — flujos detallados

### 5.1 Flujo Free (referencia)

```
[Fórmulas / Elaborar]
    → Elegir fórmula + volumen
    → Ver guía + costos
    → Imprimir
    → (Fin — nueva elaboración desde cero)
```

### 5.2 Flujo PRO completo (carrito → requisición)

```
[Elaborar o Fórmulas]
    → Fórmula A, 100 L → [Agregar al pedido]
    → Fórmula B, 50 L  → [Agregar al pedido]
    → Fórmula A, 30 L  → [Agregar al pedido]  (segunda línea, mismo producto)

[Pedido de producción — badge "3 ítems"]
    → Revisar líneas
    → Por ítem: [Guía fabricación] [Editar vol.] [Quitar]
    → Resumen costos

[Generar requisición]
    → Tab "Desglose por fórmula"
         A 100L → MP1 500 Kg, MP2 …
         B 50L  → MP1 350 Kg, MP3 …
         A 30L  → MP1 150 Kg, …
    → Tab "Consolidado proveedor"
         MP1 → 1000 Kg (stock 200 → solicitar 800)
         MP2 → …
    → Ajustar cantidades a pedir
    → [Confirmar requisición REQ-2026-0042]
    → [Imprimir / PDF / CSV / Copiar]

[Planta]
    → Imprimir guías por ítem
    → Elaborar
    → (PRO+) Registrar lotes y cerrar
```

### 5.3 Elementos UI sugeridos

| Elemento | Comportamiento |
|----------|----------------|
| Icono carrito en topbar | Badge con conteo ítems; solo PRO activo |
| Botón «Agregar al pedido» | Junto a «Imprimir guía» en elaborar |
| Panel pedido | Drawer o página dedicada |
| CTA checkout | «Generar requisición» (no «Pagar» — lenguaje B2B) |
| Empty state carrito | «Agregue fórmulas con el volumen que planea producir» |

### 5.4 Persistencia del carrito

| Modo | Estrategia |
|------|------------|
| PRO con API | `PedidoProduccion` borrador en BD por tenant |
| PRO offline / transición | `localStorage` sincronizado al confirmar requisición |
| Free | Sin carrito; ignorar `localStorage` de pedido |

---

## 6. Contenido de documentos generados

### 6.1 Guía de fabricación (por fórmula — Free/PRO)

Una fórmula + un volumen. Ver [PRODUCTO_V2_PLAN.md §2](PRODUCTO_V2_PLAN.md).

### 6.2 Requisición consolidada (solo PRO)

**Encabezado:** logo, código REQ, fecha, proveedor, referencia pedido interno.

**Tabla principal (para proveedor):**

| # | Materia prima | Cantidad | Unidad | Notas |
|---|---------------|----------|--------|-------|
| 1 | Agua purificada | 850,0000 | Kg | |
| 2 | Surfactante | 12,5000 | Kg | |

**Anexo opcional (solo uso interno):** matriz fórmula × MP × Kg.

**Pie:** costo estimado total, condiciones, firma.

### 6.3 Paquete «Pedido de producción» (PRO)

Impresión múltiple: portada del pedido + guías individuales numeradas (1/3, 2/3, 3/3).

---

## 7. API propuesta (fase 11.1)

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/pedidos/activo` | Carrito borrador del tenant |
| POST | `/api/pedidos/items` | Agregar fórmula + volumen |
| PUT | `/api/pedidos/items/{id}` | Editar volumen |
| DELETE | `/api/pedidos/items/{id}` | Quitar ítem |
| POST | `/api/pedidos/{id}/requisicion/preview` | Consolidado sin persistir |
| POST | `/api/pedidos/{id}/requisicion` | Confirmar requisición |
| GET | `/api/requisiciones` | Historial |
| GET | `/api/requisiciones/{id}` | Detalle + desglose |
| GET | `/api/requisiciones/{id}/export?format=pdf\|csv` | Export PRO |

**Servicio de dominio:** `RequisicionConsolidadorService` — entrada: lista `(productoId, volumenLitros)`; salida: `Dictionary<materiaPrimaId, kilos>`.

---

## 8. Criterios de aceptación PRO (checklist comercial)

Un cliente PRO debe poder demostrar en **≤ 10 minutos**:

- [ ] Agregar 3 fórmulas distintas con volúmenes al pedido.
- [ ] Ver consolidado donde una MP repetida suma correctamente (ej. 500 + 350 = 850 g/Kg).
- [ ] Ver desglose que explica de dónde salió cada cantidad.
- [ ] Comparar con stock y ver faltantes.
- [ ] Generar requisición imprimible lista para el proveedor.
- [ ] Imprimir guía de fabricación de un ítem del pedido.
- [ ] (Opcional PRO+) Convertir ítem en lote planificado.

Si alguno falla, el tier PRO no está listo para venta.

---

## 9. Roadmap de implementación

| Fase | Entregable | Dependencia |
|------|------------|-------------|
| **10.0** | UC-05 Guía elaboración (Free) | — |
| **7.0e** | Feature flags `PedidoProduccion`, `LoteControl` | Tenant |
| **11.1a** | Carrito UI + persistencia borrador | 10.0, 7.0e |
| **11.1b** | UC-08 Preview consolidado + BR-06 | 11.1a |
| **11.1c** | UC-09 Ajuste cantidades + stock vs faltante | 11.1b |
| **11.1d** | UC-10 Export PDF/CSV + plantilla proveedor | 11.1c |
| **11.1e** | UC-11 Historial requisiciones | 11.1d |
| **11.2** | UC-12 Paquete impresión multi-guía | 11.1a |
| **11.0** | UC-13 Lotes (módulo existente) | 7.0e |

---

## 10. Riesgos y decisiones

| Tema | Recomendación |
|------|---------------|
| ¿Fusionar mismas fórmulas en carrito? | No fusionar líneas; consolidar solo a nivel MP en requisición |
| Unidad en requisición | Mostrar Kg; secundario g si < 1 Kg |
| Free ve botón grised out | Sí — marketing in-app del upgrade |
| Carrito sin login standalone | Permitir en PRO standalone con tenant implícito |
| Límite ítems carrito Free | 1 elaboración; 0 carrito |

---

## 11. Resumen — por qué PRO «vale la pena»

| Problema real | Free | PRO |
|---------------|------|-----|
| «¿Cuánto peso de cada MP para 100 L de suavizante?» | ✅ Guía al instante | ✅ Igual |
| «Esta semana hago 3 productos distintos — ¿qué compro en total?» | ❌ Excel manual | ✅ Un clic |
| «MP repetida en varias fórmulas — ¿cuánto pido en total?» | ❌ Riesgo de error | ✅ Consolidado automático |
| «Enviar lista clara al proveedor» | ❌ Copiar/pegar | ✅ PDF/CSV profesional |
| «Imprimir hojas de ruta de todo el pedido» | ❌ Una por una | ✅ Paquete |
| «Demostrar trazabilidad de producción» | ❌ | ✅ Lotes PRO |
| «Varios empleados con permisos» | ❌ | ✅ Multi-usuario |

**El valor PRO no es «calcular mejor» — Free ya calcula bien.**  
**El valor PRO es planificar y comprar en escala, con menos errores y menos tiempo.**

---

## Referencias

- [PRODUCTO_V2_PLAN.md](PRODUCTO_V2_PLAN.md) — visión v2 y tiers
- [SEGUIMIENTO_DESARROLLO.md](SEGUIMIENTO_DESARROLLO.md) — fases 11.1+
- Reglas existentes: BR-01 a BR-05 en dominio
- Nueva regla propuesta: **BR-06** consolidación requisición
