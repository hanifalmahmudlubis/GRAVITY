export interface Stage {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  /** Bersihkan kanvas dan pasang skala layar. */
  begin(): void
}

export function createStage(canvas: HTMLCanvasElement, onResize: (stage: Stage) => void): Stage {
  const ctx = canvas.getContext('2d')!
  let dpr = 1
  const stage: Stage = {
    canvas,
    ctx,
    width: 0,
    height: 0,
    begin() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, stage.width, stage.height)
    },
  }
  const measure = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h || (w === stage.width && h === stage.height)) return
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    stage.width = w
    stage.height = h
    onResize(stage)
  }
  measure()
  new ResizeObserver(measure).observe(canvas)
  return stage
}

/** Nilai token warna dari CSS, supaya kanvas dan halaman memakai sumber yang sama. */
export function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim()
}

export const FONT = '"National Park Variable", system-ui, sans-serif'

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Angka gaya Indonesia: koma desimal. */
export const num = (v: number, digits = 1) =>
  (Math.abs(v) < 0.5 / 10 ** digits ? 0 : v).toLocaleString('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })

export function arrow(ctx: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }, color: string, ink: string): void {
  const len = Math.hypot(to.x - from.x, to.y - from.y)
  if (len < 6) return
  const ux = (to.x - from.x) / len
  const uy = (to.y - from.y) / len
  const head = Math.min(14, len * 0.5)
  const shape = () => {
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.moveTo(to.x - ux * head - uy * head * 0.6, to.y - uy * head + ux * head * 0.6)
    ctx.lineTo(to.x, to.y)
    ctx.lineTo(to.x - ux * head + uy * head * 0.6, to.y - uy * head - ux * head * 0.6)
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  shape()
  ctx.strokeStyle = ink
  ctx.lineWidth = 7
  ctx.stroke()
  shape()
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.stroke()
}

/** Label kecil di kanvas, dijaga tetap di dalam layar. */
export function tag(stage: Stage, text: string, x: number, y: number, bg: string, fg: string): void {
  const { ctx } = stage
  ctx.font = `600 16px ${FONT}`
  const w = ctx.measureText(text).width + 16
  const px = Math.max(4, Math.min(stage.width - w - 4, x))
  const py = Math.max(4, Math.min(stage.height - 32, y))
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.roundRect(px, py, w, 28, 4)
  ctx.fill()
  ctx.fillStyle = fg
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText(text, px + 8, py + 15)
}
