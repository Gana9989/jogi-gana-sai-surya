import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { buildProjects } from './projects'
import { setUpTheme, buildCertificates } from './gallery'
import { playIntro } from './intro'
import { setupLayers } from './layers'
import { createSectionSlides } from './section-slide'
import './gallery.css'

gsap.registerPlugin(ScrollTrigger)
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
const reduce = motionPreference.matches
const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]
const header = $('header')
const menu = $('.menu')
const navLinks = $$('nav a')
const sections = navLinks.map((a) => $(a.hash))
const lenis = reduce ? null : new Lenis({
  lerp: 0.075,
  wheelMultiplier: 0.88,
  smoothWheel: true,
  smoothKeyboard: true,
  syncTouch: true,
  virtualScroll: (data) => slides.input(data),
})
const slides = lenis && createSectionSlides(lenis, sections, motionPreference)
if (lenis) {
  motionPreference.addEventListener('change', ({ matches }) => {
    lenis.options.smoothWheel = !matches
    if (matches) lenis.scrollTo(window.scrollY, { immediate: true })
  })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
}
function setMenu(open) {
  header.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
}
menu.addEventListener('click', () => setMenu(!header.classList.contains('open')))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
document.addEventListener('click', (e) => {
  if (!header.contains(e.target)) setMenu(false)
})
header.addEventListener('focusout', (e) => {
  if (!header.contains(e.relatedTarget)) setMenu(false)
})
let selectedSection = null
function go(hash, link) {
  const dest = sections.find((el) => '#' + el.id === hash)
  if (!dest) return
  slides?.cancel()
  setMenu(false)
  const finish = () => {
    if (!link) return
    if (location.hash !== hash) history.pushState(null, '', hash)
    dest.setAttribute('tabindex', '-1')
    dest.focus({ preventScroll: true })
    dest.addEventListener('blur', () => dest.removeAttribute('tabindex'), { once: true })
  }
  if (slides && !motionPreference.matches && link && header.contains(link)) {
    // Keep the chosen link highlighted while passing intermediate sections.
    selectedSection = dest
    status()
    slides.navigate(dest, (arrived) => {
      selectedSection = null
      status()
      if (arrived) finish()
    })
    return
  }
  const target = Math.max(
    0,
    dest.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(dest).scrollMarginTop),
  )
  if (lenis && !motionPreference.matches) {
    const screens = Math.abs(target - window.scrollY) / innerHeight
    lenis.scrollTo(target, {
      duration: Math.min(1.8, 0.8 + 0.37 * screens),
      easing: (t) => 0.5 - Math.cos(Math.PI * t) / 2,
      onComplete: finish,
    })
  } else {
    window.scrollTo(0, target)
    finish()
  }
}
$$('a[href^="#"]').forEach((link) =>
  link.addEventListener('click', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    go(link.hash, link)
  }),
)
window.addEventListener('popstate', () => go(location.hash || '#home'))
function status() {
  header.classList.toggle('pinned', window.scrollY > 48)
  const atEnd = innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3
  const active = selectedSection
    ? sections.indexOf(selectedSection)
    : atEnd
      ? sections.length - 1
      : sections.findLastIndex((el) => el.getBoundingClientRect().top < innerHeight * 0.4)
  navLinks.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll', status, { passive: true })
const fmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
})
function updateClock() {
  $('#clock').textContent = fmt.format(new Date()) + ' IST'
}
updateClock()
setInterval(updateClock, 10000)
$('#year').textContent = new Date().getFullYear()
$('.email button').addEventListener('click', async () => {
  const message = $('.email span')
  const link = $('.email a')
  try {
    await navigator.clipboard.writeText(link.textContent.trim())
    message.textContent = 'Email copied'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(link)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    message.textContent = 'Email selected. Copy to save.'
  }
  setTimeout(() => (message.textContent = ''), 2800)
})
$$('details').forEach((item) => item.addEventListener('toggle', () => ScrollTrigger.refresh()))
setUpTheme()
buildCertificates(lenis, () => ScrollTrigger.refresh())
buildProjects(lenis, reduce)
status()
const opening = playIntro(lenis, reduce)
if (!reduce && !opening) {
  gsap.from('h1 > span, .summary, .actions', {
    duration: 0.74,
    opacity: 0,
    y: 24,
    ease: 'power3.out',
    stagger: 0.068,
    clearProps: 'opacity,transform',
  })
  gsap.from('.desk', {
    scale: 0.955,
    opacity: 0,
    duration: 0.93,
    ease: 'power3.out',
    clearProps: 'opacity,scale',
  })
  gsap.from('.base > *', {
    opacity: 0,
    y: 8,
    duration: 0.55,
    delay: 0.35,
    stagger: 0.06,
    clearProps: 'opacity,transform',
  })
}
setupLayers(sections)
// When tabbing backwards, an item can be inside the viewport but behind
// the next section's edge. Restore its natural position before drawing focus.
document.addEventListener('focusin', ({ target }) => {
  const section = target.closest('.layer')
  if (!section || target === section || !target.matches(':focus-visible')) return
  const bounds = target.getBoundingClientRect()
  const edge = section.getBoundingClientRect().bottom
  const bar = header.offsetHeight
  if (bounds.bottom <= edge && bounds.top >= bar) return
  if (bounds.height > innerHeight - bar) return
  const hiddenBelow = bounds.bottom > edge
  const y = hiddenBelow
    ? section.offsetTop + section.offsetHeight - innerHeight
    : window.scrollY + bounds.top - bar - 18
  if (lenis) lenis.scrollTo(Math.max(0, y), { immediate: true })
  else window.scrollTo(0, Math.max(0, y))
})
document.fonts.ready.then(() => {
  ScrollTrigger.refresh()
  if (location.hash && !window.scrollY) go(location.hash)
})
import('./scene')
  .then(({ mountDesk }) => mountDesk($('.desk'), reduce, !!opening, () => selectedSection !== null))
  .then((desk) => opening?.connect(desk))
  .catch((error) => {
    console.warn('Using the static JG-01 render.', error)
  })
