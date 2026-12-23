import { describe, expect, it } from 'vitest'
import { gravityVector } from '../src/physics/gravity'
import { springAccel } from '../src/physics/spring'
import { cursorAccel } from '../src/physics/cursor'
import { fieldAt, ironForce, poleForce, type Pole } from '../src/physics/magnet'
import { collide, energy, momentum, stepTrack, type Cart } from '../src/physics/track'
import { circularSpeed, fate, stepOrbit, type Sat, type Star } from '../src/physics/orbit'
import { LETTERS } from '../src/physics/letters'

const cart = (x: number, v: number, m: number): Cart => ({ x, v, m, w: 0.5 })

describe('gravitasi', () => {
  it('menunjuk ke bawah pada 0 derajat dan ke kanan pada 90', () => {
    expect(gravityVector(9.81, 0)).toEqual({ x: 0, y: 9.81 })
    const right = gravityVector(9.81, 90)
    expect(right.x).toBeCloseTo(9.81)
    expect(right.y).toBeCloseTo(0)
  })
})

describe('pegas pegangan', () => {
  it('menarik ke arah sasaran dan tidak melebihi batas', () => {
    const a = springAccel({ x: 10, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, 10, 1, 300)
    expect(a.x).toBeCloseTo(300)
    expect(springAccel({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, 10, 1, 300).x).toBeCloseTo(100)
  })
})

describe('gaya kursor', () => {
  const c = { x: 0, y: 0 }
  it('tarik mendekat, tolak menjauh, pusar tegak lurus', () => {
    const p = { x: 50, y: 0 }
    expect(cursorAccel('tarik', 100, c, p, 100).x).toBeLessThan(0)
    expect(cursorAccel('tolak', 100, c, p, 100).x).toBeGreaterThan(0)
    const swirl = cursorAccel('pusar', 100, c, p, 100)
    expect(swirl.x).toBeCloseTo(0)
    expect(Math.abs(swirl.y)).toBeGreaterThan(0)
  })
  it('nol di luar radius, dan terhingga tepat di kursor', () => {
    expect(cursorAccel('tarik', 100, c, { x: 101, y: 0 }, 100)).toEqual({ x: 0, y: 0 })
    const at = cursorAccel('tolak', 100, c, c, 100)
    expect(Number.isFinite(at.x) && Number.isFinite(at.y)).toBe(true)
  })
})

describe('magnet', () => {
  const n: Pole = { x: 0, y: 0, q: 1 }
  it('kutub senama menolak, berlainan menarik', () => {
    expect(poleForce({ x: 50, y: 0, q: 1 }, n, 1e5, 1e9).x).toBeGreaterThan(0)
    expect(poleForce({ x: 50, y: 0, q: -1 }, n, 1e5, 1e9).x).toBeLessThan(0)
  })
  it('aksi sama dengan reaksi', () => {
    const a: Pole = { x: 12, y: 34, q: 2 }
    const b: Pole = { x: -40, y: 7, q: -1 }
    const ab = poleForce(a, b, 1e5, 1e9)
    const ba = poleForce(b, a, 1e5, 1e9)
    expect(ab.x + ba.x).toBeCloseTo(0)
    expect(ab.y + ba.y).toBeCloseTo(0)
  })
  it('besi ditarik oleh kedua kutub', () => {
    expect(ironForce({ x: 50, y: 0 }, n, 1e5, 1e9).x).toBeLessThan(0)
    expect(ironForce({ x: 50, y: 0 }, { ...n, q: -1 }, 1e5, 1e9).x).toBeLessThan(0)
  })
  it('medan di tengah magnet batang mengarah dari U ke S', () => {
    const b = fieldAt([{ x: -40, y: 0, q: 1 }, { x: 40, y: 0, q: -1 }], 0, 0)
    expect(b.x).toBeGreaterThan(0)
    expect(b.y).toBeCloseTo(0)
  })
  it('titik berimpit tetap terhingga dan gaya dibatasi', () => {
    const f = poleForce({ ...n }, n, 1e5, 10)
    expect(Number.isFinite(f.x) && Number.isFinite(f.y)).toBe(true)
    const near = poleForce({ x: 1, y: 0, q: 1 }, n, 1e9, 10)
    expect(Math.hypot(near.x, near.y)).toBeLessThanOrEqual(10.0001)
  })
})

describe('tumbukan', () => {
  it.each([0, 0.5, 1])('momentum kekal untuk e = %s', (e) => {
    const a = cart(1, 3, 2)
    const b = cart(1.5, -1, 5)
    const before = momentum([a, b])
    collide(a, b, e)
    expect(momentum([a, b])).toBeCloseTo(before)
  })
  it('energi kekal hanya bila lenting sempurna', () => {
    const make = () => [cart(1, 3, 2), cart(1.5, -1, 5)]
    const [a, b] = make()
    const before = energy([a, b])
    collide(a, b, 1)
    expect(energy([a, b])).toBeCloseTo(before)
    const [c, d] = make()
    collide(c, d, 0.4)
    expect(energy([c, d])).toBeLessThan(before)
  })
  it('massa sama bertukar laju', () => {
    const a = cart(1, 4, 1)
    const b = cart(1.5, 0, 1)
    collide(a, b, 1)
    expect(a.v).toBeCloseTo(0)
    expect(b.v).toBeCloseTo(4)
  })
  it('kereta tidak pernah saling tembus atau keluar rel', () => {
    const carts = [cart(1, 40, 1), cart(4, -35, 6)]
    let hits = 0
    for (let i = 0; i < 5000; i++) {
      if (stepTrack(carts, 8, 0.9, 1 / 120)) hits++
      expect(carts[1].x - carts[0].x).toBeGreaterThanOrEqual(0.5 - 1e-6)
      expect(carts[0].x).toBeGreaterThanOrEqual(0.25 - 1e-6)
      expect(carts[1].x).toBeLessThanOrEqual(7.75 + 1e-6)
    }
    expect(hits).toBeGreaterThan(0)
  })
  it('kereta yang ditaruh menimpa kereta lain dipisahkan', () => {
    const carts = [cart(7.9, 0, 1), cart(7.7, 0, 1)]
    stepTrack(carts, 8, 1, 1 / 120)
    expect(carts[1].x - carts[0].x).toBeGreaterThanOrEqual(0.5 - 1e-6)
    expect(carts[1].x).toBeLessThanOrEqual(7.75 + 1e-6)
  })
})

describe('orbit', () => {
  const star: Star = { x: 0, y: 0, gm: 4e6, r: 24 }
  const at = (v: number): Sat => ({ x: 200, y: 0, vx: 0, vy: v })
  it('laju lingkaran menjaga jarak selama satu putaran', () => {
    const v = circularSpeed(star.gm, 200)
    const s = at(v)
    const period = (2 * Math.PI * 200) / v
    for (let t = 0; t < period; t += 1 / 120) {
      stepOrbit(star, s, 1 / 120)
      expect(Math.hypot(s.x, s.y)).toBeGreaterThan(198)
      expect(Math.hypot(s.x, s.y)).toBeLessThan(202)
    }
  })
  it('meramal nasib satelit', () => {
    const v = circularSpeed(star.gm, 200)
    expect(fate(star, at(v))).toBe('orbit')
    expect(fate(star, at(v * 0.1))).toBe('jatuh')
    expect(fate(star, at(v * 1.4))).toBe('orbit')
    expect(fate(star, at(v * 1.42))).toBe('lepas')
  })
  it('dilempar lurus ke bintang berarti jatuh, walau sangat cepat', () => {
    expect(fate(star, { x: 200, y: 0, vx: -9000, vy: 0 })).toBe('jatuh')
    expect(fate(star, { x: 200, y: 0, vx: 9000, vy: 0 })).toBe('lepas')
  })
})

describe('huruf', () => {
  it('memuat ketujuh huruf GRAVITY di dalam kotaknya', () => {
    for (const ch of 'GRAVITY') {
      const l = LETTERS[ch]
      expect(l, ch).toBeDefined()
      for (const p of l.strokes.flat()) {
        expect(p.x).toBeGreaterThanOrEqual(0)
        expect(p.x).toBeLessThanOrEqual(l.width)
        expect(p.y).toBeGreaterThanOrEqual(0)
        expect(p.y).toBeLessThanOrEqual(1)
      }
    }
  })
})
