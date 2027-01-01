import { useState } from 'react'
import { tecla } from './audio.js'
import { useVertical } from './useVertical.js'
import { colorDeTecla } from './colores.js'

const NOMBRES = ['Do', '', 'Re', '', 'Mi', 'Fa', '', 'Sol', '', 'La', '', 'Si']
const NEGRA = (i) => [1, 3, 6, 8, 10].includes(i % 12)

// En vertical se ven 8 teclas blancas, corridas hasta donde estén las notas
function ventana(notas) {
  if (!notas.length) return 0
  const min = Math.min(...notas), max = Math.max(...notas)
  if (max <= 12) return 0
  if (min >= 12) return 12
  return NEGRA(min) ? min - 1 : min
}

// lista: teclas numeradas. guia: teclas de la escala. activas: las que toca hundir ahora.
export default function Piano({ lista = [], guia = [], activas = [], externas = [], nombres, base = 0, onTecla }) {
  // cada dedo se sigue por separado para pintar todas las teclas hundidas
  const [dedos, setDedos] = useState({})
  const vertical = useVertical()
  const desde = vertical ? ventana(activas.length ? activas : lista.map((x) => x.p)) : 0
  const cuantas = vertical ? 8 : 14
  const hundidas = new Set([...Object.values(dedos), ...externas])
  const marcas = new Map(lista.map((x, i) => [x.p, i + 1]))
  const suaves = new Set(guia.map((x) => x.p % 12))
  const ahora = new Set(activas)
  const root = lista[0]?.p
  const blancas = [], negras = []

  const soltar = (e) => {
    const id = e.pointerId
    setDedos((d) => { const n = { ...d }; delete n[id]; return n })
  }

  for (let i = desde; blancas.length < cuantas; i++) {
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
    if (NEGRA(i)) {
      negras.push(<div key={i} className={`b ${clase}`} {...eventos} style={{ '--nota': colorDeTecla(i), left: `calc(${(blancas.length * 100) / cuantas}% - ${32 / cuantas}%)`, width: `${64 / cuantas}%` }}>{punto}</div>)
    } else {
      blancas.push(
        <div key={i} className={`w ${clase}`} style={{ '--nota': colorDeTecla(i) }} {...eventos}>
          {punto}
          {nombres && <small>{NOMBRES[i % 12]}{i >= 12 ? "'" : ''}</small>}
        </div>,
      )
    }
  }
  return <div className="piano" onContextMenu={(e) => e.preventDefault()}>{blancas}{negras}</div>
}
