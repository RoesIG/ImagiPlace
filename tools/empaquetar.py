"""Genera una distribución offline reproducible y comprueba el ZIP resultante."""
from __future__ import annotations

from base64 import b64decode
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse
import io
import json
import re


ROOT = Path(__file__).resolve().parents[1]
TOP = {"LEEME.md", "CAMBIOS.md", "FUENTES.md", "index.html", "style.css", "polish.css"}
GLOBS = (
    "src/*.js", "assets/*.wasm", "assets/*.js", "assets/logo.svg",
    "ejemplos/*.json", "manuales/*.md", "manuales/*.json", "manuales/*.txt",
    "engine/Cargo.toml", "engine/Cargo.lock", "engine/src/*.rs",
    "tools/*.py", "pruebas/*.py", "pruebas/*.md", "pruebas/*.json",
    "pruebas/requirements.txt", "pruebas/fixtures/*.json",
    "pruebas/capturas/*.png", "pruebas/evidencia/*.txt", "pruebas/evidencia/*.json",
)


def validate(files: dict[str, bytes]):
    html = files["index.html"].decode()
    paths = set(re.findall(r'["\']((?:src/|assets/)[^"\']+?\.(?:js|svg)|[\w-]+\.css)(?:\?[^"\']*)?["\']', html))
    if paths - files.keys() or not {"src/app.js", "src/render.js", "assets/engine.js"} <= paths:
        raise ValueError(f"Dependencias del HTML incompletas {paths - files.keys()}")
    if any(key.startswith("src/") and key not in paths for key in files):
        raise ValueError("Script sin integrar")
    if re.search(r'(?:src|href)\s*=\s*["\'](?:https?:|/)', html):
        raise ValueError("El arranque debe ser relativo")
    wasm = files["assets/imagiplace.wasm"]
    if not wasm.startswith(b"\0asm") or b64decode(files["assets/engine.js"].split(b'"')[1], validate=True) != wasm:
        raise ValueError("El módulo WASM difiere de la copia incrustada")
    with ZipFile(io.BytesIO(b64decode(files["assets/pack.js"].split(b'"')[1], validate=True))) as pack:
        if pack.testzip() or any(n != "version.json" and not n.startswith("assets/minecraft/") for n in pack.namelist()):
            raise ValueError("Recursos dañados o externos")
        if any(n.endswith((".class",".jar",".litematic")) for n in pack.namelist()):
            raise ValueError("Contenido no autorizado")
        if json.loads(pack.read("version.json"))["name"] != "26.4":
            raise ValueError("Versión de recursos inesperada")
    for path, data in files.items():
        if path.endswith(".json"):
            json.loads(data)
        if path.endswith((".js", ".py", ".html", ".md", ".txt", ".json")):
            if re.search(rb'/(?:workspa[c]e/scratch|home/agent|tmp/chromium)(?:/|["\s])', data):
                raise ValueError("Ruta de desarrollo en "+path)
    report = json.loads(files["pruebas/auditoria.json"])
    if report["modelos"] != 1310 or report["iconosAusentes"]:
        raise ValueError("El catálogo necesita revisión")
    if len(json.loads(files["manuales/resultados.json"])) != 13:
        raise ValueError("Faltan resultados del compilador")


def write(dest: Path, files: dict[str, bytes]):
    manifest = "".join(f"{sha256(files[name]).hexdigest()}  {name}\n" for name in sorted(files))
    files["MANIFEST.sha256"] = manifest.encode("utf-8")
    with ZipFile(dest, "x", compression=ZIP_DEFLATED) as bundle:
        for name in sorted(files):
            entry = ZipInfo(name, (2026, 12, 20, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, files[name], compress_type=ZIP_DEFLATED, compresslevel=8)
    with ZipFile(dest) as bundle:
        if bundle.testzip() or set(bundle.namelist()) != set(files):
            raise ValueError("Error al abrir el ZIP")
        for name, data in files.items():
            if bundle.read(name) != data:
                raise ValueError("Contenido distinto en "+name)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("salida", nargs="?", type=Path, default=ROOT.parent/"ImagiPlace_1.1.zip")
    args = cli.parse_args()
    names = TOP | {f.relative_to(ROOT).as_posix() for pattern in GLOBS for f in ROOT.glob(pattern) if f.is_file()}
    if any((ROOT/n).is_symlink() for n in names):
        raise SystemExit("Sustituye los enlaces por los archivos reales")
    contents = {name: (ROOT/name).read_bytes() for name in sorted(names)}
    validate(contents)
    write(args.salida, contents)
    print(args.salida.name, len(contents), "archivos", args.salida.stat().st_size, "bytes")
    print("SHA256",sha256(args.salida.read_bytes()).hexdigest())
