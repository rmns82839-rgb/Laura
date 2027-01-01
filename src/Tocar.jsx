import { useState } from 'react'
import Piano from './Piano.jsx'
import Volver from './Volver.jsx'

export default function Tocar({ onBack, guia = [], titulo = 'Tocar el piano' }) {
  const [octava, setOctava] = useState(0)
  return (
    <div className="pantalla tocar">
      <Volver onClick={onBack} titulo={titulo} />
      <Piano nombres guia={guia} base={octava * 12} />
      {guia.length > 0 && (
        <div className="notas" style={{ gridTemplateColumns: `repeat(${guia.length}, minmax(0, 1fr))` }}>
          {guia.map((x, i) => <div key={i} className="box c"><b>{x.n}</b></div>)}
        </div>
      )}
      <div className="g g3">
        <button disabled={octava <= -2} onClick={() => setOctava(octava - 1)}>Más grave</button>
        <button onClick={() => setOctava(0)}>Centro</button>
        <button disabled={octava >= 1} onClick={() => setOctava(octava + 1)}>Más agudo</button>
      </div>
      {guia.length > 0 && <p className="mu">Los puntos marcan las notas de tu escala.</p>}
    </div>
  )
}
