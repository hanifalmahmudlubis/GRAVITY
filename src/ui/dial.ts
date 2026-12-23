const names = ['bawah', 'kanan bawah', 'kanan', 'kanan atas', 'atas', 'kiri atas', 'kiri', 'kiri bawah']

/** Piringan arah gravitasi. 0 derajat ke bawah, 90 ke kanan. */
export function createDial(el: HTMLElement, onChange: (deg: number) => void): void {
  let deg = 0
  el.tabIndex = 0
  el.setAttribute('role', 'slider')
  el.setAttribute('aria-label', 'Arah gravitasi')
  el.setAttribute('aria-valuemin', '0')
  el.setAttribute('aria-valuemax', '345')
  const ticks = Array.from({ length: 24 }, (_, i) => {
    const long = i % 6 === 0
    return `<line x1="50" y1="${long ? 86 : 89}" x2="50" y2="94" transform="rotate(${i * 15} 50 50)" stroke="var(--dado)" stroke-width="${long ? 3 : 1.6}"/>`
  }).join('')
  el.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="var(--paper)"/>${ticks}<g data-hand><path d="M50 26V74M39 63l11 12 11-12" fill="none" stroke="var(--ink)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 26V74M39 63l11 12 11-12" fill="none" stroke="var(--force)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`
  const hand = el.querySelector<SVGGElement>('[data-hand]')!

  const set = (value: number, notify = true) => {
    deg = ((Math.round(value / 15) * 15) % 360 + 360) % 360
    hand.setAttribute('transform', `rotate(${-deg} 50 50)`)
    el.setAttribute('aria-valuenow', String(deg))
    el.setAttribute('aria-valuetext', `ke ${names[Math.round(deg / 45) % 8]}, ${deg} derajat`)
    if (notify) onChange(deg)
  }
  const point = (e: PointerEvent) => {
    const r = el.getBoundingClientRect()
    const x = e.clientX - (r.left + r.width / 2)
    const y = e.clientY - (r.top + r.height / 2)
    if (Math.hypot(x, y) > 6) set((Math.atan2(x, y) * 180) / Math.PI)
  }
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId)
    point(e)
  })
  el.addEventListener('pointermove', (e) => {
    if (el.hasPointerCapture(e.pointerId)) point(e)
  })
  el.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key]
    if (d) set(deg + d)
    else if (e.key === 'Home') set(0)
    else return
    e.preventDefault()
  })
  set(0, false)
}
