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
      <RecoveryCard>
        <template v-if="rec || floors" #foot>
          <div v-if="narrow" class="card-more"><MoreToggle :open="openRef" more="Jouw bereik en zones" less="Verbergen" @toggle="openRef = !openRef" /></div>
          <template v-if="!narrow || openRef">
            <h3 class="sec-h">Jouw bereik <span>waar de tegels mee vergelijken</span></h3>
            <dl v-if="rec" class="kv">
              <template v-if="rec.hrv_low"><dt>HRV-bereik</dt><dd>{{ rec.hrv_low }} – {{ rec.hrv_high }} ms</dd></template>
              <template v-if="rec.rhr_avg != null"><dt>Gem. rusthartslag</dt><dd>{{ Math.round(rec.rhr_avg) }} bpm</dd></template>
            </dl>
            <template v-if="floors">
              <h3 class="sec-h">Hartslagzones <span>ondergrens per zone</span></h3>
              <div class="zone-floors"><span v-for="(f, i) in floors" :key="i">Z{{ i + 1 }} vanaf {{ f }}</span></div>
            </template>
          </template>
        </template>
      </RecoveryCard>
    </div>
    <div class="side-col"><LoadCard /></div>
  </section>
</template>
