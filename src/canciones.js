import { dura } from './figuras.js'

const PC = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11, c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const TIPOS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], sus: [0, 5, 7], sus2: [0, 2, 7], 2: [0, 2, 4, 7], add9: [0, 2, 4, 7], 6: [0, 4, 7, 9], dim: [0, 3, 6] }
// Acepta Do Re Mi y también C D E; en "D/E" se toca el acorde D
const RE = /^([Dd]o|DO|[Rr]e|RE|[Mm]i|MI|[Ff]a|FA|[Ss]ol|SOL|[Ll]a|LA|[Ss]i|SI|[A-G])([#♯b♭]?)(maj7|sus4|sus2|sus|add9|m7|m|7|6|2|dim)?(?:\/[A-Za-z]+[#♯b♭]?)?(['’]?)$/

function paso(w, tipo) {
  // en la melodía cada nota puede traer su figura: "Mi:n." o un silencio "Sil:c"
  const f = tipo === 'notas' && w.match(/^(.+):([rbncs])(\.?)$/)
  if (f) {
    const base = /^sil$/i.test(f[1]) ? { t: 'Sil.', k: [], letra: '' } : paso(f[1], tipo)
    return base && { ...base, d: dura(f[2], f[3]), fig: f[2], punto: !!f[3] }
  }
  const m = w.match(RE)
  if (!m || (tipo === 'notas' && m[3])) return null
  const [, nombre, alt, sufijo = '', agudo] = m
  const pc = (PC[nombre.toLowerCase()] + (/[#♯]/.test(alt) ? 1 : alt ? -1 : 0) + 12) % 12
  const k = tipo === 'acordes' ? TIPOS[sufijo].map((x) => pc + x) : [pc + (agudo ? 12 : 0)]
  return { t: w, k, d: 1, letra: '' }
}

// Pasa el formato de los libros (acordes encima de la letra) a corchetes
export function normalizar(texto, tipo) {
  if (texto.includes('[')) return texto
  const lineas = texto.replace(/\/\/|[↑↓]/g, ' ').split('\n')
    .filter((l) => l.trim() && !/^\s*(coro|intro|I{1,3}|IV|\d+)\s*:?\s*$/i.test(l))
  const esDeNotas = (l) => l.trim().split(/[\s|]+/).every((w) => w === '-' || paso(w, tipo))
  if (lineas.every(esDeNotas)) return lineas.join(' ')
  const salida = []
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i]
    if (!esDeNotas(l)) { salida.push(l); continue }
    const notas = [...l.matchAll(/[^\s|]+/g)]
    let letra = lineas[i + 1]
    if (letra === undefined || esDeNotas(letra)) {
      salida.push(notas.map((n) => `[${n[0]}]`).join(' '))
      continue
    }
    // cada acorde entra en la columna donde estaba escrito, de atrás hacia adelante
    letra = letra.padEnd(l.length)
    notas.reverse().forEach((n) => { letra = `${letra.slice(0, n.index)}[${n[0]}]${letra.slice(n.index)}` })
    salida.push(letra.trimEnd())
    i++
  }
  return salida.join('\n')
}

// Convierte un texto en pasos para la guía. "-" alarga el paso anterior.
// Con letra: "[Sol]Pala[Do]bra" pone cada nota antes de su sílaba.
export function leer(texto, tipo) {
  const pasos = [], errores = [], lineas = []
  texto = normalizar(texto, tipo)
  const conLetra = texto.includes('[')
  const agregar = (w) => {
    if (w === '-') {
      const u = pasos[pasos.length - 1]
      if (u) u.d += 1
      return u
    }
    const p = paso(w, tipo)
    if (!p) return void errores.push(w)
    pasos.push(p)
    return p
  }
  if (!conLetra) {
    texto.split(/[\s|]+/).filter(Boolean).forEach(agregar)
    return { pasos, errores, lineas }
  }
  texto.split('\n').filter((l) => l.trim()).forEach((linea) => {
    const [antes, ...resto] = linea.split(/\[([^\]]*)\]/)
    const trozos = []
    const n = lineas.push(trozos) - 1
    if (antes) trozos.push({ texto: antes })
    for (let i = 0; i < resto.length; i += 2) {
      const w = resto[i].trim()
      const p = agregar(w)
      if (w !== '-' && p) p.linea = n
      trozos.push({ texto: resto[i + 1], paso: p && pasos.indexOf(p) })
    }
  })
  return { pasos, errores, lineas }
}

// Melodías de dominio público. Letras: originales en inglés (1779 y 1860).
export const CLASICAS = [
  {
    id: 'gracia', titulo: 'Sublime gracia', tipo: 'notas',
    texto: "[Re]A[Sol]ma[-][Si]zi[Sol]ng [Si]grace,[-] [La]how [Sol]sweet [-][Mi]the [Re]sound[-]\n[Re]That [Sol]saved [-][Si]a [Sol] [Si]wretch [-][La]like [Re']me![-]\n[Si]I [Re']once [-][Si]was [Re'] [Si]lost,[-] [Re]but [Mi]now [-][Sol]am [Sol] [Mi] [Re]found,[-]\n[Re]Was [Sol]blind, [-][Si]but [Sol] [Si]now [-][La]I [Sol]see.[-]",
  },
  {
    id: 'cristo', titulo: 'Cristo me ama', tipo: 'notas',
    texto: "[Sol]Je[Mi]sus [Mi]loves [Re]me! [Mi]This [Sol]I [Sol]know,[-]\n[La]For [La]the [Do']Bi[La]ble [La]tells [Sol]me [Sol]so;[-]\n[Sol]Lit[Mi]tle [Mi]ones [Re]to [Mi]Him [Sol]be[Sol]long;[-]\n[La]They [La]are [Sol]weak, [Do]but [Mi]He [Re]is [Do]strong.[-]",
  },
  { id: 'alegria', titulo: 'Himno de la alegría', tipo: 'notas', texto: 'Mi Mi Fa Sol Sol Fa Mi Re Do Do Re Mi Mi Re Re - Mi Mi Fa Sol Sol Fa Mi Re Do Do Re Mi Re Do Do -' },
]

// Solo la secuencia de acordes; la letra la agrega cada quien en su celular
export const HIMNARIO = [
  ['528', 'Jesús mi Fiel Amigo', 'G C D G Am Em D C C D D G C D G Am Em D C D G C D G C D G C D Em F Am G F'],
  ['631', 'Himno de Victoria', 'A C#m7 D F#m Bm7 F#m7 F#m D Bm7 B7 D E A E F#m7 Bm7 A D E A E F#m7 Bm7 A D E7 A E7 A'],
  ['632', 'Jesús Secó Mis Lágrimas', 'C G Am Gsus4 G F C F C Gsus4 G C G F C G F C G Am G F C Gsus4 G Am C'],
  ['797', 'Visión Pastoral', 'Eb Gm7 Cm7 Fm7 Bb7 Fm7 Bb7 Eb Fm7 Bb7 Ab Eb Eb7 Ab Abm Eb Cm7 Fm7 Bb7 Eb Ab Eb'],
  ['798', 'Yo Sólo Espero ese Día', 'F C7 Gm C7 F F7 Bb C F C7 F'],
].map(([n, titulo, texto]) => ({ titulo: `${n}. ${titulo}`, tipo: 'acordes', texto }))
