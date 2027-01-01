import { useEffect, useRef, useState } from 'react'
import Volver from './Volver.jsx'
import MiFoto from './MiFoto.jsx'
import { Icono, Nota, Silencio } from './Figura.jsx'
import { FIGURAS, dura, nombreFigura } from './figuras.js'
import { NOMBRES, aNotas, aTexto } from './partitura.js'
import { leer } from './canciones.js'
import { useCompas } from './useCompas.js'
import { sostener } from './audio.js'

const POR_FILA = 8, ANCHO = 36, MARGEN = 44, ALTO = 124, BASE = 82 // BASE: línea de abajo (Mi)
const yDe = (grado) => BASE - (grado - 2) * 5

export default function Pentagrama({ nombre, texto, pulso, compas, onCambio, onPulso, onCompas, onBack }) {
  const [notas, setNotas] = useState(() => aNotas(texto))
  const [sel, setSel] = useState(notas.length)
  const [figura, setFigura] = useState({ fig: 'n', punto: false })
  const [historia, setHistoria] = useState([])
  const [auto, setAuto] = useState(false)
  const caja = useRef(null)
  const actual = notas[sel]
  const vista = actual ?? figura

  useCompas({
    activo: auto, pasos: leer(aTexto(notas), 'notas').pasos, desde: 0, pulso, compas, metronomo: false,
    alPaso: setSel, alFin: () => { setAuto(false); setSel(notas.length) },
  })

  const filas = Math.floor(notas.length / POR_FILA) + 1
  useEffect(() => {
    const alto = caja.current.scrollHeight / filas
    const y = Math.floor(sel / POR_FILA) * alto
    if (y < caja.current.scrollTop || y + alto > caja.current.scrollTop + caja.current.clientHeight) caja.current.scrollTop = y
  }, [sel, filas])

  const poner = (lista) => {
    setHistoria([...historia.slice(-30), notas])
    setNotas(lista)
    onCambio(aTexto(lista))
  }
  const cambiar = (x) => poner(notas.map((p, i) => (i === sel ? { ...p, ...x } : p)))
  const sonar = (p) => { if (!p.silencio) sostener(leer(aTexto([p]), 'notas').pasos[0].k[0], 0.4) }

  // tocar el pentagrama: pone o mueve la nota donde cayó el dedo
  const tocar = (e, fila) => {
    setAuto(false)
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) * (MARGEN + POR_FILA * ANCHO)) / r.width
    const y = ((e.clientY - r.top) * ALTO) / r.height
    const n = Math.min(notas.length, fila * POR_FILA + Math.max(0, Math.min(POR_FILA - 1, Math.floor((x - MARGEN) / ANCHO))))
    const grado = Math.max(0, Math.min(13, Math.round((BASE - y) / 5) + 2))
    const nueva = n === notas.length
    const p = nueva ? { ...figura, grado, alt: '', silencio: false, letra: '', salto: false } : { ...notas[n], grado, silencio: false }
    // tocar otra nota solo la selecciona; tocar la elegida la sube o baja
    if (!nueva && n !== sel) { setSel(n); return sonar(notas[n]) }
    poner(nueva ? [...notas, p] : notas.map((q, i) => (i === n ? p : q)))
    setSel(nueva ? n + 1 : n)
    sonar(p)
  }

  const elegirFigura = (x) => { setFigura({ ...figura, ...x }); if (actual) cambiar(x) }
  const silencio = () => {
    if (actual) return cambiar({ silencio: !actual.silencio })
    poner([...notas, { ...figura, grado: 0, alt: '', silencio: true, letra: '', salto: false }])
    setSel(notas.length + 1)
  }

  // barras de compás según los tiempos acumulados
  let suma = 0
  const barras = notas.map((p) => { suma += dura(p.fig, p.punto); return suma % compas === 0 })
  const resto = suma % compas

  return (
    <div className="partitura">
      <Volver onClick={onBack} />
      <h1>Pentagrama</h1>
      <p className="mu">Toca el pentagrama para poner una nota. Toca una nota para elegirla y vuelve a tocar arriba o abajo para moverla.</p>
      <MiFoto nombre={nombre} />
      <div className="hojas" ref={caja}>
        {Array.from({ length: filas }, (_, f) => (
          <svg key={f} viewBox={`0 0 ${MARGEN + POR_FILA * ANCHO} ${ALTO}`} onClick={(e) => tocar(e, f)}>
            {[0, 1, 2, 3, 4].map((l) => <line key={l} x1="4" x2={MARGEN + POR_FILA * ANCHO - 2} y1={BASE - l * 10} y2={BASE - l * 10} className="raya" />)}
            <path className="clave" d="M22 96c-2 5-11 4-10-2m10 2c5-5-6-52 0-60c5-8 11 6 0 16c-13 11-16 16-13 24c4 10 24 9 22-3c-2-10-18-9-17 1c0 4 3 6 6 7" />
            {notas.slice(f * POR_FILA, (f + 1) * POR_FILA).map((p, c) => {
              const i = f * POR_FILA + c, x = MARGEN + c * ANCHO + 14, y = yDe(p.grado)
              return (
                <g key={i} className={i === sel ? 'elegida' : ''}>
                  {i === sel && <rect x={x - 14} y="4" width={ANCHO - 4} height={ALTO - 8} rx="6" className="marca" />}
                  {p.silencio ? <Silencio x={x} y={BASE - 20} fig={p.fig} punto={p.punto} /> : <>
                    {(p.grado === 0 || p.grado >= 12) && <line x1={x - 10} x2={x + 10} y1={yDe(p.grado === 0 ? 0 : 12)} y2={yDe(p.grado === 0 ? 0 : 12)} className="raya" />}
                    {p.alt && <text x={x - 14} y={y + 4} className="alt">{p.alt === '#' ? '♯' : '♭'}</text>}
                    <Nota x={x} y={y} fig={p.fig} punto={p.punto} abajo={p.grado >= 6} />
                  </>}
                  <text x={x} y={ALTO - 16} className="silaba">{p.letra.trim()}</text>
                  <text x={x} y={ALTO - 4} className="nombre">{p.silencio ? '' : NOMBRES[p.grado % 7]}</text>
                  {barras[i] && <line x1={x + 20} x2={x + 20} y1={BASE - 40} y2={BASE} className="raya" />}
                </g>
              )
            })}
            {notas.length >= f * POR_FILA && notas.length < (f + 1) * POR_FILA && (
              <text x={MARGEN + (notas.length % POR_FILA) * ANCHO + 14} y={BASE - 14} className="mas">+</text>
            )}
          </svg>
        ))}
      </div>
      <p className="estado">
        {actual ? `Nota ${sel + 1}: ${actual.silencio ? 'Silencio' : NOMBRES[actual.grado % 7]}, ${nombreFigura(actual)}` : `Siguiente: ${nombreFigura(figura)}`}
        {resto > 0 ? ` · al compás le faltan ${String(compas - resto).replace('.', ',')}` : ''}
      </p>
      <div className="g g3">
        {FIGURAS.map((x) => (
          <button key={x.id} className={`fig ${vista.fig === x.id ? 'on' : ''}`} onClick={() => elegirFigura({ fig: x.id })}>
            <Icono fig={x.id} />{x.nombre}
          </button>
        ))}
        <button className={`fig ${actual?.silencio ? 'on' : ''}`} onClick={silencio}><Icono fig={vista.fig} silencio />Silencio</button>
        <button className={vista.punto ? 'on' : ''} onClick={() => elegirFigura({ punto: !vista.punto })}>Puntillo</button>
        <button disabled={!actual || actual.silencio} className={actual?.alt === '#' ? 'on' : ''} onClick={() => cambiar({ alt: actual.alt === '#' ? '' : '#' })}>Sostenido ♯</button>
        <button disabled={!actual || actual.silencio} className={actual?.alt === 'b' ? 'on' : ''} onClick={() => cambiar({ alt: actual.alt === 'b' ? '' : 'b' })}>Bemol ♭</button>
      </div>
      <input placeholder="Sílaba de la nota elegida" disabled={!actual} value={actual?.letra ?? ''} onChange={(e) => cambiar({ letra: e.target.value })} />
      <div className="g g2">
        <button disabled={!notas.length} onClick={() => { const n = actual ? sel : notas.length - 1; poner(notas.filter((_, i) => i !== n)); setSel(n) }}>Borrar nota</button>
        <button disabled={!historia.length} onClick={() => { const a = historia[historia.length - 1]; setHistoria(historia.slice(0, -1)); setNotas(a); onCambio(aTexto(a)); setSel(Math.min(sel, a.length)) }}>Deshacer</button>
        <button disabled={!actual} onClick={() => poner([...notas.slice(0, sel), { ...actual, letra: '', salto: false }, ...notas.slice(sel)])}>Insertar antes</button>
        <button onClick={() => { setAuto(false); setSel(notas.length) }}>Ir al final</button>
        <button onClick={() => onCompas(compas === 4 ? 3 : compas === 3 ? 2 : 4)}>Compás {compas}/4</button>
        <label className="pulso"><span>Pulso <b>{pulso}</b></span>
          <input type="range" min="40" max="180" step="2" value={pulso} onChange={(e) => onPulso(+e.target.value)} />
        </label>
      </div>
      <button className="main" disabled={!notas.length} onClick={() => setAuto(!auto)}>{auto ? '❚❚ Detener' : '▶ Escuchar'}</button>
      <button className="main" onClick={onBack}>Listo</button>
    </div>
  )
}
