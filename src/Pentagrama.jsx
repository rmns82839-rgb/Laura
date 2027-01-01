import { useState } from 'react'
import Volver from './Volver.jsx'
import MiFoto from './MiFoto.jsx'
import { Icono } from './Figura.jsx'
import Hoja from './Hoja.jsx'
import { FIGURAS, dura, nombreFigura } from './figuras.js'
import { NOMBRES, aNotas, aTexto } from './partitura.js'
import { leer } from './canciones.js'
import { useCompas } from './useCompas.js'
import { sostener } from './audio.js'
import { Plegable } from './ui.jsx'

export default function Pentagrama({ nombre, texto, pulso, compas, onCambio, onPulso, onCompas, onBack }) {
  const [notas, setNotas] = useState(() => aNotas(texto))
  const [sel, setSel] = useState(notas.length)
  const [figura, setFigura] = useState({ fig: 'n', punto: false })
  const [historia, setHistoria] = useState([])
  const [auto, setAuto] = useState(false)
  const actual = notas[sel]
  const vista = actual ?? figura

  useCompas({
    activo: auto, pasos: leer(aTexto(notas), 'notas').pasos, desde: 0, pulso, compas, metronomo: false,
    alPaso: setSel, alFin: () => { setAuto(false); setSel(notas.length) },
  })

  const poner = (lista) => {
    setHistoria([...historia.slice(-30), notas])
    setNotas(lista)
    onCambio(aTexto(lista))
  }
  const cambiar = (x) => poner(notas.map((p, i) => (i === sel ? { ...p, ...x } : p)))
  const sonar = (p) => { if (!p.silencio) sostener(leer(aTexto([p]), 'notas').pasos[0].k[0], 0.4) }

  // tocar el pentagrama: pone o mueve la nota donde cayó el dedo
  const tocar = (n, grado) => {
    setAuto(false)
    const nueva = n === notas.length
    const p = nueva ? { ...figura, grado, alt: '', silencio: false, letra: '', salto: false } : { ...notas[n], grado, silencio: false }
    // tocar otra nota solo la selecciona; tocar la elegida la sube o baja
    if (!nueva && n !== sel) { setSel(n); return sonar(notas[n]) }
    poner(nueva ? [...notas, p] : notas.map((q, i) => (i === n ? p : q)))
    setSel(nueva ? n + 1 : n)
    sonar(p)
  }

  const elegirFigura = (x) => { setFigura({ ...figura, ...x }); if (actual) cambiar(x) }
  const silencio = () => {
    if (actual) return cambiar({ silencio: !actual.silencio })
    poner([...notas, { ...figura, grado: 0, alt: '', silencio: true, letra: '', salto: false }])
    setSel(notas.length + 1)
  }

  const resto = notas.reduce((t, p) => t + dura(p.fig, p.punto), 0) % compas

  return (
    <div className="partitura">
      <Volver onClick={onBack} />
      <h1>Pentagrama</h1>
      <Plegable clave="ayuda-pentagrama" titulo="¿Cómo se usa?">
        <p className="mu">Toca el pentagrama para poner una nota. Toca una nota para elegirla y vuelve a tocar arriba o abajo para moverla.</p>
      </Plegable>
      <MiFoto nombre={nombre} />
      <Hoja notas={notas} sel={sel} compas={compas} onTocar={tocar} />
      <p className="estado">
        {actual ? `Nota ${sel + 1}: ${actual.silencio ? 'Silencio' : NOMBRES[actual.grado % 7]}, ${nombreFigura(actual)}` : `Siguiente: ${nombreFigura(figura)}`}
        {resto > 0 ? ` · al compás le faltan ${String(compas - resto).replace('.', ',')}` : ''}
      </p>
      <div className="g g3">
        {FIGURAS.map((x) => (
          <button key={x.id} className={`fig ${vista.fig === x.id ? 'on' : ''}`} onClick={() => elegirFigura({ fig: x.id })}>
            <Icono fig={x.id} />{x.nombre}
          </button>
        ))}
        <button className={`fig ${actual?.silencio ? 'on' : ''}`} onClick={silencio}><Icono fig={vista.fig} silencio />Silencio</button>
        <button className={vista.punto ? 'on' : ''} onClick={() => elegirFigura({ punto: !vista.punto })}>Puntillo</button>
        <button disabled={!actual || actual.silencio} className={actual?.alt === '#' ? 'on' : ''} onClick={() => cambiar({ alt: actual.alt === '#' ? '' : '#' })}>Sostenido ♯</button>
        <button disabled={!actual || actual.silencio} className={actual?.alt === 'b' ? 'on' : ''} onClick={() => cambiar({ alt: actual.alt === 'b' ? '' : 'b' })}>Bemol ♭</button>
      </div>
      <input placeholder="Sílaba de la nota elegida" disabled={!actual} value={actual?.letra ?? ''} onChange={(e) => cambiar({ letra: e.target.value })} />
      <Plegable clave="mas-pentagrama" titulo="Borrar, insertar y tempo">
      <div className="g g2">
        <button disabled={!notas.length} onClick={() => { const n = actual ? sel : notas.length - 1; poner(notas.filter((_, i) => i !== n)); setSel(n) }}>Borrar nota</button>
        <button disabled={!historia.length} onClick={() => { const a = historia[historia.length - 1]; setHistoria(historia.slice(0, -1)); setNotas(a); onCambio(aTexto(a)); setSel(Math.min(sel, a.length)) }}>Deshacer</button>
        <button disabled={!actual} onClick={() => poner([...notas.slice(0, sel), { ...actual, letra: '', salto: false }, ...notas.slice(sel)])}>Insertar antes</button>
        <button onClick={() => { setAuto(false); setSel(notas.length) }}>Ir al final</button>
        <button onClick={() => onCompas(compas === 4 ? 3 : compas === 3 ? 2 : 4)}>Compás {compas}/4</button>
        <label className="pulso"><span>Pulso <b>{pulso}</b></span>
          <input type="range" min="40" max="180" step="2" value={pulso} onChange={(e) => onPulso(+e.target.value)} />
        </label>
      </div>
      </Plegable>
      <button className="main" disabled={!notas.length} onClick={() => setAuto(!auto)}>{auto ? '❚❚ Detener' : '▶ Escuchar'}</button>
      <button className="main" onClick={onBack}>Listo</button>
    </div>
  )
}
