import pytest
from django.core.cache import cache
from django.urls import reverse

URL = reverse("route")
LA_CHICAGO = {"start": "Los Angeles, CA", "finish": "Chicago, IL"}


@pytest.fixture(autouse=True)
def empty_cache():
    cache.clear()


def post(client, body):
    return client.post(URL, body, content_type="application/json")


def test_plan_totals_match_the_stops(client):
    plan = post(client, LA_CHICAGO).json()

    stops = plan["fuel_stops"]
    assert stops
    assert plan["summary"]["stops"] == len(stops)
    assert plan["summary"]["total_cost"] == pytest.approx(sum(s["cost"] for s in stops), abs=0.01)
    for s in stops:
        assert s["cost"] == pytest.approx(s["price_per_gallon"] * s["gallons"], abs=0.01)


@pytest.mark.parametrize(
    "start, finish",
    [
        ("Los Angeles, CA", "Chicago, IL"),
        ("New York, NY", "Miami, FL"),
        ("Seattle, WA", "Boston, MA"),
        ("Houston, TX", "Denver, CO"),
    ],
)
def test_no_leg_is_longer_than_the_tank_range(client, start, finish):
    plan = post(client, {"start": start, "finish": finish}).json()

    miles = [0, *(s["mile"] for s in plan["fuel_stops"]), plan["route"]["distance_miles"]]
    legs = [b - a for a, b in zip(miles, miles[1:], strict=False)]
    assert max(legs) <= plan["summary"]["max_range_miles"]


def test_fuel_bought_covers_the_distance_after_the_first_tank(client):
    plan = post(client, LA_CHICAGO).json()

    first_stop = plan["fuel_stops"][0]["mile"]
    driven_on_bought_fuel = plan["route"]["distance_miles"] - first_stop
    assert plan["summary"]["total_gallons"] == pytest.approx(driven_on_bought_fuel / 10, abs=0.05)


def test_short_trip_needs_no_stops(client):
    plan = post(client, {"start": "Dallas, TX", "finish": "Fort Worth, TX"}).json()

    assert plan["fuel_stops"] == []
    assert plan["summary"]["total_cost"] == 0


def test_repeat_request_is_served_from_cache(client):
    first = post(client, LA_CHICAGO).json()
    second = post(client, LA_CHICAGO).json()

    assert first["meta"] == {"cached": False, "map_api_calls": 3}
    assert second["meta"] == {"cached": True, "map_api_calls": 0}
    assert second["summary"] == first["summary"]


def test_response_lists_mocked_stages(client):
    plan = post(client, LA_CHICAGO).json()

    assert {m["stage"] for m in plan["mocked"]} >= {"geocoding", "routing", "fuel stop choice"}


def test_map_url_renders_a_leaflet_page(client):
    map_url = post(client, LA_CHICAGO).json()["map_url"]

    page = client.get(map_url)
    assert page.status_code == 200
    assert page["Content-Type"].startswith("text/html")
    assert b"leaflet" in page.content
    assert b"Chicago, IL" in page.content


@pytest.mark.parametrize(
    "body, status, error",
    [
        ({"start": "Atlantis, ZZ", "finish": "Chicago, IL"}, 422, "location_not_found"),
        ({"start": "Toronto, ON", "finish": "Chicago, IL"}, 422, "outside_usa"),
    ],
)
def test_bad_locations_are_explained(client, body, status, error):
    response = post(client, body)

    assert response.status_code == status
    assert response.json()["error"] == error


@pytest.mark.parametrize("body", [{}, {"start": "Chicago, IL"}, {"start": "", "finish": "Denver"}])
def test_missing_locations_are_rejected(client, body):
    assert post(client, body).status_code == 400
