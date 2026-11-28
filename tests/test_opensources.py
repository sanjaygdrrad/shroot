from shroot.opensources import probe_phrases

PAPER = """Community radio and flood warnings

Floods affect thousands of households in the Tarai every monsoon (Sharma & Gurung, 2021).
Photosynthesis converts light energy into chemical energy stored in glucose molecules inside chloroplasts of green plants.
As one review puts it, "warnings only save lives when people understand them and know what to do every single time".
I asked people.
Deep learning allows computational models that are composed of multiple processing layers to learn representations [3].
Community radio stations broadcast emergency announcements in several local languages throughout the rainy season every year.

References
Sharma, R., & Gurung, P. (2021). Floods in the Tarai. Example Journal of Nepal, 2, 5–9.
Thapa, B. (2019). A very long reference title with many distinctive academic terminology words inside it.
"""


def test_probes_skip_cited_quoted_short_and_reference_list():
    probes = probe_phrases(PAPER)
    text = " ".join(p["phrase"] for p in probes)
    assert len(probes) == 2
    assert "into chemical energy stored in glucose molecules inside" in text     # middle of an uncited sentence
    assert "emergency announcements" in text
    for left_out in ("Tarai every monsoon", "warnings only save lives", "computational models", "terminology"):
        assert left_out not in text
    assert all(len(p["phrase"].split()) == 8 and p["script"] == "latin" for p in probes)


def test_probes_are_limited_and_keep_paper_order():
    topics = ["glacial", "riverbank", "landslide", "monsoon", "drought", "wildfire", "earthquake", "cyclone", "erosion", "hailstorm"]
    sentences = [f"Researchers studied {t} monitoring infrastructure across mountainous watersheds of central Nepal during decades." for t in topics * 2]
    probes = probe_phrases(" ".join(sentences), max_probes=8)
    assert len(probes) == 8 and len({p["phrase"] for p in probes}) == 8      # duplicates are dropped
    assert probes == sorted(probes, key=lambda p: " ".join(sentences).find(p["phrase"]))


def test_nepali_probes():
    text = ("परिचय\n"
            "नेपालको पहाडी क्षेत्रमा हरेक वर्ष मनसुनको समयमा पहिरोले सडक, खेतबारी र बस्तीहरूमा ठूलो क्षति पुर्‍याउँछ।\n"
            "स्थानीय तहले पूर्वसूचना प्रणाली सञ्चालन गर्न आवश्यक जनशक्ति र प्रविधिको अभाव झेलिरहेका छन् (शर्मा, २०७८)।\n")
    probes = probe_phrases(text)
    assert len(probes) == 1 and probes[0]["script"] == "deva"
    assert "मनसुनको" in probes[0]["phrase"] and "शर्मा" not in probes[0]["phrase"]


def test_empty_or_short_text():
    assert probe_phrases("") == [] and probe_phrases("Too short to search.") == []
