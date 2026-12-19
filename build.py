"""Build a deterministic Komari upload ZIP with no development files."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parent
manifest = json.loads((root / "komari-plugin.json").read_text(encoding="utf-8"))
archive = root / "dist" / "komari-wxpusher.zip"
archive.parent.mkdir(exist_ok=True)
files = ("komari-plugin.json", "script.js", "icon.png")
if manifest["entry"] != files[1] or manifest["icon"] != files[2]:
    raise ValueError("entry or icon does not match package layout")
with ZipFile(archive, "w") as package:
    for name in files:
        info = ZipInfo(name, (2026, 1, 1, 0, 0, 0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        package.writestr(info, (root / name).read_bytes())
print(hashlib.sha256(archive.read_bytes()).hexdigest(), archive.name)
