"""Numbered (Vancouver) papers as they come out of real journal PDFs.

The text below imitates what a browser's PDF reader returns for a two-column medical journal:
superscript citations become plain numbers after punctuation ("mortality. 2,3"), the small-caps
heading becomes "r efer ences", some capital letters split off ("y usuf S"), and tables are full
of numbers that must not be taken for citations. All names and figures are made up.
"""
from shroot.opensources import probe_phrases
from shroot.paper import cross_check, find_superscripts, read_paper, split_paper

BODY = """Oman Example Journal [2023], Vol. 38, No. 3: e501
Introduction
The developing world is experiencing an epidemiological transition in the burden of disease. 1   Cardiovascular
diseases are the top cause of premature deaths in the world, claiming many lives every year. 2,3   The number of
deaths is predicted to rise further by the end of the next decade in every region. 2   Besides ageing, other drivers
are smoking, hypertension and diabetes. 4
Methods
Participants aged 40–80 years were included and 51.3% were male (n = 25). Ten-year risk was estimated with the
regional chart for the eastern sub-region. 5   Tests used a significance level of 0.05. 3,6
Results
Age group   Low   High   Total
40–49   316 (94.0)   10 (3.0)   10 (3.0)
50–59   96 (53.6)   50 (27.9)   2 (4.5)
Total   287 (11.4)   279 (11.1)   566 (22.5)
Discussion
These findings agree with earlier surveys in the region and with the guideline of the WHO. 6,7
"""

REFS = """1.   y usuf S, Reddy S, Anand S. Global burden of cardiovascular diseases: part I. Circulation 2001
Nov;104(22):2746-2753.
2.   Roth GA, Johnson C, Abyu G, et al. Global burden of cardiovascular diseases for 10 causes, 1990 to 2015. J Am
Coll Cardiol 2017 Jul;70(1):1-25.
3.   Al- l awati JA, Mabry R. Addressing the threat of chronic diseases in Oman. Prev Chronic Dis 2008 Jul;5(3):A99.
4.   World Health Organization. Prevention of cardiovascular disease: guidelines for assessment and management; 2007.
5.   Mendis S, l indholm l H, Mancia G. Risk prediction charts for low and middle-income countries. J Hypertens 2007
Aug;25(8):1578-1582.
6.   Ofori SN, Odia OJ. Risk assessment in low-resource settings. Indian Heart J 2016 May-Jun;68(3):391-398.
7.   Chen X, Li Y. An uncited example. Example J 2022;1:1-2.
8.   Nobody A. Never cited in the text. Example J 2020;3:4-5.
"""


def test_spaced_small_caps_heading_is_found():
    for heading in ("r efer ences", "R E F E R E N C E S", "REFERENCES", "5. References", "V. REFERENCES"):
        body, refs = split_paper(BODY + "Acknowledgments\nThanks to everyone.\n" + heading + "\n" + REFS)
        assert refs.startswith("1.   y usuf S") and "Thanks to everyone" in body, heading


def test_numbered_list_without_any_heading_is_found_and_keeps_reference_1():
    body, refs = split_paper(BODY + "Acknowledgments\nThanks to everyone.\n" + REFS)
    assert refs.startswith("1.   y usuf S") and body.rstrip().endswith("Thanks to everyone.")


def test_a_numbered_list_in_the_body_is_not_mistaken_for_references():
    text = ("Introduction\n" + "Some words about floods in the hills of Nepal. " * 30 +
            "\nSteps:\n1. Collect the data.\n2. Clean the data.\n3. Analyse the data.\nThe end of the method section.\n")
    assert split_paper(text)[1] == ""                                     # no years: just a list of steps


def test_vancouver_paper_end_to_end():
    p = read_paper(BODY + "Acknowledgments\nThanks.\nr efer ences\n" + REFS)
    assert len(p.references) == 8
    assert [r.first_author for r in p.references[:5]] == ["Yusuf", "Roth", "Al-Lawati", "World Health Organization", "Mendis"]
    assert sorted(set(p.numbered)) == [1, 2, 3, 4, 5, 6, 7]                 # every real citation …
    assert 25 not in p.numbered and 10 not in p.numbered and 38 not in p.numbered   # … and no table or header numbers
    x = cross_check(p)
    assert x["style"] == "numbered" and x["missing"] == [] and x["uncited"] == [7]   # reference 8 is never cited


def test_order_rule_rejects_numbers_that_jump_ahead():
    assert find_superscripts("A first claim. 1   Then data. 9   A second claim. 2   A third. 3", 10) == [1, 2, 3]


def test_decimals_percentages_units_and_abbreviations_are_not_citations():
    text = "One claim. 1   Another claim. 2   A third one. 3   Mean 51.3% and 12.5 mm. See Table 2 and No. 3 and p. 4."
    assert find_superscripts(text, 10) == [1, 2, 3]


def test_cited_vancouver_sentences_are_not_used_for_open_search():
    probes = " ".join(p["phrase"] for p in probe_phrases(BODY + "r efer ences\n" + REFS))
    assert "premature deaths in the world" not in probes                    # followed by citation 2,3
