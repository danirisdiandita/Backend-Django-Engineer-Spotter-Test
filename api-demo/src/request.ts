import type { Endpoint } from './endpoints'

export type Result =
  | { kind: 'ok'; status: number; ms: number; body: unknown }
  | { kind: 'error'; message: string; status?: number; ms?: number; body?: unknown }

export async function call(endpoint: Endpoint): Promise<Result> {
  const started = performance.now()
  try {
    const res = await fetch(endpoint.path, {
      method: endpoint.method,
      headers: endpoint.body ? { 'Content-Type': 'application/json' } : undefined,
      body: endpoint.body ? JSON.stringify(endpoint.body) : undefined,
    })
    const ms = Math.round(performance.now() - started)
    const text = await res.text()
    const body = parse(text)
    return res.ok
      ? { kind: 'ok', status: res.status, ms, body }
      : { kind: 'error', message: res.statusText || 'Request failed', status: res.status, ms, body }
  } catch (err) {
    return { kind: 'error', message: err instanceof Error ? err.message : String(err) }
  }
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
