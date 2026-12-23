import type { Vec } from './gravity'

export type CursorMode = 'tarik' | 'tolak' | 'pusar'

/** Percepatan pada titik `p` akibat kursor. Melemah kuadratik, nol di luar radius. */
export function cursorAccel(mode: CursorMode, power: number, cursor: Vec, p: Vec, radius: number): Vec {
  const dx = cursor.x - p.x
  const dy = cursor.y - p.y
  const d = Math.hypot(dx, dy)
  if (d >= radius || d < 1e-6) return { x: 0, y: 0 }
  const fall = 1 - d / radius
  const a = (power * fall * fall) / d
  if (mode === 'tarik') return { x: dx * a, y: dy * a }
  if (mode === 'tolak') return { x: -dx * a, y: -dy * a }
  return { x: dy * a, y: -dx * a }
}
