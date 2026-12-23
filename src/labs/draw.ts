import type { Vec } from '../physics/gravity'
import { FONT, token } from '../core/stage'

/** Magnet batang di titik asal, U di kanan (+x). */
export function drawMagnet(ctx: CanvasRenderingContext2D, w: number, h: number, flipped: boolean): void {
  const right = flipped ? 'south' : 'north'
  const left = flipped ? 'north' : 'south'
  ctx.fillStyle = token(left)
  ctx.fillRect(-w / 2, -h / 2, w / 2, h)
  ctx.fillStyle = token(right)
  ctx.fillRect(0, -h / 2, w / 2, h)
  ctx.fillStyle = '#fff'
  ctx.font = `750 ${Math.round(h * 0.62)}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(flipped ? 'U' : 'S', -w * 0.36, h * 0.05)
  ctx.fillText(flipped ? 'S' : 'U', w * 0.36, h * 0.05)
}

export function drawSteelBall(ctx: CanvasRenderingContext2D, r: number, color: string, shine: string): void {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = shine
  ctx.lineWidth = Math.max(1.5, r * 0.12)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.66, Math.PI * 1.08, Math.PI * 1.45)
  ctx.stroke()
}

export function at(ctx: CanvasRenderingContext2D, p: Vec, angle: number, fn: () => void): void {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(angle)
  fn()
  ctx.restore()
}
