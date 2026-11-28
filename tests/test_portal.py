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


ABSTRACT = ("Deep learning allows computational models that are composed of multiple processing layers to learn "
            "representations of data with multiple levels of abstraction. These methods have dramatically improved "
            "the state of the art in speech recognition and visual object recognition.")
PAPER = ("Introduction\n\n" + "My own words about floods in Nepal and how people hear warnings. " * 6 +
         "Deep learning allows computational models that are composed of multiple processing layers to learn "
         "representations of data (LeCun et al., 2015). Radio is trusted (Khadka, 2020).\n\n"
         "References\n\n" + REFS)


def test_paper_report():
    from shroot.portal import paper_report, plan_paper
    plan = plan_paper(PAPER)
    assert plan["has_reference_list"] and len(plan["refs"]) == 4
    dois, searches = answers(plan)
    inv: dict = {}                                               # OpenAlex's abstract format
    for i, w in enumerate(ABSTRACT.split()):
        inv.setdefault(w, []).append(i)
    oa = {"doi": "https://doi.org/10.1038/nature14539", "abstract_inverted_index": inv}
    rep = paper_report(PAPER, dois, searches, {"10.1038/nature14539": oa},
                       [{"name": "My notes", "text": "Radio is the most trusted channel in rural Nepal during floods."}], "en")
    assert rep["references"]["results"][0]["status"] == "verified"
    assert rep["abstracts_compared"] == 1
    srcs = rep["similarity"]["per_source"]
    assert srcs[0]["kind"] == "abstract" and srcs[0]["name"] == "LeCun 2015" and srcs[0]["percent"] > 0
    assert srcs[1]["kind"] == "yours"
    assert [m["author"] for m in rep["citations"]["missing"]] == ["Khadka"]
    assert len(rep["citations"]["uncited"]) == 3                     # Doe, Thapa, अधिकारी are never cited
    assert rep["quotation_share"] == 0.0


def test_paper_report_includes_integrity():
    import io
    import zipfile
    from shroot.portal import paper_report
    rep = paper_report(PAPER.replace("Radio is trusted", "Radio​ is trusted"), {}, {}, {}, [], "en")
    integ = rep["integrity"]
    assert integ["text"]["invisible"] == 1 and integ["warnings"] == 1 and "​" not in integ["cleaned"]
    assert integ["docx"] is None

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
                   "<w:p><w:r><w:rPr><w:vanish/></w:rPr><w:t>hidden words</w:t></w:r></w:p></w:body></w:document>")
    integ = paper_report(PAPER, docx=buf.getvalue())["integrity"]
    assert integ["docx"]["hidden"] == 2 and integ["warnings"] == 1 and integ["cleaned"] is None
    assert paper_report(PAPER, docx=b"broken")["integrity"]["docx"] is None
