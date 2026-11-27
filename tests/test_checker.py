from fakes import FakeLookup

from shroot.checker import (CHECK_DETAILS, DOI_MISMATCH, DOI_NOT_FOUND, FOUND_NO_DOI, NOT_FOUND, UNCHECKED, VERIFIED,
                          check_reference, title_similarity, to_markdown, check_references)
from shroot.references import parse_reference, parse_references

LECUN = "LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539"


def check(text, down=False):
    return check_reference(parse_reference(text), FakeLookup(down))


def test_real_reference_is_verified():
    assert check(LECUN).status == VERIFIED


def test_real_doi_attached_to_a_different_paper_is_a_mismatch():
    c = check("Smith, J. (2015). Neural networks for flood forecasting in Nepal. Journal of Hydrology, 4, 1–9. https://doi.org/10.1038/nature14539")
    assert c.status == DOI_MISMATCH and "Deep learning" in c.message


def test_unregistered_doi():
    c = check("Doe, A. (2023). A study that does not exist. Journal, 1, 1–2. https://doi.org/10.5555/does-not-exist")
    assert c.status == DOI_NOT_FOUND and "invent" in c.message


def test_wrong_year_on_a_real_reference_asks_to_check_details():
    c = check(LECUN.replace("(2015)", "(2011)"))
    assert c.status == CHECK_DETAILS and "year differs" in c.message


def test_bikram_sambat_year_matches_ad_record():
    c = check("शर्मा, र. (२०७८). Community flood early warning in the Narayani basin. Example Journal of Nepal. https://doi.org/10.5555/np.flood.2021")
    assert c.status == VERIFIED, c.message


def test_reference_without_doi_found_by_search_suggests_doi():
    c = check("Thapa, B. (2019). Landslide susceptibility mapping in Gandaki Province. Example Journal.")
    assert c.status == FOUND_NO_DOI and "https://doi.org/10.5555/np.landslide.2019" in c.message


def test_unfound_book_is_reported_gently():
    c = check("अधिकारी, क. (२०७५). नेपालको विपद् व्यवस्थापन. काठमाडौं: उदाहरण प्रकाशन।")
    assert c.status == NOT_FOUND and "doesn't mean it is fake" in c.message


def test_service_down_is_not_a_verdict():
    assert check(LECUN, down=True).status == UNCHECKED


def test_title_similarity_handles_subtitles_and_case():
    assert title_similarity("Deep learning", "DEEP LEARNING") == 1.0
    assert title_similarity("Flood early warning in Nepal", "Flood early warning in Nepal: a review") == 1.0
    assert title_similarity("Deep learning", "Neural networks for floods") < 0.6


def test_markdown_report():
    md = to_markdown(check_references(parse_references(LECUN + "\n\nDoe, A. (2023). X. J, 1. https://doi.org/10.5555/nope"), FakeLookup()))
    assert "2 references" in md and "✅ Verified" in md and "❌ DOI not registered" in md


def test_messages_in_nepali():
    from shroot.checker import TEXT
    c = check_reference(parse_reference("Doe, A. (2023). A study that does not exist. J, 1. https://doi.org/10.5555/nope"),
                        FakeLookup(), lang="ne")
    assert c.status == DOI_NOT_FOUND and "दर्ता छैन" in c.message and "10.5555/nope" in c.message
    c = check_reference(parse_reference(LECUN.replace("(2015)", "(2011)")), FakeLookup(), lang="ne")
    assert c.status == CHECK_DETAILS and "वर्ष फरक छ (दर्ता: 2015)" in c.message
    assert set(TEXT["en"]) == set(TEXT["ne"])          # every message translated
