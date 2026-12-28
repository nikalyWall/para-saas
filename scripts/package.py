"""Collect a shareable source tree, explicitly excluding local data and build output."""
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED
import hashlib
import json
from tempfile import NamedTemporaryFile

root = Path(__file__).resolve().parent.parent
title = "Пара — SaaS"
out = root / "outputs"
out.mkdir(exist_ok=True)
target = out / (title + ".zip")
allowed = {
    "app": {".tsx", ".ts", ".css"},
    "components": {".ts", ".tsx", ".md"},
    "lib": {".ts"},
    "database": {".sql"},
    "scripts": {".mjs", ".ts", ".py"},
    "tests": {".mjs", ".ts", ".json", ".html", ".css", ".js", ".webp", ".png"},
    "practice": {".tsx", ".ts", ".css"},
    "ui": {".tsx", ".ts", ".css", ".json"},
    "public": {".m4a", ".css", ".woff2", ".webp", ".jpg", ".svg", ".png", ".txt", ".mp4"}
}
filenames = [
    ".env.example", ".gitignore", "README.md", "DESIGN.md", "AGENTS.md",
    "components.json", "postcss.config.mjs", "art/studio-prompts.md", "art/teacher-photos.json",
    "components/liquid-glass/LICENSE", "package.json", "package-lock.json", "next.config.mjs", "tsconfig.json",
    "Открыть Пару.command", "Открыть конструктор.command", "Остановить конструктор.command",
]
# Only the editable kitten project belongs in the source archive. Keep the
# large master and image sequence outside the web root and the install ZIP.
filenames.extend("art/loupe/" + name for name in [
    "Para-Loupe.blend", "kitten.py", "verify_motion.py", "motion.json",
    "meow.wav", "export.mjs", "README.md",
])
for folder, types in allowed.items():
    for p in sorted((root / folder).rglob("*")):
        if p.is_symlink():
            raise ValueError(f"Символьная ссылка {p}")
        if p == root / "components/liquid-glass/LICENSE":
            continue
        if p.is_file() and not p.name.startswith("."):
            if p.suffix not in types or any(name.startswith(".") for name in p.relative_to(root).parts):
                raise ValueError(f"Проверьте файл {p}")
            filenames.append(p.relative_to(root).as_posix())
original = json.loads((root / "tests/promo.sha256.json").read_text())
assert len(original) == 56
fixture = {p.name for p in (root / "tests/fixtures/promo").iterdir() if not p.name.startswith(".")}
assert len(fixture) == 14 and fixture.issubset(original), "Unexpected reference file"
assert all(not f.endswith(".webp") or f == "tests/fixtures/promo/" + Path(f).name
           for f in filenames if f.startswith("tests/")), "Unexpected image"
assert set(f for f in filenames if f.startswith("tests/") and f.endswith(".png")) == {
    "tests/fixtures/liquid/landing-1440.png", "tests/fixtures/liquid/landing-390.png"}
photos = json.loads((root / "art/teacher-photos.json").read_text())
assert len(photos) == 26
for name, digest in photos.items():
    assert Path(name).name == name and name.endswith(".webp")
    assert hashlib.sha256((root / "public/studio/photos" / name).read_bytes()).hexdigest() == digest, name
assert set(f for f in filenames if f.startswith("public/")) == {
    "public/" + f for f in original if f not in fixture
} | {"public/studio/photos/" + f for f in photos} | {"public/studio/photos/credits.txt"} | {"public/192.png", "public/512.png", "public/meow.m4a",
     "public/studio/refraction.svg", "public/studio/clay.webp", "public/studio/blue.webp",
     "public/studio/wheel.webp", "public/studio/liquid-glass-license.txt",
     "public/loupe/rest.png", "public/loupe/inspect.webp", "public/loupe/meow.webp"} | {
    f"public/studio/demo/{role}{done}{device}.webp"
    for role in ("today", "student", "family")
    for done in ("", "-done")
    for device in (("",) if role == "today" else ("", "-mobile"))
}
for name, digest in original.items():
    folder = "tests/fixtures/promo" if name in fixture else "public"
    assert hashlib.sha256((root / folder / name).read_bytes()).hexdigest() == digest, name

with NamedTemporaryFile(dir=out, delete=False) as f:
    tmp = Path(f.name)
try:
    with ZipFile(tmp, "w") as z:
        for name in filenames:
            item = root / name
            if not item.is_file() or item.is_symlink():
                raise ValueError(name)
            compress = ZIP_STORED if item.suffix in {".webp", ".jpg", ".woff2", ".mp4"} else ZIP_DEFLATED
            z.write(item, title + "/" + name, compress_type=compress)
    with ZipFile(tmp) as z:
        assert z.testzip() is None
        assert len(z.namelist()) == len(set(filenames))
        for name in filenames:
            path = title + "/" + name
            assert z.read(path) == (root / name).read_bytes()
            if name.endswith(".command"):
                assert (z.getinfo(path).external_attr >> 16) & 0o100
    tmp.replace(target)
finally:
    tmp.unlink(missing_ok=True)
print(f"Проверено {len(filenames)} файлов · {target.stat().st_size/1_000_000:.1f} МБ · {target}")
