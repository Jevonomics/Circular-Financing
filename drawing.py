"""Shared drawing helpers for the charts. PNGs need Google Chrome."""
import base64, math, re, subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
BG, INK, MUTED, LINE = "#fdfcfa", "#1c1b19", "#75736f", "#d9d7d3"
IN, BACK = "#00b48d", "#ec4235"          # money in, money promised back
IN_SOFT, BACK_SOFT = "#a6e0d2", "#f8bdb8"  # same, not firm
MIN_PX = 3.9                                # thinnest arrow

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


def flow(p0, c, p1, firm, soft, color, soft_color, px_per_bn):
    """One direction of a deal. A pale arrow holds the full amount, a solid one the firm part."""
    px = lambda v: max(MIN_PX, v * px_per_bn)
    if soft:
        arrow(p0, c, p1, px(firm + soft), soft_color)
    if firm:
        arrow(p0, c, p1, px(firm), color)
    if not firm and not soft:
        arrow(p0, c, p1, MIN_PX, "#b5b2ad", dashed=True)


def save(name, w, h):
    """Write name.svg, then name.png with headless Chrome."""
    font = base64.b64encode((HERE / "assets/InstrumentSans.ttf").read_bytes()).decode()
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Instrument Sans, Helvetica, Arial, sans-serif">'
           f'<style>@font-face{{font-family:"Instrument Sans";font-weight:400 700;src:url(data:font/ttf;base64,{font})}}</style>' + "\n".join(out) + "</svg>")
    (HERE / f"{name}.svg").write_text(svg)
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", f"--window-size={w},{h}",
                    f"--screenshot={HERE / (name + '.png')}", (HERE / f"{name}.svg").as_uri()], check=True, capture_output=True, timeout=90)
