"""Check each reference against Crossref and explain the result in plain language."""
from __future__ import annotations

from dataclasses import dataclass
from difflib import SequenceMatcher

from .lookup import Lookup, LookupUnavailable
from .normalize import norm_title, same_name
from .references import Reference

VERIFIED, CHECK_DETAILS, DOI_MISMATCH, DOI_NOT_FOUND, FOUND_NO_DOI, NOT_FOUND, UNCHECKED, NO_TITLE = (
    "verified", "check_details", "doi_mismatch", "doi_not_found", "found_without_doi", "not_found_online",
    "unchecked", "could_not_read")

ICON = {VERIFIED: "✅", CHECK_DETAILS: "⚠️", DOI_MISMATCH: "❌", DOI_NOT_FOUND: "❌", FOUND_NO_DOI: "💡",
        NOT_FOUND: "ℹ️", UNCHECKED: "⏸️", NO_TITLE: "ℹ️"}
LABEL = {VERIFIED: "Verified", CHECK_DETAILS: "Check details", DOI_MISMATCH: "DOI belongs to a different publication",
         DOI_NOT_FOUND: "DOI not registered", FOUND_NO_DOI: "Found: DOI missing", NOT_FOUND: "Not found online",
         UNCHECKED: "Not checked", NO_TITLE: "Could not read"}


@dataclass
class Check:
    ref: Reference
    status: str
    message: str
    record: dict | None = None
    title_similarity: float | None = None


def title_similarity(a: str | None, b: str | None) -> float | None:
    if not a or not b:
        return None
    a, b = norm_title(a), norm_title(b)
    if a == b or (len(a) > 15 and (a in b or b in a)):    # subtitle added/dropped
        return 1.0
    return round(SequenceMatcher(None, a, b).ratio(), 3)


def _author_match(ref: Reference, rec: dict) -> bool | None:
    if not ref.first_author or not rec.get("authors"):
        return None
    return any(same_name(ref.first_author, a) for a in rec["authors"] if a)


def _year_match(ref: Reference, rec: dict) -> bool | None:
    if ref.year_ad is None or rec.get("year") is None:
        return None
    return abs(ref.year_ad - rec["year"]) <= 1      # online-first vs print year; BS→AD is ±1


def _describe(rec: dict) -> str:
    who = rec["authors"][0] if rec.get("authors") else "unknown author"
    return f"“{rec.get('title') or 'untitled'}” ({who}, {rec.get('year') or 'n.d.'})"


def check_reference(ref: Reference, lookup: Lookup) -> Check:
    try:
        if ref.doi:
            rec = lookup.by_doi(ref.doi)
            if rec is None:
                return Check(ref, DOI_NOT_FOUND, f"No publication is registered with DOI {ref.doi}. Check the DOI "
                             "against the original paper. AI tools often invent DOIs that look real.")
            sim, author, year = title_similarity(ref.title, rec["title"]), _author_match(ref, rec), _year_match(ref, rec)
            if sim is not None and sim < 0.6 and author is not True:
                return Check(ref, DOI_MISMATCH, f"This DOI belongs to a different publication: {_describe(rec)}. "
                             "The reference may be wrong or invented. Find the real source before citing it.", rec, sim)
            problems = []
            if sim is not None and sim < 0.85:
                problems.append("the title differs from the registered title")
            if author is False:
                problems.append("the first author differs")
            if year is False:
                problems.append(f"the year differs (registered: {rec['year']})")
            if problems:
                return Check(ref, CHECK_DETAILS, "Same DOI, but " + "; ".join(problems) + f". Registered as {_describe(rec)}.", rec, sim)
            return Check(ref, VERIFIED, f"Matches {_describe(rec)}.", rec, sim)

        if not ref.title:
            return Check(ref, NO_TITLE, "Couldn't find a title in this reference, so it wasn't looked up. Check its format.")
        query = " ".join(str(x) for x in (ref.title, ref.first_author, ref.year_ad) if x)
        best, best_sim = None, 0.0
        for rec in lookup.search(query):
            sim = title_similarity(ref.title, rec["title"]) or 0.0
            if sim > best_sim:
                best, best_sim = rec, sim
        if best and best_sim >= 0.85:
            return Check(ref, FOUND_NO_DOI, f"Found {_describe(best)}. Consider adding its DOI: https://doi.org/{best['doi']}", best, best_sim)
        return Check(ref, NOT_FOUND, "Not found in Crossref. This is common for books, reports, theses and Nepali-language "
                     "sources, and doesn't mean it is fake. Check it against the original.", best, best_sim or None)
    except LookupUnavailable as e:
        return Check(ref, UNCHECKED, f"Couldn't check right now ({e}). Try again later.")


def check_references(refs: list[Reference], lookup: Lookup) -> list[Check]:
    return [check_reference(r, lookup) for r in refs]


def to_markdown(checks: list[Check]) -> str:
    counts: dict[str, int] = {}
    for c in checks:
        counts[c.status] = counts.get(c.status, 0) + 1
    summary = " · ".join(f"{ICON[s]} {LABEL[s]}: {n}" for s, n in counts.items())
    out = ["# Shroot: reference check", "", f"**{len(checks)} references.** {summary}", "",
           "| # | Reference | Result | What to do |", "|---|---|---|---|"]
    for i, c in enumerate(checks, 1):
        raw = c.ref.raw if len(c.ref.raw) <= 110 else c.ref.raw[:107] + "…"
        out.append(f"| {i} | {raw.replace('|', '/')} | {ICON[c.status]} {LABEL[c.status]} | {c.message.replace('|', '/')} |")
    out += ["", "_Shroot checks references against Crossref, the global DOI registry. A reference that isn't found is not "
            "necessarily fake: books, reports and many Nepali-language sources aren't registered there._", ""]
    return "\n".join(out)
