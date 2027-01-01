import { croma, estimarPulso, melodia } from './analisis.js'

onmessage = ({ data: { muestras, sr, banda } }) => {
  const avance = (de, a) => (p) => postMessage({ avance: de + (a - de) * p })
  // con acompañamiento, la melodía se busca en el audio filtrado
  const notas = melodia(muestras, sr, avance(0, 0.7))
  const oido = banda ? croma(banda, sr, avance(0.7, 1)) : null
  postMessage({ listo: { notas, oido, pulso: estimarPulso(notas) } })
}
