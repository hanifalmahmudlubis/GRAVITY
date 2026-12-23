import Matter from 'matter-js'
import { PX_PER_M, type Vec } from '../physics/gravity'
import { LETTERS, STROKE } from '../physics/letters'
import { springAccel } from '../physics/spring'

const { Bodies, Body, Composite } = Matter

/** m/s² ke satuan Matter (px/ms²). */
const ACCEL = PX_PER_M / 1e6
const WALL = 400
const MAX_SPEED = 40

export function setGravity(engine: Matter.Engine, g: Vec): void {
  engine.gravity.scale = ACCEL
  engine.gravity.x = g.x
  engine.gravity.y = g.y
}

/** Beri percepatan (m/s²) pada benda, di titik tertentu bila disebut. */
export function applyAccel(body: Matter.Body, a: Vec, at: Vec = body.position): void {
  const s = body.mass * ACCEL
  Body.applyForce(body, at, { x: a.x * s, y: a.y * s })
}

/** Kecepatan pusat massa dalam m/s. */
export function velocityOf(body: Matter.Body): Vec {
  const v = Body.getVelocity(body)
  const k = 60 / PX_PER_M
  return { x: v.x * k, y: v.y * k }
}

export function throwBody(body: Matter.Body, v: Vec): void {
  Body.setVelocity(body, { x: (v.x * PX_PER_M) / 60, y: (v.y * PX_PER_M) / 60 })
}

export const toWorld = (body: Matter.Body, local: Vec): Vec => {
  const c = Math.cos(body.angle)
  const s = Math.sin(body.angle)
  return { x: body.position.x + local.x * c - local.y * s, y: body.position.y + local.x * s + local.y * c }
}

export const toLocal = (body: Matter.Body, p: Vec): Vec => {
  const c = Math.cos(body.angle)
  const s = Math.sin(body.angle)
  const dx = p.x - body.position.x
  const dy = p.y - body.position.y
  return { x: dx * c + dy * s, y: -dx * s + dy * c }
}

export interface LetterBody {
  body: Matter.Body
  /** Garis tengah goresan, relatif terhadap pusat massa. */
  strokes: Vec[][]
  thickness: number
  /** Pusat massa diukur dari pojok kiri atas kotak huruf. */
  com: Vec
  width: number
}

/** Huruf padat: tiap ruas goresan jadi kotak, tiap sudut jadi lingkaran. */
export function makeLetter(char: string, size: number): LetterBody {
  const glyph = LETTERS[char]
  const thickness = STROKE * size
  const parts: Matter.Body[] = []
  for (const stroke of glyph.strokes) {
    stroke.forEach((a, i) => {
      parts.push(Bodies.circle(a.x * size, a.y * size, thickness / 2, {}, 10))
      const b = stroke[i + 1]
      if (!b) return
      const len = Math.hypot(b.x - a.x, b.y - a.y) * size
      parts.push(
        Bodies.rectangle(((a.x + b.x) / 2) * size, ((a.y + b.y) / 2) * size, len, thickness, {
          angle: Math.atan2(b.y - a.y, b.x - a.x),
        }),
      )
    })
  }
  const body = Body.create({ parts, friction: 0.5, frictionStatic: 0.9, restitution: 0.22, frictionAir: 0.002 })
  const com = { ...body.position }
  // Matter menjumlahkan inersia bagian tanpa suku sumbu sejajar; tanpa ini huruf terlalu mudah berputar.
  let inertia = 0
  for (const part of body.parts.slice(1)) {
    const dx = part.position.x - com.x
    const dy = part.position.y - com.y
    inertia += part.inertia + part.mass * (dx * dx + dy * dy)
  }
  Body.setInertia(body, inertia)
  return {
    body,
    thickness,
    com,
    width: glyph.width * size,
    strokes: glyph.strokes.map((s) => s.map((q) => ({ x: q.x * size - com.x, y: q.y * size - com.y }))),
  }
}

export interface Box extends Vec {
  w: number
  h: number
}

export interface Room {
  width: number
  height: number
  /** `solids` adalah kotak padat tambahan di dalam ruangan, misalnya judul halaman. */
  resize(w: number, h: number, solids?: Box[]): void
  /** Batasi laju dan kembalikan benda yang terlanjur di luar. */
  contain(bodies: Matter.Body[]): void
}

export function makeRoom(engine: Matter.Engine): Room {
  let walls: Matter.Body[] = []
  const room: Room = {
    width: 0,
    height: 0,
    resize(w, h, solids = []) {
      room.width = w
      room.height = h
      Composite.remove(engine.world, walls)
      const o = { isStatic: true, friction: 0.6, restitution: 0.2 }
      const half = WALL / 2
      walls = [
        Bodies.rectangle(w / 2, h + half, w + WALL * 2, WALL, o),
        Bodies.rectangle(w / 2, -half, w + WALL * 2, WALL, o),
        Bodies.rectangle(-half, h / 2, WALL, h + WALL * 2, o),
        Bodies.rectangle(w + half, h / 2, WALL, h + WALL * 2, o),
        ...solids.map((s) => Bodies.rectangle(s.x + s.w / 2, s.y + s.h / 2, s.w, s.h, o)),
      ]
      Composite.add(engine.world, walls)
    },
    contain(bodies) {
      for (const b of bodies) {
        const v = velocityOf(b)
        const speed = Math.hypot(v.x, v.y)
        if (speed > MAX_SPEED) throwBody(b, { x: (v.x / speed) * MAX_SPEED, y: (v.y / speed) * MAX_SPEED })
        const { x, y } = b.position
        if (x > 0 && x < room.width && y > 0 && y < room.height) continue
        Body.setPosition(b, {
          x: Math.min(Math.max(x, 60), Math.max(60, room.width - 60)),
          y: Math.min(Math.max(y, 60), Math.max(60, room.height - 60)),
        })
        Body.setVelocity(b, { x: 0, y: 0 })
      }
    },
  }
  return room
}

/** Pegangan kursor: pegas teredam yang bekerja tepat di titik yang disentuh. */
export class Grab {
  body: Matter.Body | null = null
  target: Vec = { x: 0, y: 0 }
  /** Gaya yang sedang diberikan, dalam newton. */
  force: Vec = { x: 0, y: 0 }
  private local: Vec = { x: 0, y: 0 }

  start(body: Matter.Body, p: Vec): void {
    this.body = body
    this.local = toLocal(body, p)
    this.target = p
  }

  move(p: Vec): void {
    this.target = p
  }

  get newtons(): number {
    return Math.hypot(this.force.x, this.force.y)
  }

  get point(): Vec {
    return this.body ? toWorld(this.body, this.local) : this.target
  }

  apply(power: number): void {
    const b = this.body
    if (!b) return
    const at = this.point
    const v = velocityOf(b)
    const spin = Body.getAngularVelocity(b) * 60
    const pv = {
      x: v.x * PX_PER_M - spin * (at.y - b.position.y),
      y: v.y * PX_PER_M + spin * (at.x - b.position.x),
    }
    const a = springAccel(this.target, at, pv, 17 * Math.sqrt(power), 0.8, 30000 * power)
    const si = { x: a.x / PX_PER_M, y: a.y / PX_PER_M }
    applyAccel(b, si, at)
    this.force = { x: si.x * b.mass, y: si.y * b.mass }
    Body.setAngularVelocity(b, Body.getAngularVelocity(b) * 0.985)
  }

  /** Lepaskan. Mengembalikan laju benda (m/s). */
  end(): number {
    if (!this.body) return 0
    const v = velocityOf(this.body)
    this.body = null
    this.force = { x: 0, y: 0 }
    return Math.hypot(v.x, v.y)
  }
}
