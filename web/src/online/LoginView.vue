<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth0 } from '@auth0/auth0-vue'
import { CONNECTIONS } from './config.js'

const auth = useAuth0()
const route = useRoute()
const router = useRouter()
// alleen interne paden als bestemming na het inloggen (geen open redirect)
const next = computed(() => {
  const n = String(route.query.next || '/')
  return n.startsWith('/') && !n.startsWith('//') ? n : '/'
})

async function go(connection) {
  await auth.loginWithRedirect({ authorizationParams: { connection }, appState: { next: next.value } })
}

// terug van Auth0: de SDK verwerkt de code; daarna naar de gevraagde pagina
watch(() => [auth.isLoading.value, auth.isAuthenticated.value], ([loading, ok]) => {
  if (!loading && ok) {
    const target = auth.appState?.value?.next
    router.replace(typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') ? target : '/')
  }
}, { immediate: true })
</script>

<template>
  <section class="login" aria-labelledby="login-title">
    <h1 id="login-title">Inloggen bij Ridebase</h1>
    <p class="muted">Ridebase bewaart geen wachtwoord. Je logt in via Google, Apple of een code per e-mail.</p>
    <p v-if="auth.isLoading.value" role="status">Even geduld…</p>
    <template v-else>
      <p v-if="auth.error.value" class="err" role="alert">Inloggen is niet gelukt. Probeer opnieuw.</p>
      <div class="login-buttons">
        <button v-for="c in CONNECTIONS" :key="c.id" type="button" class="btn" @click="go(c.id)">{{ c.label }}</button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.login { max-width: 26rem; margin: 3rem auto; display: grid; gap: 1rem; }
.login-buttons { display: grid; gap: .6rem; }
.login-buttons .btn { justify-content: center; min-height: 2.75rem; }
.err { color: var(--danger, #c0392b); }
</style>
