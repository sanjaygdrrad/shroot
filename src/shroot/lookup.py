"""Where references are looked up. Crossref is the free, global DOI registry
(including Nepali journals on NepJOL). Lookups are behind a small interface so
tests can use saved records and the browser version can use its own fetch."""
from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Protocol

USER_AGENT = "shroot/0.1 (+https://github.com/sanjaygdrrad/shroot)"


class LookupUnavailable(Exception):
    """The service could not be reached (offline, rate-limited, server error)."""


class Lookup(Protocol):
    def by_doi(self, doi: str) -> dict | None: ...           # None = DOI not registered
    def search(self, query: str) -> list[dict]: ...


def record_from_crossref(item: dict) -> dict:
    """Keep only what we compare: DOI, title, year, author family names."""
    issued = (item.get("issued") or item.get("published") or {}).get("date-parts") or [[None]]
    return {
        "doi": (item.get("DOI") or "").lower(),
        "title": (item.get("title") or [""])[0],
        "year": issued[0][0] if issued and issued[0] else None,
        "authors": [a.get("family") or a.get("name") or "" for a in item.get("author", [])],
        "container": (item.get("container-title") or [""])[0],
    }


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
        return [record_from_crossref(i) for i in data.get("message", {}).get("items", [])]
