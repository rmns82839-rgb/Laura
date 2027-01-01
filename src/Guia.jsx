import { useEffect, useRef, useState } from 'react'
import Piano from './Piano.jsx'
import Volver from './Volver.jsx'
import { tecla } from './audio.js'

// juegos: [{ nombre, pasos: [{ t: 'Do', k: [0], d: 1 }] }]
export default function Guia({ titulo, juegos, lineas = [], onBack }) {
  const [j, setJ] = useState(0)
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(false)
  const [seg, setSeg] = useState(1)
  const tocadas = useRef(new Set())
  const pasos = juegos[j].pasos
  const paso = pasos[i]
  // los pasos alargados conservan la línea del último que la tenía
  const linea = pasos.slice(0, i + 1).reduce((n, p) => p.linea ?? n, 0)

  const ir = (n) => {
    tocadas.current.clear()
    setI((n + pasos.length) % pasos.length)
  }

  // auto pasador: suena el paso y avanza según el temporizador
  useEffect(() => {
    if (!auto) return
    paso.k.forEach((k) => tecla(k))
    const t = setTimeout(() => {
      if (i + 1 < pasos.length) ir(i + 1)
      else { setAuto(false); ir(0) }
    }, seg * 1000 * (paso.d || 1))
    return () => clearTimeout(t)
  }, [auto, i, j])

  // sin auto: avanza cuando hundes las teclas correctas
  const alTocar = (k) => {
    if (auto || !paso.k.includes(k)) return
    tocadas.current.add(k)
    if (paso.k.every((x) => tocadas.current.has(x))) ir(i + 1)
  }

  const inicio = Math.floor(i / 8) * 8
  const visibles = Array.from({ length: 8 }, (_, n) => pasos[inicio + n])

  return (
    <div className="pantalla tocar">
      <Volver onClick={onBack} titulo={titulo} />
      {juegos.length > 1 && (
        <div className="g g2 juegos">
          {juegos.map((x, n) => (
            <button key={x.nombre} className={j === n ? 'on' : ''} onClick={() => { setAuto(false); setJ(n); setI(0); tocadas.current.clear() }}>{x.nombre}</button>
          ))}
        </div>
      )}
      {lineas.length > 0 && (
        <div className="letra" aria-live="polite">
          <p>{lineas[linea].map((x, n) => <span key={n} className={x.paso === i ? 'canta' : ''}>{x.texto}</span>)}</p>
          <small>{lineas[linea + 1]?.map((x) => x.texto).join('')}</small>
        </div>
      )}
      <div className="notas" style={{ gridTemplateColumns: 'repeat(8, minmax(0, 1fr))' }}>
        {visibles.map((x, n) => x
          ? <div key={n} className={`box c ${inicio + n === i ? 'sel' : ''}`} onClick={() => ir(inicio + n)}><b>{x.t}</b></div>
          : <div key={n} />)}
      </div>
      <Piano nombres activas={paso.k} onTecla={alTocar} />
      <div className="controles">
        <button onClick={() => ir(i - 1)}>Anterior</button>
        <button className="main" onClick={() => setAuto(!auto)}>{auto ? '❚❚ Pausa' : '▶ Auto'}</button>
        <button onClick={() => ir(i + 1)}>Siguiente</button>
        <label>
          <span>Cada <b>{seg.toFixed(1)} s</b></span>
          <input type="range" min="0.3" max="4" step="0.1" value={seg} onChange={(e) => setSeg(+e.target.value)} />
        </label>
      </div>
      <p className="mu">Paso {i + 1} de {pasos.length}. Hunde las teclas naranjas y avanza solo, o usa Auto.</p>
    </div>
  )
}
