"""Open sources: find passages copied from Wikipedia or from research the paper does not cite.

The browser searches with a few short phrases taken from the paper (exact-phrase search on
Wikipedia, keyword search on OpenAlex), downloads the matching articles and abstracts, and the
usual similarity check compares them with the paper. Only these phrases leave the device.

Which phrases? Sentences that are most likely to be copied without credit:
  - not inside quotation marks (quoted text is handled separately),
  - not already followed by a citation (those are compared with the cited works' abstracts),
  - long enough (10+ words) and with distinctive words, spread across the paper.
"""
from __future__ import annotations

import re

from .paper import split_paper
from .similarity import _QUOTES, words

MAX_PROBES = 8
PHRASE_WORDS = 8
_SENTENCE_END = re.compile(r"(?<=[.!?।])\s+|\n+")
_CITATION = re.compile(r"\([^()]*\b(?:1[89]\d\d|20\d\d|21\d\d|n\.\s?d\.)[a-z]?\b[^()]*\)|\[\d{1,3}(?:\s*[-–,]\s*\d{1,3})*\]")
_DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
_LEADING_SUPERSCRIPT = re.compile(r"^\d{1,3}(?:\s?[,–-]\s?\d{1,3})*\s+(?=[A-Z])")


def _is_devanagari(text: str) -> bool:
    letters = [c for c in text if c.isalpha() or "ऀ" <= c <= "ॿ"]
    deva = sum(1 for c in letters if "ऀ" <= c <= "ॿ")
    return bool(letters) and deva / len(letters) > 0.5


def probe_phrases(text: str, max_probes: int = MAX_PROBES, phrase_words: int = PHRASE_WORDS) -> list[dict]:
    """Up to `max_probes` exact phrases of `phrase_words` words, in the order they appear in the paper."""
    body, _ = split_paper(text.replace("\r\n", "\n"))
    quoted = [(m.start(), m.end()) for m in _QUOTES.finditer(body)]
    candidates = []
    last_order = -1
    pos = 0
    for part in _SENTENCE_END.split(body):
        start = body.find(part, pos)
        pos = start + len(part)
        sentence = part.strip()
        # Vancouver superscripts land at the start of the next piece ("…mortality. 2,3 The number…"):
        # the previous sentence was cited after all, and the number isn't part of this one.
        lead = _LEADING_SUPERSCRIPT.match(sentence)
        if lead:
            if candidates and candidates[-1]["order"] == last_order:
                candidates.pop()
            sentence = sentence[lead.end():]
        last_order = len(candidates)
        if not sentence or any(a < start + len(part) and start < b for a, b in quoted):   # overlaps a quotation
            continue
        if _CITATION.search(sentence.translate(_DEVANAGARI_DIGITS)):
            continue
        ws = [w for w in words(sentence) if not w.norm.isdigit()]
        if len(ws) < 10:
            continue
        # distinctive = longer words (Nepali words are long anyway, so compare within the sentence's own script)
        score = sum(1 for w in ws if len(w.norm) >= 6)
        mid = max(0, (len(ws) - phrase_words) // 2)
        window = ws[mid:mid + phrase_words]
        phrase = sentence[window[0].start:window[-1].end]
        if len(window) == phrase_words and not re.search(r"[\"“”«»()\[\]]", phrase) and \
                all(c["phrase"].lower() != phrase.lower() for c in candidates):
            candidates.append({"phrase": phrase, "score": score, "order": len(candidates),
                               "script": "deva" if _is_devanagari(phrase) else "latin"})
    best = sorted(candidates, key=lambda c: (-c["score"], c["order"]))[:max_probes]
    return [{"phrase": c["phrase"], "script": c["script"]} for c in sorted(best, key=lambda c: c["order"])]
