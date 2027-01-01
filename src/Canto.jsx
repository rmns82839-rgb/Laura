import { useRecordado } from './useRecordado.js'
import { useState } from 'react'
import { S, name, notes, roots } from './teoria.js'
import { play } from './audio.js'
import { usePitch } from './usePitch.js'
import { Medidor } from './Detector.jsx'
import Volver from './Volver.jsx'

function Practica({ r, onBack }) {
  const escala = notes(S[0], r)
  const [i, setI] = useRecordado('canto-paso', 0)
  const { dato, error } = usePitch()
  const meta = escala[i]
  // distancia en cents a la nota pedida, en cualquier octava
  let dif = null
  if (dato) {
    dif = Math.round((((dato.midi - (60 + meta.p)) % 12) + 12) % 12 * 100)
    if (dif > 600) dif -= 1200
  }
  const mensaje = dif === null ? 'Canta la nota'
    : Math.abs(dif) <= 25 ? '¡Entonado!'
    : dif > 0 ? 'Baja un poco la voz' : 'Sube un poco la voz'

  return (
    <>
      <Volver onClick={onBack} />
      <h1>Canta en {name(...r)} mayor</h1>
      {error && <p className="box">{error}</p>}
      <div className="box c">
        <small>Nota {i + 1} de {escala.length}</small>
        <div className="big">{meta.n}</div>
        <p className="mu">Estás cantando: <b>{dato?.nota ?? '—'}</b></p>
        <Medidor cents={dif === null ? 0 : Math.max(-50, Math.min(50, dif))} />
        <p><b>{mensaje}</b></p>
      </div>
      <button className="main" onClick={() => play([meta.p])}>▶ Escuchar la nota</button>
      <div className="g g2" style={{ marginTop: 12 }}>
        <button onClick={() => setI((i + escala.length - 1) % escala.length)}>Nota anterior</button>
        <button onClick={() => setI((i + 1) % escala.length)}>Nota siguiente</button>
      </div>
      <p className="mu">Usa audífonos para que el micrófono no escuche el sonido de la app.</p>
    </>
  )
}

export default function Canto({ onBack }) {
  const [r, setR] = useRecordado('canto-tono', null)
  if (r) return <Practica r={r} onBack={() => setR(null)} />
  return (
    <>
      <Volver onClick={onBack} />
      <h1>Entona tu voz</h1>
      <p>Elige el tono que quieres practicar.</p>
      <div className="g g3">
        {roots(S[0]).map(({ r: x }) => <button key={x.join()} onClick={() => setR(x)}><b>{name(...x)}</b></button>)}
      </div>
    </>
  )
}
