import { useEffect, useRef, useState } from 'react'

const VUELTA = (c) => ((((c + 600) % 1200) + 1200) % 1200) - 600
export const MARGEN = 35 // centésimas de semitono que se aceptan como entonado

// Suaviza la voz para que se vea el avance sin saltos. midi: lo que se canta; meta: semitonos desde Do
// espera: milisegundos en la nota para lograrla. clave: cambia al pasar de nota, aunque se repita
export function useAfinacion(midi, meta, espera = 2000, clave = meta, suavizado = 180) {
  const [estado, setEstado] = useState({ dif: null, rumbo: 0, sostenido: 0 })
  const m = useRef({})

  useEffect(() => { m.current = {}; setEstado({ dif: null, rumbo: 0, sostenido: 0 }) }, [clave])

  useEffect(() => {
    if (midi == null) return
    const r = m.current, ahora = performance.now()
    const crudo = VUELTA((midi - (60 + meta)) * 100)
    const dt = r.antes ? ahora - r.antes : 16
    const nuevo = r.dif == null || dt > 600
    r.dif = nuevo ? crudo : VUELTA(r.dif + VUELTA(crudo - r.dif) * (1 - Math.exp(-dt / suavizado)))
    r.antes = ahora
    // el rumbo compara con la distancia de hace un momento
    if (nuevo || !r.marca) { r.marca = ahora; r.lejos = Math.abs(r.dif); r.rumbo = 0 }
    else if (ahora - r.marca > 350) {
      const cambio = Math.abs(r.dif) - r.lejos
      r.rumbo = cambio < -12 ? 1 : cambio > 12 ? -1 : 0
      r.marca = ahora; r.lejos = Math.abs(r.dif)
    }
    // solo suma mientras de verdad se oye la voz; si se sale, baja poco a poco en vez de borrarse
    const paso = Math.min(dt, 60)
    r.sostenido = Math.abs(r.dif) <= MARGEN ? Math.min(espera, (r.sostenido || 0) + paso)
      : r.sostenido >= espera ? espera : Math.max(0, (r.sostenido || 0) - paso / 2)
    setEstado({ dif: Math.round(r.dif), rumbo: r.rumbo, sostenido: r.sostenido / espera })
  }, [midi, meta, clave])

  return estado
}
