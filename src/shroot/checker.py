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

# Every message in English ("en") and Nepali ("ne"). Same keys, same {placeholders}.
TEXT = {
    "en": {
        VERIFIED: "Verified", CHECK_DETAILS: "Check details", DOI_MISMATCH: "DOI belongs to a different publication",
        DOI_NOT_FOUND: "DOI not registered", FOUND_NO_DOI: "Found: DOI missing", NOT_FOUND: "Not found online",
        UNCHECKED: "Not checked", NO_TITLE: "Could not read",
        "msg_" + VERIFIED: "Matches {rec}.",
        "msg_" + DOI_NOT_FOUND: "No publication is registered with DOI {doi}. Check the DOI against the original paper. "
                                "AI tools often invent DOIs that look real.",
        "msg_" + DOI_MISMATCH: "This DOI belongs to a different publication: {rec}. The reference may be wrong or invented. "
                               "Find the real source before citing it.",
        "msg_" + CHECK_DETAILS: "Same DOI, but {problems}. Registered as {rec}.",
        "msg_" + FOUND_NO_DOI: "Found {rec}. Consider adding its DOI: https://doi.org/{doi}",
        "msg_" + NOT_FOUND: "Not found in Crossref or OpenAlex. This is common for books, reports, theses and "
                            "Nepali-language sources, and doesn't mean it is fake. Check it against the original.",
        "msg_" + NO_TITLE: "Couldn't find a title in this reference, so it wasn't looked up. Check its format.",
        "msg_" + UNCHECKED: "Couldn't check right now ({error}). Try again later.",
        "p_title": "the title differs from the registered title", "p_author": "the first author differs",
        "p_year": "the year differs (registered: {year})", "join": "; ", "unknown_author": "unknown author",
        "untitled": "untitled", "no_date": "n.d.",
    },
    "ne": {
        VERIFIED: "प्रमाणित", CHECK_DETAILS: "विवरण जाँच्नुहोस्", DOI_MISMATCH: "DOI अर्कै प्रकाशनको हो",
        DOI_NOT_FOUND: "DOI दर्ता छैन", FOUND_NO_DOI: "भेटियो: DOI छुटेको", NOT_FOUND: "अनलाइन भेटिएन",
        UNCHECKED: "जाँचिएन", NO_TITLE: "पढ्न सकिएन",
        "msg_" + VERIFIED: "{rec} सँग मिल्छ।",
        "msg_" + DOI_NOT_FOUND: "DOI {doi} मा कुनै प्रकाशन दर्ता छैन। मूल लेखसँग DOI मिलाएर हेर्नुहोस्। "
                                "AI उपकरणहरूले प्रायः साँचो जस्तै देखिने DOI बनाइदिन्छन्।",
        "msg_" + DOI_MISMATCH: "यो DOI अर्कै प्रकाशनको हो: {rec}। सन्दर्भ गलत वा बनावटी हुन सक्छ। "
                               "उद्धृत गर्नुअघि वास्तविक स्रोत खोज्नुहोस्।",
        "msg_" + CHECK_DETAILS: "DOI उही हो, तर {problems}। दर्ता भएको विवरण: {rec}।",
        "msg_" + FOUND_NO_DOI: "भेटियो: {rec}। यसको DOI थप्न सक्नुहुन्छ: https://doi.org/{doi}",
        "msg_" + NOT_FOUND: "Crossref वा OpenAlex मा भेटिएन। पुस्तक, प्रतिवेदन, शोधपत्र र नेपाली भाषाका स्रोतमा यस्तो हुनु "
                            "सामान्य हो, यसको अर्थ नक्कली भन्ने होइन। मूल स्रोतसँग मिलाएर हेर्नुहोस्।",
        "msg_" + NO_TITLE: "यो सन्दर्भमा शीर्षक भेटिएन, त्यसैले खोजिएन। सन्दर्भको ढाँचा जाँच्नुहोस्।",
        "msg_" + UNCHECKED: "अहिले जाँच्न सकिएन ({error})। केही बेरपछि फेरि प्रयास गर्नुहोस्।",
        "p_title": "शीर्षक दर्ता भएको शीर्षकसँग मिल्दैन", "p_author": "पहिलो लेखक फरक छ",
        "p_year": "वर्ष फरक छ (दर्ता: {year})", "join": "; ", "unknown_author": "लेखक अज्ञात",
        "untitled": "शीर्षक नभएको", "no_date": "मिति नभएको",
    },
}
LABEL = {k: v for k, v in TEXT["en"].items() if not k.startswith(("msg_", "p_")) and k in ICON}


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


def _describe(rec: dict, t: dict) -> str:
    who = rec["authors"][0] if rec.get("authors") else t["unknown_author"]
    return f"“{rec.get('title') or t['untitled']}” ({who}, {rec.get('year') or t['no_date']})"


def check_reference(ref: Reference, lookup: Lookup, lang: str = "en") -> Check:
    t = TEXT.get(lang, TEXT["en"])

    def out(status, rec=None, sim=None, **fields):
        if rec is not None and "rec" not in fields:
            fields["rec"] = _describe(rec, t)
        return Check(ref, status, t["msg_" + status].format(**fields), rec, sim)

    try:
        if ref.doi:
            rec = lookup.by_doi(ref.doi)
            if rec is None:
                return out(DOI_NOT_FOUND, doi=ref.doi)
            sim, author, year = title_similarity(ref.title, rec["title"]), _author_match(ref, rec), _year_match(ref, rec)
            if sim is not None and sim < 0.6 and author is not True:
                return out(DOI_MISMATCH, rec, sim)
            problems = []
            if sim is not None and sim < 0.85:
                problems.append(t["p_title"])
            if author is False:
                problems.append(t["p_author"])
            if year is False:
                problems.append(t["p_year"].format(year=rec["year"]))
            if problems:
                return out(CHECK_DETAILS, rec, sim, problems=t["join"].join(problems))
            return out(VERIFIED, rec, sim)

        if not ref.title:
            return out(NO_TITLE)
        best, best_sim = None, 0.0
        for rec in lookup.search(search_query(ref)):
            sim = title_similarity(ref.title, rec["title"]) or 0.0
            if sim > best_sim:
                best, best_sim = rec, sim
        if best and best_sim >= 0.85 and best.get("doi"):
            return out(FOUND_NO_DOI, best, best_sim, doi=best["doi"])
        if best and best_sim >= 0.85:
            return out(VERIFIED, best, best_sim)
        return Check(ref, NOT_FOUND, t["msg_" + NOT_FOUND], best, best_sim or None)
    except LookupUnavailable as e:
        return out(UNCHECKED, error=str(e))


def search_query(ref: Reference) -> str:
    """What to search for when a reference has no DOI: title, first author and AD year."""
    return " ".join(str(x) for x in (ref.title, ref.first_author, ref.year_ad) if x)


def check_references(refs: list[Reference], lookup: Lookup, lang: str = "en") -> list[Check]:
    return [check_reference(r, lookup, lang) for r in refs]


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
    out += ["", "_Shroot checks references against Crossref (the global DOI registry) and OpenAlex. A reference that isn't found is not "
            "necessarily fake: books, reports and many Nepali-language sources aren't registered there._", ""]
    return "\n".join(out)
