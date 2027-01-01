import { useEffect, useState } from 'react'

// Chrome avisa una sola vez que la app se puede instalar: hay que guardar el aviso
let aviso = null
const oyentes = new Set()
const cambiar = (x) => { aviso = x; oyentes.forEach((f) => f(x)) }
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); cambiar(e) })
window.addEventListener('appinstalled', () => cambiar(null))

export default function Descargar() {
  const [evento, setEvento] = useState(aviso)
  const [ayuda, setAyuda] = useState(false)
  useEffect(() => { oyentes.add(setEvento); setEvento(aviso); return () => oyentes.delete(setEvento) }, [])
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return null

  const instalar = async () => {
    if (!evento) return setAyuda(!ayuda)
    evento.prompt()
    await evento.userChoice
    cambiar(null)
  }

  return (
    <>
      <button className="main" onClick={instalar}>⬇ Descargar app</button>
      {ayuda && (
        <div className="box">
          <p><b>Android:</b> en Chrome toca ⋮ y luego «Instalar app» o «Agregar a la pantalla principal».</p>
          <p><b>iPhone:</b> en Safari toca Compartir y luego «Agregar a inicio».</p>
        </div>
      )}
    </>
  )
}
