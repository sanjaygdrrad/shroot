"""The web app's Python API, with answers the browser would have fetched."""
from fakes import RECORDS, SEARCH

from shroot.portal import check_refs, compare_texts, looks_like_legacy_font, plan_refs

REFS = """LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539

Doe, A. (2023). A study that does not exist. Journal of Examples, 1, 1–2. https://doi.org/10.5555/does-not-exist

Thapa, B. (2019). Landslide susceptibility mapping in Gandaki Province. Example Journal.

अधिकारी, क. (२०७५). नेपालको विपद् व्यवस्थापन। काठमाडौं: उदाहरण प्रकाशन।"""


def crossref_item(rec):
    """A saved record in the shape Crossref's API returns it."""
    return {"DOI": rec["doi"], "title": [rec["title"]], "issued": {"date-parts": [[rec["year"]]]},
            "author": [{"family": a} for a in rec["authors"]], "container-title": [rec["container"]]}


def answers(plan):
    dois = {r["doi"]: (crossref_item(RECORDS[r["doi"]]) if r["doi"] in RECORDS else None) for r in plan["refs"] if r["doi"]}
    searches = {r["query"]: {"crossref": [crossref_item(x) for x in SEARCH] if "Landslide" in r["query"] else [],
                             "openalex": []} for r in plan["refs"] if r["query"]}
    return dois, searches


def test_openalex_only_answer_and_both_services_down():
    plan = plan_refs(REFS)
    q = plan["refs"][2]["query"]
    oa = {"doi": None, "display_name": "Landslide susceptibility mapping in Gandaki Province", "publication_year": 2019,
          "authorships": [{"author": {"display_name": "Bikash Thapa"}}]}
    r = check_refs(REFS, {}, {q: {"crossref": None, "openalex": [oa]}}, "en")["results"][2]
    assert r["status"] == "verified"                       # found, no DOI exists to suggest
    r = check_refs(REFS, {}, {q: {"crossref": None, "openalex": None}}, "en")["results"][2]
    assert r["status"] == "unchecked"


def test_plan_then_check_in_english_and_nepali():
    plan = plan_refs(REFS)
    assert [bool(r["doi"]) for r in plan["refs"]] == [True, True, False, False]
    assert plan["refs"][3]["query"] == "नेपालको विपद् व्यवस्थापन अधिकारी 2018"
    dois, searches = answers(plan)

    en = check_refs(REFS, dois, searches, "en")
    assert [r["status"] for r in en["results"]] == ["verified", "doi_not_found", "found_without_doi", "not_found_online"]
    assert en["results"][2]["found_doi"] == "10.5555/np.landslide.2019"
    assert en["results"][0]["links"] == []
    assert [l["name"] for l in en["results"][3]["links"]] == ["Google Scholar", "NepJOL"]   # Devanagari reference

    ne = check_refs(REFS, dois, searches, "ne")
    assert ne["results"][1]["label"] == "DOI दर्ता छैन" and ne["labels"]["verified"] == "प्रमाणित"


def test_missing_answers_mean_not_checked():
    r = check_refs(REFS, {}, {}, "en")["results"]
    assert {x["status"] for x in r} == {"unchecked"} and "no connection" in r[0]["message"]


def test_compare_texts_report():
    src = "Community radio remains the most trusted channel in rural Nepal, especially during the monsoon."
    draft = "Community radio remains the most trusted channel in rural Nepal. My own sentence here."
    rep = compare_texts(draft, [{"name": "Gurung 2020", "text": src}, {"name": "", "text": "Unrelated text."}])
    assert rep["per_source"][0]["name"] == "Gurung 2020" and rep["per_source"][1]["name"] == "Source 2"
    assert rep["passages"][0]["source_text"].startswith("Community radio") and rep["percent"] > 50
    assert "".join(s["text"] for s in rep["segments"]) == draft


def test_legacy_font_warning():
    preeti = "g]kfndf aif{ g]kfnL efiff k|of]u ul/G5 . ;fd'bfloS ?kdf o; If]qdf w]/} sfd eO{/x]sf 5g\\ ."
    assert looks_like_legacy_font(preeti * 2)
    assert not looks_like_legacy_font("नेपालमा हरेक वर्ष मनसुनको समयमा बाढी र पहिरोले ठूलो क्षति पुर्‍याउँछ।" * 2)
    assert not looks_like_legacy_font("Plain English text about floods in Nepal and how radio helps people. " * 2)
    assert compare_texts(preeti * 2, [], "ne")["legacy_font"]["draft"]
