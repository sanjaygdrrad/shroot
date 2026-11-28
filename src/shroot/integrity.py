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
HOMOGLYPHS = set("аеорсухіјѕһԁԛԝАВЕКМНОРСТХІЈЅ") | set("ΑΒΕΖΗΙΚΜΝΟΡΤΥΧον")


def _context(text: str, i: int, j: int | None = None, width: int = 30) -> str:
    j = i + 1 if j is None else j
    a, b = max(0, i - width), min(len(text), j + width)
    show = "".join("⟦·⟧" if (c in INVISIBLE or c in JOINERS) else ("⟦␣⟧" if c in ODD_SPACES else c)
                   for c in text[a:b])
    return ("…" if a else "") + " ".join(show.split()) + ("…" if b < len(text) else "")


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

    letters = [s for s in map(_script, text) if s]
    mostly_latin = bool(letters) and letters.count("LATIN") / len(letters) > 0.8
    mixed: list[dict] = []
    for m in re.finditer(r"[^\W\d_]+", text):
        word = m.group(0)
        scripts = {s for s in map(_script, word) if s}
        odd = scripts & LOOKALIKE_SCRIPTS
        disguised = mostly_latin and odd <= {"CYRILLIC", "GREEK"} and "LATIN" not in scripts and \
            len(word) > 1 and all(c in HOMOGLYPHS for c in word)          # a whole word typed in look-alikes
        if odd and ("LATIN" in scripts or "FULLWIDTH" in odd or "MATHEMATICAL" in odd or disguised):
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
    """The text with planted characters removed and odd spaces made normal (Nepali joiners kept)."""
    out = []
    for i, c in enumerate(text):
        if c in INVISIBLE or 0xE0000 <= ord(c) <= 0xE007F:
            continue
        if c in JOINERS and not (i > 0 and _is_devanagari(text[i - 1])):
            continue
        out.append(" " if c in ODD_SPACES else c)
    return "".join(out)
