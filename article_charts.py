"""Draw the article images, article/landscape, article/labs, and article/stock (.svg and .png), from data/loops.csv."""
import base64, csv, io, json, math, re, textwrap
from PIL import Image, ImageChops, ImageFont, ImageOps
from drawing import *

IN_T, BACK_T = "#007a60", "#c42d21"         # darker, for text
rows = [dict(s=r["supplier"], c=r["customer"], step=int(r["step"]),
             IN=(num(r["in_firm_bn"]), num(r["in_soft_bn"])), BACK=(num(r["back_firm_bn"]), num(r["back_soft_bn"])))
        for r in csv.DictReader(open(HERE / "data/loops.csv")) if r["step"] != "5"]   # step 5 = one-way contracts
HUBS = ("OpenAI", "Anthropic")


def mark(name, x, y, size, color):
    """Company logo, fitted in a size-by-size box (images may be wider)."""
    f = HERE / "assets/logos" / name.lower()
    if (p := f.with_name(f.name + ".svg")).exists():
        s = p.read_text()
        rule = "evenodd" if "evenodd" in s else "nonzero"
        add(f'<path transform="translate({x - size / 2:.1f} {y - size / 2:.1f}) scale({size / 24:.3f})" fill="{color}" fill-rule="{rule}" d="{re.search(chr(32) + "d=" + chr(34) + "([^" + chr(34) + "]+)", s).group(1)}"/>')
    elif (p := f.with_name(f.name + ".png")).exists():
        w, raw = size * 1.25, p.read_bytes()
        if color == "#ffffff":              # dark logo on a black circle: keep its shape, paint it white
            im = Image.open(p).convert("RGBA")
            white = Image.new("RGBA", im.size, "white")
            white.putalpha(ImageChops.multiply(im.getchannel("A"), ImageOps.invert(im.convert("RGB").convert("L"))))
            white.save(b := io.BytesIO(), "PNG")
            raw = b.getvalue()
        add(f'<image x="{x - w / 2:.1f}" y="{y - size / 2:.1f}" width="{w:.1f}" height="{size}" href="data:image/png;base64,{base64.b64encode(raw).decode()}"/>')
    else:
        text(x, y + size * .2, "SSI" if name.startswith("Safe") else name.split()[0], size * .55, color, 700, "middle")


def halo(x, y, s, size, color, weight=700):
    add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{color}" font-weight="{weight}" text-anchor="middle" '
        f'stroke="{BG}" stroke-width="{size * .26:.1f}" stroke-linejoin="round" paint-order="stroke">{s}</text>')


def money(v):
    return f"${v * 1000:.0f}M" if v < 1 else f"${v:.3g}B" if v < 100 else f"${v:g}B"


def width(s, size):
    f = ImageFont.truetype(str(HERE / "assets/InstrumentSans.ttf"), 100)
    f.set_variation_by_axes([600] + [100] * (len(f.get_variation_axes()) - 1))
    return f.getlength(s) * size / 100


def network(deals, pos, rad, k, least, bulge, size, label_from, both):
    """All arrows, then circles, then amounts. k = arrow width per $1B, least = thinnest arrow."""
    labels = []
    for d in deals:
        for a, b, (firm, soft), col, pale, ink in ((d["s"], d["c"], d["IN"], IN, IN_SOFT, IN_T), (d["c"], d["s"], d["BACK"], BACK, BACK_SOFT, BACK_T)):
            (ax, ay), (bx, by) = pos[a], pos[b]
            L, th = math.dist(pos[a], pos[b]), math.atan2(by - ay, bx - ax)
            sp = .36
            p0 = ax + rad(a) * math.cos(th - sp), ay + rad(a) * math.sin(th - sp)
            p1 = bx - (rad(b) + 2) * math.cos(th + sp), by - (rad(b) + 2) * math.sin(th + sp)
            B = min(bulge, L * .16)
            c = (p0[0] + p1[0]) / 2 + math.sin(th) * B, (p0[1] + p1[1]) / 2 - math.cos(th) * B
            if soft:
                arrow(p0, c, p1, max(least, (firm + soft) * k, max(least, firm * k) + 7 if firm else 0), pale)
            if firm:
                arrow(p0, c, p1, max(least, firm * k), col)
            if not firm and not soft:
                arrow(p0, c, p1, least * .8, "#bcb9b4", dashed=True)
            v = firm or soft
            if v and (firm + soft if both else v) >= label_from:
                labels.append((v, firm, soft, ink, p0, c, p1, PIN.get((a, b))))
    for n, (x, y) in pos.items():
        r, hub = rad(n), n in HUBS
        add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK if hub else "#ffffff"}" stroke="{INK if hub else LINE}" stroke-width="3"/>')
    placed = []
    for v, firm, soft, ink, p0, c, p1, pin in sorted(labels, key=lambda q: -q[0]):
        if both and firm and soft:
            s, sub = money(firm), f"+ up to {money(soft)}"
        else:
            s, sub = ("" if firm else "up to ") + money(v), ""
        w, h = max(len(s) * size * .29, len(sub) * size * .19) + 6, size * (.95 if sub else .55)
        best = None
        for i in [pin] if pin else range(15, 86, 2):
            t = i / 100
            x, y = ((1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * u for p, q, u in zip(p0, c, p1))
            cost = abs(t - .5) * 2
            for X, Y, W_, H_ in placed:
                cost += 8 * (abs(X - x) < W_ + w and abs(Y - y) < H_ + h)
            for n, (X, Y) in pos.items():
                cost += 8 * (math.hypot(max(0, abs(X - x) - w), max(0, abs(Y - y) - h)) < rad(n) + 6)
                nw, lines = NAME[n]
                if lines:
                    top = Y - rad(n) - lines if n in ABOVE else Y + rad(n)
                    cost += 6 * (abs(X - x) < nw + w and abs(top + lines / 2 - y) < lines / 2 + h)
            if best is None or cost < best[0]:
                best = cost, x, y
        cost, x, y = best
        if cost > 5:
            print("crowded label:", s, sub, round(cost, 1))
        placed.append((x, y, w, h))
        halo(x, y + (size * .02 if sub else size * .35), s, size, ink)
        if sub:
            halo(x, y + size * .75, sub, size * .7, ink, 600)


def names(pos, rad, size, inside):
    for n, (x, y) in pos.items():
        r, hub = rad(n), n in HUBS
        if n in inside:
            m = r * .78
            mark(n, x, y - r * .17, m, "#ffffff" if hub else INK)
            text(x, y + r * .56, n, r * (.3 if len(n) < 8 or hub else .255), "#ffffff" if hub else INK, 600, "middle")
        else:
            mark(n, x, y, r * 1.12, INK)
            for i, s in enumerate(split(n)):
                halo(x, y - r - size * .4 if n in ABOVE else y + r + size * (.95 + i), s, size, INK, 600)


split = lambda n: n.split(" ")
PIN = {}                                    # (from, to) -> fixed label spot, in % along the arrow
ABOVE = set()                               # companies named above their circle
NAME = {}                                   # name -> (half width, height) of the text below its circle


def head(W, y, lines, sub, size, key_size):
    for s in lines:
        text(90, y, s, size, INK, 700)
        y += size * 1.14
    text(90, y + 2, sub, key_size, MUTED, 600)
    y += key_size * 1.75
    x, b = 90, key_size
    for label, cols in (("Supplier puts in", (IN, IN)), ("Customer promises back", (BACK, BACK)), ("Pale: not firm", (IN_SOFT, BACK_SOFT)), ("Amount undisclosed", None)):
        if cols:
            add(f'<rect x="{x}" y="{y - b * .82:.1f}" width="{b / 2}" height="{b}" fill="{cols[0]}"/><rect x="{x + b / 2 - .5}" y="{y - b * .82:.1f}" width="{b / 2}" height="{b}" fill="{cols[1]}"/>')
            x += b * 1.35
        else:
            add(f'<path d="M{x} {y - b * .32:.1f}h{b * 1.4}" stroke="#a19e99" stroke-width="7" stroke-dasharray="4 13" stroke-linecap="round"/>')
            x += b * 1.8
        text(x, y, label, key_size, "#454340", 500)
        x += width(label, key_size) + key_size * .95
    return y


def foot(W, y, notes, source, size):
    add(f'<path d="M90 {y}H{W - 90}" stroke="{LINE}" stroke-width="3"/>')
    y += size * 1.9
    for word, s in (("Notes:", notes), ("Source:", source)):
        for line in textwrap.wrap(f"{word} {s}", int((W - 180) / (size * .488)), break_on_hyphens=False):
            text(90, y, line.replace(word, f'<tspan fill="{INK}" font-weight="700">{word}</tspan>'), size, MUTED)
            y += size * 1.4
        y += size * .7
    return round(y + size * .6)


def finish(name, W, H):
    out.insert(0, f'<rect width="{W}" height="{H}" fill="{BG}"/>')
    save(f"article/{name}", W, H)
    out.clear()


SOURCE = "SEC filings, company announcements, and news reports through Dec 23, 2026."
total = lambda deals, key: round(sum(d[key][0] for d in deals))
color = lambda c, s: f'<tspan fill="{c}" font-weight="700">{s}</tspan>'

# 1. The whole landscape, laid out like the interactive map
P = json.loads(re.search(r"const P=(\{.*?\})", (HERE / "site/template.html").read_text()).group(1))
BIG = {"Nvidia", "AMD", "Microsoft", "Amazon", "Google", "Broadcom", "SoftBank", "CoreWeave", "SpaceX", "Meta", "Oracle", "Nscale"} | set(HUBS)
P |= {"Nscale": [1090, 262], "SK Hynix": [1050, 505], "RUM Group": [1190, -275], "Together AI": [405, -1520], "SpaceX": [650, -1290], "Naver": [815, -1130], "Crusoe": [860, -765],
      "Thinking Machines": [1010, -1512], "Tesla": [1170, -1240], "STMicro": [-215, 645]}   # small moves so names clear the arrows
W = 3540
used = {n for d in rows for n in (d["s"], d["c"])}
rad = lambda n: 138 if n in HUBS else 108 if n in BIG else 64
TOP = 490
pos = {n: (x + 1705, y + 1520 + 80 + TOP) for n, (x, y) in P.items() if n in used}
NAME.update({n: (0, 0) if n in BIG else (max(map(len, split(n))) * 13, 48 * len(split(n))) for n in pos})
head(W, 175, ["AI’s biggest suppliers are funding their own customers"],
     f"{len(rows)} two-way deals, {len(used)} companies. Firm amounts: {color(IN_T, '$%dB' % total(rows, 'IN'))} put in, {color(BACK_T, '$%dB' % total(rows, 'BACK'))} promised back.", 118, 58)
PIN[("Nvidia", "OpenAI")] = 76
network(rows, pos, rad, .13, 4.5, 72, 56, 30, False)
names(pos, rad, 48, BIG)
H = foot(W, max(y for _, y in pos.values()) + 290,
         "Suppliers put in cash, loans, stock, stock rights, or promises to rent computing. Firm = paid, earned, or contractually committed, as signed. "
         "Pale = conditional, estimated, or unconfirmed, and not in the totals. Spending promises run for years, mostly 5 to 15. "
         "Labels show firm amounts of $30B or more, and “up to” amounts of that size where nothing is firm. Arrow width is to scale above about $35B; smaller amounts share a minimum width. "
         "Leaves out guarantees and 13 one-way contracts, such as OpenAI’s reported $300B deal with Oracle.", SOURCE, 44)
finish("landscape", W, H)

# 2. OpenAI and Anthropic only: shared suppliers sit between the two labs
labs = [d for d in rows if d["c"] in HUBS]
W, TOP = 2800, 545
CY = TOP + 1050
pos = {"OpenAI": (840, CY), "Anthropic": (1930, CY)}
column = lambda names_, x, gap: {n: (x, CY + round((i - (len(names_) - 1) / 2) * gap)) for i, n in enumerate(names_)}
pos |= column(["Microsoft", "Nvidia", "Amazon", "AMD", "TSMC"], 1385, 435)
pos |= column(["CoreWeave", "SoftBank", "Cerebras"], 225, 600)
right = ["ChronoScale", "Akamai", "SK Hynix", "Broadcom", "Samsung", "Google", "Micron", "RUM Group"]
for i, n in enumerate(right):
    y = (i - 3.5) * 258
    pos[n] = (round(1930 + 680 * math.sqrt(1 - (y / 1150) ** 2)), CY + round(y))
assert set(pos) == {n for d in labs for n in (d["s"], d["c"])}
rad = lambda n: 165 if n in HUBS else 78
split = lambda n: [n]
ABOVE |= {n for n, (_, y) in pos.items() if y < CY and n not in HUBS and n != "Broadcom"}
NAME.clear()
NAME.update({n: (0, 0) if n in HUBS else (len(n) * 13, 50) for n in pos})
head(W, 165, ["The companies funding OpenAI and Anthropic", "are also selling to them"],
     f"{len(labs)} two-way deals. Firm amounts: {color(IN_T, '$%dB' % total(labs, 'IN'))} put in, {color(BACK_T, '$%dB' % total(labs, 'BACK'))} promised back.", 100, 47)
PIN.clear()
PIN.update({("Anthropic", "RUM Group"): 66, ("Micron", "Anthropic"): 27})
network(labs, pos, rad, .2, 5, 48, 47, 0, True)
names(pos, rad, 46, HUBS)
H = foot(W, CY + 1130,
         "Suppliers put in cash, loans, stock, or stock rights; the labs buy from them, in a few cases through another company. "
         "Firm = paid, earned, or contractually committed, as signed. Pale and “up to” amounts are conditional, estimated, or unconfirmed, and not in the totals. "
         "Spending promises run for years, mostly 5 to 15. Arrow width is to scale above $25B; smaller amounts share a minimum width. "
         "Leaves out guarantees and one-way contracts, such as OpenAI’s reported $300B deal with Oracle.", SOURCE, 36)
finish("labs", W, H)
# 3. Who gives stock, and who gets it. Value in $M when granted, from each deal's in_detail; None = not disclosed
STOCK = {
    "Amazon": {"Qualcomm": 1790, "Cerebras": 500, "TD Synnex": 404, "STMicro": 331, "Marvell": 283, "Astera Labs": 280,
               "Generac": 112, "Applied Opto": 100, "Flex": 98, "Jabil": 80, "Fabrinet": 39},
    "OpenAI": {"Cerebras": 2740, "AMD": 2280, "CoreWeave": 350}, "Anthropic": {"Akamai": 370, "ChronoScale": None, "RUM Group": None},
    "CoreWeave": {"Applied Digital": 121, "Backblaze": 22}, "Google": {"Marvell": 8100}, "Meta": {"AMD": 2280},
    "Oracle": {"Bloom Energy": 324}, "G42": {"Cerebras": 302}, "AMD": {"Core Scientific": 296}, "Microsoft": {"A10 Networks": 22}}
by = {(d["s"], d["c"]): d for d in rows}
for c, gs in STOCK.items():
    for g, v in gs.items():
        got = sum(by[g, c]["IN"]) - (1 if (g, c) == ("AMD", "Meta") else 0)   # AMD's $1B was cash for Meta shares
        assert abs(got * 1000 - (v or 0)) <= max(8, .01 * (v or 0)), (g, c, got, v)
n_deals, n_give = sum(map(len, STOCK.values())), len({g for gs in STOCK.values() for g in gs})
W, M, R = 2800, 90, 84
COL = (W - 2 * M) / 8
cx = lambda col: M + COL * (col + .5)


def giver(n, x, y, v):
    add(f'<circle cx="{x:.1f}" cy="{y}" r="{R}" fill="#ffffff" stroke="{LINE}" stroke-width="3"/>')
    mark(n, x, y, R * 1.12, INK)
    text(x, y + R + 50, n, 40, INK, 600, "middle")
    if v is None:
        text(x, y + R + 98, "undisclosed", 36, MUTED, 500, "middle")
    else:
        text(x, y + R + 100, f"${v / 1000:.3g}B" if v >= 1000 else f"${v}M", 43, IN_T, 700, "middle")


def getter(n, x, y, r, size, count):
    add(f'<circle cx="{x:.1f}" cy="{y}" r="{r}" fill="{INK}"/>')
    mark(n, x, y, r * 1.12, "#ffffff")
    text(x, y + r + size * 1.25, n, size, INK, 700, "middle")
    text(x, y + r + size * 2.4, f"{count} deal{'s' * (count > 1)}", size * .9, MUTED, 600, "middle")


def straight(x0, x1, y, w):
    h = w * 1.5
    add(f'<path d="M{x0:.1f} {y}H{x1 - h:.1f}" stroke="{IN}" stroke-width="{w}"/><path d="M{x1:.1f} {y}l{-h - 2:.1f} {-h * .8:.1f}v{h * 1.6:.1f}Z" fill="{IN}"/>')


def panel(c0, cols, y, h):
    a, b = M + COL * c0 + 10 * (c0 > 0), M + COL * (c0 + cols) - 10 * (c0 + cols < 8)
    add(f'<rect x="{a:.1f}" y="{y}" width="{b - a:.1f}" height="{h}" rx="28" fill="#f4f2ee"/>')


def group(c, c0, y, h=348, cols=None):
    gs = STOCK[c]
    k = len(gs)
    cols = cols or k + 1
    shift = (cols - k - 1) / 2
    panel(c0, cols, y, h)
    for i, (g, v) in enumerate(gs.items()):
        giver(g, cx(c0 + shift + i), y + 130, v)
    x = cx(c0 + shift + k)
    straight(x - COL + R + 14, x - R - 12, y + 130, 14)
    getter(c, x, y + 130, R, 40, k)


y = 165
for s in ("AI suppliers are giving their customers stock.", "Amazon collects from the most suppliers"):
    text(M, y, s, 104, INK, 700)
    y += 119
text(M, y + 2, f"{n_deals} deals in which a supplier gave a customer shares, or the right to buy them.", 47, MUTED, 600)
y += 84
add(f'<circle cx="{M + 24}" cy="{y - 16}" r="23" fill="#ffffff" stroke="#a19e99" stroke-width="3"/>')
text(M + 64, y, "Gives stock", 47, "#454340")
x = M + 64 + width("Gives stock", 47) + 52
add(f'<circle cx="{x + 24}" cy="{y - 16}" r="24" fill="{INK}"/>')
text(x + 64, y, "Gets stock", 47, "#454340")
x += 64 + width("Gets stock", 47) + 52
text(x, y, f'{color(IN_T, "$")} Value when granted', 47, "#454340")
y += 60
panel(0, 8, y, 680)
for i, (g, v) in enumerate(STOCK["Amazon"].items()):
    giver(g, cx(i % 6 + (.5 if i > 5 else 0)), y + 130 + i // 6 * 315, v)
straight(cx(5) + R + 50, cx(6.9) - 170, y + 285, 26)
getter("Amazon", cx(6.9), y + 285, 150, 58, len(STOCK["Amazon"]))
y += 700
group("OpenAI", 0, y); group("Anthropic", 4, y)
y += 368
group("CoreWeave", 0, y, cols=4); group("Google", 4, y); group("Meta", 6, y)
y += 368
for i, c in enumerate(("Oracle", "G42", "AMD", "Microsoft")):
    group(c, i * 2, y)
H = foot(W, y + 348 + 60,
         "Values are the companies’ own, or calculated from their filings, when the deals were made, for the full amount on offer. Most of the stock is earned over time, usually by spending with the supplier, "
         "and most rights require paying a set price. Some have changed a lot since: AMD’s estimate for its rights rose to about $28.6B per customer by Sep 26, 2026. "
         "STMicro’s value leaves out a second right granted in Dec 2026, which has no published value.", SOURCE, 36)
finish("stock", W, H)
print("stock:", n_deals, "deals,", n_give, "givers,", len(STOCK), "getters")
print(len(rows), len(used), total(rows, "IN"), total(rows, "BACK"), "|", len(labs), total(labs, "IN"), total(labs, "BACK"))
