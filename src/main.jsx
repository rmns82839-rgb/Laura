import { useRecordado } from './useRecordado.js'
import { lazy, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
const FotoAbc = lazy(() => import('./FotoAbc.jsx'))
import Descargar from './Descargar.jsx'
import Escalas from './Escalas.jsx'
import Detector from './Detector.jsx'
import Canto from './Canto.jsx'
import Sacar from './Sacar.jsx'
import Musicales from './Musicales.jsx'
import Tocar from './Tocar.jsx'
import Canciones from './Canciones.jsx'
import Conectar from './Conectar.jsx'
import { registerSW } from 'virtual:pwa-register'
import './styles.css'
import { Navegacion } from './navegacion.js'
import { COLORES } from './colores.js'

// busca versiones nuevas al volver a la app y se recarga sola
registerSW({
  immediate: true,
  onRegisteredSW: (_, r) => document.addEventListener('visibilitychange', () => !document.hidden && r?.update()),
})

const MENU = [
  ['canciones', 'Canciones', 'Te guía tecla por tecla', Canciones, '♫'],
  ['foto', 'Foto a partitura', 'De una foto a notas', FotoAbc, '▣'],
  ['musicales', 'Musicales Bethel', 'Videos y acordes', Musicales, '▶'],
  ['sacar', 'Sacar de un audio', 'Melodía y acordes', Sacar, '∿'],
  ['tocar', 'Tocar el piano', 'Toca y escucha', Tocar, '▥'],
  ['escalas', 'Escalas', 'De fácil a difícil', Escalas, '≋'],
  ['detector', '¿Qué nota es?', 'Reconoce el sonido', Detector, '♪'],
  ['canto', 'Entona tu voz', 'Revisa tu afinación', Canto, '◉'],
  ['conectar', 'Conectar la organeta', 'Paso a paso con dibujos', Conectar, '⌁'],
]

function App() {
  const [vista, setVista] = useRecordado('vista', null)
  const actual = MENU.find((m) => m[0] === vista)
  const Vista = actual?.[3]
  return (
    <Navegacion.Provider value={{ menu: MENU, vista, ir: setVista }}>
      {actual ? (
        <main key={vista}><Suspense fallback={<p>Cargando…</p>}><Vista onBack={() => setVista(null)} /></Suspense></main>
      ) : (
        <main className="inicio">
          <div className="marca-app"><img src="/pwa-192.png" alt="" /><div><h1>Laura</h1><p>Tu piano y tus canciones</p></div></div>
          <div className="mosaico">
            {MENU.map(([id, titulo, detalle, , icono], n) => (
              <button key={id} style={{ '--tinte': COLORES[n % 7] }} onClick={() => setVista(id)}>
                <span>{icono}</span><b>{titulo}</b><small>{detalle}</small>
              </button>
            ))}
          </div>
          <Descargar />
        </main>
      )}
    </Navegacion.Provider>
  )
}

createRoot(document.getElementById('root')).render(<App />)
