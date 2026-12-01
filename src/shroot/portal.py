"""The functions the web app calls (through Pyodide). Plain dicts and lists in, plain dicts and lists out.

References are checked in two steps, because the browser fetches with JavaScript:
    plan_refs(text)                       → which DOIs and searches to fetch
    check_refs(text, dois, searches, lang) → the results, in English or Nepali

The browser passes the services' answers through unchanged:
    dois     {doi: Crossref "message" object, or None when Crossref says 404}
    searches {query: {"crossref": [items], "openalex": [results]}}   (a missing list = that service failed)
"""
from __future__ import annotations

import re
import urllib.parse
import unicodedata

from . import __version__
from .checker import ICON, TEXT, check_reference, search_query
from .lookup import PrefetchedLookup, abstract_from_openalex, record_from_crossref, record_from_openalex
from .integrity import check_text, clean_text, history_notes, inspect_docx
from .opensources import probe_phrases
from .style import check_style
from .paper import cross_check, quotation_share, read_paper
from .references import Reference, parse_references
from .similarity import compare, segments


FULLTEXT_MIN_WORDS = 200                                       # shorter: an abstract or a stub, not a full text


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
    return {"refs": refs, "has_reference_list": p.has_reference_list, "words": len(p.body.split()),
            "probes": probe_phrases(text)}


def paper_report(text: str, dois: dict | None = None, searches: dict | None = None, works: dict | None = None,
                 extra_sources: list | None = None, lang: str = "en", docx: bytes | None = None,
                 wiki_pages: list | None = None, open_works: list | None = None, min_match_words: int = 0,
                 fulltexts: dict | None = None) -> dict:
    """The full report. works: {doi: OpenAlex work} for abstracts (DOIs from the references and from search matches).
    docx: the original Word file's bytes, when the paper was opened from one (for hidden-text and history checks).
    wiki_pages: [{"lang": "en"|"ne", "title", "text"}] and open_works: [OpenAlex works] found by the open-source search.
    min_match_words: ignore matching passages shorter than this many words (0 = keep all), like Turnitin's
    "exclude small matches".
    fulltexts: {doi: text} open-access full texts (Europe PMC) of cited works; used in place of the abstract."""
    p = read_paper(text)
    refs, checks = _results(p.references, _lookup(dois, searches, lang), lang)
    works = {k.lower(): v for k, v in (works or {}).items() if v}
    fulltexts = {k.lower(): v for k, v in (fulltexts or {}).items() if v and len(v.split()) >= FULLTEXT_MIN_WORDS}

    sources, meta = [], []
    for i, c in enumerate(checks):                            # abstracts of the works the paper cites
        if c.status not in SAME_PAPER or not c.record:
            continue
        doi = (c.record.get("doi") or "").lower()
        abstract = abstract_from_openalex(works[doi]) if doi in works else ""
        abstract = abstract or c.record.get("abstract") or ""
        full = fulltexts.get(doi, "")
        if full or len(abstract.split()) >= 20:
            who = c.ref.first_author or (c.record.get("authors") or ["?"])[0]
            sources.append({"name": f"{who} {c.ref.year or c.record.get('year') or ''}".strip(), "text": full or abstract})
            meta.append({"kind": "fulltext" if full else "abstract", "ref": i, "doi": doi})
    for s in extra_sources or []:
        if (s.get("text") or "").strip():
            sources.append({"name": s.get("name") or f"Source {len(sources) + 1}", "text": s["text"]})
            meta.append({"kind": "yours"})
    _add_open_sources(sources, meta, checks, wiki_pages, open_works)

    # Wider searches find related texts that share common phrases; only longer passages count for them.
    mins = {i: max(min_match_words, OPEN_MIN_WORDS if m["kind"] in ("wikipedia", "open") else 0) for i, m in enumerate(meta)}
    sim = compare_texts(text, sources, lang, mins)
    for m, ps in zip(meta, sim["per_source"]):
        ps.update(m)
    x = cross_check(p)
    names = [r.raw for r in p.references]
    x["uncited"] = [{"index": i, "raw": names[i]} for i in x["uncited"]]
    return {
        "words": sim["words"],
        "characters": len(re.sub(r"\s+", "", p.body)),            # without spaces, reference list excluded
        "min_match_words": min_match_words,
        "has_reference_list": p.has_reference_list,
        "references": refs,
        "citations": x,
        "similarity": sim,
        "abstracts_compared": sum(1 for m in meta if m["kind"] == "abstract"),
        "fulltexts_compared": sum(1 for m in meta if m["kind"] == "fulltext"),
        "quotation_share": quotation_share(p.body),
        "integrity": integrity_report(text, docx, sim["words"]),
        "version": __version__,
        "style": check_style(text) if p.has_reference_list else [],
        "style_numbered": bool(p.numbered),
    }


OPEN_MIN_WORDS = 8


def _add_open_sources(sources: list, meta: list, checks: list, wiki_pages: list | None, open_works: list | None) -> None:
    """Wikipedia articles and OpenAlex abstracts found by phrase search. Works the paper cites are skipped
    (they are already compared as cited works), and so is anything without enough text to compare."""
    cited = {(c.ref.doi or "").lower() for c in checks} | {((c.record or {}).get("doi") or "").lower() for c in checks}
    cited.discard("")
    seen = set()
    for page in wiki_pages or []:
        title, wlang, text = page.get("title") or "", page.get("lang") or "en", page.get("text") or ""
        if not title or (wlang, title) in seen or len(text.split()) < 20:
            continue
        seen.add((wlang, title))
        sources.append({"name": f"Wikipedia ({wlang}): {title}", "text": text})
        meta.append({"kind": "wikipedia", "url": f"https://{wlang}.wikipedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))}"})
    for item in open_works or []:
        rec = record_from_openalex(item)
        key = rec["doi"] or item.get("id") or rec["title"]
        if not key or key in seen or (rec["doi"] and rec["doi"] in cited) or len(rec["abstract"].split()) < 20:
            continue
        seen.add(key)
        who = (rec["authors"] or ["?"])[0] or "?"
        title = rec["title"] if len(rec["title"]) <= 70 else rec["title"][:67] + "…"
        sources.append({"name": f"{who} {rec['year'] or ''}: {title}".replace("  ", " "), "text": rec["abstract"]})
        meta.append({"kind": "open", "url": f"https://doi.org/{rec['doi']}" if rec["doi"] else (item.get("id") or "")})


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


def compare_texts(draft: str, sources: list[dict], lang: str = "en", min_words: dict | None = None) -> dict:
    """sources: [{"name": "...", "text": "..."}]. min_words: {source index: shortest passage that counts}."""
    texts = [s.get("text") or "" for s in sources]
    r = compare(draft, texts, lang)
    if min_words:
        r.passages = [p for p in r.passages if p.words >= min_words.get(p.source, 0)]
    passages = [{"source": p.source, "words": p.words, "quoted": p.quoted,
                 "draft_text": draft[p.draft_start:p.draft_end],
                 "source_text": texts[p.source][p.source_start:p.source_end]} for p in r.passages]
    return {
        "words": r.words,
        "percent": r.percent(),
        "percent_quoted": r.percent(quoted=True),
        "per_source": [{"name": s.get("name") or f"Source {i + 1}", "percent": r.percent(source=i),
                        "percent_quoted": r.percent(quoted=True, source=i), "words": len(texts[i].split()),
                        "matched_words": r.matched_words(source=i),
                        "matched_words_quoted": r.matched_words(quoted=True, source=i)}
                       for i, s in enumerate(sources)],
        "passages": passages,
        "segments": segments(draft, r),
        "skipped_references": r.checked_until < len(draft),
        "legacy_font": {"draft": lang == "ne" and looks_like_legacy_font(draft),
                        "sources": [lang == "ne" and looks_like_legacy_font(t) for t in texts]},
    }
