<script setup>
// Het paar loopschoenen in echte 3D, over de getekende versie heen. Lukt WebGL of het laden niet, dan blijft
// de tekening gewoon staan. Zelfde gedrag als de tekening: in rust naast elkaar, over de kaart de V, over
// een schoen schuift de linker uit elkaar met labels (het is één model) en vervaagt de rechter.
import { ref, shallowRef, watch, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  host: { type: Object, default: null },        // .hero-figure, om de tekening te vinden en te meten
  colors: { type: Array, required: true },      // [links, rechts] uit shoeColors
  parts: { type: Object, required: true },      // shoeParts(): { up: [naam, detail], ins, mid, out }
})
const emit = defineEmits(['ready', 'failed'])
const box = ref(null), wrap = ref(null), canvas = ref(null)
const api = shallowRef(null)
const labels = ref([]), side = ref(0)
let ro = null, focus = null, over = false, alive = true
const url = `${import.meta.env.BASE_URL}models/shoe.glb`

function measure () {
  const svg = props.host?.querySelector('svg.art.pair')
  if (!svg || !props.host) return
  const h = props.host.getBoundingClientRect(), s = svg.getBoundingClientRect()
  if (!s.width) return
  box.value = { left: s.left - h.left, top: s.top - h.top, width: s.width, height: s.height }
  api.value?.resize(Math.round(s.width), Math.round(s.height))
}

// labels: een kolom aan de kant van de andere schoen, van boven naar onder, zodat lijnen niet kruisen
function frame () {
  const a = api.value, b = box.value
  if (!a || !b || focus == null) { if (labels.value.length) labels.value = []; return }
  const { pts, ex } = a.anchors(focus, b.width, b.height)
  if (ex < 0.6) { labels.value = []; return }
  side.value = focus
  // de kolom staat vlak naast de geopende schoen; de tekst mag niet buiten de kaart lopen (box.left kan negatief zijn)
  const xs = Object.values(pts).map(p => p[0]), room = props.host?.clientWidth || b.width
  const colX = focus === 0 ? Math.max(Math.max(...xs) + 28, b.width * 0.6) : Math.min(Math.min(...xs) - 28, b.width * 0.4)
  const maxW = Math.max(120, focus === 0 ? room - b.left - colX - 8 : colX + b.left - 8)
  labels.value = Object.entries(pts).sort((p, q) => p[1][1] - q[1][1]).map(([k, [x, y]], i) => {
    const ly = b.height * (0.17 + i * 0.17)
    return { k, x, y, lx: colX, ly, maxW, name: props.parts[k][0], text: props.parts[k][1] }
  })
}

function set (state, f = null) { focus = f; api.value?.set(state, f); if (f == null) labels.value = [] }
function rel (e) { const r = canvas.value.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height] }
function onEnter (e) { if (e.pointerType === 'mouse') { over = true; set('v', focus) } }
function onMove (e) {
  if (e.pointerType !== 'mouse' || !api.value) return
  const hit = api.value.pick(...rel(e))
  // het is één model: welke schoen je ook aanwijst, de linker gaat open (rechts is er plaats voor de labels)
  if (hit != null && focus !== 0) set('v', 0)
}
function onLeave (e) { if (e.pointerType === 'mouse') { over = false; set('rest') } }
// aanraken: eerste tik de V, tik op een schoen opent die, tik ernaast sluit weer
function onTap (e) {
  if (e.pointerType === 'mouse' || !api.value) return
  const hit = api.value.pick(...rel(e))
  if (hit != null) set('v', focus === 0 ? null : 0)
  else set(focus == null && !over ? 'v' : 'rest')
  over = hit != null || focus != null
}

onMounted(async () => {
  try {
    const test = document.createElement('canvas')
    if (!(test.getContext('webgl2') || test.getContext('webgl'))) { emit('failed'); return }
    const a = await import('../lib/shoe3d.js').then(m => m.createPair(canvas.value, { url, colors: props.colors, onFrame: frame }))
    if (!alive) { a.dispose(); return }
    api.value = a
    measure(); a.set('rest')
    ro = new ResizeObserver(measure); ro.observe(props.host)
    emit('ready', true)
  } catch (e) {
    console.warn('3D-schoenen niet geladen, de tekening blijft staan.', e)
    emit('failed')
  }
})
onBeforeUnmount(() => { alive = false; ro?.disconnect(); api.value?.dispose() })
watch(() => props.colors, c => api.value?.recolor(c), { deep: true })
</script>

<template>
  <div v-show="api" ref="wrap" class="s3d" :style="box && { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' }"
       @pointerenter="onEnter" @pointermove="onMove" @pointerleave="onLeave" @pointerup="onTap">
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <svg v-if="labels.length && box" class="s3d-lines" :viewBox="`0 0 ${box.width} ${box.height}`" aria-hidden="true">
      <g v-for="l in labels" :key="l.k">
        <circle :cx="l.x" :cy="l.y" r="3" />
        <path :d="`M${l.x} ${l.y} L${l.lx + (side ? 10 : -10)} ${l.ly + 6} H${l.lx + (side ? 4 : -4)}`" />
      </g>
    </svg>
    <div v-for="l in labels" :key="l.k" class="s3d-lbl" :class="{ end: side === 1 }" :style="{ left: l.lx + 'px', top: l.ly + 'px', maxWidth: l.maxW + 'px' }" aria-hidden="true">
      <b>{{ l.name }}</b><span>{{ l.text }}</span>
    </div>
    <button type="button" class="s3d-key" @focus="set('v', 0)" @blur="set('rest')">Onderdelen van de schoen tonen</button>
  </div>
</template>
