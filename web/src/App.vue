<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { store, load, pollEvents, dismissToast } from './store.js'
import TopBar from './components/TopBar.vue'
import ConnectDialog from './components/ConnectDialog.vue'
import MetricDialog from './components/MetricDialog.vue'
import GearDialog from './components/GearDialog.vue'
import ShoeDialog from './components/ShoeDialog.vue'
import BottomNav from './components/BottomNav.vue'
import { ONLINE } from './online/config.js'

const route = useRoute()
let timer = 0
onMounted(async () => {
  if (ONLINE) return // online leest de app nog niet van de lokale server; de online-data volgt in een volgende stap
  await load(); pollEvents()
  timer = setInterval(pollEvents, 60 * 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="wrap">
    <TopBar v-if="!route.meta?.public" />
    <main>
      <router-view v-slot="{ Component }">
        <component :is="Component" />
      </router-view>
    </main>
  </div>
  <BottomNav v-if="!route.meta?.public" />
  <ConnectDialog />
  <MetricDialog />
  <GearDialog />
  <ShoeDialog />
  <div class="toasts" aria-live="polite">
    <div v-for="t in store.toasts" :key="t.id" class="toast" role="status">
      {{ t.msg }}<button v-if="t.action" type="button" class="toast-act" @click="dismissToast(t.id); t.action.run()">{{ t.action.label }}</button>
    </div>
  </div>
</template>
