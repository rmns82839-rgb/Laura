import { useRecordado } from './useRecordado.js'
import { useEffect, useRef, useState } from 'react'
import abcjs from 'abcjs'
import Volver from './Volver.jsx'
import { audio, sostener } from './audio.js'
import { leerAbc } from './abc.js'
import { conNombres, descargarPdf, guardarCancion, programar } from './partituraAbc.js'

export default function Resultado({ abc: inicial, malos, himno, externo, onBack }) {
  const [abc, setAbc] = useRecordado('abc', inicial)
  const [nombre, setNombre] = useRecordado('abc-nombre', '')
  const [sonando, setSonando] = useState(false)
  const [aviso, setAviso] = useState('')
  const hoja = useRef(null)
  const parar = useRef(() => {})

  useEffect(() => {
    abcjs.renderAbc(hoja.current, conNombres(abc), { responsive: 'resize', staffwidth: 420, wrap: undefined, paddingleft: 0, paddingright: 0 })
  }, [abc])
  useEffect(() => () => parar.current(), [])

  const escuchar = () => {
    if (sonando) { parar.current(); return setSonando(false) }
    const { notas, segundos } = programar(abc)
    if (!notas.length) return setAviso('No hay notas para tocar.')
    const t0 = audio().currentTime + 0.1
    const cortes = notas.map((n) => sostener(n.p, n.dura * 0.92, t0 + n.en))
    const fin = setTimeout(() => setSonando(false), segundos * 1000 + 400)
    parar.current = () => { clearTimeout(fin); cortes.forEach((f) => f()); parar.current = () => {} }
    setSonando(true)
  }
  const copiar = async () => {
    try { await navigator.clipboard.writeText(abc); setAviso('ABC copiado.') } catch { setAviso('No pude copiar. Selecciona el texto y cópialo a mano.') }
  }
  const pdf = async () => {
    setAviso('Preparando el PDF…')
    try { await descargarPdf(conNombres(abc), nombre.trim() || 'partitura'); setAviso('PDF descargado.') } catch { setAviso('No pude crear el PDF.') }
  }
  const guardar = () => {
    if (!nombre.trim()) return setAviso('Escribe primero el nombre de la canción.')
    if (!leerAbc(abc).cuantas) return setAviso('No hay notas para guardar.')
    guardarCancion(abc, nombre.trim())
    setAviso('Guardada en Canciones, con la melodía de la mano derecha.')
  }

  return (
    <div>
      <Volver onClick={onBack} />
      <h1>Revisa y corrige</h1>
      {externo ? <p className="box">Este código vino de fuera de la app: compáralo con tu partitura.</p>
        : malos.length > 0
        ? <p className="box">{himno ? 'Revisa la duración de las notas en estos compases:' : 'Revisa estos compases, porque no suman 4 tiempos:'} {malos.join(', ')}.</p>
        : <p className="box">Todos los compases suman 4 tiempos. Compara igual con tu partitura.</p>}
      <p className="mu">{himno ? 'Es solo la melodía. Compárala con tu himnario antes de practicar.' : `Los acordes con «sug.» son sugeridos: no ${externo ? 'son de la partitura' : 'salieron de la foto'}.`}</p>
      <div className="hojaAbc" ref={hoja} />
      <textarea className="abc" rows="10" spellCheck="false" value={abc} onChange={(e) => { parar.current(); setSonando(false); setAbc(e.target.value) }} />
      <input placeholder="Nombre de la canción" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      <div className="g g2">
        <button onClick={escuchar}>{sonando ? '❚❚ Detener' : '▶ Escuchar'}</button>
        <button onClick={copiar}>Copiar ABC</button>
        <button onClick={pdf}>Descargar PDF</button>
        <button onClick={guardar}>Guardar canción</button>
      </div>
      {aviso && <p className="box" aria-live="polite">{aviso}</p>}
    </div>
  )
}
