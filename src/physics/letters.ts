import type { Vec } from './gravity'

export interface Glyph {
  width: number
  strokes: Vec[][]
}

/** Tebal goresan relatif terhadap tinggi huruf. */
export const STROKE = 0.2

const p = (x: number, y: number): Vec => ({ x, y })
const arc = (cx: number, cy: number, rx: number, ry: number, degs: number[]): Vec[] =>
  degs.map((d) => p(cx + rx * Math.cos((d * Math.PI) / 180), cy - ry * Math.sin((d * Math.PI) / 180)))

/**
 * Huruf sebagai garis tengah goresan bertebal tetap, seperti jalur mata bor
 * pada panel ukiran. Garis yang sama dipakai untuk gambar dan tumbukan.
 */
export const LETTERS: Record<string, Glyph> = {
  G: {
    width: 0.86,
    strokes: [[...arc(0.44, 0.5, 0.34, 0.4, [40, 65, 90, 115, 140, 165, 195, 220, 245, 270, 295, 322]), p(0.76, 0.54), p(0.5, 0.54)]],
  },
  R: {
    width: 0.78,
    strokes: [
      [p(0.1, 0.9), p(0.1, 0.1), p(0.42, 0.1), ...arc(0.42, 0.33, 0.25, 0.23, [60, 30, 0, -30, -60]), p(0.42, 0.56), p(0.1, 0.56)],
      [p(0.42, 0.56), p(0.68, 0.9)],
    ],
  },
  A: {
    width: 0.88,
    strokes: [
      [p(0.1, 0.9), p(0.44, 0.1), p(0.78, 0.9)],
      [p(0.21, 0.64), p(0.67, 0.64)],
    ],
  },
  V: { width: 0.88, strokes: [[p(0.1, 0.1), p(0.44, 0.9), p(0.78, 0.1)]] },
  I: { width: 0.2, strokes: [[p(0.1, 0.1), p(0.1, 0.9)]] },
  T: {
    width: 0.82,
    strokes: [
      [p(0.1, 0.1), p(0.72, 0.1)],
      [p(0.41, 0.1), p(0.41, 0.9)],
    ],
  },
  Y: {
    width: 0.86,
    strokes: [
      [p(0.1, 0.1), p(0.43, 0.52), p(0.76, 0.1)],
      [p(0.43, 0.52), p(0.43, 0.9)],
    ],
  },
}
