from dataclasses import dataclass

MAX_RANGE_MILES = 500
MILES_PER_GALLON = 10

LatLng = tuple[float, float]


@dataclass(frozen=True)
class Mock:
    stage: str
    file: str
    note: str


@dataclass(frozen=True)
class Location:
    query: str
    label: str
    lat: float
    lng: float


@dataclass(frozen=True)
class Station:
    id: int
    name: str
    address: str
    city: str
    state: str
    price: float
    lat: float
    lng: float


@dataclass(frozen=True)
class Route:
    distance_miles: float
    duration_hours: float
    points: list[LatLng]
    miles: list[float]


@dataclass(frozen=True)
class Candidate:
    station: Station
    mile: float


@dataclass(frozen=True)
class FuelStop:
    station: Station
    mile: float
    gallons: float

    @property
    def cost(self) -> float:
        return round(self.station.price * self.gallons, 2)

    def to_dict(self) -> dict:
        s = self.station
        return {
            "station_id": s.id,
            "name": s.name,
            "address": s.address,
            "city": s.city,
            "state": s.state,
            "lat": s.lat,
            "lng": s.lng,
            "price_per_gallon": s.price,
            "mile": self.mile,
            "gallons": self.gallons,
            "cost": self.cost,
        }


@dataclass(frozen=True)
class RoutePlan:
    start: Location
    finish: Location
    route: Route
    fuel_stops: list[FuelStop]

    def to_dict(self) -> dict:
        return {
            "start": vars(self.start),
            "finish": vars(self.finish),
            "route": {
                "distance_miles": self.route.distance_miles,
                "duration_hours": self.route.duration_hours,
                "geometry": {
                    "type": "LineString",
                    "coordinates": [[lng, lat] for lat, lng in self.route.points],
                },
            },
            "fuel_stops": [s.to_dict() for s in self.fuel_stops],
            "summary": {
                "total_gallons": round(sum(s.gallons for s in self.fuel_stops), 2),
                "total_cost": round(sum(s.cost for s in self.fuel_stops), 2),
                "stops": len(self.fuel_stops),
                "miles_per_gallon": MILES_PER_GALLON,
                "max_range_miles": MAX_RANGE_MILES,
            },
        }
