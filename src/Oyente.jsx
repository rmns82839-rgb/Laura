import { useRef } from 'react'
import { usePitch } from './usePitch.js'

// Escucha la organeta por el micrófono: una nota a la vez
export default function Oyente({ alOir }) {
  const avisar = useRef(alOir)
  avisar.current = alOir
  const memoria = useRef({ pc: null, veces: 0, silencio: 0, enviada: null })
  const { dato, error } = usePitch((pc) => {
    const m = memoria.current
    if (pc === null) {
      // tras un silencio, la misma nota vuelve a contar
      if (++m.silencio > 6) { m.enviada = null; m.veces = 0 }
      return
    }
    m.silencio = 0
    m.veces = pc === m.pc ? m.veces + 1 : 1
    m.pc = pc
    if (m.veces === 5 && pc !== m.enviada) {
      m.enviada = pc
      avisar.current(pc)
    }
  })
  return <p className="estado">{error || `Escuchando: ${dato?.nota ?? '—'}`}</p>
}
