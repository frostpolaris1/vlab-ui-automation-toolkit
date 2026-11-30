# -*- coding: utf-8 -*-
"""Build per-account report fill data for the 误差配套 web report.

Usage:
  py -3 -I tools/skill-web-report/scripts/build_batch_data.py \
      --root <workspace> --map <local accounts.json> --out <tmp/report_data.json>

accounts.json (keep it OUTSIDE the repo; contains personal data):
  [{"name":"<NAME>","id":"26X<STUDENT_ID>","round":"round_<...>"}, ...]
  "round" is a directory under <workspace>/data; use the latest submitted round.
  Set "round": null if the account has no experiment data.

Output entries: {name, id, round, data:{tables,singles,pairs,meta}}
`data` is passed to window.__vlabFill(DATA) in the report page.
"""
import argparse
import json
import math
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

T1_GB = ["1.429", "5.263", "100", "2.067", "0.1429", "0.5263", "10", "0.2067",
         "0.02857", "0.1053", "2.000", "0.04134"]
T1_PP = ["8.333", "11.76", "266.7", "0.8333", "1.176", "26.67",
         "0.1667", "0.2353", "5.333"]


def half_up(x, n):
    q = Decimal(1).scaleb(-n)
    return format(Decimal(str(x)).quantize(q, rounding=ROUND_HALF_UP), "f")


def build(mm):
    g = {k: [float(x) for x in v] for k, v in mm["gb"].items()}
    p = {k: [float(x) for x in v] for k, v in mm["paper"].items()}
    L, B, H, D = g["L"][0] / 10, g["B"][0] / 10, g["H"][0] / 10, g["D"][0] / 10
    L2, B2, H2 = p["L"][0] / 10, p["B"][0] / 10, p["H"][0] / 10
    V = L * B * H - 5 * math.pi * D * D * H / 4
    V2 = L2 * B2 * H2 / 100
    Vf, V2f = half_up(V, 3), half_up(V2, 4)
    tables = {
        "DKJSB_List1": T1_GB,
        "DKJSB_List2": [half_up(L, 2)] * 6 + [half_up(B, 3)] * 6
                       + [half_up(H, 4)] * 6 + [half_up(D, 2)] * 6,
        "DKJSB_List3": [half_up(L, 2), half_up(B, 3), half_up(H, 4), half_up(D, 2)],
        "DKJSB_List4": ["0.0", "0.0", "0.0", "0.0",
                        "0.05", "0.002", "0.0004", "0.05",
                        "0.050", "0.0020", "0.00040", "0.050"],
        "ZTJ_List1": T1_PP,
        "ZTJ_List2": [half_up(L2, 2)] * 6 + [half_up(B2, 2)] * 6 + [half_up(H2, 4)] * 6,
        "ZTJ_List3": [half_up(L2, 2), half_up(B2, 2), half_up(H2, 4),
                      "0.0", "0.0", "0.0",
                      "0.05", "0.05", "0.0004",
                      "0.050", "0.050", "0.00040"],
    }
    singles = {
        "DKJSB_CD": "A", "DKJSB_KD": "B", "DKJSB_GD": "C", "DKJSB_KJ": "A",
        "ZTJ_CD": "A", "ZTJ_KD": "A", "ZTJ_GD": "C",
        "DKJSB_V": Vf, "DKJSB_UV": "0.07",
        "ZTJ_V": V2f, "ZTJ_UV": "0.011",
    }
    pairs = {
        "DKJSB_LBDS": [half_up(L, 3), "0.050"],
        "DKJSB_BBDS": [half_up(B, 4), "0.0020"],
        "DKJSB_HBDS": [half_up(H, 5), "0.00040"],
        "DKJSB_DBDS": [half_up(D, 3), "0.050"],
        "DKJSB_VBDS": [half_up(float(Vf), 2), "0.07"],
        "ZTJ_VBDS": [half_up(float(V2f), 3), "0.011"],
    }
    return {"tables": tables, "singles": singles, "pairs": pairs,
            "meta": {"gb_mm": [g[k][0] for k in "LBHD"],
                     "paper_mm": [p[k][0] for k in "LBH"],
                     "V": V, "V2": V2}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--map", required=True, help="local accounts.json (do NOT commit)")
    ap.add_argument("--out", default=None)
    args = ap.parse_args()
    root = Path(args.root)
    out_path = Path(args.out) if args.out else root / "tmp" / "report_data.json"

    mapping = json.loads(Path(args.map).read_text(encoding="utf-8"))
    result = []
    for item in mapping:
        name, uid, rd = item["name"], item["id"], item.get("round")
        if not rd:
            result.append({"name": name, "id": uid, "round": None, "data": None})
            print(f"{name}  NO DATA")
            continue
        m = json.loads((root / "data" / rd / "measurements.json").read_text(encoding="utf-8"))
        data = build({"gb": m["gb"], "paper": m["paper"]})
        result.append({"name": name, "id": uid, "round": rd, "data": data})
        print(f"{name}  {rd}  gb={data['meta']['gb_mm']} paper={data['meta']['paper_mm']}")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    print("->", out_path)


if __name__ == "__main__":
    main()
