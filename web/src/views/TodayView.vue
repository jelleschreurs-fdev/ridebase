<script setup>
// Vandaag: in één blik hoe je ervoor staat (vorm, herstel, materiaal, sync) en je laatste rit.
import { ref, computed } from 'vue'
import { store } from '../store.js'
import { plural } from '../lib/format.js'
import { formSummary, recoverySummary, gearSummary, newRideCount, attentionItems } from '../lib/today.js'
import RideHero from '../components/RideHero.vue'
import MoreToggle from '../components/MoreToggle.vue'
import { narrow } from '../composables/narrow.js'
import CardHead from '../components/CardHead.vue'
import StatusDot from '../components/StatusDot.vue'

const today = new Date().toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })
const form = computed(() => formSummary(store.body))
const rec = computed(() => recoverySummary(store.body))
const gearSum = computed(() => !store.gear && store.gearLoading ? { value: '…', text: 'Fietsen worden geladen', tone: '' } : gearSummary(store.gear))
const nNew = computed(() => newRideCount(store.plan))
const todo = computed(() => attentionItems(store.plan, store.body, store.gear))
// gsm: de drie belangrijkste punten, de rest op vraag
const allTodo = ref(false)
// op gsm staan nieuwe ritten al in de tegel Sync; die herhalen we niet in Aandacht
const listTodo = computed(() => narrow.value ? todo.value.filter(x => x.to !== '/sync') : todo.value)
const shownTodo = computed(() => narrow.value && !allTodo.value ? listTodo.value.slice(0, 3) : listTodo.value)
</script>

<template>
  <div class="page-head"><h1>Vandaag</h1><p>{{ today }}</p></div>
  <div class="sum-grid">
    <router-link to="/training" class="sum" :class="form.tone"><div class="k">Belasting 7 dagen</div><div class="v">{{ form.value }}</div><div class="s d-only">{{ form.text }}</div><div class="s m-only">{{ form.short }}</div></router-link>
    <router-link to="/lichaam" class="sum" :class="rec.tone"><div class="k">Herstel</div><div class="v">{{ rec.value }}<small v-if="rec.unit">{{ rec.unit }}</small></div><div class="s d-only">{{ rec.text }}</div><div class="s m-only">{{ rec.short }}</div></router-link>
    <router-link to="/materiaal" class="sum" :class="gearSum.tone"><div class="k">Materiaal</div><div class="v">{{ gearSum.value }}</div><div class="s d-only">{{ gearSum.text }}</div><div class="s m-only">{{ gearSum.short || gearSum.text }}</div></router-link>
    <router-link to="/sync" class="sum" :class="nNew ? 'add' : ''"><div class="k">Sync naar Garmin</div><div class="v">{{ nNew ? '+' + nNew : '✓' }}</div><div class="s d-only">{{ nNew ? 'nieuwe ritten klaar om te uploaden' : 'alles staat in Garmin' }}</div><div class="s m-only">{{ nNew ? 'nog uploaden' : 'alles in Garmin' }}</div></router-link>
  </div>
  <section class="stage wide today-stage" aria-label="Laatste rit">
    <RideHero :compact="narrow" wide />
  </section>
  <section class="section today-todo">
      <section class="card" aria-labelledby="todo-h">
        <CardHead title="Aandacht" hid="todo-h" :sub="listTodo.length ? plural(listTodo.length, 'punt', 'punten') : ''" />
        <ul v-if="listTodo.length" class="todo">
          <li v-for="(x, i) in shownTodo" :key="i">
            <button v-if="x.dialog" type="button" class="todo-row" @click="store.dialog = { kind: 'connect' }">
              <StatusDot :tone="x.dot" /><span class="todo-t">{{ x.text }}</span><span class="todo-a">{{ x.act }}</span></button>
            <router-link v-else class="todo-row" :to="x.bike ? { path: x.to, query: { fiets: x.bike } } : x.to">
              <StatusDot :tone="x.dot" /><span class="todo-t">{{ x.text }}</span><span class="todo-a">{{ x.act }}</span></router-link>
          </li>
        </ul>
        <div v-if="narrow && listTodo.length > 3" class="card-more"><MoreToggle :open="allTodo" :more="`Nog ${plural(listTodo.length - 3, 'punt', 'punten')}`" @toggle="allTodo = !allTodo" /></div>
        <div v-if="!listTodo.length" class="body-empty">Niets dringends. Goede rit!</div>
      </section>
  </section>
</template>
