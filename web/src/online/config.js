// Instellingen van de online-modus (ADR 0009). Komen uit web/.env.online (niet in git) of de build-omgeving.
// Geen standaardwaarden: ontbreekt er een, dan stopt de app met een duidelijke melding.
export const ONLINE = import.meta.env.VITE_RIDEBASE_ONLINE === '1'

const KEYS = ['VITE_AUTH0_DOMAIN', 'VITE_AUTH0_CLIENT_ID', 'VITE_AUTH0_AUDIENCE', 'VITE_RIDEBASE_API']

export function onlineConfig(env = import.meta.env) {
  const missing = KEYS.filter(k => !env[k])
  if (missing.length) throw new Error('Online-modus: ontbrekende instellingen: ' + missing.join(', '))
  const api = String(env.VITE_RIDEBASE_API).replace(/\/+$/, '')
  if (!/^https:\/\//.test(api) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(api)) {
    throw new Error('Online-modus: VITE_RIDEBASE_API moet https zijn (http alleen voor localhost).')
  }
  return {
    domain: String(env.VITE_AUTH0_DOMAIN).replace(/^https:\/\//, '').replace(/\/+$/, ''),
    clientId: env.VITE_AUTH0_CLIENT_ID,
    audience: env.VITE_AUTH0_AUDIENCE,
    api,
  }
}

// Auth0-verbindingen per knop. 'email' is passwordless (code of link, zoals ingesteld in Auth0).
export const CONNECTIONS = [
  { id: 'google-oauth2', label: 'Doorgaan met Google' },
  { id: 'apple', label: 'Doorgaan met Apple' },
  { id: 'email', label: 'Doorgaan met e-mail' },
]
