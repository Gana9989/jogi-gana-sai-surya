import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { buildProjects } from './projects'
import { setUpTheme, buildCertificates } from './gallery'
import { playIntro } from './intro'
import './gallery.css'

gsap.registerPlugin(ScrollTrigger)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]
const header = $('header')
const menu = $('.menu')
const navLinks = $$('nav a')
const sections = navLinks.map((a) => $(a.hash))
const lenis = reduce ? null : new Lenis({ lerp: 0.105, smoothWheel: true })
if (lenis) {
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
function go(hash, push = false) {
  const dest = sections.find((el) => '#' + el.id === hash)
  if (!dest) return
  setMenu(false)
  const target = Math.max(
    0,
    dest.getBoundingClientRect().top + window.scrollY - (hash === '#home' ? 0 : 67),
  )
  const finish = () => {
    if (push && location.hash !== hash) history.pushState(null, '', hash)
    if (push) {
      dest.setAttribute('tabindex', '-1')
      dest.focus({ preventScroll: true })
      dest.addEventListener('blur', () => dest.removeAttribute('tabindex'), { once: true })
    }
  }
  if (lenis) lenis.scrollTo(target, { duration: 1.05, onComplete: finish })
  else {
    window.scrollTo(0, target)
    finish()
  }
}
$$('a[href^="#"]').forEach((link) =>
  link.addEventListener('click', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    go(link.hash, true)
  }),
)
window.addEventListener('popstate', () => go(location.hash || '#home'))
function status() {
  header.classList.toggle('pinned', window.scrollY > 48)
  const atEnd = innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3
  const active = atEnd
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
if (!reduce) {
  gsap.to('.intro', {
    yPercent: -6,
    scrollTrigger: { trigger: '.hero-body', start: 'top top', end: 'bottom top', scrub: true },
  })
  for (const el of $$('.section-head,.project,.portrait,.bio,footer .wrap')) {
    gsap.from(el, {
      y: 32,
      opacity: 0,
      duration: 0.78,
      ease: 'power3.out',
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: el, start: 'top 95%', once: true },
    })
  }
}
document.fonts.ready.then(() => {
  ScrollTrigger.refresh()
  if (location.hash && !window.scrollY) go(location.hash)
})
import('./scene')
  .then(({ mountDesk }) => mountDesk($('.desk'), reduce, !!opening))
  .then((desk) => {
    opening?.connect(desk)
    if (!reduce)
      ScrollTrigger.create({
        trigger: '.model',
        start: 'top 8%',
        end: 'bottom top',
        onUpdate: (self) => desk.scroll(self.progress),
      })
  })
  .catch((error) => {
    console.warn('Using the static JG-01 render.', error)
  })
