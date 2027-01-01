import { useContext, useState } from 'react'
import Horizontal from './Horizontal.jsx'
import Descargar from './Descargar.jsx'
import { Navegacion } from './navegacion.js'
import { Panel } from './ui.jsx'

export default function Volver({ onClick, titulo }) {
  const { menu, vista, ir } = useContext(Navegacion)
  const [abierto, setAbierto] = useState(false)
  return (
    <header className="cabeza">
      <button className="volver" onClick={onClick}>← Volver</button>
      {titulo ? <h1>{titulo}</h1> : <span />}
      <Horizontal />
      <button className="icono-boton" aria-label="Menú" onClick={() => setAbierto(true)}>☰</button>
      {abierto && (
        <Panel lado titulo="Menú" onCerrar={() => setAbierto(false)}>
          <nav className="menu-lista">
            <button onClick={() => ir(null)}><span>⌂</span>Inicio</button>
            {menu.map(([id, nombre, , , icono]) => (
              <button key={id} className={vista === id ? 'on' : ''} onClick={() => { setAbierto(false); ir(id) }}><span>{icono}</span>{nombre}</button>
            ))}
          </nav>
          <Descargar />
        </Panel>
      )}
    </header>
  )
}
