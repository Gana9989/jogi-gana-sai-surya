import { gsap } from 'gsap'

// Leave the section boundaries in normal flow. Only the contents behind the
// next edge move, so a long section can still be read at normal scroll speed.
export function setupLayers(sections) {
  const media = gsap.matchMedia()
  media.add(
    { motion: '(prefers-reduced-motion: no-preference)', phone: '(max-width: 760px)' },
    ({ conditions: { motion, phone } }) => {
      if (!motion) return
      const bar = phone ? 66 : 72
      const available = () => Math.max(0, innerHeight - bar)
      const footer = sections.at(-1)

      sections.slice(0, -1).forEach((section, index) => {
        const next = sections[index + 1]
        const content = section.firstElementChild
        const distance = () => Math.min(content.offsetHeight - (index === 0 ? bar : 0), available())
        const linger = () => section.offsetHeight - content.offsetHeight
        // The accordion and gallery buttons should stay easy to target while
        // their section settles. Keep their movement small and linear.
        const hasControls = section.id === 'about' || section.id === 'certificates'
        const depth = hasControls ? 0.12 : phone ? 0.23 : 0.36
        const exit = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: next,
            start: () => 'top ' + (bar + distance() + linger()) + 'px',
            end: 'top ' + bar + 'px',
            invalidateOnRefresh: true,
            scrub: true,
          },
        })
        exit.to(content, {
          y: () => distance() * depth + (hasControls ? 0 : linger()),
          duration: 1,
          ease: hasControls ? 'none' : 'sine.out',
        }, 0)
        exit.to(section, { '--shade': 0.14, duration: 1, ease: 'sine.inOut' }, 0)

        if (index === 0) {
          // Give the computer more depth than the type. Keep the intro's
          // camera animation on its own element, independent of scrolling.
          exit.to('.intro', { y: () => -distance() * (phone ? 0.08 : 0.17), duration: 1 }, 0)
        }
      })

      // Coordinate the entrances with the visible edge. No timers, snap
      // points, or delayed reveals when reversing direction or following links.
      function enter(selector, offset) {
        const targets = gsap.utils.toArray(selector)
        if (!targets.length) return
        const section = targets[0].closest('section,footer')
        gsap.fromTo(targets, { y: offset, opacity: 0.52 }, {
          y: 0,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: () => 'clamp(top ' + (bar + available() * 0.49) + 'px)',
            invalidateOnRefresh: true,
            scrub: true,
          },
        })
      }
      enter('#projects .section-head', phone ? 16 : 36)
      enter('.portrait', phone ? 18 : 28)
      enter('.bio', phone ? 24 : 62)
      enter('#certificates .section-head', phone ? 16 : 36)
      enter('.cert-filters', phone ? 24 : 50)

      // offsetTop is measured before transforms. This also handles the
      // second row on tablets and individual cards on phones.
      for (const project of document.querySelectorAll('.project')) {
        const row = () => 'top+=' + project.offsetTop
        gsap.fromTo(project, { y: phone ? 26 : 44, opacity: 0.55 }, {
          y: 0,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#projects',
            start: () => row() + ' bottom',
            end: () => row() + ' 68%',
            scrub: true,
          },
        })
        // Individual translate leaves the existing pointer tilt intact.
        gsap.fromTo(project.querySelector('.art'), { translate: '0 -4%' }, {
          translate: '0 4%',
          ease: 'none',
          scrollTrigger: {
            trigger: '#projects',
            start: () => row() + ' bottom',
            end: () => row() + ' top',
            scrub: true,
          },
        })
      }

      gsap.fromTo(footer.firstElementChild, {
        y: () => -Math.min(footer.offsetHeight, available()) * (phone ? 0.12 : 0.2),
      }, {
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: footer,
          start: 'top bottom',
          end: 'clamp(top ' + bar + 'px)',
          invalidateOnRefresh: true,
          scrub: true,
        },
      })
    },
  )
  return media
}
