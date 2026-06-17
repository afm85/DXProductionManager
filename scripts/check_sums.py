import json
from pathlib import Path
data = json.loads(Path(r"c:\Users\Poncho\Documents\GitHub\DXProductionManager\database\seed_formulas.json").read_text(encoding="utf-8"))
for p in data["productos"]:
    s = sum(i["porcentaje"] for i in p["ingredientes"])
    print(f"{p['nombre']}: {len(p['ingredientes'])} ing, sum={s:.4f}")
