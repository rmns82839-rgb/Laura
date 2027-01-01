import { useEffect, useState } from 'react'

// Estado compartido de la organeta real, para que todos los pianos de la app se enteren
let acceso, pidiendo
let manual = localStorage.getItem('organeta') === '1' // conectada por audio o a la mano
const abajo = new Set()
const oyentes = new Set()
const pulsadores = new Set()
const avisar = () => oyentes.forEach((f) => f())

const mensaje = ({ data: [tipo, nota, fuerza] }) => {
  const clase = tipo & 0xf0
  if (clase === 0x90 && fuerza > 0) { abajo.add(nota); pulsadores.forEach((f) => f(nota)) }
  else if (clase === 0x80 || clase === 0x90) abajo.delete(nota)
  else return
  avisar()
}
const entradas = () => [...(acceso?.inputs.values() ?? [])].filter((x) => x.state !== 'disconnected')
const enlazar = () => {
  entradas().forEach((x) => { x.addEventListener('midimessage', mensaje); x.open() })
  if (!entradas().length) abajo.clear()
  avisar()
}

export function conectar() {
  if (!navigator.requestMIDIAccess || pidiendo) return
  pidiendo = navigator.requestMIDIAccess().then((a) => {
    acceso = a
    a.addEventListener('statechange', enlazar)
    enlazar()
  }).catch(() => { pidiendo = null })
}

// si ya se dio permiso antes, se detecta sola al enchufarla
navigator.permissions?.query({ name: 'midi' }).then((p) => p.state === 'granted' && conectar()).catch(() => {})

export function cambiarManual(v) {
  manual = v
  localStorage.setItem('organeta', v ? '1' : '0')
  if (v) conectar()
  avisar()
}

// alPulsar(nota MIDI) se llama con cada tecla hundida en la organeta
export function useOrganetaReal(alPulsar) {
  const [, setVersion] = useState(0)
  useEffect(() => {
    const f = () => setVersion((v) => v + 1)
    oyentes.add(f)
    return () => oyentes.delete(f)
  }, [])
  useEffect(() => {
    if (!alPulsar) return
    pulsadores.add(alPulsar)
    return () => pulsadores.delete(alPulsar)
  }, [alPulsar])
  return { cable: entradas().length > 0, manual, sostenidas: [...abajo] }
}
