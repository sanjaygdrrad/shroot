from shroot.integrity import check_text, clean_text


def test_clean_text_has_no_findings():
    r = check_text("Floods affect thousands of households every monsoon (Sharma, 2021).")
    assert r["invisible"] == 0 and r["mixed_words"] == 0 and r["odd_spaces"] == 0


def test_planted_zero_width_characters_are_found():
    text = "Early​warning sys​tems reduce flood⁠ deaths."
    r = check_text(text)
    assert r["invisible"] == 3 and r["invisible_kinds"] == {"zero-width space": 2, "word joiner": 1}
    assert "⟦·⟧" in r["invisible_examples"][0]
    assert clean_text(text) == "Earlywarning systems reduce flood deaths."


def test_nepali_joiners_are_normal_spelling():
    text = "बाढी र पहिरोले ठूलो क्षति पुर्‍याउँछ। रा‌ष्ट्र"
    assert check_text(text)["invisible"] == 0
    assert clean_text(text) == text
    assert check_text("hello‍world")["invisible"] == 1          # a joiner between Latin letters is planted


def test_latin_words_with_cyrillic_or_greek_lookalikes():
    text = "Community rаdio remains the most trusted chаnnel (Gurung, 2020). Water is HΟ."   # Cyrillic а, Greek Ο
    r = check_text(text)
    assert [m["word"] for m in r["mixed_examples"]] == ["rаdio", "chаnnel", "HΟ"]
    assert r["mixed_examples"][0]["letters"] == ["а"] and "CYRILLIC" in r["mixed_examples"][0]["scripts"]


def test_whole_word_in_lookalikes_inside_english_text():
    text = "The research " + "рарег" + " shows that radio helps people in rural areas during the floods every year."
    assert check_text(text)["mixed_words"] == 0          # г is not a look-alike: a real Cyrillic word, not flagged
    text2 = "The research " + "сорре" + " shows that radio helps people in rural areas during the floods every year."
    assert check_text(text2)["mixed_words"] == 1


def test_real_foreign_words_and_nepali_mixing_are_not_flagged():
    assert check_text("The Greek letter α and the word Москва appear in Russian sources.")["mixed_words"] == 0
    assert check_text("COVID-19को असर र DOIमा समस्या")["mixed_words"] == 0
    assert check_text("Энергия и климат: обзор исследований в России")["mixed_words"] == 0


def test_fullwidth_and_math_letters():
    assert check_text("This is ｐｌａｉｎ text")["mixed_words"] == 1
    assert check_text("This is 𝐛𝐨𝐥𝐝 text")["mixed_words"] == 1


def test_many_odd_spaces_are_a_pattern_one_is_not():
    assert check_text("one two three")["odd_space_examples"] == []
    r = check_text("a b c d e f")
    assert r["odd_spaces"] == 5 and r["odd_space_examples"]
    assert clean_text("a b") == "a b"
