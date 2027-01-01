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

// Only scroll gestures start a transition. Anchor navigation, focus,
// history restoration and the scrollbar go straight to their destinations.
export function sectionHold(lenis, sections, motion) {
  const descending = sections.slice(1)
  const ascending = [...descending].reverse()
  let pendingDirection = 0
  let timer

  // Each layer travels between the viewport bottom and the fixed header.
  // Clamp the short Contact footer to its actual resting position.
  function boundary(layer, direction) {
    if (direction > 0) return Math.max(0, layer.offsetTop - innerHeight)
    const margin = parseFloat(getComputedStyle(layer).scrollMarginTop)
    return Math.min(lenis.limit, layer.offsetTop - margin)
  }

  function cancel() {
    if (!pendingDirection) return
    clearTimeout(timer)
    pendingDirection = 0
    lenis.reset()
  }

  function slide(layer, direction, edge) {
    const remaining = Math.abs(edge - window.scrollY)
    pendingDirection = direction
    lenis.reset()

    function hold() {
      // Let long sections scroll normally until their leading edge settles.
      timer = setTimeout(() => {
        if (pendingDirection !== direction) return
        if (lenis.isStopped || motion.matches || document.hidden ||
            Math.abs(window.scrollY - edge) > 1 || Math.abs(boundary(layer, direction) - edge) > 1) {
          cancel()
          return
        }
        lenis.scrollTo(boundary(layer, -direction), {
          duration: SLIDE_SECONDS,
          easing: slideEase,
          onComplete: () => { pendingDirection = 0 },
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
    if (direction * pendingDirection < 0) cancel()
    if (pendingDirection) {
      // Repeated wheel ticks cannot restart the timer or queue another page.
      if (event.cancelable && deltaY !== 0) event.preventDefault()
      return false
    }
    if (deltaY === 0 || Math.abs(deltaX) > Math.abs(deltaY)) return

    const layers = direction > 0 ? descending : ascending
    const position = window.scrollY
    const layer = layers.find((el) => direction * (boundary(el, direction) - position) >= -1)
    if (!layer) return
    const edge = boundary(layer, direction)
    const crossesEdge = (target) => direction * (target - edge) >= 0
    if (event.type === 'touchend') {
      // Lenis calculates the inertial target after the final touch event.
      queueMicrotask(() => {
        if (!pendingDirection && crossesEdge(lenis.targetScroll) && !lenis.isStopped) {
          slide(layer, direction, edge)
        }
      })
      return
    }
    if (!crossesEdge(lenis.targetScroll + deltaY)) return
    if (event.cancelable) event.preventDefault()
    slide(layer, direction, edge)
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
  return { input, cancel }
}
