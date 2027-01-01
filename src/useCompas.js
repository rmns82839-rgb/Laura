import { useEffect, useRef, useState } from 'react'
import { audio, golpe, sostener } from './audio.js'

// Toca los pasos a tiempo, siguiendo el reloj de audio para no atrasarse
export function useCompas({ activo, pasos, desde, pulso, compas, metronomo, alPaso, alFin }) {
  const [cuenta, setCuenta] = useState(0)
  const actual = useRef({})
  actual.current = { pasos, pulso, compas, metronomo, alPaso, alFin }

  useEffect(() => {
    if (!activo) return
    const c = audio()
    let i = desde, golpes = 0, corta
    const entrada = actual.current.metronomo ? actual.current.compas : 0
    let proximoGolpe = c.currentTime + 0.1
    let proximaNota = proximoGolpe + (entrada * 60) / actual.current.pulso

    const reloj = setInterval(() => {
      const a = actual.current, tiempo = 60 / a.pulso, ahora = c.currentTime
      if (ahora + 0.05 >= proximoGolpe) {
        if (a.metronomo) golpe(proximoGolpe, golpes % a.compas === 0)
        setCuenta(golpes < entrada ? golpes + 1 : 0)
        golpes += 1
        proximoGolpe += tiempo
      }
      if (ahora >= proximaNota) {
        if (i >= a.pasos.length) return a.alFin()
        const p = a.pasos[i]
        const dura = (p.d || 1) * tiempo
        corta = p.k.map((k) => sostener(k, (p.s ?? (p.d || 1) * 0.92) * tiempo))
        a.alPaso(i)
        proximaNota += dura
        i += 1
      }
    }, 15)

    return () => { clearInterval(reloj); corta?.forEach((f) => f()); setCuenta(0) }
  }, [activo])

  return cuenta
}
