/* Racefiets in echte 3D (three.js, pas geladen als de rit op een race- of aerofiets gebeurde). Eén model zonder
   merktekens (public/models/bike.glb), in de kleur van je fiets. In rust staat de fiets precies waar de
   tekening stond, van opzij met de aandrijving naar je toe; over de kaart draait ze een kwartslag naar je toe
   en draaien de wielen. De aanklikbare punten van de tekening schuiven mee (anchors). */

// as-afstand in de tekening: achteras x 134, vooras x 449,5, assen op y 233,6 (viewBox 640 × 392)
export const SVG_FIT = { rear: [134, 233.6], front: [449.5, 233.6], w: 640, h: 392 }
// 3D-fiets 20% groter dan de tekening, met het midden tussen de assen op dezelfde plaats
export const SCALE = 1.2
// groter vraagt meer plaats: iets naar rechts en omlaag, zodat zadel en voorwiel in beeld blijven (svg-eenheden)
export const OFFSET = [40, 8]   // zadel binnen beeld; de 3D-fiets heeft haar eigen schaduw als grond
// het canvas is groter dan de tekening, zodat zadel en wielen niet aan de rand worden afgesneden (fractie per kant)
export const PAD = [0.16, 0.24]

// plaats van elk onderdeel in het model (glTF: y omhoog, voor = -z, aandrijving = +x)
export const ANCHORS = {
  frame: [0.07, 0.52, -0.05], cockpit: [0.1, 0.66, -0.85], armpads: [0.1, 0.66, -0.85], saddle: [0.05, 0.93, 0.62],
  wheel_front: [0.03, -0.08, -1.33], wheel_rear: [0.03, -0.08, 1.33], tire_front: [0.03, -0.98, -1.2], tire_rear: [0.03, -0.98, 1.2],
  brake_pads: [0.02, -0.3, -0.89], crankset: [0.08, -0.54, 0.19], chainrings: [0.07, -0.44, 0.06], pedals: [0.18, -0.86, 0.12],
  cleats: [0.18, -0.78, 0.06], chain: [0.06, -0.45, 0.6], cassette: [0.04, -0.4, 0.98], shifting: [0.1, -0.6, 0.97],
  trainer_cassette: [0.04, -0.32, 0.98], trainer: [0.04, -0.9, 0.98],
}
const AXLES = { front: [0, -0.402, -0.978], rear: [0, -0.405, 0.982] }

// standen: draaien om de verticale as (yaw, graden; negatief = voorwiel naar je toe) en van boven kijken (pitch)
export const POSES = { rest: { yaw: 0, pitch: 0, spin: 0 }, turn: { yaw: -32, pitch: 9, spin: 1 } }

/** Kleuren van de onderdelen; het frame volgt je fiets. */
export function palette (look = {}) {
  return {
    m_frame: [look.frame || '#F2F4FB', 0.32, 0.15], m_black: ['#16171B', 0.5, 0], m_rimgray: ['#2E3038', 0.3, 0.4], m_black2: ['#16171B', 0.4, 0.1],
    m_silver: ['#D6D8DE', 0.25, 1], m_matte: [look.tape || '#1A1C21', 0.8, 0], m_disc: ['#A4A7AE', 0.3, 1], m_rubber: ['#111215', 0.85, 0], m_spoke: ['#2A2C31', 0.4, 0.6],
    m_post: ['#2C2E33', 0.45, 0.6], m_chrome: ['#C4C7CE', 0.1, 1], m_grip: ['#222', 0.6, 0], m_silver2: ['#AAADB4', 0.3, 1], m_gray: ['#55585F', 0.5, 0],
  }
}

/* ---------- alles hieronder heeft WebGL nodig ---------- */

const RAD = Math.PI / 180

export async function createBike (canvas, { url, look, onFrame }) {
  const [THREE, { GLTFLoader }] = await Promise.all([import('three'), import('three/examples/jsm/loaders/GLTFLoader.js')])
  const R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  R.outputColorSpace = THREE.SRGBColorSpace
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap
  R.setClearColor(0x000000, 0)

  const S = new THREE.Scene()
  S.add(new THREE.HemisphereLight('#ffffff', '#2a3bd0', 1.3))
  const key = new THREE.DirectionalLight('#ffffff', 2.6); key.position.set(4, 5, -2)
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5
  Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 2, bottom: -2, near: 1, far: 14 })
  S.add(key)
  const rim = new THREE.DirectionalLight('#cfe0ff', 1.4); rim.position.set(-3, 2.5, 3); S.add(rim)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), new THREE.ShadowMaterial({ color: '#050A3C', opacity: 0.32 }))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.068; ground.receiveShadow = true; S.add(ground)

  const gltf = await new GLTFLoader().loadAsync(url)
  const bike = gltf.scene
  const mats = {}
  bike.traverse(o => {
    if (!o.isMesh) return
    const n = o.material.name
    mats[n] ||= new THREE.MeshStandardMaterial({ name: n })
    o.material = mats[n]; o.castShadow = true
  })
  const paint = lk => { for (const [n, [c, r, m]] of Object.entries(palette(lk))) if (mats[n]) Object.assign(mats[n], { roughness: r, metalness: m }).color.set(c) }
  paint(look)
  const wheels = ['wheel_front', 'wheel_rear'].map(n => bike.getObjectByName(n)).filter(Boolean)

  // draaipunt in het midden tussen de assen; de camera zet de assen waar ze in de tekening staan
  const pivot = new THREE.Group(), mid = new THREE.Vector3(0, (AXLES.front[1] + AXLES.rear[1]) / 2, (AXLES.front[2] + AXLES.rear[2]) / 2)
  bike.position.sub(mid); pivot.add(bike); S.add(pivot)
  const fov = 20, aspect = SVG_FIT.w / SVG_FIT.h
  const viewW = (AXLES.rear[2] - AXLES.front[2]) / ((SVG_FIT.front[0] - SVG_FIT.rear[0]) / SVG_FIT.w) / SCALE
  const dist = viewW / (2 * Math.tan(fov / 2 * RAD) * aspect)
  const shiftX = ((SVG_FIT.w / 2) - (SVG_FIT.rear[0] + SVG_FIT.front[0]) / 2 - OFFSET[0]) / SVG_FIT.w * viewW    // naar voren (= -z)
  const shiftY = (SVG_FIT.rear[1] + OFFSET[1] - SVG_FIT.h / 2) / SVG_FIT.h * (viewW / aspect)                    // as onder het midden
  const C = new THREE.PerspectiveCamera(fov, aspect, 0.1, 40)
  const target = new THREE.Vector3(0, shiftY, -shiftX)
  const place = pitch => { C.position.set(target.x + dist * Math.cos(pitch * RAD), target.y + dist * Math.sin(pitch * RAD), target.z); C.lookAt(target) }
  place(0)

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const cur = { ...POSES.rest }
  let tgt = { ...POSES.rest }, raf = 0, last = 0, hold = false, roll = 0
  const apply = () => {
    pivot.rotation.y = cur.yaw * RAD
    place(cur.pitch)
    wheels.forEach(w => { w.rotation.x = roll })
    R.render(S, C)
    onFrame?.()
  }
  function loop (t) {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t
    let done = true
    if (!hold) {
      const f = 1 - Math.exp(-dt * 2.6)
      for (const k of ['yaw', 'pitch', 'spin']) { const d = tgt[k] - cur[k]; if (Math.abs(d) > 1e-3) { cur[k] += d * f; done = false } else cur[k] = tgt[k] }
    }
    if (cur.spin > 0.01 && !hold) { roll -= dt * 1.6 * cur.spin; done = false }   // vooruit rollen: wielen draaien met de klok mee van opzij
    apply()
    raf = done ? 0 : requestAnimationFrame(loop)
    if (!raf) last = 0
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }
  const v3 = new THREE.Vector3()

  return {
    set (state) {
      tgt = { ...POSES[state] || POSES.rest }
      if (still) { Object.assign(cur, tgt, { spin: 0 }); apply() } else kick()
    },
    /** Beweging even stilzetten (open kaartje of ingezoomd), zodat de punten blijven staan. */
    hold (on) { hold = on; if (!on) kick() },
    /** w, h = maat van de tekening; het canvas is (1 + 2·PAD) groter en de camera kijkt even ver buiten de tekening. */
    resize (w, h) {
      const px = Math.round(w * PAD[0]), py = Math.round(h * PAD[1])
      R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w + 2 * px, h + 2 * py, false)
      C.aspect = aspect; C.setViewOffset(w, h, -px, -py, w + 2 * px, h + 2 * py)
      apply()
    },
    /** Schermpositie (px binnen het canvas) van elk onderdeel. */
    /** Schermpositie van elk onderdeel in px binnen de tekening (w × h), niet binnen het grotere canvas. */
    anchors (w, h) {
      bike.updateWorldMatrix(true, false)
      const px = Math.round(w * PAD[0]), py = Math.round(h * PAD[1]), W = w + 2 * px, H = h + 2 * py
      const out = {}
      for (const [k, p] of Object.entries(ANCHORS)) {
        v3.set(...p); bike.localToWorld(v3).project(C)
        out[k] = [(v3.x + 1) / 2 * W - px, (1 - v3.y) / 2 * H - py]
      }
      return out
    },
    recolor (lk) { paint(lk); apply() },
    dispose () {
      cancelAnimationFrame(raf)
      bike.traverse(o => o.isMesh && o.geometry.dispose())
      Object.values(mats).forEach(m => m.dispose())
      R.dispose()
    },
  }
}
