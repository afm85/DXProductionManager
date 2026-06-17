"""Parsea el Excel de formulaciones y genera database/seed_formulas.json"""
import json
import re
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
XLSX = next(ROOT.glob("*.xlsx"))
OUT = ROOT / "database" / "seed_formulas.json"
SKIP = {"Inventario Inicial", "Otro"}


def norm(v):
    if v is None:
        return ""
    return str(v).strip()


def is_num(v):
    return isinstance(v, (int, float)) and v is not None


def parse_price_range(text):
    if not text:
        return None, None
    s = norm(text).replace("$", "").replace(" ", "")
    if "–" in s or "-" in s:
        parts = re.split(r"[–-]", s)
        try:
            return float(parts[0].replace(",", ".")), float(parts[1].replace(",", "."))
        except (ValueError, IndexError):
            pass
    try:
        v = float(s.replace(",", ".").replace("~", ""))
        return v, v
    except ValueError:
        return None, None


def parse_margin(text):
    if not text:
        return None
    m = re.search(r"(\d+(?:\.\d+)?)", norm(text).replace(",", "."))
    return float(m.group(1)) if m else None


def rows_as_list(ws, max_col=20):
    result = []
    for r in range(1, ws.max_row + 1):
        result.append([ws.cell(r, c).value for c in range(1, max_col + 1)])
    return result


def parse_sheet(sheet_name, rows):
    product = {
        "nombre": sheet_name,
        "descripcion": "",
        "enfoque": "",
        "caracteristicas": "",
        "usoRecomendado": "",
        "densidadTeorica": 1.0200,
        "volumenReferenciaLitros": 1.0,
        "loteReferenciaLitros": None,
        "costoTotalFormula": None,
        "costoProduccion": None,
        "costoFinal": None,
        "adicionales": None,
        "margenObjetivoPct": None,
        "ingredientes": [],
        "procedimientos": [],
        "precios": [],
    }

    notas = []
    for row in rows[:40]:
        if len(row) > 9 and row[9]:
            t = norm(row[9])
            if t and len(t) > 2:
                notas.append(t)

    if notas:
        for t in notas:
            tl = t.lower()
            if "enfoque" in tl:
                product["enfoque"] = t
            elif "característica" in tl or "caracteristica" in tl:
                product["caracteristicas"] = (product["caracteristicas"] + "\n" + t).strip()
            elif "uso recomendado" in tl or t.startswith("✅"):
                product["usoRecomendado"] = (product["usoRecomendado"] + "\n" + t).strip()
            elif "más adecuada" in tl or "más apropiado" in tl:
                product["usoRecomendado"] = (product["usoRecomendado"] + "\n" + t).strip()
            else:
                product["caracteristicas"] = (product["caracteristicas"] + "\n" + t).strip()

    # --- Ingredientes formato tabla ---
    header_idx = None
    for i, row in enumerate(rows):
        c0 = norm(row[0]).lower()
        if "materia prima" in c0 or "descripcion mp" in c0:
            header_idx = i
            break

    if header_idx is not None:
        header = rows[header_idx]
        is_detercon = "descripcion mp" in norm(header[0]).lower()
        qty_col = 5 if is_detercon else 1
        for i in range(header_idx + 1, min(header_idx + 35, len(rows))):
            row = rows[i]
            name = norm(row[0])
            if not name:
                continue
            upper = name.upper()
            stop_words = (
                "TOTAL", "COSTO TOTAL", "PECIOS", "PRESENTACIÓN", "PRESENTACION",
                "CONCEPTO", "PRECIO", "MARGEN",
            )
            if upper in ("TOTAL", "COSTO TOTAL ENVASADO") or upper.startswith("COSTO") or any(
                upper.startswith(w) for w in stop_words
            ):
                if is_num(row[7] if len(row) > 7 else None):
                    product["costoTotalFormula"] = float(row[7])
                break
            if re.fullmatch(r"\d+(?:\.\d+)?", name):
                break
            qty = row[qty_col] if len(row) > qty_col else None
            if not is_num(qty) or float(qty) <= 0:
                continue
            if is_detercon and float(qty) > 1:
                continue
            ing = {
                "nombreMp": name,
                "cantidad": float(qty),
                "unidad": "fraccion" if is_detercon else (norm(row[2]) if len(row) > 2 else ""),
                "precioUnitario": float(row[2]) if is_detercon and len(row) > 2 and is_num(row[2])
                else (float(row[3]) if len(row) > 3 and is_num(row[3]) else None),
            }
            product["ingredientes"].append(ing)
        if rows[header_idx] and is_num(rows[header_idx][9]):
            product["loteReferenciaLitros"] = float(rows[header_idx][9])
    else:
        # Formato Detercon: col6 = cantidad fracción
        for i in range(2, 12):
            if i >= len(rows):
                break
            row = rows[i]
            name = norm(row[0])
            qty = row[5] if len(row) > 5 else None
            if name and is_num(qty) and 0 < float(qty) <= 1:
                product["ingredientes"].append({
                    "nombreMp": name,
                    "cantidad": float(qty),
                    "unidad": "fraccion",
                    "precioUnitario": float(row[2]) if len(row) > 2 and is_num(row[2]) else None,
                })

    # Porcentajes
    if product["ingredientes"]:
        if product["ingredientes"][0].get("unidad") == "fraccion":
            total = sum(x["cantidad"] for x in product["ingredientes"])
        else:
            total = sum(x["cantidad"] for x in product["ingredientes"])
        for x in product["ingredientes"]:
            x["porcentaje"] = round(x["cantidad"] / total * 100, 4) if total else 0

    # --- Procedimientos ---
    for i, row in enumerate(rows):
        c0 = norm(row[0]).lower()
        c1 = norm(row[1]).lower() if len(row) > 1 else ""
        c2 = norm(row[2]).lower() if len(row) > 2 else ""
        if c0 == "paso" and ("proceso" in c1 or "etapa" in c1 or "operación" in c1 or "operacion" in c1 or "instruc" in c2):
            for j in range(i + 1, min(i + 30, len(rows))):
                r = rows[j]
                if not is_num(r[0]):
                    break
                proceso = norm(r[1]) if len(r) > 1 else ""
                instruccion = ""
                if len(r) > 3 and norm(r[3]):
                    instruccion = norm(r[3])
                elif len(r) > 2 and norm(r[2]):
                    instruccion = norm(r[2])
                product["procedimientos"].append({
                    "paso": int(float(r[0])),
                    "proceso": proceso,
                    "instruccion": instruccion,
                })
            break

    # --- Costos Detercon ---
    for row in rows:
        if len(row) > 5 and norm(row[5]) == "Costo Produccion":
            product["costoProduccion"] = {
                "proveedor1": float(row[6]) if len(row) > 6 and is_num(row[6]) else None,
                "proveedor2": float(row[7]) if len(row) > 7 and is_num(row[7]) else None,
                "proveedor3": float(row[8]) if len(row) > 8 and is_num(row[8]) else None,
            }
        if len(row) > 5 and norm(row[5]) == "Costo Final":
            product["costoFinal"] = {
                "proveedor1": float(row[6]) if len(row) > 6 and is_num(row[6]) else None,
                "proveedor2": float(row[7]) if len(row) > 7 and is_num(row[7]) else None,
                "proveedor3": float(row[8]) if len(row) > 8 and is_num(row[8]) else None,
            }
        if len(row) > 5 and norm(row[5]) == "Adicionales" and is_num(row[6]):
            product["adicionales"] = float(row[6])
        if len(row) > 2 and norm(row[2]) == "% Margen" and len(row) > 10 and is_num(row[10]):
            product["margenObjetivoPct"] = round(float(row[10]) * 100, 2)

    # --- Precios tipo Detercon ---
    for i, row in enumerate(rows):
        line = " ".join(norm(x) for x in row if x).lower()
        if "precio venta 1" in line:
            for j in range(i + 1, min(i + 5, len(rows))):
                r = rows[j]
                label = norm(r[0])
                if not label:
                    continue
                tiers = [float(r[k]) for k in range(3, 11) if len(r) > k and is_num(r[k])]
                if tiers:
                    product["precios"].append({
                        "concepto": label,
                        "costoReferencia": float(r[2]) if len(r) > 2 and is_num(r[2]) else None,
                        "preciosVenta": tiers,
                        "precioPromedio": float(r[10]) if len(r) > 10 and is_num(r[10]) else None,
                    })
            break

    # --- Precios presentación (Versión/Tamaño/Precio o Presentación) ---
    for i, row in enumerate(rows):
        c1 = norm(row[1]).lower() if len(row) > 1 else ""
        c0 = norm(row[0]).lower()
        if ("versión" in c1 or "version" in c1) and "precio" in norm(row[3]).lower():
            for j in range(i + 1, min(i + 8, len(rows))):
                r = rows[j]
                if not norm(r[1]) and not norm(r[0]):
                    break
                concepto = norm(r[1]) or norm(r[0])
                precio_min, precio_max = parse_price_range(r[3] if len(r) > 3 else r[2])
                product["precios"].append({
                    "concepto": f"{concepto} {norm(r[2])}".strip(),
                    "precioMin": precio_min,
                    "precioMax": precio_max,
                    "precioPromedio": precio_min,
                })
            break
        if c0 == "presentación" or c0 == "presentacion":
            for j in range(i + 1, min(i + 10, len(rows))):
                r = rows[j]
                label = norm(r[0])
                if not label:
                    break
                if label.lower() in ("concepto", "presentación", "presentacion"):
                    continue
                if re.fullmatch(r"\d+(?:\.\d+)?", label):
                    pmin, pmax = parse_price_range(r[2] if len(r) > 2 else None)
                    product["precios"].append({
                        "concepto": f"Granel {label} L",
                        "costoReferencia": float(r[1]) if len(r) > 1 and is_num(r[1]) else None,
                        "precioMin": pmin,
                        "precioMax": pmax,
                        "precioPromedio": pmin,
                        "margenPct": float(r[3]) * 100 if len(r) > 3 and is_num(r[3]) and float(r[3]) < 1 else parse_margin(r[3]),
                    })
                    continue
                pmin, pmax = parse_price_range(r[2] if len(r) > 2 else None)
                vmin, vmax = parse_price_range(r[3] if len(r) > 3 else None)
                product["precios"].append({
                    "concepto": label,
                    "costoReferencia": pmin,
                    "precioMin": vmin,
                    "precioMax": vmax,
                    "margenTexto": norm(r[3]) if len(r) > 3 and "%" in norm(r[3]) else norm(r[4]) if len(r) > 4 else "",
                    "margenPct": parse_margin(r[4] if len(r) > 4 else r[3]),
                })
            break
        if "presentación" in c0 or "presentacion" in c0:
            for j in range(i + 1, min(i + 12, len(rows))):
                r = rows[j]
                label = norm(r[0])
                if not label:
                    continue
                if label.lower() == "concepto":
                    for k in range(j + 1, min(j + 8, len(rows))):
                        rr = rows[k]
                        concepto = norm(rr[0])
                        if not concepto or concepto.lower().startswith("presentación") or concepto.lower().startswith("presentacion"):
                            break
                        if concepto.lower() == "costo total":
                            continue
                        costo = float(rr[1]) if len(rr) > 1 and is_num(rr[1]) else None
                        venta = float(rr[3]) if len(rr) > 3 and is_num(rr[3]) else None
                        margen = float(rr[4]) if len(rr) > 4 and is_num(rr[4]) else None
                        if costo is not None or venta is not None:
                            titulo = norm(row[0])
                            product["precios"].append({
                                "concepto": f"{titulo} — {concepto}",
                                "costoReferencia": costo,
                                "precioMin": venta,
                                "precioMax": venta,
                                "precioPromedio": venta,
                                "margenPct": round(margen * 100, 2) if margen and margen < 1 else margen,
                            })
                    break
            break

    r1 = rows[0] if rows else []
    if norm(r1[0]) and "materia prima" not in norm(r1[0]).lower():
        product["descripcion"] = norm(r1[0])

    return product


def main():
    wb = openpyxl.load_workbook(XLSX, data_only=True)
    mp_costs = {}
    products = []

    for name in wb.sheetnames:
        if name in SKIP:
            continue
        ws = wb[name]
        rows = rows_as_list(ws)
        p = parse_sheet(name, rows)
        products.append(p)
        for ing in p["ingredientes"]:
            n = ing["nombreMp"]
            if ing.get("precioUnitario") and n not in mp_costs:
                mp_costs[n] = ing["precioUnitario"]

    materias = []
    for nombre, costo in sorted(mp_costs.items()):
        if re.fullmatch(r"\d+(?:\.\d+)?", nombre):
            continue
        materias.append({
            "nombre": nombre,
            "costoPorKg": round(costo, 4),
            "stockInicialKg": 500.0,
            "puntoReorden": 50.0,
        })

    payload = {"materiasPrimas": materias, "productos": products}
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Generado {OUT}")
    print(f"  Materias primas: {len(materias)}")
    print(f"  Productos: {len(products)}")
    for p in products:
        print(f"    - {p['nombre']}: {len(p['ingredientes'])} ing, {len(p['procedimientos'])} proc, {len(p['precios'])} precios")


if __name__ == "__main__":
    main()
