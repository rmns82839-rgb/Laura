import { useRecordado } from './useRecordado.js'
import { useState } from 'react'
import Piano from './Piano.jsx'
import Volver from './Volver.jsx'

export default function Tocar({ onBack, guia = [], titulo = 'Tocar el piano' }) {
  const [octava, setOctava] = useRecordado('octava', 0)
  return (
    <div className="pantalla tocar">
      <Volver onClick={onBack} titulo={titulo} />
      <Piano nombres guia={guia} base={octava * 12} interruptor />
      {guia.length > 0 && (
        <div className="notas" style={{ gridTemplateColumns: `repeat(${guia.length}, minmax(0, 1fr))` }}>
          {guia.map((x, i) => <div key={i} className="box c"><b>{x.n}</b></div>)}
        </div>
      )}
      <div className="segmentos">
        {[[-1, 'Grave'], [0, 'Medio'], [1, 'Agudo']].map(([o, n]) => (
          <button key={o} className={octava === o ? 'on' : ''} aria-pressed={octava === o} onClick={() => setOctava(o)}>{n}</button>
        ))}
      </div>
      {guia.length > 0 && <p className="mu">Los puntos marcan las notas de tu escala.</p>}
    </div>
  )
}
