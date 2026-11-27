from shroot.similarity import body_end, compare, normalize_word, segments, words

SOURCE_EN = ("Early warning systems reduce flood deaths when warnings reach people in time. "
             "Community radio remains the most trusted channel in rural Nepal, especially during the monsoon.")
SOURCE_NE = "नेपालमा हरेक वर्ष मनसुनको समयमा बाढी र पहिरोले ठूलो धनजनको क्षति पुर्‍याउँछ। समुदायमा आधारित पूर्वसूचना प्रणालीले ज्यान बचाउन मद्दत गर्छ।"


def test_copied_sentence_is_found_with_its_source_span():
    draft = "In my study area, community radio remains the most trusted channel in rural Nepal. I interviewed 40 people."
    r = compare(draft, [SOURCE_EN])
    assert len(r.passages) == 1
    p = r.passages[0]
    assert draft[p.draft_start:p.draft_end] == "community radio remains the most trusted channel in rural Nepal"
    assert SOURCE_EN[p.source_start:p.source_end] == "Community radio remains the most trusted channel in rural Nepal"
    assert p.words == 10 and not p.quoted and r.percent() == round(100 * 10 / r.words, 1)


def test_own_words_have_no_matches():
    r = compare("I visited three wards and asked families how they hear about floods.", [SOURCE_EN])
    assert r.passages == [] and r.percent() == 0.0


def test_changing_one_word_does_not_hide_the_copy():
    draft = "Early warning systems lower flood deaths when warnings reach people in time."
    r = compare(draft, [SOURCE_EN])
    assert len(r.passages) == 1 and r.passages[0].words == 12      # the whole sentence, with the changed word


def test_quoted_passage_is_listed_separately():
    draft = 'As one study puts it, "community radio remains the most trusted channel in rural Nepal" (Sharma, 2021).'
    r = compare(draft, [SOURCE_EN])
    assert r.passages[0].quoted and r.percent() == 0.0 and r.percent(quoted=True) > 0


def test_reference_list_is_not_checked():
    draft = ("My own introduction about floods in the Gandaki province and what I plan to study there in detail.\n\n"
             "References\n"
             "Sharma, R. (2021). Community radio remains the most trusted channel in rural Nepal. Journal.")
    r = compare(draft, [SOURCE_EN])
    assert r.passages == [] and draft[r.checked_until:].startswith("References")
    assert segments(draft, r)[-1]["skipped"]


def test_nepali_copy_found_despite_vowel_length_spelling_change():
    draft = "मेरो अध्ययन अनुसार समुदायमा आधारित पूर्वसुचना प्रणालीले ज्यान बचाउन मद्दत गर्छ भन्ने देखिन्छ।"   # सूचना → सुचना
    r = compare(draft, [SOURCE_NE], lang="ne")
    assert len(r.passages) == 1
    p = r.passages[0]
    assert draft[p.draft_start:p.draft_end] == "समुदायमा आधारित पूर्वसुचना प्रणालीले ज्यान बचाउन मद्दत गर्छ"


def test_nepali_words_keep_vowel_signs_and_conjuncts():
    assert [w.norm for w in words("पुर्‍याउँछ। विपद्‌ व्यवस्थापन २०७८")] == ["पुर्याउंछ", "विपद्", "व्यवस्थापन", "2078"]
    assert normalize_word("दीर्घ", "ne") == normalize_word("दिर्घ", "ne")


def test_nepali_reference_heading():
    text = "क" * 200 + "\n\nसन्दर्भ सामग्री\nशर्मा, र. (२०७८)."
    assert text[body_end(text):].startswith("सन्दर्भ सामग्री")


def test_matches_counted_per_source():
    other = "Landslides in the hills of western Nepal block roads for many days every year."
    draft = ("Community radio remains the most trusted channel in rural Nepal. "
             "Landslides in the hills of western Nepal block roads for many days.")
    r = compare(draft, [SOURCE_EN, other])
    assert {p.source for p in r.passages} == {0, 1}
    assert r.percent(source=0) > 0 and r.percent(source=1) > 0
    assert abs(r.percent() - (r.percent(source=0) + r.percent(source=1))) <= 0.1
