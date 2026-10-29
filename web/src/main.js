import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import './styles/base.css'
import './styles/app.css'
import Today from './views/Today.vue'
import Training from './views/Training.vue'
import Body from './views/Body.vue'
import Gear from './views/Gear.vue'
import Sync from './views/Sync.vue'

const routes = [
  { path: '/', name: 'vandaag', component: Today, meta: { label: 'Vandaag' } },
  { path: '/training', name: 'training', component: Training, meta: { label: 'Training' } },
  { path: '/lichaam', name: 'lichaam', component: Body, meta: { label: 'Lichaam' } },
  { path: '/materiaal', name: 'materiaal', component: Gear, meta: { label: 'Materiaal' } },
  { path: '/sync', name: 'sync', component: Sync, meta: { label: 'Sync' } },
  { path: '/:rest(.*)', redirect: '/' },
]
const router = createRouter({ history: createWebHistory(), routes, scrollBehavior: () => ({ top: 0 }) })
createApp(App).use(router).mount('#app')
