// Convierte los compases reconocidos en texto ABC
const LETRAS = 'CDEFGAB'
// acordes de Do mayor: nombre y grados que los forman (0 = Do)
const ACORDES = [['C', 0, 2, 4], ['F', 3, 5, 0], ['G', 4, 6, 1], ['Am', 5, 0, 2], ['Dm', 1, 3, 5], ['Em', 2, 4, 6]]

// el que más se parece a las notas del compás; el bajo y las notas largas pesan más
function sugerirAcorde(compas, bajo) {
  const grado = (g) => ((g % 7) + 7) % 7
  const notas = compas.v.flat().filter((n) => !n.r)
  const puntos = ([, ...tonos]) => notas.reduce((t, n) => t + (tonos.includes(grado(n.g)) ? n.d : -n.d / 2), 0)
    + (grado(bajo.g) === tonos[0] ? 2 : tonos.includes(grado(bajo.g)) ? 0.5 : -2)
  return ACORDES.reduce((a, b) => (puntos(b) > puntos(a) ? b : a))[0]
}

const altura = (g) => {
  const o = Math.floor(g / 7), l = LETRAS[((g % 7) + 7) % 7]
  return o >= 5 ? l.toLowerCase() + "'".repeat(o - 5) : l + ','.repeat(4 - o)
}
const largo = (n) => {
  const u = n.d * 2 * (n.p ? 1.5 : 1)
  return u === 1 ? '' : String(u)
}

// notas en la misma columna forman un acorde
function columnas(notas, s) {
  const lista = []
  for (const n of notas) {
    const u = lista.at(-1)
    if (u && n.x - u[0].x < 0.8 * s && !n.r && !u[0].r) u.push(n)
    else lista.push([n])
  }
  return lista
}

export const dura = (notas, s) => {
  if (notas.length === 1 && notas[0].r && notas[0].d === 4) return 4
  return columnas(notas, s).reduce((t, [n]) => t + n.d * (n.p ? 1.5 : 1), 0)
}

function voz(notas, s) {
  let salida = '', pulso = 0
  for (const col of columnas(notas, s)) {
    const [n] = col
    const cuerpo = n.r ? `z${largo(n)}`
      : col.length > 1 ? `[${col.map((x) => altura(x.g) + (x.liga ? '-' : '')).join('')}]${largo(n)}`
        : altura(n.g) + largo(n) + (n.liga ? '-' : '')
    // las corcheas del mismo tiempo van unidas
    const unida = n.d === 0.5 && !n.r && pulso % 1 !== 0
    salida += (salida && !unida ? ' ' : '') + cuerpo
    pulso += n.d * (n.p ? 1.5 : 1)
  }
  return salida || 'z8'
}

export function aAbc({ compases, s }, { titulo = '', pulso = 60, sugerir = true } = {}) {
  let anterior = ''
 
  compases.forEach((c) => {
    let acorde = ''
    const bajos = c.v[1].filter((n) => !n.r)
    if (sugerir && bajos.length) {
      const primero = bajos.filter((n) => n.x - bajos[0].x < 0.8 * s).sort((a, b) => a.g - b.g)[0]
      const nombre = sugerirAcorde(c, primero)
      if (nombre !== anterior) acorde = `"^${nombre} sug."`
      anterior = nombre
    }
    c.texto = [acorde + voz(c.v[0], s), voz(c.v[1], s)]
  })
  const linea = (lista, i) => lista.map((c, k) => {
    const barra = c.cierra ? ':|' : '|'
    return (c.abre ? '|:' : '') + c.texto[i] + barra
  }).join(' ')
  let cuerpo = ''
  for (let i = 0; i < compases.length; i += 2) {
    const par = compases.slice(i, i + 2)
    cuerpo += `[V:1] ${linea(par, 0)}\n[V:2] ${linea(par, 1)}\n`
  }
  return `X:1\n${titulo ? `T:${titulo}\n` : ''}M:4/4\nL:1/8\nQ:1/4=${pulso}\n%%score {1 2}\nV:1 clef=treble\nV:2 clef=bass\nK:C\n${cuerpo}`
}

// números de compás que no suman 4 tiempos
export const dudosos = ({ compases, s }) => compases.flatMap((c, i) => (c.v.some((v) => v.length && dura(v, s) !== 4) ? [i + 1] : []))
