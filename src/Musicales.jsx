import { useEffect, useRef, useState } from 'react'
import { useRecordado } from './useRecordado.js'
import Sacar from './Sacar.jsx'
import Volver from './Volver.jsx'
import { CANAL, FIJOS } from './datos/musicales.js'
import { embed, miniatura } from './video.js'

const fecha = (f) => f && new Date(f).toLocaleDateString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', year: 'numeric' })
const pedir = (consulta) => fetch(`/api/musicales${consulta}`).then((r) => r.json())

export default function Musicales({ onBack }) {
  const [vista, setVista] = useRecordado('musical-vista', 'musicales')
  const [musicales, setMusicales] = useState(FIJOS)
  const [todos, setTodos] = useState({ videos: [], siguiente: '' })
  const [estado, setEstado] = useState('') // '', 'cargando' o el problema
  const [actual, setActual] = useRecordado('musical', FIJOS[0])
  const [tocando, setTocando] = useState(false)
  const [sacando, setSacando] = useRecordado('musical-sacar', false)
  const [enLinea, setEnLinea] = useState(navigator.onLine)
  const carrusel = useRef(null)
  const irA = useRef(null) // primera tarjeta de la tanda nueva

  useEffect(() => {
    const cambio = () => setEnLinea(navigator.onLine)
    window.addEventListener('online', cambio)
    window.addEventListener('offline', cambio)
    // lo nuevo de la lista va primero, sin repetir
    pedir('').then(({ videos = [] }) => {
      const ya = new Set(FIJOS.map((v) => v.id))
      setMusicales([...videos.filter((v) => !ya.has(v.id)), ...FIJOS])
    }).catch(() => {})
    return () => { window.removeEventListener('online', cambio); window.removeEventListener('offline', cambio) }
  }, [])

  const masVideos = async () => {
    setEstado('cargando')
    try {
      const d = await pedir(`?lista=todos${todos.siguiente ? `&pagina=${todos.siguiente}` : ''}`)
      if (d.sinClave) return setEstado('Falta poner la clave de YouTube en Vercel para ver todos los videos.')
      if (d.error || !d.videos.length) return setEstado('No pude traer los videos. Intenta otra vez.')
      setTodos((t) => {
        const ya = new Set(t.videos.map((v) => v.id))
        const nuevos = d.videos.filter((v) => !ya.has(v.id))
        if (t.videos.length) irA.current = nuevos[0]?.id
        return { videos: [...t.videos, ...nuevos], siguiente: d.siguiente }
      })
      setEstado('')
    } catch { setEstado('No pude traer los videos. Intenta otra vez.') }
  }

  useEffect(() => { if (vista === 'todos' && !todos.videos.length && !estado) masVideos() }, [vista])

  useEffect(() => {
    const t = irA.current && carrusel.current?.querySelector(`[data-id="${irA.current}"]`)
    if (!t) return
    irA.current = null
    carrusel.current.scrollTo({ left: t.offsetLeft - carrusel.current.offsetLeft, behavior: 'smooth' })
  }, [todos])

  if (sacando) return <Sacar video={actual} onBack={() => setSacando(false)} />

  const videos = vista === 'todos' ? todos.videos : musicales
  const mover = (d) => carrusel.current.scrollBy({ left: d * carrusel.current.clientWidth, behavior: 'smooth' })
  const poner = (v) => { setActual(v); setTocando(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const cambiarVista = (v) => { setEstado(''); setVista(v); carrusel.current.scrollLeft = 0 }

  return (
    <>
      <Volver onClick={onBack} />
      <h1>Musicales Bethel</h1>
      {!enLinea && <p className="box">Sin conexión. Los videos necesitan internet.</p>}
      <div className="reproductor">
        {tocando
          ? <iframe key={actual.id} src={embed(actual.id, true)} title={actual.titulo} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
          : <button aria-label={`Ver ${actual.titulo}`} onClick={() => setTocando(true)}><img src={miniatura(actual.id)} alt="" /><i>▶</i></button>}
      </div>
      <p className="titulo-video">{actual.titulo}</p>
      <button className="main" disabled={!enLinea} onClick={() => setSacando(true)}>∿ Sacar los acordes</button>
      <div className="segmentos">
        <button className={vista === 'musicales' ? 'on' : ''} onClick={() => cambiarVista('musicales')}>Musicales</button>
        <button className={vista === 'todos' ? 'on' : ''} onClick={() => cambiarVista('todos')}>Todos los videos</button>
      </div>
      <div className="carrusel" ref={carrusel}>
        {videos.map((v) => (
          <button key={v.id} data-id={v.id} className={v.id === actual.id ? 'on' : ''} onClick={() => poner(v)}>
            <img src={miniatura(v.id)} alt="" loading="lazy" />
            <span>{v.titulo}</span>
            {v.fecha && <small>{fecha(v.fecha)}</small>}
          </button>
        ))}
        {vista === 'todos' && todos.siguiente && (
          <button className="mas" disabled={estado === 'cargando'} onClick={masVideos}><span>Ver más videos</span></button>
        )}
      </div>
      {vista === 'todos' && estado && <p className="box" aria-live="polite">{estado === 'cargando' ? 'Cargando…' : estado}</p>}
      {vista === 'todos' && estado && estado !== 'cargando' && <button className="main" onClick={masVideos}>Reintentar</button>}
      <div className="g g2">
        <button onClick={() => mover(-1)}>‹ Anterior</button>
        <button onClick={() => mover(1)}>Siguiente ›</button>
      </div>
      <a className="main boton" href={CANAL} target="_blank" rel="noreferrer">Abrir el canal en YouTube</a>
    </>
  )
}
