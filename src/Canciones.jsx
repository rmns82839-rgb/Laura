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

  // abre el formulario; un himno del libro se guarda como copia propia
  const editar = (c) => { setActual(null); setForm({ ...c }) }

  if (actual) {
    const principal = leer(actual.texto, actual.tipo)
    const juegos = [{ nombre: actual.tipo === 'acordes' ? 'Acordes' : 'Melodía', ...principal }]
    if (actual.tipo === 'acordes' && actual.melodia?.trim()) {
      juegos.push({ nombre: 'Melodía', ...leer(actual.melodia, 'notas') })
    }
    return <Guia titulo={actual.titulo} juegos={juegos} onBack={() => setActual(null)} onEditar={() => editar(actual)} />
  }

  if (form) {
    const { pasos, errores } = leer(form.texto, form.tipo)
    const melodia = leer(form.tipo === 'acordes' ? form.melodia || '' : '', 'notas')
    const malaMelodia = melodia.errores.length > 0 || (melodia.lineas.length > 0 && !form.melodia.includes('['))
    const listo = form.titulo.trim() && pasos.length && !errores.length && !malaMelodia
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
        {form.tipo === 'acordes' && (
          <>
            <h2>Melodía (opcional)</h2>
            <textarea rows="5" placeholder="Pega aquí las líneas de notas del libro" value={form.melodia || ''}
              onChange={(e) => cambiar({ melodia: e.target.value })} />
          </>
        )}
        {malaMelodia && <p className="box">En la melodía deja solo notas, sin letra ni acordes como Am.</p>}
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
      <button className="main" onClick={() => setForm({ titulo: '', tipo: 'acordes', texto: '', melodia: '' })}>+ Agregar canción</button>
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
      <p className="mu">Toca «Completar» para pegarle letra y melodía. Queda solo en tu celular.</p>
      <div className="g">
        {HIMNARIO.map((c) => (
          <div key={c.titulo} className="g fila">
            <button onClick={() => setActual(mias.find((x) => x.titulo === c.titulo) ?? c)}><b>{c.titulo}</b></button>
            <button onClick={() => editar(mias.find((x) => x.titulo === c.titulo) ?? c)}>Completar</button>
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
