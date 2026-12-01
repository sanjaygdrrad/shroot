"""Read a whole paper: find the reference list and the in-text citations, and cross-check them.

Citation styles understood:
  APA / Harvard, parenthetical   (Sharma, 2021) · (Sharma & Gurung, 2021, p. 4) · (Thapa et al., 2019; Rai, n.d.)
  APA / Harvard, narrative       Sharma (2021) · Thapa et al. (2019) · शर्मा (२०७८)
  Numbered (IEEE, Vancouver)     [1] · [2, 5] · [3–6]
Bikram Sambat years and Devanagari names work the same way as in the reference checker.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

from .normalize import same_name, to_latin_digits
from .references import Reference, parse_references
from .similarity import _HEADING_KEYS, _QUOTES, _REF_HEADING, _heading_key, body_end, words

_APPENDIX = re.compile(r"^[ \t]*(?:appendix|appendices|annex(?:es)?|परिशिष्ट|अनुसूची)\b.*$", re.IGNORECASE | re.MULTILINE)
_HEADING_LINE = re.compile(r"^[^\n]*\n?")

_YEAR = r"(?:1[89]\d\d|20\d\d|21\d\d)[a-z]?|n\.\s?d\.|in press|मिति नभएको"
_NAME = r"[A-ZÀ-Þ][\w'’\-]+|[ऀ-ॿ]+"
_PAREN = re.compile(r"\(([^()]{2,400}?)\)")
_PART_YEAR = re.compile(_YEAR, re.IGNORECASE)
_LEAD = re.compile(r"^(?:see also|see|e\.g\.,?|cf\.|i\.e\.,?|as cited in|उदाहरणका लागि|हेर्नुहोस्)\s+", re.IGNORECASE)
_NARRATIVE = re.compile(
    rf"(?<![\w(])({_NAME})((?:\s+(?:et al\.?|र अन्य|and\s+(?:{_NAME})|&\s+(?:{_NAME})|र\s+(?:{_NAME})))?)\s+\(({_YEAR})(?:,[^)]*)?\)",
    re.IGNORECASE)
_NUMERIC = re.compile(r"\[(\d{1,3}(?:\s*[-–,]\s*\d{1,3})*)\]")
_STRONG = re.compile(r"et al|&|\band\b|\bर\b", re.IGNORECASE)


@dataclass
class Citation:
    text: str                    # as written
    author: str | None           # first surname
    year: str | None             # "2021", "2021a", "n.d." (calendar as written)
    start: int
    narrative: bool = False
    strong: bool = True          # False for a narrative citation that could be a false alarm ("Nepal (2021)")


@dataclass
class Paper:
    text: str
    body: str
    references_text: str
    references: list[Reference]
    citations: list[Citation] = field(default_factory=list)
    numbered: list[int] = field(default_factory=list)     # [n] citations, if the paper uses numbers
    has_reference_list: bool = True


def split_paper(text: str) -> tuple[str, str]:
    """(body, reference list). The reference list ends at an appendix heading, if any."""
    end = body_end(text)
    if end >= len(text):
        return text, ""
    refs = text[end:]
    first_line = refs.split("\n", 1)[0]
    is_heading = _heading_key(first_line) in _HEADING_KEYS or bool(_REF_HEADING.match(first_line))
    if is_heading or not re.match(r"^[ \t]*\[?\d{1,3}[.\])][ \t]+\S", first_line):
        refs = _HEADING_LINE.sub("", refs, count=1)     # drop the heading; keep reference "1. …" when there is none
    m = _APPENDIX.search(refs)
    if m:
        refs = refs[:m.start()]
    return text[:end], refs.strip()


def _year_key(y: str | None) -> str | None:
    if not y:
        return None
    y = y.lower().replace(" ", "")
    return "n.d." if y in ("n.d.", "मितिनभएको", "inpress") else re.sub(r"[a-z]$", "", y)


def find_citations(body: str) -> list[Citation]:
    text = to_latin_digits(body)                                 # same length: offsets stay valid
    out: list[Citation] = []
    taken: list[tuple[int, int]] = []
    for m in _PAREN.finditer(text):
        inner = m.group(1)
        if not _PART_YEAR.search(inner):
            continue
        found = False
        for part in re.split(r";", inner):
            part = _LEAD.sub("", part.strip())
            name = re.match(rf"({_NAME})", part)
            first_year = _PART_YEAR.search(part)
            if not name or not first_year or name.end() > first_year.start():
                continue                                      # "(2015–2020)", "(in 2021)": no author before the year
            years = _PART_YEAR.findall(part[first_year.start():])
            for y in years:
                out.append(Citation(body[m.start():m.end()], name.group(1), y, m.start()))
            found = True
        if found:
            taken.append((m.start(), m.end()))
    for m in _NARRATIVE.finditer(text):
        if any(a <= m.start() < b for a, b in taken):
            continue
        out.append(Citation(body[m.start():m.end()], m.group(1), m.group(3), m.start(), narrative=True,
                            strong=bool(_STRONG.search(m.group(2) or ""))))
    return sorted(out, key=lambda c: c.start)


def find_numbered(body: str) -> list[int]:
    nums: list[int] = []
    for m in _NUMERIC.finditer(to_latin_digits(body)):
        for piece in m.group(1).split(","):
            rng = re.fullmatch(r"\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*", piece)
            if not rng:
                continue
            a, b = int(rng.group(1)), int(rng.group(2)) if rng.group(2) else None
            nums.extend(range(a, b + 1) if b and 0 < b - a < 50 else [a])
    return nums


# Vancouver superscripts come out of PDFs as plain numbers after punctuation or a word: "mortality. 2,3",
# "GCC). 9,10", "factors.5". Data looks similar ("aged 40–80", "51.3%"), so a number only counts when it
# fits the Vancouver rule: references are numbered in order of first citation, so each new number is at
# most one more than the highest seen so far, and none is larger than the reference list.
_SUPERSCRIPT = re.compile(r"(?:(?<=[^\d\s][.,;:)\]’”])\s?|(?<=[A-Za-z]))(\d{1,3}(?:\s?[,–-]\s?\d{1,3})*)"
                         r"(?![\d.,]\d|\s?%|\s?(?:mm|cm|kg|mg|ml|years?|yrs?|months?|days?|hours?|°|×))"
                         r"(?=[.,;:)]|\s*$|\s+[A-Za-z‘“\"])", re.MULTILINE)   # then a word, not "(3.0)" or more numbers (tables)


_NOT_A_CITATION = re.compile(r"(?:\b(?:No|Vol|vol|p|pp|Fig|Figs|Table|Tables|Ref|Eq|ed|eds|Ch|Sec|Suppl)\.?|\b(?:Table|Figure|Chapter|Section))\s*$")


def find_superscripts(body: str, n_refs: int) -> list[int]:
    if n_refs < 3:
        return []
    text = to_latin_digits(body)
    out: list[int] = []
    highest = 0
    for m in _SUPERSCRIPT.finditer(text):
        if _NOT_A_CITATION.search(text[max(0, m.start() - 8):m.start()]):
            continue                                              # "No. 3", "Vol. 38", "p. 12", "Table 2"
        nums: list[int] = []
        for piece in re.split(r"\s?,\s?", m.group(1)):
            rng = re.fullmatch(r"(\d+)(?:\s?[–-]\s?(\d+))?", piece)
            if not rng:
                nums = []
                break
            a, b = int(rng.group(1)), int(rng.group(2)) if rng.group(2) else None
            nums.extend(range(a, b + 1) if b and 0 < b - a < 50 else [a])
        if not nums or min(nums) < 1 or max(nums) > n_refs:
            continue
        new = sorted(x for x in set(nums) if x > highest)
        if new and new != list(range(highest + 1, highest + 1 + len(new))):
            continue                                              # skips numbers: data, not a citation
        highest = max(highest, *nums)
        out.extend(nums)
    return out if len(set(out)) >= 3 else []


def _numbered_list(refs_text: str) -> bool:
    lines = [l for l in refs_text.split("\n") if l.strip()]
    return sum(1 for l in lines[:40] if re.match(r"^[ \t]*\[?\d{1,3}[.\])][ \t]+\S", l)) >= 3


def read_paper(text: str) -> Paper:
    text = text.replace("\r\n", "\n")
    body, refs_text = split_paper(text)
    p = Paper(text, body, refs_text, parse_references(refs_text) if refs_text else [], has_reference_list=bool(refs_text))
    p.citations = find_citations(body)
    numbered = find_numbered(body)
    if not numbered and p.references and _numbered_list(refs_text):
        numbered = find_superscripts(body, len(p.references))   # Vancouver superscripts
    if len(numbered) > len(p.citations):                       # the paper uses a numbered style
        p.numbered, p.citations = numbered, []
    return p


# ---------- cross-check ----------
def _ref_year(r: Reference) -> str | None:
    if r.year:
        return str(r.year)
    raw = r.raw.lower()
    return "n.d." if "n.d." in raw or "मिति नभएको" in r.raw else None


def _matches(c: Citation, r: Reference) -> bool:
    return bool(c.author and r.first_author and same_name(c.author, r.first_author))


def cross_check(p: Paper) -> dict:
    """Which citations have no reference, which references are never cited, and where years disagree."""
    missing, maybe, year_mismatch = [], [], []
    cited_refs: set[int] = set()
    seen: set[tuple] = set()
    if p.numbered and p.references:
        n = len(p.references)
        cited_refs = {k - 1 for k in p.numbered if 1 <= k <= n}
        missing = [{"text": f"[{k}]", "author": None, "year": None} for k in sorted(set(p.numbered)) if k > n]
        uncited = [i for i in range(n) if i not in cited_refs]
        return {"style": "numbered", "citations": len(p.numbered), "missing": missing, "maybe_missing": [],
                "uncited": uncited, "year_mismatch": [], "cited": sorted(cited_refs)}

    for c in p.citations:
        same_author = [i for i, r in enumerate(p.references) if _matches(c, r)]
        exact = [i for i in same_author if _year_key(_ref_year(p.references[i])) == _year_key(c.year)]
        if exact:
            cited_refs.update(exact)
            continue
        key = (c.author, _year_key(c.year))
        if key in seen:
            continue
        seen.add(key)
        if same_author:
            cited_refs.update(same_author)
            years = sorted({_ref_year(p.references[i]) or "?" for i in same_author})
            year_mismatch.append({"text": c.text, "author": c.author, "year": c.year, "ref_years": years,
                                  "refs": same_author})
        elif c.strong:
            missing.append({"text": c.text, "author": c.author, "year": c.year})
        else:                                             # "Bhattarai (2018)", but also "Nepal (2021)"
            maybe.append({"text": c.text, "author": c.author, "year": c.year})
    uncited = [i for i in range(len(p.references)) if i not in cited_refs]
    return {"style": "author-year", "citations": len(p.citations), "missing": missing, "maybe_missing": maybe,
            "uncited": uncited,
            "year_mismatch": year_mismatch, "cited": sorted(cited_refs)}


def quotation_share(body: str) -> float:
    """Percent of the body's words that sit inside quotation marks."""
    all_words = words(body)
    if not all_words:
        return 0.0
    spans = [(m.start(), m.end()) for m in _QUOTES.finditer(body)]
    inside = sum(1 for w in all_words if any(a <= w.start and w.end <= b for a, b in spans))
    return round(100 * inside / len(all_words), 1)
