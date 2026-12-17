import { LoaderCircle, Send } from 'lucide-react'
import { useState } from 'react'
import { CopyButton } from '@/components/copy-button'
import { MockBadge } from '@/components/mock-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { type Endpoint, endpoints } from '@/endpoints'
import { cn } from '@/lib/utils'
import { absoluteUrl, call, type Result, toCurl } from '@/request'

export function Console() {
  const [selected, setSelected] = useState<Endpoint>(endpoints[0])
  const [result, setResult] = useState<Result | null>(null)
  const [pending, setPending] = useState(false)

  async function run(endpoint: Endpoint) {
    setSelected(endpoint)
    setPending(true)
    setResult(await call(endpoint))
    setPending(false)
  }

  return (
    <div className="grid gap-4 p-6 md:grid-cols-[300px_1fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Endpoints</CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-1">
            <MockBadge label="mock" /> runs on mocked stages. See PROBLEMS.md.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          {endpoints.map((e) => (
            <Button
              key={e.id}
              variant={e.id === selected.id ? 'secondary' : 'ghost'}
              aria-pressed={e.id === selected.id}
              className="h-auto flex-col items-start gap-1 py-2 text-left whitespace-normal aria-pressed:ring-1 aria-pressed:ring-ring/40"
              title={e.description}
              onClick={() => run(e)}
            >
              <span className="flex flex-wrap items-center gap-2">
                <MethodBadge method={e.method} />
                {e.label}
                {e.mock && <MockBadge label="mock" />}
              </span>
              <code className="text-xs break-all text-muted-foreground">{e.path}</code>
            </Button>
          ))}
        </CardContent>
      </Card>

      <div className="flex min-w-0 flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MethodBadge method={selected.method} />
              <code className="truncate text-sm">{selected.path}</code>
              <CopyButton text={absoluteUrl(selected)} label="Copy URL" />
              {selected.mock && <MockBadge label="mock" />}
            </CardTitle>
            <CardDescription className="line-clamp-3 h-[4.5rem]" title={selected.description}>
              {selected.description}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Json
              value={selected.body ?? 'No request body'}
              copyLabel={selected.body === undefined ? undefined : 'Copy request body'}
              className={cn('h-24', selected.body === undefined && 'text-muted-foreground')}
            />
            <div className="flex gap-2">
              <Button onClick={() => run(selected)} disabled={pending}>
                {pending ? <LoaderCircle className="animate-spin" /> : <Send />}
                Send
              </Button>
              <CopyButton text={toCurl(selected)} label="Copy as cURL" showLabel />
            </div>
          </CardContent>
        </Card>
        {result ? (
          <div
            data-response
            aria-busy={pending}
            className={cn(
              'transition-opacity duration-200',
              pending && 'opacity-50 delay-150',
            )}
          >
            <ResultView result={result} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Pick an endpoint to send a request.</p>
        )}
      </div>
    </div>
  )
}

function MethodBadge({ method }: { method: Endpoint['method'] }) {
  return <Badge variant={method === 'GET' ? 'secondary' : 'default'}>{method}</Badge>
}

type JsonProps = { value: unknown; copyLabel?: string; className?: string }

function Json({ value, copyLabel, className }: JsonProps) {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2)
  return (
    <div className="relative">
      <pre className={cn('overflow-auto rounded-md bg-muted p-3 font-mono text-xs', className)}>
        {text}
      </pre>
      {copyLabel && (
        <CopyButton text={text} label={copyLabel} className="absolute top-1.5 right-1.5" />
      )}
    </div>
  )
}

function ResultView({ result }: { result: Result }) {
  const stages = mockedStages(result.body)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Badge variant={result.kind === 'ok' ? 'success' : 'destructive'}>
            {result.status ?? 'Network error'}
          </Badge>
          {result.ms !== undefined && (
            <span className="text-sm font-normal text-muted-foreground">{result.ms} ms</span>
          )}
          {result.kind === 'error' && (
            <span className="text-sm font-normal text-destructive">{result.message}</span>
          )}
        </CardTitle>
        {stages.length > 0 && (
          <CardDescription className="flex flex-wrap items-center gap-1.5">
            Mocked in this response:
            {stages.map((s) => (
              <MockBadge key={s} label={`${s} (mock)`} />
            ))}
          </CardDescription>
        )}
      </CardHeader>
      {result.body !== undefined && (
        <CardContent>
          <Json value={result.body} copyLabel="Copy response" className="max-h-[60vh]" />
        </CardContent>
      )}
    </Card>
  )
}

function mockedStages(body: unknown): string[] {
  if (typeof body !== 'object' || body === null || !('mocked' in body)) return []
  return (body.mocked as { stage: string }[]).map((m) => m.stage)
}
