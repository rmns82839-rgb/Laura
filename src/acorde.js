// ¿Suena el acorde pedido? espectro en dB, clases = notas esperadas (0 = Do)
export function suenaAcorde(espectro, paso, clases) {
  const croma = new Array(12).fill(0)
  const desde = Math.ceil(60 / paso), hasta = Math.floor(2100 / paso)
  let max = -Infinity
  for (let i = desde; i <= hasta; i++) max = Math.max(max, espectro[i])
  if (max < -60) return false // silencio
  for (let i = desde; i <= hasta; i++) {
    const a = espectro[i - 1], b = espectro[i], c = espectro[i + 1]
    if (b < max - 30 || b < a || b < c) continue // solo los picos fuertes
    const ajuste = (0.5 * (a - c)) / (a - 2 * b + c || 1)
    const midi = 69 + 12 * Math.log2(((i + ajuste) * paso) / 440)
    croma[((Math.round(midi) % 12) + 12) % 12] += 10 ** (b / 20)
  }
  const total = croma.reduce((s, x) => s + x, 0), tope = Math.max(...croma)
  const propias = clases.reduce((s, k) => s + croma[k], 0)
  return clases.every((k) => croma[k] > tope * 0.18) && propias > total * 0.65
}

// ¿Qué teclas están sonando? Devuelve números MIDI, los que sean.
// Cada nota trae armónicos (2×, 3×…): un pico que es armónico de una nota más
// grave no cuenta como tecla, salvo que suene bastante más fuerte que ella.
export function notasQueSuenan(espectro, paso) {
  const desde = Math.ceil(62 / paso), hasta = Math.floor(2100 / paso)
  let max = -Infinity
  for (let i = desde; i <= hasta; i++) max = Math.max(max, espectro[i])
  if (max < -60) return [] // silencio
  const notas = [], picos = [] // picos: todos, para reconocer armónicos de armónicos
  for (let i = desde; i <= hasta && notas.length < 8; i++) {
    const a = espectro[i - 1], b = espectro[i], c = espectro[i + 1]
    if (b < max - 24 || b < a || b < c) continue // solo los picos fuertes
    // y que sobresalgan de lo que hay alrededor (si no, es ruido)
    let piso = 0
    for (let k = -12; k <= 12; k++) piso += espectro[Math.max(0, i + k)]
    if (b - piso / 25 < 12) continue
    const ajuste = (0.5 * (a - c)) / (a - 2 * b + c || 1)
    const hz = (i + ajuste) * paso, fuerza = 10 ** (b / 20)
    const armonico = picos.some((n) => {
      const veces = Math.round(hz / n.hz)
      return veces >= 2 && veces <= 8 && Math.abs(12 * Math.log2(hz / (n.hz * veces))) < 0.4 && fuerza < n.fuerza * (veces === 2 ? 1.2 : 0.8)
    })
    const midi = Math.round(69 + 12 * Math.log2(hz / 440))
    picos.push({ hz, fuerza })
    if (!armonico && !notas.some((n) => n.midi === midi)) notas.push({ hz, fuerza, midi })
  }
  return notas.map((n) => n.midi)
}
