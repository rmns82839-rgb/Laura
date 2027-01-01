import { useState } from 'react'
import { S, name, notes, roots } from './teoria.js'
import { play } from './audio.js'
import Piano from './Piano.jsx'
import Volver from './Volver.jsx'

function acordes(n) {
  return n.map((_, i) => {
    const t = [0, 2, 4].map((j) => {
      const q = n[(i + j) % 7]
      return { n: q.n, p: q.p + (i + j > 6 ? 12 : 0) }
    })
    const a = t[1].p - t[0].p, b = t[2].p - t[0].p
    return { t, nombre: t[0].n + (b === 6 ? ' dim' : b === 8 ? ' aum' : a === 3 ? ' m' : '') }
  })
}

export default function Escalas({ onBack }) {
  const [s, setS] = useState(null)
  const [r, setR] = useState(null)
  const [ch, setCh] = useState(null)

  if (s === null) return (
    <>
      <Volver onClick={onBack} />
      <h1>Escalas en el piano</h1>
      <p>Una <b>escala</b> es la familia de notas que suenan bien juntas en una canción. Empieza por el nivel 1.</p>
      <div className="g">
        {S.map((x, i) => (
          <button key={x.n} onClick={() => setS(i)}><b>{x.lv}: {x.n}</b><br /><small>{x.d}</small></button>
        ))}
      </div>
    </>
  )

  const esc = S[s]
  if (r === null) return (
    <>
      <Volver onClick={() => setS(null)} />
      <h1>{esc.n}</h1>
      <p>¿En qué tono vas a cantar? Van del más fácil al más difícil.</p>
      <div className="g g3">
        {roots(esc).map(({ r: x }) => <button key={x.join()} onClick={() => setR(x)}><b>{name(...x)}</b></button>)}
      </div>
    </>
  )

  const n = notes(esc, r)
  const seq = [...n, { n: n[0].n, p: r[1] + 12 }]
  const lista = n.length === 7 ? acordes(n) : []
  const c = ch === null ? null : lista[ch]
  const visibles = c ? c.t.map((x) => ({ n: x.n, p: x.p - (c.t[2].p > 23 ? 12 : 0) })) : n

  return (
    <>
      <Volver onClick={() => { setR(null); setCh(null) }} />
      <h1>{name(...r)} {esc.n.toLowerCase()}</h1>
      <p className="mu">{c ? `Acorde ${c.nombre}: toca estas 3 teclas a la vez.` : 'Toca las teclas en el orden de los números. La naranja es la nota principal.'}</p>
      <Piano lista={visibles} />
      <div className={`g ${n.length === 7 && !c ? 'g4' : 'g3'}`} style={{ marginTop: 12 }}>
        {visibles.map((x, i) => <div key={i} className="box c"><small>{i + 1}</small><br /><b>{x.n}</b></div>)}
      </div>
      <button className="main" onClick={() => play((c ? visibles : seq).map((x) => x.p), !!c)}>
        {c ? '▶ Escuchar acorde' : '▶ Escuchar escala'}
      </button>
      {c && <button className="main" onClick={() => setCh(null)}>Ver la escala completa</button>}
      <h2>La receta</h2>
      <div className="box">
        Desde {n[0].n}, cuenta teclas hacia la derecha (blancas y negras). Avanza: <b>{seq.slice(1).map((x, i) => x.p - seq[i].p).join(' · ')}</b>
      </div>
      {lista.length > 0 && (
        <>
          <h2>Acordes para acompañarte</h2>
          <p className="mu">Empieza con los grados 1, 4 y 5. La «m» significa menor.</p>
          <div className="g g4">
            {lista.map((x, i) => (
              <button key={i} className={ch === i ? 'on' : ''} onClick={() => { setCh(i); play(x.t.map((q) => q.p), true); scrollTo(0, 0) }}>
                <small>{i + 1}</small><br /><b>{x.nombre}</b>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  )
}
