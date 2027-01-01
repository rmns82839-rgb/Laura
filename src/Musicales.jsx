import { useEffect, useRef, useState } from 'react'
import { useRecordado } from './useRecordado.js'
import Sacar from './Sacar.jsx'
import Volver from './Volver.jsx'
import { CANAL, FIJOS } from './datos/musicales.js'
import { embed, miniatura } from './video.js'

export default function Musicales({ onBack }) {
  const [videos, setVideos] = useState(FIJOS)
  const [actual, setActual] = useRecordado('musical', FIJOS[0])
  const [tocando, setTocando] = useState(false)
  const [sacando, setSacando] = useRecordado('musical-sacar', false)
  const [enLinea, setEnLinea] = useState(navigator.onLine)
  const carrusel = useRef(null)

  useEffect(() => {
    const cambio = () => setEnLinea(navigator.onLine)
    window.addEventListener('online', cambio)
    window.addEventListener('offline', cambio)
    // lo nuevo de la lista va primero, sin repetir
    fetch('/api/musicales').then((r) => r.json()).then(({ videos: nuevos = [] }) => {
      const ya = new Set(FIJOS.map((v) => v.id))
      setVideos([...nuevos.filter((v) => !ya.has(v.id)), ...FIJOS])
    }).catch(() => {})
    return () => { window.removeEventListener('online', cambio); window.removeEventListener('offline', cambio) }
  }, [])

  if (sacando) return <Sacar video={actual} onBack={() => setSacando(false)} />

  const mover = (d) => carrusel.current.scrollBy({ left: d * carrusel.current.clientWidth, behavior: 'smooth' })
  const poner = (v) => { setActual(v); setTocando(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }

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
      <h2>Más musicales</h2>
      <div className="carrusel" ref={carrusel}>
        {videos.map((v) => (
          <button key={v.id} className={v.id === actual.id ? 'on' : ''} onClick={() => poner(v)}>
            <img src={miniatura(v.id)} alt="" loading="lazy" />
            <span>{v.titulo}</span>
          </button>
        ))}
      </div>
      <div className="g g2">
        <button onClick={() => mover(-1)}>‹ Anterior</button>
        <button onClick={() => mover(1)}>Siguiente ›</button>
      </div>
      <a className="main boton" href={CANAL} target="_blank" rel="noreferrer">Abrir el canal en YouTube</a>
    </>
  )
}
