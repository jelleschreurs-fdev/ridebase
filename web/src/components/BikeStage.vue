<script setup>
// De kobaltkaart met de getekende fiets: hotspots, hover-kaartje, inzoomen met detail en tips, en licht meebewegen.
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { store, replacePart, toast } from '../store.js'
import { compInfo, wearInfo, fmtDay, fmtAge, fmtNum, COUNT_LABEL } from '../lib/gear.js'
import { tipsFor } from '../lib/tips.js'
import { zoomTransform } from '../lib/zoom.js'
import WearBar from './WearBar.vue'
import ShoePair3D from './ShoePair3D.vue'
import Bike3D from './Bike3D.vue'

const props = defineProps({ art: { type: String, required: true }, num: { type: [String, Number], default: '' },
  shoe3d: { type: Object, default: null },     // { colors, parts }: loopschoenen in echte 3D over de tekening
  bike3d: { type: Object, default: null } })   // { look }: race- of aerofiets in echte 3D onder de punten van de tekening
// 3D-fiets: zelfde aanpak als de schoenen (tekening uit tijdens het laden, terug bij een fout of na 8 s)
const b3d = ref('')
let b3dTimer = 0
watch(() => !!props.bike3d, on => {
  clearTimeout(b3dTimer)
  if (!on) { if (b3d.value !== 'failed') b3d.value = ''; return }
  if (b3d.value === 'failed' || b3d.value === 'ready') return
  b3d.value = 'loading'
  b3dTimer = setTimeout(() => { if (b3d.value === 'loading') b3d.value = 'failed' }, 8000)
}, { immediate: true })
const bikeRef = ref(null)
watch(() => props.art, () => nextTick(() => bikeRef.value?.refresh()))
// 3D-schoenen: tijdens het laden staat de tekening al uit (anders flitst eerst het oude concept), bij een fout
// of na 8 s zonder resultaat komt de tekening terug. Eén mislukking geldt voor de hele sessie.
const s3d = ref('')   // '' | 'loading' | 'ready' | 'failed'
let s3dTimer = 0
watch(() => !!props.shoe3d, on => {
  clearTimeout(s3dTimer)
  if (!on) { if (s3d.value !== 'failed') s3d.value = ''; return }
  if (s3d.value === 'failed' || s3d.value === 'ready') return
  s3d.value = 'loading'
  s3dTimer = setTimeout(() => { if (s3d.value === 'loading') s3d.value = 'failed' }, 8000)
}, { immediate: true })
const root = ref(null), fig = ref(null), panel = ref(null)
let returnFocus = null   // waar de focus terug naartoe gaat na uitzoomen
const tip = ref(null)          // { id, left, top }
const zoomId = ref(null)
const zoomSide = ref('rear')   // waar het onderdeel zit; het paneel komt aan de andere kant
const confirmId = ref(null)
let tipTimer = 0, clipTimer = 0

const svg = () => fig.value?.querySelector('svg.art')
const tipInfo = computed(() => tip.value && compInfo(store.gear, tip.value.id))
const zoomInfo = computed(() => zoomId.value && compInfo(store.gear, zoomId.value))
const history = computed(() => {
  const z = zoomInfo.value; if (!z) return []
  return z.b.components.filter(x => x.part === z.c.part && x.retired).sort((x, y) => y.retired.localeCompare(x.retired))
})
const tips = computed(() => { const z = zoomInfo.value; return z ? tipsFor(store.gear, z.b, z.c, z.t, z.st) : [] })

function markOn (id) {
  svg()?.querySelectorAll('.hs.on').forEach(x => x.classList.remove('on'))
  if (id) svg()?.querySelector(`.hs[data-comp="${id}"]`)?.classList.add('on')
}
function showTip (hs) {
  if (zoomId.value || !compInfo(store.gear, hs.dataset.comp)) return
  clearTimeout(tipTimer)
  const fr = fig.value.getBoundingClientRect(), hr = hs.getBoundingClientRect()
  tip.value = { id: hs.dataset.comp, left: Math.max(130, Math.min(fr.width - 130, hr.left + hr.width / 2 - fr.left)), top: hr.top - fr.top }
  markOn(tip.value.id)
}
function hideTip (delay = 250) {
  clearTimeout(tipTimer)
  tipTimer = setTimeout(() => { tip.value = null; if (!zoomId.value) markOn(null) }, delay)
}

async function zoomTo (id) {
  if (!svg()?.querySelector(`.hs[data-comp="${id}"]`) || !compInfo(store.gear, id)) return
  hideTip(0)
  if (!zoomId.value) returnFocus = document.activeElement
  // eerst de kaart in zoomstand (op gsm wordt ze hoger), dan pas meten
  zoomId.value = id; confirmId.value = null
  await nextTick()
  const el = svg(), hs = el?.querySelector(`.hs[data-comp="${id}"]`)
  if (!hs || zoomId.value !== id) return
  const c3 = fig.value?.querySelector('.b3d')
  el.style.transition = 'none'; el.style.transform = 'none'; void el.getBoundingClientRect()
  if (c3) { c3.style.transition = 'none'; c3.style.transform = 'none' }
  const H = root.value.getBoundingClientRect(), sr = el.getBoundingClientRect(), hr = hs.getBoundingClientRect()
  // de kant met het onderdeel draait naar voren en steekt uit de kaart; de andere kant verdwijnt erin (lib/zoom.js)
  const mobile = H.width < 600, view = { left: 0, right: document.documentElement.clientWidth, top: 0 }
  const { z, angle, perspective, origin, tx, ty, area, side } = zoomTransform({ svg: sr, spot: hr, card: H, mobile, view })
  zoomSide.value = side
  // knippen op het zichtbare gebied: de kaart plus de uitbraak aan de kant die naar voren komt
  clearTimeout(clipTimer)
  const fr = fig.value.getBoundingClientRect(), r = getComputedStyle(root.value).borderTopRightRadius
  fig.value.style.clipPath = `inset(${area.top - fr.top}px ${fr.right - area.right}px ${fr.bottom - area.bottom}px ${area.left - fr.left}px round ${side === 'front' ? `${r} 0 0 ${r}` : `0 ${r} ${r} 0`})`
  el.style.transformOrigin = `${origin[0]}px ${origin[1]}px`
  if (c3) {   // het 3D-canvas is groter dan de tekening: zelfde draaipunt, gemeten vanaf de hoek van het canvas
    const cr = c3.getBoundingClientRect()
    c3.style.transformOrigin = `${origin[0] + sr.left - cr.left}px ${origin[1] + sr.top - cr.top}px`
  }
  void el.getBoundingClientRect()
  el.style.transition = ''; if (c3) c3.style.transition = ''
  requestAnimationFrame(() => {
    el.style.transform = `translate(${tx}px, ${ty}px) perspective(${perspective}px) rotateY(${angle}deg) scale(${z})`
    if (c3) c3.style.transform = el.style.transform   // het 3D-canvas zoomt mee met de punten
  })
  markOn(id)
  panel.value?.focus({ preventScroll: true })   // toetsenbord en schermlezer gaan mee naar het detail
}
function unzoom () {
  if (!zoomId.value) return
  zoomId.value = null; tip.value = null
  const el = svg(); if (el) el.style.transform = ''
  const c3 = fig.value?.querySelector('.b3d'); if (c3) c3.style.transform = ''
  markOn(null)
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
  returnFocus = null
  // pas na de terugbeweging (0,7 s) weer vrij laten, anders flitst de grote fiets buiten de kaart
  clearTimeout(clipTimer)
  clipTimer = setTimeout(() => { if (!zoomId.value && fig.value) fig.value.style.clipPath = '' }, 750)
}
async function replace () {
  const { b, c } = zoomInfo.value
  if (confirmId.value !== c.id) { confirmId.value = c.id; return }
  try {
    const nid = await replacePart(b.id, c.id)
    zoomId.value = null; await nextTick()
    if (nid) zoomTo(nid)
  } catch (e) { toast(e.message) }
}
function edit (bikeId, compId) { unzoom(); store.dialog = { kind: 'gear', bike: bikeId, comp: compId } }

/* gebeurtenissen op de getekende fiets (v-html) via delegatie */
function onOver (e) {
  const hs = e.target.closest?.('.hs'); if (hs) return showTip(hs)
  if (e.target.closest?.('.part-tip')) clearTimeout(tipTimer)
}
function onOut (e) { if (e.target.closest?.('.hs, .part-tip')) hideTip() }
function onClick (e) {
  const hs = e.target.closest('.hs')
  if (hs) { matchMedia('(hover: none)').matches && !zoomId.value ? showTip(hs) : zoomTo(hs.dataset.comp); return }
  if (zoomId.value && !e.target.closest('.zoom-panel')) unzoom()
}
function onKey (e) {
  const hs = e.target.closest?.('.hs')
  if (hs && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); zoomTo(hs.dataset.comp) }
}
function onFocusIn (e) { const hs = e.target.closest?.('.hs'); if (hs) showTip(hs) }
function onFocusOut (e) { if (e.target.closest?.('.hs')) hideTip(400) }
const onEsc = e => { if (e.key === 'Escape') unzoom() }

/* licht meebewegen met de muis */
let raf = 0
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
function onMove (e) {
  if (still || e.pointerType !== 'mouse') return
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(() => {
    const el = svg(), r = fig.value?.getBoundingClientRect(); if (!el || !r) return
    el.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3))
    el.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3))
  })
}
function onLeave () { const el = svg(); el?.style.setProperty('--px', 0); el?.style.setProperty('--py', 0) }

// nieuwe tekening (andere rit of fiets): zoom en kaartje vallen weg, behalve als we net vervangen hebben
watch(() => props.art, () => { if (!zoomId.value) tip.value = null; else nextTick(() => { const id = zoomId.value; zoomId.value = null; zoomTo(id) }) })
onMounted(() => document.addEventListener('keydown', onEsc))
onBeforeUnmount(() => { document.removeEventListener('keydown', onEsc); clearTimeout(tipTimer) })
defineExpose({ svg, zoomTo, unzoom })
</script>

<template>
  <article ref="root" class="hero" :class="{ zoomed: zoomId }" aria-live="polite" @click="onClick">
    <div class="hero-head"><slot name="top" /></div>
    <div ref="fig" class="hero-figure" :class="{ has3d: shoe3d && (s3d === 'loading' || s3d === 'ready'), bike3d: bike3d && (b3d === 'loading' || b3d === 'ready') }" @pointerover="onOver" @pointerout="onOut" @pointermove="onMove" @pointerleave="onLeave"
         @keydown="onKey" @focusin="onFocusIn" @focusout="onFocusOut">
      <div class="art-host" v-html="art"></div>
      <Bike3D v-if="bike3d && fig && b3d !== 'failed'" ref="bikeRef" :host="fig" :look="bike3d.look" :hold="!!tip || !!zoomId" @ready="b3d = 'ready'" @failed="b3d = 'failed'" />
      <ShoePair3D v-if="shoe3d && fig && s3d !== 'failed'" :host="fig" :colors="shoe3d.colors" :parts="shoe3d.parts" @ready="s3d = 'ready'" @failed="s3d = 'failed'" />
      <div v-if="num !== ''" class="hero-num" aria-hidden="true"><div class="n" :class="{ long: String(num).length > 4 }">{{ num }}</div></div>
      <div class="hero-meta"><slot name="meta" /></div>
      <div v-if="tipInfo" class="part-tip" role="status" :style="{ left: tip.left + 'px', top: tip.top + 'px' }">
        <div class="k">{{ tipInfo.t.label }}</div>
        <div class="v">{{ tipInfo.c.name || 'Zonder naam' }}</div>
        <div class="km"><b>{{ fmtNum(tipInfo.st.km) }} km</b><span>sinds {{ fmtDay(tipInfo.c.installed) }} · {{ fmtAge(tipInfo.st.age_days || 0) }}</span></div>
        <WearBar :info="wearInfo(tipInfo.st, tipInfo.c)" />
        <button type="button" @click.stop="zoomTo(tipInfo.c.id)">Inzoomen</button>
      </div>
    </div>
    <slot name="bottom" />

    <div v-if="zoomInfo" ref="panel" class="zoom-panel" :class="{ left: zoomSide === 'front' }" tabindex="-1" role="region" :aria-label="`${zoomInfo.t.label}: details`" @click.stop>
      <button type="button" class="zp-close" aria-label="Uitzoomen" @click="unzoom">×</button>
      <div class="k">{{ zoomInfo.t.label }} · {{ zoomInfo.b.name }}</div>
      <div class="zp-name">{{ zoomInfo.c.name || 'Zonder naam' }}</div>
      <div class="zp-km"><b>{{ fmtNum(zoomInfo.st.km) }}</b> km</div>
      <div class="zp-split">{{ [zoomInfo.st.km_indoor ? `binnen ${fmtNum(zoomInfo.st.km_indoor)}` : '', zoomInfo.st.km_outdoor ? `buiten ${fmtNum(zoomInfo.st.km_outdoor)}` : '', zoomInfo.st.km_wet ? `nat ${fmtNum(zoomInfo.st.km_wet)}` : '', zoomInfo.c.start_km ? `${fmtNum(zoomInfo.c.start_km)} bij montage` : ''].filter(Boolean).join(' · ') }}</div>
      <WearBar :info="wearInfo(zoomInfo.st, zoomInfo.c)" />
      <dl class="zp-facts">
        <dt>Gemonteerd</dt><dd>{{ fmtDay(zoomInfo.c.installed) }} · {{ fmtAge(zoomInfo.st.age_days || 0) }}</dd>
        <dt>Telt mee</dt><dd>{{ COUNT_LABEL[zoomInfo.c.counts] }}</dd>
        <dt>Ritten</dt><dd>{{ zoomInfo.st.rides || 0 }}<template v-if="zoomInfo.st.per_week"> · ~{{ zoomInfo.st.per_week }} km/week</template></dd>
        <dt>Laatste rit</dt><dd>{{ fmtDay(zoomInfo.st.last_ride) }}</dd>
      </dl>
      <div v-if="tips.length" class="zp-tips">
        <div class="k">Tips voor dit onderdeel</div>
        <div v-for="x in tips" :key="x.title" class="tip" :class="x.kind">
          <b>{{ x.title }}</b><span>{{ x.text }}</span>
          <details v-if="x.more"><summary>{{ x.moreLabel }}</summary><ol><li v-for="m in x.more" :key="m">{{ m }}</li></ol></details>
        </div>
        <p class="zp-note">Richtlijnen op basis van je ritten, geen voorschrift.</p>
      </div>
      <div v-if="history.length" class="zp-hist">
        <div class="k">Vorige</div>
        <div v-for="h in history" :key="h.id"><span>{{ h.name || zoomInfo.t.label }}</span><span>{{ fmtNum(store.gear.stats?.[h.id]?.km) }} km · tot {{ fmtDay(h.retired) }}</span></div>
      </div>
      <div class="zp-btns">
        <button type="button" class="btn on-cobalt" @click="replace">{{ confirmId === zoomInfo.c.id ? 'Zeker? Klik nog eens' : 'Vervangen door nieuw' }}</button>
        <button type="button" class="btn on-cobalt sel" @click="edit(zoomInfo.b.id, zoomInfo.c.id)">Bewerken</button>
      </div>
    </div>
  </article>
</template>
