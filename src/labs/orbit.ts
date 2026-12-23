import { attachPointer } from '../core/pointer'
import { runLoop } from '../core/loop'
import { arrow, createStage, num, reducedMotion, tag, token } from '../core/stage'
import type { Vec } from '../physics/gravity'
import { circularSpeed, fate, stepOrbit, type Fate, type Sat, type Star } from '../physics/orbit'
import { $, bindRange, click } from '../ui/dom'

const GM = 4.2e6
const PULL = 1.7
const MAX_SATS = 14
const TRAIL = 260

interface Flyer extends Sat {
  trail: Vec[]
}

const LABEL: Record<Fate, string> = { orbit: 'Orbit', jatuh: 'Jatuh ke bintang', lepas: 'Lepas, tak kembali' }

export function createOrbit(): void {
  const color = { ink: token('ink'), paper: token('paper'), force: token('force'), wall: token('wall') }
  const star: Star = { x: 0, y: 0, gm: GM, r: 26 }
  let sats: Flyer[] = []
  let ripples: { x: number; y: number; t: number }[] = []
  let dock: Vec = { x: 0, y: 0 }
  let aim: { from: Vec; to: Vec } | null = null
  let moving = false
  let time = 0
  let tick = 0
  let fallen = 0
  let escaped = 0

  const stage = createStage($<HTMLCanvasElement>('sky'), (s) => {
    const narrow = s.width <= 860
    star.x = s.width * (narrow ? 0.5 : 0.66)
    star.y = s.height * 0.5
    const r = Math.min(s.width * (narrow ? 0.36 : 0.22), s.height * 0.34)
    dock = { x: star.x - r * 0.75, y: star.y + r * 0.85 }
  })

  const status = () => {
    const parts = [sats.length ? `${sats.length} satelit mengitari bintang.` : 'Belum ada satelit.']
    if (fallen) parts.push(`${fallen} jatuh.`)
    if (escaped) parts.push(`${escaped} lepas.`)
    $('sky-status').textContent = parts.join(' ')
  }
  const launch = (p: Vec, v: Vec) => {
    if (sats.length >= MAX_SATS) sats.shift()
    sats.push({ x: p.x, y: p.y, vx: v.x, vy: v.y, trail: [] })
    status()
  }
  const circle = () => {
    const max = Math.min(stage.height * 0.42, stage.width * 0.42, stage.width - star.x - 20)
    const r = star.r + 50 + Math.random() * Math.max(20, max - star.r - 50)
    const t = Math.random() * Math.PI * 2
    const v = circularSpeed(star.gm, r)
    launch({ x: star.x + Math.cos(t) * r, y: star.y + Math.sin(t) * r }, { x: -Math.sin(t) * v, y: Math.cos(t) * v })
  }

  const step = (dt: number) => {
    time += dt
    tick++
    const before = sats.length
    sats = sats.filter((s) => {
      stepOrbit(star, s, dt)
      if (tick % 2 === 0) {
        s.trail.push({ x: s.x, y: s.y })
        if (s.trail.length > TRAIL) s.trail.shift()
      }
      if (Math.hypot(s.x - star.x, s.y - star.y) < star.r) {
        ripples.push({ x: star.x, y: star.y, t: time })
        fallen++
        return false
      }
      const far = Math.max(stage.width, stage.height) * 2
      if (Math.hypot(s.x - star.x, s.y - star.y) > far && fate(star, s) === 'lepas') {
        escaped++
        return false
      }
      return true
    })
    if (sats.length !== before) status()
    ripples = ripples.filter((r) => time - r.t < 0.9)
  }

  const aimed = (): Sat => ({
    x: aim!.from.x,
    y: aim!.from.y,
    vx: (aim!.from.x - aim!.to.x) * PULL,
    vy: (aim!.from.y - aim!.to.y) * PULL,
  })
  const pulled = () => !!aim && Math.hypot(aim.to.x - aim.from.x, aim.to.y - aim.from.y) > 8

  const dot = (p: Vec, r: number, fill: string) => {
    stage.ctx.fillStyle = fill
    stage.ctx.beginPath()
    stage.ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
    stage.ctx.fill()
  }

  const draw = () => {
    stage.begin()
    const { ctx } = stage
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const s of sats) {
      const chunk = Math.ceil(TRAIL / 6)
      ctx.strokeStyle = color.wall
      ctx.lineWidth = 2.5
      for (let end = s.trail.length - 1, k = 0; end > 0; end -= chunk, k++) {
        ctx.globalAlpha = Math.max(0.05, 0.75 - k * 0.13)
        ctx.beginPath()
        ctx.moveTo(s.trail[end].x, s.trail[end].y)
        for (let i = end; i >= Math.max(0, end - chunk); i--) ctx.lineTo(s.trail[i].x, s.trail[i].y)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    for (const r of ripples) {
      const t = (time - r.t) / 0.9
      ctx.globalAlpha = 1 - t
      ctx.strokeStyle = color.force
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(r.x, r.y, star.r + t * 60, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    dot(star, star.r, color.force)
    for (const s of sats) dot(s, 7, color.paper)

    if (!aim) {
      dot(dock, 11, color.paper)
      ctx.strokeStyle = color.paper
      ctx.lineWidth = 2
      ctx.setLineDash([2, 7])
      ctx.beginPath()
      ctx.arc(dock.x, dock.y, 22, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.font = `500 16px "National Park Variable", system-ui, sans-serif`
      ctx.fillStyle = color.paper
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText('Tarik saya', dock.x, dock.y + 30)
      return
    }
    ctx.strokeStyle = color.paper
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(aim.from.x, aim.from.y)
    ctx.lineTo(aim.to.x, aim.to.y)
    ctx.stroke()
    dot(aim.to, 11, color.paper)
    if (!pulled()) return
    const ghost = aimed()
    const end = fate(star, ghost)
    for (let i = 0; i < 1100; i++) {
      stepOrbit(star, ghost, 1 / 120)
      if (Math.hypot(ghost.x - star.x, ghost.y - star.y) < star.r) break
      if (i % 9 === 0) {
        ctx.globalAlpha = Math.max(0.2, 1 - i / 1100)
        dot(ghost, 2.2, color.paper)
      }
    }
    ctx.globalAlpha = 1
    const v = aimed()
    arrow(ctx, aim.from, { x: aim.from.x + v.vx * 0.3, y: aim.from.y + v.vy * 0.3 }, color.force, color.ink)
    tag(stage, LABEL[end], aim.to.x + 16, aim.to.y + 14, color.force, color.ink)
  }

  const near = (p: Vec, q: Vec, r: number) => Math.hypot(p.x - q.x, p.y - q.y) < r
  attachPointer(stage.canvas, {
    // Jari hanya ditangkap bila mengenai satelit siap luncur atau bintang.
    hit: (p, touch) => !touch || near(p, dock, 34) || near(p, star, star.r + 12),
    down(p) {
      if (near(p, star, star.r + 6)) moving = true
      else aim = { from: near(p, dock, 34) ? { ...dock } : p, to: p }
    },
    move(p, down) {
      if (moving) {
        star.x = Math.max(star.r, Math.min(stage.width - star.r, p.x))
        star.y = Math.max(star.r, Math.min(stage.height - star.r, p.y))
      } else if (aim) aim.to = p
      else if (!down) stage.canvas.style.cursor = near(p, star, star.r + 6) || near(p, dock, 34) ? 'grab' : 'crosshair'
    },
    up() {
      if (aim && pulled()) {
        const s = aimed()
        launch(s, { x: s.vx, y: s.vy })
      }
      aim = null
      moving = false
    },
  })
  stage.canvas.addEventListener('keydown', (e) => {
    if (e.key !== ' ') return
    circle()
    e.preventDefault()
  })

  bindRange('gm', (v) => `${num(v, 2)}×`, (v) => {
    star.gm = GM * v
    star.r = 16 + 11 * Math.sqrt(v)
  })
  click('circle', circle)
  click('clear', () => {
    sats = []
    fallen = 0
    escaped = 0
    status()
  })
  runLoop(stage.canvas, step, draw, () => {
    if (reducedMotion()) return
    circle()
    circle()
  })
}
