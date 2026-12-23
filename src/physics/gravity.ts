export interface Vec {
  x: number
  y: number
}

/** Skala seluruh halaman: 100 piksel mewakili 1 meter. */
export const PX_PER_M = 100

export const PLANETS = {
  nol: { name: 'Nol', g: 0 },
  bulan: { name: 'Bulan', g: 1.62 },
  mars: { name: 'Mars', g: 3.72 },
  bumi: { name: 'Bumi', g: 9.81 },
  jupiter: { name: 'Jupiter', g: 24.79 },
} as const

/** Percepatan gravitasi (m/s²). 0 derajat ke bawah, 90 ke kanan. */
export function gravityVector(g: number, deg: number): Vec {
  const t = (deg * Math.PI) / 180
  return { x: g * Math.sin(t), y: g * Math.cos(t) }
}
