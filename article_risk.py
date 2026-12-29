"""Draws article/risk: yearly sales at risk if OpenAI and Anthropic paid half of what they promised.
A rough estimate. Each contract is spread evenly over its term."""
import drawing as d
from drawing import INK, MUTED, LINE, text, add, save, logo

# half of the labs' promised yearly payments, as % of the supplier's sales today
ROWS = (("Oracle", 38.6), ("Akamai", 18.9), ("Broadcom", 15.1), ("Microsoft", 6.8), ("Amazon", 1.8), ("Google", 1.8))
W, H, M, X = 1800, 1346, 80, 560
PX = 950 / 38.6  # bar length per point
add(f'<rect width="{W}" height="{H}" fill="{d.BG}"/>')
text(M, 118, "If OpenAI and Anthropic paid only half,", 64, INK, 700)
text(M, 192, "a small group of companies would be hit hardest", 64, INK, 700)
text(M, 290, "Supplier", 33, MUTED, 600)
text(X, 290, "Yearly sales at risk, compared with its sales today", 33, MUTED, 600)
y = 320
for n, v in ROWS:
    c = "#007d62" if v > 10 else INK
    add(f'<path d="M{M} {y}H{W - M}" stroke="{LINE}" stroke-width="2"/>')
    logo(n, M + 26, y + 58, 48, INK)
    text(M + 76, y + 72, n, 40, INK, 600)
    w = v * PX
    add(f'<path d="M{X} {y + 34}h{w - 8:.1f}q8 0 8 8v32q0 8 -8 8h-{w - 8:.1f}z" fill="{d.IN if v > 10 else "#bfe6dc"}"/>')
    text(X + w + 24, y + 76, f"{v:.0f}%", 52, c, 700)
    y += 116
add(f'<path d="M{M} {y}H{W - M}" stroke="{LINE}" stroke-width="2"/>')
y += 55
for l in ("Rough estimate. Assumes both labs pay half of what they’ve promised each year, with contracts spread evenly over their",
          "terms. Microsoft’s OpenAI figure is based on its latest quarter instead. Oracle uses OpenAI’s own $300B figure over five",
          "years, which Oracle hasn’t confirmed. Broadcom’s are chip leases, partly passed on to lenders. Much of this is future",
          "growth, not sales they have today, and suppliers could rent the computers to someone else. Not every supplier is",
          "shown: smaller ones, such as Cerebras, could be hit harder."):
    text(M, y, l, 27, MUTED); y += 40
text(M, y + 28, '<tspan font-weight="700">Source:</tspan> author’s calculations from company filings and statements; deals mapped through Dec 23, 2026.', 27, MUTED)
save("article/risk", W, H)
