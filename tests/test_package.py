import srot


def test_version():
    assert srot.__version__.count(".") == 2
