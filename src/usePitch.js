import { useEffect, useRef, useState } from 'react'
import { PitchDetector } from 'pitchy'
import { audio } from './audio.js'

const NOTAS = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si']

// Devuelve { nota, pc, cents, hz } mientras el micrófono escucha
export function usePitch(alLeer) {
  const oyente = useRef(alLeer)
  oyente.current = alLeer
  const [dato, setDato] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let stream, frame, source, vivo = true
    const ctx = audio()
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    }).then((s) => {
      if (!vivo) return s.getTracks().forEach((t) => t.stop())
      stream = s
      const an = ctx.createAnalyser()
      an.fftSize = 4096
      source = ctx.createMediaStreamSource(s)
      source.connect(an)
      const det = PitchDetector.forFloat32Array(an.fftSize)
      det.minVolumeDecibels = -40
      const buf = new Float32Array(det.inputLength)
      const loop = () => {
        an.getFloatTimeDomainData(buf)
        const [hz, claridad] = det.findPitch(buf, ctx.sampleRate)
        if (claridad > 0.93 && hz > 60 && hz < 2000) {
          const midi = 69 + 12 * Math.log2(hz / 440), n = Math.round(midi), pc = ((n % 12) + 12) % 12
          setDato({ hz, pc, nota: NOTAS[pc], cents: Math.round((midi - n) * 100), midi })
          oyente.current?.(pc)
        } else oyente.current?.(null)
        frame = requestAnimationFrame(loop)
      }
      loop()
    }).catch(() => setError('No pude usar el micrófono. Dale permiso en el navegador y vuelve a entrar.'))

    return () => {
      vivo = false
      cancelAnimationFrame(frame)
      source?.disconnect()
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return { dato, error }
}
