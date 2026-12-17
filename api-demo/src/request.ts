import type { Endpoint } from './endpoints'

export type Result =
  | { kind: 'ok'; status: number; ms: number; body: unknown }
  | { kind: 'error'; message: string; status?: number; ms?: number; body?: unknown }

function requestInit(endpoint: Endpoint) {
  return endpoint.body === undefined
    ? { method: endpoint.method, headers: {} as Record<string, string>, body: undefined }
    : {
        method: endpoint.method,
        headers: { 'Content-Type': 'application/json' } as Record<string, string>,
        body: JSON.stringify(endpoint.body),
      }
}

export function absoluteUrl(endpoint: Endpoint): string {
  return new URL(endpoint.path, window.location.origin).href
}

export function toCurl(endpoint: Endpoint): string {
  const { method, headers, body } = requestInit(endpoint)
  const quote = (s: string) => `'${s.replaceAll("'", "'\\''")}'`
  return [
    `curl -X ${method} ${quote(absoluteUrl(endpoint))}`,
    ...Object.entries(headers).map(([k, v]) => `-H ${quote(`${k}: ${v}`)}`),
    ...(body === undefined ? [] : [`-d ${quote(body)}`]),
  ].join(' \\\n  ')
}

export async function call(endpoint: Endpoint): Promise<Result> {
  const started = performance.now()
  try {
    const res = await fetch(endpoint.path, requestInit(endpoint))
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
