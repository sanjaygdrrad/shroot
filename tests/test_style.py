from shroot.style import check_style

BODY = "Introduction\n\n" + "My own sentences about floods and radio in Nepal. " * 8


def codes(text):
    return {f["code"]: f for f in check_style(text)}


def test_clean_apa_paper_has_no_suggestions():
    text = (BODY + "Floods matter (Sharma & Gurung, 2021). Thapa et al. (2019) agree. Rai and Lama (2020) disagree (Bista, n.d.).\n\n"
            "References\n\n"
            "Bista, K. (n.d.). Radio notes. Example Press.\n\n"
            "Rai, S., & Lama, D. (2020). Disagreement. Journal, 1, 1–2. https://doi.org/10.5555/rai\n\n"
            "Sharma, R., & Gurung, P. (2021). Floods. Journal, 2, 5–9.\n\n"
            "Thapa, B., Rai, S., & Lama, D. (2019). Trust and warnings. Journal, 4, 1–8.\n")
    assert check_style(text) == []


def test_reference_list_rules():
    text = (BODY + "See (Wagle, 2017) and (Adhikari, 2018).\n\nReferences\n\n"
            "Wagle, T. (2017). Radio. Kathmandu: Example. Retrieved from https://example.org/radio\n\n"
            "Adhikari, K., and Gurung, P. (2018). Floods. Journal, 1. doi:10.5555/abc\n\n"
            "Adhikari, K. (2018). Second work. Journal, 2. http://dx.doi.org/10.5555/def\n\n"
            "Adhikari, K. (2018). Second work. Journal, 2. http://dx.doi.org/10.5555/def\n\n"
            "Adhikari, K. (2018). Third work. Journal, 3.\n")
    f = codes(text)
    assert f["ref_order"]["examples"] == ["Wagle → Adhikari"]
    assert f["ref_and"]["examples"] == ["Adhikari, K., and Gurung, P."]
    assert f["ref_doi_format"]["count"] == 3 and f["ref_doi_format"]["examples"][0] == "doi:10.5555/abc"
    assert f["ref_retrieved"]["count"] == 1
    assert f["ref_duplicate"]["count"] == 1
    assert f["ref_same_author_year"]["examples"] == ["Adhikari (2018)"]


def test_same_author_year_with_letters_is_fine():
    text = (BODY + "(Rai, 2020a; Rai, 2020b)\n\nReferences\n\n"
            "Rai, S. (2020a). One. Journal.\n\nRai, S. (2020b). Two. Journal.\n")
    assert "ref_same_author_year" not in codes(text)


def test_in_text_rules():
    text = (BODY + "Floods (Sharma 2021). Radio (Sharma and Gurung, 2021). Trust (Thapa, Rai, & Lama, 2019). "
            "Sharma & Gurung (2021) agree. Health (World Health Organization, 2020). Years (2015–2020) vary.\n\n"
            "References\n\nSharma, R. (2021). A. J.\n\nSharma, R., & Gurung, P. (2021). B. J.\n\n"
            "Thapa, B., Rai, S., & Lama, D. (2019). C. J.\n\nWorld Health Organization. (2020). D. Geneva.\n")
    f = codes(text)
    assert f["cite_comma"]["examples"] == ["(Sharma 2021)"]
    assert f["cite_and_paren"]["examples"] == ["(Sharma and Gurung, 2021)"]
    assert f["cite_etal"]["examples"] == ["(Thapa, Rai, & Lama, 2019)"]
    assert f["cite_amp_narrative"]["examples"] == ["Sharma & Gurung (2021)"]
    assert all("World Health" not in e for x in f.values() for e in x["examples"])     # an organisation is one author


def test_nepali_rules():
    body = "परिचय\n" + "यो अध्ययन बाढी पूर्वसूचनाबारे हो। " * 12
    text = (body + "बाढी (शर्मा २०७८)। रेडियो (शर्मा र गुरुङ, २०७७)।\n\nसन्दर्भ सामग्री\n"
            "शर्मा, र. (२०७८). बाढी। पत्रिका।\n\nअधिकारी, क. (२०७५). विपद्। प्रकाशन।\n\nगुरुङ, प. र शर्मा, र. (२०७७). रेडियो। पत्रिका।\n")
    f = codes(text)
    assert f["cite_comma"]["examples"] == ["(शर्मा २०७८)"]
    assert "cite_and_paren" not in f and "ref_and" not in f          # "र" is right in Nepali
    assert f["ref_order"]["examples"] == ["शर्मा → अधिकारी"]


def test_numbered_list_order_is_not_checked():
    text = BODY + "Deep nets [1] help [2].\n\nReferences\n[1] Zeta, A. (2020). Z. J.\n[2] Alpha, B. (2019). A. J.\n"
    assert "ref_order" not in codes(text)


def test_reused_doi_with_a_different_title_is_not_a_duplicate():
    text = (BODY + "(LeCun, 2015; Smith, 2015)\n\nReferences\n\n"
            "LeCun, Y. (2015). Deep learning. Nature, 521, 436–444. https://doi.org/10.1038/nature14539\n\n"
            "Smith, J. (2015). Neural networks for floods. Journal, 4, 1–9. https://doi.org/10.1038/nature14539\n\n"
            "Thapa, B. (2019). Same paper twice. Journal, 1. https://doi.org/10.5555/x\n\n"
            "Thapa, B. (2019). Same paper twice. Journal 1. https://doi.org/10.5555/x\n")
    f = codes(text)
    assert f["ref_duplicate"]["count"] == 1 and f["ref_duplicate"]["examples"][0].startswith("Thapa")


def test_same_first_author_but_different_coauthors_needs_no_letters():
    text = (BODY + "(Sharma, 2021; Sharma & Gurung, 2021)\n\nReferences\n\n"
            "Sharma, R. (2021). Floods. Journal, 1.\n\nSharma, R., & Gurung, P. (2021). Radio. Journal, 2.\n")
    assert "ref_same_author_year" not in codes(text)


def test_numbered_vancouver_papers_get_no_apa_advice():
    text = (BODY + "A claim. 1   Another claim. 2   A third claim. 3\n\nReferences\n"
            "1. Yusuf S, Reddy S. Global burden. Circulation 2001;104:2746. doi:10.1161/hc4601.099487\n"
            "2. Roth GA, Johnson C. Burden of disease. J Am Coll Cardiol 2017;70:1-25.\n"
            "3. Ofori SN, Odia OJ. Risk assessment. Indian Heart J 2016;68:391-8.\n")
    assert check_style(text) == []
