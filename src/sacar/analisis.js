// Saca melodía y acordes de un audio mono. Funciones puras, sin red.
import { PitchDetector } from 'pitchy'

export const NOMBRES = ['Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si']
const mod = (n) => ((n % 12) + 12) % 12

// notas que suenan: [{ ini, fin, midi }] en segundos
export function melodia(x, sr, avance = () => {}) {
  const N = 2048, H = 256 * Math.max(1, Math.round(sr / 22050)) * 2
  const det = PitchDetector.forFloat32Array(N)
  let pico = 0
  for (let i = 0; i < x.length; i++) pico = Math.max(pico, Math.abs(x[i]))
  const cuadros = []
  for (let i = 0; i + N <= x.length; i += H) {
    const v = x.subarray(i, i + N)
    let e = 0
    for (let k = 0; k < N; k++) e += v[k] * v[k]
    const rms = Math.sqrt(e / N)
    let midi = null
    if (rms > pico * 0.04) {
      const [hz, claridad] = det.findPitch(v, sr)
      if (claridad > 0.88 && hz > 70 && hz < 1500) midi = 69 + 12 * Math.log2(hz / 440)
    }
    cuadros.push({ midi, rms })
    if (cuadros.length % 500 === 0) avance(i / x.length)
  }
  // mediana de 5 cuadros para quitar saltos sueltos
  const liso = cuadros.map((_, i) => {
    const v = cuadros.slice(Math.max(0, i - 2), i + 3).map((c) => c.midi).filter((m) => m !== null).sort((a, b) => a - b)
    return v.length >= 3 ? v[v.length >> 1] : null
  })
  const notas = []
  let actual = null
  const paso = H / sr
  const cerrar = () => {
    if (actual && actual.v.length * paso >= 0.11) {
      const v = actual.v.sort((a, b) => a - b)
      notas.push({ ini: actual.ini, fin: actual.fin, midi: Math.round(v[v.length >> 1]) })
    }
    actual = null
  }
  liso.forEach((m, i) => {
    const t = i * paso
    if (m === null) return cerrar()
    // nota nueva si cambia el tono, o si el volumen vuelve a subir de golpe (nota repetida)
    const ataque = i > 3 && cuadros[i].rms > cuadros[i - 3].rms * 1.8 && actual && t - actual.ini > 0.18
    if (actual && (Math.abs(m - actual.ref) > 0.7 || ataque)) cerrar()
    actual ??= { ini: t, ref: m, v: [], fin: t }
    actual.v.push(m)
    actual.fin = t + paso
  })
  cerrar()
  return notas
}

function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1
    for (; j & b; b >>= 1) j ^= b
    j ^= b
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a)
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0
      for (let k = 0; k < len / 2; k++) {
        const p = i + k, q = p + len / 2
        const r = re[q] * cr - im[q] * ci, s = re[q] * ci + im[q] * cr
        re[q] = re[p] - r; im[q] = im[p] - s; re[p] += r; im[p] += s
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t
      }
    }
  }
}

// energía de las 12 notas a lo largo del tiempo, separando el bajo del resto
export function croma(x, sr, avance = () => {}) {
  const N = 8192, H = 2048
  const desde = Math.ceil(40 * N / sr), hasta = Math.floor(1760 * N / sr)
  const espectro = []
  for (let i = 0; i + N <= x.length; i += H) {
    const re = new Float64Array(N), im = new Float64Array(N)
    for (let k = 0; k < N; k++) re[k] = x[i + k] * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / N))
    fft(re, im)
    const m = new Float32Array(hasta + 9)
    for (let b = 0; b < m.length; b++) m[b] = Math.hypot(re[b], im[b])
    espectro.push(m)
    if (espectro.length % 100 === 0) avance(i / x.length / 2)
  }
  const mediana = (v) => v.sort()[v.length >> 1]
  const porTiempo = new Float32Array(17), porTono = new Float32Array(17)
  const cuadros = [], bajo = []
  espectro.forEach((m, j) => {
    const c = new Array(12).fill(0), g = new Array(12).fill(0)
    for (let b = desde; b <= hasta; b++) {
      // lo que se sostiene es nota; lo que dura un instante es percusión
      for (let k = -8; k <= 8; k++) {
        porTiempo[k + 8] = espectro[Math.min(espectro.length - 1, Math.max(0, j + k))][b]
        porTono[k + 8] = m[Math.max(0, b + k)]
      }
      const h = mediana(porTiempo) ** 2, p = mediana(porTono) ** 2
      const midi = 69 + 12 * Math.log2((b * sr / N) / 440), n = Math.round(midi)
      const v = Math.sqrt(m[b] * h / (h + p + 1e-9)) * Math.cos(Math.PI * (midi - n)) ** 2
      const hz = b * sr / N
      if (hz >= 110) c[mod(n)] += v
      if (hz < 220) g[mod(n)] += v
    }
    cuadros.push(c); bajo.push(g)
    if (j % 100 === 0) avance(0.5 + j / espectro.length / 2)
  })
  return { cuadros, bajo, paso: H / sr }
}

// melodía cuando hay banda: la línea cantada es la que más resuena (con sus
// armónicos) en el registro de la voz, y no salta de un lado a otro sin motivo
export function melodiaBanda(x, sr, avance = () => {}) {
  const N = 4096, H = 1024, BAJO = 55, ALTO = 81, n = ALTO - BAJO + 1
  const cuadros = []
  for (let i = 0; i + N <= x.length; i += H) {
    const re = new Float64Array(N), im = new Float64Array(N)
    for (let k = 0; k < N; k++) re[k] = x[i + k] * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / N))
    fft(re, im)
    const m = new Float32Array(N / 2)
    for (let b = 1; b < N / 2; b++) m[b] = Math.sqrt(Math.hypot(re[b], im[b]))
    const en = (hz) => {
      const b = hz * N / sr, a = Math.floor(b)
      return a + 1 < m.length ? m[a] + (m[a + 1] - m[a]) * (b - a) : 0
    }
    const s = new Float32Array(n)
    for (let j = 0; j < n; j++) {
      const f = 440 * 2 ** ((BAJO + j - 69) / 12)
      for (let h = 1, peso = 1; h <= 6; h++, peso *= 0.75) s[j] += peso * (en(f * h) - 0.5 * en(f * (h - 0.5)))
    }
    cuadros.push(s)
    if (cuadros.length % 500 === 0) avance(i / x.length)
  }
  if (!cuadros.length) return []
  const total = new Array(12).fill(0)
  cuadros.forEach((s) => s.forEach((v, j) => { total[mod(BAJO + j)] += Math.max(0, v) }))
  const { r, menor } = tonalidad(total)
  const escala = (menor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((g) => (r + g) % 12)
  const topes = cuadros.map((s) => Math.max(...s, 0))
  const medio = [...topes].sort((a, b) => a - b)[topes.length >> 1] || 1
  let puntos = null
  const antes = cuadros.map((s, t) => {
    const e = Array.from(s, (v, j) => v / (topes[t] || 1) * Math.min(1, topes[t] / medio) + (escala.includes(mod(BAJO + j)) ? 0.06 : 0))
    if (!puntos) { puntos = e; return null }
    const de = new Int8Array(n), nuevo = new Array(n)
    for (let j = 0; j < n; j++) {
      let mejor = -Infinity
      for (let i = 0; i < n; i++) {
        const v = puntos[i] - (i === j ? 0 : 0.5 + Math.abs(i - j) * 0.06)
        if (v > mejor) { mejor = v; de[j] = i }
      }
      nuevo[j] = mejor + e[j]
    }
    puntos = nuevo
    return de
  })
  let j = puntos.indexOf(Math.max(...puntos))
  const camino = []
  for (let t = cuadros.length - 1; t >= 0; t--) {
    camino[t] = topes[t] > medio * 0.55 ? BAJO + j : null
    if (t) j = antes[t][j]
  }
  const paso = H / sr, notas = []
  let desde = 0
  for (let t = 1; t <= camino.length; t++) {
    if (t < camino.length && camino[t] === camino[desde]) continue
    if (camino[desde] !== null && (t - desde) * paso >= 0.18) notas.push({ ini: desde * paso, fin: t * paso, midi: camino[desde] })
    desde = t
  }
  return notas
}

// pulso aproximado a partir de cada cuánto empiezan las notas
export function estimarPulso(notas) {
  if (notas.length < 4) return 80
  let mejor = 80, menor = Infinity
  for (let p = 60; p <= 140; p += 2) {
    const b = 60 / p
    let e = 0
    for (let i = 1; i < notas.length; i++) {
      const t = (notas[i].ini - notas[i - 1].ini) / b * 2 // en corcheas
      e += Math.min(1, Math.abs(t - Math.max(1, Math.round(t))))
    }
    e = e / (notas.length - 1) + Math.abs(p - 90) / 2000
    if (e < menor) { menor = e; mejor = p }
  }
  return mejor
}

const FIGURAS = [[4, 'r'], [3, 'b.'], [2, 'b'], [1.5, 'n.'], [1, 'n'], [0.5, 'c']]
const figura = (t) => FIGURAS.find(([d]) => d <= t)?.[1] ?? 'c'

// pasa los segundos a figuras y mete todo en las dos octavas de la app
export function escribirMelodia(notas, pulso) {
  if (!notas.length) return { texto: '', pasos: [] }
  const b = 60 / pulso
  const orden = notas.map((n) => n.midi).sort((a, c) => a - c)
  const octavas = Math.round((66 - orden[orden.length >> 1]) / 12) * 12
  const pasos = []
  notas.forEach((n, i) => {
    let k = n.midi + octavas - 60
    while (k < 0) k += 12
    while (k > 23) k -= 12
    const sigue = notas[i + 1]?.ini ?? n.fin
    const hueco = Math.round((sigue - n.fin) / b * 2) / 2
    // un hueco pequeño es solo respiración: se le suma a la nota
    const largo = Math.max(0.5, Math.round(((hueco < 1 ? sigue : n.fin) - n.ini) / b * 2) / 2)
    pasos.push({ k, d: Math.min(4, largo), t: Math.round((n.ini - notas[0].ini) / b * 2) / 2 })
    if (hueco >= 1) pasos.push({ k: null, d: Math.min(4, hueco), t: Math.round((n.fin - notas[0].ini) / b * 2) / 2 })
  })
  const texto = pasos.map((p) => `${p.k === null ? 'Sil' : NOMBRES[p.k % 12] + (p.k > 11 ? "'" : '')}:${figura(p.d)}`).join(' ')
  return { texto, pasos }
}

const nombreAcorde = (r, menor) => NOMBRES[r] + (menor ? 'm' : '')
const TODOS = [...Array(12).keys()].flatMap((r) => [false, true].map((menor) => ({ r, menor, pcs: [r, (r + (menor ? 3 : 4)) % 12, (r + 7) % 12] })))

// escoge el acorde que mejor explica esas energías
function elegir(c, candidatos) {
  const norma = Math.hypot(...c) || 1
  let mejor = null, puntos = -1
  for (const a of candidatos) {
    const p = (c[a.pcs[0]] * 1.15 + c[a.pcs[1]] + c[a.pcs[2]] * 0.9) / (norma * Math.sqrt(3)) + (a.peso ?? 0)
    if (p > puntos) { puntos = p; mejor = a }
  }
  return nombreAcorde(mejor.r, mejor.menor)
}

const sinRepetir = (v) => v.filter((x, i) => x && x !== v[i - 1])
const enLineas = (v) => v.reduce((t, x, i) => t + (i ? (i % 4 ? ' ' : '\n') : '') + x, '')

// tonalidad más probable según cuánto suena cada nota
const MAYOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
const MENOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]
export function tonalidad(total) {
  const media = total.reduce((a, b) => a + b, 0) / 12
  let mejor = { r: 0, menor: false }, puntos = -Infinity
  for (let r = 0; r < 12; r++) {
    for (const [perfil, menor] of [[MAYOR, false], [MENOR, true]]) {
      const m = perfil.reduce((a, b) => a + b, 0) / 12
      let arriba = 0, x = 0, y = 0
      perfil.forEach((v, g) => {
        const d = total[(r + g) % 12] - media
        arriba += d * (v - m); x += d * d; y += (v - m) ** 2
      })
      const p = arriba / Math.sqrt(x * y || 1)
      if (p > puntos) { puntos = p; mejor = { r, menor } }
    }
  }
  return mejor
}

// los acordes propios del tono tienen ventaja
function conTono({ r, menor }) {
  const mayor = menor ? (r + 3) % 12 : r
  const propios = [[0, false], [5, false], [7, false], [2, true], [4, true], [9, true]]
    .map(([g, m]) => nombreAcorde((mayor + g) % 12, m))
  if (menor) propios.push(nombreAcorde((r + 7) % 12, false))
  return TODOS.map((a) => ({ ...a, peso: propios.includes(nombreAcorde(a.r, a.menor)) ? 0.07 : 0 }))
}

// acordes oídos en el audio: se mira cada medio segundo y solo se cambia
// de acorde cuando la diferencia compensa (evita que salte a cada rato)
const CAMBIO = 0.4
export function acordesConTiempo({ cuadros, bajo, paso }) {
  const porTramo = Math.max(1, Math.round(0.5 / paso))
  const sumar = (v) => v.reduce((s, c) => s.map((x, i) => x + c[i]), new Array(12).fill(0))
  const unidad = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n) }
  const total = (v) => v.reduce((a, b) => a + b, 0)
  const candidatos = conTono(tonalidad(sumar(cuadros)))
  const tramos = []
  for (let i = 0; i < cuadros.length; i += porTramo) {
    const c = sumar(cuadros.slice(i, i + porTramo))
    tramos.push({ c, g: sumar(bajo.slice(i, i + porTramo)), fuerza: total(c), ini: i * paso })
  }
  const fuerte = Math.max(...tramos.map((t) => t.fuerza), 1)
  const oidos = tramos.filter((t) => t.fuerza > fuerte * 0.08)
  if (!oidos.length) return []
  let puntos = null
  const antes = oidos.map((tramo) => {
    const c = unidad(tramo.c), g = unidad(tramo.g)
    const e = candidatos.map((a) => (c[a.pcs[0]] + c[a.pcs[1]] + c[a.pcs[2]] * 0.8) / 1.62 + g[a.pcs[0]] * 0.6 + g[a.pcs[2]] * 0.2 + a.peso)
    if (!puntos) { puntos = e; return null }
    let tope = 0
    puntos.forEach((v, i) => { if (v > puntos[tope]) tope = i })
    const de = puntos.map((v, i) => (v >= puntos[tope] - CAMBIO ? i : tope))
    puntos = e.map((v, i) => v + puntos[de[i]] - (de[i] === i ? 0 : CAMBIO))
    return de
  })
  let i = puntos.indexOf(Math.max(...puntos))
  const camino = []
  for (let t = antes.length - 1; t >= 0; t--) {
    camino.push(nombreAcorde(candidatos[i].r, candidatos[i].menor))
    if (t) i = antes[t][i]
  }
  const salida = []
  camino.reverse().forEach((nombre, t) => {
    const ini = oidos[t].ini, fin = ini + porTramo * paso
    const u = salida[salida.length - 1]
    if (u?.nombre === nombre) u.fin = fin
    else salida.push({ nombre, ini, fin })
  })
  return salida
}

export const acordesDelAudio = (oido) => enLineas(acordesConTiempo(oido).map((a) => a.nombre))

// notas de un acorde escrito ("Fa#m") para tocarlo en el piano
export function notasDeAcorde(nombre) {
  const a = TODOS.find((x) => nombreAcorde(x.r, x.menor) === nombre)
  return a ? [a.r - 12, a.r + (a.menor ? 3 : 4) - 12, a.r + 7 - 12] : []
}

// con una sola voz no hay acordes que oír: se proponen según las notas de cada compás
export function acordesSugeridos(pasos, compas = 4) {
  const notas = pasos.filter((p) => p.k !== null)
  if (!notas.length) return ''
  const total = new Array(12).fill(0)
  notas.forEach((p) => { total[p.k % 12] += p.d })
  // la tonalidad mayor que mejor contiene las notas
  const escala = [0, 2, 4, 5, 7, 9, 11]
  const final = notas[notas.length - 1].k % 12
  let tono = 0, puntos = -1
  for (let r = 0; r < 12; r++) {
    const v = escala.reduce((s, g) => s + total[(r + g) % 12], 0) + total[r] * 0.3 + (final === r ? 2 : 0) + (notas[0].k % 12 === r ? 0.5 : 0)
    if (v > puntos) { puntos = v; tono = r }
  }
  const grado = (g, menor, peso) => { const r = (tono + g) % 12; return { r, menor, peso, pcs: [r, (r + (menor ? 3 : 4)) % 12, (r + 7) % 12] } }
  const propios = [grado(0, false, 0.08), grado(7, false, 0.05), grado(5, false, 0.04), grado(9, true, 0), grado(2, true, -0.03)]
  const compases = []
  notas.forEach((p) => {
    const n = Math.floor(p.t / compas)
    compases[n] ??= new Array(12).fill(0)
    compases[n][p.k % 12] += p.d * (p.t % compas === 0 ? 1.5 : 1)
  })
  return enLineas(sinRepetir(compases.map((c) => c && elegir(c, propios))))
}
