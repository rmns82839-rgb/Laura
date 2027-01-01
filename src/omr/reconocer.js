// Reconocimiento de partituras impresas y derechas: piano en sol y fa, redondas a corcheas.
// Devuelve compases: [{ v: [derecha, izquierda], abre, cierra }]
import { ALTO, ANCHO, PLANTILLAS } from './plantillas.js'

const S = 24 // separación entre líneas después de escalar
const UMBRAL_HUECA = 0.66

const plantillas = PLANTILLAS.map((b) => ({ w: ANCHO, h: ALTO, d: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) }))
const media = (a) => a.reduce((x, y) => x + y, 0) / a.length
const entre = (v, a, b) => v > a && v < b

function grupos(indices, hueco = 1) {
  const g = []
  for (const i of indices) {
    if (g.length && i - g.at(-1).at(-1) <= hueco) g.at(-1).push(i)
    else g.push([i])
  }
  return g
}

const filas = (img, desde, hasta) => {
  const a = Math.max(0, Math.round(desde)), b = Math.min(img.h, Math.round(hasta))
  return { w: img.w, h: b - a, d: img.d.slice(a * img.w, b * img.w) }
}

// proporción de columnas (o píxeles) con tinta dentro de un rectángulo
function caja(img, x0, y0, x1, y1) {
  x0 = Math.max(0, Math.round(x0)); x1 = Math.min(img.w, Math.round(x1))
  y0 = Math.max(0, Math.round(y0)); y1 = Math.min(img.h, Math.round(y1))
  let tinta = 0, columnas = 0
  for (let x = x0; x < x1; x++) {
    let hay = false
    for (let y = y0; y < y1; y++) if (img.d[y * img.w + x]) { tinta++; hay = true }
    if (hay) columnas++
  }
  const area = (x1 - x0) * (y1 - y0)
  return { tinta: area > 0 ? tinta / area : 0, columnas: x1 > x0 ? columnas / (x1 - x0) : 0 }
}

function pentagramas(bw) {
  const cuenta = []
  for (let y = 0; y < bw.h; y++) {
    let n = 0
    for (let x = 0; x < bw.w; x++) if (bw.d[y * bw.w + x]) n++
    if (n > bw.w * 0.45) cuenta.push(y)
  }
  const gs = grupos(cuenta)
  const ys = gs.map(media), lista = []
  for (let i = 0; i + 4 < ys.length;) {
    const d = [1, 2, 3, 4].map((k) => ys[i + k] - ys[i + k - 1])
    if (Math.max(...d) < Math.min(...d) * 1.35) { lista.push(ys.slice(i, i + 5)); i += 5 } else i++
  }
  const grosores = gs.map((g) => g.length).sort((a, b) => a - b)
  return { lista, grosor: grosores[grosores.length >> 1] || 1 }
}

const binarizar = (cv, g) => {
  const u = cv.umbral(g)
  return { w: g.w, h: g.h, d: g.d.map((p) => (p <= u ? 255 : 0)) }
}

// Si la hoja es muy grande se lee un sistema (sol y fa) a la vez, para no llenar la memoria del celular
export function reconocer(cv, gris) {
  const prueba = pentagramas(binarizar(cv, gris)).lista
  if (prueba.length < 2) throw new Error('No encuentro los dos pentagramas. Marca solo las líneas y usa una foto derecha.')
  const sep = media(prueba.map((p) => (p[4] - p[0]) / 4))
  if (sep < 4) throw new Error('La imagen es muy pequeña. Acércate más o marca por partes.')
  if ((gris.w * S * gris.h * S) / sep / sep <= 14e6) return leerHoja(cv, gris, sep, true)

  const compases = []
  for (let k = 0; k + 1 < prueba.length; k += 2) {
    const franja = filas(gris, prueba[k][0] - 4 * sep, prueba[k + 1][4] + 4 * sep)
    try { compases.push(...leerHoja(cv, franja, sep, k === 0).compases) } catch (e) { if (!e.sinNotas) throw e }
  }
  if (!compases.length) throw new Error('No encuentro notas. Prueba con una imagen más nítida.')
  return { compases, s: S }
}

function leerHoja(cv, gris, sep, primera) {
  const binaria = (g) => binarizar(cv, g)
  const g = cv.escalar(gris, S / sep)
  const bw = binaria(g)
  const { lista: P, grosor: t } = pentagramas(bw)
  const s = media(P.map((p) => (p[4] - p[0]) / 4))
  const W = bw.w, H = bw.h

  // sin líneas del pentagrama
  const verticales = cv.abrir(bw, 1, t + 3)
  const sin = { w: W, h: H, d: bw.d.slice() }
  for (const p of P) for (const y of p) {
    for (let yy = Math.max(0, Math.floor(y - t / 2 - 2)); yy < Math.min(H, Math.ceil(y + t / 2 + 2)); yy++) {
      for (let x = 0; x < W; x++) sin.d[yy * W + x] &= verticales.d[yy * W + x]
    }
  }
  const plicas = cv.abrir(bw, 1, Math.round(2.3 * s))

  const sistemas = []
  for (let k = 0; k + 1 < P.length; k += 2) {
    const a = P[k], b = P[k + 1]
    const columnas = (p) => {
      const c = []
      for (let x = 0; x < W; x++) if (caja(bw, x, p[0] + 1, x + 1, p[4]).tinta > 0.97) c.push(x)
      return grupos(c).map((gr) => [gr[0], gr.at(-1)])
    }
    const ga = columnas(a), gb = columnas(b)
    const barras = ga.filter(([x0, x1]) => gb.some(([y0, y1]) => Math.abs((x0 + x1) / 2 - (y0 + y1) / 2) < 0.25 * s))
    let izq = 0
    while (izq < W && caja(bw, izq, a[0] - 1, izq + 1, a[0] + 2).tinta === 0) izq++
    const unidas = []
    for (const [x0, x1] of barras) {
      const u = unidas.at(-1)
      if (u && x0 - u.x1 < 1.1 * s) { u.x1 = x1; u.doble = true } else unidas.push({ x0, x1, doble: x1 - x0 > 0.35 * s })
    }
    sistemas.push({ a, b, unidas, izq })
  }

  const compases = []
  sistemas.forEach((S_, ns) => {
    const ini = S_.izq + 3.7 * s + (primera && ns === 0 ? 2 * s : 0)
    const pent = [S_.a, S_.b].map((p, ip) => {
      let top = Math.max(0, Math.round(p[0] - 4 * s)), bot = Math.min(H, Math.round(p[4] + 4 * s))
      if (ip === 0) bot = Math.min(bot, Math.round((p[4] + S_.b[0]) / 2 + s))
      else top = Math.max(top, Math.round((S_.a[4] + p[0]) / 2 - s))
      const roi = filas(sin, top, bot), orig = filas(bw, top, bot), st = filas(plicas, top, bot)
      for (const { x0, x1 } of S_.unidas) {
        for (let y = 0; y < roi.h; y++) {
          roi.d.fill(0, y * W + Math.max(0, x0 - 2), y * W + Math.min(W, x1 + 3))
          st.d.fill(0, y * W + Math.max(0, x0 - 3), y * W + Math.min(W, x1 + 4))
        }
      }
      const palos = cv.manchas(st).map((c) => ({ px: c.x + c.w / 2, y0: c.y + top, y1: c.y + c.h + top }))
      const plicaDe = (x, w, cy) => {
        let mejor = null
        for (const q of palos) {
          if ((Math.abs(q.px - x) < 0.3 * s || Math.abs(q.px - x - w) < 0.3 * s) && entre(cy, q.y0 - 0.6 * s, q.y1 + 0.6 * s) && q.y1 - q.y0 >= 2.4 * s) {
            if (!mejor || q.y1 - q.y0 > mejor.y1 - mejor.y0) mejor = q
          }
        }
        return mejor
      }
      let cab = []
      // cabezas rellenas
      for (const c of cv.manchas(cv.abrir(roi, Math.round(0.85 * s) | 1, Math.round(0.72 * s) | 1, true))) {
        if (c.cx < ini || !(entre(c.w, 0.85 * s, 1.9 * s) && entre(c.h, 0.6 * s, 2.3 * s))) continue
        const partes = c.h < 1.45 * s ? [c.cy] : [c.y + c.h * 0.25, c.y + c.h * 0.75]
        for (const y of partes) {
          const plica = plicaDe(c.x, c.w, y + top)
          if (plica) cab.push({ x: c.x, w: c.w, cx: c.cx, cy: y + top, hueca: false, plica })
        }
      }
      // cabezas huecas: comparar con las de referencia
      const gr = filas(g, top, bot)
      const mapa = new Float32Array(gr.w * gr.h)
      for (const q of plantillas) {
        const r = cv.comparar(gr, q)
        for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
          const i = (y + (ALTO >> 1)) * gr.w + x + (ANCHO >> 1)
          if (r.d[y * r.w + x] > mapa[i]) mapa[i] = r.d[y * r.w + x]
        }
      }
      const candidatos = []
      for (let i = 0; i < mapa.length; i++) {
        if (mapa[i] >= UMBRAL_HUECA && i % gr.w >= ini) candidatos.push([mapa[i], i % gr.w, Math.floor(i / gr.w)])
      }
      candidatos.sort((a, b) => b[0] - a[0])
      const vistos = []
      for (const [, mx, my] of candidatos) {
        if (vistos.some(([x, y]) => Math.abs(x - mx) <= 22 && Math.abs(y - my) <= 14)) continue
        vistos.push([mx, my])
        const Y = my + top
        if (!entre(Y, p[0] - 3.4 * s, p[4] + 3.4 * s)) continue
        const adicional = (yl) => caja(bw, mx - 0.75 * s, yl - 3, mx + 0.75 * s, yl + 4).columnas > 0.85
        if (Y > p[4] + 0.8 * s && !adicional(p[4] + s)) continue
        if (Y < p[0] - 0.8 * s && !adicional(p[0] - s)) continue
        if (cab.some((c) => Math.abs(c.cx - mx) < 0.9 * s && Math.abs(c.cy - Y) < 0.6 * s)) continue
        if (cab.some((c) => !c.hueca && entre(mx, c.plica.px - 0.3 * s, c.plica.px + 1.3 * s) && entre(Y, c.plica.y0 - 0.3 * s, c.plica.y1 + 0.3 * s) && Math.abs(Y - c.cy) > 1.1 * s)) continue
        const w = 1.3 * s, x = mx - w / 2
        cab.push({ x, w, cx: mx, cy: Y, hueca: true, plica: plicaDe(x, w, Y) || plicaDe(x - 0.25 * s, w + 0.5 * s, Y) })
      }
      // en una plica solo hay notas en un extremo: lo otro es el corchete grueso
      const grosorEn = (c) => {
        const x = Math.round(c.cx), ys = []
        for (let y = 0; y < orig.h; y++) if (orig.d[y * W + x]) ys.push(y)
        return Math.max(0, ...grupos(ys).filter((q) => Math.abs(media(q) + top - c.cy) < 0.8 * s).map((q) => q.length))
      }
      for (const a of cab.filter((c) => !c.hueca)) for (const b of cab.filter((c) => !c.hueca)) {
        if (a !== b && cab.includes(a) && cab.includes(b) && Math.abs(a.plica.px - b.plica.px) < 0.35 * s && Math.abs(a.cy - b.cy) > 2.2 * s) {
          const sobra = grosorEn(a) <= grosorEn(b) ? a : b
          cab = cab.filter((c) => c !== sobra)
        }
      }

      const notas = cab.map((c) => {
        let d = 1
        if (c.hueca) d = c.plica ? 2 : 4
        else {
          const { px, y0, y1 } = c.plica
          const [punta, sg] = Math.abs(y1 - c.cy) < Math.abs(y0 - c.cy) ? [y0, 1] : [y1, -1]
          const ys = [punta + sg * 0.1 * s, punta + sg * 1.7 * s].sort((a, b) => a - b)
          if ([[px + 0.3 * s, px + 0.9 * s], [px - 0.9 * s, px - 0.3 * s]].some(([xa, xb]) => caja(sin, xa, ys[0], xb, ys[1]).tinta > 0.12)) d = 0.5
        }
        const paso = Math.round((p[4] - c.cy) / (s / 2))
        return { x: c.cx, der: c.x + c.w, cy: c.cy, d, g: (ip === 0 ? 30 : 18) + paso, r: false, p: false }
      })

      // silencios
      for (const c of cv.manchas(cv.cerrar(roi, 3, t + 5))) {
        const Y = c.y + top, yc = c.cy + top
        if (c.cx < ini || !entre(yc, p[0], p[4])) continue
        if (notas.some((n) => Math.abs(n.x - c.cx) < 1.1 * s && Math.abs(n.cy - yc) < 3.8 * s)) continue
        if (cab.some((n) => n.plica && entre(n.plica.px, c.x - 3, c.x + c.w + 3) && n.plica.y0 < Y + c.h && Y < n.plica.y1)) continue
        let d = null
        if (entre(c.w, 0.9 * s, 1.9 * s) && entre(c.h, 0.25 * s, 0.8 * s) && c.a / (c.w * c.h) > 0.75) d = yc < (p[1] + p[2]) / 2 ? 4 : 2
        else if (entre(c.h, 2.55 * s, 3.5 * s) && entre(c.w, 0.6 * s, 1.5 * s)) d = 1
        else if (entre(c.h, 1.3 * s, 2.56 * s) && entre(c.w, 0.6 * s, 1.6 * s)) d = 0.5
        if (d) notas.push({ x: c.cx, der: c.x + c.w, cy: d <= 1 ? yc : p[2], d, g: null, r: true, p: false })
      }

      // puntillos: manchas redondas entre líneas, a la derecha
      const sinl = { w: W, h: orig.h, d: orig.d.slice() }
      for (const y of p) sinl.d.fill(0, Math.max(0, Math.round(y - top - t / 2 - 1)) * W, Math.min(orig.h, Math.round(y - top + t / 2 + 2)) * W)
      for (const c of cv.manchas(sinl)) {
        if (!(entre(c.w, 0.16 * s, 0.6 * s) && entre(c.h, 0.16 * s, 0.6 * s) && c.a / (c.w * c.h) > 0.62 && entre(c.w / c.h, 0.65, 1.7))) continue
        if (S_.unidas.some(({ x0, x1 }) => Math.abs(c.cx - (x0 + x1) / 2) < 1.3 * s)) continue
        for (const n of notas) {
          if (n.d === 0.5) continue // sin semicorcheas no hay corchea con puntillo
          const ref = n.r ? p[2] - 0.5 * s : n.cy
          if (entre(c.x - n.der, -0.05 * s, 1.2 * s) && Math.abs(c.cy + top - ref) < (n.r ? 1.3 * s : 0.75 * s)) n.p = true
        }
      }

      // ligaduras: un arco continuo entre dos notas iguales seguidas
      notas.sort((a, b) => a.x - b.x)
      const lineas = p.map((y) => [y - t / 2 - 1, y + t / 2 + 1])
      const arco = (a, b) => [[-1.8, -0.35], [0.35, 1.8]].some(([de, hasta]) => {
        const x0 = Math.round(a.x + 0.7 * s), x1 = Math.round(b.x - 0.7 * s)
        if (x1 - x0 < s) return false
        let con = 0
        for (let x = x0; x < x1; x++) {
          for (let y = Math.round(a.cy + de * s); y < a.cy + hasta * s; y++) {
            if (y >= 0 && y < H && bw.d[y * W + x] && !lineas.some(([u, v]) => y >= u && y <= v)) { con++; break }
          }
        }
        return con / (x1 - x0) > 0.8
      })
      notas.forEach((n, i) => {
        const m = notas[i + 1]
        if (!n.r && m && !m.r && m.g === n.g && arco(n, m)) n.liga = true
      })
      return notas
    })

    // puntos de repetición junto a una barra doble
    const puntos = [S_.a, S_.b].flatMap((p) => {
      const top = Math.round(p[1]), parte = filas(bw, p[1], p[3])
      for (const y of p) parte.d.fill(0, Math.max(0, Math.round(y - top - t / 2 - 1)) * W, Math.max(0, Math.min(parte.h, Math.round(y - top + t / 2 + 2))) * W)
      return cv.manchas(parte).filter((c) => entre(c.w, 0.2 * s, 0.7 * s) && entre(c.h, 0.2 * s, 0.7 * s) && c.a / (c.w * c.h) > 0.6).map((c) => c.cx)
    })
    const marcas = S_.unidas.map((u) => ({
      ...u,
      empieza: u.doble && puntos.filter((x) => entre(x - u.x1, 0, 1.4 * s)).length >= 2,
      termina: u.doble && puntos.filter((x) => entre(u.x0 - x, 0, 1.4 * s)).length >= 2,
    }))
    let previo = ini, abre = marcas.some((m) => m.x0 <= ini + 2 * s && m.empieza)
    for (const m of marcas.filter((q) => q.x1 > ini)) {
      const v = pent.map((notas) => notas.filter((n) => n.x >= previo && n.x < m.x0))
      if (v[0].length || v[1].length) { compases.push({ v, abre, cierra: m.termina }); abre = false }
      abre = abre || m.empieza
      previo = m.x1
    }
  })
  if (!compases.length) throw Object.assign(new Error('No encuentro notas. Prueba con una imagen más nítida.'), { sinNotas: true })
  return { compases, s }
}
