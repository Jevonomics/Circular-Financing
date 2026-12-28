"""Pack the film into one self-contained page: python3 build.py -> dist/index.html"""
import re, pathlib
here = pathlib.Path(__file__).parent
page = (here / "index.html").read_text()
def inline(m):
    code = (here / m.group(1)).read_text()
    assert "</script" not in code.lower(), m.group(1)
    return "<script>\n" + code + "\n</script>"
page = re.sub(r'<script src="([^"]+)"></script>', inline, page)
(here / "dist").mkdir(exist_ok=True)
(here / "dist/index.html").write_text(page)
print(len(page) // 1024, "KB")
