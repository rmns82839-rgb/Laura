// Puente mínimo con OpenCV.js: entra y sale { w, h, d: Uint8Array }
export function crearCv(cv) {
  const mat = (img) => { const m = new cv.Mat(img.h, img.w, cv.CV_8UC1); m.data.set(img.d); return m }
  const img = (m) => ({ w: m.cols, h: m.rows, d: new Uint8Array(m.data) })
  const usar = (entradas, f) => {
    const ms = entradas.map(mat), salida = new cv.Mat()
    try { return f(ms, salida) } finally { ms.forEach((m) => m.delete()); salida.delete() }
  }
  const morfologia = (a, op, ancho, alto, elipse) => usar([a], ([m], s) => {
    const k = cv.getStructuringElement(elipse ? cv.MORPH_ELLIPSE : cv.MORPH_RECT, new cv.Size(ancho, alto))
    cv.morphologyEx(m, s, op, k)
    k.delete()
    return img(s)
  })
  return {
    umbral: (a) => usar([a], ([m], s) => cv.threshold(m, s, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU)),
    escalar: (a, f) => usar([a], ([m], s) => {
      cv.resize(m, s, new cv.Size(Math.round(a.w * f), Math.round(a.h * f)), 0, 0, cv.INTER_CUBIC)
      return img(s)
    }),
    abrir: (a, ancho, alto, elipse) => morfologia(a, cv.MORPH_OPEN, ancho, alto, elipse),
    cerrar: (a, ancho, alto) => morfologia(a, cv.MORPH_CLOSE, ancho, alto),
    manchas: (a) => usar([a], ([m], etiquetas) => {
      const st = new cv.Mat(), cen = new cv.Mat()
      const n = cv.connectedComponentsWithStats(m, etiquetas, st, cen)
      const lista = []
      for (let i = 1; i < n; i++) {
        const f = (c) => st.intAt(i, c)
        lista.push({ x: f(0), y: f(1), w: f(2), h: f(3), a: f(4), cx: cen.doubleAt(i, 0), cy: cen.doubleAt(i, 1) })
      }
      st.delete(); cen.delete()
      return lista
    }),
    comparar: (a, plantilla) => usar([a, plantilla], ([m, t], s) => {
      cv.matchTemplate(m, t, s, cv.TM_CCOEFF_NORMED)
      return { w: s.cols, h: s.rows, d: new Float32Array(s.data32F) }
    }),
  }
}
