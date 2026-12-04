// Lightweight procedural Web Audio tactile SFX for blind-box tearing, spring pull, pop & flip.
let ctx: AudioContext | null = null
let muted = false

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AC) ctx = new AC()
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {})
    return ctx
  } catch {
    return null
  }
}

export function setGachaMuted(v: boolean) { muted = v }
export function isGachaMuted() { return muted }

/** Crisp foil-ribbon tear tick played every ~5% slider progress */
export function playTearTick(progress: number) {
  const c = getCtx()
  if (!c) return
  const now = c.currentTime
  const bufSize = Math.floor(c.sampleRate * 0.025)
  const buf = c.createBuffer(1, bufSize, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize)
  const src = c.createBufferSource()
  src.buffer = buf
  const filt = c.createBiquadFilter()
  filt.type = 'bandpass'
  filt.frequency.value = 1800 + progress * 2400
  filt.Q.value = 2.4
  const gain = c.createGain()
  gain.gain.setValueAtTime(0.08, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025)
  src.connect(filt).connect(gain).connect(c.destination)
  src.start(now)
}

/** Metallic spring tension click played during Stage 2 pull-down */
export function playSpringTick(progress: number) {
  const c = getCtx()
  if (!c) return
  const now = c.currentTime
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(220 + progress * 260, now)
  osc.frequency.exponentialRampToValueAtTime(140 + progress * 180, now + 0.04)
  gain.gain.setValueAtTime(0.055, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045)
  osc.connect(gain).connect(c.destination)
  osc.start(now)
  osc.stop(now + 0.05)
}

/** Satisfying lid-pop + crystalline chord when card launches out */
export function playBoxPop() {
  const c = getCtx()
  if (!c) return
  const now = c.currentTime
  // Low spring thump
  const pop = c.createOscillator()
  const popG = c.createGain()
  pop.type = 'sine'
  pop.frequency.setValueAtTime(150, now)
  pop.frequency.exponentialRampToValueAtTime(480, now + 0.08)
  pop.frequency.exponentialRampToValueAtTime(90, now + 0.22)
  popG.gain.setValueAtTime(0.18, now)
  popG.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
  pop.connect(popG).connect(c.destination)
  pop.start(now)
  pop.stop(now + 0.25)

  // Crystal sparkle triad
  ;[523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = 'sine'
    const t0 = now + idx * 0.045
    osc.frequency.setValueAtTime(freq, t0)
    g.gain.setValueAtTime(0.001, t0)
    g.gain.linearRampToValueAtTime(0.07, t0 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42)
    osc.connect(g).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + 0.44)
  })
}

/** Shimmering morph sound when card materializes into 3D figurine or toggles */
export function playMorphChime(isRare = false) {
  const c = getCtx()
  if (!c) return
  const now = c.currentTime
  const notes = isRare ? [587.33, 739.99, 880, 1174.66, 1479.98] : [440, 554.37, 659.25, 880]
  notes.forEach((f, idx) => {
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = 'triangle'
    const t0 = now + idx * 0.055
    osc.frequency.setValueAtTime(f, t0)
    g.gain.setValueAtTime(0.001, t0)
    g.gain.linearRampToValueAtTime(0.065, t0 + 0.015)
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.48)
    osc.connect(g).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + 0.5)
  })
}
