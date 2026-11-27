from shroot.references import clean_doi, parse_reference, parse_references, split_entries

LECUN = "LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539"


def test_parses_apa_journal_article():
    r = parse_reference(LECUN)
    assert r.doi == "10.1038/nature14539"
    assert r.year == 2015 and not r.is_bs
    assert r.first_author == "LeCun"
    assert r.title == "Deep learning"


def test_doi_variants_are_cleaned():
    assert clean_doi("https://doi.org/10.1038/NATURE14539.") == "10.1038/nature14539"
    assert clean_doi("http://dx.doi.org/10.1038/nature14539") == "10.1038/nature14539"
    assert clean_doi("10.3126/jie.v1i1.1234),") == "10.3126/jie.v1i1.1234"


def test_bikram_sambat_year_in_devanagari_is_recognised():
    r = parse_reference("शर्मा, र. (२०७८). नेपालमा जलवायु परिवर्तन. काठमाडौं: उदाहरण प्रकाशन।")
    assert r.year == 2078 and r.is_bs and r.year_ad == 2021


def test_split_numbered_list_with_wrapped_lines():
    text = "[1] Smith, J. (2020). A title\n    that wraps. Journal, 1(2).\n[2] Doe, A. (2019). Another. Journal."
    assert split_entries(text) == ["Smith, J. (2020). A title that wraps. Journal, 1(2).", "Doe, A. (2019). Another. Journal."]


def test_split_blank_line_separated():
    assert len(split_entries(LECUN + "\n\n" + "Doe, A. (2019). Another. Journal.")) == 2


def test_split_one_per_line_apa_joins_wrapped_lines():
    text = "Smith, J. (2020). A title that\nwraps onto a second line. Journal, 1(2).\nDoe, A. (2019). Another title. Journal."
    refs = parse_references(text)
    assert len(refs) == 2 and refs[0].title == "A title that wraps onto a second line"


def test_reference_without_doi():
    r = parse_reference("Doe, A. (2019). A book without DOI. Kathmandu: Example Press.")
    assert r.doi is None and r.title == "A book without DOI"


def test_same_surname_across_scripts():
    from shroot.normalize import same_name
    assert same_name("शर्मा", "Sharma") and same_name("गुरुङ", "Gurung") and same_name("भण्डारी", "Bhandari")
    assert same_name("श्रेष्ठ", "Shrestha") and same_name("LeCun", "LeCun")
    assert not same_name("शर्मा", "Thapa") and not same_name("Smith", "LeCun")


def test_nepali_title_ending_with_danda():
    for raw in ("अधिकारी, क. (२०७५). नेपालको विपद् व्यवस्थापन। काठमाडौं: उदाहरण प्रकाशन।",
                "अधिकारी, क. (२०७५)। नेपालको विपद् व्यवस्थापन। काठमाडौं: उदाहरण प्रकाशन।"):
        r = parse_reference(raw)
        assert r.title == "नेपालको विपद् व्यवस्थापन" and r.year_ad == 2018 and r.first_author == "अधिकारी"


def test_names_across_scripts_with_c_and_ph():
    from shroot.normalize import same_name
    assert same_name("लेकुन", "LeCun") and same_name("फुयाल", "Fuyal")
    assert same_name("छेत्री", "Chhetri") and not same_name("लेकुन", "Hinton")
