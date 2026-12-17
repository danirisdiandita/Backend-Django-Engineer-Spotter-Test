export type Endpoint = {
  id: string
  label: string
  description: string
  method: 'GET' | 'POST'
  path: string
  body?: unknown
  mock: boolean
}

export const endpoints: Endpoint[] = [
  {
    id: 'health',
    label: 'Health check',
    description: 'Liveness check. Returns {"status": "ok"} when the Django API is up.',
    method: 'GET',
    path: '/api/health/',
    mock: false,
  },
  {
    id: 'route',
    label: 'Plan route',
    description:
      'Plans a truck trip between two US cities: route line, fuel stops with price, gallons and cost, total fuel cost (10 mpg, 500 mile tank, starts full), map link and map API call count. Send twice to see the cache answer with 0 calls.',
    method: 'POST',
    path: '/api/route/',
    body: { start: 'Los Angeles, CA', finish: 'Chicago, IL' },
    mock: true,
  },
  {
    id: 'route-unknown',
    label: 'Plan route: unknown city',
    description:
      'Sends a city the geocoder does not know. Expect 422 with error "location_not_found".',
    method: 'POST',
    path: '/api/route/',
    body: { start: 'Atlantis, ZZ', finish: 'Chicago, IL' },
    mock: true,
  },
  {
    id: 'route-outside-usa',
    label: 'Plan route: outside USA',
    description:
      'Sends a Canadian city. The brief is USA only, so expect 422 with error "outside_usa".',
    method: 'POST',
    path: '/api/route/',
    body: { start: 'Toronto, ON', finish: 'Chicago, IL' },
    mock: true,
  },
  {
    id: 'route-map',
    label: 'Route map (HTML)',
    description:
      'Returns an HTML page with the route and fuel stops drawn on a Leaflet map. Open it in a new tab to see it rendered. Reuses the cached plan.',
    method: 'GET',
    path: '/api/route/map/?start=Los+Angeles,+CA&finish=Chicago,+IL',
    mock: true,
  },
]
