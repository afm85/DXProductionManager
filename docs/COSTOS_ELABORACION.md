# Costos de elaboración — versión base (Free)

> **Última actualización:** 2026-06-17  
> **Caso de uso:** UC-05 — Guía de elaboración por volumen  
> **Implementación:** Fase 10.0

---

## 1. Objetivo

Calcular el **costo unitario real** de cada formulación ($/L) sumando:

1. **Costo de materias primas** — desde catálogo (`CostoPorKg` × Kg requeridos).
2. **Costos adicionales** — insumos que no son MP: envase, etiqueta, mano de obra, energía, etc.

Disponible en **versión base (Free)** en la guía de elaboración y al editar fórmulas.

---

## 2. Fórmulas de cálculo

### 2.1 Materias primas

```text
costo_mp = Σ (kilos_ingrediente × costo_por_kg)
```

- `kilos_ingrediente` = escalado por volumen (BR-03).
- Si `costo_por_kg = 0`, la línea muestra «—» y no suma al total.

### 2.2 Costos adicionales (tabla `producto_costos_adicionales`)

| Modo | Código | Fórmula | Ejemplo |
|------|--------|---------|---------|
| Por litro elaborado | `PorLitroElaborado` | `monto × V` | Mano de obra $2.50/L × 100 L = $250 |
| Por lote de referencia | `PorLoteReferencia` | `monto × (V / vol_ref)` | Etiqueta $5 por lote ref. 1 L, V=10 → $50 |
| Por unidad (envase) | `PorUnidadPresentacion` | `monto × ceil(V / L_por_unidad)` | Envase $3, 1 L/unidad, V=11 → 11 × $3 |

### 2.3 Total y unitario

```text
costo_total = costo_mp + costo_adicionales
costo_unitario = costo_total / V   ($/L)
```

---

## 3. Configuración en fórmulas (UI)

En el editor de fórmula → sección **Costos adicionales**:

- **Concepto** — nombre visible (Envase 1L, Etiqueta, Mano de obra…).
- **Monto ($)** — valor base según el modo.
- **Modo** — uno de los tres tipos anteriores.
- **L/Lote unidad** — solo para «Por unidad»: litros que cubre cada envase.

---

## 4. Visualización en Elaborar

Página **Elaborar** (`elaborar.html`):

### 4.1 Guía de fabricación (planta)

Documento orientado al operador. **No incluye costos.**

| Contenido | Sí |
|-----------|:--:|
| Volumen, masa, densidad | ✅ |
| Materias primas (% , Kg, gr/ml) | ✅ |
| Procedimiento | ✅ |
| Recomendaciones de uso | ✅ |
| Costos | ❌ |

Impresión: botón **Imprimir guía** (`Ctrl+P` / atajo `P`).

### 4.2 Costo de fabricación por volumen (administrativo)

Sección separada debajo de la guía, visible en pantalla para consulta interna.

| Contenido | Sí |
|-----------|:--:|
| Resumen MP + adicionales + total + $/L | ✅ |
| Desglose por materia prima | ✅ |
| Insumos adicionales configurados | ✅ |

Impresión: botón **Imprimir costos** (documento aparte, no va a planta).

API (ambas secciones): `GET /api/productos/{id}/guia-elaboracion?volumenLitros={V}`

---

## 5. Ejemplo numérico

Fórmula ref. 1 L, elaborar **100 L**:

| Concepto | Cálculo | Costo |
|----------|---------|-------|
| MP (surfactante 10%) | 10.2 Kg × $12/Kg | $122.40 |
| MP (agua 85%) | … | … |
| Mano de obra | $1.50/L × 100 | $150.00 |
| Envase 1 L | $2.80 × 100 unid. | $280.00 |
| **Total** | | **$X** |
| **Unitario** | Total / 100 | **$/L** |

---

## 6. Relación con tier PRO

| Capacidad | Free | PRO |
|-----------|:----:|:---:|
| Costos MP + adicionales en guía | ✅ | ✅ |
| Costo unitario $/L | ✅ | ✅ |
| Carrito multi-fórmula + requisición | ❌ | ✅ |
| Histórico de costos / proveedores | ❌ | ✅ |

---

## Referencias

- [PRODUCTO_V2_PLAN.md](PRODUCTO_V2_PLAN.md)
- [PRO_PEDIDOS_Y_REQUISICIONES.md](PRO_PEDIDOS_Y_REQUISICIONES.md) — unidades en requisición
- Dominio: `CostoElaboracionCalculator.cs`
