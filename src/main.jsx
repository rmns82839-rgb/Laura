import { useRecordado } from './useRecordado.js'
import { lazy, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
const FotoAbc = lazy(() => import('./FotoAbc.jsx'))
import Descargar from './Descargar.jsx'
import Escalas from './Escalas.jsx'
import Detector from './Detector.jsx'
import Canto from './Canto.jsx'
import Tocar from './Tocar.jsx'
import Canciones from './Canciones.jsx'
import Conectar from './Conectar.jsx'
import { registerSW } from 'virtual:pwa-register'
import './styles.css'

// busca versiones nuevas al volver a la app y se recarga sola
registerSW({
  immediate: true,
  onRegisteredSW: (_, r) => document.addEventListener('visibilitychange', () => !document.hidden && r?.update()),
})

const MENU = [
  ['canciones', 'Canciones', 'La app te guía tecla por tecla', Canciones],
  ['foto', 'Foto a partitura', 'Convierte una foto en notas', FotoAbc],
  ['tocar', 'Tocar el piano', 'Las teclas suenan al tocarlas', Tocar],
  ['escalas', 'Escalas en el piano', 'De la más sencilla a la más compleja', Escalas],
  ['detector', '¿Qué nota es?', 'Escucha un sonido y te dice la nota', Detector],
  ['canto', 'Entona tu voz', 'Te dice si cantas en la nota', Canto],
  ['conectar', 'Conectar la organeta', 'Paso a paso con dibujos', Conectar],
]

function App() {
  const [vista, setVista] = useRecordado('vista', null)
  const actual = MENU.find((m) => m[0] === vista)
  if (actual) {
    const Vista = actual[3]
    return <main><Suspense fallback={<p>Cargando…</p>}><Vista onBack={() => setVista(null)} /></Suspense></main>
  }
  return (
    <main>
      <h1>Laura</h1>
      <div className="g">
        {MENU.map(([id, titulo, detalle]) => (
          <button key={id} onClick={() => setVista(id)}><b>{titulo}</b><br /><small>{detalle}</small></button>
        ))}
      </div>
      <Descargar />
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
