import { useState } from 'react'

// Foto de la partitura para copiar mirando. Se guarda solo en este celular.
const leer = (k) => { try { return localStorage.getItem(k) } catch { return null } }

const reducir = (archivo) => new Promise((ok, mal) => {
  const img = new Image(), url = URL.createObjectURL(archivo)
  img.onload = () => {
    const e = Math.min(1, 1400 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = img.width * e; c.height = img.height * e
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(url)
    ok(c.toDataURL('image/jpeg', 0.8))
  }
  img.onerror = () => { URL.revokeObjectURL(url); mal() }
  img.src = url
})

export default function MiFoto({ nombre }) {
  const clave = `foto:${nombre}`
  const [foto, setFoto] = useState(() => leer(clave))
  const [grande, setGrande] = useState(false)
  const [aviso, setAviso] = useState('')

  const cargar = async (e) => {
    const archivo = e.target.files[0]
    e.target.value = ''
    if (!archivo) return
    setAviso('')
    try {
      const datos = await reducir(archivo)
      setFoto(datos)
      try { localStorage.setItem(clave, datos) } catch { setAviso('No hay espacio para guardarla. Se ve solo por ahora.') }
    } catch { setAviso('No pude abrir esa imagen.') }
  }

  const elegir = (texto, clase) => (
    <label className={`boton ${clase}`}>{texto}<input type="file" accept="image/*" onChange={cargar} hidden /></label>
  )

  return (
    <>
      {foto ? (
        <>
          <div className="g g2">
            {elegir('Cambiar foto', '')}
            <button onClick={() => { try { localStorage.removeItem(clave) } catch { /* sin almacenamiento */ } setFoto(null) }}>Quitar foto</button>
          </div>
          <div className="foto" onClick={() => setGrande(!grande)}>
            <img src={foto} alt="Mi partitura" style={{ width: grande ? '220%' : '100%' }} />
          </div>
          <p className="mu">Toca la foto para {grande ? 'alejarla' : 'acercarla'} y desliza para moverte.</p>
        </>
      ) : elegir('Ver mi foto', 'entero')}
      {aviso && <p className="box">{aviso}</p>}
    </>
  )
}
