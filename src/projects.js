const arrow = '<svg><use href="#arrow"/></svg>'
const projectNumber = (number) => String(number).padStart(2, '0')
const work = [
  {
    key: 'datasteps',
    name: 'DataSteps',
    live: 'https://datasteps-learn.vercel.app/',
    stack: ['Python', 'SQL', 'pandas'],
    brief: 'An interactive data science course where learners run code and watch how it changes their data.',
    goal: 'A line of Python can turn a list of scores into a single number. How can a beginner see which score the code picked and why?',
    build:
      'I paired a Python editor with animations that learners can pause and step through. They can change the code, run it and compare the output. The SQL lab shows how queries filter, group and join tables.',
    cover: `<div class="sheet lesson">
      <div class="topline"><svg viewBox="0 0 28 28"><path fill="#4231b9" d="M1 19l13 7 13-7-13-7Z"/><path fill="#8161e8" d="M1 14l13 7 13-7-13-7Z"/><path fill="#b29bff" fill-rule="evenodd" d="M1 9l13 7 13-7-13-7Zm8 0 5-2.7L19 9l-5 2.7Z"/></svg>DataSteps<small>Python</small></div>
      <div class="marks"><b>Ava<strong>80</strong></b><b>Ben<strong>65</strong></b><b>Mia<strong>92</strong></b></div>
      <code>marks[0]</code>
      <div class="lesson-controls"><i>▶</i><span></span><small>1 / 3</small></div>
      </div><div class="pop"><span>Result</span>80</div>`,
    example: 'Ava, Ben and Mia have scores stored in marks = [80, 65, 92]. Pick a Python expression to retrieve a score.',
    controls: ['marks[0]', 'marks[1]', 'marks[-1]'],
    steps: [
      ['80 · Ava', 'Python starts counting at zero, so index 0 selects the first score.'],
      ['65 · Ben', 'Index 1 moves one place from the start of the list to Ben’s score.'],
      ['92 · Mia', 'A negative index counts from the end. Index −1 selects the last score, even when the list grows.'],
    ],
  },
  {
    key: 'career',
    name: 'CareerLens AI',
    stack: ['React', 'TypeScript', 'Generative AI'],
    brief: 'A résumé analyzer that matches job requirements to evidence in a candidate’s experience.',
    goal: 'A job description can list a dozen skills. Which ones does your résumé already show, and where do you need a stronger example?',
    build:
      'I built a React and TypeScript interface that compares a résumé with a job description. A language model looks for evidence of the requested skills, then suggests changes that help a candidate describe their experience more clearly.',
    cover: `<div class="sheet under"></div>
      <div class="sheet score"><div class="topline"><i>✳</i> CareerLens <small>AI</small></div>
      <div class="gauge"><b>82<small>%</small></b></div>
      <span>Role match</span><hr><div class="split"><span>Matched skills</span><b>9 / 11</b></div></div>
      <div class="pop"><i>✓</i> Python <span>Matched</span></div>`,
    example: 'Compare the same sample résumé against two roles. The results here use preset examples.',
    controls: ['Data analyst', 'Frontend developer'],
    steps: [
      [
        'Python and SQL match',
        'The résumé describes cleaning a dataset with pandas and writing SQL queries. The role also asks for dashboards. If you built one, describe what it helped someone decide.',
      ],
      [
        'React and TypeScript match',
        'The résumé describes building a typed React interface. The role also asks for testing. If you tested the interface, name one failure you checked for.',
      ],
    ],
  },
  {
    key: 'campus',
    name: 'Smart Campus',
    stack: ['Python', 'Flask', 'SQLAlchemy'],
    brief: 'An issue tracker that connects student reports with a staff dashboard for campus repairs.',
    goal: 'Students need a way to report an issue once and find out what happened next. Staff need a single queue they can filter and update.',
    build:
      'I used Flask to build separate student and staff workflows. Students can attach a photo and track their report. Staff can filter tickets by category or status and update the same record students see.',
    repo: 'https://github.com/Gana9989/smart-campus-issues',
    cover: `<div class="sheet ticket"><div class="topline"><i>▤</i> Campus <small>#024</small></div>
      <strong>Wi-Fi in the library</strong><p>Network · Floor 2</p>
      <hr>
      <div class="timeline"><div><i>✓</i>Reported</div><div><i>✓</i>In progress</div><div><i>✓</i>Resolved</div></div></div>
      <div class="pop"><i>✓</i> Issue resolved</div>`,
    example:
      'Follow a sample Wi-Fi ticket through the queue. Choose a status to see what changes for the student and staff.',
    controls: ['Pending', 'In progress', 'Resolved'],
    steps: [
      [
        '#024 · Wi-Fi in the library',
        'A student reports a lost connection on the second floor. The network issue appears in the staff queue.',
      ],
      [
        '#024 · Staff are investigating',
        'Staff update the ticket while they check the access point. The student can see the new status under My Issues.',
      ],
      [
        '#024 · Connection restored',
        'The team restores Wi-Fi and marks the report resolved. The student sees the result and the dashboard count updates.',
      ],
    ],
  },
  {
    key: 'park',
    name: 'Smart Parking',
    stack: ['Node.js', 'MongoDB', 'IoT'],
    brief:
      'A parking system that uses live occupancy data to assign an open space to each arriving vehicle.',
    goal: 'When occupancy changes quickly, drivers can spend more time looking for a spot than parking. They need to know where to go as they arrive.',
    build:
      'I designed the flow from IoT occupancy updates to slot allocation. Node.js handles changing availability, MongoDB stores the state of each slot, and React shows the current allocation. I also documented the architecture and interface flows.',
    cover: `<div class="sheet lot"><div class="topline"><i>P</i> Parking <small>● LIVE</small></div>
      <div class="bays">${Array.from({ length: 8 }, (_, i) => (i === 5 ? '<b>A6</b>' : i === 1 || i === 7 ? '<b></b>' : '<b><em></em></b>')).join('')}</div>
      <hr><div class="split"><span>Assigned space</span><b>A6</b></div></div>
      <div class="pop"><i>↱</i> A6 <span>Level 1</span></div>`,
    example:
      'Step through a sample allocation for a single parking space. No physical sensors are connected to this preview.',
    controls: ['Arrival', 'Parked', 'Departure'],
    steps: [
      [
        'A6 · Assigned',
        'A driver arrives. The system finds that A6 is open and assigns it to this vehicle.',
      ],
      [
        'A6 · Occupied',
        'An occupancy update shows a car in A6. New arrivals can only be assigned other available spaces.',
      ],
      [
        'A6 · Available',
        'The vehicle leaves. The next sensor update returns A6 to the pool of available spaces.',
      ],
    ],
  },
]

export function buildProjects(lenis, reduce) {
  const grid = document.querySelector('.projects')
  const dialog = document.querySelector('#case')
  const body = dialog.querySelector('.case-body')
  const close = dialog.querySelector('.close')
  grid.innerHTML = work
    .map(
      (p, i) => `
    <article class="project">
      <div class="cover ${p.key}" aria-hidden="true">
        <div class="art">${p.cover}</div>
      </div>
      <h3><button type="button" aria-haspopup="dialog" aria-controls="case" data-project="${i}">${p.name} ${arrow}</button></h3>
      ${p.live ? `<a class="live-site" href="${p.live}" target="_blank" rel="noopener noreferrer" aria-label="${p.name} live site (opens in a new tab)">Live site ${arrow}</a>` : ''}
      <p>${p.brief}</p>
      <ul class="tags">${p.stack.map((tag) => '<li>' + tag + '</li>').join('')}</ul>
    </article>`,
    )
    .join('')
  let focus
  for (const button of grid.querySelectorAll('button')) {
    const tile = button.closest('.project')
    const art = tile.querySelector('.art')
    button.addEventListener('click', () => {
      focus = button
      show(Number(button.dataset.project))
    })
    if (reduce) continue
    tile.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      const r = tile.getBoundingClientRect()
      art.style.setProperty('--rx', ((e.clientY - r.top) / r.height - 0.5) * -14 + 'deg')
      art.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 16 + 'deg')
    })
    tile.addEventListener('pointerleave', () => {
      art.style.removeProperty('--rx')
      art.style.removeProperty('--ry')
    })
  }
  function show(index) {
    const p = work[index]
    body.innerHTML = `
      <p class="eyebrow kicker">Project ${projectNumber(index + 1)} / ${projectNumber(work.length)}</p>
      <h2 id="case-title">${p.name}<span>.</span></h2>
      <ul class="tags">${p.stack.map((t) => '<li>' + t + '</li>').join('')}</ul>
      <p>${p.goal}</p>
      <h3>What I built</h3>
      <p>${p.build}</p>
      <div class="walk ${p.key}">
        <h3>Example walkthrough</h3>
        <p>${p.example}</p>
        <div role="group" aria-label="Example options" class="choices">
          ${p.controls.map((v, i) => '<button type="button" data-step="' + i + '">' + v + '</button>').join('')}
        </div>
        <div class="result" aria-live="polite" aria-atomic="true"></div>
      </div>
      <div class="modal-links">
        ${p.live || p.repo
          ? `<a href="${p.live || p.repo}" target="_blank" rel="noopener noreferrer" class="sub-link">${p.live ? 'Open ' + p.name : 'View code'} ${arrow}</a>`
          : `<a class="sub-link" href="mailto:jogigana18@gmail.com?subject=${encodeURIComponent('Question about ' + p.name)}">Ask about this project ${arrow}</a>`}
        <button type="button" class="sub-link next">Next project ${arrow}</button>
      </div>`
    const buttons = [...body.querySelectorAll('.choices button')]
    const result = body.querySelector('.result')
    function step(i) {
      buttons.forEach((button, j) => button.setAttribute('aria-pressed', String(i === j)))
      result.innerHTML = '<strong>' + p.steps[i][0] + '</strong><p>' + p.steps[i][1] + '</p>'
    }
    buttons.forEach((button, i) => button.addEventListener('click', () => step(i)))
    step(0)
    body.querySelector('.next').addEventListener('click', () => show((index + 1) % work.length))
    if (!dialog.open) {
      lenis?.stop()
      document.documentElement.classList.add('modal-open')
      dialog.showModal()
    }
    dialog.scrollTop = 0
    close.focus({ preventScroll: true })
  }
  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close()
  })
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('modal-open')
    lenis?.start()
    focus?.focus({ preventScroll: true })
  })
}
