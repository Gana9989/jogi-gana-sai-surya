import { gsap } from 'gsap'
import { heart } from './heart'

const clamp = gsap.utils.clamp(0, 1)
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)

// Sample the actual laid-out glyphs, including the two-line phone layout. Each
// little square departs from the name and lands inside a lit cell on the CRT.
function scatterName(canvas, letters, heartWidth) {
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  const unit = Math.max(2, w / 310, h / 290)
  const sample = document.createElement('canvas')
  sample.width = Math.ceil(w / unit)
  sample.height = Math.ceil(h / unit)
  const ink = sample.getContext('2d', { willReadFrequently: true })
  const font = getComputedStyle(letters[0])
  ink.scale(1 / unit, 1 / unit)
  ink.font = font.fontWeight + ' ' + font.fontSize + ' ' + font.fontFamily
  ink.textBaseline = 'middle'
  for (const letter of letters) {
    const rect = letter.getBoundingClientRect()
    ink.fillText(letter.textContent, rect.left, rect.top + rect.height * 0.52)
  }
  const { data } = ink.getImageData(0, 0, sample.width, sample.height)
  const cells = []
  const cell = heartWidth / 11
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 90) continue
    const x = (((i / 4) % sample.width) + 0.5) * unit
    const y = (Math.floor(i / 4 / sample.width) + 0.5) * unit
    cells.push({
      x,
      y,
      arc: (Math.random() - 0.5) * Math.min(w, h) * 0.16,
      delay: Math.random() * 0.05 + (1 - Math.abs((2 * x) / w - 1)) * 0.1,
    })
  }
  // Match left to left and right to right. The pixels converge in gentle arcs
  // instead of crossing the entire name to reach random parts of the heart.
  const divisions = Math.max(1, Math.ceil(Math.sqrt(cells.length / heart.length)))
  const spacing = cell / divisions
  const targets = []
  for (const [col, row] of heart) {
    for (let i = 0; i < divisions; i++) {
      for (let j = 0; j < divisions; j++) {
        targets.push({ x: col * divisions + i, y: row * divisions + j })
      }
    }
  }
  const byColumn = (a, b) => a.x - b.x || a.y - b.y
  cells.sort(byColumn)
  targets.sort(byColumn)
  cells.forEach((p, i) => {
    const dest = targets[Math.floor(((i + 0.5) * targets.length) / cells.length)]
    p.endX = w / 2 - cell * 5.5 + (dest.x + 0.5) * spacing
    p.endY = h / 2 - cell * 4.5 + (dest.y + 0.5) * spacing
  })
  const ratio = Math.min(window.devicePixelRatio, 2, 1920 / Math.max(w, h))
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / w, canvas.height / h)
  return (progress) => {
    ctx.clearRect(0, 0, w, h)
    const side = mix(unit * 1.04, spacing, smooth(progress))
    const warmth = smooth(clamp(progress / 0.76))
    ctx.fillStyle = 'rgb(255,' + mix(249, 116, warmth) + ',' + mix(245, 34, warmth) + ')'
    for (const p of cells) {
      // Ease the entire curve so each square starts and lands at rest.
      const t = smooth(clamp((progress - p.delay) / 0.85))
      const x = mix(p.x, p.endX, t)
      const y = mix(p.y, p.endY, t) + p.arc * 4 * t * (1 - t)
      ctx.fillRect(x - side / 2, y - side / 2, side, side)
    }
  }
}

function atmosphere(stage, signal) {
  const canvas = stage.querySelector('.boot-stars')
  const ctx = canvas.getContext('2d')
  const w = (canvas.width = Math.min(1800, stage.clientWidth))
  const h = (canvas.height = Math.round((w * stage.clientHeight) / stage.clientWidth))
  const specks = Array.from({ length: Math.min(155, Math.round((w * h) / 6700)) }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    depth: Math.random(),
    phase: Math.random() * 7,
  }))
  const horizon = stage.querySelector('.boot-horizon')
  const grid = stage.querySelector('.boot-grid')
  let dx = 0,
    dy = 0,
    x = 0,
    y = 0
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return
      dx = (event.clientX / innerWidth - 0.5) * 30
      dy = (event.clientY / innerHeight - 0.5) * 18
    },
    { passive: true, signal },
  )
  return (time) => {
    x = mix(x, dx, 0.09)
    y = mix(y, dy, 0.09)
    horizon.style.translate = x + 'px ' + y + 'px'
    grid.style.translate = -x * 0.65 + 'px ' + -y * 0.35 + 'px'
    ctx.clearRect(0, 0, w, h)
    for (const s of specks) {
      const px = s.x - s.depth * x + Math.sin(s.phase + time) * 4
      const py = (h + s.y - s.depth * (time * 19 + y)) % h
      const size = 0.65 + s.depth * 1.9
      ctx.globalAlpha = 0.26 + s.depth * 0.4 + 0.2 * Math.sin(s.phase + time * 2.4)
      ctx.fillStyle = s.phase > 4 ? '#ff7834' : '#fff4de'
      ctx.fillRect(px, py, size, size)
      if (s.depth > 0.91) {
        ctx.globalAlpha *= 0.34
        ctx.fillRect(px - size, py + size / 2, size * 3, 1)
        ctx.fillRect(px + size / 2, py - size, 1, size * 3)
      }
    }
  }
}

export function playIntro(lenis, reduce) {
  const root = document.documentElement
  const boot = document.querySelector('#boot')
  if (!root.classList.contains('booting') || reduce) {
    root.classList.remove('booting')
    boot.remove()
    return null
  }
  const $ = (selector) => boot.querySelector(selector)
  const model = document.querySelector('.model')
  const skip = $('.boot-skip')
  const stage = $('.boot-stage')
  const name = $('.boot-name')
  const cursor = $('.boot-cursor')
  const icon = $('.boot-heart')
  const pixels = $('.boot-pixels')
  const controls = new AbortController()
  const { signal } = controls
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const copy = '.availability, h1 > span, .summary, .actions'
  const controlsAndLinks = '.header, .base > *, .spin'
  const landing = controlsAndLinks + ', ' + copy
  const timeline = gsap.timeline({ paused: true })
  let done = false,
    scene,
    flying,
    timer

  // Let visitors interact as soon as the camera settles, even during the fade.
  function releasePage() {
    if (!boot.isConnected) return
    gsap.set(model, { clearProps: 'transform,opacity' })
    root.classList.remove('booting')
    boot.close()
    boot.remove()
    lenis?.start()
    lenis?.resize()
    flying?.reveal(1)
  }

  function finish() {
    if (done) return
    done = true
    controls.abort()
    clearTimeout(timer)
    gsap.ticker.remove(tick)
    timeline.kill()
    gsap.set(landing, { clearProps: 'transform,opacity,visibility' })
    releasePage()
  }
  let start, duration, stars, scatter
  const dissolve = { progress: 0 }
  const camera = { progress: 0 }
  const morphStart = 2.91
  const morphDuration = 1.05
  const heartReady = morphStart + morphDuration
  const heartHold = 1
  const fadeStart = heartReady + heartHold
  const fadeDuration = 0.36
  // Match the two hearts while the camera is still. Keep the canvas and
  // Three.js camera on the same curve as the monitor comes into view.
  const zoomStart = fadeStart + 0.2
  const zoom = {
    duration: 1.3,
    // Quintic smootherstep brings both velocity and acceleration to zero at each end.
    ease: (t) => t * t * t * (10 + t * (6 * t - 15)),
  }
  const zoomEnd = zoomStart + zoom.duration
  const computerHold = 1
  const homeStart = zoomEnd + computerHold
  // Drive this one-shot timeline from real time. Loading the HDR environment
  // or switching tabs must never extend it into a loading screen.
  function tick() {
    const elapsed = (performance.now() - start) / 1000
    if (elapsed >= duration) return finish()
    timeline.time(elapsed)
    if (elapsed < fadeStart + fadeDuration) stars(elapsed)
  }
  try {
    boot.showModal()
    boot.focus({ preventScroll: true })
    // Cover the reserved Windows scrollbar gutter without shifting the hero.
    const fitViewport = () => {
      boot.style.width = window.innerWidth + 'px'
    }
    fitViewport()
    window.addEventListener('resize', fitViewport, { signal })
    lenis?.stop()
    skip.onclick = finish
    boot.addEventListener('cancel', finish, { signal })
    window.addEventListener('hashchange', finish, { signal })
    window.addEventListener('pagehide', finish, { signal })
    motion.addEventListener('change', finish, { signal })
    boot.dispatchEvent(new Event('ready'))

    for (const line of name.children) {
      const letters = [...line.textContent].map((char) => {
        const letter = document.createElement('i')
        letter.textContent = char
        return letter
      })
      line.replaceChildren(...letters)
    }
    const stop = document.createElement('i')
    stop.textContent = '.'
    stop.className = 'stop'
    name.lastElementChild.append(stop)
    const letters = [...name.querySelectorAll('i')]
    icon.firstElementChild.setAttribute('d', heart.map(([x, y]) => 'M' + x + ' ' + y + 'h1v1h-1Z').join(''))
    stars = atmosphere(stage, signal)
    const first = () => letters[0].getBoundingClientRect()
    const cursorX = () => first().left - stage.clientWidth / 2
    const cursorY = () => first().top + first().height * 0.22 - stage.clientHeight / 2

    function alignScreen() {
      // Let a refresh further down the page fade back to the restored section.
      if (window.scrollY > 1) return
      // A late WebGL scene keeps its normal pose. Never hold up the reveal.
      flying = model.closest('.active') ? scene : null
      flying?.reveal(0)
      const rect = model.getBoundingClientRect()
      const scale = icon.clientWidth / (rect.width * (flying?.heartFraction ?? 0.18))
      gsap.set(model, {
        scale,
        x: stage.clientWidth / 2 - rect.left - rect.width / 2 + (flying ? 0 : scale * rect.width * 0.025),
        y: stage.clientHeight / 2 - rect.top - rect.height / 2 + (flying ? 0 : scale * rect.height * 0.11),
      })
    }
    // Keep the hidden links out of the tab order during the computer close-up.
    gsap.set(landing, { opacity: 0, visibility: 'hidden' })
    gsap.set(cursor, { xPercent: -50, yPercent: -50, x: 0, y: 0 })
    gsap.set(letters, { opacity: 0, yPercent: 28 })
    gsap.set($('.boot-sub'), { opacity: 0, y: 10 })
    gsap.set($('.boot-copy'), { visibility: 'visible' })
    timeline
      .to(cursor, { opacity: 0, duration: 0.08, repeat: 1, yoyo: true }, 0.12)
      .to(cursor, { x: cursorX, y: cursorY, duration: 0.19, ease: 'power2.inOut' }, 0.28)
      .to(cursor, { opacity: 0, duration: 0.08 }, 0.47)
      .to(letters, { opacity: 1, yPercent: 0, duration: 0.29, stagger: 0.029, ease: 'power3.out' }, 0.43)
      .to($('.boot-sub'), { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' }, 0.94)
      .call(() => name.classList.add('glitch'), null, 1.25)
      .call(() => name.classList.remove('glitch'), null, 1.32)
      .to($('.boot-sub'), { opacity: 0, y: -8, duration: 0.3, ease: 'sine.inOut' }, morphStart - 0.07)
      .call(
        () => {
          scatter = scatterName(pixels, letters, icon.clientWidth)
        },
        null,
        morphStart,
      )
      .to(name, { opacity: 0, duration: 0.23, ease: 'sine.inOut' }, morphStart)
      .fromTo(pixels, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: 'sine.out' }, morphStart)
      .to(
        dissolve,
        {
          progress: 1,
          duration: morphDuration,
          ease: 'none',
          onUpdate: () => scatter?.(dissolve.progress),
        },
        morphStart,
      )
      .to(pixels, { opacity: 0, duration: 0.22, ease: 'sine.inOut' }, heartReady - 0.22)
      .to(icon, { opacity: 1, duration: 0.25, ease: 'sine.inOut' }, heartReady - 0.27)
      .to(
        icon,
        { scale: 1.13, duration: 0.16, ease: 'sine.inOut', repeat: 3, yoyo: true },
        heartReady + 0.06,
      )
      .to($('.boot-progress i'), { scaleX: 1, ease: 'none', duration: fadeStart }, 0)
      .call(alignScreen, null, fadeStart - 0.06)
      .to(boot, { opacity: 0, duration: fadeDuration, ease: 'sine.inOut' }, fadeStart)
      .to(model, { x: 0, y: 0, scale: 1, ...zoom }, zoomStart)
      .to(
        camera,
        {
          progress: 1,
          ...zoom,
          onUpdate: () => flying?.reveal(camera.progress),
        },
        zoomStart,
      )
      .call(releasePage, null, zoomEnd)
      .set(landing, { clearProps: 'visibility' }, homeStart)
      .fromTo(
        copy,
        { y: 8 },
        { y: 0, opacity: 1, duration: 0.64, stagger: 0.05, ease: 'sine.inOut', immediateRender: false },
        homeStart,
      )
      .to(
        controlsAndLinks,
        { opacity: 1, duration: 0.6, stagger: 0.04, ease: 'sine.inOut' },
        homeStart + 0.06,
      )

    duration = timeline.duration()
    timer = setTimeout(finish, duration * 1000 + 120)
    start = performance.now()
    gsap.ticker.add(tick)
  } catch (error) {
    finish()
    console.warn('Opening the portfolio without the intro.', error)
    return null
  }
  return {
    connect(desk) {
      if (!done) scene = desk
    },
  }
}
