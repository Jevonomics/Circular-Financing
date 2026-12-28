"""Build site/index.html from data/loops.csv, the logos, and site/template.html."""
import base64, csv, html, json, re
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
num = lambda s: float(s) if s else 0
# data files write $5bn and 5m; the page writes $5B and 5M
esc = lambda s: re.sub(r"(\d)m\b", r"\1M", re.sub(r"(\d)bn\b", r"\1B", html.escape(s, quote=False)))
rows = [dict(step=int(r["step"]), s=r["supplier"], c=r["customer"], inF=num(r["in_firm_bn"]), inS=num(r["in_soft_bn"]),
             bF=num(r["back_firm_bn"]), bS=num(r["back_soft_bn"]), k=r["in_type"], id=esc(r["in_detail"]), bd=esc(r["back_detail"]),
             iu=r["in_source"], bu=r["back_source"]) for r in csv.DictReader(open(HERE / "data/loops.csv"))]
names = {n for r in rows for n in (r["s"], r["c"])}
logos = {}  # an SVG path {d, r}, or a grayscale image {i, t}; t = fills the whole circle
for n in sorted(names):
    f = HERE / "assets/logos" / n.lower()
    svg, png, tile = (f.parent / (f.name + e) for e in (".svg", ".png", ".tile.png"))
    if svg.exists():
        s = svg.read_text()
        logos[n] = {"d": re.search(r' d="([^"]+)"', s).group(1), "r": "evenodd" if "evenodd" in s else "nonzero"}
    elif png.exists() or tile.exists():
        q = tile if tile.exists() else png
        logos[n] = {"i": "data:image/png;base64," + base64.b64encode(q.read_bytes()).decode(), "t": int(q == tile)}
page = (HERE / "site/template.html").read_text()
page = page.replace("/*DATA*/", json.dumps(rows, ensure_ascii=False)).replace("/*LOGOS*/", json.dumps(logos))
(HERE / "site/index.html").write_text(page)
print(len(rows), "rows,", len(names), "companies, no logo:", ", ".join(sorted(names - set(logos))))
