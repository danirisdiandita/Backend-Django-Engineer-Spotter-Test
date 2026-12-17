import { LoaderCircle, Route } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { MockBadge } from '@/components/mock-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { type PlanResult, planRoute } from '@/plan'
import { RouteMap } from '@/RouteMap'

const SAMPLES: [string, string][] = [
  ['Los Angeles, CA', 'Chicago, IL'],
  ['New York, NY', 'Miami, FL'],
  ['Seattle, WA', 'Boston, MA'],
  ['Houston, TX', 'Denver, CO'],
  ['Toronto, ON', 'Chicago, IL'],
]

type Shown = Extract<PlanResult, { kind: 'ok' }>

const money = (n: number) => `$${n.toFixed(2)}`

export function Planner() {
  const [start, setStart] = useState(SAMPLES[0][0])
  const [finish, setFinish] = useState(SAMPLES[0][1])
  const [shown, setShown] = useState<Shown | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(a: string, b: string) {
    setStart(a)
    setFinish(b)
    setPending(true)
    const result = await planRoute(a, b)
    setPending(false)
    if (result.kind === 'ok') {
      setShown(result)
      setError(null)
    } else {
      setError(result.message)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    run(start, finish)
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-6">
      <Card>
        <CardHeader>
          <CardTitle>Plan a trip</CardTitle>
          <CardDescription role="status" className={cn(error && 'text-destructive')}>
            {error
              ? `${error}${shown ? ' Showing the previous plan.' : ''}`
              : 'Two US cities as "City, ST". 500 mile tank, 10 mpg, starts full.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
            <div className="grid min-w-48 flex-1 gap-1.5">
              <Label htmlFor="start">Start</Label>
              <Input id="start" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="grid min-w-48 flex-1 gap-1.5">
              <Label htmlFor="finish">Finish</Label>
              <Input id="finish" value={finish} onChange={(e) => setFinish(e.target.value)} />
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? <LoaderCircle className="animate-spin" /> : <Route />}
              Plan route
            </Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map(([a, b]) => (
              <Button key={a + b} variant="outline" size="sm" onClick={() => run(a, b)}>
                {a.split(',')[0]} to {b.split(',')[0]}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {shown && (
        <div
          aria-busy={pending}
          className={cn(
            'flex flex-col gap-4 transition-opacity duration-200',
            error && 'opacity-50',
            pending && 'opacity-50 delay-150',
          )}
        >
          <PlanView shown={shown} />
        </div>
      )}
    </div>
  )
}

function PlanView({ shown }: { shown: Shown }) {
  const { plan, ms } = shown
  const stats: [string, string][] = [
    ['Distance', `${plan.route.distance_miles.toLocaleString()} mi`],
    ['Drive time', `${plan.route.duration_hours} h`],
    ['Fuel stops', String(plan.summary.stops)],
    ['Fuel bought', `${plan.summary.total_gallons} gal`],
    ['Total fuel cost', money(plan.summary.total_cost)],
    [
      'Map API calls',
      `${plan.meta.map_api_calls}${plan.meta.cached ? ' (cached)' : ''} in ${ms} ms`,
    ],
  ]
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {plan.mocked.map((m) => (
          <MockBadge key={m.stage} label={`${m.stage} (mock)`} note={m.note} file={m.file} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {stats.map(([label, value]) => (
          <Card key={label} size="sm">
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-lg">{value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <Card className="overflow-hidden p-0">
        <RouteMap plan={plan} />
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Fuel stops</CardTitle>
          <CardDescription>
            Each stop buys enough fuel to reach the next one.{' '}
            <a className="underline" href={plan.map_url} target="_blank" rel="noreferrer">
              Open the API's map page
            </a>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Station</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Mile</TableHead>
                <TableHead className="text-right">Price/gal</TableHead>
                <TableHead className="text-right">Gallons</TableHead>
                <TableHead className="text-right">Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plan.fuel_stops.map((s, i) => (
                <TableRow key={s.station_id}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-muted-foreground">{s.address}</div>
                  </TableCell>
                  <TableCell>
                    {s.city}, {s.state}
                  </TableCell>
                  <TableCell className="text-right">{s.mile}</TableCell>
                  <TableCell className="text-right">${s.price_per_gallon.toFixed(3)}</TableCell>
                  <TableCell className="text-right">{s.gallons}</TableCell>
                  <TableCell className="text-right">{money(s.cost)}</TableCell>
                </TableRow>
              ))}
              {plan.fuel_stops.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground">
                    Within one tank. No stops needed.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={5}>Total (starts with a full tank, mock assumption)</TableCell>
                <TableCell className="text-right">{plan.summary.total_gallons}</TableCell>
                <TableCell className="text-right">{money(plan.summary.total_cost)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
