const HOLD_MS = 1000
const SLIDE_SECONDS = 1.45

// Ease up to a steady speed, then mirror the ramp for a soft landing.
// Integrating smoothstep keeps both velocity and acceleration continuous.
function slideEase(t) {
  const ramp = 0.4
  const time = Math.min(t, 1 - t)
  const u = time / ramp
  const distance = time < ramp ? ramp * u ** 3 * (1 - u / 2) : time - ramp / 2
  const progress = distance / (1 - ramp)
  return t < 0.5 ? progress : 1 - progress
}

// Scrolling and header links share one timer and one interruptible slide.
export function sectionHold(lenis, sections, motion) {
  const descending = sections.slice(1)
  const ascending = [...descending].reverse()
  let pending = null

  // Each layer travels between the viewport bottom and the fixed header.
  // Clamp the short Contact footer to its actual resting position.
  function boundary(layer, direction) {
    if (direction > 0) return Math.max(0, layer.offsetTop - innerHeight)
    const margin = parseFloat(getComputedStyle(layer).scrollMarginTop)
    return Math.min(lenis.limit, layer.offsetTop - margin)
  }

  function cancel() {
    if (!pending) return
    const { timer, onFinish } = pending
    clearTimeout(timer)
    pending = null
    lenis.reset()
    onFinish?.(false)
  }

  function slide(direction, from, to, onFinish) {
    const edge = from()
    const remaining = Math.abs(edge - window.scrollY)
    const transition = { direction, onFinish }
    pending = transition
    lenis.reset()

    function hold() {
      transition.timer = setTimeout(() => {
        if (pending !== transition) return
        if (lenis.isStopped || motion.matches || document.hidden ||
            Math.abs(window.scrollY - edge) > 1 || Math.abs(from() - edge) > 1) {
          cancel()
          return
        }
        lenis.scrollTo(to(), {
          duration: SLIDE_SECONDS,
          easing: slideEase,
          onComplete: () => {
            pending = null
            onFinish?.(true)
          },
        })
      }, HOLD_MS)
    }

    if (remaining <= 1) {
      lenis.scrollTo(edge, { immediate: true })
      hold()
    } else {
      lenis.scrollTo(edge, {
        duration: Math.min(0.65, 0.1 + remaining / 1450),
        easing: (t) => 1 - (1 - t) ** 3,
        onComplete: hold,
      })
    }
  }

  function navigate(section, onFinish) {
    // Pause where the link was clicked, even when skipping several sections.
    const start = window.scrollY
    const target = () => boundary(section, -1)
    const distance = target() - start
    if (Math.abs(distance) <= 1) {
      lenis.reset()
      onFinish(true)
      return
    }
    slide(Math.sign(distance), () => start, target, onFinish)
  }

  function input({ event, deltaX, deltaY }) {
    if (motion.matches) return false
    if (lenis.isStopped || event.target.closest?.('[data-lenis-prevent]')) return
    if (event.ctrlKey || event.touches?.length > 1 || event.defaultPrevented) {
      cancel()
      return false
    }
    if (event.key === 'Home' || event.key === 'End') {
      cancel()
      return false
    }
    const direction = Math.sign(deltaY)
    if (pending && direction * pending.direction < 0) cancel()
    if (pending) {
      // Repeated wheel ticks cannot restart the timer or queue another page.
      if (event.cancelable && deltaY !== 0) event.preventDefault()
      return false
    }
    if (deltaY === 0 || Math.abs(deltaX) > Math.abs(deltaY)) return

    const layers = direction > 0 ? descending : ascending
    const position = window.scrollY
    const layer = layers.find((el) => direction * (boundary(el, direction) - position) >= -1)
    if (!layer) return
    const from = () => boundary(layer, direction)
    const to = () => boundary(layer, -direction)
    const crossesEdge = (target) => direction * (target - from()) >= 0
    if (event.type === 'touchend') {
      // Lenis calculates the inertial target after the final touch event.
      queueMicrotask(() => {
        if (!pending && crossesEdge(lenis.targetScroll) && !lenis.isStopped) {
          slide(direction, from, to)
        }
      })
      return
    }
    if (!crossesEdge(lenis.targetScroll + deltaY)) return
    if (event.cancelable) event.preventDefault()
    slide(direction, from, to)
    return false
  }

  // Direct interactions take priority even while the section is stationary.
  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch') cancel()
  }, { capture: true })
  document.addEventListener('click', cancel, { capture: true })
  window.addEventListener('resize', cancel)
  window.addEventListener('pagehide', cancel)
  document.addEventListener('visibilitychange', cancel)
  document.addEventListener('keydown', (event) => {
    if (['Escape', 'Tab', 'Enter', 'Home', 'End'].includes(event.key)) cancel()
  })
  motion.addEventListener('change', cancel)
  return { input, cancel, navigate }
}
