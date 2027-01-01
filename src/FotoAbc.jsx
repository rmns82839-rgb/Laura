import { useRecordado } from './useRecordado.js'
import { useEffect, useRef, useState } from 'react'
import Volver from './Volver.jsx'
import Recorte from './Recorte.jsx'
import Resultado from './Resultado.jsx'
import Perplexity from './Perplexity.jsx'
import { Plegable } from './ui.jsx'
import { aAbc, dudosos } from './omr/aAbc.js'

export default function FotoAbc({ onBack }) {
  const [foto, setFoto] = useState(null) // Image cargada
  const [leido, setLeido] = useRecordado('leido', null) // { abc, malos }
  const [estado, setEstado] = useState('')
  const lector = useRef(null)
  useEffect(() => () => lector.current?.terminate(), [])
  // copia de la foto, para no perderla al recargar
  const [copia, setCopia] = useRecordado('foto', null)
  useEffect(() => {
    if (!copia || foto) return
    const img = new Image()
    img.onload = () => setFoto(img)
    img.src = copia
  }, [])

  const cargar = (e) => {
    const archivo = e.target.files[0]
    e.target.value = ''
    if (!archivo) return
    const img = new Image()
    img.onload = () => {
      setEstado(''); setFoto(img)
      const f = Math.min(1, 2600 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * f); c.height = Math.round(img.height * f)
      const x = c.getContext('2d')
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height)
      x.drawImage(img, 0, 0, c.width, c.height)
      setCopia(c.toDataURL('image/jpeg', 0.92))
    }
    img.onerror = () => setEstado('No pude abrir esa imagen.')
    img.src = URL.createObjectURL(archivo)
  }

  // zona: { x, y, w, h } en fracciones de la imagen
  const leer = (zona, { himno, armadura }) => {
    const sx = zona.x * foto.width, sy = zona.y * foto.height, sw = zona.w * foto.width, sh = zona.h * foto.height
    const f = Math.min(1, 2200 / Math.max(sw, sh))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(sw * f); lienzo.height = Math.round(sh * f)
    const ctx = lienzo.getContext('2d', { willReadFrequently: true })
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, lienzo.width, lienzo.height)
    ctx.drawImage(foto, sx, sy, sw, sh, 0, 0, lienzo.width, lienzo.height)
    const { data } = ctx.getImageData(0, 0, lienzo.width, lienzo.height)
    const d = new Uint8Array(lienzo.width * lienzo.height)
    for (let i = 0; i < d.length; i++) d[i] = Math.round(0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2])

    lector.current ??= new Worker(new URL('./omr/worker.js', import.meta.url))
    setEstado('Leyendo la partitura… La primera vez tarda más.')
    lector.current.onmessage = ({ data }) => {
      if (data.error) return setEstado(data.error)
      setEstado('')
      setLeido(data.himno ? { ...data.himno, himno: true } : { abc: aAbc(data.resultado), malos: dudosos(data.resultado) })
    }
    lector.current.onerror = () => { lector.current = null; setEstado('El lector se detuvo. Marca una parte más pequeña e intenta de nuevo.') }
    lector.current.postMessage({ w: lienzo.width, h: lienzo.height, d, himno, armadura })
  }
  const ocupado = estado.startsWith('Leyendo')

  if (leido) return <Resultado {...leido} onBack={() => setLeido(null)} />

  if (foto) {
    return (
      <Recorte foto={foto} estado={estado} ocupado={ocupado} onLeer={leer}
        onBack={() => { lector.current?.terminate(); lector.current = null; setEstado(''); setFoto(null); setCopia(null) }} />
    )
  }

  return (
    <>
      <Volver onClick={onBack} />
      <h1>Foto a partitura</h1>
      <label className="main boton">Tomar foto<input type="file" accept="image/*" capture="environment" onChange={cargar} hidden /></label>
      <label className="boton entero">Elegir foto o captura<input type="file" accept="image/*" onChange={cargar} hidden /></label>
      {estado && <p className="box">{estado}</p>}
      <Plegable clave="ayuda-foto" titulo="¿Qué fotos lee?">
        <p className="mu">Partituras impresas, derechas y sencillas: piano en clave de sol y de fa, compás 4/4, de redondas a corcheas.</p>
        <p className="mu">De himnarios lee la melodía: elige «Himnario» al marcar. No lee la letra.</p>
      </Plegable>
      <Plegable clave="foto-perplexity" titulo="Con ayuda de Perplexity">
        <Perplexity onLeido={(abc) => setLeido({ abc, malos: [], externo: true })} />
      </Plegable>
    </>
  )
}
