<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { store, upload, setDevice } from '../store.js'
import { syncChecks, diffCounts } from '../lib/sync.js'

const busy = ref(false), notifyAsk = ref('Notification' in window && Notification.permission === 'default')
const p = computed(() => store.plan)
const nAdd = computed(() => diffCounts(p.value?.rows || []).add)
const n = computed(() => store.selected.size)

const checks = computed(() => syncChecks(p.value, { canAskNotify: notifyAsk.value }))
async function run (a) {
  if (a.kind === 'connect') store.dialog = { kind: 'connect', tab: a.tab }
  else if (a.kind === 'device') await setDevice(a.device)
  else if (a.kind === 'notify') { try { await Notification.requestPermission() } catch {} notifyAsk.value = false }
}
// op gsm één melding (de belangrijkste), op een computer twee; de rest achter "Nog …"
const narrow = ref(false), mq = matchMedia('(max-width: 760px)'), onMq = () => { narrow.value = mq.matches }
onMounted(() => { onMq(); mq.addEventListener('change', onMq) })
onBeforeUnmount(() => mq.removeEventListener('change', onMq))
const limit = computed(() => narrow.value ? 1 : 2)
const shown = computed(() => store.checksOpen ? checks.value : checks.value.slice(0, limit.value))
const goLabel = computed(() => busy.value ? (p.value.can_upload ? 'Uploaden en controleren…' : 'Bezig…')
  : !n.value ? (p.value?.can_upload ? 'Uploaden' : 'Klaarzetten') : `${n.value} ${n.value === 1 ? 'rit' : 'ritten'} ${p.value.can_upload ? 'uploaden' : 'klaarzetten'}`)
function selectNew () { p.value?.rows.filter(r => r.state === 'new').forEach(r => store.selected.add(r.key)) }
async function go () { busy.value = true; try { await upload() } finally { busy.value = false } }
</script>

<template>
  <section v-if="p" class="merge" aria-label="Uploaden">
    <ul class="checks">
      <li v-for="(c, i) in shown" :key="i" :class="c.level"><span class="ic">{{ c.icon }}</span><span>{{ c.text }} <button v-if="c.action" class="btn ghost" @click="run(c.action)">{{ c.action.label }}</button></span></li>
      <li v-if="checks.length > limit" class="more"><span class="ic"></span><button class="btn ghost" :aria-expanded="store.checksOpen" @click="store.checksOpen = !store.checksOpen">{{ store.checksOpen ? 'Minder tonen' : `Nog ${checks.length - limit} ${checks.length - limit === 1 ? 'melding' : 'meldingen'}` }}</button></li>
    </ul>
    <div class="merge-act">
      <span class="sel-n mono">{{ n ? `${n}/${nAdd} geselecteerd` : '' }}</span>
      <button v-if="nAdd && n !== nAdd" id="select-new" class="btn" @click="selectNew">Alle nieuwe selecteren</button>
      <button class="btn go" :disabled="!n || busy" @click="go">{{ goLabel }}</button>
    </div>
  </section>
</template>
