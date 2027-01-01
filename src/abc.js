// Lee partituras en formato ABC: primera voz (mano derecha), acordes, compás y pulso
import { FIGURAS, dura } from './figuras.js'
import { NOMBRES, aTexto } from './partitura.js'

export const esAbc = (t) => /^\s*K:/m.test(t) && /\|/.test(t)

const LETRAS = 'CDEFGAB'
const SOSTENIDOS = 'FCGDAEB'
const MAYORES = { Cb: -7, Gb: -6, Db: -5, Ab: -4, Eb: -3, Bb: -2, F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7 }
const MODOS = { maj: 0, ion: 0, mix: -1, dor: -2, m: -3, min: -3, aeo: -3, phr: -4, loc: -5, lyd: 1 }

function armadura(k) {
  const m = k.trim().match(/^([A-G][#b]?)\s*([A-Za-z]*)/)
  if (!m) return {}
  const modo = m[2].toLowerCase()
  const n = (MAYORES[m[1]] ?? 0) + (MODOS[modo === 'm' ? 'm' : modo.slice(0, 3)] ?? 0)
  const lista = n > 0 ? SOSTENIDOS.slice(0, n) : [...SOSTENIDOS].reverse().join('').slice(0, -n)
  return Object.fromEntries([...lista].map((l) => [l, n > 0 ? 1 : -1]))
}

const numero = (t, si) => {
  const m = t?.match(/^(\d+)\s*\/\s*(\d+)/)
  return m ? m[1] / m[2] : si
}

// una duración que no es una sola figura se escribe como varias notas
function figuras(tiempos) {
  const opciones = FIGURAS.flatMap((f) => [true, false].map((punto) => ({ fig: f.id, punto, d: dura(f.id, punto) }))).sort((a, b) => b.d - a.d)
  const partes = []
  let falta = tiempos
  while (falta >= 0.24) {
    const f = opciones.find((x) => x.d <= falta + 0.01) ?? opciones.at(-1)
    partes.push(f)
    falta -= f.d
  }
  return partes.length ? partes : [opciones.at(-1)]
}

const TOKEN = /"([^"]*)"|\[[A-Za-z]:[^\]]*\]|![^!]*!|\{[^}]*\}|(\|:|:\||\|\]|\[\||\|\||\||::)|\[?([1-9])(?![\d/])|\(\d|\[((?:[\^_=]*[A-Ga-g][,']*[\d/]*)+)\]([\d/]*)|([\^_=]*)([A-Ga-gzx])([,']*)([\d/]*)|([<>])|(-)/g

// voz: 0 la primera (derecha), 1 la segunda. crudo: sin ajustar al rango del pentagrama
export function leerAbc(texto, { voz: cual = 0, crudo = false } = {}) {
  let L = null, M = '4/4', Q = null, titulo = '', K = {}, vozActual = null
  let musica = '', silabas = []
  const voces = []
  const elegida = (v) => { if (!voces.includes(v)) voces.push(v); return voces.indexOf(v) === cual }
  for (let linea of texto.split('\n')) {
    linea = linea.replace(/(^|[^\\])%.*/, '$1').trim()
    const campo = linea.match(/^([A-Za-z]):(.*)$/)
    if (campo) {
      const [, c, v] = campo
      if (c === 'T') titulo ||= v.trim()
      if (c === 'M') M = v.trim() === 'C' ? '4/4' : v.trim()
      if (c === 'L') L = numero(v.trim(), L)
      if (c === 'Q') Q = +(v.match(/(\d+)\s*$/)?.[1] ?? 0) || null
      if (c === 'K') K = armadura(v)
      if (c === 'V') vozActual = v.trim().split(/\s+/)[0]
      if (c === 'w' && voces.indexOf(vozActual) === cual) silabas.push(...(v.match(/[^\s-]+-?|\*/g) ?? []))
      continue
    }
    // separa las voces escritas en la misma línea como [V:1]
    linea.split(/(\[V:[^\]]*\])/).forEach((trozo) => {
      const v = trozo.match(/^\[V:\s*([^\s\]]+)/)
      if (v) vozActual = v[1]
      else if (trozo.trim()) {
        if (elegida(vozActual)) musica += trozo + ' '
      }
    })
  }
  const unidad = L ?? (numero(M, 1) < 0.75 ? 1 / 16 : 1 / 8)

  let notas = []
  const acordes = []
  let compasAlt = {}, inicio = 0, ligada = false, roto = 1, final1 = null
  const largo = (t) => {
    const m = t.match(/^(\d*)(\/*)(\d*)$/)
    if (!m) return 1
    return (+m[1] || 1) / (m[2] ? (+m[3] || 2 ** m[2].length) : 1)
  }
  for (const m of musica.matchAll(TOKEN)) {
    const [, acorde, barra, casilla, grupo, largoGrupo, alt, letra, octava, cuanto, corte, liga] = m
    if (acorde !== undefined) {
      const a = acorde.replace(/\/.*$/, '').trim()
      if (/^[A-G][#b]?(maj7|sus4|m7|m|7|dim)?$/.test(a) && acordes.at(-1) !== a) acordes.push(a)
    } else if (barra) {
      compasAlt = {}
      // las repeticiones se escriben completas
      if (barra === '|:') inicio = notas.length
      if (barra === ':|' || barra === '::') {
        const copia = notas.slice(inicio, final1 ?? notas.length).map((n) => ({ ...n }))
        notas.push(...copia)
        inicio = notas.length
        final1 = null
      }
    } else if (casilla) {
      if (casilla === '1') final1 = notas.length
    } else if (grupo || letra) {
      // de un grupo de notas juntas se toma la más aguda
      const sonidos = grupo ? [...grupo.matchAll(/([\^_=]*)([A-Ga-g])([,']*)([\d/]*)/g)] : [[null, alt, letra, octava, cuanto]]
      const leidos = sonidos.map(([, a, l, o, d]) => {
        if (l === 'z' || l === 'x') return { silencio: true, d }
        const L1 = l.toUpperCase()
        const grado = LETRAS.indexOf(L1) + (l !== L1 ? 7 : 0) + 7 * ([...o].filter((x) => x === "'").length - [...o].filter((x) => x === ',').length)
        if (a) compasAlt[grado] = a.startsWith('^') ? 1 : a.startsWith('_') ? -1 : 0
        const n = compasAlt[grado] ?? K[L1] ?? 0
        return { grado, alt: n > 0 ? '#' : n < 0 ? 'b' : '', silencio: false, d }
      })
      const p = leidos.reduce((a, b) => ((b.grado ?? -99) > (a.grado ?? -99) ? b : a))
      const tiempos = largo(p.d) * (grupo ? largo(largoGrupo) : 1) * unidad * 4 * roto
      roto = 1
      const ant = notas.at(-1)
      if (ligada && ant && ant.grado === p.grado && ant.alt === p.alt) ant.t += tiempos
      else notas.push({ grado: 0, alt: '', ...p, t: tiempos })
      ligada = false
    } else if (corte && notas.length) {
      notas.at(-1).t *= corte === '>' ? 1.5 : 0.5
      roto = corte === '>' ? 0.5 : 1.5
    } else if (liga) ligada = true
  }

  if (crudo) return { notas, pulso: Q }

  // lleva la melodía al rango del pentagrama (Do a Si agudo) moviendo octavas
  const alturas = notas.filter((n) => !n.silencio).map((n) => n.grado)
  const mover = alturas.length ? Math.ceil(-Math.min(...alturas) / 7) : 0
  if (mover) notas.forEach((n) => { if (!n.silencio) n.grado += mover * 7 })
  notas.forEach((n) => { while (n.grado > 13) n.grado -= 7; while (n.grado < 0) n.grado += 7 })

  let s = 0
  const salida = notas.flatMap((n) => {
    const silaba = n.silencio ? '' : silabas[s++] ?? ''
    const letraNota = silaba === '*' || silaba === '_' ? '' : silaba.endsWith('-') ? silaba.slice(0, -1) : silaba ? `${silaba} ` : ''
    return figuras(n.t).map((f, i) => ({
      grado: n.grado, alt: n.alt, silencio: n.silencio, fig: f.fig, punto: f.punto, letra: i ? '' : letraNota, salto: false,
    }))
  })
  const compas = Math.round(numero(M, 1) * 4)
  return {
    titulo, melodia: salida.length ? aTexto(salida) : '', cuantas: salida.length,
    acordes: acordes.map((a) => a.replace(/^([A-G][#b]?)/, (x) => NOMBRES[LETRAS.indexOf(x[0])] + x.slice(1))).join(' '),
    pulso: Q ? Math.min(180, Math.max(40, Q)) : null,
    compas: [2, 3, 4].includes(compas) ? compas : null,
  }
}
