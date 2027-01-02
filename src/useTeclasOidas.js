import { useEffect, useState } from 'react'
import { audio } from './audio.js'
import { notasQueSuenan } from './acorde.js'

// Notas (MIDI) que el micrófono oye en este momento, para pintarlas en el piano
export function useTeclasOidas(activo) {
  const [teclas, setTeclas] = useState([])

  useEffect(() => {
    if (!activo) return
    let stream, frame, source, vivo = true, antes = ''
    const seguidas = new Map(), ultima = new Map()
    const ctx = audio()
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    }).then((s) => {
      if (!vivo) return s.getTracks().forEach((t) => t.stop())
      stream = s
      const an = ctx.createAnalyser()
      an.fftSize = 16384
      an.smoothingTimeConstant = 0.3
      source = ctx.createMediaStreamSource(s)
      source.connect(an)
      const espectro = new Float32Array(an.frequencyBinCount)
      const loop = () => {
        an.getFloatFrequencyData(espectro)
        const ahora = performance.now()
        const oidas = notasQueSuenan(espectro, ctx.sampleRate / an.fftSize)
        for (const n of seguidas.keys()) if (!oidas.includes(n)) seguidas.delete(n)
        for (const n of oidas) {
          seguidas.set(n, (seguidas.get(n) ?? 0) + 1)
          if (seguidas.get(n) >= 4) ultima.set(n, ahora) // no pinta ruidos sueltos
        }
        // se queda pintada un momento para que no parpadee
        for (const [n, t] of ultima) if (ahora - t > 180) ultima.delete(n)
        const lista = [...ultima.keys()].sort((a, b) => a - b)
        if (lista.join() !== antes) { antes = lista.join(); setTeclas(lista) }
        frame = requestAnimationFrame(loop)
      }
      loop()
    }).catch(() => {}) // el aviso lo muestra el oyente de la canción

    return () => {
      vivo = false
      cancelAnimationFrame(frame)
      source?.disconnect()
      stream?.getTracks().forEach((t) => t.stop())
      setTeclas([])
    }
  }, [activo])

  return teclas
}
