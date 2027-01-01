import { useRecordado } from './useRecordado.js'
import { useEffect, useRef, useState } from 'react'
import Piano from './Piano.jsx'
import Volver from './Volver.jsx'
import { audio, sostener } from './audio.js'
import { useCompas } from './useCompas.js'
import { calcularRitmo, guardarRitmo, leerRitmo } from './ritmo.js'
import Oyente from './Oyente.jsx'
import OyenteAcorde from './OyenteAcorde.jsx'
import Conectar from './Conectar.jsx'
import Hoja from './Hoja.jsx'
import { useCable } from './useOrganeta.js'
import { Icono } from './Figura.jsx'
import { nombreFigura } from './figuras.js'
import { transportar } from './transportar.js'

// juegos: [{ nombre, pasos: [{ t: 'Do', k: [0], d: 1 }] }]
export default function Guia({ titulo, juegos, onBack, onEditar, pulsoInicial = 80, compasInicial = 4, partitura, transportable }) {
  const [verHoja, setVerHoja] = useRecordado(`${titulo}:hoja`, false)
  const [j, setJ] = useRecordado(`${titulo}:juego`, 0)
  const [i, setI] = useRecordado(`${titulo}:paso`, 0)
  const [auto, setAuto] = useState(false)
  const [pulso, setPulso] = useRecordado(`${titulo}:pulso`, pulsoInicial)
  const [metronomo, setMetronomo] = useState(true)
  const [compas, setCompas] = useRecordado(`${titulo}:compas`, compasInicial)
  const [grabando, setGrabando] = useState(false)
  const [, setVersion] = useState(0)
  const marcas = useRef([])
  const cortar = useRef(null)
  const tocadas = useRef(new Set())
  const [ayuda, setAyuda] = useState(false)
  const [fuente, setFuente] = useState(null) // null, 'cable' o 'micro'
  // semitonos que se sube o baja; se recuerda para cada canción
  const [tono, setTono] = useState(() => (transportable && +localStorage.getItem(`tono:${titulo}`)) || 0)
  const cambiarTono = (n) => {
    const t = Math.max(-6, Math.min(6, n))
    setAuto(false); setGrabando(false); tocadas.current.clear(); setTono(t)
    localStorage.setItem(`tono:${titulo}`, t)
  }
  const base = juegos[j].pasos
  const ritmo = leerRitmo(titulo, juegos[j].nombre, base)
  const originales = ritmo?.length === base.length ? base.map((p, n) => ({ ...p, ...ritmo[n] })) : base
  const { pasos, notas: hoja } = transportar(originales, partitura, tono)
  const lineas = juegos[j].lineas ?? []
  const paso = pasos[i]
  // los pasos alargados conservan la línea del último que la tenía
  const linea = pasos.slice(0, i + 1).reduce((n, p) => p.linea ?? n, 0)

  const ir = (n) => {
    tocadas.current.clear()
    setI((n + pasos.length) % pasos.length)
  }

  // al tocar, los silencios se saltan solos
  const avanzar = () => {
    let n = i + 1
    while (n < pasos.length && !pasos[n].k.length) n += 1
    ir(n)
  }

  // auto pasador a tempo, con metrónomo
  const cuenta = useCompas({
    activo: auto, pasos, desde: i, pulso, compas, metronomo,
    alPaso: (n) => { tocadas.current.clear(); setI(n) },
    alFin: () => { setAuto(false); setI(0) },
  })

  // marcar el ritmo: mantener el botón lo que dura cada nota
  const empezarMarca = () => { setAuto(false); setFuente(null); marcas.current = []; setI(0); setGrabando(true) }
  const bajar = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    cortar.current = paso.k.map((k) => sostener(k))
    marcas.current.push({ inicio: audio().currentTime })
  }
  const subir = () => {
    if (!cortar.current) return
    cortar.current.forEach((f) => f())
    cortar.current = null
    marcas.current[marcas.current.length - 1].fin = audio().currentTime
    if (i + 1 < pasos.length) return setI(i + 1)
    guardarRitmo(titulo, juegos[j].nombre, base, calcularRitmo(marcas.current, pulso))
    setGrabando(false)
    setI(0)
  }

  // sin auto: avanza cuando hundes las teclas correctas
  const alTocar = (k) => {
    if (auto || !paso.k.includes(k)) return
    tocadas.current.add(k)
    if (paso.k.every((x) => tocadas.current.has(x))) avanzar()
  }

  // organeta: vale la nota en cualquier octava
  const cable = useCable(fuente === 'cable', (nota, abajo) => {
    const tiene = new Set(abajo.map((x) => x % 12))
    if (!auto && paso.k.includes(paso.k.find((k) => k % 12 === nota % 12)) && paso.k.every((k) => tiene.has(k % 12))) avanzar()
  })
  const soloNotas = pasos.every((p) => p.k.length <= 1)
  const elegir = (f) => { setAuto(false); setFuente(fuente === f ? null : f) }
  // en pantalla se pintan en las dos octavas visibles
  const externas = cable.sostenidas.map((x) => (((x - 60) % 24) + 24) % 24)

  const inicio = Math.floor(i / 8) * 8
  const visibles = Array.from({ length: 8 }, (_, n) => pasos[inicio + n])

  if (ayuda) return <Conectar onBack={() => setAyuda(false)} />

  return (
    <div className="pantalla tocar">
      <Volver onClick={onBack} titulo={titulo} />
      {lineas.length > 0 && (
        <div className="letra" aria-live="polite">
          <p>{lineas[linea].map((x, n) => <span key={n} className={x.paso === i ? 'canta' : ''}>{x.texto}</span>)}</p>
          <small>{lineas[linea + 1]?.map((x) => x.texto).join('')}</small>
        </div>
      )}
      <div className="barras">
        {juegos.length > 1 && (
          <div className="g g2 juegos">
            {juegos.map((x, n) => (
              <button key={x.nombre} className={j === n ? 'on' : ''} onClick={() => { setAuto(false); setGrabando(false); setFuente(null); setJ(n); setI(0); tocadas.current.clear() }}>{x.nombre}</button>
            ))}
          </div>
        )}
        <div className={`g ${onEditar && !partitura ? 'g3' : 'g2'} fuentes`}>
          <button className={fuente === 'cable' ? 'on' : ''} onClick={() => elegir('cable')}>Organeta por cable</button>
          <button className={fuente === 'micro' ? 'on' : ''} onClick={() => elegir('micro')}>Oír con micrófono</button>
          {onEditar && <button onClick={() => { setAuto(false); setFuente(null); onEditar() }}>Letra y melodía</button>}
          {partitura && <button className={verHoja ? 'on' : ''} onClick={() => setVerHoja(!verHoja)}>{verHoja ? 'Ocultar partitura' : 'Ver partitura'}</button>}
        </div>
        {transportable && (
          <div className="g g3 tono">
            <button disabled={tono <= -6} onClick={() => cambiarTono(tono - 1)}>Bajar tono</button>
            <button className={tono ? 'on' : ''} onClick={() => cambiarTono(0)}>{tono === 0 ? 'Original' : `${tono > 0 ? '+' : '−'}${Math.abs(tono)} · Volver`}</button>
            <button disabled={tono >= 6} onClick={() => cambiarTono(tono + 1)}>Subir tono</button>
          </div>
        )}
      </div>
      {fuente === 'cable' && (
        <p className="estado">{cable.estado} <button className="enlace" onClick={() => { setFuente(null); setAyuda(true) }}>¿Cómo conecto?</button></p>
      )}
      {fuente === 'micro' && (soloNotas
        ? <Oyente alOir={(pc) => { if (paso.k[0] % 12 === pc) avanzar() }} />
        : <OyenteAcorde clases={paso.k.map((k) => k % 12)} alAcertar={avanzar} />)}
      {verHoja && <Hoja notas={hoja} sel={juegos[j].nombre === 'Melodía' ? i : -1} compas={compas} />}
      {!(verHoja && juegos[j].nombre === 'Melodía') && (
      <div className="notas" style={{ gridTemplateColumns: 'repeat(8, minmax(0, 1fr))' }}>
        {visibles.map((x, n) => x
          ? <div key={n} className={`box c ${inicio + n === i ? 'sel' : ''}`} onClick={() => ir(inicio + n)}><b>{x.t}</b>{x.fig && <Icono fig={x.fig} punto={x.punto} silencio={!x.k.length} />}</div>
          : <div key={n} />)}
      </div>
      )}
      {paso.fig && <p className="estado">{nombreFigura(paso)}: dura {String(paso.d).replace('.', ',')} {paso.d === 1 ? 'tiempo' : 'tiempos'}</p>}
      <Piano nombres activas={paso.k} externas={externas} onTecla={alTocar} />
      {grabando ? (
        <div className="marcar">
          <button className="main" onPointerDown={bajar} onPointerUp={subir} onPointerCancel={subir} onContextMenu={(e) => e.preventDefault()}>
            Mantén aquí: <b>{paso.t}</b>
          </button>
          <button onClick={() => { cortar.current?.forEach((f) => f()); cortar.current = null; setGrabando(false); setI(0) }}>Cancelar</button>
        </div>
      ) : (
        <div className="controles">
          <button onClick={() => { setAuto(false); ir(i - 1) }}>Anterior</button>
          <button className="main" onClick={() => { setFuente(null); setAuto(!auto) }}>{cuenta ? `Entra en ${compas - cuenta + 1}` : auto ? '❚❚ Pausa' : '▶ Auto'}</button>
          <button onClick={() => { setAuto(false); ir(i + 1) }}>Siguiente</button>
          <label>
            <span>Pulso <b>{pulso}</b></span>
            <input type="range" min="40" max="180" step="2" value={pulso} onChange={(e) => setPulso(+e.target.value)} />
          </label>
          <div className="ritmo">
            <button className={metronomo ? 'on' : ''} onClick={() => setMetronomo(!metronomo)}>Metrónomo</button>
            <button onClick={() => setCompas(compas === 4 ? 3 : compas === 3 ? 2 : 4)}>Compás {compas}/4</button>
            <button className={ritmo ? 'on' : ''} onClick={empezarMarca}>Marcar ritmo</button>
            <button disabled={!ritmo} onClick={() => { setAuto(false); guardarRitmo(titulo, juegos[j].nombre, base, null); setVersion((v) => v + 1) }}>Borrar ritmo</button>
          </div>
        </div>
      )}
      <p className="mu">{grabando
        ? `Canta y mantén el botón lo que dura cada nota. Suéltalo en las pausas. Nota ${i + 1} de ${pasos.length}.`
        : `Paso ${i + 1} de ${pasos.length}. Hunde las teclas naranjas o usa Auto.`}</p>
    </div>
  )
}
