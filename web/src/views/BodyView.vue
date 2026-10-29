<script setup>
// Lichaam: herstel en belasting naast elkaar, plus je hartslagzones.
import { computed } from 'vue'
import { store } from '../store.js'
import RecoveryCard from '../components/RecoveryCard.vue'
import LoadCard from '../components/LoadCard.vue'
import MoreToggle from '../components/MoreToggle.vue'
import { narrow } from '../composables/narrow.js'
import { ref } from 'vue'
const openRef = ref(false)   // gsm: bereik en zones zijn achtergrond, niet wat je elke dag nodig hebt

const floors = computed(() => store.body?.zones?.floors || null)
const rec = computed(() => store.body?.recovery)
</script>

<template>
  <div class="page-head"><h1>Lichaam</h1><p class="desc">Herstel en belasting uit Garmin</p></div>
  <section class="stage">
    <div class="side-col one">
      <RecoveryCard />
      <section v-if="narrow && (rec || floors)" class="card" aria-labelledby="bg-h">
        <div class="card-head"><h2 id="bg-h">Jouw bereik en zones</h2></div>
        <div class="card-more"><MoreToggle :open="openRef" more="Toon waar de tegels mee vergelijken" less="Verbergen" @toggle="openRef = !openRef" /></div>
        <template v-if="openRef">
          <dl v-if="rec" class="kv">
            <template v-if="rec.hrv_low"><dt>HRV-bereik</dt><dd>{{ rec.hrv_low }} – {{ rec.hrv_high }} ms</dd></template>
            <template v-if="rec.rhr_avg != null"><dt>Gem. rusthartslag</dt><dd>{{ Math.round(rec.rhr_avg) }} bpm</dd></template>
          </dl>
          <div v-if="floors" class="zone-floors"><span v-for="(f, i) in floors" :key="i">Z{{ i + 1 }} vanaf {{ f }}</span></div>
        </template>
      </section>
      <section v-if="rec && !narrow" class="card" aria-labelledby="ref-h">
        <div class="card-head"><h2 id="ref-h">Jouw bereik</h2><span class="sub">waar de tegels mee vergelijken</span></div>
        <dl class="kv">
          <template v-if="rec.hrv_low"><dt>HRV-bereik</dt><dd>{{ rec.hrv_low }} – {{ rec.hrv_high }} ms</dd></template>
          <template v-if="rec.rhr_avg != null"><dt>Gem. rusthartslag</dt><dd>{{ Math.round(rec.rhr_avg) }} bpm</dd></template>
        </dl>
      </section>
      <section v-if="floors && !narrow" class="card" aria-labelledby="zones-h">
        <div class="card-head"><h2 id="zones-h">Hartslagzones</h2><span class="sub">ondergrens per zone</span></div>
        <div class="zone-floors"><span v-for="(f, i) in floors" :key="i">Z{{ i + 1 }} vanaf {{ f }}</span></div>
      </section>
    </div>
    <div class="side-col"><LoadCard /></div>
  </section>
</template>
