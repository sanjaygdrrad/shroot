"""Read a reference list: split it into entries and pull out DOI, year, first author and title.

Designed for APA style first (most common in Nepali universities), tolerant of numbered
lists ([1], 1.), wrapped lines, Devanagari digits and Bikram Sambat (BS) years.
"""
from __future__ import annotations

import re
from dataclasses import dataclass

from .normalize import to_latin_digits

DOI_RE = re.compile(r"\b(10\.\d{4,9}/[^\s\"<>]+)", re.IGNORECASE)
_DOI_URL = re.compile(r"https?://(?:dx\.)?doi\.org/", re.IGNORECASE)
_YEAR_RE = re.compile(r"\((\d{4})[a-z]?(?:,[^)]*)?\)|\b(19\d{2}|20\d{2})\b")
_NUMBERED = re.compile(r"^\s*(?:\[\d+\]|\d+[.)])\s+")
_APA_START = re.compile(r"^[A-ZÀ-ÖØ-Þ][\w'’\-À-ÿ]+,\s+(?:[A-Z]\.|[A-ZÀ-Þ][a-zà-ÿ]+)|^[ऀ-ॿ]+")

# A year above this is a Bikram Sambat year (BS ≈ AD + 56/57).
BS_THRESHOLD = 2060


@dataclass
class Reference:
    raw: str
    doi: str | None = None
    year: int | None = None          # as written
    year_ad: int | None = None       # converted to AD if it was a BS year (±1)
    is_bs: bool = False
    first_author: str | None = None
    title: str | None = None


def clean_doi(doi: str) -> str:
    doi = _DOI_URL.sub("", doi.strip())
    return doi.rstrip(".,;:)]}>'\"").lower()


def split_entries(text: str) -> list[str]:
    """Split a pasted reference list into one string per reference."""
    text = text.replace("\r\n", "\n").strip()          # keep the student's own digits for display
    if not text:
        return []
    lines = [ln.rstrip() for ln in text.split("\n")]
    if any(_NUMBERED.match(ln) for ln in lines):
        entries, cur = [], []
        for ln in lines:
            if _NUMBERED.match(ln) and cur:
                entries.append(" ".join(cur)); cur = []
            if ln.strip():
                cur.append(_NUMBERED.sub("", ln).strip() if _NUMBERED.match(ln) else ln.strip())
        return [e for e in entries + [" ".join(cur)] if e]
    if any(not ln.strip() for ln in lines):            # blank-line separated
        return [" ".join(p.split()) for p in re.split(r"\n\s*\n", text) if p.strip()]
    entries, cur = [], []
    for ln in lines:                                   # one per line, joining wrapped lines
        if cur and _APA_START.match(ln.strip()) and cur[-1].rstrip().endswith((".", ")")):
            entries.append(" ".join(cur)); cur = []
        cur.append(ln.strip())
    return [e for e in entries + [" ".join(cur)] if e]


def parse_reference(raw: str) -> Reference:
    text = to_latin_digits(" ".join(raw.split()))
    ref = Reference(raw=raw.strip())

    m = DOI_RE.search(_DOI_URL.sub("", text) if "doi.org" in text.lower() else text)
    if m:
        ref.doi = clean_doi(m.group(1))

    ym = _YEAR_RE.search(text)
    if ym:
        y = int(ym.group(1) or ym.group(2))
        ref.year, ref.is_bs = y, y > BS_THRESHOLD
        ref.year_ad = y - 57 if ref.is_bs else y

    author_part = text.split("(")[0] if "(" in text else text
    first = re.split(r",|\s&\s|\sand\s", author_part, maxsplit=1)[0].strip(" .")
    ref.first_author = first or None

    # APA: Authors. (Year). Title. Source...  → title is the sentence right after "(Year)."
    # Nepali references often end sentences with a danda (।) instead of a full stop.
    tm = re.search(r"\(\d{4}[a-z]?(?:,[^)]*)?\)\s*[.।]?\s*(.+?)(?:[.।]\s+(?=[A-Zऀ-ॿ])|।|\?\s+|$)", text)
    if tm:
        ref.title = tm.group(1).strip(" .।") or None
    return ref


def parse_references(text: str) -> list[Reference]:
    return [parse_reference(e) for e in split_entries(text)]
