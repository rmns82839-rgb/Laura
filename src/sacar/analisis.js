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

// energía de cada una de las 12 notas a lo largo del tiempo, y dónde empiezan los golpes
export function croma(x, sr, avance = () => {}) {
  const N = 8192, H = 4096, cuadros = []
  for (let i = 0; i + N <= x.length; i += H) {
    const re = new Float64Array(N), im = new Float64Array(N)
    for (let k = 0; k < N; k++) re[k] = x[i + k] * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / N))
    fft(re, im)
    const c = new Array(12).fill(0)
    for (let b = Math.ceil(55 * N / sr); b < 2000 * N / sr; b++) {
      const m = Math.hypot(re[b], im[b])
      // solo los picos del espectro cuentan como nota
      if (m <= Math.hypot(re[b - 1], im[b - 1]) || m < Math.hypot(re[b + 1], im[b + 1])) continue
      const midi = 69 + 12 * Math.log2((b * sr / N) / 440)
      c[mod(Math.round(midi))] += Math.sqrt(m) * (midi < 52 ? 1.5 : 1)
    }
    cuadros.push(c.map((v) => Math.round(v * 10) / 10))
    if (cuadros.length % 100 === 0) avance(i / x.length)
  }
  return { cuadros, paso: H / sr }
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

// acordes oídos en el audio, uno cada dos tiempos
export function acordesDelAudio({ cuadros, paso }, pulso) {
  const tramo = (60 / pulso) * 2, total = cuadros.length * paso, salida = []
  const sumar = (v) => v.reduce((s, c) => s.map((x, i) => x + c[i]), new Array(12).fill(0))
  const candidatos = conTono(tonalidad(sumar(cuadros)))
  const fuerte = Math.max(...cuadros.map((c) => c.reduce((a, b) => a + b, 0)), 1)
  for (let t = 0; t < total; t += tramo) {
    const parte = cuadros.slice(Math.floor(t / paso), Math.max(Math.floor(t / paso) + 1, Math.floor((t + tramo) / paso)))
    if (!parte.length) continue
    const suma = sumar(parte)
    if (suma.reduce((a, b) => a + b, 0) / parte.length < fuerte * 0.08) continue
    salida.push(elegir(suma, candidatos))
  }
  // un acorde suelto entre dos iguales casi siempre es un error
  const liso = salida.map((x, i) => (i && salida[i - 1] === salida[i + 1] ? salida[i - 1] : x))
  return enLineas(sinRepetir(liso))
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
