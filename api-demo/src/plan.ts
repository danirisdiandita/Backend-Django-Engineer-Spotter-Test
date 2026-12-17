export type Location = { query: string; label: string; lat: number; lng: number }

export type FuelStop = {
  station_id: number
  name: string
  address: string
  city: string
  state: string
  lat: number
  lng: number
  price_per_gallon: number
  mile: number
  gallons: number
  cost: number
}

export type Plan = {
  start: Location
  finish: Location
  route: {
    distance_miles: number
    duration_hours: number
    geometry: { type: 'LineString'; coordinates: [number, number][] }
  }
  fuel_stops: FuelStop[]
  summary: {
    total_gallons: number
    total_cost: number
    stops: number
    miles_per_gallon: number
    max_range_miles: number
  }
  map_url: string
  meta: { cached: boolean; map_api_calls: number }
  mocked: { stage: string; file: string; note: string }[]
}

export type PlanResult =
  | { kind: 'ok'; plan: Plan; ms: number }
  | { kind: 'error'; message: string }

export async function planRoute(start: string, finish: string): Promise<PlanResult> {
  const started = performance.now()
  try {
    const res = await fetch('/api/route/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ start, finish }),
    })
    const body = await res.json()
    const ms = Math.round(performance.now() - started)
    if (res.ok) return { kind: 'ok', plan: body as Plan, ms }
    return { kind: 'error', message: body.detail ?? JSON.stringify(body) }
  } catch (err) {
    return { kind: 'error', message: err instanceof Error ? err.message : String(err) }
  }
}
