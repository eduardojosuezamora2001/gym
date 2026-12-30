const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => Array.from(document.querySelectorAll(selector))
const icons = {
  menu: 'M3 5h18M3 12h18M3 19h18',
  search: 'M17 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0m-2 5 6.5 6.5',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon: 'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',
  home: 'M3 10 12 2l9 8v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM10 21v-7h4v7',
  folder:
    'M3 19V5a2 2 0 0 1 2-2h5l3 4h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  play: 'M6 3v18l15-9Z',
  page: 'M5 21V3h10l4 4v14zM9 10h6m-6 4h6m-6 4h3',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6',
  github:
    'M9 21v-3c-5 1.5-5-2.5-7-3m13 6v-4c0-1-.3-1.5-.8-2 3-.4 6-1.4 6-6a5 5 0 0 0-1.4-3.5c.2-1 .2-2-.3-3.3-1.6 0-3 .7-4 1.5a12 12 0 0 0-6 0c-1-.8-2.4-1.5-4-1.5-.5 1.3-.5 2.3-.3 3.3A5 5 0 0 0 3 9c0 4.6 3 5.6 6 6-.5.5-.8 1-.8 2',
  user: 'M4 21a8 6 0 1 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  share: 'M9 8V5l11 7-11 7v-4q-5 0-7 4 0-10 7-11Z',
  back: 'M21 12H3m7-7-7 7 7 7',
  sort: 'M5 3v18m-3-3 3 3 3-3M10 5h11m-11 5h8m-8 5h5',
  open: 'M5 19 19 5M6 5h13v13',
}
const svg = (name) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  icons[name] +
  '"/></svg>'
$$('[data-icon]').forEach((el) =>
  el.insertAdjacentHTML('afterbegin', svg(el.dataset.icon))
)
$$('[data-repo]').forEach(
  (el) => (el.href = 'https://github.com/eduardojosuezamora2001/gym')
)
const techIcons = {
  React:
    '<g stroke="#59d2ef" stroke-width="1.2"><ellipse id="orbit" cx="12" cy="12" rx="11" ry="4.4"/><ellipse cx="12" cy="12" rx="11" ry="4.4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="11" ry="4.4" transform="rotate(120 12 12)"/></g><circle fill="#59d2ef" cx="12" cy="12" r="2"/>',
  TypeScript:
    '<rect x="1" y="1" width="22" height="22" fill="#3178c6" rx="2"/><text x="4" y="20" font-size="13" fill="white" font-weight="700">TS</text>',
  Supabase:
    '<path fill="#3ecf8e" d="M13 1v13H1z"/><path fill="#34b27b" d="M11 23V10h12Z"/>',
  Hono: '<path fill="#ff5915" d="M11 1Q24 12 20 18A9 9 0 0 1 4 11L7 6 8 9Z"/><path fill="#ffd59a" d="M12 10Q22 20 12 21Q3 20 12 10"/>',
  'Cloudflare Workers':
    '<path fill="#f48120" d="m6 2 8 10-8 10H2l7-10L2 2z"/><path fill="#faae40" d="m13 2 9 10-9 10H8l8-10L8 2z"/>',
}
const projects = [
  {
    slug: 'force-gym',
    title: 'Force Gym',
    type: 'Full stack',
    caption: 'Control de acceso y membresías para gimnasios.',
    summary:
      'Sistema de gestión para gimnasios con control de acceso, membresías, pagos y rutinas personalizadas.',
    about:
      'Force Gym conecta el trabajo de recepción con la experiencia de los miembros y sus entrenadores. En la demo puedes probar tres códigos de acceso, consultar el historial de pagos de cada persona y explorar las rutinas desde distintos roles.',
    tech: ['React', 'TypeScript', 'Supabase', 'Hono', 'Cloudflare Workers'],
    cover: '<b>FORCE<span>GYM</span></b>',
  },
  {
    slug: 'ticoapp',
    title: 'TicoApp',
    type: 'Full stack',
    caption: 'Un espacio para organizar tareas y mantener el foco.',
    about:
      'Un tablero de trabajo para repartir tareas, darles seguimiento y distinguir las pendientes de las terminadas.',
    tech: ['React', 'TypeScript'],
    cover:
      '<strong>orbit</strong><div>Tu próxima gran idea.<section><span>Pendientes<small>Diseñar la web</small><small>Preparar textos</small></span><span>En progreso<small>Diseñar el logo</small></span><span>Listas<small>Crear bocetos</small></span></section></div>',
  },
  {
    slug: 'forma',
    title: 'Forma',
    type: 'Frontend',
    caption: 'Componentes que hablan el mismo lenguaje visual.',
    about:
      'Una colección de componentes, colores y estilos de texto para mantener una identidad visual consistente entre distintas áreas de una aplicación.',
    tech: ['React', 'TypeScript', 'Tailwind CSS', 'Figma'],
    cover:
      '<strong>forma</strong><b>Aa</b><div><span>Make it happen ↗</span><i></i></div>',
  },
  {
    slug: 'casa',
    title: 'Casa',
    type: 'Full stack',
    caption: 'Encuentra un lugar que se sienta como tuyo.',
    about:
      'Una propuesta para explorar viviendas, comparar sus características y guardar una selección de favoritas.',
    tech: ['React', 'TypeScript'],
    cover: '<div>casa.<b>A place<br>to call yours.</b><span></span></div>',
  },
]
const search = $('input'),
  technology = $('select'),
  gallery = $('#gallery'),
  demo = $('#demo')
const gym = projects[0]
let category = 'Todos',
  ordered = false
const cover = (p) =>
  '<div class="cover ' +
  p.slug +
  '" aria-hidden="true">' +
  p.cover +
  '<em>' +
  p.type +
  '</em></div>'
function list() {
  const term = search.value.toLowerCase().trim()
  const results = projects.filter(
    (p) =>
      (category === 'Todos' || p.type === category) &&
      (!technology.value || p.tech.includes(technology.value)) &&
      [p.title, p.caption, ...p.tech].join(' ').toLowerCase().includes(term)
  )
  if (ordered) results.sort((a, b) => a.title.localeCompare(b.title))
  $('#count').textContent =
    results.length === 1 ? '1 proyecto' : results.length + ' proyectos'
  $('#grid').innerHTML = results
    .map(
      (p) => `<a class="card" href="#${p.slug}">
    ${cover(p)}<h2>${p.title}${svg('open')}</h2><p>${p.caption}</p>
    <small>${p.tech.slice(0, 2).join(' · ')}<span>${p === gym ? 'Demo interactiva' : 'Ejemplo'}</span></small>
  </a>`
    )
    .join('')
  if (!results.length)
    $('#grid').innerHTML = '<p>Prueba otro nombre o cambia los filtros.</p>'
  $$('#categories button').forEach((b) =>
    b.setAttribute('aria-pressed', category === b.textContent)
  )
}
for (const type of new Set(['Todos', ...projects.map((p) => p.type)])) {
  const button = document.createElement('button')
  button.textContent = type
  button.onclick = () => {
    category = type
    list()
  }
  $('#categories').append(button)
}
for (const name of new Set(projects.flatMap((p) => p.tech)))
  technology.add(new Option(name, name))
technology.onchange = list
$('#sort').onclick = () => {
  ordered = !ordered
  $('#sort span').textContent = ordered ? 'Nombre A–Z' : 'Destacados primero'
  list()
}
function route() {
  const slug = location.hash.slice(1)
  const project = projects.find((p) => p.slug === slug) || gym
  const isGym = project === gym
  $('#project').hidden = slug === 'proyectos'
  gallery.hidden = !$('#project').hidden
  document.body.classList.remove('open')
  $('nav .selected')?.classList.remove('selected')
  const active = ['demo', 'acerca', 'tecnologias'].includes(slug)
    ? slug
    : 'proyectos'
  $('nav a[href="#' + active + '"]').classList.add('selected')
  if (gallery.hidden) {
    demo.hidden = !isGym
    $('#poster').hidden = isGym
    $('#poster').innerHTML = isGym ? '' : cover(project)
    $('#story').hidden = !isGym
    $('.actions a').hidden = !isGym
    $('#meta').innerHTML =
      '<em>' +
      project.type +
      '</em> · 2026' +
      (isGym ? '' : ' · Proyecto de ejemplo')
    $('#project h1').textContent = project.title
    $('#summary').textContent = project.summary || project.caption
    $('#about').textContent = project.about
    $('#tecnologias').innerHTML = project.tech
      .map(
        (t) =>
          '<span>' +
          (techIcons[t]
            ? '<svg viewBox="0 0 24 24" aria-hidden="true">' +
              techIcons[t] +
              '</svg>'
            : '') +
          t +
          '</span>'
      )
      .join('')
  } else list()
  document.title = (gallery.hidden ? project.title : 'Proyectos') + ' · DevTube'
  if (['demo', 'acerca', 'autor', 'tecnologias'].includes(slug))
    $('#' + slug).scrollIntoView()
  else window.scrollTo(0, 0)
}
window.onhashchange = route
route()
function filter() {
  if (gallery.hidden) {
    category = 'Todos'
    technology.value = ''
    location.hash = 'proyectos'
  }
  list()
}
search.oninput = filter
$('form').onsubmit = (e) => {
  e.preventDefault()
  if (
    matchMedia('(max-width:680px)').matches &&
    !document.body.classList.contains('searching')
  ) {
    document.body.classList.add('searching')
    search.focus()
    return
  }
  filter()
  search.blur()
}
search.onblur = () =>
  setTimeout(() => document.body.classList.remove('searching'), 150)
$('#menu').onclick = () =>
  document.body.classList.toggle(innerWidth <= 1040 ? 'open' : 'collapsed')
$('#shade').onclick = () => document.body.classList.remove('open')
$('nav').onclick = () => document.body.classList.remove('open')
$('#theme').onclick = () => {
  const light = document.documentElement.classList.toggle('light')
  $('#theme').innerHTML = svg(light ? 'moon' : 'sun')
}
$('#share').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href)
    $('#toast').textContent = 'Enlace copiado'
    $('#toast').hidden = false
    setTimeout(() => ($('#toast').hidden = true), 2400)
  } catch {
    prompt('Copia el enlace del proyecto', location.href)
  }
}
function resizeDemo(value) {
  demo.classList.toggle('full', value)
  $('iframe').contentWindow.postMessage({ gym: 'expanded', value }, '*')
}
window.onmessage = (e) => {
  if (e.source !== $('iframe').contentWindow) return
  if (e.data?.gym === 'expand') resizeDemo(!demo.classList.contains('full'))
  if (e.data?.gym === 'close') resizeDemo(false)
}
document.onkeydown = (e) => {
  if (e.key === 'Escape') {
    resizeDemo(false)
    document.body.classList.remove('open', 'searching')
    search.blur()
  }
}
