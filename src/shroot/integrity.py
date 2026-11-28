"""Text-integrity checks: tricks that hide copying from similarity checkers.

Some "humanizer" tools plant invisible characters, swap letters for look-alikes from other
alphabets, or hide text in white or tiny type. A student may not even know a tool did this.
Shroot shows it so it can be removed before submission.

Careful with Nepali: the zero-width joiner and non-joiner (U+200D, U+200C) are a normal part of
Devanagari spelling (पुर्‍याउँछ), and Latin letters next to Devanagari in one word ("DOIमा") are
normal too. Neither is flagged.
"""
from __future__ import annotations

import io
import re
import unicodedata
import zipfile
from xml.etree import ElementTree as ET

# ---------- characters ----------
INVISIBLE = {
    "​": "zero-width space", "⁠": "word joiner", "﻿": "zero-width no-break space",
    "᠎": "Mongolian vowel separator", "‎": "left-to-right mark", "‏": "right-to-left mark",
    "‪": "direction control", "‫": "direction control", "‬": "direction control",
    "‭": "direction control", "‮": "direction control", "⁦": "direction control",
    "⁧": "direction control", "⁨": "direction control", "⁩": "direction control",
    "⁡": "invisible math operator", "⁢": "invisible math operator", "⁣": "invisible math operator",
    "⁤": "invisible math operator",
}
JOINERS = {"‌": "zero-width non-joiner", "‍": "zero-width joiner"}
ODD_SPACES = {chr(c) for c in range(0x2000, 0x200B)} | {" ", "　"}    # en/em/thin/hair spaces…


def _is_devanagari(c: str) -> bool:
    return "ऀ" <= c <= "ॿ" or "꣠" <= c <= "ꣿ"


def _script(c: str) -> str | None:
    """Script of a letter, from its Unicode name: LATIN, CYRILLIC, GREEK, DEVANAGARI, FULLWIDTH…"""
    if not unicodedata.category(c).startswith("L"):
        return None
    name = unicodedata.name(c, "")
    if name.startswith("FULLWIDTH LATIN"):
        return "FULLWIDTH"
    return name.split(" ")[0] if name else None


LOOKALIKE_SCRIPTS = {"CYRILLIC", "GREEK", "ARMENIAN", "CHEROKEE", "FULLWIDTH", "MATHEMATICAL"}
# Cyrillic and Greek letters that look exactly like Latin ones
TO_LATIN = dict(zip("аеорсухіјѕһԁԛԝАВЕКМНОРСТХІЈЅ" "ΑΒΕΖΗΙΚΜΝΟΡΤΥΧον",
                    "aeopcyxijshdqwABEKMHOPCTXIJS" "ABEZHIKMNOPTYXov"))
HOMOGLYPHS = set(TO_LATIN)


def _context(text: str, i: int, j: int | None = None, width: int = 30) -> str:
    j = i + 1 if j is None else j
    a, b = max(0, i - width), min(len(text), j + width)
    show = "".join("⟦·⟧" if (c in INVISIBLE or c in JOINERS) else ("⟦␣⟧" if c in ODD_SPACES else c)
                   for c in text[a:b])
    return ("…" if a else "") + " ".join(show.split()) + ("…" if b < len(text) else "")


def _mostly_latin(text: str) -> bool:
    letters = [s for s in map(_script, text) if s]
    return bool(letters) and letters.count("LATIN") / len(letters) > 0.8


def _disguised_words(text: str):
    """Words written with look-alike letters: mixed with Latin, fullwidth/maths letters, or (in Latin
    text) a whole word typed in Cyrillic/Greek letters that all look Latin."""
    mostly_latin = _mostly_latin(text)
    for m in re.finditer(r"[^\W\d_]+", text):
        word = m.group(0)
        scripts = {s for s in map(_script, word) if s}
        odd = scripts & LOOKALIKE_SCRIPTS
        if not odd:
            continue
        disguised = mostly_latin and odd <= {"CYRILLIC", "GREEK"} and "LATIN" not in scripts and \
            len(word) > 1 and all(c in HOMOGLYPHS for c in word)
        if "LATIN" in scripts or "FULLWIDTH" in odd or "MATHEMATICAL" in odd or disguised:
            yield m, scripts, odd


def check_text(text: str, max_examples: int = 5) -> dict:
    """Invisible characters, unusual spaces, and words mixing Latin with look-alike letters."""
    invisible: dict[str, int] = {}
    examples: list[str] = []
    odd_spaces = 0
    space_examples: list[str] = []
    for i, c in enumerate(text):
        if c in INVISIBLE or (c in JOINERS and not (i > 0 and _is_devanagari(text[i - 1]))) or \
                0xE0000 <= ord(c) <= 0xE007F:
            kind = INVISIBLE.get(c) or JOINERS.get(c) or "tag character"
            invisible[kind] = invisible.get(kind, 0) + 1
            if len(examples) < max_examples:
                examples.append(_context(text, i))
        elif c in ODD_SPACES:
            odd_spaces += 1
            if len(space_examples) < max_examples:
                space_examples.append(_context(text, i))

    mixed: list[dict] = []
    for m, scripts, odd in _disguised_words(text):
        word = m.group(0)
        mixed.append({"word": word, "scripts": sorted(scripts),
                      "letters": sorted({c for c in word if _script(c) in odd}),
                      "context": _context(text, m.start(), m.end())})

    return {
        "invisible": sum(invisible.values()), "invisible_kinds": invisible, "invisible_examples": examples,
        # one odd space is often harmless (pasted from a PDF); many in a row of words is a pattern
        "odd_spaces": odd_spaces, "odd_space_examples": space_examples if odd_spaces >= 5 else [],
        "mixed_words": len(mixed), "mixed_examples": mixed[:max_examples],
    }


def clean_text(text: str) -> str:
    """The text with planted characters removed, odd spaces made normal and look-alike letters in
    disguised words turned back into Latin letters (Nepali joiners and real foreign words kept)."""
    fixes = []
    for m, _, _ in _disguised_words(text):
        fixed = "".join(TO_LATIN.get(c, c) for c in unicodedata.normalize("NFKC", m.group(0)))
        fixes.append((m.start(), m.end(), fixed))
    for a, b, fixed in reversed(fixes):
        text = text[:a] + fixed + text[b:]
    out = []
    for i, c in enumerate(text):
        if c in INVISIBLE or 0xE0000 <= ord(c) <= 0xE007F:
            continue
        if c in JOINERS and not (i > 0 and _is_devanagari(text[i - 1])):
            continue
        out.append(" " if c in ODD_SPACES else c)
    return "".join(out)


# ---------- .docx files ----------
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
_PARTS = re.compile(r"^word/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$")
TINY_HALF_POINTS = 4                 # w:sz is in half-points: 4 = 2 pt, unreadable when printed


def _light(color: str | None) -> bool:
    if not color or not re.fullmatch(r"[0-9A-Fa-f]{6}", color):
        return False
    return all(int(color[i:i + 2], 16) >= 0xF0 for i in (0, 2, 4))      # white or almost white


def _on(el) -> bool:
    """A w:vanish / w:b style switch: present and not turned off."""
    return el is not None and el.get(W + "val", "true").lower() not in ("0", "false", "off")


def _props(rpr) -> dict:
    """The tricks a run-properties block (w:rPr) can carry."""
    if rpr is None:
        return {}
    out = {}
    color = rpr.find(W + "color")
    if color is not None and _light(color.get(W + "val")):
        shd, hl = rpr.find(W + "shd"), rpr.find(W + "highlight")
        dark_background = (shd is not None and (shd.get(W + "fill") or "auto").lower() not in ("auto", "ffffff")) or \
                          (hl is not None and hl.get(W + "val", "none") not in ("none", "white"))
        if not dark_background:
            out["white"] = True
    sz = rpr.find(W + "sz")
    if sz is not None and (sz.get(W + "val") or "").isdigit() and int(sz.get(W + "val")) <= TINY_HALF_POINTS:
        out["tiny"] = True
    if _on(rpr.find(W + "vanish")) or _on(rpr.find(W + "specVanish")):
        out["hidden"] = True
    return out


def _style_tricks(z: zipfile.ZipFile) -> dict[str, dict]:
    """Styles whose own formatting hides text (a style can make every paragraph that uses it white)."""
    if "word/styles.xml" not in z.namelist():
        return {}
    root = ET.fromstring(z.read("word/styles.xml"))
    out = {}
    for st in root.iter(W + "style"):
        p = _props(st.find(W + "rPr"))
        if p:
            out[st.get(W + "styleId")] = p
    return out


def _snippet(words_: list[str], limit: int = 25) -> str:
    return " ".join(words_[:limit]) + (" …" if len(words_) > limit else "")


def inspect_docx(data: bytes) -> dict:
    """Hidden text, leftover comments and tracked changes, and the file's own history (properties)."""
    try:
        z = zipfile.ZipFile(io.BytesIO(bytes(data)))
    except (zipfile.BadZipFile, OSError, ValueError):
        return {"ok": False}
    names = set(z.namelist())
    styles = _style_tricks(z)
    found = {"white": [], "tiny": [], "hidden": []}
    counts = {"white": 0, "tiny": 0, "hidden": 0}
    insertions = deletions = 0
    for name in sorted(n for n in names if _PARTS.match(n)):
        root = ET.fromstring(z.read(name))
        insertions += sum(1 for _ in root.iter(W + "ins"))
        deletions += sum(1 for _ in root.iter(W + "del"))
        for para in root.iter(W + "p"):
            ppr = para.find(W + "pPr")
            pstyle = ppr.find(W + "pStyle") if ppr is not None else None
            base = dict(styles.get(pstyle.get(W + "val"), {})) if pstyle is not None else {}
            current: dict[str, list[str]] = {}
            for run in para.iter(W + "r"):
                rpr = run.find(W + "rPr")
                tricks = dict(base)
                rstyle = rpr.find(W + "rStyle") if rpr is not None else None
                if rstyle is not None:
                    tricks.update(styles.get(rstyle.get(W + "val"), {}))
                own = _props(rpr)
                if rpr is not None and rpr.find(W + "color") is not None and "white" not in own:
                    tricks.pop("white", None)          # the run sets its own (visible) colour
                if rpr is not None and rpr.find(W + "sz") is not None and "tiny" not in own:
                    tricks.pop("tiny", None)
                tricks.update(own)
                text = "".join(t.text or "" for t in run.iter(W + "t"))
                for kind in found:
                    if tricks.get(kind) and text.strip():
                        current.setdefault(kind, []).extend(text.split())
                        counts[kind] += len(text.split())
            for kind, ws in current.items():
                if len(found[kind]) < 5:
                    found[kind].append(_snippet(ws))

    comments = 0
    if "word/comments.xml" in names:
        comments = sum(1 for _ in ET.fromstring(z.read("word/comments.xml")).iter(W + "comment"))

    props: dict = {}
    ns = {"dc": "http://purl.org/dc/elements/1.1/", "cp": "http://schemas.openxmlformats.org/package/2006/metadata/core-properties",
          "dcterms": "http://purl.org/dc/terms/",
          "ap": "http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"}
    if "docProps/core.xml" in names:
        core = ET.fromstring(z.read("docProps/core.xml"))
        for key, path in (("author", "dc:creator"), ("last_modified_by", "cp:lastModifiedBy"), ("revision", "cp:revision"),
                          ("created", "dcterms:created"), ("modified", "dcterms:modified")):
            el = core.find(path, ns)
            if el is not None and (el.text or "").strip():
                props[key] = el.text.strip()
    if "docProps/app.xml" in names:
        app = ET.fromstring(z.read("docProps/app.xml"))
        for key, path in (("editing_minutes", "ap:TotalTime"), ("application", "ap:Application")):
            el = app.find(path, ns)
            if el is not None and (el.text or "").strip():
                props[key] = el.text.strip()

    return {"ok": True, "white": counts["white"], "tiny": counts["tiny"], "hidden": counts["hidden"],
            "examples": found, "comments": comments, "insertions": insertions, "deletions": deletions,
            "properties": props, "has_properties": "docProps/core.xml" in names}


def history_notes(props: dict, words: int) -> list[str]:
    """Plain facts about the file's history worth knowing before submitting. Codes, not verdicts."""
    notes = []
    rev = props.get("revision")
    mins = props.get("editing_minutes")
    if words >= 1000 and rev and rev.isdigit() and int(rev) <= 2:
        notes.append("few_revisions")
    if words >= 1000 and mins and mins.isdigit() and int(mins) <= 5:
        notes.append("short_editing_time")
    return notes
