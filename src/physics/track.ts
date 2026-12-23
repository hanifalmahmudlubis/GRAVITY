/** Kereta di rel udara. Satuan SI: meter, m/s, kg. */
export interface Cart {
  x: number
  v: number
  m: number
  w: number
}

export const momentum = (carts: Cart[]) => carts.reduce((s, c) => s + c.m * c.v, 0)
export const energy = (carts: Cart[]) => carts.reduce((s, c) => s + 0.5 * c.m * c.v * c.v, 0)

/** Tumbukan satu dimensi dengan kelentingan e. */
export function collide(a: Cart, b: Cart, e: number): void {
  const total = a.m + b.m
  const p = a.m * a.v + b.m * b.v
  const rel = a.v - b.v
  a.v = (p - b.m * e * rel) / total
  b.v = (p + a.m * e * rel) / total
}

/**
 * Majukan dua kereta satu langkah. Urutan array = urutan di rel (kiri, kanan),
 * jadi kereta yang sangat cepat pun tidak bisa bertukar tempat.
 * Mengembalikan true bila kedua kereta bertumbukan pada langkah ini.
 */
export function stepTrack(carts: Cart[], length: number, e: number, dt: number, onHit?: () => void): boolean {
  const [a, b] = carts
  a.x += a.v * dt
  b.x += b.v * dt

  const gap = (a.w + b.w) / 2
  let hit = false
  const overlap = gap - (b.x - a.x)
  if (overlap >= 0) {
    if (a.v - b.v > 1e-6) {
      onHit?.()
      collide(a, b, e)
      hit = true
    }
    a.x -= overlap / 2
    b.x += overlap / 2
  }

  const left = a.w / 2
  const right = length - b.w / 2
  if (a.x <= left && a.v < 0) a.v = -a.v
  if (b.x >= right && b.v > 0) b.v = -b.v
  a.x = Math.max(a.x, left)
  b.x = Math.min(Math.max(b.x, a.x + gap), right)
  a.x = Math.min(a.x, b.x - gap)
  return hit
}
