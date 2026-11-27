"""Saved records for offline tests.

`10.1038/nature14539` is real (LeCun, Bengio & Hinton, "Deep learning", Nature 2015).
Every `10.5555/...` DOI is synthetic: 10.5555 is Crossref's prefix reserved for examples.
"""
from shroot.lookup import LookupUnavailable

RECORDS = {
    "10.1038/nature14539": {"doi": "10.1038/nature14539", "title": "Deep learning", "year": 2015,
                            "authors": ["LeCun", "Bengio", "Hinton"], "container": "Nature"},
    "10.5555/np.flood.2021": {"doi": "10.5555/np.flood.2021", "title": "Community flood early warning in the Narayani basin",
                              "year": 2021, "authors": ["Sharma", "Gurung"], "container": "Example Journal of Nepal"},
}
SEARCH = [
    {"doi": "10.5555/np.landslide.2019", "title": "Landslide susceptibility mapping in Gandaki Province", "year": 2019,
     "authors": ["Thapa"], "container": "Example Journal"},
]


class FakeLookup:
    def __init__(self, down: bool = False):
        self.down = down

    def by_doi(self, doi):
        if self.down:
            raise LookupUnavailable("offline")
        return RECORDS.get(doi)

    def search(self, query):
        if self.down:
            raise LookupUnavailable("offline")
        return list(SEARCH)
