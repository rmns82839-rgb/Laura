import { useEffect, useRef, useState } from 'react'
import { useRecordado } from './useRecordado.js'
import Sacar from './Sacar.jsx'
import Volver from './Volver.jsx'
import { CANAL } from './datos/musicales.js'
import { embed, miniatura } from './video.js'

const fecha = (f) => f && new Date(f).toLocaleDateString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', year: 'numeric' })
const pedir = (consulta) => fetch(`/api/musicales${consulta}`).then((r) => r.json())

const VACIAS = { musicales: { videos: [], siguiente: '' }, todos: { videos: [], siguiente: '' } }

export default function Musicales({ onBack }) {
  const [vista, setVista] = useRecordado('musical-vista', 'musicales')
  const [listas, setListas] = useState(VACIAS)
  const [estado, setEstado] = useState('') // '', 'cargando' o el problema
  const [elegido, setActual] = useRecordado('musical', null)
  const [tocando, setTocando] = useState(false)
  const [sacando, setSacando] = useRecordado('musical-sacar', false)
  const [enLinea, setEnLinea] = useState(navigator.onLine)
  const carrusel = useRef(null)
  const irA = useRef(null) // primera tarjeta de la tanda nueva
  const lista = listas[vista]
  const actual = elegido ?? listas.musicales.videos[0]

  useEffect(() => {
    const cambio = () => setEnLinea(navigator.onLine)
    window.addEventListener('online', cambio)
    window.addEventListener('offline', cambio)
    return () => { window.removeEventListener('online', cambio); window.removeEventListener('offline', cambio) }
  }, [])

  const masVideos = async () => {
    const cual = vista, { siguiente } = lista
    setEstado('cargando')
    try {
      const d = await pedir(`?lista=${cual}${siguiente ? `&pagina=${siguiente}` : ''}`)
      if (d.sinClave) return setEstado('Falta poner la clave de YouTube en Vercel para ver todos los videos.')
      if (d.error || !d.videos.length) return setEstado('No pude traer los videos. Intenta otra vez.')
      setListas((l) => {
        const antes = l[cual].videos
        const ya = new Set(antes.map((v) => v.id))
        // la lista de YouTube puede traer el mismo video dos veces
        const nuevos = d.videos.filter((v) => !ya.has(v.id) && ya.add(v.id))
        if (antes.length) irA.current = nuevos[0]?.id
        return { ...l, [cual]: { videos: [...antes, ...nuevos], siguiente: d.siguiente } }
      })
      setEstado('')
    } catch { setEstado('No pude traer los videos. Intenta otra vez.') }
  }

  useEffect(() => { if (!lista.videos.length && !estado) masVideos() }, [vista, estado])

  useEffect(() => {
    const t = irA.current && carrusel.current?.querySelector(`[data-id="${irA.current}"]`)
    if (!t) return
    irA.current = null
    carrusel.current.scrollTo({ left: t.offsetLeft - carrusel.current.offsetLeft, behavior: 'smooth' })
  }, [listas])

  if (sacando) return <Sacar video={actual} onBack={() => setSacando(false)} />

  const mover = (d) => carrusel.current.scrollBy({ left: d * carrusel.current.clientWidth, behavior: 'smooth' })
  const poner = (v) => { setActual(v); setTocando(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const cambiarVista = (v) => { setEstado(''); setVista(v); carrusel.current.scrollLeft = 0 }

  return (
    <>
      <Volver onClick={onBack} />
      <h1>Musicales Bethel</h1>
      {!enLinea && <p className="box">Sin conexión. Los videos necesitan internet.</p>}
      {actual && <>
        <div className="reproductor">
          {tocando
            ? <iframe key={actual.id} src={embed(actual.id, true)} title={actual.titulo} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
            : <button aria-label={`Ver ${actual.titulo}`} onClick={() => setTocando(true)}><img src={miniatura(actual.id)} alt="" /><i>▶</i></button>}
        </div>
        <p className="titulo-video">{actual.titulo}</p>
        <button className="main" disabled={!enLinea} onClick={() => setSacando(true)}>∿ Sacar los acordes</button>
      </>}
      <div className="segmentos">
        <button className={vista === 'musicales' ? 'on' : ''} onClick={() => cambiarVista('musicales')}>Musicales</button>
        <button className={vista === 'todos' ? 'on' : ''} onClick={() => cambiarVista('todos')}>Todos los videos</button>
      </div>
      <div className="carrusel" ref={carrusel}>
        {lista.videos.map((v) => (
          <button key={v.id} data-id={v.id} className={v.id === actual?.id ? 'on' : ''} onClick={() => poner(v)}>
            <img src={miniatura(v.id)} alt="" loading="lazy" />
            <span>{v.titulo}</span>
            {v.fecha && <small>{fecha(v.fecha)}</small>}
          </button>
        ))}
        {lista.siguiente && (
          <button className="mas" disabled={estado === 'cargando'} onClick={masVideos}><span>Ver más videos</span></button>
        )}
      </div>
      {estado && <p className="box" aria-live="polite">{estado === 'cargando' ? 'Cargando…' : estado}</p>}
      {estado && estado !== 'cargando' && <button className="main" onClick={masVideos}>Reintentar</button>}
      <div className="g g2">
        <button onClick={() => mover(-1)}>‹ Anterior</button>
        <button onClick={() => mover(1)}>Siguiente ›</button>
      </div>
      <a className="main boton" href={CANAL} target="_blank" rel="noreferrer">Abrir la lista en YouTube</a>
    </>
  )
}
