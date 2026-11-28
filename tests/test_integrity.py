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


# ---------- .docx ----------
import io
import zipfile

from shroot.integrity import history_notes, inspect_docx

NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'


def make_docx(body: str, styles: str = "", comments: int = 0, core: str | None = "", app: str = "") -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", f"<w:document {NS}><w:body>{body}</w:body></w:document>")
        if styles:
            z.writestr("word/styles.xml", f"<w:styles {NS}>{styles}</w:styles>")
        if comments:
            z.writestr("word/comments.xml", f"<w:comments {NS}>" + "<w:comment w:id='1'/>" * comments + "</w:comments>")
        if core is not None:
            z.writestr("docProps/core.xml",
                       '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
                       'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/">' + core +
                       "</cp:coreProperties>")
        if app:
            z.writestr("docProps/app.xml", '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">'
                       + app + "</Properties>")
    return buf.getvalue()


def run(text, rpr=""):
    return f"<w:r>{'<w:rPr>' + rpr + '</w:rPr>' if rpr else ''}<w:t xml:space='preserve'>{text}</w:t></w:r>"


def para(*runs, style=None):
    ppr = f"<w:pPr><w:pStyle w:val='{style}'/></w:pPr>" if style else ""
    return "<w:p>" + ppr + "".join(runs) + "</w:p>"


def test_clean_docx():
    r = inspect_docx(make_docx(para(run("Floods affect thousands of households."))))
    assert r["ok"] and r["white"] == r["tiny"] == r["hidden"] == 0 and r["comments"] == 0


def test_white_tiny_and_hidden_text():
    body = para(run("Visible words. "), run("planted words here", "<w:color w:val='FFFFFF'/>"),
                run(" tiny text", "<w:sz w:val='2'/>")) + para(run("secret hidden", "<w:vanish/>"))
    r = inspect_docx(make_docx(body))
    assert (r["white"], r["tiny"], r["hidden"]) == (3, 2, 2)
    assert r["examples"]["white"] == ["planted words here"] and r["examples"]["hidden"] == ["secret hidden"]


def test_white_text_on_a_dark_background_is_fine():
    body = para(run("table header", "<w:color w:val='FFFFFF'/><w:shd w:val='clear' w:fill='1F3864'/>"))
    assert inspect_docx(make_docx(body))["white"] == 0


def test_normal_sizes_and_turned_off_switches_are_fine():
    body = para(run("normal 11 pt", "<w:sz w:val='22'/>"), run("not hidden", "<w:vanish w:val='0'/>"),
                run("dark grey", "<w:color w:val='333333'/>"))
    r = inspect_docx(make_docx(body))
    assert r["white"] == r["tiny"] == r["hidden"] == 0


def test_white_text_through_a_style():
    styles = "<w:style w:type='paragraph' w:styleId='Ghost'><w:rPr><w:color w:val='FEFEFE'/></w:rPr></w:style>"
    body = para(run("styled away"), style="Ghost") + para(run("own colour"), style=None)
    body += para(run("overridden", "<w:color w:val='000000'/>"), style="Ghost")
    r = inspect_docx(make_docx(body, styles))
    assert r["white"] == 2 and r["examples"]["white"] == ["styled away"]


def test_comments_tracked_changes_and_properties():
    body = para(run("kept"), "<w:ins w:id='1'>" + run("added") + "</w:ins>", "<w:del w:id='2'><w:r><w:delText>gone</w:delText></w:r></w:del>")
    core = "<dc:creator>Student Name</dc:creator><cp:lastModifiedBy>Someone Else</cp:lastModifiedBy><cp:revision>1</cp:revision>"
    r = inspect_docx(make_docx(body, comments=2, core=core, app="<TotalTime>2</TotalTime><Application>Microsoft Office Word</Application>"))
    assert (r["comments"], r["insertions"], r["deletions"]) == (2, 1, 1)
    assert r["properties"] == {"author": "Student Name", "last_modified_by": "Someone Else", "revision": "1",
                               "editing_minutes": "2", "application": "Microsoft Office Word"}
    assert history_notes(r["properties"], 5000) == ["few_revisions", "short_editing_time"]
    assert history_notes(r["properties"], 300) == []                 # short texts: nothing to say
    assert history_notes({"revision": "57", "editing_minutes": "900"}, 5000) == []


def test_missing_properties_and_bad_files():
    assert inspect_docx(make_docx(para(run("x")), core=None))["has_properties"] is False
    assert inspect_docx(b"not a zip") == {"ok": False}


def test_clean_text_turns_lookalikes_back_into_latin_but_keeps_real_foreign_words():
    assert clean_text("Community rаdio and chаnnel, HΟ") == "Community radio and channel, HO"
    assert clean_text("This is ｐｌａｉｎ and 𝐛𝐨𝐥𝐝 text") == "This is plain and bold text"
    text = "Sources include Москва reports and the Greek letter α in formulas."
    assert clean_text(text) == text
    disguised = "The research сорре shows that radio helps people in rural areas during the floods every year."
    assert "coppe" in clean_text(disguised)
