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

  return (
    <button onClick={alternar}>
      {aviso ? 'Gira el celular' : activo ? 'Salir de horizontal' : '⟳ Horizontal'}
    </button>
  )
}
