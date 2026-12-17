import hashlib

from django.core.cache import cache

from . import fuel, maps, stations
from .types import RoutePlan

MOCKS = [*maps.MOCKS, *stations.MOCKS, *fuel.MOCKS]
CACHE_SECONDS = 60 * 60


def plan_route(start: str, finish: str) -> tuple[RoutePlan, dict]:
    normalized = f"{start.strip().lower()}|{finish.strip().lower()}"
    key = "route:" + hashlib.sha256(normalized.encode()).hexdigest()
    if (plan := cache.get(key)) is not None:
        return plan, {"cached": True, "map_api_calls": 0}

    origin = maps.geocode(start)
    destination = maps.geocode(finish)
    route = maps.route(origin, destination)
    candidates = stations.along_route(route, stations.load_stations())
    stops = fuel.choose_stops(candidates, route.distance_miles)

    plan = RoutePlan(start=origin, finish=destination, route=route, fuel_stops=stops)
    cache.set(key, plan, CACHE_SECONDS)
    return plan, {"cached": False, "map_api_calls": 3}
