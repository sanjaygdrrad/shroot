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
