import { useEffect, useRef, useState } from 'react'
import { audio } from './audio.js'
import { suenaAcorde } from './acorde.js'

// Escucha acordes por el micrófono y avisa cuando suena el pedido
export default function OyenteAcorde({ clases, alAcertar }) {
  const [estado, setEstado] = useState('Escuchando el acorde…')
  const actual = useRef({})
  actual.current = { clases, alAcertar }

  useEffect(() => {
    let stream, frame, source, vivo = true
    let veces = 0, libre = true, previo = ''
    const ctx = audio()
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    }).then((s) => {
      if (!vivo) return s.getTracks().forEach((t) => t.stop())
      stream = s
      const an = ctx.createAnalyser()
      an.fftSize = 16384
      an.smoothingTimeConstant = 0.4
      source = ctx.createMediaStreamSource(s)
      source.connect(an)
      const espectro = new Float32Array(an.frequencyBinCount)
      const loop = () => {
        an.getFloatFrequencyData(espectro)
        const pedido = actual.current.clases.join()
        if (pedido !== previo) { previo = pedido; veces = 0; libre = true }
        if (suenaAcorde(espectro, ctx.sampleRate / an.fftSize, actual.current.clases)) {
          // para repetir el mismo acorde hay que soltarlo primero
          if (++veces === 8 && libre) { libre = false; actual.current.alAcertar() }
        } else { veces = 0; libre = true }
        frame = requestAnimationFrame(loop)
      }
      loop()
    }).catch(() => setEstado('No pude usar el micrófono. Dale permiso en el navegador.'))

    return () => {
      vivo = false
      cancelAnimationFrame(frame)
      source?.disconnect()
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return <p className="estado">{estado}</p>
}
