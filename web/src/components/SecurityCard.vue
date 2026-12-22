<script setup>
// Beveiliging (Sync): in mensentaal welke maatregelen aan staan en of het auditlog nog klopt.
// Elke regel: status als stip én woord, wat het betekent, en waar het nodig is wat je kunt doen.
import { ref, computed, onMounted } from 'vue'
import { api } from '../store.js'
import CardHead from './CardHead.vue'
import StatusDot from './StatusDot.vue'

const s = ref(null), err = ref('')
onMounted(async () => { try { s.value = await api('/api/security') } catch (e) { err.value = e.message } })
const fmtTs = t => t ? new Date(t).toLocaleString('nl-BE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–'
const rows = computed(() => {
  const x = s.value; if (!x) return []
  const enc = x.encryption, au = x.audit, net = x.network
  return [
    enc.on
      ? [enc.key_store === 'sleutelbos' ? 'ok' : 'w', 'Gezondheidsgegevens versleuteld', enc.key_store === 'sleutelbos' ? 'Verloop en rondes per activiteit staan versleuteld; de sleutel zit in de sleutelbos van je computer.' : 'Versleuteld, maar de sleutel staat in een bestand naast de gegevens: minder sterk dan de sleutelbos.']
      : ['bad', 'Versleuteling staat uit', `De versleuteling kon niet starten (${enc.error || 'onbekend'}).`],
    [x.retention_days > 0 ? 'ok' : 'w', `Bewaartermijn ${x.retention_days > 0 ? x.retention_days + ' dagen' : 'uit'}`, 'Verloop en rondes ouder dan dit worden bij het starten gewist. Aan te passen met RIDEBASE_RETENTION_DAYS.'],
    au.ok
      ? ['ok', 'Auditlog klopt', `${au.count} ${au.count === 1 ? 'gebeurtenis' : 'gebeurtenissen'}, laatste ${fmtTs(au.last)}. Elke regel is aan de vorige gekoppeld; een wijziging achteraf valt op.`]
      : ['bad', 'Auditlog gewijzigd', `Regel ${au.broken_at} van audit.log klopt niet meer met de regels ervoor. Bewaar het bestand en zoek uit wat er gebeurde.`],
    [net.local_only ? 'ok' : 'w', net.local_only ? 'Alleen op deze computer' : `Bereikbaar via ${net.bind}`, net.local_only ? 'De server luistert enkel op 127.0.0.1 en weigert andere hostnamen en verzoeken van andere sites.' : 'Andere toestellen kunnen de app bereiken. Zet M2G_BIND terug op 127.0.0.1 als dat niet de bedoeling is.'],
    [x.headers.csp ? 'ok' : 'w', 'Niets van buiten', 'Lettertypes en model staan lokaal; de browser laadt geen scripts of stijlen van andere sites.'],
  ]
})
const bad = computed(() => rows.value.filter(r => r[0] !== 'ok').length)
</script>

<template>
  <section class="card sec-card" aria-labelledby="sec-h">
    <CardHead title="Beveiliging" hid="sec-h" :sub="!s ? (err ? 'niet te lezen' : 'wordt gelezen…') : bad ? `${bad} om na te kijken` : 'alles in orde'" />
    <ul v-if="s" class="todo sec">
      <li v-for="[tone, title, text] in rows" :key="title">
        <div class="todo-row static"><StatusDot :tone="tone" />
          <span class="todo-t"><b>{{ title }}</b><span class="sec-t">{{ text }}</span></span>
          <span class="sec-s" :class="tone">{{ tone === 'ok' ? 'in orde' : tone === 'w' ? 'nakijken' : 'actie nodig' }}</span>
        </div>
      </li>
    </ul>
    <p v-if="s" class="det-note sec-v">Ridebase {{ s.versions.ridebase }} · mywhoosh-sync {{ s.versions.mywhoosh_sync }} · maatregelen volgens SOC 2, zie docs/security.</p>
    <p v-else-if="err" class="body-empty">{{ err }}</p>
  </section>
</template>
