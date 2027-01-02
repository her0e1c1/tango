"""
What is bisect_left?
"""

### __FRONT_TEXT_END__
import pytest
from bisect import bisect_left

"""
`bisect_left(sl, a)` returns the smallest index in the sorted list `sl`
where an element greater than or equal to `a` exists, using only `<` to compare
"""


def my_bisect_left(sl, a):
    lo, hi = 0, len(sl)
    while lo < hi:
        mi = (lo + hi) // 2
        if sl[mi] < a:
            lo = mi + 1
        else:
            hi = mi
    return hi


@pytest.mark.parametrize(
    "args,expected",
    [
        [[(sl := [1, 1, 1, 3, 4, 4, 4, 5, 6, 6]), 0], 0],
        [[sl, 1], 0],
        [[sl, 2], 3],
        [[sl, 3], 3],
        [[sl, 4], 4],
        [[sl, 5], 7],
        [[sl, 6], 8],
        [[sl, 7], 10],  # = len(sl) if out of index
        [[sl, 12345], 10],
    ],
)
def test(args, expected):
    assert bisect_left(*args) == expected
    assert my_bisect_left(*args) == expected


class Record:  # Only has the < operator
    def __init__(self, key):
        self.key = key

    def __lt__(self, other):
        return self.key < other.key


def test_only_less_than():
    sl = [Record(key) for key in [1, 3, 3, 5]]
    assert bisect_left(sl, Record(3)) == 1
    assert my_bisect_left(sl, Record(3)) == 1
