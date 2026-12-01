"""APA 7 style suggestions: the rules supervisors most often mark down.

Reference list
  ref_order             entries in alphabetical order of first author (Latin and Devanagari entries checked
                        separately; numbered lists are ordered by citation, so they are skipped)
  ref_and               "&" before the last author, not "and"
  ref_doi_format        DOIs written as https://doi.org/…, not "doi:…" or dx.doi.org
  ref_retrieved         "Retrieved from" is no longer needed before a URL (only with a retrieval date)
  ref_duplicate         the same work listed twice
  ref_same_author_year  same first author and year twice: add a, b (2021a, 2021b)
In the text
  cite_comma            a comma between author and year: (Sharma, 2021)
  cite_and_paren        "&" inside parentheses: (Sharma & Gurung, 2021)
  cite_amp_narrative    "and" in running text: Sharma and Gurung (2021)
  cite_etal             three or more authors: (Thapa et al., 2019)

Rules about "&" and "and" apply to English names only: Nepali writing uses "र" in both places.
Every finding is a suggestion; nothing here changes the similarity or reference results.
"""
from __future__ import annotations

import re
import unicodedata

from .checker import title_similarity
from .normalize import same_name, to_latin_digits
from .paper import _LEAD, _NARRATIVE, _PAREN, _PART_YEAR, Paper, read_paper

_DEVA = re.compile(r"[ऀ-ॿ]")
_SUFFIX_YEAR = re.compile(r"\((\d{4})([a-z])\)")
_BAD_DOI = re.compile(r"\bdoi:\s*10\.|https?://dx\.doi\.org/|http://doi\.org/", re.IGNORECASE)
_RETRIEVED = re.compile(r"\bretrieved from\b", re.IGNORECASE)
_REF_AND = re.compile(r"(?:,|\.)\s+and\s+[A-ZÀ-Þ]")
MAX_EXAMPLES = 5


def _sort_key(name: str) -> str:
    name = unicodedata.normalize("NFKD", name or "")
    return "".join(c for c in name if not unicodedata.combining(c)).casefold()


def _author_part(raw: str) -> str:
    return raw.split("(")[0] if "(" in raw else raw


def _authors_key(raw: str) -> str:
    """The whole author list, without punctuation or spacing differences ("&" and "and" count as the same)."""
    part = re.sub(r"\band\b|&|\bर\b", " ", _author_part(raw).casefold())
    return re.sub(r"[\W\d_]+", "", part)


def _add(out: dict, code: str, example: str) -> None:
    item = out.setdefault(code, {"code": code, "count": 0, "examples": []})
    item["count"] += 1
    if len(item["examples"]) < MAX_EXAMPLES and example not in item["examples"]:
        item["examples"].append(example)


def _reference_rules(p: Paper, out: dict) -> None:
    refs = p.references
    if not p.numbered:                                     # numbered styles list in order of citation
        for script in (False, True):
            group = [r for r in refs if bool(_DEVA.search(r.first_author or "")) == script and r.first_author]
            for a, b in zip(group, group[1:]):
                if _sort_key(a.first_author) > _sort_key(b.first_author):
                    _add(out, "ref_order", f"{a.first_author} → {b.first_author}")
    seen_doi, seen_text = {}, {}                         # doi → title, so a wrongly reused DOI isn't a "duplicate"
    for r in refs:
        raw = r.raw
        if not _DEVA.search(_author_part(raw)) and _REF_AND.search(_author_part(raw)):
            _add(out, "ref_and", _author_part(raw).strip())
        bad = _BAD_DOI.search(raw)
        if bad:
            _add(out, "ref_doi_format", raw[bad.start():].split()[0] if raw[bad.start():].split() else raw[:80])
        if _RETRIEVED.search(raw):
            _add(out, "ref_retrieved", raw[:90] + ("…" if len(raw) > 90 else ""))
        key_text = re.sub(r"\W+", " ", raw.casefold()).strip()
        same_doi_same_title = bool(r.doi and r.doi in seen_doi and (title_similarity(r.title, seen_doi[r.doi]) or 0) >= 0.85)
        if same_doi_same_title or key_text in seen_text:
            _add(out, "ref_duplicate", raw[:90] + ("…" if len(raw) > 90 else ""))
        if r.doi and r.doi not in seen_doi:
            seen_doi[r.doi] = r.title
        seen_text[key_text] = True
    for i, a in enumerate(refs):
        for b in refs[i + 1:]:
            # APA: letters are needed only when the whole author list is the same, not just the first author
            if a.first_author and b.first_author and a.year and a.year == b.year and same_name(a.first_author, b.first_author) \
                    and _authors_key(a.raw) == _authors_key(b.raw) \
                    and not (_SUFFIX_YEAR.search(to_latin_digits(a.raw)) and _SUFFIX_YEAR.search(to_latin_digits(b.raw))) \
                    and re.sub(r"\W+", "", a.raw.casefold()) != re.sub(r"\W+", "", b.raw.casefold()):
                _add(out, "ref_same_author_year", f"{a.first_author} ({a.year})")


def _citation_rules(p: Paper, out: dict) -> None:
    body = to_latin_digits(p.body)                         # same length: positions stay valid
    for m in _PAREN.finditer(body):
        inner = m.group(1)
        if not _PART_YEAR.search(inner):
            continue
        original = p.body[m.start():m.end()]
        for part in inner.split(";"):
            part = _LEAD.sub("", part.strip())
            y = _PART_YEAR.search(part)
            names = part[:y.start()] if y else ""
            if not y or not re.match(r"[A-ZÀ-Þऀ-ॿ]", names):
                continue                                   # "(2015–2020)", "(in 2021)": not a citation
            if not names.rstrip().endswith(","):
                _add(out, "cite_comma", original)
            latin = not _DEVA.search(names)
            if latin and re.search(r"\band\b", names):
                _add(out, "cite_and_paren", original)
            if "et al" not in names and "अन्य" not in names:
                authors = [s for s in re.split(r",|&|\band\b|\sर\s", names) if s.strip()]
                if len(authors) >= 3:
                    _add(out, "cite_etal", original)
    for m in _NARRATIVE.finditer(body):
        if "&" in (m.group(2) or "") and not _DEVA.search(m.group(1)):
            _add(out, "cite_amp_narrative", p.body[m.start():m.end()])


def check_style(text: str) -> list[dict]:
    """APA 7 suggestions, most common first: [{"code", "count", "examples"}]."""
    p = read_paper(text)
    if p.numbered:
        return []                      # numbered styles (Vancouver, IEEE) follow other rules: no APA advice
    out: dict = {}
    if p.references:
        _reference_rules(p, out)
    if p.citations:
        _citation_rules(p, out)
    return sorted(out.values(), key=lambda f: -f["count"])
