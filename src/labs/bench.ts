import Matter from 'matter-js'
import { attachPointer } from '../core/pointer'
import { runLoop } from '../core/loop'
import { arrow, createStage, num, reducedMotion, tag, token } from '../core/stage'
import { applyAccel, Grab, makeLetter, makeRoom, setGravity, throwBody, toWorld, velocityOf, type Box, type LetterBody } from '../core/world'
import { cursorAccel, type CursorMode } from '../physics/cursor'
import { gravityVector, PLANETS, type Vec } from '../physics/gravity'
import { ironForce, poleForce, type Pole } from '../physics/magnet'
import { springAccel } from '../physics/spring'
import { createDial } from '../ui/dial'
import { $, bindRange, click } from '../ui/dom'
import { at, drawMagnet, drawSteelBall } from './draw'

const { Bodies, Body, Composite, Engine, Query } = Matter

type Kind = 'huruf' | 'baja' | 'karet' | 'kayu' | 'magnet'
type Tool = 'pegang' | CursorMode

interface Item {
  kind: Kind
  body: Matter.Body
  letter?: LetterBody
  path?: Path2D
  /** Tempat huruf saat tersusun; null bila sudah lepas. */
  home: Vec | null
  releaseAt: number
  w: number
  h: number
  ghosts: { x: number; y: number; angle: number; t: number }[]
}

const WORD = 'GRAVITY'
const GAP = 0.1
const MAX_EXTRA = 14
const GHOST_EVERY = 0.05
const GHOST_LIFE = 0.85

/** Belokan halus digambar melengkung, sudut tajam dibiarkan tajam. */
function smoothPath(strokes: Vec[][]): Path2D {
  const path = new Path2D()
  for (const s of strokes) {
    path.moveTo(s[0].x, s[0].y)
    for (let i = 1; i < s.length; i++) {
      const [a, b, c] = [s[i - 1], s[i], s[i + 1]]
      const turn = c ? Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x) : Math.PI
      if (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.65) {
        path.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2)
      } else path.lineTo(b.x, b.y)
    }
  }
  return path
}

export function createBench(): void {
  const engine = Engine.create({ positionIterations: 10, velocityIterations: 8 })
  const room = makeRoom(engine)
  const grab = new Grab()
  const color = {
    ink: token('ink'), paper: token('paper'), wall: token('wall'),
    steel: token('steel'), wood: token('wood'), force: token('force'),
  }

  let items: Item[] = []
  let size = 160
  let time = 0
  let nextGhost = 0
  let tool: Tool = 'pegang'
  let power = 1
  let g = 9.81
  let deg = 0
  let cursor: Vec | null = null
  let pressed = false
  let selected = 0
  let assembled = true
  let lastWidth = 0

  const setAssembled = (value: boolean) => {
    assembled = value
    $('drop').textContent = value ? 'Jatuhkan huruf' : 'Susun lagi'
  }

  const add = (item: Item) => {
    items.push(item)
    Composite.add(engine.world, item.body)
  }

  /** Judul, paragraf, dan tombol ikut menjadi benda padat supaya tidak pernah tertutup. */
  const solids = (): Box[] => {
    const o = stage.canvas.getBoundingClientRect()
    return [...document.querySelectorAll('.hero-text > *')].map((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const r = el instanceof HTMLButtonElement ? el.getBoundingClientRect() : range.getBoundingClientRect()
      // Memanjang sampai dinding kiri: tidak ada celah tempat huruf bisa terjepit.
      return { x: 0, y: r.top - o.top - 6, w: r.right - o.left + 10, h: r.height + 12 }
    })
  }

  const homes = (): Vec[] => {
    const text = document.querySelector('.hero-text')!.getBoundingClientRect()
    const top = text.bottom - stage.canvas.getBoundingClientRect().top
    const rows = stage.width < 620 ? ['GRAV', 'ITY'] : [WORD]
    const gutter = parseFloat(getComputedStyle(document.querySelector('.hero-text')!).paddingLeft)
    const out: Vec[] = []
    const free = stage.height - top
    const total = rows.length * size + (rows.length - 1) * size * 0.2
    let y = top + Math.max(12, (free - total) * 0.35)
    for (const row of rows) {
      let x = gutter
      for (const ch of row) {
        out.push({ x, y })
        x += letterWidth(ch) + GAP * size
      }
      y += size * 1.2
    }
    return out
  }
  const letterWidth = (ch: string) => makeLetter(ch, size).width

  const makeExtra = (kind: Exclude<Kind, 'huruf'>, x: number, y: number): Item => {
    const u = Math.max(size, 90)
    let w = 0
    let h = 0
    let body: Matter.Body
    if (kind === 'baja' || kind === 'karet') {
      w = h = u * (kind === 'baja' ? 0.34 : 0.42)
      body = Bodies.circle(x, y, w / 2, kind === 'baja'
        ? { density: 0.003, restitution: 0.3, friction: 0.2, frictionAir: 0.001 }
        : { density: 0.0006, restitution: 0.88, friction: 0.6, frictionAir: 0.001 }, 28)
    } else if (kind === 'kayu') {
      w = u * 0.5
      h = u * 0.34
      body = Bodies.rectangle(x, y, w, h, { density: 0.0005, restitution: 0.25, friction: 0.6, frictionAir: 0.002 })
    } else {
      w = u * 0.74
      h = u * 0.22
      body = Bodies.rectangle(x, y, w, h, { density: 0.0018, restitution: 0.1, friction: 0.6, frictionAir: 0.002 })
    }
    return { kind, body, home: null, releaseAt: 0, w, h, ghosts: [] }
  }

  const build = () => {
    grab.end()
    Composite.clear(engine.world, false)
    items = []
    room.resize(stage.width, stage.height, solids())
    const narrow = stage.width < 620
    const units = narrow ? 3.72 : 5.88
    const gutter = Math.min(56, Math.max(20, stage.width * 0.04))
    size = Math.min((stage.width - gutter * 2) / units, stage.height * (narrow ? 0.19 : 0.38))
    const place = homes()
    ;[...WORD].forEach((ch, i) => {
      const letter = makeLetter(ch, size)
      const path = smoothPath(letter.strokes)
      const home = { x: place[i].x + letter.com.x, y: place[i].y + letter.com.y }
      Body.setPosition(letter.body, home)
      add({ kind: 'huruf', body: letter.body, letter, path, home, releaseAt: Infinity, w: letter.width, h: size, ghosts: [] })
    })
    const w = stage.width
    const floor = stage.height
    const start: [Exclude<Kind, 'huruf'>, number][] = narrow
      ? [['magnet', 0.24], ['karet', 0.56], ['baja', 0.86]]
      : [['kayu', 0.55], ['karet', 0.68], ['baja', 0.8], ['magnet', 0.91]]
    for (const [kind, fx] of start) {
      const it = makeExtra(kind, w * fx, 0)
      Body.setPosition(it.body, { x: w * fx, y: floor - it.h / 2 - 1 })
      add(it)
    }
    setAssembled(true)
  }

  const drop = () => {
    setAssembled(false)
    items.forEach((it, i) => {
      if (it.home) it.releaseAt = time + i * 0.11
    })
  }
  const assemble = () => {
    const place = homes()
    items.forEach((it, i) => {
      if (!it.letter) return
      it.home = { x: place[i].x + it.letter.com.x, y: place[i].y + it.letter.com.y }
      it.releaseAt = Infinity
      it.ghosts = []
      it.body.collisionFilter.mask = 0
      for (const part of it.body.parts) part.collisionFilter.mask = 0
    })
    grab.end()
    setAssembled(true)
  }
  const letGo = (it: Item) => {
    it.home = null
    for (const part of it.body.parts) part.collisionFilter.mask = 0xffffffff
    it.body.collisionFilter.mask = 0xffffffff
  }
  const toggle = () => (assembled ? drop() : assemble())

  const stage = createStage($<HTMLCanvasElement>('bench'), () => {
    // Bilah alamat ponsel dan bilah gulir hanya mengubah sedikit ukuran; cukup geser dindingnya.
    if (Math.abs(stageWidth() - lastWidth) < 24 && items.length) {
      room.resize(stage.width, stage.height, solids())
      return
    }
    lastWidth = stageWidth()
    queueMicrotask(build)
  })
  function stageWidth(): number {
    return $('bench').clientWidth
  }

  const polesOf = (it: Item): Pole[] => {
    const d = it.w * 0.42
    const a = toWorld(it.body, { x: d, y: 0 })
    const b = toWorld(it.body, { x: -d, y: 0 })
    return [{ ...a, q: 1 }, { ...b, q: -1 }]
  }

  /** Titik besi terdekat ke kutub: huruf menempel di goresan mana pun. */
  const nearestIron = (it: Item, p: Vec): Vec => {
    if (!it.letter) return it.body.position
    let best = it.body.position
    let min = Infinity
    for (const s of it.letter.strokes) {
      for (let i = 0; i < s.length - 1; i++) {
        const a = toWorld(it.body, s[i])
        const b = toWorld(it.body, s[i + 1])
        const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2))
        const q = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
        const d = Math.hypot(q.x - p.x, q.y - p.y)
        if (d < min) {
          min = d
          best = q
        }
      }
    }
    return best
  }
  const push = (it: Item, f: Vec, p?: Vec) => applyAccel(it.body, { x: f.x / it.body.mass, y: f.y / it.body.mass }, p)

  const applyMagnets = () => {
    const u = Math.max(size, 90)
    const k = 0.0016 * u ** 4
    const cap = 0.03 * u * u
    const magnets = items.filter((it) => it.kind === 'magnet')
    magnets.forEach((m, i) => {
      const poles = polesOf(m)
      for (const other of magnets.slice(i + 1)) {
        for (const a of poles) {
          for (const b of polesOf(other)) {
            const f = poleForce(a, b, k * 0.5, cap)
            push(m, f, a)
            push(other, { x: -f.x, y: -f.y }, b)
          }
        }
      }
      for (const it of items) {
        if (it.home || (it.kind !== 'huruf' && it.kind !== 'baja')) continue
        for (const pole of poles) {
          const p = nearestIron(it, pole)
          const f = ironForce(p, pole, k, cap)
          push(it, f, p)
          push(m, { x: -f.x, y: -f.y }, pole)
        }
      }
    })
  }

  const step = (dt: number) => {
    time += dt
    applyMagnets()
    const gv = gravityVector(g, deg)
    for (const it of items) {
      if (it.home && time >= it.releaseAt) letGo(it)
      if (it.home) {
        // Huruf tergantung pada pegas di tempatnya; gravitasi dilawan persis.
        const v = velocityOf(it.body)
        const a = springAccel(it.home, it.body.position, { x: v.x * 100, y: v.y * 100 }, 9, 0.85, 12000)
        applyAccel(it.body, { x: a.x / 100 - gv.x, y: a.y / 100 - gv.y })
        const turn = Math.atan2(Math.sin(it.body.angle), Math.cos(it.body.angle))
        Body.setAngularVelocity(it.body, Body.getAngularVelocity(it.body) * 0.9 - turn * 0.012)
      }
      if (tool !== 'pegang' && cursor) {
        const radius = forceRadius()
        applyAccel(it.body, cursorAccel(tool, 70 * power * (pressed ? 2 : 1), cursor, it.body.position, radius))
      }
    }
    grab.apply(power)
    Engine.update(engine, dt * 1000)
    room.contain(items.map((it) => it.body))

    if (time >= nextGhost) {
      nextGhost = time + GHOST_EVERY
      for (const it of items) {
        const v = velocityOf(it.body)
        if (!it.home && Math.hypot(v.x, v.y) > 2.2) {
          it.ghosts.push({ x: it.body.position.x, y: it.body.position.y, angle: it.body.angle, t: time })
        }
      }
    }
    for (const it of items) while (it.ghosts.length && time - it.ghosts[0].t > GHOST_LIFE) it.ghosts.shift()
  }

  const forceRadius = () => Math.min(280, stage.width * 0.42)

  const paint = (it: Item, ghost: boolean) => {
    const { ctx } = stage
    if (it.letter && it.path) {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = color.ink
      ctx.lineWidth = it.letter.thickness
      ctx.stroke(it.path)
      if (!ghost) {
        ctx.strokeStyle = color.wall
        ctx.lineWidth = Math.max(1.5, it.letter.thickness * 0.1)
        ctx.stroke(it.path)
      }
    } else if (it.kind === 'baja') {
      drawSteelBall(ctx, it.w / 2, color.steel, color.paper)
    } else if (it.kind === 'karet') {
      ctx.fillStyle = color.paper
      ctx.beginPath()
      ctx.arc(0, 0, it.w / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = color.ink
      ctx.lineWidth = Math.max(2, it.w * 0.06)
      ctx.beginPath()
      ctx.moveTo(-it.w / 2, 0)
      ctx.lineTo(it.w / 2, 0)
      ctx.stroke()
    } else if (it.kind === 'kayu') {
      ctx.fillStyle = color.wood
      ctx.fillRect(-it.w / 2, -it.h / 2, it.w, it.h)
      ctx.strokeStyle = color.ink
      ctx.globalAlpha *= 0.35
      ctx.lineWidth = 1.5
      ctx.beginPath()
      for (const f of [-0.22, 0.04, 0.27]) {
        ctx.moveTo(-it.w / 2, it.h * f)
        ctx.quadraticCurveTo(0, it.h * (f + 0.09), it.w / 2, it.h * f)
      }
      ctx.stroke()
    } else {
      drawMagnet(ctx, it.w, it.h, false)
    }
  }

  const draw = () => {
    stage.begin()
    const { ctx } = stage
    for (const it of items) {
      for (const s of it.ghosts) {
        ctx.globalAlpha = 0.2 * Math.max(0, 1 - (time - s.t) / GHOST_LIFE)
        at(ctx, s, s.angle, () => paint(it, true))
      }
    }
    ctx.globalAlpha = 1
    items.forEach((it, i) => {
      at(ctx, it.body.position, it.body.angle, () => paint(it, false))
      if (i === selected && $('bench').matches(':focus-visible')) {
        ctx.strokeStyle = color.force
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.arc(it.body.position.x, it.body.position.y, Math.max(it.w, it.h) * 0.68, 0, Math.PI * 2)
        ctx.stroke()
      }
    })
    if (tool !== 'pegang' && cursor) drawForceField(cursor)
    if (grab.body) {
      const from = grab.point
      // Panjang panah mengikuti gaya: 70 px untuk menahan berat benda di Bumi.
      const scale = Math.min(70 / (grab.body.mass * 9.81), 200 / Math.max(grab.newtons, 1e-6))
      const tip = { x: from.x + grab.force.x * scale, y: from.y + grab.force.y * scale }
      arrow(ctx, from, tip, color.force, color.ink)
      ctx.fillStyle = color.force
      ctx.strokeStyle = color.ink
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(from.x, from.y, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      tag(stage, `${num(grab.newtons, 0)} N`, tip.x + 16, tip.y - 14, color.force, color.ink)
    }
  }

  const drawForceField = (c: Vec) => {
    const { ctx } = stage
    const radius = forceRadius()
    ctx.strokeStyle = color.ink
    ctx.lineWidth = 2
    ctx.setLineDash([2, 9])
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(c.x, c.y, radius, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2
      const p = { x: c.x + Math.cos(t) * radius * 0.4, y: c.y + Math.sin(t) * radius * 0.4 }
      const a = cursorAccel(tool as CursorMode, 1, c, p, radius)
      const s = Math.hypot(a.x, a.y) || 1
      const len = 16 + 18 * power * (pressed ? 1.5 : 1)
      const half = { x: (a.x / s) * len * 0.5, y: (a.y / s) * len * 0.5 }
      arrow(ctx, { x: p.x - half.x, y: p.y - half.y }, { x: p.x + half.x, y: p.y + half.y }, color.force, color.ink)
    }
  }

  const find = (p: Vec, touch: boolean): Item | undefined => {
    const probes = touch ? [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]] : [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]
    for (const [dx, dy] of probes) {
      const body = Query.point(items.map((it) => it.body), { x: p.x + dx, y: p.y + dy })[0]
      if (body) return items.find((it) => it.body === body)
    }
  }

  attachPointer(stage.canvas, {
    hit: (p, touch) => tool !== 'pegang' || !!find(p, touch),
    down(p) {
      pressed = true
      cursor = p
      if (tool !== 'pegang') return
      const it = find(p, true)
      if (!it) return
      selected = items.indexOf(it)
      if (it.home) {
        letGo(it)
        setAssembled(items.some((o) => o.home))
      }
      grab.start(it.body, p)
      stage.canvas.style.cursor = 'grabbing'
    },
    move(p, down) {
      cursor = p
      if (grab.body) grab.move({ x: Math.max(0, Math.min(stage.width, p.x)), y: Math.max(0, Math.min(stage.height, p.y)) })
      else if (!down) stage.canvas.style.cursor = tool !== 'pegang' ? 'crosshair' : find(p, false) ? 'grab' : 'default'
    },
    up() {
      pressed = false
      grab.end()
      stage.canvas.style.cursor = 'default'
    },
    leave() {
      cursor = null
    },
  })

  stage.canvas.addEventListener('keydown', (e) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    const it = items[selected]
    if (dir && it) {
      if (it.home) {
        letGo(it)
        setAssembled(items.some((o) => o.home))
      }
      const v = velocityOf(it.body)
      throwBody(it.body, { x: v.x + dir[0] * 3, y: v.y + dir[1] * 5 })
    } else if (e.key === 'n' || e.key === 'N') selected = (selected + 1) % items.length
    else if (e.key === ' ') toggle()
    else return
    e.preventDefault()
  })

  document.querySelectorAll<HTMLInputElement>('input[name=tool]').forEach((r) =>
    r.addEventListener('change', () => {
      tool = r.value as Tool
      grab.end()
    }),
  )
  bindRange('power', (v) => `${Math.round(v * 100)}%`, (v) => (power = v))

  const planets = $('planets')
  planets.innerHTML = Object.entries(PLANETS)
    .map(([id, p]) => `<label><input type="radio" name="planet" value="${id}" ${id === 'bumi' ? 'checked' : ''}/><span>${p.name}</span></label>`)
    .join('')
  const setG = bindRange('g', (v) => `${num(v)} m/s²`, (v) => {
    g = v
    setGravity(engine, gravityVector(g, deg))
    for (const [id, p] of Object.entries(PLANETS)) {
      planets.querySelector<HTMLInputElement>(`[value=${id}]`)!.checked = Math.abs(p.g - v) < 0.006
    }
  })
  planets.addEventListener('change', (e) => setG(PLANETS[(e.target as HTMLInputElement).value as keyof typeof PLANETS].g))
  createDial($('dial'), (d) => {
    deg = d
    setGravity(engine, gravityVector(g, deg))
  })

  document.querySelectorAll<HTMLButtonElement>('[data-add]').forEach((b) =>
    b.addEventListener('click', () => {
      const extras = items.filter((it) => !it.letter)
      if (extras.length >= MAX_EXTRA) {
        const old = extras[0]
        if (grab.body === old.body) grab.end()
        Composite.remove(engine.world, old.body)
        items = items.filter((it) => it !== old)
      }
      const x = stage.width * (0.55 + Math.random() * 0.35)
      add(makeExtra(b.dataset.add as Exclude<Kind, 'huruf'>, x, size * 0.5))
      selected = items.length - 1
    }),
  )
  click('drop', toggle)
  click('shake', () => {
    if (assembled) setAssembled(false)
    for (const it of items) {
      if (it.home) letGo(it)
      const t = Math.random() * Math.PI * 2
      throwBody(it.body, { x: Math.cos(t) * 9, y: Math.sin(t) * 9 - g * 0.4 })
      Body.setAngularVelocity(it.body, (Math.random() - 0.5) * 0.2)
    }
  })

  runLoop(stage.canvas, step, draw, () => {
    if (!reducedMotion()) setTimeout(() => assembled && drop(), 1500)
  })
}
