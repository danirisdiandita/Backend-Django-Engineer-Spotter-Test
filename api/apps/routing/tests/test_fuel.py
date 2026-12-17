import pytest

from apps.routing.errors import NoReachableStation
from apps.routing.fuel import choose_stops
from apps.routing.types import Candidate, Station


def candidate(mile, price=3.0, id=None):
    station = Station(
        id=id or int(mile), name="S", address="", city="", state="", price=price, lat=0, lng=0
    )
    return Candidate(station=station, mile=mile)


def test_trip_within_range_needs_no_stop():
    assert choose_stops([candidate(100)], distance=450) == []


def test_gap_longer_than_range_is_an_error():
    with pytest.raises(NoReachableStation):
        choose_stops([candidate(100), candidate(700)], distance=1000)


def test_every_leg_fits_the_tank():
    candidates = [candidate(m) for m in range(50, 2000, 120)]

    stops = choose_stops(candidates, distance=2000)

    miles = [0, *(s.mile for s in stops), 2000]
    assert all(b - a <= 500 for a, b in zip(miles, miles[1:], strict=False))
    assert sum(s.gallons for s in stops) == pytest.approx((2000 - stops[0].mile) / 10)
