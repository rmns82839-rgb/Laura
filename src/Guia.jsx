import { useEffect, useRef, useState } from 'react'
import Piano from './Piano.jsx'
import Volver from './Volver.jsx'
import { tecla } from './audio.js'
import Oyente from './Oyente.jsx'
import OyenteAcorde from './OyenteAcorde.jsx'
import Conectar from './Conectar.jsx'
import { useCable } from './useOrganeta.js'

// juegos: [{ nombre, pasos: [{ t: 'Do', k: [0], d: 1 }] }]
export default function Guia({ titulo, juegos, onBack, onEditar }) {
  const [j, setJ] = useState(0)
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(false)
  const [seg, setSeg] = useState(1)
  const tocadas = useRef(new Set())
  const [ayuda, setAyuda] = useState(false)
  const [fuente, setFuente] = useState(null) // null, 'cable' o 'micro'
  const pasos = juegos[j].pasos
  const lineas = juegos[j].lineas ?? []
  const paso = pasos[i]
  // los pasos alargados conservan la línea del último que la tenía
  const linea = pasos.slice(0, i + 1).reduce((n, p) => p.linea ?? n, 0)

  const ir = (n) => {
    tocadas.current.clear()
    setI((n + pasos.length) % pasos.length)
  }

  // auto pasador: suena el paso y avanza según el temporizador
  useEffect(() => {
    if (!auto) return
    paso.k.forEach((k) => tecla(k))
    const t = setTimeout(() => {
      if (i + 1 < pasos.length) ir(i + 1)
      else { setAuto(false); ir(0) }
    }, seg * 1000 * (paso.d || 1))
    return () => clearTimeout(t)
  }, [auto, i, j])

  // sin auto: avanza cuando hundes las teclas correctas
  const alTocar = (k) => {
    if (auto || !paso.k.includes(k)) return
    tocadas.current.add(k)
    if (paso.k.every((x) => tocadas.current.has(x))) ir(i + 1)
  }

  // organeta: vale la nota en cualquier octava
  const cable = useCable(fuente === 'cable', (nota, abajo) => {
    const tiene = new Set(abajo.map((x) => x % 12))
    if (!auto && paso.k.includes(paso.k.find((k) => k % 12 === nota % 12)) && paso.k.every((k) => tiene.has(k % 12))) ir(i + 1)
  })
  const soloNotas = pasos.every((p) => p.k.length === 1)
  const elegir = (f) => { setAuto(false); setFuente(fuente === f ? null : f) }
  // en pantalla se pintan en las dos octavas visibles
  const externas = cable.sostenidas.map((x) => (((x - 60) % 24) + 24) % 24)

  const inicio = Math.floor(i / 8) * 8
  const visibles = Array.from({ length: 8 }, (_, n) => pasos[inicio + n])

  if (ayuda) return <Conectar onBack={() => setAyuda(false)} />

  return (
    <div className="pantalla tocar">
      <Volver onClick={onBack} titulo={titulo} />
      {lineas.length > 0 && (
        <div className="letra" aria-live="polite">
          <p>{lineas[linea].map((x, n) => <span key={n} className={x.paso === i ? 'canta' : ''}>{x.texto}</span>)}</p>
          <small>{lineas[linea + 1]?.map((x) => x.texto).join('')}</small>
        </div>
      )}
      <div className="barras">
        {juegos.length > 1 && (
          <div className="g g2 juegos">
            {juegos.map((x, n) => (
              <button key={x.nombre} className={j === n ? 'on' : ''} onClick={() => { setAuto(false); setFuente(null); setJ(n); setI(0); tocadas.current.clear() }}>{x.nombre}</button>
            ))}
          </div>
        )}
        <div className={`g ${onEditar ? 'g3' : 'g2'} fuentes`}>
          <button className={fuente === 'cable' ? 'on' : ''} onClick={() => elegir('cable')}>Organeta por cable</button>
          <button className={fuente === 'micro' ? 'on' : ''} onClick={() => elegir('micro')}>Oír con micrófono</button>
          {onEditar && <button onClick={() => { setAuto(false); setFuente(null); onEditar() }}>Letra y melodía</button>}
        </div>
      </div>
      {fuente === 'cable' && (
        <p className="estado">{cable.estado} <button className="enlace" onClick={() => { setFuente(null); setAyuda(true) }}>¿Cómo conecto?</button></p>
      )}
      {fuente === 'micro' && (soloNotas
        ? <Oyente alOir={(pc) => { if (paso.k[0] % 12 === pc) ir(i + 1) }} />
        : <OyenteAcorde clases={paso.k.map((k) => k % 12)} alAcertar={() => ir(i + 1)} />)}
      <div className="notas" style={{ gridTemplateColumns: 'repeat(8, minmax(0, 1fr))' }}>
        {visibles.map((x, n) => x
          ? <div key={n} className={`box c ${inicio + n === i ? 'sel' : ''}`} onClick={() => ir(inicio + n)}><b>{x.t}</b></div>
          : <div key={n} />)}
      </div>
      <Piano nombres activas={paso.k} externas={externas} onTecla={alTocar} />
      <div className="controles">
        <button onClick={() => ir(i - 1)}>Anterior</button>
        <button className="main" onClick={() => { setFuente(null); setAuto(!auto) }}>{auto ? '❚❚ Pausa' : '▶ Auto'}</button>
        <button onClick={() => ir(i + 1)}>Siguiente</button>
        <label>
          <span>Cada <b>{seg.toFixed(1)} s</b></span>
          <input type="range" min="0.3" max="4" step="0.1" value={seg} onChange={(e) => setSeg(+e.target.value)} />
        </label>
      </div>
      <p className="mu">Paso {i + 1} de {pasos.length}. Hunde las teclas naranjas y avanza solo, o usa Auto.</p>
    </div>
  )
}
