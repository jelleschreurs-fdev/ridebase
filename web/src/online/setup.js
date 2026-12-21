// Wordt alleen geladen in een online-build (dynamische import in main.js); de lokale app bevat dit niet.
import { createAuth0 } from '@auth0/auth0-vue'
import { onlineConfig } from './config.js'
import { configureApi } from './api.js'
import LoginView from './LoginView.vue'
import AccountView from './AccountView.vue'

export function installOnline(app, router) {
  const cfg = onlineConfig()
  const auth0 = createAuth0({
    domain: cfg.domain,
    clientId: cfg.clientId,
    authorizationParams: { redirect_uri: window.location.origin + '/login', audience: cfg.audience },
    // tokens blijven in het geheugen (standaard); herladen gaat via refresh tokens met rotatie
    cacheLocation: 'memory',
    useRefreshTokens: true,
    useRefreshTokensFallback: false,
  })
  app.use(auth0)
  configureApi(cfg.api, () => auth0.getAccessTokenSilently())

  router.addRoute({ path: '/login', name: 'login', component: LoginView, meta: { label: 'Inloggen', public: true } })
  router.addRoute({ path: '/account', name: 'account', component: AccountView, meta: { label: 'Account' } })

  // alles behalve /login vraagt een geldige sessie
  router.beforeEach(async to => {
    if (to.meta?.public) return true
    await waitUntilLoaded(auth0)
    if (auth0.isAuthenticated.value) return true
    return { name: 'login', query: to.fullPath !== '/' ? { next: to.fullPath } : {} }
  })
  return auth0
}

function waitUntilLoaded(auth0) {
  if (!auth0.isLoading.value) return Promise.resolve()
  return new Promise(resolve => {
    const t = setInterval(() => { if (!auth0.isLoading.value) { clearInterval(t); resolve() } }, 25)
  })
}
