// Breed scherm (vanaf 960 px): de ritkaart zet al haar informatie naast de fiets.
import { ref } from 'vue'

export const WIDE_QUERY = '(min-width: 960px)'
const mq = typeof matchMedia === 'function' ? matchMedia(WIDE_QUERY) : null
export const wideScreen = ref(!!mq?.matches)
mq?.addEventListener('change', e => { wideScreen.value = e.matches })
