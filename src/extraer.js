// Saca melodía y acordes de un audio, todo en el celular. Sin IA ni servidores.
import { PitchDetector } from 'pitchy'

const N = 2048, SALTO = 512, NVENT = 8192
export const NOTAS = ['Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si']
const MAYOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
const MENOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]
const mod = (x) => ((x % 12) + 12) % 12
const mediana = (a) => [...a].sort((x, y) => x - y)[a.length >> 1]

// altura y volumen de cada pedacito de audio
function cuadros(x, sr) {
  const det = PitchDetector.forFloat32Array(N), salida = []
  const buf = new Float32Array(N)
  for (let i = 0; i + N <= x.length; i += SALTO) {
    buf.set(x.subarray(i, i + N))
    let e = 0
    for (let j = 0; j < N; j++) e += buf[j] * buf[j]
    const rms = Math.sqrt(e / N)
    let midi = null
    if (rms > 0.005) {
      const [hz, claridad] = det.findPitch(buf, sr)
      if (claridad > 0.85 && hz > 65 && hz < 1500) midi = 69 + 12 * Math.log2(hz / 440)
    }
    salida.push({ rms, midi })
  }
  const fuerte = [...salida.map((c) => c.rms)].sort((a, b) => a - b)[Math.floor(salida.length * 0.95)] || 0
  salida.forEach((c) => { if (c.rms < fuerte * 0.08) c.midi = null })
  return salida
}

// cuántos semitonos está desafinada toda la grabación
function desafinacion(c) {
  let s = 0, k = 0
  c.forEach(({ midi }) => { if (midi != null) { s += Math.sin(2 * Math.PI * midi); k += Math.cos(2 * Math.PI * midi) } })
  return Math.atan2(s, k) / (2 * Math.PI)
}

// junta los cuadros en notas: { midi, inicio, fin } en segundos
function notas(c, sr) {
  const dt = SALTO / sr, corr = desafinacion(c)
  const suave = c.map((_, i) => {
    const v = c.slice(Math.max(0, i - 3), i + 4).map((q) => q.midi).filter((m) => m != null)
    return c[i].midi == null || v.length < 3 ? null : mediana(v) - corr
  })
  const salida = []
  let actual = null, cambio = 0, hundido = false
  const cerrar = (i) => {
    if (actual && (i - actual.desde) * dt >= 0.11) {
      salida.push({ midi: Math.round(mediana(actual.v)), inicio: actual.desde * dt, fin: i * dt })
    }
    actual = null; cambio = 0; hundido = false
  }
  suave.forEach((m, i) => {
    if (m == null) return cerrar(i)
    if (!actual) { actual = { desde: i, v: [m], pico: c[i].rms }; return }
    // una bajada y subida de volumen es la misma nota tocada otra vez
    const rms = c[i].rms
    if (rms < actual.pico * 0.5) hundido = true
    else if (hundido && rms > actual.pico * 0.75) { cerrar(i); actual = { desde: i, v: [m], pico: rms }; return }
    actual.pico = Math.max(actual.pico, rms)
    if (Math.abs(m - mediana(actual.v)) > 0.65) {
      if (++cambio >= 4) { const desde = i - 3; cerrar(desde); actual = { desde, v: [m], pico: rms } }
    } else { cambio = 0; actual.v.push(m) }
  })
  cerrar(suave.length)
  return salida
}

const VALORES = [0.5, 1, 1.5, 2, 3, 4]
const cercano = (t) => VALORES.reduce((a, v) => (Math.abs(v - t) < Math.abs(a - t) ? v : a))

// el pulso que mejor explica lo que dura cada nota
function buscarPulso(n) {
  const d = n.slice(1).map((x, i) => x.inicio - n[i].inicio).filter((t) => t < 4)
  if (d.length < 3) return 80
  let mejor = 80, menor = Infinity
  for (let p = 56; p <= 140; p += 2) {
    const error = d.reduce((s, t) => {
      const b = (t * p) / 60, v = cercano(b)
      return s + Math.abs(b - v) / v + (v === 0.5 ? 0.04 : v === 1.5 || v === 3 ? 0.03 : 0)
    }, 0) / d.length + Math.abs(Math.log2(p / 88)) * 0.06
    if (error < menor) { menor = error; mejor = p }
  }
  return mejor
}

const FIG = { 0.5: 'c', 1: 'n', 1.5: 'n.', 2: 'b', 3: 'b.', 4: 'r' }

function tonalidad(pesos) {
  let mejor = { pc: 0, menor: false, r: -Infinity }
  const media = (a) => a.reduce((s, v) => s + v, 0) / 12
  for (const [perfil, menor] of [[MAYOR, false], [MENOR, true]]) {
    for (let pc = 0; pc < 12; pc++) {
      const mp = media(perfil), mx = media(pesos)
      let a = 0, b = 0, c = 0
      for (let i = 0; i < 12; i++) {
        const x = pesos[mod(i + pc)] - mx, y = perfil[i] - mp
        a += x * y; b += x * x; c += y * y
      }
      const r = a / Math.sqrt(b * c || 1)
      if (r > mejor.r) mejor = { pc, menor, r }
    }
  }
  return mejor
}

// acordes propios del tono y cuánto se usan
function delTono({ pc, menor }) {
  const g = menor ? [[0, 1, .5], [3, 0, .25], [5, 1, .35], [7, 0, .35], [7, 1, .2], [8, 0, .3], [10, 0, .2]]
    : [[0, 0, .5], [2, 1, .15], [4, 1, .1], [5, 0, .35], [7, 0, .4], [9, 1, .2]]
  return g.map(([i, m, w]) => ({ raiz: mod(pc + i), m: !!m, w }))
}
const tonos = (a) => [a.raiz, mod(a.raiz + (a.m ? 3 : 4)), mod(a.raiz + 7)]

// para una voz sola no hay acordes que oír: se proponen los que acompañan la melodía
function proponer(mel, tono, compas) {
  const inicio = mel[0].inicio, fin = mel[mel.length - 1].fin, lista = []
  for (let t = inicio; t < fin - 0.2; t += compas) {
    const pesos = Array(12).fill(0)
    mel.forEach((n) => {
      const d = Math.min(n.fin, t + compas) - Math.max(n.inicio, t)
      if (d > 0) pesos[mod(n.midi)] += d * (Math.abs(n.inicio - t) < 0.15 ? 1.8 : 1)
    })
    const total = pesos.reduce((s, v) => s + v, 0)
    if (!total) continue
    let mejor, puntos = -Infinity
    for (const a of delTono(tono)) {
      const dentro = tonos(a).reduce((s, p) => s + pesos[p], 0) / total
      const p = dentro + a.w * 0.3 + ((!lista.length || t + compas >= fin - 0.2) && a.raiz === tono.pc ? 0.25 : 0)
      if (p > puntos) { puntos = p; mejor = a }
    }
    lista.push(mejor)
  }
  return lista
}

function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] }
  }
  for (let l = 2; l <= n; l <<= 1) {
    const ang = (-2 * Math.PI) / l, wr = Math.cos(ang), wi = Math.sin(ang)
    for (let i = 0; i < n; i += l) {
      let cr = 1, ci = 0
      for (let k = 0; k < l / 2; k++) {
        const a = i + k, b = a + l / 2
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti
        ;[cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr]
      }
    }
  }
}

// energía de cada una de las 12 notas, cada cierto tiempo
function colores(x, sr) {
  const salida = [], salto = NVENT / 2
  for (let i = 0; i + NVENT <= x.length; i += salto) {
    const re = new Float64Array(NVENT), im = new Float64Array(NVENT)
    for (let j = 0; j < NVENT; j++) re[j] = x[i + j] * (0.5 - 0.5 * Math.cos((2 * Math.PI * j) / NVENT))
    fft(re, im)
    const c = Array(12).fill(0), mag = (k) => Math.hypot(re[k], im[k])
    for (let k = Math.ceil((65 * NVENT) / sr); k < (1600 * NVENT) / sr; k++) {
      const v = mag(k)
      if (v <= mag(k - 1) || v < mag(k + 1)) continue // solo los picos
      const hz = (k * sr) / NVENT
      c[mod(Math.round(69 + 12 * Math.log2(hz / 440)))] += v * (hz < 260 ? 1.4 : 1)
    }
    salida.push({ t: (i + NVENT / 2) / sr, c })
  }
  return salida
}

function oir(col, tono, tramo, inicio, fin) {
  const propios = delTono(tono), lista = []
  const todos = []
  for (let raiz = 0; raiz < 12; raiz++) for (const m of [false, true]) {
    todos.push({ raiz, m, extra: propios.some((p) => p.raiz === raiz && p.m === m) ? 0.06 : 0 })
  }
  for (let t = inicio; t < fin - 0.3; t += tramo) {
    const c = Array(12).fill(0)
    col.forEach((f) => { if (f.t >= t && f.t < t + tramo) f.c.forEach((v, i) => { c[i] += v }) })
    const norma = Math.hypot(...c)
    if (!norma) continue
    let mejor, puntos = -Infinity
    for (const a of todos) {
      const p = tonos(a).reduce((s, i) => s + c[i], 0) / (norma * Math.sqrt(3)) + a.extra
      if (p > puntos) { puntos = p; mejor = a }
    }
    lista.push(mejor)
  }
  return lista
}

/** audio: muestras en mono. conAcompanamiento: si hay instrumentos sonando a la vez */
export function extraer(audio, sr, conAcompanamiento) {
  const mel = notas(cuadros(audio, sr), sr)
  const col = conAcompanamiento ? colores(audio, sr) : null
  if (mel.length < 2) return null
  const pulso = buscarPulso(mel), negra = 60 / pulso

  // se acomoda en las dos octavas que usa la app
  const octava = 12 * Math.round((mediana(mel.map((n) => n.midi)) - 69) / 12)
  mel.forEach((n) => {
    n.k = n.midi - octava - 60
    while (n.k < 0) n.k += 12
    while (n.k > 23) n.k -= 12
  })

  const pesos = Array(12).fill(0)
  if (col) col.forEach((f) => { const s = f.c.reduce((a, v) => a + v, 0) || 1; f.c.forEach((v, i) => { pesos[i] += v / s }) })
  else mel.forEach((n) => { pesos[mod(n.midi)] += n.fin - n.inicio })
  const tono = tonalidad(pesos)

  const melodia = []
  mel.forEach((n, i) => {
    const sigue = mel[i + 1]?.inicio ?? n.fin
    const hueco = sigue - n.fin
    const conSilencio = hueco > negra * 0.7
    const v = cercano(((conSilencio ? n.fin : sigue) - n.inicio) / negra)
    melodia.push({ texto: `${NOTAS[mod(n.k)]}${n.k > 11 ? "'" : ''}:${FIG[v]}`, k: n.k, tiempos: v })
    if (conSilencio) {
      const s = cercano(hueco / negra)
      melodia.push({ texto: `Sil:${FIG[s]}`, k: null, tiempos: s })
    }
  })

  const inicio = mel[0].inicio, fin = mel[mel.length - 1].fin
  const lista = col ? oir(col, tono, negra * 2, inicio, audio.length / sr) : proponer(mel, tono, negra * 4)
  const acordes = []
  lista.forEach((a) => {
    const t = NOTAS[a.raiz] + (a.m ? 'm' : '')
    if (acordes[acordes.length - 1] !== t) acordes.push(t)
  })

  return {
    melodia, acordes, pulso,
    tono: `${NOTAS[tono.pc]} ${tono.menor ? 'menor' : 'mayor'}`,
    segundos: fin - inicio,
  }
}
