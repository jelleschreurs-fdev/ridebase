// Eén gedeelde vlag: zijn we op gsm-breedte? Volgt het scherm live (draaien, venster verkleinen).
import { ref } from 'vue'

export const NARROW_QUERY = '(max-width: 760px)'
const mq = typeof matchMedia === 'function' ? matchMedia(NARROW_QUERY) : null
export const narrow = ref(!!mq?.matches)
mq?.addEventListener('change', e => { narrow.value = e.matches })
