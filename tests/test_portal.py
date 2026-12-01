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
    assert srcs[0]["matched_words"] == round(srcs[0]["percent"] * rep["words"] / 100) and srcs[0]["matched_words_quoted"] == 0
    from shroot import __version__
    assert rep["version"] == __version__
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


WIKI_TEXT = ("Community radio is a radio service offering a third model of radio broadcasting in addition to commercial "
             "and public broadcasting. Community stations serve geographic communities and communities of interest, and "
             "they broadcast content that is popular and relevant to a local audience but often overlooked by larger broadcasters.")
UNCITED = ("Flash floods in the Himalayan foothills develop within hours of intense rainfall, leaving downstream villages "
           "very little time to evacuate before the water arrives at their settlements and farmland.")


def oa_work(text, doi, title, author="Rai", year=2019):
    inv: dict = {}
    for i, w in enumerate(text.split()):
        inv.setdefault(w, []).append(i)
    return {"id": "https://openalex.org/W1", "doi": f"https://doi.org/{doi}" if doi else None, "display_name": title,
            "publication_year": year, "authorships": [{"author": {"display_name": f"Asha {author}"}}],
            "abstract_inverted_index": inv}


def test_plan_paper_includes_probe_phrases():
    from shroot.portal import plan_paper
    probes = plan_paper(PAPER)["probes"]
    assert probes and all(len(p["phrase"].split()) == 8 for p in probes)


def test_open_sources_in_the_report():
    from shroot.portal import paper_report
    paper = ("Introduction\n\n" + "My own words about floods in Nepal and how people hear warnings. " * 6 +
             "Community stations serve geographic communities and communities of interest across the hills. "
             "Flash floods in the Himalayan foothills develop within hours of intense rainfall in many districts. "
             "Commercial and public broadcasting exist too.\n\nReferences\n\n" + REFS)
    rep = paper_report(paper, {}, {}, {}, [], "en",
                       wiki_pages=[{"lang": "en", "title": "Community radio", "text": WIKI_TEXT},
                                   {"lang": "en", "title": "Community radio", "text": WIKI_TEXT},      # duplicate
                                   {"lang": "en", "title": "Stub", "text": "Too short."}],
                       open_works=[oa_work(UNCITED, "10.5555/flash", "Flash floods in the Himalaya"),
                                   oa_work(UNCITED, "10.1038/nature14539", "Deep learning")])       # cited: skipped
    ps = rep["similarity"]["per_source"]
    assert [p["kind"] for p in ps] == ["wikipedia", "open"]
    assert ps[0]["name"] == "Wikipedia (en): Community radio" and ps[0]["url"] == "https://en.wikipedia.org/wiki/Community_radio"
    assert ps[1]["name"] == "Rai 2019: Flash floods in the Himalaya" and ps[1]["url"] == "https://doi.org/10.5555/flash"
    assert ps[0]["matched_words"] >= 8 and ps[1]["matched_words"] >= 8
    # "Commercial and public broadcasting" (4 words) is too short to count for a wide-search source
    assert all(p["words"] >= 8 for p in rep["similarity"]["passages"])


def test_nepali_wikipedia_link():
    from shroot.portal import paper_report
    text = "नेपालको राष्ट्रिय फूल लालीगुराँस हो र यो हिमालयको पहाडी भेगमा फुल्छ। " * 4
    rep = paper_report("परिचय\n" + text, wiki_pages=[{"lang": "ne", "title": "लालीगुराँस", "text": text * 2}], lang="ne")
    p = rep["similarity"]["per_source"][0]
    assert p["kind"] == "wikipedia" and p["url"] == "https://ne.wikipedia.org/wiki/%E0%A4%B2%E0%A4%BE%E0%A4%B2%E0%A5%80%E0%A4%97%E0%A5%81%E0%A4%B0%E0%A4%BE%E0%A4%81%E0%A4%B8"
    assert p["percent"] > 50


def test_report_includes_apa_style_suggestions():
    from shroot.portal import paper_report
    rep = paper_report(PAPER.replace("(Khadka, 2020)", "(Khadka 2020)"))
    assert {f["code"] for f in rep["style"]} >= {"cite_comma"}
    assert paper_report("No reference list here (Sharma 2021).")["style"] == []


def test_ignore_small_matches_and_character_count():
    from shroot.portal import paper_report
    src = "Community radio remains the most trusted channel in rural Nepal during the long monsoon season."
    text = ("Introduction\n\n" + "My own words about floods in Nepal and how people hear warnings. " * 6 +
            "Community radio remains the most trusted channel in rural Nepal. Floods in the hills are common.\n")
    every = paper_report(text, extra_sources=[{"name": "S", "text": src}])
    assert every["similarity"]["passages"] and every["similarity"]["passages"][0]["words"] == 10
    assert paper_report(text, extra_sources=[{"name": "S", "text": src}], min_match_words=12)["similarity"]["passages"] == []
    assert every["characters"] == len("".join(text.split())) and every["min_match_words"] == 0


def test_open_access_full_text_replaces_the_abstract():
    """A sentence from deep inside the cited article (not in its abstract) is only found with the full text."""
    from shroot.portal import paper_report, plan_paper
    inside = "Convolutional networks with rectified units trained on very large labelled image sets now beat earlier hand engineered features"
    body = " ".join(f"Filler sentence number {i} about representation learning in many layers." for i in range(40))
    full = ABSTRACT + " " + body + " " + inside + ". " + body
    paper = PAPER.replace("Introduction", "Introduction\n" + inside + " (LeCun et al., 2015).", 1)
    dois, searches = answers(plan_paper(paper))
    no_full = paper_report(paper, dois, searches)
    with_full = paper_report(paper, dois, searches, fulltexts={"10.1038/NATURE14539": full})
    assert no_full["fulltexts_compared"] == 0
    assert with_full["fulltexts_compared"] == 1 and with_full["abstracts_compared"] == 0
    src = with_full["similarity"]["per_source"][0]
    assert src["kind"] == "fulltext" and src["name"] == "LeCun 2015"
    assert any(p["words"] >= 18 for p in with_full["similarity"]["passages"] if p["source"] == 0)
    short = paper_report(paper, dois, searches, fulltexts={"10.1038/nature14539": "Too short to be a full text."})
    assert short["fulltexts_compared"] == 0                           # a stub never replaces the abstract
