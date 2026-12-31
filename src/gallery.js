const certificates = [
  ['google-ai.jpg', 'Google', 'Jul 2026', 'Google AI Professional Certificate'],
  ['analysis.jpg', 'IBM', 'Sep 2026', 'Data Analysis with Python'],
  ['fullstack.jpg', 'Udemy', 'Nov 2026', 'The Complete Full-Stack Web Development Bootcamp'],
  ['git.jpg', 'GitMastery', 'Nov 2026', 'Advanced Git Workflows'],
  ['deloitte.png', 'Forage', 'Sep 2026', 'Deloitte Data Analytics Job Simulation'],
  ['java-dsa.jpg', 'MentiBY', 'Nov 2026', 'Java + DSA Course'],
  ['python.jpg', 'IBM', 'Aug 2026', 'Python for Data Science, AI & Development'],
  ['workflow.jpg', 'DataCamp', 'Jul 2026', 'Introduction to Workflow Automation with n8n'],
  ['sql.jpg', 'IBM', 'Aug 2026', 'Databases and SQL for Data Science with Python'],
  ['ai-apps.jpg', 'Google', 'Jul 2026', 'AI for App Building'],
  ['python-project.jpg', 'IBM', 'Aug 2026', 'Python Project for Data Science'],
  ['pandas.jpg', 'DataCamp', 'Jul 2026', 'Data Manipulation with pandas'],
  ['ai-data.jpg', 'Google', 'Jul 2026', 'AI for Data Analysis'],
  ['methodology.jpg', 'IBM', 'Aug 2026', 'Data Science Methodology'],
  ['job-ready-data-science.jpg', 'CodeWithHarry', 'Jan 2026', 'The Ultimate Job Ready Data Science Course'],
  ['ai-research.jpg', 'Google', 'Jul 2026', 'AI for Research and Insights'],
  ['tools.jpg', 'IBM', 'Aug 2026', 'Tools for Data Science'],
  ['intermediate-python.jpg', 'DataCamp', 'Jul 2026', 'Intermediate Python'],
  ['ai-content.jpg', 'Google', 'Jul 2026', 'AI for Content Creation'],
  ['code-unnati.jpg', 'Edunet Foundation', 'Apr 2026', 'Code Unnati Foundation Course'],
  ['ai-writing.jpg', 'Google', 'Jul 2026', 'AI for Writing and Communicating'],
  ['data-science.jpg', 'IBM', 'Jul 2026', 'What is Data Science?'],
  ['ai-planning.jpg', 'Google', 'Jul 2026', 'AI for Brainstorming and Planning'],
  ['intro-python.jpg', 'DataCamp', 'Jun 2026', 'Introduction to Python'],
  ['ai-fundamentals.jpg', 'Google', 'Jul 2026', 'AI Fundamentals'],
]

export function setUpTheme() {
  const pref = window.matchMedia('(prefers-color-scheme: dark)')
  const button = document.querySelector('.theme-toggle')
  const root = document.documentElement
  const apply = (dark) => {
    root.dataset.theme = dark ? 'dark' : 'light'
    button.title = dark ? 'Switch to light theme' : 'Switch to dark theme'
    button.setAttribute('aria-pressed', String(dark))
    document.querySelector('meta[name="theme-color"]').content = dark ? '#171817' : '#f8f7f2'
  }
  apply(root.dataset.theme === 'dark')
  button.addEventListener('click', () => {
    apply(root.dataset.theme !== 'dark')
    try {
      localStorage.setItem('jg-theme', root.dataset.theme)
    } catch {}
  })
  pref.addEventListener('change', (e) => {
    try {
      if (localStorage.getItem('jg-theme')) return
    } catch {}
    apply(e.matches)
  })
  window.addEventListener('storage', (e) => {
    if (e.key === 'jg-theme') apply(e.newValue ? e.newValue === 'dark' : pref.matches)
  })
}

export function buildCertificates(lenis, onLayoutChange) {
  const grid = document.querySelector('.cert-grid')
  const filters = document.querySelector('.cert-filters')
  const toggle = document.querySelector('.cert-toggle')
  const previewSize = 8
  let activeGroup = certificates
  let expanded = false
  let visible
  const modal = document.querySelector('#viewer')
  const $ = (q) => modal.querySelector(q)
  let selected = 0,
    trigger
  const imagePath = (name) => import.meta.env.BASE_URL + 'certificates/' + name
  function show(i) {
    selected = (i + visible.length) % visible.length
    const [file, issuer, date, title] = visible[selected]
    const path = imagePath(file)
    $('#viewer-title').textContent = title
    $('.cert-meta').textContent = issuer + ' · ' + date
    $('.count').textContent = selected + 1 + ' / ' + visible.length
    $('.cert-original img').src = path
    $('.cert-original img').alt = title + ' awarded to Jogi Gana Sai Surya by ' + issuer
    $('.cert-original').href = path
    $('.original-link').href = path
    if (!modal.open) {
      lenis?.stop()
      document.documentElement.classList.add('modal-open')
      modal.showModal()
      $('.viewer-close').focus({ preventScroll: true })
    }
  }
  const cards = new Map()
  function cardFor(entry) {
    if (cards.has(entry)) return cards.get(entry)
    const [file, issuer, date, title] = entry
    const card = document.createElement('button')
    card.className = 'certificate'
    card.type = 'button'
    card.setAttribute('aria-haspopup', 'dialog')
    card.setAttribute('aria-controls', 'viewer')
    card.innerHTML = `
      <span class="mat">
        <img loading="lazy" decoding="async" alt="" src="${imagePath(file)}">
        <span class="magnify" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7.5 10.5h6m-3-3v6"/></svg>
        </span>
      </span>
      <span class="cert-meta">${issuer} · ${date}</span>
      <span class="cert-title">${title}</span>`
    card.addEventListener('click', () => {
      trigger = card
      show(visible.indexOf(entry))
    })
    cards.set(entry, card)
    return card
  }

  function renderGallery() {
    const canExpand = activeGroup.length > previewSize
    const isExpanded = canExpand && expanded
    visible = isExpanded ? activeGroup : activeGroup.slice(0, previewSize)
    grid.classList.toggle('expanded', isExpanded)
    grid.replaceChildren(...visible.map(cardFor))
    toggle.hidden = !canExpand
    toggle.setAttribute('aria-expanded', String(isExpanded))
    toggle.querySelector('span').textContent = isExpanded ? 'Show Less' : 'View All Certificates'
  }

  function updateGallery() {
    renderGallery()
    lenis?.resize()
    onLayoutChange()
  }

  toggle.addEventListener('click', () => {
    const buttonTop = toggle.getBoundingClientRect().top
    expanded = !expanded
    updateGallery()
    // Keep the first new card in view, or keep the button in place when collapsing.
    const anchor = expanded ? grid.children[previewSize] : toggle
    const top = expanded ? Math.max(84, Math.min(buttonTop, innerHeight / 2)) : buttonTop
    const target = window.scrollY + anchor.getBoundingClientRect().top - top
    if (lenis) lenis.scrollTo(target, { immediate: true })
    else window.scrollTo(0, target)
    anchor.focus({ preventScroll: true })
  })

  const issuers = ['Google', 'IBM', 'DataCamp']
  const groups = new Map([['All', certificates]])
  for (const issuer of issuers) {
    groups.set(issuer, certificates.filter((entry) => entry[1] === issuer))
  }
  groups.set('Other issuers', certificates.filter((entry) => !issuers.includes(entry[1])))
  for (const [label, entries] of groups) {
    if (!entries.length) continue
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute('aria-pressed', String(entries === activeGroup))
    button.setAttribute('aria-controls', grid.id)
    button.innerHTML = `${label} <span>${entries.length}</span>`
    button.addEventListener('click', () => {
      if (entries === activeGroup) return
      filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false')
      button.setAttribute('aria-pressed', 'true')
      activeGroup = entries
      updateGallery()
    })
    filters.append(button)
  }
  renderGallery()
  $('.viewer-close').addEventListener('click', () => modal.close())
  $('.prev').addEventListener('click', () => show(selected - 1))
  $('.next-cert').addEventListener('click', () => show(selected + 1))
  modal.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(selected - 1)
    if (e.key === 'ArrowRight') show(selected + 1)
  })
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      modal.close()
  })
  modal.addEventListener('close', () => {
    document.documentElement.classList.remove('modal-open')
    lenis?.start()
    trigger?.focus({ preventScroll: true })
  })
}
