import Matter from 'matter-js'
import { attachPointer } from '../core/pointer'
import { runLoop } from '../core/loop'
import { createStage, token } from '../core/stage'
import { applyAccel, Grab, makeRoom, setGravity, throwBody, toWorld, velocityOf } from '../core/world'
import type { Vec } from '../physics/gravity'
import { fieldAt, ironForce, poleForce, type Pole } from '../physics/magnet'
import { $, bindRange, click } from '../ui/dom'
import { at, drawMagnet, drawSteelBall } from './draw'

const { Bodies, Body, Composite, Engine, Query } = Matter

interface Magnet {
  body: Matter.Body
  flipped: boolean
}

const K = 1.5e6
const K_IRON = 1.3e5
const CAP = 420
const CAP_IRON = 34
/** Gesekan statis meja: di bawah percepatan ini benda diam tetap diam. */
const STICK = 2.4
const MAX_MAGNETS = 5
const LEVELS = 6

export function createMagnets(): void {
  const engine = Engine.create({ positionIterations: 10 })
  setGravity(engine, { x: 0, y: 0 })
  const room = makeRoom(engine)
  const grab = new Grab()
  const color = { ink: token('ink'), paper: token('paper'), steel: token('steel'), force: token('force') }

  let magnets: Magnet[] = []
  let balls: Matter.Body[] = []
  let grains: Vec[] = []
  let selected = 0
  let strength = 1
  let L = 170
  let H = 44
  let R = 12
  let lastWidth = 0

  const addMagnet = (x: number, y: number, angle: number) => {
    const body = Bodies.rectangle(x, y, L, H, { density: 0.0008, friction: 0.2, frictionAir: 0.09, restitution: 0.05 })
    Body.setAngle(body, angle)
    magnets.push({ body, flipped: false })
    Composite.add(engine.world, body)
  }

  const build = () => {
    grab.end()
    Composite.clear(engine.world, false)
    const { width: w, height: h } = stage
    room.resize(w, h)
    magnets = []
    selected = 0
    const small = w < 620
    L = small ? 118 : 170
    H = small ? 34 : 44
    R = small ? 9 : 12
    if (small) {
      addMagnet(w * 0.42, h * 0.22, -0.2)
      addMagnet(w * 0.58, h * 0.78, 2.9)
    } else {
      addMagnet(w * 0.3, h * 0.36, -0.35)
      addMagnet(w * 0.68, h * 0.66, 2.5)
    }
    balls = [[0.12, 0.8], [0.2, 0.88], [0.5, 0.12], [0.88, 0.2], [0.92, 0.88], [0.45, 0.9]].map(([x, y]) =>
      Bodies.circle(w * x, h * y, R, { density: 0.001, frictionAir: 0.07, restitution: 0.2 }),
    )
    Composite.add(engine.world, balls)

    const gap = small ? 19 : 24
    grains = []
    let row = 0
    for (let y = gap / 2; y < h; y += gap * 0.87, row++) {
      for (let x = row % 2 ? gap : gap / 2; x < w; x += gap) {
        // Sedikit acak tetapi tetap, supaya terlihat ditabur, bukan dicetak.
        const j = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
        const r = j - Math.floor(j)
        grains.push({ x: x + (r - 0.5) * gap * 0.5, y: y + (((r * 7) % 1) - 0.5) * gap * 0.5 })
      }
    }
  }

  const stage = createStage($<HTMLCanvasElement>('magnets'), (s) => {
    if (s.width === lastWidth) return room.resize(s.width, s.height)
    lastWidth = s.width
    queueMicrotask(build)
  })

  const polesOf = (m: Magnet): Pole[] => {
    const d = L * 0.43
    const q = m.flipped ? -1 : 1
    return [{ ...toWorld(m.body, { x: d, y: 0 }), q }, { ...toWorld(m.body, { x: -d, y: 0 }), q: -q }]
  }

  const step = (dt: number) => {
    // Magnet kecil di layar kecil dilemahkan, supaya jangkauannya sebanding dengan ukuran meja.
    const power = strength * (L / 170) ** 3
    const all = magnets.map(polesOf)
    const loads = new Map<Matter.Body, { f: Vec; at: Vec }[]>()
    const load = (b: Matter.Body, f: Vec, p: Vec) => {
      const list = loads.get(b) ?? []
      list.push({ f, at: p })
      loads.set(b, list)
    }
    for (let i = 0; i < magnets.length; i++) {
      for (let j = i + 1; j < magnets.length; j++) {
        for (const a of all[i]) {
          for (const b of all[j]) {
            const f = poleForce(a, b, K * power, CAP * power)
            load(magnets[i].body, f, a)
            load(magnets[j].body, { x: -f.x, y: -f.y }, b)
          }
        }
      }
      for (const ball of balls) {
        for (const a of all[i]) {
          const f = ironForce(ball.position, a, K_IRON * power, CAP_IRON * power)
          load(ball, f, ball.position)
          load(magnets[i].body, { x: -f.x, y: -f.y }, a)
        }
      }
    }
    for (const [b, list] of loads) {
      const fx = list.reduce((s, l) => s + l.f.x, 0)
      const fy = list.reduce((s, l) => s + l.f.y, 0)
      const v = velocityOf(b)
      if (b !== grab.body && Math.hypot(fx, fy) / b.mass < STICK && Math.hypot(v.x, v.y) < 0.08) continue
      for (const l of list) applyAccel(b, { x: l.f.x / b.mass, y: l.f.y / b.mass }, l.at)
    }
    grab.apply(1)
    Engine.update(engine, dt * 1000)
    room.contain([...magnets.map((m) => m.body), ...balls])
  }

  const draw = () => {
    stage.begin()
    const { ctx } = stage
    const poles = magnets.flatMap(polesOf)
    const buckets = Array.from({ length: LEVELS }, () => new Path2D())
    const half = stage.width < 620 ? 7 : 9
    for (const p of grains) {
      const b = fieldAt(poles, p.x, p.y)
      const m = Math.hypot(b.x, b.y) * strength
      const level = Math.min(LEVELS - 1, Math.floor(LEVELS * Math.min(0.999, (m * 9000) ** 0.42)))
      const s = m > 1e-12 ? 1 / Math.hypot(b.x, b.y) : 0
      const len = half * (0.55 + (0.45 * level) / (LEVELS - 1))
      const dx = s ? b.x * s * len : len
      const dy = s ? b.y * s * len : 0
      buckets[s ? level : 0].moveTo(p.x - dx, p.y - dy)
      buckets[s ? level : 0].lineTo(p.x + dx, p.y + dy)
    }
    ctx.strokeStyle = color.ink
    ctx.lineCap = 'round'
    buckets.forEach((path, i) => {
      const t = i / (LEVELS - 1)
      ctx.globalAlpha = 0.16 + 0.84 * t
      ctx.lineWidth = 1.3 + 1.9 * t
      ctx.stroke(path)
    })
    ctx.globalAlpha = 1
    for (const b of balls) at(ctx, b.position, 0, () => drawSteelBall(ctx, R, color.steel, color.paper))
    magnets.forEach((m, i) =>
      at(ctx, m.body.position, m.body.angle, () => {
        ctx.fillStyle = i === selected ? color.force : color.paper
        const b = i === selected ? 5 : 3
        ctx.fillRect(-L / 2 - b, -H / 2 - b, L + b * 2, H + b * 2)
        drawMagnet(ctx, L, H, m.flipped)
      }),
    )
  }

  const find = (p: Vec, touch: boolean): Matter.Body | undefined => {
    const r = touch ? 14 : 4
    const bodies = [...magnets.map((m) => m.body), ...balls]
    for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      const b = Query.point(bodies, { x: p.x + dx, y: p.y + dy })[0]
      if (b) return b
    }
  }
  attachPointer(stage.canvas, {
    hit: (p, touch) => !!find(p, touch),
    down(p) {
      const body = find(p, true)
      if (!body) return
      const i = magnets.findIndex((m) => m.body === body)
      if (i >= 0) selected = i
      grab.start(body, p)
      stage.canvas.style.cursor = 'grabbing'
    },
    move(p, down) {
      if (grab.body) grab.move({ x: Math.max(0, Math.min(stage.width, p.x)), y: Math.max(0, Math.min(stage.height, p.y)) })
      else if (!down) stage.canvas.style.cursor = find(p, false) ? 'grab' : 'default'
    },
    up() {
      grab.end()
      stage.canvas.style.cursor = 'default'
    },
  })

  const flip = () => {
    const m = magnets[selected]
    if (m) m.flipped = !m.flipped
  }
  const turn = () => {
    const m = magnets[selected]
    if (m) Body.setAngle(m.body, m.body.angle + Math.PI / 4)
  }
  click('flip', flip)
  click('turn', turn)
  click('tidy', () => {
    build()
    more()
  })
  const more = () => {
    $<HTMLButtonElement>('more').disabled = magnets.length >= MAX_MAGNETS
  }
  click('more', () => {
    if (magnets.length >= MAX_MAGNETS) return
    addMagnet(stage.width * (0.3 + Math.random() * 0.4), stage.height * 0.5, Math.random() * Math.PI)
    selected = magnets.length - 1
    more()
  })
  bindRange('mk', (v) => `${Math.round(v * 100)}%`, (v) => (strength = v))

  stage.canvas.addEventListener('keydown', (e) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    const m = magnets[selected]
    const key = e.key.toLowerCase()
    if (dir && m) {
      const v = velocityOf(m.body)
      throwBody(m.body, { x: v.x + dir[0] * 2, y: v.y + dir[1] * 2 })
    } else if (key === 'n') selected = (selected + 1) % magnets.length
    else if (key === 'f') flip()
    else if (key === 'r') turn()
    else return
    e.preventDefault()
  })

  runLoop(stage.canvas, step, draw)
}
