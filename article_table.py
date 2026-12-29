"""Draws article/table: suppliers that give stock compared with those that don't.
Figures come from docs/full_brief.md, Appendix C, and are checked against it below."""
import re, statistics as st
import drawing as d
from drawing import INK, MUTED, LINE, text, add, save, HERE

brief = HERE / "docs/full_brief.md"  # working notes, not in the repo
if brief.exists():
    ap = brief.read_text().split("## Appendix C")[1].split("## Appendix D")[0]
    g, n = ap.split("**Doesn't")
    rows = lambda s: [[c.strip() for c in l.strip("|").split("|")] for l in s.splitlines() if re.match(r"\| (?!Supplier)\w", l)]
    stat = lambda r: (len(r), st.median(int(x[2][:-1]) for x in r), sum(x[2][0] == "-" for x in r),
                      sum(x[4] != "n/a" for x in r), sum(x[4] != "n/a" and float(x[4][:-1]) > 1 for x in r))
    assert stat(rows(g)) == (21, 5, 8, 13, 13) and stat(rows(n)) == (10, 39.5, 0, 7, 1), (stat(rows(g)), stat(rows(n)))

W, H, M, C1, C2 = 1800, 1130, 80, 1210, 1560
add(f'<rect width="{W}" height="{H}" fill="{d.BG}"/>')
text(M, 118, "Suppliers that pay in stock are", 64, INK, 700)
text(M, 192, "chasing orders bigger than they are", 64, INK, 700)
add(f'<rect x="{C1 - 160}" y="240" width="320" height="610" rx="26" fill="#e3f4ef"/>')
text(C1, 305, "Gives stock", 38, INK, 700, "middle")
text(C2, 305, "Doesn’t", 38, INK, 700, "middle")
y = 345
for a, b, v, w in (("Typical operating margin", "Profit kept from each dollar of sales", "5%", "40%"),
                   ("Losing money on operations", "", "8 of 21", "0 of 10"),
                   ("Biggest customer promise is", "larger than a full year of sales", "13 of 13", "1 of 7")):
    add(f'<path d="M{M} {y}H{W - M}" stroke="{LINE}" stroke-width="2"/>')
    text(M, y + (76 if b else 98), a, 40, INK, 600)
    if b:
        text(M, y + 128, b, 40 if a[0] == "B" else 33, INK if a[0] == "B" else MUTED, 600 if a[0] == "B" else 500)
    text(C1, y + 105, v, 62, "#007d62", 700, "middle")
    text(C2, y + 105, w, 62, INK, 700, "middle")
    y += 168
y = 905
for l in ("Typical = median. Counts cover only companies with comparable figures. Many promises are the most a customer might spend,",
          "over several years, not firm orders. Counts only two-way deals, so it leaves out OpenAI’s reported $300B Oracle contract.",
          "The companies that don’t give stock are also much larger."):
    text(M, y, l, 27, MUTED); y += 40
text(M, y + 28, '<tspan font-weight="700">Source:</tspan> company filings, mostly for the latest 12 months; deals mapped through Dec 23, 2026.', 27, MUTED)
save("article/table", W, H)
