import { useEffect, useState } from 'react'

export default function Horizontal() {
  const [activo, setActivo] = useState(!!document.fullscreenElement)
  const [aviso, setAviso] = useState(false)

  useEffect(() => {
    const cambio = () => setActivo(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', cambio)
    return () => document.removeEventListener('fullscreenchange', cambio)
  }, [])

  async function alternar() {
    try {
      if (document.fullscreenElement) {
        screen.orientation.unlock?.()
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
        await screen.orientation.lock('landscape')
      }
    } catch {
      setAviso(matchMedia('(orientation: portrait)').matches) // iPhone y algunos navegadores no dejan girar solos
    }
  }

  if (aviso) return (
    <button className="icono-boton aviso-giro" onClick={() => setAviso(false)}>Gira el celular</button>
  )

  return (
    <button className="icono-boton" onClick={alternar} aria-label={activo ? 'Salir de horizontal' : 'Horizontal'} title="Horizontal">
      {activo ? '⤡' : '⟳'}
    </button>
  )
}
