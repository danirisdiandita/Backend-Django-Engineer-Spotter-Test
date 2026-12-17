# Problem: fuel-optimal route planner

The Spotter Backend Django Engineer take-home. The brief is copied below, then notes on the data and the open questions.

## Assignment

Build an API that takes inputs of start and finish location both within the USA.

Return a map of the route along with optimal location to fuel up along the route. Optimal mostly means cost effective based on fuel prices.

Assume the vehicle has a maximum range of 500 miles so multiple fuel ups might need to be displayed on the route.

Also return the total money spent on fuel assuming the vehicle achieves 10 miles per gallon.

Use the attached file for a list of fuel prices (`api/data/fuel-prices-for-be-assessment.csv`).

Find a free API yourself for the map and routing.

## Requirements

- Build the app in latest stable Django.
- Send the results within 3 days of receiving the exercise.
- The API should return results quickly. The quicker the better.
- The API shouldn't need to call the free map/routing API too much. One call is ideal, two or three is acceptable.
- Make a Loom (5 minutes max) that uses Postman or a similar tool to demo the API and gives a quick overview of the code.
- Share the GitHub code.

## What the fuel price data looks like

Columns: `OPIS Truckstop ID, Truckstop Name, Address, City, State, Rack ID, Retail Price`.

- 8,151 rows. Prices range from $2.687 to $6.399 per gallon.
- **No coordinates.** Each row has a highway-exit address, a city and a state. Every station has to be placed on a map before it can be matched to a route. Geocoding 8,151 rows per request would break the call budget, so this must happen once, offline, and be stored with the app.
- 3,898 unique city and state pairs. Geocoding by city centroid is far smaller than geocoding by station address. It is less precise, which matters when deciding whether a station is "on" the route.
- 620 rows are in Canada (`ON`, `AB`, `BC`, `MB`, `SK`, `YT`, `QC`, `NS`, `NB`). The brief is USA only, so drop them.
- 1,413 rows repeat an `OPIS Truckstop ID`. 597 of those IDs list more than one price. Pick one rule, such as the lowest price per ID, and document it.

## Open questions

- **Starting fuel.** Does the truck start with a full tank, or is the first fill-up at the start counted in the total cost? The mock assumes a full tank at the start, so the first 500 miles cost nothing.
- **How much to buy at each stop.** Fill the tank every time, or buy only enough to reach the next cheaper station? The second is cheaper and is the usual greedy answer for this problem.
- **"On the route".** How far off the route line can a station be and still count? This is a distance threshold to pick and state.
- **"A map".** GeoJSON geometry for a client to draw, a static image URL, or an HTML page? The mock returns a GeoJSON `LineString`.
- **Which routing API.** Candidates are OpenRouteService (free key, returns geometry and distance in one call) and OSRM (no key, public demo server). Geocoding start and finish may add one or two calls, so the budget is one route call plus up to two geocode calls.

## Mock tracker

The whole flow runs end to end. These stages are still stand-ins. Each one is listed in the API response under `mocked` and shows as a "(mock)" badge in the dashboard. When you replace one, delete its `Mock(...)` entry in the file named, and the badge disappears.

| Stage | File | Mock today | Real version |
| --- | --- | --- | --- |
| Station coordinates | `api/apps/routing/stations.py` | Only stations in ~100 hand-typed cities get a location, at the city centre. 614 of about 6,600 US stations. | One-off script that geocodes every US station, saved to a file loaded at startup. |
| Geocoding | `api/apps/routing/maps.py` | Looks up the same city table. Only exact "City, ST" works. | One call per location to a free geocoder. |
| Routing | `api/apps/routing/maps.py` | Shortest chain of table cities with hops of 300 miles or less, no roads. | One call to OpenRouteService or OSRM for road geometry and distance. |
| Stations along route | `api/apps/routing/stations.py` | Checks every station against every route point. 36 to 133 ms per plan. | Spatial index or bounding box prefilter so it stays fast with all stations. |
| Fuel stop choice | `api/apps/routing/fuel.py` | Drives as far as the tank allows and ignores price. | Cheapest plan: buy only enough to reach a cheaper station, fill up when none is in range. |

Already real: CSV loading, dropping Canada, keeping the cheapest price per duplicate station ID, the request validation, error responses, the 1 hour response cache, the cost maths, the HTML map page, the Postman collection and the dashboard.

## Submission checklist

- [x] `POST /api/route/` returns route geometry, fuel stops and total cost.
- [x] `map_url` opens an HTML map of the route and stops (`GET /api/route/map/`).
- [x] Postman collection at `postman/spotter-fuel-route.postman_collection.json` with tests.
- [x] Errors: unknown city, outside USA, missing field, no station in range.
- [x] Repeat requests are cached and make no map API calls.
- [ ] Replace every mock in the tracker above.
- [ ] Record the Loom (5 minutes max).
- [ ] Push to GitHub and send both links.
