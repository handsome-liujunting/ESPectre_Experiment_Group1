"""Package the committed offline demo pages and presentation for a demo laptop."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("delivery-package.zip"))
    args = parser.parse_args()
    required = [
        ROOT / "OPEN-DEMO.cmd",
        ROOT / "delivery" / "README.md",
        ROOT / "demo" / "index.html",
        ROOT / "demo" / "demo-data.js",
        ROOT / "demo-zh" / "index.html",
        ROOT / "demo-zh" / "demo-data.js",
        ROOT / "demo-zh" / "app.js",
        ROOT / "demo-zh" / "style.css",
        ROOT / "demo-zh" / "使用与讲解.html",
    ]
    missing = [str(p.relative_to(ROOT)) for p in required if not p.is_file()]
    if missing:
        parser.error("Missing delivery files: " + ", ".join(missing))
    if required[3].read_bytes() != required[5].read_bytes():
        parser.error("Chinese and English pages have different source data.")
    files = set(required)
    for folder in ("demo", "demo-zh", "docs/presentations"):
        for item in (ROOT / folder).rglob("*"):
            if item.is_file() and item.suffix.lower() in (".html", ".css", ".js", ".pptx", ".png"):
                files.add(item)
    if args.output.resolve() in files:
        parser.error("Output must be outside the packaged source files.")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(args.output, "w", ZIP_DEFLATED) as archive:
        for item in sorted(files):
            archive.write(item, "ESPectre/" + item.relative_to(ROOT).as_posix())
    with ZipFile(args.output) as archive:
        if archive.testzip() is not None:
            raise RuntimeError("Package integrity check failed.")
    print(f"Packaged {len(files)} files into {args.output}")


if __name__ == "__main__":
    main()
