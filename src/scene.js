import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { makeComputer } from './model'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export async function mountDesk(stage, reduce, startWithHeart) {
  const canvas = stage.querySelector('canvas')
  const button = stage.querySelector('.spin')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) throw Error('WebGL 2 unavailable')
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setClearColor(0xffffff, 0)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.03
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(23, 1, 0.1, 50)
  const [studio, roughness] = await Promise.all([
    new HDRLoader().loadAsync(import.meta.env.BASE_URL + 'studio_small_08_1k.hdr'),
    new T.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'metal_plate_rough_1k.jpg'),
  ])
  studio.mapping = T.EquirectangularReflectionMapping
  scene.environment = studio
  scene.environmentIntensity = 0.23
  scene.environmentRotation.y = 0.6
  const sun = new T.DirectionalLight(0xfff9f1, 2.18)
  sun.position.set(-6, 8, 4.04)
  const fill = new T.HemisphereLight(0xfffcf6, 0xb5a997, 0.54)
  const rim = new T.DirectionalLight(0xe8eeff, 1.08)
  rim.position.set(1, 4, -5)
  scene.add(sun, fill, rim)
  const { root, screen, keycaps } = makeComputer(roughness)
  const pivot = new T.Group()
  scene.add(pivot)
  root.position.set(-0.06, 0, -0.7)
  pivot.add(root)
  const angle = -0.52
  const pose = { yaw: angle, pitch: 0.345, x: 0, y: 0, turn: 0 }
  const hover = { x: 0, y: 0 }
  const pointer = new T.Vector2()
  const ray = new T.Raycaster()
  let visible = true,
    face = startWithHeart ? 1 : 0,
    flight = 1,
    down = null,
    returnTimer,
    prevBlink = false
  const keys = keycaps[0].caps
  function draw(time) {
    if (!visible || document.hidden) return
    pivot.rotation.y = flight * (pose.yaw + pose.turn + pose.x * 0.064)
    const tilt = flight * (pose.pitch + pose.y * 0.03)
    // Start on the center of the curved glass, then pull back to the desk.
    const dist = T.MathUtils.lerp(14.3, 15.75, flight)
    const x = T.MathUtils.lerp(root.position.x, -0.08, flight)
    const y = T.MathUtils.lerp(2.265, 1.55, flight)
    const z = T.MathUtils.lerp(root.position.z + 1.045, 0, flight)
    camera.position.set(x, y + dist * Math.sin(tilt), z + dist * Math.cos(tilt))
    camera.lookAt(x, y, z)
    const blink = !reduce && face !== 1 && time % 4.86 > 4.7
    prevBlink = blink
    screen.draw(face, blink, hover.x, hover.y)
    renderer.render(scene, camera)
  }
  function resize() {
    const { width, height } = canvas.getBoundingClientRect()
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, 1440 / Math.max(width, height)))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.fov =
      (2 * Math.atan(Math.tan((23 * Math.PI) / 360) / Math.min(1, camera.aspect)) * 180) / Math.PI
    camera.updateProjectionMatrix()
    draw(gsap.ticker.time)
  }
  resize()
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) draw(gsap.ticker.time)
  }).observe(stage)
  let last = 0,
    dirty = true
  const schedule = () => {
    dirty = true
  }
  gsap.ticker.add((time) => {
    // The scroll layer moves the last rendered frame. Do not compete with
    // scrolling for GPU time unless the visitor is dragging the computer.
    if (!visible || (!down && ScrollTrigger.isScrolling())) return
    const blinking = !reduce && face !== 1 && time % 4.86 > 4.7
    if ((dirty || prevBlink !== blinking) && time - last > 0.011) {
      draw(time)
      last = time
      dirty = false
    }
  })
  function move(target, params, duration = 0.5) {
    gsap.to(target, {
      ...params,
      overwrite: 'auto',
      duration: reduce ? 0 : duration,
      ease: 'power3.out',
      onUpdate: schedule,
    })
  }
  function changeFace() {
    face = (face + 1) % 3
    schedule()
  }
  function press(index) {
    const key = keycaps[index]
    if (!key) return
    if (!reduce) {
      const k = { dy: 0 }
      gsap.to(k, {
        dy: 0.047,
        duration: 0.09,
        yoyo: true,
        repeat: 1,
        onUpdate: () => {
          key.matrix.elements[13] = 0.205 - k.dy
          keys.setMatrixAt(index, key.matrix)
          keys.instanceMatrix.needsUpdate = true
          schedule()
        },
      })
    }
    changeFace()
  }
  function home(wait = 0) {
    clearTimeout(returnTimer)
    returnTimer = setTimeout(() => {
      pose.yaw -= Math.round((pose.yaw - angle) / (2 * Math.PI)) * Math.PI * 2
      move(pose, { yaw: angle, pitch: 0.345 }, 1.1)
    }, wait)
  }
  button.addEventListener('click', () => {
    if (reduce) {
      changeFace()
      home()
      return
    }
    if (down || (gsap.isTweening(pose) && Math.abs(pose.turn) > 0.01)) return
    home()
    gsap.to(pose, {
      turn: Math.PI * 2,
      duration: 1.62,
      ease: 'power2.inOut',
      onUpdate: schedule,
      onComplete: () => {
        pose.turn = 0
        changeFace()
      },
    })
  })
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!visible || down || e.pointerType === 'touch' || reduce || stage.closest('.booting')) return
      if (ScrollTrigger.isScrolling()) return
      const rect = canvas.getBoundingClientRect()
      hover.x = T.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1)
      hover.y = T.MathUtils.clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1)
      move(pose, { x: hover.x, y: hover.y }, 0.82)
    },
    { passive: true },
  )
  canvas.addEventListener('pointerdown', (e) => {
    if (down || e.button !== 0 || pose.turn !== 0) return
    clearTimeout(returnTimer)
    gsap.killTweensOf(pose)
    down = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: pose.yaw,
      pitch: pose.pitch,
      moved: false,
    }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (down?.id !== e.pointerId) return
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y
    if (Math.hypot(dx, dy) < 4 && !down.moved) return
    down.moved = true
    pose.yaw = down.yaw + (dx * 6.6) / canvas.clientWidth
    pose.pitch = T.MathUtils.clamp(down.pitch + (dy * 1.75) / canvas.clientHeight, 0.094, 0.82)
    schedule()
  })
  function release(e) {
    if (e.pointerId !== down?.id) return
    if (!down.moved && e.type === 'pointerup') {
      const rect = canvas.getBoundingClientRect()
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      )
      ray.setFromCamera(pointer, camera)
      const key = ray.intersectObject(keys, false)[0]
      if (key) press(key.instanceId)
      else changeFace()
    }
    down = null
    home(reduce ? 0 : 2600)
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, release)
  canvas.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'Home'].includes(e.key))
      e.preventDefault()
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      move(pose, { yaw: pose.yaw + (e.key === 'ArrowLeft' ? -0.5 : 0.5) })
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      move(pose, {
        pitch: T.MathUtils.clamp(pose.pitch + (e.key === 'ArrowUp' ? 0.09 : -0.09), 0.094, 0.82),
      })
    } else if (e.key === 'Home') home()
    else if (e.key === ' ' || e.key === 'Enter')
      press(keycaps.findIndex((k) => k.name === (e.key === ' ' ? 'space' : 'enter')))
    else if (e.key.length === 1) press(keycaps.findIndex((k) => k.name === e.key.toLowerCase()))
  })
  stage.classList.add('active')
  canvas.tabIndex = 0
  button.disabled = false
  canvas.addEventListener('webglcontextlost', () => {
    stage.classList.remove('active')
    canvas.tabIndex = -1
    button.disabled = true
  })
  canvas.addEventListener('webglcontextrestored', () => {
    resize()
    stage.classList.add('active')
    canvas.tabIndex = 0
    button.disabled = false
  })
  return {
    reveal(progress) {
      flight = progress
      draw(gsap.ticker.time)
    },
    // Project the 374 lit texels of the 768-wide screen from the opening pose.
    heartFraction: (2.46 * 374 / 768) / (2 * 14.3 * Math.tan(23 * Math.PI / 360)),
  }
}
