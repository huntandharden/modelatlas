"""Offline GGUF checksum helper. Python 3.9+; no external dependencies.
Usage: python dogrula.py model.gguf [other-part.gguf ...]
Only opens the specified local files and Model-Atlasi.html in this folder.
"""
import hashlib
import json
import sys
from pathlib import Path

for console in (sys.stdout, sys.stderr):
    if hasattr(console, "reconfigure"):
        console.reconfigure(encoding="utf-8", errors="replace")

def catalog():
    html = Path(__file__).with_name("Model-Atlasi.html").read_text(encoding="utf-8")
    rows = json.JSONDecoder().raw_decode(html.split("const catalog = ", 1)[1])[0]
    return {f["hash"]: (f["size"], model["name"], q, f["file"])
            for model in rows for q, parts in model["files"].items() for f in parts}

def check(path, known):
    if path.suffix.lower() != ".gguf" or not path.is_file():
        print("Not a .gguf file / GGUF dosyası değil", file=sys.stderr)
        return False
    digest = hashlib.sha256()
    count = 0
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(4 * 1024 * 1024), b""):
            digest.update(chunk)
            count += len(chunk)
    value = digest.hexdigest()
    info = known.get(value)
    print(path.name, value, sep="\n")
    if info and count == info[0]:
        print("Matched / Eşleşti", *info[1:])
        return True
    print("Unknown or different / Katalogda yok ya da farklı")
    return False

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    try:
        records = catalog()
        results = [check(Path(arg), records) for arg in sys.argv[1:]]
        sys.exit(0 if all(results) else 1)
    except (OSError, IndexError, KeyError, ValueError) as exc:
        sys.exit("Read error / Okuma hatası: " + type(exc).__name__)
