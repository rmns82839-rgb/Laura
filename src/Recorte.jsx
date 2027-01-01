import { useState } from 'react'
import Volver from './Volver.jsx'

const TODO = { x: 0, y: 0, w: 1, h: 1 }
const BORDES = [['Arriba', 'y'], ['Abajo', 'h'], ['Izquierda', 'x'], ['Derecha', 'w']]

// Recorte con cuatro deslizadores: así se puede bajar por la página sin mover el cuadro sin querer
export default function Recorte({ foto, estado, ocupado, onLeer, onBack }) {
  const [m, setM] = useState({ x: 0, y: 0, w: 0, h: 0 }) // cuánto se quita de cada lado
  const zona = { x: m.x, y: m.y, w: 1 - m.x - m.w, h: 1 - m.y - m.h }
  const pct = (v) => `${v * 100}%`

  return (
    <>
      <Volver onClick={onBack} />
      <h1>Recorta la partitura</h1>
      <p className="mu">Deja solo los pentagramas, sin el título ni el pie de página.</p>
      <div className="recorte">
        <img src={foto.src} alt="Partitura elegida" />
        <div style={{ left: pct(zona.x), top: pct(zona.y), width: pct(zona.w), height: pct(zona.h) }} />
      </div>
      <div className="g g2">
        {BORDES.map(([nombre, k]) => (
          <label key={k} className="corte"><span>{nombre}</span>
            <input type="range" min="0" max="0.45" step="0.005" value={m[k]} onChange={(e) => setM({ ...m, [k]: +e.target.value })} />
          </label>
        ))}
      </div>
      <button className="main" disabled={ocupado} onClick={() => onLeer(zona)}>Leer partitura</button>
      <button className="main" disabled={ocupado} onClick={() => onLeer(TODO)}>Usar toda la foto</button>
      {estado && <p className="box" aria-live="polite">{estado}</p>}
    </>
  )
}
