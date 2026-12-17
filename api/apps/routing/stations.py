import csv
from functools import cache
from pathlib import Path

from django.conf import settings

from .gazetteer import US_CITIES
from .geo import haversine_miles
from .types import Candidate, Mock, Route, Station

MOCKS = [
    Mock(
        "station coordinates",
        "api/apps/routing/stations.py",
        "Only stations in a hand-typed city table get a location, at the city centre.",
    ),
    Mock(
        "stations along route",
        "api/apps/routing/stations.py",
        "Scans every station against every route point. Fine for a few hundred stations.",
    ),
]

CORRIDOR_MILES = 40
US_STATES = {
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID", "IL", "IN",
    "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH",
    "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT",
    "VT", "VA", "WA", "WV", "WI", "WY",
}  # fmt: skip


def csv_path() -> Path:
    return Path(settings.BASE_DIR) / "data" / "fuel-prices-for-be-assessment.csv"


@cache
def load_stations() -> tuple[Station, ...]:
    cheapest: dict[int, Station] = {}
    with csv_path().open(newline="") as f:
        for row in csv.DictReader(f):
            state = row["State"].strip()
            if state not in US_STATES:
                continue
            city = row["City"].strip()
            coords = US_CITIES.get((city.title(), state))
            if coords is None:
                continue
            station = Station(
                id=int(row["OPIS Truckstop ID"]),
                name=row["Truckstop Name"].strip(),
                address=row["Address"].strip(),
                city=city,
                state=state,
                price=float(row["Retail Price"]),
                lat=coords[0],
                lng=coords[1],
            )
            known = cheapest.get(station.id)
            if known is None or station.price < known.price:
                cheapest[station.id] = station
    return tuple(cheapest.values())


def along_route(route: Route, stations: tuple[Station, ...]) -> list[Candidate]:
    found = []
    for s in stations:
        dist, i = min((haversine_miles((s.lat, s.lng), p), i) for i, p in enumerate(route.points))
        if dist <= CORRIDOR_MILES:
            found.append(Candidate(station=s, mile=route.miles[i]))
    return sorted(found, key=lambda c: (c.mile, c.station.price))
