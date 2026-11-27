"""Command line:  shroot refs references.txt"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from . import __version__
from .checker import check_references, to_markdown
from .lookup import CrossrefLookup
from .references import parse_references


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="shroot", description="Self-check for university writing: verify your references.")
    ap.add_argument("--version", action="version", version=f"shroot {__version__}")
    sub = ap.add_subparsers(dest="command", required=True)
    rf = sub.add_parser("refs", help="check every reference in a text file (your reference list, pasted as plain text)")
    rf.add_argument("file", type=Path)
    rf.add_argument("--out", type=Path, help="also write the report to this file")
    args = ap.parse_args(argv)

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if not args.file.is_file():
        print(f"shroot: error: file not found: {args.file} (current folder: {Path.cwd()})", file=sys.stderr)
        return 2
    refs = parse_references(args.file.read_text(encoding="utf-8"))
    if not refs:
        print("shroot: error: no references found in the file", file=sys.stderr)
        return 2
    report = to_markdown(check_references(refs, CrossrefLookup()))
    print(report)
    if args.out:
        args.out.write_text(report, encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
