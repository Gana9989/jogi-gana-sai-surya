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

// Only forward gestures start a transition. Let anchor navigation, focus,
// history restoration and the scrollbar go straight to their destinations.
export function sectionHold(lenis, sections, motion) {
  const destinations = sections.slice(1)
  const boundary = (next) => Math.max(0, next.offsetTop - innerHeight)
  let pending = null
  let timer

  function cancel() {
    if (!pending) return
    clearTimeout(timer)
    pending = null
    lenis.reset()
  }

  function advance(next) {
    const edge = boundary(next)
    const remaining = edge - window.scrollY
    pending = next
    lenis.reset()

    function hold() {
      // Start the clock only after the end of the current section is visible.
      timer = setTimeout(() => {
        if (pending !== next) return
        if (lenis.isStopped || motion.matches || document.hidden ||
            Math.abs(window.scrollY - edge) > 1 || Math.abs(boundary(next) - edge) > 1) {
          cancel()
          return
        }
        lenis.scrollTo(next, {
          duration: SLIDE_SECONDS,
          easing: slideEase,
          onComplete: () => { pending = null },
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
    if (deltaY < 0) {
      cancel()
      return
    }
    if (pending) {
      // Repeated wheel ticks cannot restart the timer or queue another page.
      if (event.cancelable && deltaY > 0) event.preventDefault()
      return false
    }
    if (deltaY === 0 || Math.abs(deltaX) > deltaY) return

    const next = destinations.find((el) => boundary(el) >= window.scrollY - 1)
    if (!next) return
    const edge = boundary(next)
    if (event.type === 'touchend') {
      // Lenis calculates the inertial target after the final touch event.
      queueMicrotask(() => {
        if (!pending && lenis.targetScroll > edge && !lenis.isStopped) advance(next)
      })
      return
    }
    if (lenis.targetScroll + deltaY < edge) return
    if (event.cancelable) event.preventDefault()
    advance(next)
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
