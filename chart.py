"""Draw chart.svg and chart.png from data/deals.csv."""
import csv, math, textwrap
from drawing import *

W, H = 2400, 2310
PX_PER_BN = 0.26                            # arrow width per $1B
HUB_R, NODE_R, SPOKE = 132, 88, 430


def amounts(x, y, anchor, r):
    """Two lines beside a company: money in, then money promised back."""
    def line(y, firm, soft, color, word, soft_word):
        if firm:
            more = f' + up to {usd(soft)}' if soft else ""
            s = f'<tspan fill="{color}" font-weight="700" font-size="42">{usd(firm)}</tspan> {word}{more}'
        elif soft:
            s = f'<tspan fill="{color}" font-weight="700" font-size="42">{usd(soft)}{"+" if soft_word.endswith("expected") else ""}</tspan> {soft_word}'
        else:
            s = f"undisclosed {word}"
        text(x, y, s, 31, MUTED, 500, anchor)
    line(y, num(r["money_in_firm_bn"]), num(r["money_in_not_firm_bn"]), IN, "in", "in, announced")
    line(y + 46, num(r["promised_back_firm_bn"]), num(r["promised_back_not_firm_bn"]), BACK, "back", "back, estimated" if r["investor"] == "SoftBank" else "back, expected")


def hub(lab, cx, cy, order, rows, start, hub_angle, bulge):
    for i, name in enumerate(order):
        r = rows[name, lab]
        th = math.radians(start + 360 / len(order) * i)
        ux, uy = math.cos(th), math.sin(th)
        nx, ny = cx + SPOKE * ux, cy + SPOKE * uy

        def side(s, gap_hub, gap_node):
            ah, an = th + s * math.radians(hub_angle), th + math.pi - s * math.radians(40)
            m = (HUB_R + SPOKE - NODE_R) / 2
            return ((cx + (HUB_R + gap_hub) * math.cos(ah), cy + (HUB_R + gap_hub) * math.sin(ah)),
                    (cx + m * ux - s * bulge * uy, cy + m * uy + s * bulge * ux),
                    (nx + (NODE_R + gap_node) * math.cos(an), ny + (NODE_R + gap_node) * math.sin(an)))

        h, c, n = side(1, 0, 0)
        flow(n, c, h, num(r["money_in_firm_bn"]), num(r["money_in_not_firm_bn"]), IN, IN_SOFT, PX_PER_BN)
        h, c, n = side(-1, 0, 0)
        flow(h, c, n, num(r["promised_back_firm_bn"]), num(r["promised_back_not_firm_bn"]), BACK, BACK_SOFT, PX_PER_BN)
        add(f'<circle cx="{nx:.1f}" cy="{ny:.1f}" r="{NODE_R}" fill="#ffffff" stroke="{LINE}" stroke-width="3"/>')
        logo(name, nx, ny - 16, 70 if name != "AMD" else 96, INK)
        text(nx, ny + 52, name, 25, INK, 600, "middle")
        # amounts sit above companies in the top half, below those in the bottom half
        amounts(nx, ny - NODE_R - 72 if uy < 0 else ny + NODE_R + 52, "middle", r)
    add(f'<circle cx="{cx}" cy="{cy}" r="{HUB_R}" fill="{INK}"/>')
    # centre the logo and name together; Anthropic's mark fills only 17 of its 24 units of height
    mark, gap, caps = 112 * (17 / 24 if lab == "Anthropic" else 1), 26, 23
    top = cy - (mark + gap + caps) / 2
    logo(lab, cx, top + mark / 2, 112, "#ffffff")
    text(cx, top + mark + gap + caps, lab, 32, "#ffffff", 600, "middle")


data = list(csv.DictReader(open(HERE / "data/deals.csv")))
rows = {(r["investor"], r["ai_lab"]): r for r in data}
total = lambda col, lab=None: sum(num(r[col]) for r in data if lab in (None, r["ai_lab"]))
t_in, t_back = total("money_in_firm_bn"), total("promised_back_firm_bn")

add(f'<rect width="{W}" height="{H}" fill="{BG}"/>')
text(90, 150, f'Seven investors committed <tspan fill="{IN}">{usd(round(t_in))}</tspan> to OpenAI and Anthropic.', 77, INK, 700)
text(90, 250, f'The labs promised to spend <tspan fill="{BACK}">{usd(round(t_back))}</tspan> with them', 77, INK, 700)
text(90, 334, 'Investors that also sell to the labs; totals count firm<tspan dy="-13" font-size="24">1</tspan><tspan dy="13"> amounts only;</tspan> wider arrow = more money.', 37, MUTED, 600)

x = 90
for color, label, w in [(IN, "Money invested", 370), (BACK, "Money promised back", 470), (None, "Pale: conditional, estimated, or unconfirmed", 845), ("dash", "Amount undisclosed", 0)]:
    if color == "dash":
        add(f'<path d="M{x} 418h52" stroke="#b5b2ad" stroke-width="6" stroke-dasharray="4 12" stroke-linecap="round"/>')
        text(x + 68, 431, label, 37, "#454340")
    elif color:
        add(f'<rect x="{x}" y="398" width="40" height="40" fill="{color}"/>')
        text(x + 54, 431, label, 37, "#454340")
    else:
        add(f'<rect x="{x}" y="398" width="20" height="40" fill="{IN_SOFT}"/><rect x="{x + 20}" y="398" width="20" height="40" fill="{BACK_SOFT}"/>')
        text(x + 54, 431, label, 37, "#454340")
    x += w

CY = 1150
hub("OpenAI", 620, CY, ["Microsoft", "SoftBank", "Nvidia", "Amazon"], rows, -90, 30, 130)
hub("Anthropic", 1780, CY, ["Broadcom", "AMD", "Google", "Microsoft", "Amazon", "Nvidia"], rows, -90, 21, 112)
for lab, cx in (("OpenAI", 620), ("Anthropic", 1780)):
    text(cx, 1840, f'<tspan fill="{IN}">{usd(round(total("money_in_firm_bn", lab), 1))}</tspan> in, '
                   f'<tspan fill="{BACK}">{usd(round(total("promised_back_firm_bn", lab), 1))}</tspan> promised back (firm)', 44, INK, 700, "middle")

add(f'<path d="M90 1895H{W - 90}" stroke="{LINE}" stroke-width="3"/>')
text(90, 1948, '<tspan dy="-9" font-size="19">1</tspan><tspan dy="9"> Firm = paid or contractually committed, as signed, including convertible loans.</tspan>', 27, MUTED)
notes = (
    "Notes: Totals exclude pale amounts. Investments are mostly paid up front; spending runs for years. "
    "Totals undercount: Nvidia and Microsoft have paid part of their “up to” amounts for Anthropic, but how much is undisclosed. "
    "Microsoft–OpenAI is $250B as signed in Oct 2025. "
    "SoftBank’s $427B is rent on data centers leased from SB Energy, which it controls; it is SB Energy’s estimate, due only once sites are built. "
    "Broadcom’s $161.2B is chip leases, partly passed to financing firms. "
    "Arrow width is to scale above $15B; smaller amounts share a minimum width, which hides the pale “up to” amounts for Microsoft and AMD in Anthropic. "
    "Excludes guarantees, deals paid in a supplier’s own shares (e.g. AMD–OpenAI), and investors with no direct sales deal found (e.g. Micron).")
source = "Source: SEC filings, SoftBank reports, and company announcements to Dec 16, 2026."
bold = lambda s, word: s.replace(word, f'<tspan fill="{INK}" font-weight="700">{word}</tspan>')
lines = textwrap.wrap(notes, 172, break_on_hyphens=False)
for i, s in enumerate(lines):
    text(90, 2016 + i * 38, bold(s, "Notes:"), 27, MUTED)
text(90, 2016 + (len(lines) - 1) * 38 + 68, bold(source, "Source:"), 27, MUTED)

save("chart", W, H)
print(f"in {t_in:.1f}, back {t_back:.1f}")
