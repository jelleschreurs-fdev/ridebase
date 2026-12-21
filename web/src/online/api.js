// Verzoeken naar de Ridebase-server met het Auth0-toegangstoken. Het token komt nooit in localStorage, logs of URL's.
let base = ''
let getToken = null

export function configureApi(apiBase, tokenFn) {
  base = apiBase
  getToken = tokenFn
}

export async function apiFetch(path, { method = 'GET', body } = {}) {
  if (!getToken) throw new Error('Online-API is niet ingesteld.')
  if (!path.startsWith('/api/')) throw new Error('Ongeldig pad.')
  const token = await getToken()
  const res = await fetch(base + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.detail || `Fout ${res.status}`)
  return data
}
