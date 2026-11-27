"""The functions the web app calls (through Pyodide). Plain dicts and lists in, plain dicts and lists out.

References are checked in two steps, because the browser fetches with JavaScript:
    plan_refs(text)                       → which DOIs and searches to fetch
    check_refs(text, dois, searches, lang) → the results, in English or Nepali

The browser passes the services' answers through unchanged:
    dois     {doi: Crossref "message" object, or None when Crossref says 404}
    searches {query: {"crossref": [items], "openalex": [results]}}   (a missing list = that service failed)
"""
from __future__ import annotations

import urllib.parse
import unicodedata

from .checker import ICON, TEXT, check_reference, search_query
from .lookup import PrefetchedLookup, record_from_crossref, record_from_openalex
from .references import parse_references
from .similarity import compare, segments


def plan_refs(text: str) -> dict:
    refs = parse_references(text)
    return {"refs": [{"raw": r.raw, "doi": r.doi, "query": None if r.doi or not r.title else search_query(r)}
                     for r in refs]}


def _links(raw: str, title: str | None, lang: str) -> list[dict]:
    q = urllib.parse.quote(title or raw[:200])
    links = [{"name": "Google Scholar", "url": f"https://scholar.google.com/scholar?q={q}"}]
    if lang == "ne" or any("ऀ" <= c <= "ॿ" for c in raw):
        links.append({"name": "NepJOL", "url": f"https://www.nepjol.info/index.php/index/search/search?query={q}"})
    return links


def check_refs(text: str, dois: dict | None = None, searches: dict | None = None, lang: str = "en") -> dict:
    dois = {k: (record_from_crossref(v) if v else None) for k, v in (dois or {}).items()}
    found = {}
    for q, ans in (searches or {}).items():
        if ans.get("crossref") is None and ans.get("openalex") is None:
            continue                                        # both services failed: leave unanswered
        found[q] = ([record_from_crossref(i) for i in ans.get("crossref") or []] +
                    [record_from_openalex(i) for i in ans.get("openalex") or []])
    lookup = PrefetchedLookup(dois, found, error="no connection" if lang == "en" else "इन्टरनेट जडान छैन")
    t = TEXT.get(lang, TEXT["en"])
    out = []
    for r in parse_references(text):
        c = check_reference(r, lookup, lang)
        out.append({"raw": r.raw, "status": c.status, "icon": ICON[c.status], "label": t[c.status],
                    "message": c.message, "doi": r.doi, "year": r.year, "is_bs": r.is_bs,
                    "found_doi": (c.record or {}).get("doi") if c.status in ("verified", "found_without_doi") else None,
                    "links": [] if c.status == "verified" else _links(r.raw, r.title, lang)})
    counts: dict[str, int] = {}
    for item in out:
        counts[item["status"]] = counts.get(item["status"], 0) + 1
    return {"results": out, "counts": counts, "labels": {k: t[k] for k in ICON}, "icons": ICON}


def looks_like_legacy_font(text: str) -> bool:
    """Nepali typed in Preeti/Kantipur fonts is stored as Latin letters ('g]kfn' for नेपाल).
    In Nepali mode, mostly-Latin text full of ] ; ' and digits-in-words is a strong sign."""
    letters = [c for c in text if unicodedata.category(c)[0] == "L"]
    if len(letters) < 40:
        return False
    deva = sum(1 for c in letters if "ऀ" <= c <= "ॿ")
    odd = sum(text.count(c) for c in "];'\\{|}")
    return deva / len(letters) < 0.2 and odd / len(letters) > 0.03


def compare_texts(draft: str, sources: list[dict], lang: str = "en") -> dict:
    """sources: [{"name": "...", "text": "..."}]"""
    texts = [s.get("text") or "" for s in sources]
    r = compare(draft, texts, lang)
    passages = [{"source": p.source, "words": p.words, "quoted": p.quoted,
                 "draft_text": draft[p.draft_start:p.draft_end],
                 "source_text": texts[p.source][p.source_start:p.source_end]} for p in r.passages]
    return {
        "words": r.words,
        "percent": r.percent(),
        "percent_quoted": r.percent(quoted=True),
        "per_source": [{"name": s.get("name") or f"Source {i + 1}", "percent": r.percent(source=i),
                        "percent_quoted": r.percent(quoted=True, source=i), "words": len(texts[i].split())}
                       for i, s in enumerate(sources)],
        "passages": passages,
        "segments": segments(draft, r),
        "skipped_references": r.checked_until < len(draft),
        "legacy_font": {"draft": lang == "ne" and looks_like_legacy_font(draft),
                        "sources": [lang == "ne" and looks_like_legacy_font(t) for t in texts]},
    }
