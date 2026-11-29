import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
// lettertypes zelf gehost (geen verzoek naar Google: privacy, en een strikte CSP)
import '@fontsource/urbanist/latin-200.css'
import '@fontsource/urbanist/latin-300.css'
import '@fontsource/urbanist/latin-400.css'
import '@fontsource/urbanist/latin-500.css'
import '@fontsource/urbanist/latin-600.css'
import '@fontsource/urbanist/latin-700.css'
import '@fontsource/geist-mono/latin-400.css'
import '@fontsource/geist-mono/latin-500.css'
import './styles/base.css'
import './styles/app.css'
import './styles/mobile.css'
import TodayView from './views/TodayView.vue'
import TrainingView from './views/TrainingView.vue'
import BodyView from './views/BodyView.vue'
import GearView from './views/GearView.vue'
import SyncView from './views/SyncView.vue'

const routes = [
  { path: '/', name: 'vandaag', component: TodayView, meta: { label: 'Vandaag' } },
  { path: '/training', name: 'training', component: TrainingView, meta: { label: 'Training', period: true } },
  { path: '/lichaam', name: 'lichaam', component: BodyView, meta: { label: 'Lichaam' } },
  { path: '/materiaal', name: 'materiaal', component: GearView, meta: { label: 'Materiaal' } },
  { path: '/sync', name: 'sync', component: SyncView, meta: { label: 'Sync', period: true } },
  { path: '/:rest(.*)', redirect: '/' },
]
const router = createRouter({ history: createWebHistory(), routes, scrollBehavior: () => ({ top: 0 }) })
router.afterEach(to => { document.title = to.meta?.label ? `${to.meta.label} · Ridebase` : 'Ridebase' })
createApp(App).use(router).mount('#app')
