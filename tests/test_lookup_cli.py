import io
import urllib.error

import pytest
from fakes import FakeLookup

import shroot.cli as cli
import shroot.lookup as lookup
from shroot.lookup import CrossrefLookup, LookupUnavailable, record_from_crossref


def test_record_from_crossref():
    rec = record_from_crossref({"DOI": "10.1038/NATURE14539", "title": ["Deep learning"], "issued": {"date-parts": [[2015, 5]]},
                                "author": [{"family": "LeCun"}, {"family": "Bengio"}], "container-title": ["Nature"]})
    assert rec == {"doi": "10.1038/nature14539", "title": "Deep learning", "year": 2015, "authors": ["LeCun", "Bengio"], "container": "Nature"}


def test_crossref_404_means_not_registered(monkeypatch):
    def fake_urlopen(req, timeout):
        raise urllib.error.HTTPError(req.full_url, 404, "Not Found", {}, io.BytesIO(b""))
    monkeypatch.setattr(lookup.urllib.request, "urlopen", fake_urlopen)
    assert CrossrefLookup().by_doi("10.5555/nope") is None


def test_crossref_unreachable_raises_unavailable(monkeypatch):
    def fake_urlopen(req, timeout):
        raise urllib.error.URLError("no network")
    monkeypatch.setattr(lookup.urllib.request, "urlopen", fake_urlopen)
    with pytest.raises(LookupUnavailable):
        CrossrefLookup().by_doi("10.1038/nature14539")


def test_cli_checks_a_file(monkeypatch, tmp_path, capsys):
    monkeypatch.setattr(cli, "CrossrefLookup", lambda: FakeLookup())
    f = tmp_path / "refs.txt"
    f.write_text("LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521, 436–444. https://doi.org/10.1038/nature14539\n", encoding="utf-8")
    assert cli.main(["refs", str(f)]) == 0
    assert "✅ Verified" in capsys.readouterr().out


def test_cli_missing_file_is_a_clear_error(capsys, tmp_path):
    assert cli.main(["refs", str(tmp_path / "nope.txt")]) == 2
    assert "file not found" in capsys.readouterr().err
