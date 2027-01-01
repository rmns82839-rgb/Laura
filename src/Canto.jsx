import { useRecordado } from './useRecordado.js'
import { useEffect, useState } from 'react'
import { S, name, notes, roots } from './teoria.js'
import { play } from './audio.js'
import { usePitch } from './usePitch.js'
import { Medidor } from './Detector.jsx'
import Volver from './Volver.jsx'
import Hoja from './Hoja.jsx'
import Cercania from './Cercania.jsx'
import { MARGEN, useAfinacion } from './useAfinacion.js'
import { Interruptor } from './ui.jsx'
import { cantables } from './cantables.js'
import { aNotas } from './partitura.js'

const NOMBRES = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si']

function consejo(dif, sostenido) {
  if (dif === null) return 'Canta la nota'
  if (sostenido >= 1) return '¡Lo lograste!'
  const lejos = Math.abs(dif)
  if (lejos <= MARGEN) return '¡Entonado! Sostenla'
  const verbo = dif > 0 ? 'Baja' : 'Sube'
  return lejos <= 100 ? `Casi: ${verbo.toLowerCase()} un poquito` : lejos <= 300 ? `${verbo} un poco la voz` : `${verbo} mucho la voz`
}

// notas: [{ n: 'Do', k: 0 }]; un silencio va sin k
function Practica({ titulo, notas, lineas = [], hoja, compas, espera, clave, ciclo, onBack }) {
  const primera = notas.findIndex((x) => x.k !== undefined)
  const [guardado, setI] = useRecordado(clave, primera)
  const [sola, setSola] = useRecordado('canto-sola', true)
  const [fin, setFin] = useState(false)
  const [rapido, setRapido] = useState(() => localStorage.getItem('canto-rapido') === '1')
  const cambiarRapido = (v) => { localStorage.setItem('canto-rapido', v ? '1' : '0'); setRapido(v) }
  const [callado, setCallado] = useState(false) // mientras suena la nota no se escucha
  const { dato, error } = usePitch()
  const i = notas[guardado]?.k !== undefined ? guardado : primera
  const meta = notas[i]
  const { dif, rumbo, sostenido } = useAfinacion(callado ? undefined : dato?.midi, meta.k, rapido ? 250 : espera, i, rapido ? 60 : 180)
  const logrado = sostenido >= 1
  const total = notas.filter((x) => x.k !== undefined).length
  const numero = notas.slice(0, i + 1).filter((x) => x.k !== undefined).length

  // siguiente nota con sonido; los silencios se saltan
  const mover = (paso) => {
    setFin(false)
    let n = i
    do n = (n + paso + notas.length) % notas.length
    while (notas[n].k === undefined)
    setI(n)
  }

  useEffect(() => {
    if (!logrado || !sola) return
    if (!ciclo && numero === total) return setFin(true)
    const espera = setTimeout(() => mover(1), rapido ? 350 : 900)
    return () => clearTimeout(espera)
  }, [logrado, sola, i])

  useEffect(() => {
    if (!callado) return
    const t = setTimeout(() => setCallado(false), 1100)
    return () => clearTimeout(t)
  }, [callado])

  const linea = notas.slice(0, i + 1).reduce((n, p) => p.linea ?? n, 0)

  return (
    <div className={hoja ? 'canta-cancion' : ''}>
      <Volver onClick={onBack} />
      <h1>{titulo}</h1>
      {lineas.length > 0 && (
        <div className="letra">
          <p>{lineas[linea].map((x, n) => <span key={n} className={x.paso === i ? 'canta' : ''}>{x.texto}</span>)}</p>
          <small>{lineas[linea + 1]?.map((x) => x.texto).join('')}</small>
        </div>
      )}
      {hoja && <Hoja notas={hoja} sel={i} compas={compas} guia onElegir={(n) => { if (notas[n]?.k !== undefined) { setFin(false); setI(n) } }} />}
      {error && <p className="box">{error}</p>}
      <div className="box c">
        <small>Nota {numero} de {total}</small>
        <div className="big">{meta.n}</div>
        <p className="mu">Estás cantando: <b>{dato?.nota ?? '—'}</b></p>
        <Cercania dif={dif} />
        <div className="extremos"><span>Lejos</span><span>En la nota</span></div>
        <p className="rumbo" aria-live="polite">{dif === null || Math.abs(dif) <= MARGEN ? '' : rumbo > 0 ? '▲ Te estás acercando' : rumbo < 0 ? '▼ Te estás alejando' : ''}</p>
        <Medidor zona margen={MARGEN} cents={dif === null ? 0 : Math.max(-50, Math.min(50, dif))} />
        <p><b>{fin ? '¡Canción completa!' : consejo(dif, sostenido)}</b></p>
        <div className="sostener"><i style={{ width: `${sostenido * 100}%` }} /></div>
        <small>{logrado ? 'Nota completada' : sostenido > 0 ? `Sostenla: ${Math.round(sostenido * 100)} %` : 'Esta barra se llena en la zona verde'}</small>
      </div>
      {fin && <button className="main" onClick={() => { setFin(false); setI(primera) }}>Empezar otra vez</button>}
      <button className="main" onClick={() => { setCallado(true); play([meta.k]) }}>▶ Escuchar la nota</button>
      <div className="g g2" style={{ marginTop: 8 }}>
        <button onClick={() => mover(-1)}>Nota anterior</button>
        <button onClick={() => mover(1)}>Nota siguiente</button>
      </div>
      <div style={{ marginTop: 8 }}>
        <Interruptor activo={rapido} onCambio={cambiarRapido}>Captar rápido</Interruptor>
      </div>
      <div style={{ marginTop: 8 }}>
        <Interruptor activo={sola} onCambio={setSola}>Pasar sola a la siguiente</Interruptor>
      </div>
      <p className="mu">Usa audífonos para que el micrófono no escuche el sonido de la app.</p>
    </div>
  )
}

export default function Canto({ onBack }) {
  const [r, setR] = useRecordado('canto-tono', null)
  const [cancion, setCancion] = useRecordado('canto-cancion', null)
  const [modo, setModo] = useRecordado('canto-modo', 'escala')
  const [canciones] = useState(cantables)

  if (r) {
    const grados = notes(S[0], r)
    // la escala sube hasta repetir la primera nota, una octava arriba
    const escala = [...grados, { n: grados[0].n, p: grados[0].p + 12 }].map((x) => ({ n: x.n, k: x.p }))
    let antes = -1
    const hoja = aNotas(escala.map((x) => x.n).join(' ')).map((x) => {
      // las notas siempre suben en el pentagrama
      while (x.grado <= antes) x.grado += 7
      antes = x.grado
      return x
    })
    return <Practica titulo={`Canta en ${name(...r)} mayor`} notas={escala} hoja={hoja} compas={4} espera={2000} clave="canto-paso" ciclo onBack={() => setR(null)} />
  }
  const elegida = canciones.find((c) => c.titulo === cancion)
  if (elegida) {
    const notas = elegida.pasos.map((p) => ({ n: p.k.length ? NOMBRES[p.k[0] % 12] : '', k: p.k[0], linea: p.linea }))
    return <Practica titulo={elegida.titulo} notas={notas} lineas={elegida.lineas} hoja={elegida.hoja} compas={elegida.compas} espera={700} clave={`canto:${elegida.titulo}`} onBack={() => setCancion(null)} />
  }
  return (
    <>
      <Volver onClick={onBack} />
      <h1>Entona tu voz</h1>
      <div className="segmentos">
        <button className={modo === 'escala' ? 'on' : ''} onClick={() => setModo('escala')}>Una escala</button>
        <button className={modo === 'cancion' ? 'on' : ''} onClick={() => setModo('cancion')}>Una canción</button>
      </div>
      {modo === 'escala' ? (
        <>
          <p>Elige el tono que quieres practicar.</p>
          <div className="g g3">
            {roots(S[0]).map(({ r: x }) => <button key={x.join()} onClick={() => setR(x)}><b>{name(...x)}</b></button>)}
          </div>
        </>
      ) : (
        <>
          <p>La canción avanza cuando entonas cada nota.</p>
          <div className="g">
            {canciones.map((c) => <button key={c.titulo} onClick={() => setCancion(c.titulo)}><b>{c.titulo}</b></button>)}
          </div>
          <p className="mu">Aquí salen las que tienen melodía.</p>
        </>
      )}
    </>
  )
}
