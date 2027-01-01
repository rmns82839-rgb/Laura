import { useRecordado } from './useRecordado.js'
import { useState } from 'react'
import { S, name, notes, roots } from './teoria.js'
import { play } from './audio.js'
import Piano from './Piano.jsx'
import Guia from './Guia.jsx'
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
  const [s, setS] = useRecordado('nivel', null)
  const [r, setR] = useRecordado('tono', null)
  const [ch, setCh] = useRecordado('acorde', null)
  const [tocar, setTocar] = useRecordado('practicar', false)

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

  const titulo = `${name(...r)} ${esc.n.toLowerCase()}`
  if (tocar) {
    const paso = (notas) => ({ t: notas.n, k: [notas.p], d: 1 })
    const subida = seq.map(paso)
    const juegos = [{ nombre: 'Notas', pasos: [...subida, ...subida.slice(0, -1).reverse()] }]
    if (lista.length) juegos.push({
      nombre: 'Acordes 1 4 5',
      pasos: [0, 3, 4, 0].map((g) => {
        const t = lista[g].t, baja = t[2].p > 23 ? 12 : 0
        return { t: lista[g].nombre, k: t.map((q) => q.p - baja), d: 2 }
      }),
    })
    return <Guia titulo={titulo} juegos={juegos} onBack={() => setTocar(false)} />
  }
  const enAcorde = new Set(c?.t.map((x) => x.n))

  return (
    <div className="pantalla">
      <Volver onClick={() => { setR(null); setCh(null) }} titulo={titulo} />
      <div className={`detalle ${lista.length ? '' : 'sin-acordes'}`}>
        <div className="fijo">
          <p className="mu">{c ? `Acorde ${c.nombre}: toca las 3 teclas a la vez.` : 'Sigue los números. La naranja es la principal.'}</p>
          <Piano lista={visibles} guia={c ? n : []} interruptor />
          <div className="notas" style={{ gridTemplateColumns: `repeat(${n.length}, minmax(0, 1fr))` }}>
            {n.map((x, i) => <div key={i} className={`box c ${enAcorde.has(x.n) ? 'sel' : ''}`}><b>{x.n}</b></div>)}
          </div>
        </div>
        <div className="panel">
          <div className="g g2 acciones">
            <button className="main" onClick={() => play((c ? visibles : seq).map((x) => x.p), !!c)}>
              {c ? '▶ Escuchar acorde' : '▶ Escuchar escala'}
            </button>
            <button className="main" onClick={() => setTocar(true)}>Practicar guiado</button>
          </div>
          {lista.length > 0 && (
            <>
              <h2>Acordes para acompañarte</h2>
              <p className="mu">Empieza con los grados 1, 4 y 5. La «m» significa menor.</p>
              <div className="g g4 acordes">
                {lista.map((x, i) => (
                  <button key={i} className={ch === i ? 'on' : ''} onClick={() => { setCh(i); play(x.t.map((q) => q.p), true) }}>
                    <small>{i + 1}</small><br /><b>{x.nombre}</b>
                  </button>
                ))}
                <button className={ch === null ? 'on' : ''} onClick={() => { setCh(null); play(seq.map((x) => x.p)) }}><b>Escala completa</b></button>
              </div>
            </>
          )}
          <h2>La receta</h2>
          <div className="box">
            Desde {n[0].n}, cuenta teclas hacia la derecha <span className="nw">(blancas y negras)</span>. Avanza: <b>{seq.slice(1).map((x, i) => x.p - seq[i].p).join(' · ')}</b>
          </div>
        </div>
      </div>
    </div>
  )
}
