import { useState } from 'react'
import { Interruptor } from './ui.jsx'
import { cambiarManual, useOrganetaReal } from './organeta.js'
import { tecla } from './audio.js'
import { useVertical } from './useVertical.js'
import { colorDeTecla } from './colores.js'

const NOMBRES = ['Do', '', 'Re', '', 'Mi', 'Fa', '', 'Sol', '', 'La', '', 'Si']
const MOD = (i) => ((i % 12) + 12) % 12
const NEGRA = (i) => [1, 3, 6, 8, 10].includes(MOD(i))

// En vertical se ven 8 teclas blancas, corridas hasta donde estén las notas
function ventana(notas) {
  if (!notas.length) return 0
  const min = Math.min(...notas), max = Math.max(...notas)
  if (max <= 12) return 0
  if (min >= 12) return 12
  return NEGRA(min) ? min - 1 : min
}

// lista: teclas numeradas. guia: teclas de la escala. activas: las que toca hundir ahora.
export default function Piano({ lista = [], guia = [], activas = [], externas = [], nombres, base = 0, onTecla, conectada, interruptor, onOrganeta }) {
  // cada dedo se sigue por separado para pintar todas las teclas hundidas
  const [dedos, setDedos] = useState({})
  const vertical = useVertical()
  const real = useOrganetaReal(onOrganeta)
  // con la organeta conectada se ven sus 5 octavas (61 teclas, de Do2 a Do7)
  const completo = conectada || real.cable || real.manual
  const desde = completo ? -24 : vertical ? ventana(activas.length ? activas : lista.map((x) => x.p)) : 0
  const cuantas = completo ? 36 : vertical ? 8 : 14
  const hundidas = new Set([...Object.values(dedos), ...externas, ...(completo ? real.sostenidas.map((x) => x - 60) : [])])
  const marcas = new Map(lista.map((x, i) => [x.p, i + 1]))
  const suaves = new Set(guia.map((x) => MOD(x.p)))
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
      ? <span className={`dot ${MOD(i) === MOD(root) ? 'r' : ''}`}>{n}</span>
      : suaves.has(MOD(i)) && <span className="guia" />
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
          {completo
            ? MOD(i) === 0 && <small>{i === 0 ? '●' : ''}Do</small>
            : nombres && <small>{NOMBRES[MOD(i)]}{i >= 12 ? "'" : ''}</small>}
        </div>,
      )
    }
  }
  return (
    <>
      <div className={completo ? 'piano completo' : 'piano'} onContextMenu={(e) => e.preventDefault()}>{blancas}{negras}</div>
      {completo && vertical && <p className="mu giro">Gira el celular para ver las teclas más grandes.</p>}
      {(interruptor === true || (interruptor === 'encendido' && real.manual)) && (real.cable
        ? <p className="mu giro">Organeta conectada por cable.</p>
        : <Interruptor activo={real.manual} onCambio={cambiarManual}>Organeta conectada</Interruptor>)}
    </>
  )
}
