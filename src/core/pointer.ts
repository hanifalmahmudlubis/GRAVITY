import type { Vec } from '../physics/gravity'

export interface PointerHandlers {
  /** Apakah sentuhan di titik ini milik meja (true) atau milik gulir halaman (false). */
  hit(p: Vec, touch: boolean): boolean
  down?(p: Vec): void
  move?(p: Vec, pressed: boolean): void
  /** v = kecepatan lepas dalam px/s. */
  up?(p: Vec, v: Vec): void
  leave?(): void
}

export function attachPointer(canvas: HTMLCanvasElement, h: PointerHandlers): void {
  let active: number | null = null
  let trail: { t: number; p: Vec }[] = []

  const at = (e: { clientX: number; clientY: number }): Vec => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const remember = (p: Vec) => {
    const t = performance.now()
    trail.push({ t, p })
    trail = trail.filter((s) => t - s.t < 90)
  }
  const release = (): Vec => {
    const now = performance.now()
    const recent = trail.filter((s) => now - s.t < 90)
    if (recent.length < 2) return { x: 0, y: 0 }
    const a = recent[0]
    const b = recent[recent.length - 1]
    const dt = Math.max((b.t - a.t) / 1000, 0.008)
    return { x: (b.p.x - a.p.x) / dt, y: (b.p.y - a.p.y) / dt }
  }

  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1 && h.hit(at(e.touches[0]), true)) e.preventDefault()
    },
    { passive: false },
  )
  canvas.addEventListener('pointerdown', (e) => {
    if (active !== null || e.button !== 0) return
    const p = at(e)
    if (!h.hit(p, e.pointerType !== 'mouse')) return
    active = e.pointerId
    canvas.setPointerCapture(e.pointerId)
    trail = []
    remember(p)
    h.down?.(p)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (active !== null && e.pointerId !== active) return
    const p = at(e)
    if (active !== null) remember(p)
    h.move?.(p, active !== null)
  })
  const end = (e: PointerEvent) => {
    if (e.pointerId !== active) return
    active = null
    h.up?.(at(e), release())
    if (e.pointerType !== 'mouse') h.leave?.()
  }
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('pointercancel', end)
  canvas.addEventListener('pointerleave', () => {
    if (active === null) h.leave?.()
  })
}
