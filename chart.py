"""Draw chart.svg and chart.png from data/deals.csv. The PNG step needs Google Chrome."""
import base64, csv, math, re, subprocess, textwrap
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W, H = 2400, 2310
BG, INK, MUTED, LINE = "#fdfcfa", "#1c1b19", "#75736f", "#d9d7d3"
IN, BACK = "#00b48d", "#ec4235"          # money in, money promised back
IN_SOFT, BACK_SOFT = "#a6e0d2", "#f8bdb8"  # same, not firm
PX_PER_BN, MIN_PX = 0.26, 3.9              # arrow width per $1B, and thinnest arrow
HUB_R, NODE_R, SPOKE = 132, 88, 430

num = lambda s: float(s) if s else 0.0
usd = lambda v: f"${v:g}B"
out = []
add = out.append


def text(x, y, s, size, color=INK, weight=500, anchor="start"):
    add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{color}" font-weight="{weight}" text-anchor="{anchor}">{s}</text>')


def logo(name, x, y, size, color):
    path = re.search(r'<path d="([^"]+)"', (HERE / f"assets/logos/{name.lower()}.svg").read_text()).group(1)
    add(f'<path transform="translate({x - size / 2:.1f} {y - size / 2:.1f}) scale({size / 24})" fill="{color}" d="{path}"/>')


def arrow(p0, c, p1, width, color, dashed=False):
    """Curved arrow from p0 to p1 with its tip exactly on p1."""
    pts = [tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * d for a, b, d in zip(p0, c, p1))
           for t in (i / 200 for i in range(201))]
    head_l, head_w = max(24, width * 0.6), width + max(20, min(40, width * 0.5))
    k = next(i for i in range(200, 0, -1) if math.dist(pts[i], p1) >= head_l)
    bx, by = pts[k]
    dx, dy = (p1[0] - bx) / math.dist(pts[k], p1), (p1[1] - by) / math.dist(pts[k], p1)
    # start underneath the circle (drawn later) so the square end leaves no gap
    back = 45 / math.dist(p0, c)
    pts[0] = (p0[0] - (c[0] - p0[0]) * back, p0[1] - (c[1] - p0[1]) * back)
    d = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts[: k + 1])
    dash = ' stroke-dasharray="4 12" stroke-linecap="round"' if dashed else ""
    add(f'<path d="{d} L{bx + dx:.1f} {by + dy:.1f}" fill="none" stroke="{color}" stroke-width="{width:.1f}"{dash}/>')
    h = head_w / 2
    add(f'<path d="M{p1[0]:.1f} {p1[1]:.1f} L{bx - dy * h:.1f} {by + dx * h:.1f} L{bx + dy * h:.1f} {by - dx * h:.1f}Z" fill="{color}"/>')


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


def flow(p0, c, p1, firm, soft, color, soft_color):
    """One direction of a deal. A pale arrow holds the full amount, a solid one the firm part."""
    px = lambda v: max(MIN_PX, v * PX_PER_BN)
    if soft:
        arrow(p0, c, p1, px(firm + soft), soft_color)
    if firm:
        arrow(p0, c, p1, px(firm), color)
    if not firm and not soft:
        arrow(p0, c, p1, MIN_PX, "#b5b2ad", dashed=True)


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
        flow(n, c, h, num(r["money_in_firm_bn"]), num(r["money_in_not_firm_bn"]), IN, IN_SOFT)
        h, c, n = side(-1, 0, 0)
        flow(h, c, n, num(r["promised_back_firm_bn"]), num(r["promised_back_not_firm_bn"]), BACK, BACK_SOFT)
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

font = base64.b64encode((HERE / "assets/InstrumentSans.ttf").read_bytes()).decode()
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Instrument Sans, Helvetica, Arial, sans-serif">'
       f'<style>@font-face{{font-family:"Instrument Sans";font-weight:400 700;src:url(data:font/ttf;base64,{font})}}</style>' + "\n".join(out) + "</svg>")
(HERE / "chart.svg").write_text(svg)
subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", f"--window-size={W},{H}",
                f"--screenshot={HERE / 'chart.png'}", (HERE / "chart.svg").as_uri()], check=True, capture_output=True, timeout=90)
print(f"in {t_in:.1f}, back {t_back:.1f}")
