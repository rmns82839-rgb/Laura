import { useState } from 'react'
import { tecla } from './audio.js'

const NOMBRES = ['Do', '', 'Re', '', 'Mi', 'Fa', '', 'Sol', '', 'La', '', 'Si']

// lista: teclas numeradas. guia: teclas de la escala. activas: las que toca hundir ahora.
export default function Piano({ lista = [], guia = [], activas = [], nombres, base = 0, onTecla }) {
  // cada dedo se sigue por separado para pintar todas las teclas hundidas
  const [dedos, setDedos] = useState({})
  const hundidas = new Set(Object.values(dedos))
  const marcas = new Map(lista.map((x, i) => [x.p % 24, i + 1]))
  const suaves = new Set(guia.map((x) => x.p % 12))
  const ahora = new Set(activas)
  const root = lista[0]?.p
  const blancas = [], negras = []

  const soltar = (e) => {
    const id = e.pointerId
    setDedos((d) => { const n = { ...d }; delete n[id]; return n })
  }

  for (let i = 0; i < 24; i++) {
    const n = marcas.get(i)
    const punto = n
      ? <span className={`dot ${i % 12 === root % 12 ? 'r' : ''}`}>{n}</span>
      : suaves.has(i % 12) && <span className="guia" />
    const eventos = {
      onPointerDown: (e) => {
        const id = e.pointerId
        tecla(i + base)
        setDedos((d) => ({ ...d, [id]: i }))
        onTecla?.(i)
      },
      onPointerUp: soltar,
      onPointerCancel: soltar,
      onPointerLeave: soltar,
    }
    const clase = `${ahora.has(i) ? 'ahora' : ''} ${hundidas.has(i) ? 'press' : ''}`
    if ([1, 3, 6, 8, 10].includes(i % 12)) {
      negras.push(<div key={i} className={`b ${clase}`} {...eventos} style={{ left: `calc(${(blancas.length * 100) / 14}% - 2.3%)` }}>{punto}</div>)
    } else {
      blancas.push(
        <div key={i} className={`w ${clase}`} {...eventos}>
          {punto}
          {nombres && <small>{NOMBRES[i % 12]}</small>}
        </div>,
      )
    }
  }
  return <div className="piano" onContextMenu={(e) => e.preventDefault()}>{blancas}{negras}</div>
}
