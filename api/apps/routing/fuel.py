from .errors import NoReachableStation
from .types import MAX_RANGE_MILES, MILES_PER_GALLON, Candidate, FuelStop, Mock

MOCKS = [
    Mock(
        "fuel stop choice",
        "api/apps/routing/fuel.py",
        "Drives as far as the tank allows, ignoring price. Not cost-optimal yet.",
    ),
]


def choose_stops(candidates: list[Candidate], distance: float) -> list[FuelStop]:
    """Assumes a full tank at the start; each stop buys enough to reach the next one."""
    picked: list[Candidate] = []
    position = 0.0
    while distance - position > MAX_RANGE_MILES:
        reachable = [c for c in candidates if position < c.mile <= position + MAX_RANGE_MILES]
        if not reachable:
            raise NoReachableStation(
                f"No station within {MAX_RANGE_MILES} miles after mile {position:.0f}."
            )
        farthest = max(c.mile for c in reachable)
        best = min((c for c in reachable if c.mile == farthest), key=lambda c: c.station.price)
        picked.append(best)
        position = best.mile

    ends = [c.mile for c in picked] + [distance]
    return [
        FuelStop(
            station=c.station,
            mile=c.mile,
            gallons=round((end - c.mile) / MILES_PER_GALLON, 2),
        )
        for c, end in zip(picked, ends[1:], strict=True)
    ]
