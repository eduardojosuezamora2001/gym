// Los datos ficticios solo se conservan durante esta sesión de la demo.
const demoStore = {
  getItem(key) {
    return session[key]
  },
  setItem(key, value) {
    session[key] = value
    parent.postMessage({ key, value }, '*')
  },
}
function restore(component) {
  const saved = session[screenName] || {}
  if (screenName === 'CRM' && searchCode) {
    requestAnimationFrame(() => {
      const details = document.querySelector('details')
      if (details) {
        details.open = true
        details.closest('section').scrollIntoView({ block: 'start' })
      }
    })
  }
  if (screenName === 'Perfil') {
    const syncChart = () => {
      for (const el of document.querySelectorAll('polyline,circle,text')) {
        for (const attr of el.attributes) {
          if (
            attr.name.startsWith('data-plot-') &&
            !attr.value.includes('{{')
          ) {
            el.setAttribute(attr.name.slice(10), attr.value)
          }
        }
      }
    }
    new MutationObserver(syncChart).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        'data-plot-points',
        'data-plot-cx',
        'data-plot-cy',
        'data-plot-x',
        'data-plot-y',
      ],
    })
    syncChart()
  }
  if (screenName === 'CRM') {
    const clients = component.state.c
    saved.c =
      saved.c ||
      clients.map((person) =>
        paid.includes(person.c)
          ? { ...person, e: 'Activa', vence: '2027-01-28' }
          : person
      )
  }
  if (component.state.p && screenName === 'Guarda') {
    const people = saved.p || component.state.p
    saved.p = people.map((person) =>
      Object.hasOwn(statuses, person.c)
        ? {
            ...person,
            a: ['Activa', 'Por vencer'].includes(statuses[person.c]),
            f: statuses[person.c] === 'Congelada',
          }
        : person
    )
  }
  component.setState({
    ...saved,
    q: searchCode || '',
    tab: component.state.tab,
  })
  const update = component.setState.bind(component)
  component.setState = (patch) => {
    update(patch)
    if (patch && typeof patch === 'object')
      demoStore.setItem(screenName, { ...component.state, ...patch })
  }
}
function reportPayment(codes) {
  parent.postMessage({ codes }, '*')
}
document.addEventListener(
  'click',
  (event) => {
    const link = event.target.closest('a')
    const button = event.target.closest('button')
    if (
      button &&
      /Entrar con cuenta|Guardar contraseña/.test(button.textContent)
    ) {
      parent.postMessage({ to: 'Membresia' }, '*')
    }
    if (!link) return
    event.preventDefault()
    const href = link.getAttribute('href') || ''
    if (href === '#simulado' || href.startsWith('http')) {
      const notice = document.createElement('p')
      notice.textContent =
        'Contacto simulado. Los mensajes están desactivados en la demo.'
      notice.style =
        'position:fixed;bottom:1rem;left:5%;background:#222;color:white;padding:14px;z-index:100;border-radius:8px'
      document.body.append(notice)
      setTimeout(() => notice.remove(), 3000)
      return
    }
    if (href.startsWith('#') && href.length > 1)
      document.getElementById(href.slice(1))?.scrollIntoView()
    else
      parent.postMessage(
        { to: href === '#' ? 'Crear' : href.split('.')[0] },
        '*'
      )
  },
  true
)
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') parent.postMessage({ close: true }, '*')
})
