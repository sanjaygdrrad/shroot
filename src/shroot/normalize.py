"""Text normalisation for comparing references (English and Nepali)."""
from __future__ import annotations

import re
import unicodedata

DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")


def to_latin_digits(text: str) -> str:
    return text.translate(DEVANAGARI_DIGITS)


def norm_title(text: str) -> str:
    """Lower-case, Latin digits, no punctuation or accents, single spaces: for comparing titles."""
    text = unicodedata.normalize("NFKD", to_latin_digits(text or ""))
    text = "".join(c for c in text if unicodedata.category(c) != "Mn" or "ऀ" <= c <= "ॿ")
    text = "".join(" " if unicodedata.category(c)[0] in "PS" else c for c in text)
    return re.sub(r"\s+", " ", text).strip().lower()


# --- Name matching across scripts (Devanagari ↔ Latin) -------------------------------
_CONS = {"क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
         "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
         "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "w", "श": "sh",
         "ष": "s", "स": "s", "ह": "h"}
_VOW = {"अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au"}
_SIGN = {"ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
         "ं": "n", "ँ": "n", "ः": "h"}


def transliterate(text: str) -> str:
    """Rough Devanagari → Latin, good enough to compare surnames (शर्मा → sharma)."""
    out, i = [], 0
    while i < len(text):
        c = text[i]
        if c in _CONS:
            out.append(_CONS[c])
            nxt = text[i + 1] if i + 1 < len(text) else ""
            if nxt == "्":
                i += 1
            elif nxt not in _SIGN or nxt in "ंँः":
                out.append("a")                       # inherent vowel
        elif c in _VOW:
            out.append(_VOW[c])
        elif c in _SIGN:
            out.append(_SIGN[c])
        elif c == "्" or c == "़":
            pass
        else:
            out.append(c)
        i += 1
    return "".join(out)


def name_skeleton(name: str) -> str:
    """'Sharma' / 'शर्मा' → 'shrm': Latin letters, vowels removed, so spellings across scripts compare equal."""
    import re as _re
    s = transliterate(unicodedata.normalize("NFC", name or "")).lower()
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if "a" <= c <= "z")
    s = s.replace("v", "w").replace("ph", "f").replace("q", "k").replace("x", "ks")
    s = s.replace("ch", "\0").replace("c", "k").replace("\0", "ch")      # LeCun = लेकुन, but Chhetri keeps "ch"
    s = _re.sub(r"[aeiouy]", "", s)
    return _re.sub(r"(.)\1+", r"\1", s)


def same_name(a: str, b: str) -> bool:
    x, y = name_skeleton(a), name_skeleton(b)
    return bool(x and y) and (x == y or (min(len(x), len(y)) >= 3 and (x in y or y in x)))
