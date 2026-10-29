<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { store, api, post, load, toast } from '../store.js'

const dlg = ref(null), csvIn = ref(null), mfaIn = ref(null)
const tab = ref('key'), mfaStep = ref(false), err = ref(''), busy = ref(false)
const f = reactive({ pkey: '', email: '', pw: '', mfa: '', mwemail: '', mwpw: '' })
const OK = { key: 'Key opslaan', login: 'Inloggen', csv: 'CSV gebruiken', mw: 'Koppelen met MyWhoosh' }
const TABS = [['key', 'Lezen'], ['login', 'Uploaden'], ['csv', 'Zonder login (CSV)'], ['mw', 'MyWhoosh']]
const hasKey = computed(() => store.plan?.status?.has_personal_key)

watch(() => store.dialog, d => {
  if (d?.kind !== 'connect') { if (dlg.value?.open) dlg.value.close(); return }
  err.value = ''
  tab.value = d.tab || (!hasKey.value ? 'key' : !store.plan?.can_upload ? 'login' : 'key')
  if (!dlg.value.open) dlg.value.showModal()
})
function closed () { if (store.dialog?.kind === 'connect') store.dialog = null }

async function ok () {
  err.value = ''; busy.value = true
  try {
    let msg = 'Garmin gekoppeld.'
    if (tab.value === 'key') {
      const key = f.pkey.trim(); if (!key) throw new Error('Plak eerst je Personal API-key.')
      await post('/api/personal-key', { key }); f.pkey = ''; msg = 'Personal API-key werkt en is opgeslagen.'
    } else if (tab.value === 'mw') {
      await post('/api/mywhoosh/login', { email: f.mwemail, password: f.mwpw }); f.mwpw = ''; msg = 'Gekoppeld met MyWhoosh.'
    } else if (tab.value === 'csv') {
      const file = csvIn.value.files[0]; if (!file) throw new Error('Kies eerst het CSV-bestand uit Garmin Connect.')
      await api('/api/csv', { method: 'POST', body: await file.text() })
    } else if (mfaStep.value) {
      await post('/api/mfa', { code: f.mfa.trim() }); msg = 'Ingelogd voor uploads.'
    } else {
      const r = await post('/api/login', { email: f.email, password: f.pw })
      if (r.status === 'needs_mfa') { mfaStep.value = true; await nextTick(); mfaIn.value?.focus(); return }
      msg = 'Ingelogd voor uploads.'
    }
    f.pw = ''; f.mfa = ''; mfaStep.value = false
    store.dialog = null; toast(msg); load()
  } catch (e) {
    err.value = /429/.test(e.message) ? 'Garmin blokkeert de login (429). Probeer later opnieuw of gebruik Zonder login (CSV).' : e.message
  } finally { busy.value = false }
}
</script>

<template>
  <dialog ref="dlg" aria-labelledby="conn-h" @close="closed">
    <form method="dialog" class="dlg" @submit.prevent="ok">
      <h2 id="conn-h">Garmin Connect koppelen</h2>
      <p>Ridebase leest en uploadt apart. Lezen kan officieel, uploaden niet.</p>
      <div class="tabs" role="tablist">
        <button v-for="[k, l] in TABS" :key="k" type="button" class="tab" role="tab" :aria-selected="tab === k" @click="tab = k">{{ l }}</button>
      </div>
      <div v-if="tab === 'key'" class="dlg" style="padding:0">
        <p>Met de officiële Personal API zie je wat er al in Garmin staat, wordt elke upload gecontroleerd en lees je je herstel en fietsen. Alleen-lezen.</p>
        <ol class="steps">
          <li>Open <span class="mono">connect.garmin.com/app/settings/personalApiToken</span> en log in.</li>
          <li>Kies Create Key, aanvaard de voorwaarden en kies 1 jaar.</li>
          <li>Kopieer de key meteen, Garmin toont hem maar één keer.</li>
        </ol>
        <label class="field">Personal API-key <input v-model="f.pkey" type="password" autocomplete="off" spellcheck="false"></label>
        <p class="hint" :class="{ ok: hasKey }">{{ hasKey ? 'Er is al een key ingesteld. Een nieuwe vervangt de oude.' : '' }}</p>
      </div>
      <div v-else-if="tab === 'login'" class="dlg" style="padding:0">
        <p>Uploaden kan alleen via je gewone Garmin-login, die onofficieel is en geweigerd kan worden. Je wachtwoord gaat enkel naar Garmin; alleen het token blijft op deze computer.</p>
        <label class="field">E-mail <input v-model="f.email" type="email" autocomplete="username"></label>
        <label class="field">Wachtwoord <input v-model="f.pw" type="password" autocomplete="current-password"></label>
        <label v-if="mfaStep" class="field">Code uit je authenticator of e-mail <input ref="mfaIn" v-model="f.mfa" inputmode="numeric" autocomplete="one-time-code"></label>
      </div>
      <div v-else-if="tab === 'csv'" class="dlg" style="padding:0">
        <p>Werkt altijd. Je vergelijkt met een export uit Garmin Connect en importeert nieuwe ritten zelf.</p>
        <ol class="steps">
          <li>Open Garmin Connect op het web, ga naar Activiteiten en kies Exporteer CSV.</li>
          <li>Kies dat bestand hieronder.</li>
          <li>Nieuwe ritten worden klaargezet in een map. Importeer ze via Garmin Connect, Importeer gegevens.</li>
        </ol>
        <label class="field">Garmin-export (.csv) <input ref="csvIn" type="file" accept=".csv,text/csv"></label>
      </div>
      <div v-else class="dlg" style="padding:0">
        <p>Met je MyWhoosh-account worden nieuwe ritten zelf opgehaald, ook als je op een iPad of tablet rijdt. Dit gebruikt de onofficiële MyWhoosh-app-API. Je gegevens blijven afgeschermd op deze computer.</p>
        <label class="field">MyWhoosh e-mail <input v-model="f.mwemail" type="email" autocomplete="username"></label>
        <label class="field">MyWhoosh wachtwoord <input v-model="f.mwpw" type="password" autocomplete="current-password"></label>
      </div>
      <p v-if="err" class="err">{{ err }}</p>
      <div class="row-btns">
        <button class="btn" type="button" @click="store.dialog = null">Sluiten</button>
        <button class="btn cobalt" type="submit" :disabled="busy">{{ tab === 'login' && mfaStep ? 'Code bevestigen' : OK[tab] }}</button>
      </div>
    </form>
  </dialog>
</template>
