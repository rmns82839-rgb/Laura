import { useEffect, useRef, useState } from 'react'

// Teclado conectado por cable (USB-MIDI). alPulsar(nota, teclasSostenidas)
export function useCable(activo, alPulsar) {
  const [estado, setEstado] = useState('')
  const [sostenidas, setSostenidas] = useState([])
  const avisar = useRef(alPulsar)
  avisar.current = alPulsar

  useEffect(() => {
    if (!activo) return
    if (!navigator.requestMIDIAccess) {
      setEstado('Este navegador no permite conectar teclados. Usa Chrome en Android o PC.')
      return
    }
    let acceso, vivo = true
    const abajo = new Set()
    const mensaje = ({ data: [tipo, nota, fuerza] }) => {
      const clase = tipo & 0xf0
      if (clase === 0x90 && fuerza > 0) abajo.add(nota)
      else if (clase === 0x80 || clase === 0x90) abajo.delete(nota)
      else return
      setSostenidas([...abajo])
      if (clase === 0x90 && fuerza > 0) avisar.current(nota, [...abajo])
    }
    const enlazar = () => {
      const entradas = [...acceso.inputs.values()].filter((x) => x.state !== 'disconnected')
      entradas.forEach((x) => { x.onmidimessage = mensaje })
      if (!entradas.length) { abajo.clear(); setSostenidas([]) }
      setEstado(entradas.length ? `Conectado: ${entradas[0].name}` : 'Conecta la organeta con el cable.')
    }
    navigator.requestMIDIAccess().then((a) => {
      if (!vivo) return
      acceso = a
      a.onstatechange = enlazar
      enlazar()
    }).catch(() => setEstado('No diste permiso para usar el teclado.'))

    return () => {
      vivo = false
      if (acceso) {
        acceso.onstatechange = null
        acceso.inputs.forEach((x) => { x.onmidimessage = null })
      }
      setSostenidas([])
    }
  }, [activo])

  return { estado, sostenidas }
}
