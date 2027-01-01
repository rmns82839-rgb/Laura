// Lector de himnarios: partituras a cuatro voces, fotos pequeñas o un poco torcidas.
// Lee solo la melodía (la voz de arriba del pentagrama de sol).
import { ALTO, ANCHO, PLANTILLAS } from './plantillas.js'

const media = (a) => a.reduce((x, y) => x + y, 0) / a.length
const mediana = (a) => [...a].sort((x, y) => x - y)[a.length >> 1]

// perfil de tinta por filas con la hoja inclinada "p" píxeles por píxel
function perfil(g, p, x0 = 0, x1 = g.w) {
  const f = new Float64Array(g.h)
  for (let x = x0; x < x1; x += 2) {
    const dy = Math.round(p * (x - g.w / 2))
    for (let y = Math.max(0, -dy); y < Math.min(g.h, g.h - dy); y++) f[y] += 255 - g.d[(y + dy) * g.w + x]
  }
  const n = Math.ceil((x1 - x0) / 2)
  return f.map((v) => v / n / 255)
}

// la inclinación buena es la que deja las líneas más marcadas
function inclinacion(g, x0, x1) {
  let mejor = 0, nota = -1
  for (let p = -0.04; p <= 0.04001; p += 0.002) {
    const f = perfil(g, p, x0, x1)
    let v = 0
    for (let y = 2; y < f.length - 2; y++) v += (f[y] - (f[y - 2] + f[y + 2]) / 2) ** 2
    if (v > nota) { nota = v; mejor = p }
  }
  return mejor
}

// busca grupos de cinco líneas igualmente separadas
// La hoja puede estar curva: cada pentagrama se busca con varias inclinaciones cercanas
export function buscarPentagramas(g, p) {
  const candidatos = []
  for (const giro of [-0.008, -0.004, 0, 0.004, 0.008]) {
    const f = perfil(g, p + giro, Math.round(g.w * 0.2), Math.round(g.w * 0.8))
    const realce = f.map((v, y) => Math.max(0, v - ((f[y - 5] ?? 0) + (f[y + 5] ?? 0)) / 2))
    const en = (y) => { const i = Math.round(y); return Math.max(realce[i - 1] ?? 0, realce[i] ?? 0, realce[i + 1] ?? 0) }
    for (let s = 9; s <= 45; s += 0.25) {
      for (let y = 0; y + 4 * s < g.h; y++) {
        let menor = 1, suma = 0, linea = 0
        for (let i = 0; i < 5; i++) { const v = en(y + i * s); if (v < menor) menor = v; suma += v; linea += f[Math.round(y + i * s)] }
        if (menor <= 0.05) continue
        const hueco = (f[Math.round(y + 0.5 * s)] + f[Math.round(y + 1.5 * s)] + f[Math.round(y + 2.5 * s)] + f[Math.round(y + 3.5 * s)]) / 4
        const resalta = linea / 5 - hueco
        if (resalta > 0.07) candidatos.push({ y, s, p: p + giro, nota: menor + suma / 5 + resalta })
      }
    }
  }
  candidatos.sort((a, b) => b.nota - a.nota)
  const lista = []
  for (const c of candidatos) {
    if (lista.length && Math.abs(c.s - lista[0].s) > lista[0].s * 0.08) continue
    if (lista.some((o) => c.y < o.y + 5.5 * o.s && o.y < c.y + 5.5 * c.s)) continue
    lista.push(c)
  }
  return lista.sort((a, b) => a.y - b.y)
}

export function preparar(cv, gris) {
  const factor = Math.max(1, Math.min(5, 2000 / gris.w))
  const g = factor > 1.05 ? cv.escalar(gris, factor) : gris
  const p = inclinacion(g, Math.round(g.w * 0.2), Math.round(g.w * 0.8))
  return { g, p, pentagramas: buscarPentagramas(g, p) }
}

const S = 24
const entre = (v, a, b) => v > a && v < b
const plantillas = PLANTILLAS.map((b) => ({ w: ANCHO, h: ALTO, d: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) }))

// recorta un pentagrama, lo endereza y lo deja con 24 px entre líneas
function franja(cv, g, p, q) {
  const y0 = q.y - 4.5 * q.s, alto = Math.round(13 * q.s)
  const d = new Uint8Array(g.w * alto).fill(255)
  for (let x = 0; x < g.w; x++) {
    const dy = p * (x - g.w / 2)
    for (let y = 0; y < alto; y++) {
      const v = y0 + y + dy, a = Math.floor(v)
      if (a >= 0 && a + 1 < g.h) d[y * g.w + x] = g.d[a * g.w + x] * (1 - (v - a)) + g.d[(a + 1) * g.w + x] * (v - a)
    }
  }
  return cv.escalar({ w: g.w, h: alto, d }, S / q.s)
}

function grupos(indices, hueco = 1) {
  const g = []
  for (const i of indices) {
    if (g.length && i - g.at(-1).at(-1) <= hueco) g.at(-1).push(i)
    else g.push([i])
  }
  return g
}

// dónde quedaron exactamente las cinco líneas en un tramo de la franja
function lineasEn(bw, x0, x1) {
  let mejor = null
  for (let y = 3.6 * S; y <= 5.4 * S; y++) {
    for (let s = S - 1.5; s <= S + 1.5; s += 0.25) {
      let v = 0
      for (let i = 0; i < 5; i++) {
        const yy = Math.round(y + i * s)
        for (let x = x0; x < x1; x += 2) if (bw.d[yy * bw.w + x]) v++
      }
      if (!mejor || v > mejor.v) mejor = { v, y, s }
    }
  }
  return mejor
}

function leerPentagrama(cv, img, saltar) {
  const W = img.w, H = img.h
  // si las líneas vienen muy claras se sube el corte
  const otsu = cv.umbral(img)
  const cortar = (u) => ({ w: W, h: H, d: img.d.map((v) => (v <= u ? 255 : 0)) })
  let bw = cortar(otsu + (255 - otsu) * 0.08)
  if (lineasEn(bw, Math.round(W * 0.2), Math.round(W * 0.8)).v < 5 * 0.3 * W * 0.85) bw = cortar(otsu + (255 - otsu) * 0.3)
  // la línea puede ondularse con la curva de la hoja: se ajusta por tramos
  const tramos = [0, 1, 2, 3].map((k) => lineasEn(bw, Math.round(W * k / 4), Math.round(W * (k + 1) / 4)))
  const general = lineasEn(bw, Math.round(W * 0.2), Math.round(W * 0.8))
  const en = (x) => {
    const t = tramos[Math.min(3, Math.floor((x / W) * 4))]
    return Math.abs(t.y - general.y) < S * 0.6 ? t : general
  }
  const tinta = (x, y) => (x >= 0 && x < W && y >= 0 && y < H && bw.d[(y | 0) * W + (x | 0)] ? 1 : 0)
  let ini = 0
  while (ini < W / 2) {
    const l = en(ini)
    if ([1, 2, 3].filter((i) => tinta(ini, l.y + i * l.s) || tinta(ini, l.y + i * l.s - 2) || tinta(ini, l.y + i * l.s + 2)).length === 3 && tinta(ini + 2 * S, l.y + 2 * l.s) >= 0) break
    ini++
  }
  let fin = W - 1
  const conLineas = (x) => { const l = en(x); return [0, 1, 2, 3, 4].filter((i) => [-2, 0, 2].some((d) => tinta(x, l.y + i * l.s + d))).length >= 4 }
  while (fin > W / 2 && !(conLineas(fin) && conLineas(fin - S))) fin--

  // grosor de las líneas en esta foto
  const grosores = []
  for (let x = 0; x < W; x += 3) {
    const l = en(x)
    for (let i = 0; i < 5; i++) {
      let c = Math.round(l.y + i * l.s)
      if (!tinta(x, c)) c = tinta(x, c - 2) ? c - 2 : c + 2
      if (!tinta(x, c)) continue
      let a = c, b = c
      while (tinta(x, a - 1) && c - a < 12) a--
      while (tinta(x, b + 1) && b - c < 12) b++
      grosores.push(b - a + 1)
    }
  }
  const t = Math.min(8, grosores.length ? mediana(grosores) : 4)

  // sin líneas: se borra lo delgado que está sobre ellas
  const sin = { w: W, h: H, d: bw.d.slice() }
  for (let x = 0; x < W; x++) {
    const l = en(x)
    for (let i = -2; i < 7; i++) {
      const c = Math.round(l.y + i * l.s)
      let y = c - 5
      while (y <= c + 5) {
        if (!tinta(x, y)) { y++; continue }
        let b = y
        while (tinta(x, b + 1) && b - y < 14) b++
        if (b - y + 1 <= t + 2) for (let yy = y; yy <= b; yy++) sin.d[yy * W + x] = 0
        y = b + 1
      }
    }
  }

  // barras que unen corcheas: trazos largos y acostados; se apartan antes de buscar cabezas
  const vigas = new Uint8Array(W * H)
  const largas = cv.abrir(sin, Math.round(1.6 * S) | 1, Math.round(0.22 * S) | 1)
  for (const c of cv.manchas(largas)) {
    if (c.w < 2.4 * S) continue
    for (let y = c.y - 3; y < c.y + c.h + 3; y++) for (let x = c.x - 2; x < c.x + c.w + 2; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue
      const i = y * W + x
      if (largas.d[i] || largas.d[i - W * 3] || largas.d[i + W * 3]) { if (sin.d[i]) vigas[i] = 1; sin.d[i] = 0 }
    }
  }

  // barras de compás: llenan justo el pentagrama y no siguen ni arriba ni abajo
  const columnas = []
  for (let x = ini + 3 * S; x <= Math.min(W - 1, fin + 6); x++) {
    const l = en(x)
    let n = 0, fuera = 0
    for (let y = Math.round(l.y); y <= l.y + 4 * l.s; y++) if (tinta(x, y) || tinta(x - 1, y) || tinta(x + 1, y)) n++
    for (let y = Math.round(l.y - 0.9 * S); y < l.y - 0.25 * S; y++) fuera += tinta(x, y)
    for (let y = Math.round(l.y + 4 * l.s + 0.25 * S); y < l.y + 4 * l.s + 0.9 * S; y++) fuera += tinta(x, y)
    if (n > 4 * l.s * 0.93 && fuera < S * 0.3) columnas.push(x)
  }
  const lleno = (x0, x1, y0, y1) => {
    let n = 0, t = 0
    for (let x = Math.round(x0); x < x1; x++) for (let y = Math.round(y0); y < y1; y++) { t += tinta(x, y); n++ }
    return t / n
  }
  const barras = grupos(columnas, 0.5 * S).map((gr) => ({ x0: gr[0], x1: gr.at(-1) })).filter(({ x0, x1 }) => {
    const l = en(x0)
    if (x1 - x0 > S) return false
    // junto a una barra no hay cabezas pegadas: junto a una plica sí
    for (let i = 0; i < 8; i++) {
      const y = l.y + i * l.s / 2
      for (const [a, b] of [[x0 - 0.75 * S, x0 - 0.2 * S], [x1 + 0.2 * S, x1 + 0.75 * S]]) {
        if (lleno(a, b, y - 0.28 * S, y + 0.28 * S) > 0.75) return false
      }
    }
    return true
  })

  const desde = ini + saltar * S
  const paso = (x, cy) => { const l = en(x); return Math.round((l.y + 4 * l.s - cy) / (l.s / 2)) }
  let cab = []
  // dos pasadas: la segunda rellena el hueco de las blancas apiladas, que salen partidas
  const pasada = (img, alto) => {
    for (const c of cv.manchas(cv.abrir(img, Math.round(0.8 * S) | 1, Math.round(0.65 * S) | 1, true))) {
      if (c.cx < desde || c.cx > fin || !(entre(c.w, 1.1 * S, 2.3 * S) && entre(c.h, alto * S, 3.6 * S))) continue
      if (cab.some((o) => Math.abs(o.cx - c.cx) < 1.1 * S && entre(o.cy, c.y - 0.5 * S, c.y + c.h + 0.5 * S))) continue
      const k = Math.max(1, Math.round(c.h / (1.05 * S)))
      for (let i = 0; i < k; i++) cab.push({ cx: c.cx, w: c.w, cy: k === 1 ? c.cy : c.y + (c.h * (i + 0.5)) / k, hueca: false })
    }
  }
  pasada(sin, 0.5)
  pasada(cv.cerrar(sin, 7, 7), 1.6)
  const mapa = new Float32Array(W * H)
  for (const q of plantillas) {
    const r = cv.comparar(img, q)
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const i = (y + (ALTO >> 1)) * W + x + (ANCHO >> 1)
      if (r.d[y * r.w + x] > mapa[i]) mapa[i] = r.d[y * r.w + x]
    }
  }
  const candidatos = []
  for (let i = 0; i < mapa.length; i++) if (mapa[i] >= 0.62 && i % W >= desde && i % W <= fin) candidatos.push([mapa[i], i % W, Math.floor(i / W)])
  candidatos.sort((a, b) => b[0] - a[0])
  for (const [, x, y] of candidatos) {
    // una cabeza hueca tiene el centro claro
    if (lleno(x - 3, x + 4, y - 2, y + 3) > 0.6) continue
    if (cab.some((c) => Math.abs(c.cx - x) < 1.1 * S && Math.abs(c.cy - y) < 0.7 * S)) continue
    cab.push({ cx: x, w: 1.3 * S, cy: y, hueca: true })
  }
  cab = cab.filter((c) => {
    const p = paso(c.cx, c.cy)
    return p >= -4 && p <= 12 && !barras.some((b) => c.cx > b.x0 - 0.4 * S && c.cx < b.x1 + 0.4 * S)
  })

  // lo que queda arriba y a la derecha de una cabeza es el corchete o la punta de la barra, no otra nota
  cab = cab.filter((c) => !cab.some((o) => entre(o.cy - c.cy, 1.6 * S, 4.8 * S) && entre(c.cx - o.cx, 0.3 * S, 2 * S)))

  // una blanca sin plica fuera del pentagrama es letra del texto
  cab = cab.filter((c) => !c.hueca || entre(paso(c.cx, c.cy), -3, 11))

  // columnas de notas que suenan juntas; la melodía es la de más arriba
  cab.sort((a, b) => a.cx - b.cx)
  const cols = []
  for (const c of cab) {
    const u = cols.at(-1)
    if (u && c.cx - u[0].cx < 1.15 * S) u.push(c)
    else cols.push([c])
  }

  const notas = cols.map((col) => {
    const alta = col.reduce((a, b) => (b.cy < a.cy ? b : a))
    const baja = col.reduce((a, b) => (b.cy > a.cy ? b : a))
    // plica: la columna con el trazo vertical más largo junto a las cabezas
    let plica = null
    for (let x = Math.round(alta.cx - alta.w / 2 - 5); x <= alta.cx + alta.w / 2 + 5; x++) {
      const hay = (y) => tinta(x, y) || tinta(x - 1, y) || tinta(x + 1, y)
      let a = Math.round(alta.cy), b = Math.round(baja.cy), hueco = 0
      for (let y = a; y > alta.cy - 4.5 * S && hueco < 4; y--) if (hay(y)) { a = y; hueco = 0 } else hueco++
      hueco = 0
      for (let y = b; y < baja.cy + 4.5 * S && hueco < 4; y++) if (hay(y)) { b = y; hueco = 0 } else hueco++
      const sobra = Math.max(alta.cy - a, b - baja.cy)
      if (sobra > 1.9 * S && (!plica || sobra > plica.sobra)) plica = { x, a, b, sobra, sube: alta.cy - a > b - baja.cy }
    }
    // ¿la punta de la plica llega a una barra de unión?
    let barra = false
    if (plica && !alta.hueca) {
      const punta = plica.sube ? plica.a : plica.b
      for (let y = Math.round(punta - 0.9 * S); y <= punta + 0.9 * S && !barra; y++) for (let x = plica.x - 5; x <= plica.x + 5; x++) if (vigas[y * W + x]) { barra = true; break }
    }
    // corchetes: cuánta tinta hay a la derecha de la plica, cerca de su punta
    let ancho = 0
    if (plica && !alta.hueca) {
      const punta = plica.sube ? plica.a : plica.b, sg = plica.sube ? 1 : -1, cabeza = plica.sube ? alta.cy : baja.cy
      let n = 0
      for (let k = 0; k < 2.4 * S; k++) {
        const y = Math.round(punta + sg * k)
        if (Math.abs(y - cabeza) < 0.65 * S) break
        const l = en(plica.x), d = ((y - l.y) % l.s + l.s) % l.s
        if (Math.min(d, l.s - d) <= t / 2 + 1 && y > l.y - S && y < l.y + 4 * l.s + S) continue
        for (let x = Math.round(plica.x + 0.25 * S); x < plica.x + 0.8 * S; x++) n += tinta(x, y)
      }
      ancho = n / (S * S)
    }
    // puntillo: mancha pequeña y redonda a la derecha
    const der = Math.max(...col.map((c) => c.cx + c.w / 2))
    const x0 = Math.round(der + 0.1 * S), y0 = Math.round(alta.cy - 0.8 * S)
    const parche = { w: Math.round(1.1 * S), h: Math.round(1.25 * S), d: null }
    parche.d = new Uint8Array(parche.w * parche.h)
    for (let y = 0; y < parche.h; y++) for (let x = 0; x < parche.w; x++) parche.d[y * parche.w + x] = tinta(x + x0, y + y0) && sin.d[(y + y0) * W + x + x0] ? 255 : 0
    const punto = cv.manchas(parche).some((m) => entre(m.w, 0.16 * S, 0.55 * S) && entre(m.h, 0.16 * S, 0.55 * S) && m.a / (m.w * m.h) > 0.6 && m.x > 0 && m.x + m.w < parche.w)
    // claro en el centro de la cabeza: las blancas lo tienen
    const claros = col.map((c) => {
      let n = 0, total = 0
      for (let y = Math.round(c.cy - 0.22 * S); y <= c.cy + 0.22 * S; y++) for (let x = Math.round(c.cx - 0.3 * S); x <= c.cx + 0.3 * S; x++) { total++; n += img.d[y * W + x] / 255 }
      return n / total
    })
    return { claro: Math.max(...claros), x: alta.cx, cy: alta.cy, g: 30 + paso(alta.cx, alta.cy), hueca: alta.hueca, plica: !!plica, ancho, barra, punto }
  })
  return { notas, barras, fin, ini, desde, y: general.y, s: general.s }
}

// Duraciones en semicorcheas: se elige la combinación que mejor explica lo visto y suma 4 tiempos
function opciones(n) {
  if (n.hueca) return [[8, n.punto ? 0.8 : 0], [12, n.punto ? 0 : 2], [16, n.plica ? 2.5 : 0], [4, 2]]
  if (n.barra || n.ancho > 0.085) return [[2, n.punto ? 1.2 : 0.5], [3, n.punto ? 0 : 0.4], [1, n.punto ? 2 : 0.7], [4, 2.5]]
  return [[4, n.punto ? 0.8 : 0], [6, n.punto ? 0 : 2], [8, n.claro > 0.32 ? 0.6 : 1.8], [2, 2.5], [3, 3], [1, 3.5], [12, 3]]
}

export function duraciones(notas, total = 16) {
  const corta = (n) => n && !n.hueca && (n.barra || n.ancho > 0.085)
  let estados = new Map([['0:0', { suma: 0, ultima: 0, costo: 0, ds: [] }]])
  notas.forEach((n, i) => {
    const nuevos = new Map()
    for (const e of estados.values()) {
      for (const [d, c] of opciones(n)) {
        let costo = e.costo + c
        // la semicorchea casi siempre sigue a una corchea con puntillo
        if (d === 1 && e.ultima !== 3 && e.ultima !== 1) costo += 1.2
        if (e.ultima === 3 && d !== 1) costo += 1.5
        // de dos cortas seguidas, la que tiene más tinta es la semicorchea
        const ant = notas[i - 1]
        if (d === 1 && e.ultima === 3 && corta(ant) && n.ancho > ant.ancho * 1.25) costo -= 0.5
        if (d === 2 && e.ultima === 2 && corta(ant) && n.ancho > ant.ancho * 1.5 + 0.05) costo += 0.9
        const suma = e.suma + d
        if (suma > total) continue
        const k = `${suma}:${d}`
        if (!nuevos.has(k) || nuevos.get(k).costo > costo) nuevos.set(k, { suma, ultima: d, costo, ds: [...e.ds, d] })
      }
    }
    estados = nuevos
  })
  const completos = [...estados.values()].filter((e) => e.suma === total).sort((a, b) => a.costo - b.costo)
  if (completos.length && completos[0].costo < 2 + notas.length * 1.2) {
    return { ds: completos[0].ds, dudoso: completos[0].costo > 2.5 }
  }
  return { ds: notas.map((n) => opciones(n).reduce((a, b) => (b[1] < a[1] ? b : a))[0]), dudoso: true }
}

const LETRAS = 'CDEFGAB'
const altura = (g) => {
  const o = Math.floor(g / 7), l = LETRAS[((g % 7) + 7) % 7]
  return o >= 5 ? l.toLowerCase() + "'".repeat(o - 5) : l + ','.repeat(4 - o)
}
const TONOS = { '-4': 'Ab', '-3': 'Eb', '-2': 'Bb', '-1': 'F', 0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E' }

// ABC de la melodía y los compases que conviene revisar
export function himnoAAbc(compases, armadura = 0) {
  const malos = []
  const textos = compases.map((notas, i) => {
    const { ds, dudoso } = duraciones(notas)
    if (dudoso) malos.push(i + 1)
    let salida = '', pulso = 0
    notas.forEach((n, k) => {
      const unida = ds[k] < 4 && pulso % 4 !== 0 && ds[k - 1] < 4
      salida += (k && !unida ? ' ' : '') + altura(n.g) + (ds[k] === 1 ? '' : ds[k])
      pulso += ds[k]
    })
    return salida
  })
  let cuerpo = ''
  for (let i = 0; i < textos.length; i += 3) cuerpo += textos.slice(i, i + 3).join(' | ') + ' |\n'
  return { abc: `X:1\nM:4/4\nL:1/16\nQ:1/4=80\nK:${TONOS[armadura] ?? 'C'}\n${cuerpo}`, malos }
}

// Himno: los pentagramas impares son los de la clave de sol
export function leerHimno(cv, gris, armadura = 0, depurar = null) {
  const { g, p, pentagramas } = preparar(cv, gris)
  if (pentagramas.length < 2) throw new Error('No encuentro los pentagramas. Marca solo las líneas y usa una foto más clara.')
  const compases = []
  for (let k = 0; k < pentagramas.length; k += 2) {
    const img = franja(cv, g, p, pentagramas[k])
    const r = leerPentagrama(cv, img, 3.1 + Math.abs(armadura) * 0.9 + (k === 0 ? 3.2 : 0))
    depurar?.(k / 2, img, r)
    let previo = r.desde
    const cortes = r.barras.map((b) => [b.x0, b.x1])
    if (!cortes.length || r.fin - cortes.at(-1)[1] > 2 * S) cortes.push([r.fin + S, r.fin + S])
    for (const [x0, x1] of cortes) {
      const notas = r.notas.filter((n) => n.x >= previo && n.x < x0)
      if (notas.length) compases.push(notas)
      previo = x1
    }
  }
  if (!compases.length) throw new Error('No encuentro notas. Prueba con una imagen más nítida.')
  return compases
}
