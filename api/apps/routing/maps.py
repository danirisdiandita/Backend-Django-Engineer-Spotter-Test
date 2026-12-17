"""The map/routing provider boundary. Every function here stands for one paid-for API call."""

import heapq

from .errors import LocationNotFound, NoRouteFound, OutsideUSA
from .gazetteer import FOREIGN_CITIES, US_CITIES
from .geo import haversine_miles
from .types import LatLng, Location, Mock, Route

MOCKS = [
    Mock("geocoding", "api/apps/routing/maps.py", "Looks up a hand-typed city table, no API call."),
    Mock(
        "routing",
        "api/apps/routing/maps.py",
        "Hops between cities in the hand-typed table, no road data, no API call.",
    ),
]

ROAD_FACTOR = 1.05
AVERAGE_MPH = 55
STEP_MILES = 5
HOP_MILES = 300


def geocode(query: str) -> Location:
    key = _parse_city_state(query)
    if key in FOREIGN_CITIES:
        raise OutsideUSA(f"{query!r} is outside the USA.")
    if key not in US_CITIES:
        raise LocationNotFound(f"Could not find {query!r}. Use 'City, ST', e.g. 'Denver, CO'.")
    lat, lng = US_CITIES[key]
    return Location(query=query, label=f"{key[0]}, {key[1]}", lat=lat, lng=lng)


def route(start: Location, finish: Location) -> Route:
    waypoints = _city_hops((start.lat, start.lng), (finish.lat, finish.lng))
    points = [waypoints[0]]
    for a, b in zip(waypoints, waypoints[1:], strict=False):
        steps = max(1, round(haversine_miles(a, b) / STEP_MILES))
        points += [
            (a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps)
            for i in range(1, steps + 1)
        ]
    miles = [0.0]
    for p, q in zip(points, points[1:], strict=False):
        miles.append(miles[-1] + haversine_miles(p, q) * ROAD_FACTOR)
    distance = round(miles[-1], 1)
    return Route(
        distance_miles=distance,
        duration_hours=round(distance / AVERAGE_MPH, 1),
        points=[(round(lat, 5), round(lng, 5)) for lat, lng in points],
        miles=[round(m, 1) for m in miles],
    )


def _city_hops(a: LatLng, b: LatLng) -> list[LatLng]:
    """Shortest chain of gazetteer cities, each hop at most HOP_MILES, from a to b."""
    nodes = [a, b, *US_CITIES.values()]
    dist = {0: 0.0}
    prev: dict[int, int] = {}
    queue = [(0.0, 0)]
    while queue:
        d, i = heapq.heappop(queue)
        if i == 1:
            break
        if d > dist[i]:
            continue
        for j, node in enumerate(nodes):
            hop = haversine_miles(nodes[i], node)
            if j != i and hop <= HOP_MILES and d + hop < dist.get(j, float("inf")):
                dist[j] = d + hop
                prev[j] = i
                heapq.heappush(queue, (d + hop, j))
    if 1 not in prev:
        raise NoRouteFound("No route found between these locations.")
    path = [1]
    while path[-1] != 0:
        path.append(prev[path[-1]])
    return [nodes[i] for i in reversed(path)]


def _parse_city_state(query: str) -> tuple[str, str]:
    city, _, state = query.partition(",")
    return city.strip().title(), state.strip().upper()
