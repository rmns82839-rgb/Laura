import { useEffect } from 'react'
import { useRecordado } from './useRecordado.js'

export function Interruptor({ activo, onCambio, children }) {
  return (
    <button type="button" role="switch" aria-checked={activo} className="interruptor" onClick={() => onCambio(!activo)}>
      <span>{children}</span><i />
    </button>
  )
}

// Panel que sale desde abajo o desde un lado, encima de la pantalla
export function Panel({ titulo, lado, onCerrar, children }) {
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])
  return (
    <div className="velo" onClick={onCerrar}>
      <div className={`panel-flota ${lado ? 'lado' : ''}`} role="dialog" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <div className="panel-cabeza"><b>{titulo}</b><button className="icono-boton" aria-label="Cerrar" onClick={onCerrar}>✕</button></div>
        {children}
      </div>
    </div>
  )
}

// Sección desplegable que recuerda si estaba abierta
export function Plegable({ clave, titulo, cuantas, abierta = false, children }) {
  const [abierto, setAbierto] = useRecordado(`plegable:${clave}`, abierta)
  return (
    <section className={`plegable ${abierto ? 'abierto' : ''}`}>
      <button className="plegable-titulo" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        <span>{titulo}</span>{cuantas > 0 && <em>{cuantas}</em>}<i />
      </button>
      {abierto && <div className="plegable-cuerpo">{children}</div>}
    </section>
  )
}
