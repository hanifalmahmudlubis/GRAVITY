import '@fontsource-variable/national-park/wght.css'
import './styles.css'
import { isPaused, setPaused } from './core/loop'
import { createBench } from './labs/bench'
import { createMagnets } from './labs/magnets'
import { createOrbit } from './labs/orbit'
import { createTrack } from './labs/track'

const pause = document.getElementById('pause')!
pause.addEventListener('click', () => {
  setPaused(!isPaused())
  pause.setAttribute('aria-pressed', String(isPaused()))
})

// Ukuran huruf judul menentukan tempat kata GRAVITY, jadi tunggu fontnya.
document.fonts.load('700 48px "National Park Variable"').finally(() => {
  createBench()
  createTrack()
  createMagnets()
  createOrbit()
})
