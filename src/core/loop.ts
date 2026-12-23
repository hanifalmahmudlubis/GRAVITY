export const DT = 1 / 120
const MAX_STEPS = 8

/** Ubah waktu nyata menjadi langkah tetap. Kelebihan waktu dibuang, bukan dikejar. */
export function advance(rest: number, elapsed: number): { steps: number; rest: number } {
  const total = rest + elapsed
  const steps = Math.floor(total / DT + 1e-9)
  if (steps > MAX_STEPS) return { steps: MAX_STEPS, rest: 0 }
  return { steps, rest: Math.max(0, total - steps * DT) }
}

interface Entry {
  step: (dt: number) => void
  draw: () => void
  visible: boolean
  rest: number
}

const entries: Entry[] = []
let paused = false
let last = 0
let running = false

export const isPaused = () => paused
export function setPaused(value: boolean): void {
  paused = value
}

function frame(now: number): void {
  const elapsed = (now - last) / 1000
  last = now
  let any = false
  for (const e of entries) {
    if (!e.visible) continue
    any = true
    if (!paused) {
      const r = advance(e.rest, elapsed)
      e.rest = r.rest
      for (let i = 0; i < r.steps; i++) e.step(DT)
    }
    e.draw()
  }
  running = any
  if (any) requestAnimationFrame(frame)
}

/** Jalankan satu meja. Berhenti total saat elemennya keluar dari layar. */
export function runLoop(el: Element, step: (dt: number) => void, draw: () => void, onFirstSeen?: () => void): void {
  const entry: Entry = { step, draw, visible: false, rest: 0 }
  let seen = false
  entries.push(entry)
  new IntersectionObserver(
    ([o]) => {
      entry.visible = o.isIntersecting
      if (!o.isIntersecting) return
      if (!seen && o.intersectionRatio >= 0.35) {
        seen = true
        onFirstSeen?.()
      }
      if (!running) {
        running = true
        last = performance.now()
        requestAnimationFrame(frame)
      }
    },
    { threshold: [0, 0.35] },
  ).observe(el)
}
