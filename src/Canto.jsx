import { useRecordado } from './useRecordado.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { S, name, notes, roots } from './teoria.js'
import { play, sostener } from './audio.js'
import { dura } from './figuras.js'
import Piano from './Piano.jsx'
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

// preferencia que se queda guardada en el celular
function usePreferencia(clave, inicial) {
  const [valor, setValor] = useState(() => JSON.parse(localStorage.getItem(clave) ?? 'null') ?? inicial)
  return [valor, (v) => { localStorage.setItem(clave, JSON.stringify(v)); setValor(v) }]
}

const FORMAS = [['afinando', 'Afinando'], ['voz', 'Con mi voz'], ['piano', 'Tocando']]

// notas: [{ n: 'Do', k: 0 }]; un silencio va sin k
function Practica({ titulo, notas, lineas = [], hoja, compas, espera, clave, ciclo, onBack }) {
  const primera = notas.findIndex((x) => x.k !== undefined)
  const [guardado, setI] = useRecordado(clave, primera)
  const [sola, setSola] = useRecordado('canto-sola', true)
  const [fin, setFin] = useState(false)
  const [rapido, cambiarRapido] = usePreferencia('canto-rapido', false)
  const [avance, setAvance] = usePreferencia('canto-avance', 'afinando')
  const [auto, setAuto] = usePreferencia('canto-piano', false)
  const [pulso, setPulso] = usePreferencia('canto-pulso', 70)
  const [llevado, setLlevado] = useState(0) // parte de la nota ya cantada en "Con mi voz"
  const voz = useRef({ suma: 0 })
  const [suena, setSuena] = useState(false) // si ahora mismo se oye una nota
  const [callado, setCallado] = useState(false) // mientras suena la nota no se escucha
  const { dato, error } = usePitch((pc) => seguirVoz(pc))
  const i = notas[guardado]?.k !== undefined ? guardado : primera
  const meta = notas[i]
  const { dif, rumbo, sostenido } = useAfinacion(callado ? undefined : dato?.midi, meta.k, rapido ? 250 : espera, i, rapido ? 60 : 180)
  const logrado = sostenido >= 1
  const total = notas.filter((x) => x.k !== undefined).length
  const numero = notas.slice(0, i + 1).filter((x) => x.k !== undefined).length
  const figura = hoja?.[i]
  const segundos = (figura ? dura(figura.fig, figura.punto) : 1) * 60 / pulso

  // siguiente nota con sonido; los silencios se saltan
  const mover = (paso) => {
    setFin(false)
    let n = i
    do n = (n + paso + notas.length) % notas.length
    while (notas[n].k === undefined)
    setI(n)
  }

  // siguiente nota, o final de la canción
  const seguir = () => {
    if (!ciclo && numero === total) setFin(true)
    else mover(1)
  }

  // avanza mientras suene la voz (o un instrumento), sin mirar la afinación
  function seguirVoz(pc) {
    const v = voz.current, ahora = performance.now()
    const dt = v.antes ? Math.min(ahora - v.antes, 60) : 0
    v.antes = ahora
    if (pc !== null) v.sonido = ahora
    setSuena(!!v.sonido && ahora - v.sonido < 400)
    if (avance !== 'voz' || fin || callado) return
    if (pc !== null) v.oida = ahora
    if (!v.oida || ahora - v.oida > 150 || v.nota !== i) {
      if (v.nota !== i) { v.nota = i; v.suma = 0; setLlevado(0) }
      return
    }
    v.suma += dt
    setLlevado(Math.min(1, v.suma / (segundos * 1000)))
    if (v.suma >= segundos * 1000) { v.suma = 0; setLlevado(0); seguir() }
  }

  useEffect(() => { voz.current.suma = 0; setLlevado(0) }, [i, avance])

  useEffect(() => {
    if (avance !== 'voz' || !auto || fin) return
    return sostener(meta.k, segundos)
  }, [i, avance, auto, fin])

  // la nota que se oye, comparada con la que toca (en cualquier octava)
  const lejos = suena && dato ? ((((dato.midi - 60 - meta.k) % 12) + 18) % 12) - 6 : null
  const afinado = lejos !== null && Math.abs(lejos) * 100 <= MARGEN

  const tocar = (k) => {
    if (k !== meta.k || fin) return
    setTimeout(seguir, 220)
  }

  useEffect(() => {
    if (avance !== 'afinando' || !logrado || !sola) return
    if (!ciclo && numero === total) return setFin(true)
    const espera = setTimeout(() => mover(1), rapido ? 350 : 900)
    return () => clearTimeout(espera)
  }, [logrado, sola, i, avance])

  useEffect(() => {
    if (!callado) return
    const t = setTimeout(() => setCallado(false), 1100)
    return () => clearTimeout(t)
  }, [callado])

  const linea = notas.slice(0, i + 1).reduce((n, p) => p.linea ?? n, 0)

  // en la organeta real vale la nota en cualquier octava
  const cableRef = useRef()
  cableRef.current = (nota) => { if (!fin && (nota - meta.k) % 12 === 0) seguir() }
  const porCable = useCallback((nota) => cableRef.current(nota), [])

  return (
    <div className={hoja ? 'canta-cancion' : ''}>
      <Volver onClick={onBack} />
      <h1>{titulo}</h1>
      <div className="segmentos">
        {FORMAS.map(([id, n]) => (
          <button key={id} className={avance === id ? 'on' : ''} aria-pressed={avance === id} onClick={() => { setFin(false); setAvance(id) }}>{n}</button>
        ))}
      </div>
      {lineas.length > 0 && (
        <div className="letra">
          <p>{lineas[linea].map((x, n) => <span key={n} className={x.paso === i ? 'canta' : ''}>{x.texto}</span>)}</p>
          <small>{lineas[linea + 1]?.map((x) => x.texto).join('')}</small>
        </div>
      )}
      {hoja && <Hoja notas={hoja} sel={i} compas={compas} guia onElegir={(n) => { if (notas[n]?.k !== undefined) { setFin(false); setI(n) } }} />}
      {error && <p className="box">{error}</p>}
      {avance === 'piano' && <Piano nombres activas={[meta.k]} externas={lejos === null ? [] : [meta.k + Math.round(lejos)]} onTecla={tocar} onOrganeta={porCable} interruptor />}
      {avance !== 'afinando' && (
        <div className="box c">
          <small>Nota {numero} de {total}</small>
          <div className="big">{meta.n}</div>
          <p><b>{fin ? '¡Canción completa!' : avance === 'voz' ? 'Canta y la canción te sigue' : 'Toca la tecla marcada'}</b></p>
          <p className={afinado ? 'oida si' : 'oida'}>
            {lejos === null ? 'Estás cantando: —' : <>Estás cantando: <b>{dato.nota}</b> · {afinado ? '✓ Afinado' : lejos > 0 ? '▼ Baja' : '▲ Sube'}</>}
          </p>
          {avance === 'voz' && <div className="sostener"><i style={{ width: `${llevado * 100}%` }} /></div>}
        </div>
      )}
      {avance === 'afinando' && <div className="box c">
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
      </div>}
      {fin && <button className="main" onClick={() => { setFin(false); setI(primera) }}>Empezar otra vez</button>}
      <button className="main" onClick={() => { setCallado(true); play([meta.k]) }}>▶ Escuchar la nota</button>
      <div className="g g2" style={{ marginTop: 8 }}>
        <button onClick={() => mover(-1)}>Nota anterior</button>
        <button onClick={() => mover(1)}>Nota siguiente</button>
      </div>
      {avance === 'afinando' && <>
        <div style={{ marginTop: 8 }}>
          <Interruptor activo={rapido} onCambio={cambiarRapido}>Captar rápido</Interruptor>
        </div>
        <div style={{ marginTop: 8 }}>
          <Interruptor activo={sola} onCambio={setSola}>Pasar sola a la siguiente</Interruptor>
        </div>
      </>}
      {avance === 'voz' && <>
        <div style={{ marginTop: 8 }}>
          <Interruptor activo={auto} onCambio={setAuto}>Piano de fondo</Interruptor>
        </div>
        <label className="pulso">
          <span>Pulso <b>{pulso}</b></span>
          <input type="range" min="40" max="160" step="2" value={pulso} onChange={(e) => setPulso(+e.target.value)} />
        </label>
      </>}
      {avance !== 'piano' && <p className="mu">{avance === 'voz' && auto ? 'Con el piano de fondo usa audífonos, o la canción avanzará sola.' : 'Usa audífonos para que el micrófono no escuche el sonido de la app.'}</p>}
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
          <p>Elige una canción para cantarla o tocarla.</p>
          <div className="g">
            {canciones.map((c) => <button key={c.titulo} onClick={() => setCancion(c.titulo)}><b>{c.titulo}</b></button>)}
          </div>
          <p className="mu">Aquí salen las que tienen melodía.</p>
        </>
      )}
    </>
  )
}
