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

// Scrolling and header links use the same interruptible slide.
export function createSectionSlides(lenis, sections, motion) {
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
    const { onFinish } = pending
    pending = null
    lenis.reset()
    onFinish?.(false)
  }

  function slide(target, onFinish) {
    lenis.reset()
    const distance = target - window.scrollY
    if (Math.abs(distance) <= 1) {
      onFinish?.(true)
      return
    }
    pending = { direction: Math.sign(distance), onFinish }
    lenis.scrollTo(target, {
      duration: SLIDE_SECONDS,
      easing: slideEase,
      onComplete: () => {
        pending = null
        onFinish?.(true)
      },
    })
  }

  function navigate(section, onFinish) {
    slide(boundary(section, -1), onFinish)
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
      // Repeated wheel ticks cannot restart the slide or queue another page.
      if (event.cancelable && deltaY !== 0) event.preventDefault()
      return false
    }
    if (deltaY === 0 || Math.abs(deltaX) > Math.abs(deltaY)) return

    const layers = direction > 0 ? descending : ascending
    const position = window.scrollY
    const layer = layers.find((el) => direction * (boundary(el, direction) - position) >= -1)
    if (!layer) return
    // Once the gesture crosses an edge, glide straight to the destination.
    const edge = boundary(layer, direction)
    const crossesEdge = (target) => direction * (target - edge) >= 0
    if (event.type === 'touchend') {
      // Lenis calculates the inertial target after the final touch event.
      queueMicrotask(() => {
        if (!pending && crossesEdge(lenis.targetScroll) && !lenis.isStopped) {
          slide(boundary(layer, -direction))
        }
      })
      return
    }
    if (!crossesEdge(lenis.targetScroll + deltaY)) return
    if (event.cancelable) event.preventDefault()
    slide(boundary(layer, -direction))
    return false
  }

  // Direct interactions take priority over an active slide.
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
