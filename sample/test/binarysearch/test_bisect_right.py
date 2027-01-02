"""
What is bisect_right?
"""

### __FRONT_TEXT_END__
import pytest
from bisect import bisect_right

"""
`bisect_right(sl, a)` returns the smallest index in the sorted list `sl`
where an element greater than `a` exists, using only `<` to compare
"""


def my_bisect_right(sl, a):
    lo, hi = 0, len(sl)
    while lo < hi:
        mi = (lo + hi) // 2
        if a < sl[mi]:  # bisect_left uses not (sl[mi] < a) here
            hi = mi
        else:
            lo = mi + 1
    return hi


@pytest.mark.parametrize(
    "args,expected",
    [
        [[(sl := [1, 1, 1, 3, 4, 4, 4, 5, 6, 6]), 0], 0],
        [[sl, 1], 3],
        [[sl, 2], 3],
        [[sl, 3], 4],
        [[sl, 4], 7],
        [[sl, 5], 8],
        [[sl, 6], 10],  # = len(sl) if out of index
        [[sl, 7], 10],
        [[sl, 12345], 10],
    ],
)
def test(args, expected):
    assert bisect_right(*args) == expected
    assert my_bisect_right(*args) == expected


class Record:  # Only has the < operator
    def __init__(self, key):
        self.key = key

    def __lt__(self, other):
        return self.key < other.key


def test_only_less_than():
    sl = [Record(key) for key in [1, 3, 3, 5]]
    assert bisect_right(sl, Record(3)) == 3
    assert my_bisect_right(sl, Record(3)) == 3
