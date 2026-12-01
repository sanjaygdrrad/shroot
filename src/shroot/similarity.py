"""Compare a draft with the sources the student used, and show the passages that are too close.

How it works (the same idea as commercial checkers, on the student's own sources):
  1. Split every text into words. Nepali words keep their vowel signs and conjuncts.
  2. Find runs of N or more words in a row that also appear in a source (N = 5 for English,
     4 for Nepali, where postpositions join words and sentences have fewer of them).
  3. Join runs from the same source that are only a word or two apart, so a lightly
     reworded sentence ("changed one word") still shows as one passage.
  4. Passages inside quotation marks are listed separately: quoting with a citation is fine.
  5. The reference list at the end of the draft is left out.

Light normalisation catches small spelling changes: case, Devanagari digits, zero-width
characters, and in Nepali, short/long vowel variants (ि/ी, ु/ू) and chandrabindu/anusvara.
"""
from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field

from .normalize import to_latin_digits

N_WORDS = {"en": 5, "ne": 4}
MAX_GAP = 2                     # words that may differ inside one passage
_NE_FOLD = str.maketrans({"ी": "ि", "ू": "ु", "ँ": "ं", "़": None})
_QUOTES = re.compile(r"“[^”]{3,}”|\"[^\"]{3,}\"|«[^»]{3,}»|‘[^’]{12,}’")
_REF_HEADING = re.compile(
    r"^[ \t]*(?:\d+[.)]?\s*)?(?:references?|reference list|bibliography|works cited|literature cited|"
    r"सन्दर्भ(?:[ ]?(?:सामग्री|सूची|ग्रन्थ(?:[ ]?सूची)?))?(?:हरू)?|सन्दर्भग्रन्थ(?:सूची)?)[ \t]*:?[ \t]*$",
    re.IGNORECASE | re.MULTILINE)


@dataclass
class Word:
    norm: str
    start: int
    end: int


@dataclass
class Passage:
    source: int                  # index into the sources list
    draft_start: int             # character offsets in the draft
    draft_end: int
    source_start: int            # character offsets in the source
    source_end: int
    words: int
    quoted: bool = False


@dataclass
class Result:
    words: int                   # words checked in the draft
    passages: list[Passage] = field(default_factory=list)
    checked_until: int = 0       # character offset: the reference list starts here (or end of text)

    def matched_words(self, quoted: bool = False, source: int | None = None) -> int:
        return sum(p.words for p in self.passages if p.quoted == quoted and (source is None or p.source == source))

    def percent(self, quoted: bool = False, source: int | None = None) -> float:
        return round(100 * self.matched_words(quoted, source) / self.words, 1) if self.words else 0.0


def _is_word_char(c: str) -> bool:
    cat = unicodedata.category(c)
    return cat[0] in "LNM" or c in "‌‍"       # letters, digits, vowel signs; ZWNJ/ZWJ inside words


def normalize_word(w: str, lang: str = "en") -> str:
    w = to_latin_digits(unicodedata.normalize("NFC", w)).replace("‌", "").replace("‍", "").lower()
    if lang == "ne" or any("ऀ" <= c <= "ॿ" for c in w):
        w = w.translate(_NE_FOLD)
    return w


def words(text: str, lang: str = "en") -> list[Word]:
    out, i, n = [], 0, len(text)
    while i < n:
        if _is_word_char(text[i]):
            j = i
            while j < n and (_is_word_char(text[j]) or (text[j] in "'’-" and j + 1 < n and _is_word_char(text[j + 1]))):
                j += 1
            norm = normalize_word(text[i:j], lang)
            if norm:
                out.append(Word(norm, i, j))
            i = j
        else:
            i += 1
    return out


# Headings compared without spaces or case, so journal small capitals that a PDF gives back as
# "r efer ences" or "R E F E R E N C E S" are still recognised.
_HEADING_KEYS = {"references", "reference", "referencelist", "bibliography", "workscited", "literaturecited",
                 "सन्दर्भ", "सन्दर्भसामग्री", "सन्दर्भसूची", "सन्दर्भग्रन्थ", "सन्दर्भग्रन्थसूची", "सन्दर्भहरू", "सन्दर्भसामग्रीहरू"}
_NUMBERED_REF = re.compile(r"^[ \t]*\[?(\d{1,3})[.\])][ \t]+\S")
_YEAR = re.compile(r"\b(?:1[89]\d\d|20\d\d|२०[०-९][०-९])\b")


def _heading_key(line: str) -> str:
    key = re.sub(r"[\s:.]+", "", line).lower()
    return re.sub(r"^(?:\d+|[ivx]+)", "", key)              # "5. References", "V. REFERENCES"


def _numbered_list_start(text: str, lines: list[tuple[int, str]]) -> int | None:
    """A reference list with no heading: lines "1. …", "2. …", "3. …" late in the text, most with a year."""
    for idx in range(len(lines) - 1, -1, -1):
        pos, line = lines[idx]
        m = _NUMBERED_REF.match(line)
        if not m or m.group(1) != "1" or pos < len(text) * 0.3:
            continue
        entries = []
        rest = lines[idx:]
        starts = [i for i, (_, l) in enumerate(rest) if _NUMBERED_REF.match(l)]
        numbers = [int(_NUMBERED_REF.match(rest[i][1]).group(1)) for i in starts]
        if numbers[:3] != [1, 2, 3]:
            continue
        for a, b in zip(starts[:5], starts[1:6]):
            entries.append(" ".join(l for _, l in rest[a:b]))
        if sum(1 for e in entries if _YEAR.search(e)) >= max(2, len(entries) - 1):
            return pos
    return None


def body_end(text: str) -> int:
    """Where the reference list starts, else len(text): the last 'References' heading after the first
    30 % of the text, or else a numbered list of references near the end."""
    cut = len(text)
    for m in _REF_HEADING.finditer(text):
        if m.start() >= len(text) * 0.3:
            cut = m.start()
    lines, pos = [], 0
    for line in text.split("\n"):
        lines.append((pos, line))
        pos += len(line) + 1
    for start, line in lines:
        if start >= len(text) * 0.3 and len(line) <= 60 and _heading_key(line) in _HEADING_KEYS:
            cut = start if cut == len(text) or start > cut else cut     # the last such heading wins
    if cut == len(text):
        found = _numbered_list_start(text, lines)
        if found is not None:
            cut = found
    return cut


def _quoted_spans(text: str) -> list[tuple[int, int]]:
    return [(m.start(), m.end()) for m in _QUOTES.finditer(text)]


def compare(draft: str, sources: list[str], lang: str = "en", n: int | None = None,
            skip_references: bool = True) -> Result:
    n = n or N_WORDS.get(lang, 5)
    end = body_end(draft) if skip_references else len(draft)
    d = [w for w in words(draft[:end], lang)]
    src = [words(s, lang) for s in sources]

    index: dict[tuple, list[tuple[int, int]]] = {}
    for si, sw in enumerate(src):
        for j in range(len(sw) - n + 1):
            index.setdefault(tuple(w.norm for w in sw[j:j + n]), []).append((si, j))

    # 1-2: longest exact runs, scanning the draft left to right
    runs: list[tuple[int, int, int, int]] = []          # (source, draft_i, source_j, length)
    i = 0
    while i <= len(d) - n:
        best = None
        for si, j in index.get(tuple(w.norm for w in d[i:i + n]), ()):
            k = n
            while i + k < len(d) and j + k < len(src[si]) and d[i + k].norm == src[si][j + k].norm:
                k += 1
            if best is None or k > best[3]:
                best = (si, i, j, k)
        if best:
            runs.append(best)
            i += best[3]
        else:
            i += 1

    # 3: join nearby runs from the same source
    merged: list[list[int]] = []
    for si, di, sj, k in runs:
        if merged:
            p = merged[-1]
            gap_d, gap_s = di - (p[1] + p[3]), sj - (p[2] + p[4])
            if p[0] == si and 0 <= gap_d <= MAX_GAP and -1 <= gap_s <= MAX_GAP + 1:
                p[3] = di + k - p[1]
                p[4] = sj + k - p[2]
                continue
        merged.append([si, di, sj, k, k])                # source, draft start, source start, draft len, source len

    # 3b: grow each passage over a changed word at its edges ("lower" for "reduce"), when at
    #     least two matching words follow the change
    for p in merged:
        si, sw = p[0], src[p[0]]
        while True:                                            # to the left
            if p[1] > 0 and p[2] > 0 and d[p[1] - 1].norm == sw[p[2] - 1].norm:   # next word also matches
                p[1], p[2], p[3], p[4] = p[1] - 1, p[2] - 1, p[3] + 1, p[4] + 1
                continue
            for g in range(1, MAX_GAP + 1):
                a, b = p[1] - g - 2, p[2] - g - 2
                if a >= 0 and b >= 0 and d[a].norm == sw[b].norm and d[a + 1].norm == sw[b + 1].norm:
                    p[1], p[2], p[3], p[4] = a, b, p[3] + g + 2, p[4] + g + 2
                    break
            else:
                break
        while True:                                            # to the right
            a, b = p[1] + p[3], p[2] + p[4]
            if a < len(d) and b < len(sw) and d[a].norm == sw[b].norm:
                p[3], p[4] = p[3] + 1, p[4] + 1
                continue
            for g in range(1, MAX_GAP + 1):
                a, b = p[1] + p[3] + g, p[2] + p[4] + g
                if a + 1 < len(d) and b + 1 < len(sw) and d[a].norm == sw[b].norm and d[a + 1].norm == sw[b + 1].norm:
                    p[3], p[4] = p[3] + g + 2, p[4] + g + 2
                    break
            else:
                break
    # drop overlaps the growing created (keep the earlier passage)
    tidy: list[list[int]] = []
    for p in merged:
        if tidy and p[1] < tidy[-1][1] + tidy[-1][3]:
            cut = tidy[-1][1] + tidy[-1][3] - p[1]
            if p[3] - cut < n:
                continue
            p[1], p[2], p[3], p[4] = p[1] + cut, p[2] + cut, p[3] - cut, p[4] - cut
        tidy.append(p)
    merged = tidy

    # 4: mark quoted passages
    spans = _quoted_spans(draft[:end])
    result = Result(words=len(d), checked_until=end)
    for si, di, sj, dl, sl in merged:
        ds, de = d[di].start, d[di + dl - 1].end
        inside = sum(1 for w in d[di:di + dl] if any(a <= w.start and w.end <= b for a, b in spans))
        result.passages.append(Passage(si, ds, de, src[si][sj].start, src[si][min(sj + sl, len(src[si])) - 1].end,
                                       dl, quoted=inside >= 0.8 * dl))
    return result


def segments(draft: str, result: Result) -> list[dict]:
    """The draft cut into pieces for display: plain text, or a passage (with its number)."""
    out, pos = [], 0
    for no, p in enumerate(result.passages):
        if p.draft_start > pos:
            out.append({"text": draft[pos:p.draft_start]})
        out.append({"text": draft[p.draft_start:p.draft_end], "passage": no, "source": p.source, "quoted": p.quoted})
        pos = p.draft_end
    if pos < result.checked_until:
        out.append({"text": draft[pos:result.checked_until]})
    if result.checked_until < len(draft):
        out.append({"text": draft[result.checked_until:], "skipped": True})
    return out
