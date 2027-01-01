// Muestra cada acorde encima de su sílaba, sin partir palabras entre dos renglones
function palabras(trozos, pasos) {
  const salida = [[]]
  for (const t of trozos) {
    let acorde = t.paso >= 0 ? pasos[t.paso].t : ''
    for (const parte of (t.texto || '').split(/(\s+)/)) {
      if (/^\s+$/.test(parte)) { if (salida.at(-1).length) salida.push([]); continue }
      if (!parte) continue
      salida.at(-1).push({ acorde, texto: parte })
      acorde = ''
    }
    if (acorde) salida.at(-1).push({ acorde, texto: '' })
  }
  return salida.filter((p) => p.length)
}

export default function VistaAcordes({ pasos, lineas }) {
  if (!lineas.length) return null
  return (
    <>
      <h2>Vista previa</h2>
      <div className="box vista">
        {lineas.map((trozos, i) => (
          <div key={i} className="renglon">
            {palabras(trozos, pasos).map((p, j) => (
              <span key={j} className="pal">
                {p.map((s, k) => <span key={k} className="sil"><b>{s.acorde || '\u00a0'}</b><span>{s.texto || '\u00a0'}</span></span>)}
              </span>
            ))}
          </div>
        ))}
      </div>
    </>
  )
}
