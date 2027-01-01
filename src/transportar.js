// Sube o baja de tono una canción: pasos del piano y notas del pentagrama. n en semitonos.
const PC = [0, 2, 4, 5, 7, 9, 11]
const LATINOS = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']
const LETRAS = 'CDEFGAB'
const mod = (x) => ((x % 12) + 12) % 12
// [grado, alteración] para cada semitono
const CON_SOSTENIDOS = [[0, ''], [0, '#'], [1, ''], [1, '#'], [2, ''], [3, ''], [3, '#'], [4, ''], [4, '#'], [5, ''], [5, '#'], [6, '']]
const CON_BEMOLES = [[0, ''], [1, 'b'], [1, ''], [2, 'b'], [2, ''], [3, ''], [4, 'b'], [4, ''], [5, 'b'], [5, ''], [6, 'b'], [6, '']]
const NOTA = /^(do|re|mi|fa|sol|la|si|[A-G])([#♯b♭]?)/i

const leerNota = (texto) => {
  const m = texto.match(NOTA)
  if (!m) return null
  const letra = m[1].length === 1
  const grado = letra ? LETRAS.indexOf(m[1].toUpperCase()) : LATINOS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase())
  return { pc: mod(PC[grado] + (/[#♯]/.test(m[2]) ? 1 : m[2] ? -1 : 0)), letra, largo: m[0].length }
}

// bemoles o sostenidos según la tonalidad mayor que mejor explica las notas que quedan
function usaBemoles(clases) {
  let mejor = 0, puntos = -1
  for (const tonica of [0, 7, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6]) {
    const escala = new Set(PC.map((x) => mod(x + tonica)))
    const v = clases.filter((c) => escala.has(c)).length
    if (v > puntos) { puntos = v; mejor = tonica }
  }
  return [5, 10, 3, 8, 1].includes(mejor)
}

// cambia el nombre escrito, respetando si venía como Do Re Mi o como C D E
const renombrar = (texto, n, tabla) => texto.split('/').map((parte) => {
  const x = leerNota(parte)
  if (!x) return parte
  const [grado, alt] = tabla[mod(x.pc + n)]
  return (x.letra ? LETRAS[grado] : LATINOS[grado]) + alt + parte.slice(x.largo)
}).join('/')

// octavas que hay que correr toda la melodía para que siga cabiendo entre min y max
const acomodar = (alturas, max) => (Math.max(...alturas) > max ? -12 : Math.min(...alturas) < 0 ? 12 : 0)
const dentro = (p, max) => { while (p > max) p -= 12; while (p < 0) p += 12; return p }

export function transportar(pasos, notas, n) {
  if (!n) return { pasos, notas }
  const clases = pasos.flatMap((p) => p.k.map((k) => mod(k + n)))
  const tabla = usaBemoles(clases) ? CON_BEMOLES : CON_SOSTENIDOS
  const sueltas = pasos.filter((p) => p.k.length === 1).map((p) => p.k[0] + n)
  const corre = sueltas.length ? acomodar(sueltas, 23) : 0

  const nuevos = pasos.map((p) => {
    if (!p.k.length) return p
    let k
    if (p.k.length === 1) k = [dentro(p.k[0] + n + corre, 23)]
    else {
      // un acorde se mueve completo, con la nota de abajo en la primera octava
      const base = mod(p.k[0] + n)
      k = p.k.map((x) => base + x - p.k[0])
    }
    const agudo = /['’]$/.test(p.t)
    const t = renombrar(p.t.replace(/['’]$/, ''), n, tabla) + (p.k.length === 1 ? (k[0] >= 12 ? "'" : '') : agudo ? "'" : '')
    return { ...p, t, k }
  })

  if (!notas) return { pasos: nuevos, notas }
  const altura = (x) => PC[x.grado % 7] + 12 * Math.floor(x.grado / 7) + (x.alt === '#' ? 1 : x.alt === 'b' ? -1 : 0) + n
  const suenan = notas.filter((x) => !x.silencio).map(altura)
  const correNotas = suenan.length ? acomodar(suenan, 23) : 0
  return {
    pasos: nuevos,
    notas: notas.map((x) => {
      if (x.silencio) return x
      const p = dentro(altura(x) + correNotas, 23)
      const [grado, alt] = tabla[mod(p)]
      return { ...x, grado: grado + 7 * Math.floor(p / 12), alt }
    }),
  }
}
