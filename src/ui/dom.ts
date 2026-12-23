export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

/** Sambungkan slider dengan keluarannya. Dipanggil sekali di awal, lalu tiap berubah. */
export function bindRange(id: string, format: (v: number) => string, apply: (v: number) => void): (v: number) => void {
  const input = $<HTMLInputElement>(id)
  const out = input.parentElement!.querySelector('output')!
  const sync = () => {
    const v = Number(input.value)
    out.textContent = format(v)
    input.setAttribute('aria-valuetext', format(v))
    apply(v)
  }
  input.addEventListener('input', sync)
  sync()
  return (v) => {
    input.value = String(v)
    sync()
  }
}

export const click = (id: string, fn: () => void) => $(id).addEventListener('click', fn)
