"""Bundle the Pax-style edition (pax/) into one self-contained HTML page: JS, CSS, map and scenario data inlined."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAX = ROOT / "pax"


def main(out: str) -> None:
    data = PAX / "data.json"
    if not data.exists():
        subprocess.run([sys.executable, str(ROOT / "tools" / "build_pax_data.py"), str(data)], check=True)
    js = subprocess.run([str(ROOT / "frontend" / "node_modules" / ".bin" / "esbuild"), str(PAX / "src" / "main.js"), "--bundle", "--minify", "--format=iife",
                         "--target=es2020", f"--resolve-extensions=.js", "--log-level=warning"],
                        cwd=ROOT / "frontend", check=True, capture_output=True, text=True, env={**__import__("os").environ, "NODE_PATH": str(ROOT / "frontend" / "node_modules")}).stdout
    css = (PAX / "src" / "style.css").read_text()
    topo = (ROOT / "frontend" / "public" / "provinces.topo.json").read_text()
    safe = lambda s: s.replace("</", "<\\/")
    html = (PAX / "template.html").read_text()
    html = html.replace("/*CSS*/", css).replace("/*DATA*/", safe(data.read_text())).replace("/*TOPO*/", safe(topo)).replace("<script>/*JS*/</script>", "<script>" + safe(js) + "</script>")
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    Path(out).write_text(html)
    print(out, len(html) // 1024, "KB")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "pax" / "dist" / "index.html"))
