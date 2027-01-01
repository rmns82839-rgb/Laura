import { useState } from 'react'
import { CLASICAS, HIMNARIO, leer } from './canciones.js'
import Guia from './Guia.jsx'
import Volver from './Volver.jsx'

const CLAVE = 'mis-canciones'
const cargar = () => {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || [] } catch { return [] }
}

export default function Canciones({ onBack }) {
  const [mias, setMias] = useState(cargar)
  const [actual, setActual] = useState(null)
  const [form, setForm] = useState(null)
  const [borrar, setBorrar] = useState(false)

  const guardar = (lista) => {
    setMias(lista)
    localStorage.setItem(CLAVE, JSON.stringify(lista))
  }

  if (actual) {
    const { pasos, lineas } = leer(actual.texto, actual.tipo)
    return <Guia titulo={actual.titulo} lineas={lineas} onBack={() => setActual(null)} juegos={[{ nombre: actual.titulo, pasos }]} />
  }

  if (form) {
    const { pasos, errores } = leer(form.texto, form.tipo)
    const listo = form.titulo.trim() && pasos.length && !errores.length
    const cambiar = (x) => { setForm({ ...form, ...x }); setBorrar(false) }
    return (
      <>
        <Volver onClick={() => { setForm(null); setBorrar(false) }} />
        <h1>{form.id ? 'Editar canción' : 'Nueva canción'}</h1>
        <input placeholder="Nombre del himno o coro" value={form.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} />
        <div className="g g2">
          {[['acordes', 'Acordes'], ['notas', 'Melodía']].map(([id, n]) => (
            <button key={id} className={form.tipo === id ? 'on' : ''} onClick={() => cambiar({ tipo: id })}>{n}</button>
          ))}
        </div>
        <textarea rows="6" placeholder={form.tipo === 'acordes' ? '[Sol]Primera línea [Do]de la letra' : "[Sol]Pri[La]me[Si]ra"}
          value={form.texto} onChange={(e) => cambiar({ texto: e.target.value })} />
        <p className="mu">Puedes pegar el texto como en el libro, con los acordes encima de la letra. Sirve C D E o Do Re Mi.</p>
        <p className="mu">Si un acorde queda corrido, ponlo entre corchetes: [G]Pala[D]bra. En melodía, Do' es el Do agudo.</p>
        {errores.length > 0 && <p className="box">No entiendo: {errores.join(', ')}</p>}
        <button className="main" disabled={!listo} onClick={() => {
          const c = { ...form, id: form.id || String(Date.now()) }
          guardar([...mias.filter((x) => x.id !== c.id), c])
          setForm(null)
        }}>Guardar</button>
        {form.id && (
          <button className="main" onClick={() => {
            if (!borrar) return setBorrar(true)
            guardar(mias.filter((x) => x.id !== form.id))
            setForm(null); setBorrar(false)
          }}>{borrar ? 'Toca otra vez para borrar' : 'Borrar canción'}</button>
        )}
      </>
    )
  }

  return (
    <>
      <Volver onClick={onBack} />
      <h1>Canciones</h1>
      <button className="main" onClick={() => setForm({ titulo: '', tipo: 'acordes', texto: '' })}>+ Agregar canción</button>
      {mias.length > 0 && <h2>Mis canciones</h2>}
      <div className="g">
        {mias.map((c) => (
          <div key={c.id} className="g fila">
            <button onClick={() => setActual(c)}><b>{c.titulo}</b></button>
            <button onClick={() => setForm(c)}>Editar</button>
          </div>
        ))}
      </div>
      <h2>Acordes del himnario</h2>
      <p className="mu">Toca «Copiar» para pegarle la letra. Queda solo en tu celular.</p>
      <div className="g">
        {HIMNARIO.map((c) => (
          <div key={c.titulo} className="g fila">
            <button onClick={() => setActual(c)}><b>{c.titulo}</b></button>
            <button onClick={() => setForm({ ...c })}>Copiar</button>
          </div>
        ))}
      </div>
      <h2>Para practicar</h2>
      <div className="g">
        {CLASICAS.map((c) => <button key={c.id} onClick={() => setActual(c)}><b>{c.titulo}</b></button>)}
      </div>
    </>
  )
}
