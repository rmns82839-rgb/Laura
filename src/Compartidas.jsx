import { useEffect, useState } from 'react'
import * as nube from './nube.js'

// Lista de canciones del grupo, dentro de la pantalla Canciones
export default function Compartidas({ onAbrir }) {
  const [codigo, setCodigo] = useState('')
  const [dentro, setDentro] = useState(!!nube.codigoGuardado())
  const [lista, setLista] = useState(nube.copiaGuardada)
  const [aviso, setAviso] = useState('')
  const [porBorrar, setPorBorrar] = useState(null)
  const admin = dentro && nube.rolGuardado() === 'admin'

  const actualizar = async () => {
    setAviso('Actualizando…')
    try { setLista(await nube.listar()); setAviso('') } catch (e) { setAviso(e.message) }
  }
  useEffect(() => { if (dentro) actualizar() }, [dentro])

  const entrar = async () => {
    setAviso('Revisando el código…')
    try { await nube.entrar(codigo.trim()); setAviso(''); setDentro(true) } catch (e) { setAviso(e.message) }
  }
  const borrar = async (c) => {
    if (porBorrar !== c.id) return setPorBorrar(c.id)
    try { await nube.borrar(c.id); setPorBorrar(null); await actualizar() } catch (e) { setAviso(e.message) }
  }

  return (
    <>
      <h2>Canciones del grupo</h2>
      {!dentro ? (
        <>
          <p className="mu">Escribe el código que te compartieron.</p>
          <input placeholder="Código del grupo" value={codigo} autoCapitalize="none" onChange={(e) => setCodigo(e.target.value)} />
          <button className="main" disabled={!codigo.trim()} onClick={entrar}>Entrar</button>
        </>
      ) : (
        <>
          {lista.length === 0 && <p className="mu">Todavía no hay canciones compartidas.</p>}
          <div className="g">
            {lista.map((c) => (admin ? (
              <div key={c.id} className="g fila">
                <button onClick={() => onAbrir(c)}><b>{c.titulo}</b></button>
                <button onClick={() => borrar(c)}>{porBorrar === c.id ? '¿Seguro?' : 'Borrar'}</button>
              </div>
            ) : <button key={c.id} onClick={() => onAbrir(c)}><b>{c.titulo}</b></button>))}
          </div>
          <div className="g g2">
            <button onClick={actualizar}>Actualizar</button>
            <button onClick={() => { nube.salir(); setLista([]); setDentro(false); setAviso('') }}>Salir del grupo</button>
          </div>
        </>
      )}
      {aviso && <p className="box" aria-live="polite">{aviso}</p>}
    </>
  )
}
