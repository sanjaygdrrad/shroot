import shroot


def test_version():
    assert shroot.__version__.count(".") == 2
