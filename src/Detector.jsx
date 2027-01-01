import { usePitch } from './usePitch.js'
import Volver from './Volver.jsx'

export function Medidor({ cents, margen = 15, zona }) {
  const ok = Math.abs(cents) <= margen
  return <div className={`meter ${ok ? 'ok' : ''} ${zona ? 'zona' : ''}`}><i style={{ left: `${50 + cents}%` }} /></div>
}

export default function Detector({ onBack }) {
  const { dato, error } = usePitch()
  return (
    <>
      <Volver onClick={onBack} />
      <h1>¿Qué nota es?</h1>
      <p>Toca una tecla, silba o canta una sola nota.</p>
      {error && <p className="box">{error}</p>}
      <div className="box c">
        <div className="big">{dato?.nota ?? '—'}</div>
        <p className="mu">{dato ? `${dato.hz.toFixed(1)} Hz` : 'Escuchando…'}</p>
        <Medidor cents={dato?.cents ?? 0} />
        {dato && <p>{Math.abs(dato.cents) <= 15 ? 'Afinada' : dato.cents > 0 ? 'Un poco alta' : 'Un poco baja'}</p>}
      </div>
    </>
  )
}
