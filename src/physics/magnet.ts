import type { Vec } from './gravity'

/** Kutub titik. q positif = utara (U), negatif = selatan (S). */
export interface Pole extends Vec {
  q: number
}

/** Pelunak (px): mencegah gaya tak hingga saat kutub bersentuhan. */
const SOFT2 = 14 * 14

export function fieldAt(poles: Pole[], x: number, y: number): Vec {
  let bx = 0
  let by = 0
  for (const p of poles) {
    const dx = x - p.x
    const dy = y - p.y
    const r2 = dx * dx + dy * dy + SOFT2
    const s = p.q / (r2 * Math.sqrt(r2))
    bx += dx * s
    by += dy * s
  }
  return { x: bx, y: by }
}

function radial(on: Vec, from: Vec, strength: number, cap: number): Vec {
  const dx = on.x - from.x
  const dy = on.y - from.y
  const d = Math.hypot(dx, dy)
  if (d < 1e-6) return { x: 0, y: 0 }
  const f = Math.max(-cap, Math.min(cap, strength / (d * d + SOFT2)))
  return { x: (dx / d) * f, y: (dy / d) * f }
}

/** Gaya pada kutub `on` dari kutub `from`. */
export function poleForce(on: Pole, from: Pole, k: number, cap: number): Vec {
  return radial(on, from, k * on.q * from.q, cap)
}

/** Besi lunak selalu tertarik, apa pun kutubnya. */
export function ironForce(p: Vec, from: Pole, k: number, cap: number): Vec {
  return radial(p, from, -k * Math.abs(from.q), cap)
}
