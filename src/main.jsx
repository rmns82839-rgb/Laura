import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Escalas from './Escalas.jsx'
import Detector from './Detector.jsx'
import Canto from './Canto.jsx'
import Tocar from './Tocar.jsx'
import './styles.css'

const MENU = [
  ['tocar', 'Tocar el piano', 'Las teclas suenan al tocarlas', Tocar],
  ['escalas', 'Escalas en el piano', 'De la más sencilla a la más compleja', Escalas],
  ['detector', '¿Qué nota es?', 'Escucha un sonido y te dice la nota', Detector],
  ['canto', 'Entona tu voz', 'Te dice si cantas en la nota', Canto],
]

function App() {
  const [vista, setVista] = useState(null)
  const actual = MENU.find((m) => m[0] === vista)
  if (actual) {
    const Vista = actual[3]
    return <main><Vista onBack={() => setVista(null)} /></main>
  }
  return (
    <main>
      <h1>Oído Absoluto</h1>
      <div className="g">
        {MENU.map(([id, titulo, detalle]) => (
          <button key={id} onClick={() => setVista(id)}><b>{titulo}</b><br /><small>{detalle}</small></button>
        ))}
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
