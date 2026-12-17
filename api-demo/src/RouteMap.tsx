import 'leaflet/dist/leaflet.css'
import { latLngBounds } from 'leaflet'
import { useEffect, useMemo } from 'react'
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import type { Plan } from '@/plan'

const FIT = { padding: [40, 40] as [number, number] }

export function RouteMap({ plan }: { plan: Plan }) {
  const line = useMemo(
    () => plan.route.geometry.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]),
    [plan],
  )
  return (
    <MapContainer bounds={latLngBounds(line)} boundsOptions={FIT} className="h-[420px] w-full">
      <FitRoute line={line} />
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Polyline positions={line} pathOptions={{ color: '#2f6fed', weight: 5 }} />
      {[plan.start, plan.finish].map((p, i) => (
        <CircleMarker
          key={p.label + i}
          center={[p.lat, p.lng]}
          radius={9}
          pathOptions={{ color: '#111827', fillColor: i ? '#111827' : '#fff', fillOpacity: 1 }}
        >
          <Popup>
            {i ? 'Finish' : 'Start'}: {p.label}
          </Popup>
        </CircleMarker>
      ))}
      {plan.fuel_stops.map((s, i) => (
        <CircleMarker
          key={s.station_id}
          center={[s.lat, s.lng]}
          radius={8}
          pathOptions={{ color: '#c2410c', fillColor: '#fb923c', fillOpacity: 1 }}
        >
          <Popup>
            #{i + 1} {s.name}
            <br />
            {s.city}, {s.state} at mile {s.mile}
            <br />${s.price_per_gallon.toFixed(3)}/gal, {s.gallons} gal, ${s.cost.toFixed(2)}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  )
}

function FitRoute({ line }: { line: [number, number][] }) {
  const map = useMap()
  useEffect(() => {
    map.flyToBounds(latLngBounds(line), { ...FIT, duration: 0.6 })
  }, [map, line])
  return null
}
