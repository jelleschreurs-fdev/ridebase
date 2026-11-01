<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { store, upload, setDevice, fetchMyWhoosh } from '../store.js'
import { syncChecks, diffCounts } from '../lib/sync.js'

const busy = ref(false), notifyAsk = ref('Notification' in window && Notification.permission === 'default')
const p = computed(() => store.plan)
const nAdd = computed(() => diffCounts(p.value?.rows || []).add)
const n = computed(() => store.selected.size)

const checks = computed(() => syncChecks(p.value, { canAskNotify: notifyAsk.value, mwStuck: store.mwStuck }))
async function run (a) {
  if (a.kind === 'connect') store.dialog = { kind: 'connect', tab: a.tab }
  else if (a.kind === 'device') await setDevice(a.device)
  else if (a.kind === 'fetch') await fetchMyWhoosh()
  else if (a.kind === 'link') window.open(a.href, '_blank', 'noopener')
  else if (a.kind === 'notify') { try { await Notification.requestPermission() } catch {} notifyAsk.value = false }
}
// op gsm één melding (de belangrijkste), op een computer twee; de rest achter "Nog …"
const narrow = ref(false), mq = matchMedia('(max-width: 760px)'), onMq = () => { narrow.value = mq.matches }
onMounted(() => { onMq(); mq.addEventListener('change', onMq) })
onBeforeUnmount(() => mq.removeEventListener('change', onMq))
const limit = computed(() => narrow.value ? 0 : 2)
// op gsm alleen wat misloopt of aandacht vraagt; bevestigingen ("alles ok") laten we weg
const visible = computed(() => narrow.value ? checks.value.filter(c => c.level !== 'ok' || c.action?.kind === 'fetch') : checks.value)
const shown = computed(() => store.checksOpen ? visible.value : visible.value.slice(0, limit.value))
const goLabel = computed(() => busy.value ? (p.value.can_upload ? 'Uploaden en controleren…' : 'Bezig…')
  : !n.value ? (p.value?.can_upload ? 'Uploaden' : 'Klaarzetten') : `${n.value} ${n.value === 1 ? 'rit' : 'ritten'} ${p.value.can_upload ? 'uploaden' : 'klaarzetten'}`)
function selectNew () { p.value?.rows.filter(r => r.state === 'new').forEach(r => store.selected.add(r.key)) }
async function go () { busy.value = true; try { await upload() } finally { busy.value = false } }
</script>

<template>
  <section v-if="p && (!narrow || nAdd || visible.length)" class="merge" aria-label="Uploaden">
    <ul v-if="shown.length || visible.length > limit" class="checks">
      <li v-for="(c, i) in shown" :key="i" :class="c.level"><span class="ic">{{ c.icon }}</span><span>{{ c.text }} <button v-if="c.action" class="btn ghost" @click="run(c.action)">{{ c.action.label }}</button></span></li>
      <li v-if="visible.length > limit" class="more"><span class="ic"></span><button class="btn ghost" :aria-expanded="store.checksOpen" @click="store.checksOpen = !store.checksOpen">{{ store.checksOpen ? 'Minder tonen' : limit ? `Nog ${visible.length - limit} ${visible.length - limit === 1 ? 'melding' : 'meldingen'}` : `${visible.length} ${visible.length === 1 ? 'melding' : 'meldingen'} voor het uploaden` }}</button></li>
    </ul>
    <div class="merge-act">
      <span class="sel-n mono">{{ n ? `${n}/${nAdd} geselecteerd` : '' }}</span>
      <button v-if="nAdd && n !== nAdd" id="select-new" class="btn" @click="selectNew">Alle nieuwe selecteren</button>
      <button class="btn go" :disabled="!n || busy" @click="go">{{ goLabel }}</button>
    </div>
  </section>
</template>
