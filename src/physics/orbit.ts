import type { Vec } from './gravity'

/** gm dalam px³/s², r jari-jari bintang dalam px. */
export interface Star extends Vec {
  gm: number
  r: number
}

export interface Sat extends Vec {
  vx: number
  vy: number
}

export type Fate = 'orbit' | 'jatuh' | 'lepas'

export const circularSpeed = (gm: number, r: number) => Math.sqrt(gm / r)

function pull(star: Star, x: number, y: number): Vec {
  const dx = star.x - x
  const dy = star.y - y
  const r2 = Math.max(dx * dx + dy * dy, 1)
  const s = star.gm / (r2 * Math.sqrt(r2))
  return { x: dx * s, y: dy * s }
}

/** Leapfrog (kick-drift-kick): energi tidak hanyut walau berputar lama. */
export function stepOrbit(star: Star, sat: Sat, dt: number): void {
  const a = pull(star, sat.x, sat.y)
  sat.vx += (a.x * dt) / 2
  sat.vy += (a.y * dt) / 2
  sat.x += sat.vx * dt
  sat.y += sat.vy * dt
  const b = pull(star, sat.x, sat.y)
  sat.vx += (b.x * dt) / 2
  sat.vy += (b.y * dt) / 2
}

/** Nasib satelit dari energi dan momentum sudutnya, tanpa perlu disimulasikan. */
export function fate(star: Star, sat: Sat): Fate {
  const rx = sat.x - star.x
  const ry = sat.y - star.y
  const r = Math.max(Math.hypot(rx, ry), 1e-6)
  if (r <= star.r) return 'jatuh'
  const e = (sat.vx * sat.vx + sat.vy * sat.vy) / 2 - star.gm / r
  const h = rx * sat.vy - ry * sat.vx
  const ecc = Math.sqrt(Math.max(0, 1 + (2 * e * h * h) / (star.gm * star.gm)))
  const nearest = (h * h) / star.gm / (1 + ecc)
  const inward = rx * sat.vx + ry * sat.vy < 0
  if (nearest <= star.r && (e < 0 || inward)) return 'jatuh'
  return e >= 0 ? 'lepas' : 'orbit'
}
