"""Where references are looked up. Crossref is the free, global DOI registry
(including Nepali journals on NepJOL); OpenAlex
adds repositories and works without a DOI. Lookups are behind a small interface so
tests can use saved records and the browser version can use its own fetch."""
from __future__ import annotations

import json
import re
import urllib.error
import urllib.parse
import urllib.request
from typing import Protocol

USER_AGENT = "shroot/0.12 (+https://github.com/sanjaygdrrad/shroot)"


class LookupUnavailable(Exception):
    """The service could not be reached (offline, rate-limited, server error)."""


class Lookup(Protocol):
    def by_doi(self, doi: str) -> dict | None: ...           # None = DOI not registered
    def search(self, query: str) -> list[dict]: ...


def abstract_from_openalex(item: dict) -> str:
    """OpenAlex stores abstracts as {word: [positions]}; put the words back in order."""
    inv = item.get("abstract_inverted_index") or {}
    pos = sorted((i, w) for w, idx in inv.items() for i in idx)
    return " ".join(w for _, w in pos)


def abstract_from_crossref(item: dict) -> str:
    """Crossref abstracts (when the publisher deposits one) are JATS XML: drop the tags."""
    text = re.sub(r"<[^>]+>", " ", item.get("abstract") or "")
    text = re.sub(r"^\s*(abstract|सारांश)\s*[:.]?\s*", "", " ".join(text.split()), flags=re.IGNORECASE)
    return text


def record_from_crossref(item: dict) -> dict:
    """Keep only what we compare: DOI, title, year, author family names."""
    issued = (item.get("issued") or item.get("published") or {}).get("date-parts") or [[None]]
    return {
        "doi": (item.get("DOI") or "").lower(),
        "title": (item.get("title") or [""])[0],
        "year": issued[0][0] if issued and issued[0] else None,
        "authors": [a.get("family") or a.get("name") or "" for a in item.get("author", [])],
        "container": (item.get("container-title") or [""])[0],
        "abstract": abstract_from_crossref(item),
    }


def record_from_openalex(item: dict) -> dict:
    """OpenAlex gives full author names; keep the last word as the family name."""
    doi = (item.get("doi") or "").lower().replace("https://doi.org/", "")
    names = [((a.get("author") or {}).get("display_name") or "") for a in item.get("authorships", [])]
    return {
        "doi": doi,
        "title": item.get("display_name") or item.get("title") or "",
        "year": item.get("publication_year"),
        "authors": [n.split()[-1] if n.split() else "" for n in names],
        "container": ((item.get("primary_location") or {}).get("source") or {}).get("display_name") or "",
        "abstract": abstract_from_openalex(item),
    }


class PrefetchedLookup:
    """Answers fetched beforehand (the browser version fetches with JavaScript, then checks in Python).

    dois:     {doi: crossref record or None}; None means "not registered" (HTTP 404)
    searches: {query: [records]}
    A question that wasn't answered (network error) raises LookupUnavailable.
    """

    def __init__(self, dois: dict | None = None, searches: dict | None = None, error: str = "no connection"):
        self.dois, self.searches, self.error = dois or {}, searches or {}, error

    def by_doi(self, doi: str) -> dict | None:
        if doi not in self.dois:
            raise LookupUnavailable(self.error)
        return self.dois[doi]

    def search(self, query: str) -> list[dict]:
        if query not in self.searches:
            raise LookupUnavailable(self.error)
        return self.searches[query]


class CrossrefLookup:
    BASE = "https://api.crossref.org"

    def __init__(self, timeout: float = 15.0):
        self.timeout = timeout

    def _get(self, url: str) -> dict | None:
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            raise LookupUnavailable(f"Crossref returned HTTP {e.code}") from e
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            raise LookupUnavailable(f"Could not reach Crossref: {e}") from e

    def by_doi(self, doi: str) -> dict | None:
        data = self._get(f"{self.BASE}/works/{urllib.parse.quote(doi, safe='/')}")
        return record_from_crossref(data["message"]) if data and "message" in data else None

    def search(self, query: str) -> list[dict]:
        q = urllib.parse.urlencode({"query.bibliographic": query, "rows": 3,
                                    "select": "DOI,title,author,issued,container-title"})
        data = self._get(f"{self.BASE}/works?{q}") or {}
        found = [record_from_crossref(i) for i in data.get("message", {}).get("items", [])]
        try:                                   # OpenAlex also covers repositories and works without a DOI
            q2 = urllib.parse.urlencode({"search": query, "per-page": 3})
            more = self._get(f"https://api.openalex.org/works?{q2}") or {}
            found += [record_from_openalex(i) for i in more.get("results", [])]
        except LookupUnavailable:
            pass
        return found
