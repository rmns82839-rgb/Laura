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
