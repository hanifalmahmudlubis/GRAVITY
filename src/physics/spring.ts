import type { Vec } from './gravity'

/** Percepatan pegas teredam menuju `target`, dibatasi sebesar `max`. */
export function springAccel(target: Vec, p: Vec, v: Vec, omega: number, zeta: number, max: number): Vec {
  const k = omega * omega
  const c = 2 * zeta * omega
  const a = { x: k * (target.x - p.x) - c * v.x, y: k * (target.y - p.y) - c * v.y }
  const size = Math.hypot(a.x, a.y)
  if (size <= max) return a
  return { x: (a.x / size) * max, y: (a.y / size) * max }
}
