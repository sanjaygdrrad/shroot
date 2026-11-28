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
from .lookup import PrefetchedLookup, abstract_from_openalex, record_from_crossref, record_from_openalex
from .integrity import check_text, clean_text, history_notes, inspect_docx
from .paper import cross_check, quotation_share, read_paper
from .references import Reference, parse_references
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


def _lookup(dois: dict | None, searches: dict | None, lang: str) -> PrefetchedLookup:
    recs = {k: (record_from_crossref(v) if v else None) for k, v in (dois or {}).items()}
    found = {}
    for q, ans in (searches or {}).items():
        if ans.get("crossref") is None and ans.get("openalex") is None:
            continue                                        # both services failed: leave unanswered
        found[q] = ([record_from_crossref(i) for i in ans.get("crossref") or []] +
                    [record_from_openalex(i) for i in ans.get("openalex") or []])
    return PrefetchedLookup(recs, found, error="no connection" if lang == "en" else "इन्टरनेट जडान छैन")


def _results(refs: list[Reference], lookup: PrefetchedLookup, lang: str) -> tuple[dict, list]:
    t = TEXT.get(lang, TEXT["en"])
    out, checks = [], []
    for r in refs:
        c = check_reference(r, lookup, lang)
        checks.append(c)
        out.append({"raw": r.raw, "status": c.status, "icon": ICON[c.status], "label": t[c.status],
                    "message": c.message, "doi": r.doi, "year": r.year, "is_bs": r.is_bs,
                    "found_doi": (c.record or {}).get("doi") if c.status in ("verified", "found_without_doi") else None,
                    "links": [] if c.status == "verified" else _links(r.raw, r.title, lang)})
    counts: dict[str, int] = {}
    for item in out:
        counts[item["status"]] = counts.get(item["status"], 0) + 1
    return {"results": out, "counts": counts, "labels": {k: t[k] for k in ICON}, "icons": ICON}, checks


def check_refs(text: str, dois: dict | None = None, searches: dict | None = None, lang: str = "en") -> dict:
    return _results(parse_references(text), _lookup(dois, searches, lang), lang)[0]


# ---------- whole paper ----------
SAME_PAPER = ("verified", "check_details", "found_without_doi")


def plan_paper(text: str) -> dict:
    """What the browser should fetch for a whole paper: reference lookups, then OpenAlex abstracts by DOI."""
    p = read_paper(text)
    refs = [{"raw": r.raw, "doi": r.doi, "query": None if r.doi or not r.title else search_query(r)}
            for r in p.references]
    return {"refs": refs, "has_reference_list": p.has_reference_list, "words": len(p.body.split())}


def paper_report(text: str, dois: dict | None = None, searches: dict | None = None, works: dict | None = None,
                 extra_sources: list | None = None, lang: str = "en", docx: bytes | None = None) -> dict:
    """The full report. works: {doi: OpenAlex work} for abstracts (DOIs from the references and from search matches).
    docx: the original Word file's bytes, when the paper was opened from one (for hidden-text and history checks)."""
    p = read_paper(text)
    refs, checks = _results(p.references, _lookup(dois, searches, lang), lang)
    works = {k.lower(): v for k, v in (works or {}).items() if v}

    sources, meta = [], []
    for i, c in enumerate(checks):                            # abstracts of the works the paper cites
        if c.status not in SAME_PAPER or not c.record:
            continue
        doi = (c.record.get("doi") or "").lower()
        abstract = abstract_from_openalex(works[doi]) if doi in works else ""
        abstract = abstract or c.record.get("abstract") or ""
        if len(abstract.split()) >= 20:
            who = c.ref.first_author or (c.record.get("authors") or ["?"])[0]
            sources.append({"name": f"{who} {c.ref.year or c.record.get('year') or ''}".strip(), "text": abstract})
            meta.append({"kind": "abstract", "ref": i, "doi": doi})
    for s in extra_sources or []:
        if (s.get("text") or "").strip():
            sources.append({"name": s.get("name") or f"Source {len(sources) + 1}", "text": s["text"]})
            meta.append({"kind": "yours"})

    sim = compare_texts(text, sources, lang)
    for m, ps in zip(meta, sim["per_source"]):
        ps.update(m)
    x = cross_check(p)
    names = [r.raw for r in p.references]
    x["uncited"] = [{"index": i, "raw": names[i]} for i in x["uncited"]]
    return {
        "words": sim["words"],
        "has_reference_list": p.has_reference_list,
        "references": refs,
        "citations": x,
        "similarity": sim,
        "abstracts_compared": sum(1 for m in meta if m["kind"] == "abstract"),
        "quotation_share": quotation_share(p.body),
        "integrity": integrity_report(text, docx, sim["words"]),
    }


def integrity_report(text: str, docx: bytes | None = None, words: int = 0) -> dict:
    t = check_text(text)
    d = inspect_docx(docx) if docx is not None else None
    if d is not None and not d.get("ok"):
        d = None
    warnings = sum([t["invisible"] > 0, t["mixed_words"] > 0, bool(t["odd_space_examples"]),
                    bool(d and (d["white"] or d["tiny"] or d["hidden"])), bool(d and (d["comments"] or d["insertions"] or d["deletions"]))])
    return {"text": t, "docx": d, "history": history_notes(d["properties"], words) if d else [],
            "warnings": warnings, "cleaned": clean_text(text) if t["invisible"] or t["odd_space_examples"] or t["mixed_words"] else None}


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
