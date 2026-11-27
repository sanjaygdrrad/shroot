from shroot.paper import cross_check, find_citations, find_numbered, quotation_share, read_paper, split_paper

PAPER = """Chapter 2: Literature review

Floods affect thousands of households every monsoon (Sharma & Gurung, 2021). Early warning works best when
people trust the messenger (Thapa et al., 2019; see Rai, n.d.). LeCun et al. (2015) describe deep learning.
Bhattarai (2018) studied radio listeners in Gandaki, as did others (Khadka, 2020, p. 14).
The period (2015–2020) saw many floods, and in Nepal (2021) the monsoon was late.
As Gurung (2022) argues, "warnings only save lives when people understand them".

References

Gurung, P. (2021). Early warning in Nepal: A review. Example Journal, 3, 1–12.

LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539

Rai, S. (n.d.). Community radio in the hills. Retrieved from https://example.org/radio

Sharma, R., & Gurung, P. (2021). Floods in the Tarai. Example Journal of Nepal, 2, 5–9.

Thapa, B., Rai, S., & Lama, D. (2019). Trust and warnings. Example Journal, 4, 1–8.

Wagle, T. (2017). An uncited book. Kathmandu: Example Publications.

Appendix A
Interview questions (Khadka, 2020).
"""


def test_split_paper_finds_reference_list_and_drops_appendix():
    body, refs = split_paper(PAPER)
    assert body.rstrip().endswith("understand them\".") and refs.startswith("Gurung, P. (2021)")
    assert "Appendix" not in refs and refs.rstrip().endswith("Example Publications.")
    assert read_paper(PAPER).references[-1].first_author == "Wagle"


def test_citations_parenthetical_and_narrative():
    cites = [(c.author, c.year) for c in find_citations(split_paper(PAPER)[0])]
    assert cites == [("Sharma", "2021"), ("Thapa", "2019"), ("Rai", "n.d."), ("LeCun", "2015"),
                     ("Bhattarai", "2018"), ("Khadka", "2020"), ("Nepal", "2021"), ("Gurung", "2022")]


def test_cross_check():
    p = read_paper(PAPER)
    x = cross_check(p)
    names = [r.first_author for r in p.references]
    assert [m["author"] for m in x["missing"]] == ["Khadka"]
    assert [m["author"] for m in x["maybe_missing"]] == ["Bhattarai", "Nepal"]     # could be false alarms: listed apart
    assert [names[i] for i in x["uncited"]] == ["Wagle"]
    assert x["year_mismatch"][0]["author"] == "Gurung" and x["year_mismatch"][0]["ref_years"] == ["2021"]


def test_nepali_citations_with_bs_years():
    text = ("नेपालमा बाढीले ठूलो क्षति गर्छ (शर्मा, २०७८)। अधिकारी (२०७५) का अनुसार स्थानीय तह जिम्मेवार छन्।\n\n"
            "सन्दर्भ सामग्री\n"
            "अधिकारी, क. (२०७५). नेपालको विपद् व्यवस्थापन। काठमाडौं: उदाहरण प्रकाशन।\n\n"
            "शर्मा, र. (२०७८). बाढी र समुदाय। उदाहरण पत्रिका, २, १–९।\n")
    text = "परिचय\n" + "यो अध्ययन बाढी पूर्वसूचनाबारे हो। " * 12 + "\n" + text
    p = read_paper(text)
    assert [(c.author, c.year) for c in p.citations] == [("शर्मा", "2078"), ("अधिकारी", "2075")]
    x = cross_check(p)
    assert x["missing"] == [] and x["uncited"] == [] and x["year_mismatch"] == []


def test_latin_citation_matches_devanagari_reference():
    text = "Intro text. " * 30 + "Floods matter (Sharma, 2021).\n\nReferences\nशर्मा, र. (2021). बाढी र समुदाय। उदाहरण पत्रिका।\n"
    x = cross_check(read_paper(text))
    assert x["missing"] == [] and x["uncited"] == []


def test_numbered_style():
    assert find_numbered("as shown [1], [2, 5] and [3–4]. Not a citation: [a].") == [1, 2, 5, 3, 4]
    text = "Text. " * 40 + "Deep nets [1] help [3].\n\nReferences\n[1] LeCun, Y. (2015). Deep learning. Nature.\n[2] Doe, A. (2020). Unused. J.\n"
    x = cross_check(read_paper(text))
    assert x["style"] == "numbered" and x["uncited"] == [1] and x["missing"][0]["text"] == "[3]"


def test_no_reference_list():
    p = read_paper("Just some text without any references (Sharma, 2021).")
    assert not p.has_reference_list and p.references == []


def test_quotation_share():
    assert quotation_share('one two three four "five six seven eight" nine ten') == 40.0
    assert quotation_share("no quotes at all here") == 0.0
