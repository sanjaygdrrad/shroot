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

    if not _APA_YEAR.search(text) and _VANCOUVER_AUTHORS.match(text):
        return _parse_vancouver(text, ref)

    author_part = text.split("(")[0] if "(" in text else text
    first = re.split(r",|\s&\s|\sand\s", author_part, maxsplit=1)[0].strip(" .")
    ref.first_author = first or None

    # APA: Authors. (Year). Title. Source...  → title is the sentence right after "(Year)."
    # Nepali references often end sentences with a danda (।) instead of a full stop.
    tm = re.search(r"\(\d{4}[a-z]?(?:,[^)]*)?\)\s*[.।]?\s*(.+?)(?:[.।]\s+(?=[A-Zऀ-ॿ])|।|\?\s+|$)", text)
    if tm:
        ref.title = tm.group(1).strip(" .।") or None
    return ref


# ---- Vancouver / numbered style (medicine and health sciences) ---------------------------------
#   Yusuf S, Reddy S, Anand S. Global burden of cardiovascular diseases. Circulation 2001 Nov;104(22):2746-53.
#   World Health Organization. Prevention of cardiovascular disease; 2007.
_APA_YEAR = re.compile(r"\(\s*(?:\d{4}[a-z]?|n\.\s?d\.)(?:,[^)]*)?\)")
_NAME_TOKEN = r"[A-ZÀ-Þa-z][\w'’\-]*"
_VANCOUVER_AUTHOR = rf"(?:{_NAME_TOKEN}(?:[ -]{_NAME_TOKEN})*\s+[A-Z]{{1,3}})"
_VANCOUVER_AUTHORS = re.compile(rf"^(?:{_VANCOUVER_AUTHOR}(?:,\s*{_VANCOUVER_AUTHOR})*(?:,\s*et\s+al)?|[A-Z][^.]{{3,120}}?)\.\s")


def _repair_pdf_capitals(authors: str) -> str:
    """Some journal fonts come out of PDFs as 'y usuf S', 'Al- l awati JA', 'l indholm l H'. In an author
    list a lone lower-case letter is never right, so join it back as a capital."""
    s = re.sub(r"(?<![A-Za-z])([a-z]) ([a-z]{2,})", lambda m: m.group(1).upper() + m.group(2), authors)
    s = re.sub(r"(?<![A-Za-z])([a-z]) ?([A-Z]{1,2})(?=[,.\s]|$)", lambda m: m.group(1).upper() + m.group(2), s)
    return re.sub(r"(\w)-\s+(?=[A-Z])", r"\1-", s)


def _parse_vancouver(text: str, ref: Reference) -> Reference:
    m = re.match(r"^(.+?)\.\s+(.+?)(?:[.?]\s+(.*)|$)", text)
    if not m:
        return ref
    authors = _repair_pdf_capitals(m.group(1))
    title, source = m.group(2).strip(), (m.group(3) or "")
    if re.fullmatch(r"(?:1[89]|20)\d\d[a-z]?", title) and source:    # Harvard without brackets: "Sharma, R. 2021. Title."
        year_part = title
        t2 = re.match(r"^(.+?)(?:[.?]\s+(.*)|$)", source)
        title, source = t2.group(1).strip(), year_part + " " + (t2.group(2) or "")
    first = authors.split(",")[0].strip()
    if re.search(r"\s[A-Z]{1,3}$", first):                       # "Abi Khalil C" → "Abi Khalil"
        first = re.sub(r"\s+[A-Z]{1,3}$", "", first)
    ref.first_author = first or None
    ref.title = title.strip(" .") or None
    ym = _YEAR_RE.search(source) or _YEAR_RE.search(title)          # the year sits in the source part
    if ym:
        y = int(ym.group(1) or ym.group(2))
        ref.year, ref.is_bs = y, y > BS_THRESHOLD
        ref.year_ad = y - 57 if ref.is_bs else y
    return ref


def parse_references(text: str) -> list[Reference]:
    return [parse_reference(e) for e in split_entries(text)]
