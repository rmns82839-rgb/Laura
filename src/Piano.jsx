import { tecla } from './audio.js'

// lista: teclas numeradas. guia: teclas de la escala (punto suave).
// tocable: responde al instante y admite varios dedos.
export default function Piano({ lista = [], guia = [], nombres, base = 0 }) {
  const marcas = new Map(lista.map((x, i) => [x.p % 24, i + 1]))
  const suaves = new Set(guia.map((x) => x.p % 12))
  const root = lista[0]?.p
  const blancas = [], negras = []
  for (let i = 0; i < 24; i++) {
    const n = marcas.get(i)
    const punto = n
      ? <span className={`dot ${i % 12 === root % 12 ? 'r' : ''}`}>{n}</span>
      : suaves.has(i % 12) && <span className="guia" />
    const sonar = () => tecla(i + base)
    const eventos = { onPointerDown: sonar } // cada dedo suena, sirve para acordes
    if ([1, 3, 6, 8, 10].includes(i % 12)) {
      negras.push(<div key={i} className="b" {...eventos} style={{ left: `calc(${(blancas.length * 100) / 14}% - 2.3%)` }}>{punto}</div>)
    } else {
      blancas.push(
        <div key={i} className="w" {...eventos}>
          {punto}
          {nombres && <small>{['Do', '', 'Re', '', 'Mi', 'Fa', '', 'Sol', '', 'La', '', 'Si'][i % 12]}</small>}
        </div>,
      )
    }
  }
  return <div className="piano" onContextMenu={(e) => e.preventDefault()}>{blancas}{negras}</div>
}
