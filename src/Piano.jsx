export default function Piano({ lista }) {
  const marcas = new Map(lista.map((x, i) => [x.p, i + 1]))
  const root = lista[0].p
  const blancas = [], negras = []
  for (let i = 0; i < 24; i++) {
    const punto = marcas.has(i) && <span className={`dot ${i % 12 === root % 12 ? 'r' : ''}`}>{marcas.get(i)}</span>
    if ([1, 3, 6, 8, 10].includes(i % 12)) {
      negras.push(<div key={i} className="b" style={{ left: `calc(${(blancas.length * 100) / 14}% - 2.3%)` }}>{punto}</div>)
    } else blancas.push(<div key={i} className="w">{punto}</div>)
  }
  return <div className="piano">{blancas}{negras}</div>
}
