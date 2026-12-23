import { describe, expect, it } from 'vitest'
import Matter from 'matter-js'
import { advance, DT } from '../src/core/loop'
import { applyAccel, Grab, makeLetter, makeRoom, setGravity } from '../src/core/world'

const step = (engine: Matter.Engine, n: number, each?: () => void) => {
  for (let i = 0; i < n; i++) {
    each?.()
    Matter.Engine.update(engine, DT * 1000)
  }
}

describe('loop', () => {
  it('membuang waktu yang tertinggal setelah tab lama tak aktif', () => {
    const r = advance(0, 60)
    expect(r.steps).toBeLessThanOrEqual(8)
    expect(r.rest).toBeLessThan(DT)
  })
  it('60 bingkai per detik menghasilkan 120 langkah', () => {
    let rest = 0
    let total = 0
    for (let i = 0; i < 60; i++) {
      const r = advance(rest, 1 / 60)
      rest = r.rest
      total += r.steps
    }
    expect(Math.abs(total - 120)).toBeLessThanOrEqual(1)
  })
})

describe('dunia', () => {
  it('jatuh bebas satu detik di Bumi menempuh setengah g t kuadrat', () => {
    const engine = Matter.Engine.create()
    setGravity(engine, { x: 0, y: 9.81 })
    const ball = Matter.Bodies.circle(0, 0, 20, { frictionAir: 0 })
    Matter.Composite.add(engine.world, ball)
    step(engine, 120)
    const expected = 0.5 * 9.81 * 100
    expect(Math.abs(ball.position.y - expected) / expected).toBeLessThan(0.02)
  })

  it('applyAccel memberi percepatan dalam m/s² tanpa peduli massa', () => {
    const engine = Matter.Engine.create()
    setGravity(engine, { x: 0, y: 0 })
    const heavy = Matter.Bodies.rectangle(0, 0, 80, 80, { frictionAir: 0, density: 0.01 })
    Matter.Composite.add(engine.world, heavy)
    step(engine, 120, () => applyAccel(heavy, { x: 2, y: 0 }))
    expect(heavy.position.x).toBeGreaterThan(97)
    expect(heavy.position.x).toBeLessThan(103)
  })

  it('huruf yang dilempar 60 m/s tetap di dalam ruangan', () => {
    const engine = Matter.Engine.create()
    setGravity(engine, { x: 0, y: 9.81 })
    const room = makeRoom(engine)
    room.resize(800, 500)
    const g = makeLetter('G', 120)
    Matter.Composite.add(engine.world, g.body)
    Matter.Body.setPosition(g.body, { x: 400, y: 250 })
    Matter.Body.setVelocity(g.body, { x: 100, y: -60 })
    step(engine, 600, () => room.contain([g.body]))
    expect(g.body.position.x).toBeGreaterThan(0)
    expect(g.body.position.x).toBeLessThan(800)
    expect(g.body.position.y).toBeGreaterThan(0)
    expect(g.body.position.y).toBeLessThan(500)
  })

  it('pegangan membawa benda ke kursor lalu melemparnya saat dilepas', () => {
    const engine = Matter.Engine.create()
    setGravity(engine, { x: 0, y: 9.81 })
    const box = Matter.Bodies.rectangle(100, 100, 60, 60)
    Matter.Composite.add(engine.world, box)
    const grab = new Grab()
    grab.start(box, { x: 100, y: 100 })
    grab.move({ x: 300, y: 100 })
    step(engine, 10, () => grab.apply(1))
    const speed = grab.end()
    expect(speed).toBeGreaterThan(3)
    expect(box.velocity.x).toBeGreaterThan(0)
  })

  it('pegangan menahan benda melawan gravitasi dengan gaya kira-kira m g', () => {
    const engine = Matter.Engine.create()
    setGravity(engine, { x: 0, y: 9.81 })
    const box = Matter.Bodies.rectangle(100, 100, 60, 60)
    Matter.Composite.add(engine.world, box)
    const grab = new Grab()
    grab.start(box, { x: 100, y: 100 })
    step(engine, 480, () => grab.apply(1))
    expect(Math.abs(box.position.y - 100)).toBeLessThan(6)
    expect(grab.newtons / (box.mass * 9.81)).toBeCloseTo(1, 1)
  })
})
