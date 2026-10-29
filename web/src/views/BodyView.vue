<script setup>
// Lichaam: herstel en belasting naast elkaar, plus je hartslagzones.
import { computed } from 'vue'
import { store } from '../store.js'
import RecoveryCard from '../components/RecoveryCard.vue'
import LoadCard from '../components/LoadCard.vue'

const floors = computed(() => store.body?.zones?.floors || null)
const rec = computed(() => store.body?.recovery)
</script>

<template>
  <div class="page-head"><h1>Lichaam</h1><p>Herstel en belasting uit Garmin</p></div>
  <section class="stage">
    <div class="side-col" style="grid-template-columns:1fr">
      <RecoveryCard />
      <section v-if="rec" class="card" aria-labelledby="ref-h">
        <div class="card-head"><h2 id="ref-h">Jouw bereik</h2><span class="sub">waar de tegels mee vergelijken</span></div>
        <dl class="kv">
          <template v-if="rec.hrv_low"><dt>HRV-bereik</dt><dd>{{ rec.hrv_low }} – {{ rec.hrv_high }} ms</dd></template>
          <template v-if="rec.rhr_avg != null"><dt>Gem. rusthartslag</dt><dd>{{ Math.round(rec.rhr_avg) }} bpm</dd></template>
        </dl>
      </section>
      <section v-if="floors" class="card" aria-labelledby="zones-h">
        <div class="card-head"><h2 id="zones-h">Hartslagzones</h2><span class="sub">ondergrens per zone</span></div>
        <div class="zone-floors"><span v-for="(f, i) in floors" :key="i">Z{{ i + 1 }} vanaf {{ f }}</span></div>
      </section>
    </div>
    <div class="side-col"><LoadCard /></div>
  </section>
</template>
