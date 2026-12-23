import { attachPointer } from '../core/pointer'
import { runLoop } from '../core/loop'
import { arrow, createStage, FONT, num, reducedMotion, token } from '../core/stage'
import { PX_PER_M } from '../physics/gravity'
import { energy, momentum, stepTrack, type Cart } from '../physics/track'
import { $, bindRange, click } from '../ui/dom'

const RAIL = 128
const PAPER = RAIL + 34
/** Kecepatan kertas perekam, px per detik. */
const FEED = 62
const SAMPLE = 1 / 60

export function createTrack(): void {
  const color = { ink: token('ink'), paper: token('paper'), wall: token('wall'), steel: token('steel'), force: token('force') }
  const carts: Cart[] = [
    { x: 1, v: 0, m: 1, w: 0.6 },
    { x: 3, v: 0, m: 4, w: 0.9 },
  ]
  let e = 1
  let time = 0
  let sampleAt = 0
  let held = -1
  let target = 0
  let offset = 0
  let ready = false
  let log: { t: number; a: number; b: number }[] = []
  let hits: { t: number; x: number }[] = []

  const length = () => stage.width / PX_PER_M
  const stage = createStage($<HTMLCanvasElement>('track'), (s) => {
    const len = s.width / PX_PER_M
    if (!ready) {
      carts[0].x = len * 0.2
      carts[1].x = len * 0.6
      ready = true
    }
    widths()
    log = []
    hits = []
  })
  function widths(): void {
    const s = $('track').clientWidth < 620 ? 0.62 : 1
    for (const c of carts) c.w = (0.62 + 0.09 * c.m) * s
  }

  const report = (p0: number, k0: number) => {
    const p1 = momentum(carts)
    const k1 = energy(carts)
    $('p0').textContent = `${num(p0)} kg·m/s`
    $('p1').textContent = `${num(p1)} kg·m/s`
    $('k0').textContent = `${num(k0)} J`
    $('k1').textContent = `${num(k1)} J`
    const lost = k0 > 0 ? Math.round((1 - k1 / k0) * 100) : 0
    $('verdict').textContent =
      lost < 1
        ? 'Momentum tetap, energi gerak juga tetap. Tumbukan ini lenting sempurna.'
        : `Momentum tetap, tetapi ${lost}% energi gerak berubah menjadi panas dan bunyi.`
  }

  const step = (dt: number) => {
    time += dt
    if (held >= 0) carts[held].v = Math.max(-10, Math.min(10, (target - carts[held].x) * 22))
    let p0 = 0
    let k0 = 0
    const hit = stepTrack(carts, length(), e, dt, () => {
      p0 = momentum(carts)
      k0 = energy(carts)
    })
    if (hit) {
      report(p0, k0)
      hits.push({ t: time, x: (carts[0].x + carts[0].w / 2) * PX_PER_M })
    }
    if (time >= sampleAt || hit) {
      sampleAt = time + SAMPLE
      log.push({ t: time, a: carts[0].x * PX_PER_M, b: carts[1].x * PX_PER_M })
    }
    const oldest = time - (stage.height - PAPER) / FEED - 0.2
    while (log.length && log[0].t < oldest) log.shift()
    while (hits.length && hits[0].t < oldest) hits.shift()
  }

  const yOf = (t: number) => PAPER + (time - t) * FEED

  const drawCart = (c: Cart, solid: boolean) => {
    const { ctx } = stage
    const w = c.w * PX_PER_M
    const x = c.x * PX_PER_M - w / 2
    const h = 34 + c.m * 4.5
    const y = RAIL - h - 5
    ctx.fillStyle = solid ? color.ink : color.paper
    ctx.strokeStyle = color.ink
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.rect(x + 1.5, y, w - 3, h)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = solid ? color.paper : color.ink
    ctx.font = `700 17px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${num(c.m, c.m % 1 ? 1 : 0)} kg`, c.x * PX_PER_M, y + h / 2 + 1)
    const tip = c.v * 26
    const cx = c.x * PX_PER_M
    if (Math.abs(c.v) > 0.15) arrow(ctx, { x: cx - tip / 2, y: y - 16 }, { x: cx + tip / 2, y: y - 16 }, color.ink, color.paper)
  }

  const draw = () => {
    stage.begin()
    const { ctx, width, height } = stage
    ctx.fillStyle = color.wall
    ctx.fillRect(0, PAPER, width, height - PAPER)

    // Garis detik pada kertas
    ctx.strokeStyle = color.steel
    ctx.fillStyle = color.ink
    ctx.lineWidth = 1
    ctx.font = `500 15px ${FONT}`
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    for (let s = Math.floor(time); s > 0 && yOf(s) < height; s--) {
      const y = yOf(s)
      ctx.globalAlpha = 0.4
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
      ctx.globalAlpha = 1
      ctx.fillText(`detik ${s}`, width - 12, y - 3)
    }

    const line = (key: 'a' | 'b') => {
      ctx.beginPath()
      ctx.moveTo((key === 'a' ? carts[0] : carts[1]).x * PX_PER_M, PAPER)
      for (let i = log.length - 1; i >= 0; i--) ctx.lineTo(log[i][key], yOf(log[i].t))
      ctx.stroke()
    }
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, PAPER, width, height - PAPER)
    ctx.clip()
    ctx.strokeStyle = color.ink
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.lineWidth = 5
    line('a')
    ctx.lineWidth = 8
    line('b')
    ctx.strokeStyle = color.paper
    ctx.lineWidth = 4
    line('b')
    for (const h of hits) {
      ctx.fillStyle = color.force
      ctx.strokeStyle = color.ink
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(h.x, yOf(h.t), 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    ctx.restore()

    // Rel dengan lubang udara dan skala meter
    ctx.fillStyle = color.steel
    ctx.fillRect(0, RAIL, width, PAPER - RAIL)
    ctx.fillStyle = color.paper
    for (let x = 0; x <= width; x += 20) {
      const meter = x % 100 === 0
      ctx.fillRect(x - 1, RAIL + 6, 2, meter ? 16 : 7)
    }
    drawCart(carts[0], true)
    drawCart(carts[1], false)
  }

  const which = (x: number, y: number): number => {
    if (y > PAPER + 12 || y < 10) return -1
    const m = x / PX_PER_M
    return carts.findIndex((c) => Math.abs(c.x - m) < c.w / 2 + 0.1)
  }
  attachPointer(stage.canvas, {
    hit: (p) => which(p.x, p.y) >= 0,
    down(p) {
      held = which(p.x, p.y)
      if (held < 0) return
      offset = carts[held].x - p.x / PX_PER_M
      target = carts[held].x
    },
    move(p, down) {
      if (held >= 0) target = p.x / PX_PER_M + offset
      else if (!down) stage.canvas.style.cursor = which(p.x, p.y) >= 0 ? 'ew-resize' : 'default'
    },
    up() {
      held = -1
    },
  })
  stage.canvas.addEventListener('keydown', (ev) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]
    if (!d) return
    carts[ev.shiftKey ? 1 : 0].v += d
    ev.preventDefault()
  })

  const kg = (v: number) => `${num(v)} kg`
  bindRange('m1', kg, (v) => { carts[0].m = v; widths() })
  bindRange('m2', kg, (v) => { carts[1].m = v; widths() })
  bindRange('e', (v) => `${Math.round(v * 100)}%`, (v) => (e = v))

  const launch = () => {
    const len = length()
    Object.assign(carts[0], { x: len * 0.14, v: 3 })
    Object.assign(carts[1], { x: len * 0.58, v: 0 })
    log = []
    hits = []
  }
  click('launch', launch)
  runLoop(stage.canvas, step, draw, () => {
    if (!reducedMotion()) launch()
  })
}
