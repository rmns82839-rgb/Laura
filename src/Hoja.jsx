import { useEffect, useRef } from 'react'
import { Nota, Silencio } from './Figura.jsx'
import { dura } from './figuras.js'
import { NOMBRES } from './partitura.js'
import { useVertical } from './useVertical.js'
import { COLORES } from './colores.js'

const ANCHO = 36, MARGEN = 44, ALTO = 124, BASE = 82 // BASE: línea de abajo (Mi)
const yDe = (grado) => BASE - (grado - 2) * 5

// Pentagrama: dibuja las notas, marca la elegida y la mantiene a la vista
// guia: todo en gris, la nota que toca resaltada y las ya cantadas en verde
export default function Hoja({ notas, sel, compas, onTocar, guia, onElegir }) {
  const porFila = useVertical() ? 8 : 20
  const total = MARGEN + porFila * ANCHO
  const caja = useRef(null)
  // al editar hace falta un espacio libre al final para el "+"
  const filas = onTocar ? Math.floor(notas.length / porFila) + 1 : Math.max(1, Math.ceil(notas.length / porFila))

  useEffect(() => {
    const alto = caja.current.scrollHeight / filas
    const y = Math.floor(sel / porFila) * alto
    if (y < caja.current.scrollTop || y + alto > caja.current.scrollTop + caja.current.clientHeight) caja.current.scrollTop = y
  }, [sel, filas, porFila])

  // barras de compás según los tiempos acumulados
  let suma = 0
  const barras = notas.map((p) => { suma += dura(p.fig, p.punto); return suma % compas === 0 })

  const tocar = (e, fila) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) * total) / r.width
    const y = ((e.clientY - r.top) * ALTO) / r.height
    onTocar(
      Math.min(notas.length, fila * porFila + Math.max(0, Math.min(porFila - 1, Math.floor((x - MARGEN) / ANCHO)))),
      Math.max(0, Math.min(13, Math.round((BASE - y) / 5) + 2)),
    )
  }

  return (
    <div className="hojas" ref={caja}>
      {Array.from({ length: filas }, (_, f) => (
        <svg key={f} viewBox={`0 0 ${total} ${ALTO}`} onClick={onTocar && ((e) => tocar(e, f))}>
          {[0, 1, 2, 3, 4].map((l) => <line key={l} x1="4" x2={total - 2} y1={BASE - l * 10} y2={BASE - l * 10} className="raya" />)}
          <path className="clave" d="M22 96c-2 5-11 4-10-2m10 2c5-5-6-52 0-60c5-8 11 6 0 16c-13 11-16 16-13 24c4 10 24 9 22-3c-2-10-18-9-17 1c0 4 3 6 6 7" />
          {notas.slice(f * porFila, (f + 1) * porFila).map((p, c) => {
            const i = f * porFila + c, x = MARGEN + c * ANCHO + 14, y = yDe(p.grado)
            const propio = COLORES[p.grado % 7]
            const color = !guia || i === sel ? propio : i < sel ? '#2f8f62' : '#b9b4c4'
            return (
              <g key={i} className={guia && i !== sel ? 'apagada' : ''} onClick={onElegir && (() => onElegir(i))}>
                {onElegir && <rect x={x - 14} y="0" width={ANCHO} height={ALTO} fill="transparent" />}
                {i === sel && <rect x={x - 14} y="4" width={ANCHO - 4} height={ALTO - 8} rx="6" className="marca" />}
                {p.silencio ? <Silencio x={x} y={BASE - 20} fig={p.fig} punto={p.punto} /> : <g style={{ color }} transform={guia && i === sel ? `translate(${x} ${y}) scale(1.25) translate(${-x} ${-y})` : undefined}>
                  {(p.grado === 0 || p.grado >= 12) && <line x1={x - 10} x2={x + 10} y1={yDe(p.grado === 0 ? 0 : 12)} y2={yDe(p.grado === 0 ? 0 : 12)} className="raya" />}
                  {p.alt && <text x={x - 14} y={y + 4} className="alt">{p.alt === '#' ? '♯' : '♭'}</text>}
                  <Nota x={x} y={y} fig={p.fig} punto={p.punto} abajo={p.grado >= 6} />
                </g>}
                <text x={x} y={ALTO - 16} className="silaba">{p.letra.trim()}</text>
                <text x={x} y={ALTO - 4} className="nombre" style={{ fill: color }}>{p.silencio ? '' : NOMBRES[p.grado % 7]}</text>
                {barras[i] && <line x1={x + 20} x2={x + 20} y1={BASE - 40} y2={BASE} className="raya" />}
              </g>
            )
          })}
          {onTocar && notas.length >= f * porFila && notas.length < (f + 1) * porFila && (
            <text x={MARGEN + (notas.length % porFila) * ANCHO + 14} y={BASE - 14} className="mas">+</text>
          )}
        </svg>
      ))}
    </div>
  )
}
