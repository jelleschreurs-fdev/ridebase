<script setup>
// Racefiets in echte 3D onder de getekende versie: de tekening valt weg, haar aanklikbare punten blijven en
// schuiven mee met het model. Lukt WebGL of het laden niet, dan blijft de tekening staan.
import { ref, shallowRef, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { PAD } from '../lib/bike3d.js'

const props = defineProps({
  host: { type: Object, default: null },   // .hero-figure
  look: { type: Object, default: () => ({}) },
  hold: { type: Boolean, default: false }, // kaartje open of ingezoomd: stilstaan
})
const emit = defineEmits(['ready', 'failed'])
const box = ref(null), canvas = ref(null)
const api = shallowRef(null)
let ro = null, alive = true
const url = `${import.meta.env.BASE_URL}models/bike.glb`
const svg = () => props.host?.querySelector('svg.art:not(.pair)')

function measure () {
  const s = svg(); if (!s || !props.host || s.style.transform) return   // tijdens inzoomen niet meten
  const h = props.host.getBoundingClientRect(), r = s.getBoundingClientRect()
  if (!r.width) return
  box.value = { left: r.left - h.left, top: r.top - h.top, width: r.width, height: r.height }
  api.value?.resize(Math.round(r.width), Math.round(r.height))
}
// de punten van de tekening (svg-eenheden) op de plaats van het onderdeel in 3D
function frame () {
  const a = api.value, b = box.value, s = svg(); if (!a || !b || !s) return
  const pts = a.anchors(b.width, b.height), k = 640 / b.width
  for (const hs of s.querySelectorAll('.hs[data-part]')) {
    const p = pts[hs.dataset.part]; if (!p) continue
    const n = +hs.dataset.n || 1
    hs.setAttribute('transform', `translate(${(p[0] * k + (n - 1) * 18).toFixed(1)} ${(p[1] * k).toFixed(1)})`)
  }
  // de stippellijnen naar cadans en vermogen vertrekken van trapas en pedaal in 3D; de rest van de lijn blijft
  for (const c of s.querySelectorAll('.call[data-from]')) {
    const p = pts[c.dataset.from]; if (!p) continue
    c.dataset.d ||= c.getAttribute('d')
    c.setAttribute('d', c.dataset.d.replace(/^M[-\d.]+ [-\d.]+/, `M${(p[0] * k).toFixed(1)} ${(p[1] * k).toFixed(1)}`))
  }
}
const enter = e => { if (e.pointerType === 'mouse') api.value?.set('turn') }
const leave = e => { if (e.pointerType === 'mouse') api.value?.set('rest') }

onMounted(async () => {
  try {
    const test = document.createElement('canvas')
    if (!(test.getContext('webgl2') || test.getContext('webgl'))) { emit('failed'); return }
    const a = await import('../lib/bike3d.js').then(m => m.createBike(canvas.value, { url, look: props.look, onFrame: frame }))
    if (!alive) { a.dispose(); return }
    api.value = a
    measure(); a.set('rest')
    ro = new ResizeObserver(measure); ro.observe(props.host)
    props.host.addEventListener('pointerenter', enter); props.host.addEventListener('pointerleave', leave)
    emit('ready', true)
  } catch (e) {
    console.warn('3D-fiets niet geladen, de tekening blijft staan.', e)
    emit('failed')
  }
})
onBeforeUnmount(() => {
  alive = false; ro?.disconnect(); api.value?.dispose()
  props.host?.removeEventListener('pointerenter', enter); props.host?.removeEventListener('pointerleave', leave)
})
watch(() => props.look, l => api.value?.recolor(l), { deep: true })
watch(() => props.hold, h => api.value?.hold(h))
// een nieuwe tekening (andere rit of fiets): de punten opnieuw plaatsen
// het canvas steekt aan elke kant PAD uit, de tekening blijft in het midden
const style = computed(() => {
  const b = box.value; if (!b) return null
  const px = Math.round(b.width * PAD[0]), py = Math.round(b.height * PAD[1])
  return { left: b.left - px + 'px', top: b.top - py + 'px', width: b.width + 2 * px + 'px', height: b.height + 2 * py + 'px' }
})
defineExpose({ refresh: () => { measure(); frame() } })
</script>

<template>
  <div v-show="api" class="b3d" :style="style">
    <canvas ref="canvas" aria-hidden="true"></canvas>
  </div>
</template>
