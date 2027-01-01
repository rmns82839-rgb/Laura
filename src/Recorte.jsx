import { useRecordado } from './useRecordado.js'
import { useRef, useState } from 'react'
import Volver from './Volver.jsx'

const TODO = { x: 0, y: 0, w: 1, h: 1 }
const MIN = 0.04
const limitar = (v) => Math.min(1, Math.max(0, v))

// Se marca con el dedo, sobre la foto, lo que la app debe leer.
// Arrastrar afuera dibuja un cuadro, una esquina o borde lo ajusta y el centro lo mueve.
export default function Recorte({ foto, estado, ocupado, onLeer, onBack }) {
  const [c, setC] = useRecordado('marca', null) // { x0, y0, x1, y1 } en fracciones de la foto
  const [tipo, setTipo] = useRecordado('tipo-partitura', 'piano')
  const [armadura, setArmadura] = useRecordado('armadura', 0)
  const opciones = { himno: tipo === 'himno', armadura }
  const gesto = useRef(null)
  const pct = (v) => `${v * 100}%`

  const punto = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: limitar((e.clientX - r.left) / r.width), y: limitar((e.clientY - r.top) / r.height), ax: 28 / r.width, ay: 28 / r.height }
  }

  const empezar = (e) => {
    if (ocupado) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = punto(e)
    if (c && p.x > c.x0 - p.ax && p.x < c.x1 + p.ax && p.y > c.y0 - p.ay && p.y < c.y1 + p.ay) {
      // cerca de un borde: se ajusta ese lado
      const cerca = (v, a, b, t) => (Math.abs(v - a) <= t && Math.abs(v - a) <= Math.abs(v - b) ? 0 : Math.abs(v - b) <= t ? 1 : null)
      const h = cerca(p.x, c.x0, c.x1, Math.min(p.ax, (c.x1 - c.x0) / 3))
      const v = cerca(p.y, c.y0, c.y1, Math.min(p.ay, (c.y1 - c.y0) / 3))
      gesto.current = h === null && v === null ? { mover: c, x: p.x, y: p.y } : { h, v }
    } else gesto.current = { nuevo: true, x: p.x, y: p.y }
  }

  const seguir = (e) => {
    const g = gesto.current
    if (!g) return
    const p = punto(e)
    if (g.nuevo) {
      if (Math.abs(p.x - g.x) < 0.02 && Math.abs(p.y - g.y) < 0.02) return
      setC({ x0: Math.min(g.x, p.x), y0: Math.min(g.y, p.y), x1: Math.max(g.x, p.x), y1: Math.max(g.y, p.y) })
    } else if (g.mover) {
      const m = g.mover
      const dx = Math.min(1 - m.x1, Math.max(-m.x0, p.x - g.x)), dy = Math.min(1 - m.y1, Math.max(-m.y0, p.y - g.y))
      setC({ x0: m.x0 + dx, y0: m.y0 + dy, x1: m.x1 + dx, y1: m.y1 + dy })
    } else {
      setC((a) => ({
        x0: g.h === 0 ? Math.min(p.x, a.x1 - MIN) : a.x0,
        x1: g.h === 1 ? Math.max(p.x, a.x0 + MIN) : a.x1,
        y0: g.v === 0 ? Math.min(p.y, a.y1 - MIN) : a.y0,
        y1: g.v === 1 ? Math.max(p.y, a.y0 + MIN) : a.y1,
      }))
    }
  }

  const soltar = () => { gesto.current = null }
  const marcado = c && c.x1 - c.x0 >= MIN && c.y1 - c.y0 >= MIN

  return (
    <>
      <Volver onClick={onBack} />
      <h1>Marca la partitura</h1>
      <p className="mu">Arrastra el dedo sobre la foto para encerrar los pentagramas.</p>
      <p className="mu">Después puedes mover el cuadro o estirarlo desde las esquinas.</p>
      <div className="recorte" onPointerDown={empezar} onPointerMove={seguir} onPointerUp={soltar} onPointerCancel={soltar}>
        <img src={foto.src} alt="Partitura elegida" draggable="false" />
        {c && (
          <div className="marco" style={{ left: pct(c.x0), top: pct(c.y0), width: pct(c.x1 - c.x0), height: pct(c.y1 - c.y0) }}>
            <i /><i /><i /><i />
          </div>
        )}
      </div>
      <h2>¿Qué partitura es?</h2>
      <div className="g g2">
        <button className={tipo === 'piano' ? 'on' : ''} onClick={() => setTipo('piano')}>Piano sencillo</button>
        <button className={tipo === 'himno' ? 'on' : ''} onClick={() => setTipo('himno')}>Himnario</button>
      </div>
      {tipo === 'himno' && (
        <>
          <p className="mu">Lee solo la melodía (las notas de arriba). Marca desde el primer pentagrama de sol.</p>
          <label className="campo">Símbolos junto a la clave de sol
            <select value={armadura} onChange={(e) => setArmadura(+e.target.value)}>
              <option value="0">Ninguno</option>
              {[-1, -2, -3, -4].map((n) => <option key={n} value={n}>{-n} {n === -1 ? 'bemol' : 'bemoles'} (♭)</option>)}
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'sostenido' : 'sostenidos'} (♯)</option>)}
            </select>
          </label>
        </>
      )}
      <button className="main" disabled={ocupado || !marcado}
        onClick={() => onLeer({ x: c.x0, y: c.y0, w: c.x1 - c.x0, h: c.y1 - c.y0 }, opciones)}>Leer lo marcado</button>
      <div className="g g2">
        <button disabled={ocupado || !c} onClick={() => setC(null)}>Borrar marca</button>
        <button disabled={ocupado} onClick={() => onLeer(TODO, opciones)}>Leer toda la foto</button>
      </div>
      {estado && <p className="box" aria-live="polite">{estado}</p>}
    </>
  )
}
