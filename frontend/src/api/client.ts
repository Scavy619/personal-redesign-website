function getCookie(name: string): string {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : ''
}

let csrfReady: Promise<void> | null = null

function ensureCsrf(): Promise<void> {
  if (!csrfReady) {
    csrfReady = fetch('/api/csrf/', { credentials: 'same-origin' }).then(() => undefined)
  }
  return csrfReady
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { credentials: 'same-origin' })
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`)
  return res.json()
}

async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  await ensureCsrf()
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': getCookie('csrftoken'),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}`)
  return res.json()
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return send<T>('POST', path, body)
}

export function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return send<T>('PATCH', path, body)
}
