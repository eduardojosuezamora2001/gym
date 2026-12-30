// Convierte la exportación de varias mesas de trabajo en una demo portátil.
const fs = require('node:fs')
const path = require('node:path')
const { gunzipSync } = require('node:zlib')
const root = path.resolve(__dirname, '..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
function extract(html, key) {
  const start = '<script type="__bundler/' + key + '">'
  return JSON.parse(html.split(start)[1].split('</script>')[0])
}
function decode(asset) {
  const bytes = Buffer.from(asset.data, 'base64')
  return asset.compressed ? gunzipSync(bytes) : bytes
}
const source = read('../Web de gimnasio responsive.html')
const files = extract(source, 'manifest')
const names = [
  'Main',
  'Rutinas',
  'Login',
  'Membresia',
  'Guarda',
  'Entrenadores',
  'Crear',
  'CRM',
  'Checkeo',
  'Entrenador',
  'NuevaRutina',
  'Perfil',
]
const screens = {}
let libraries, fonts
for (const [i, id] of extract(source, 'page_order').entries()) {
  const page = decode(files[id]).toString()
  const assets = extract(page, 'manifest')
  const template = extract(page, 'template')
  if (!libraries) {
    const scripts = Object.values(assets).filter(
      (a) => a.mime === 'text/javascript'
    )
    const [runtime, react, dom] = scripts
    libraries = [react, dom, runtime]
      .map(
        (asset) =>
          '<script src="data:text/javascript;base64,' +
          decode(asset).toString('base64') +
          '"></script>'
      )
      .join('')
    fonts = template
      .match(/\/\* latin \*\/[\s\S]*?}/g)
      .join('\n')
      .replace(
        /url\("([^"]+)"\)/g,
        (_, key) =>
          'url(data:font/woff2;base64,' +
          decode(assets[key]).toString('base64') +
          ')'
      )
  }
  if (names[i] === 'Checkeo') continue
  screens[names[i]] = template
    .replace(/<script src="[^"]+"><\/script>/, '<!--runtime-->')
    .replace(/\/\* vietnamese \*\/[\s\S]*?<\/style>/, '<!--fonts--></style>')
    .replaceAll('localStorage.', 'demoStore.')
    .replaceAll(
      /(Ana|Luis|Sofía|Marco) \(ejemplo\)/g,
      (_, name) =>
        ({
          Ana: 'Ana Vargas Rojas',
          Luis: 'Luis Chaves Soto',
          Sofía: 'Sofía Mora Díaz',
          Marco: 'Marco Rojas León',
        })[name]
    )
    .replaceAll('Agregar al cobro', 'Agregar al plan')
    .replace(
      "e:'Por vencer',vence:'2026-12-25'",
      "e:'Congelada',cong:7,prev:'Activa',vence:'2027-01-25'"
    )
    .replace("admin:true,q:''", 'admin:true,q:searchCode')
    .replace(
      'cobrar:()=>this.setState(ok?',
      'cobrar:()=>{if(ok) reportPayment(S.sel);this.setState(ok?'
    )
    .replace('p.add }}"', 'p.add }}" disabled="{{ p.lleno }}"')
    .replace(
      'add:()=>{if(!S.sel.includes',
      'lleno:S.sel.includes(x.c)||S.sel.length>=cup,add:()=>{if(!S.sel.includes'
    )
    .replace('{...x,a:true}', '{...x,a:true,f:false}')
    .replace(
      'pagos:({',
      "pagos:[...(paid.includes(x.c)?['28 dic 2026 · Renovación simulada']:[]),...(({"
    )
    .replace('})[x.c]||[],entradas:', '})[x.c]||[])],entradas:')
    .replaceAll(
      /(points|cx|cy|x|y)="({{ (?:linea|p\.[a-z]+) }})"/g,
      'data-plot-$1="$2"'
    )
    .replace("seleccionar'}),\nregistrar:", "seleccionar'})},\nregistrar:")
    .replace('componentDidMount(){', 'componentDidMount(){restore(this);')
    .replaceAll(/href="(?:https:[^"]+|{{ c.wa }})"/g, 'href="#simulado"')
    .replaceAll(
      /<input ([^>]*type="(?:password|email)"[^>]*)>/g,
      '<input $1 readonly value="cuenta@ejemplo.test">'
    )
    .replace('>Entrar</button>', '>Entrar con cuenta de prueba</button>')
    .replace('se enviará el enlace al correo', 'correo simulado')
    .replace(/(href="#simulado"[^>]*>WhatsApp) [^<]+/, '$1 (simulado)')
    .replaceAll(/@correo\.com/g, '@ejemplo.test')
}
const pack = (value) => JSON.stringify(value).replaceAll('<', '\\u003c')
// Si cambia la exportación, evitar que se publique una demo con pantallas incompletas.
if (
  Object.keys(screens).length !== 11 ||
  !screens.CRM.includes('pagos:[') ||
  !screens.Guarda.includes('reportPayment(S.sel)') ||
  !screens.Guarda.includes('lleno:S.sel')
) {
  throw new Error(
    'Revisa el orden de las pantallas y los controles de la exportación.'
  )
}
const output = read('src/demo.html')
  .replace('/* fonts */', () => fonts)
  .replace(
    '<head>',
    () => '<head>\n<!--\n' + read('Barlow-LICENSE.txt') + '\n-->'
  )
  .replace(
    '/* data */',
    () =>
      'const screens = ' +
      pack(screens) +
      '\nconst libraries = ' +
      pack(libraries) +
      '\nconst fonts = ' +
      pack(fonts) +
      '\nconst bridge = ' +
      pack(read('src/bridge.js'))
  )
  .replace(
    'gym.jpg',
    'data:image/jpeg;base64,' +
      fs.readFileSync(path.join(root, 'gym.jpg')).toString('base64')
  )
fs.writeFileSync(path.join(root, 'force-gym.html'), output)
