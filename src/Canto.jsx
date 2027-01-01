import { useRecordado } from './useRecordado.js'
import { useState } from 'react'
import { S, name, notes, roots } from './teoria.js'
import { play } from './audio.js'
import { usePitch } from './usePitch.js'
import { Medidor } from './Detector.jsx'
import Volver from './Volver.jsx'
import Cercania from './Cercania.jsx'
import { MARGEN, useAfinacion } from './useAfinacion.js'

function Practica({ r, onBack }) {
  const escala = notes(S[0], r)
  const [i, setI] = useRecordado('canto-paso', 0)
  const { dato, error } = usePitch()
  const meta = escala[i]
  // distancia en cents a la nota pedida, en cualquier octava
  const { dif, rumbo, sostenido } = useAfinacion(dato?.midi, meta.p)
  const mensaje = dif === null ? 'Canta la nota'
    : sostenido >= 1 ? '¡Lo lograste!'
    : Math.abs(dif) <= MARGEN ? '¡Entonado! Sostenla'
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
        <Cercania dif={dif} />
        <div className="extremos"><span>Lejos</span><span>En la nota</span></div>
        <p className="rumbo" aria-live="polite">{dif === null || Math.abs(dif) <= MARGEN ? '' : rumbo > 0 ? '▲ Te estás acercando' : rumbo < 0 ? '▼ Te estás alejando' : ''}</p>
        <Medidor zona margen={MARGEN} cents={dif === null ? 0 : Math.max(-50, Math.min(50, dif))} />
        <small>Lleva la aguja a la zona verde</small>
        <p><b>{mensaje}</b></p>
        <div className="sostener"><i style={{ width: `${sostenido * 100}%` }} /></div>
        <small>{sostenido >= 1 ? 'Nota completada' : sostenido > 0 ? `Sostenla: ${Math.round(sostenido * 100)} %` : 'Esta barra se llena en la zona verde'}</small>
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
