<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { store, load, pollEvents, dismissToast } from './store.js'
import TopBar from './components/TopBar.vue'
import ConnectDialog from './components/ConnectDialog.vue'
import GearDialog from './components/GearDialog.vue'
import ShoeDialog from './components/ShoeDialog.vue'
import BottomNav from './components/BottomNav.vue'

let timer = 0
onMounted(async () => {
  await load(); pollEvents()
  timer = setInterval(pollEvents, 60 * 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="wrap">
    <TopBar />
    <main>
      <router-view v-slot="{ Component }">
        <component :is="Component" />
      </router-view>
    </main>
  </div>
  <BottomNav />
  <ConnectDialog />
  <GearDialog />
  <ShoeDialog />
  <div class="toasts" aria-live="polite">
    <div v-for="t in store.toasts" :key="t.id" class="toast" role="status">
      {{ t.msg }}<button v-if="t.action" type="button" class="toast-act" @click="dismissToast(t.id); t.action.run()">{{ t.action.label }}</button>
    </div>
  </div>
</template>
