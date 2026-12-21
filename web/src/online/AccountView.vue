<script setup>
import { ref } from 'vue'
import { useAuth0 } from '@auth0/auth0-vue'
import { apiFetch } from './api.js'

const auth = useAuth0()
const busy = ref(false)
const msg = ref('')
const confirmText = ref('')

async function exportData() {
  busy.value = true; msg.value = ''
  try {
    const data = await apiFetch('/api/me/export')
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'ridebase-export.json' })
    a.click(); URL.revokeObjectURL(url)
    msg.value = 'Je gegevens zijn gedownload.'
  } catch { msg.value = 'Exporteren is niet gelukt.' } finally { busy.value = false }
}

async function deleteAccount() {
  if (confirmText.value !== 'WISSEN') return
  busy.value = true; msg.value = ''
  try {
    await apiFetch('/api/me', { method: 'DELETE' })
    await auth.logout({ logoutParams: { returnTo: window.location.origin + '/login' } })
  } catch { msg.value = 'Wissen is niet gelukt. Er is niets verwijderd.'; busy.value = false }
}

function logout() {
  auth.logout({ logoutParams: { returnTo: window.location.origin + '/login' } })
}
</script>

<template>
  <section class="account" aria-labelledby="acc-title">
    <h1 id="acc-title">Account</h1>
    <p class="muted">Ridebase bewaart van jou alleen een interne id en je eigen gegevens. Je e-mail en naam blijven bij je inlogdienst.</p>

    <div class="card">
      <h2>Je gegevens</h2>
      <p>Download alles wat Ridebase over jou bewaart, als JSON-bestand.</p>
      <button type="button" class="btn" :disabled="busy" @click="exportData">Gegevens downloaden</button>
    </div>

    <div class="card">
      <h2>Uitloggen</h2>
      <button type="button" class="btn" @click="logout">Uitloggen</button>
    </div>

    <div class="card danger">
      <h2>Account wissen</h2>
      <p>Wist je account en al je gegevens bij Ridebase. Dit kan niet ongedaan gemaakt worden. Je account bij Google, Apple of je e-mail blijft bestaan.</p>
      <label for="confirm">Typ WISSEN om te bevestigen</label>
      <input id="confirm" v-model="confirmText" autocomplete="off" />
      <button type="button" class="btn" :disabled="busy || confirmText !== 'WISSEN'" @click="deleteAccount">Account definitief wissen</button>
    </div>

    <p v-if="msg" role="status">{{ msg }}</p>
  </section>
</template>

<style scoped>
.account { max-width: 38rem; display: grid; gap: 1rem; }
.account .card { display: grid; gap: .6rem; justify-items: start; }
.account input { padding: .5rem .6rem; min-width: 12rem; }
.danger h2 { color: var(--danger, #c0392b); }
</style>
