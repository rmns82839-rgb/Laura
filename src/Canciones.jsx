import { useRecordado } from './useRecordado.js'
import { useRef, useState } from 'react'
import { CLASICAS, HIMNARIO, leer } from './canciones.js'
import Guia from './Guia.jsx'
import { esAbc, leerAbc } from './abc.js'
import { aNotas } from './partitura.js'
import Pentagrama from './Pentagrama.jsx'
import Volver from './Volver.jsx'
import Compartidas from './Compartidas.jsx'
import Perplexity from './Perplexity.jsx'
import { Plegable } from './ui.jsx'
import VistaAcordes from './VistaAcordes.jsx'
import * as nube from './nube.js'

const CLAVE = 'mis-canciones'
const cargar = () => {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || [] } catch { return [] }
}

export default function Canciones({ onBack }) {
  const [mias, setMias] = useState(cargar)
  const [actual, setActual] = useRecordado('cancion', null)
  const [form, setForm] = useRecordado('formulario', null)
  const [borrar, setBorrar] = useState(false)
  const [pentagrama, setPentagrama] = useRecordado('pentagrama', false)
  const [aviso, setAviso] = useState('')
  const [estadoNube, setEstadoNube] = useState('')
  const hayNube = nube.useHayNube()
  const [conPerplexity, setConPerplexity] = useRecordado('canciones-perplexity', false)

  const campoNombre = useRef(null)
  const guardar = (lista) => {
    setMias(lista)
    localStorage.setItem(CLAVE, JSON.stringify(lista))
  }

  // abre el formulario; un himno del libro se guarda como copia propia
  const editar = (c) => {
    setAviso('')
    setActual(null)
    // las canciones de solo melodía van en el segundo cuadro
    c = { ...c, nuevoId: String(Date.now()) }
    setForm(c.tipo === 'notas' ? { ...c, texto: '', melodia: c.texto } : { melodia: '', ...c })
  }

  if (actual) {
    const principal = leer(actual.texto, actual.tipo)
    const juegos = [{ nombre: actual.tipo === 'acordes' ? 'Acordes' : 'Melodía', ...principal }]
    if (actual.tipo === 'acordes' && actual.melodia?.trim()) {
      juegos.push({ nombre: 'Melodía', ...leer(actual.melodia, 'notas') })
    }
    const melodia = actual.tipo === 'notas' ? actual.texto : actual.melodia
    return <Guia transportable partitura={melodia?.trim() ? aNotas(melodia) : null} titulo={actual.titulo} pulsoInicial={actual.pulso} compasInicial={actual.compas} juegos={juegos} onBack={() => setActual(null)} onEditar={() => editar(actual)} />
  }

  if (form && pentagrama) {
    return <Pentagrama nombre={form.id || form.nuevoId} texto={form.melodia} pulso={form.pulso ?? 80} compas={form.compas ?? 4}
      onCambio={(melodia) => setForm((f) => ({ ...f, melodia }))}
      onPulso={(pulso) => setForm((f) => ({ ...f, pulso }))}
      onCompas={(compas) => setForm((f) => ({ ...f, compas }))}
      onBack={() => setPentagrama(false)} />
  }

  if (form) {
    const acordes = leer(form.texto, 'acordes')
    const melodia = leer(form.melodia, 'notas')
    const malaMelodia = melodia.errores.length > 0 || (melodia.lineas.length > 0 && !form.melodia.includes('['))
    const hayAlgo = acordes.pasos.length > 0 || melodia.pasos.length > 0
    const listo = form.titulo.trim() && hayAlgo && !acordes.errores.length && !malaMelodia
    const cambiar = (x) => { setForm({ ...form, ...x }); setBorrar(false) }
    // al pegar una partitura ABC en cualquier cuadro se reparte sola
    const escribir = (campo, valor) => {
      setAviso('')
      if (valor.length - form[campo].length < 20 || !esAbc(valor)) return cambiar({ [campo]: valor })
      const a = leerAbc(valor)
      if (!a.cuantas) return cambiar({ [campo]: valor })
      cambiar({
        titulo: form.titulo || a.titulo,
        melodia: a.melodia,
        texto: campo === 'texto' || !form.texto.trim() ? a.acordes : form.texto,
        pulso: a.pulso ?? form.pulso,
        compas: a.compas ?? form.compas,
      })
      setAviso(`Partitura leída: ${a.cuantas} notas. Toca «Editar en pentagrama» para revisarla.`)
    }
    const dePerplexity = (abc) => {
      const a = leerAbc(abc)
      cambiar({
        titulo: form.titulo || a.titulo,
        melodia: a.melodia,
        texto: form.texto.trim() ? form.texto : a.acordes,
        pulso: a.pulso ?? form.pulso,
        compas: a.compas ?? form.compas,
      })
      setConPerplexity(false)
      setAviso(`Melodía puesta: ${a.cuantas} notas. Revísala con «Editar en pentagrama» y luego guarda.`)
    }
    const ponerAcordes = (texto) => {
      cambiar({ texto })
      setConPerplexity(false)
      setAviso('Acordes puestos. Compáralos con tu himnario en la vista previa y luego guarda.')
    }
    const terminar = async (paraTodos) => {
      // si falta el nombre, se lleva hasta ese cuadro
      if (!form.titulo.trim()) { campoNombre.current.focus(); return campoNombre.current.scrollIntoView({ block: 'center' }) }
      if (!listo) return
      const solo = !acordes.pasos.length
      const c = {
        id: form.id || form.nuevoId, titulo: form.titulo,
        tipo: solo ? 'notas' : 'acordes',
        texto: solo ? form.melodia : form.texto,
        melodia: solo ? '' : form.melodia,
        pulso: form.pulso, compas: form.compas,
      }
      guardar([...mias.filter((x) => x.id !== c.id), c])
      if (paraTodos) {
        setEstadoNube('Compartiendo…')
        // si no se pudo, se queda en el formulario; la copia local ya quedó guardada
        try { await nube.compartir(c) } catch (e) { return setEstadoNube(`Se guardó en tu celular, pero no se compartió. ${e.message}`) }
        setEstadoNube('')
      }
      setEstadoNube('')
      setConPerplexity(false)
      setForm(null)
    }
    return (
      <>
        <Volver onClick={() => { setForm(null); setBorrar(false); setEstadoNube(''); setConPerplexity(false) }} />
        <h1>{form.id ? 'Editar canción' : 'Nueva canción'}</h1>
        <input ref={campoNombre} placeholder="Nombre del himno o coro" value={form.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} />
        <button className="main" onClick={() => { setAviso(''); setConPerplexity(!conPerplexity) }}>{conPerplexity ? 'Cerrar Perplexity' : 'Completar con Perplexity'}</button>
        {conPerplexity && (
          <Perplexity clave="perplexity-form" usar="Poner en la canción" onLeido={dePerplexity} onAcordes={ponerAcordes}
            cancion={form.titulo.replace(/^\d+\.\s*/, '')} />
        )}
        {aviso && <p className="box" aria-live="polite">{aviso}</p>}
        <h2>1. Letra y acordes</h2>
        <textarea rows="7" placeholder="[Sol]Primera línea [Do]de la letra" value={form.texto}
          onChange={(e) => escribir('texto', e.target.value)} />
        <p className="mu">Acordes encima de la letra, o entre corchetes.</p>
        {acordes.errores.length > 0 && <p className="box">No entiendo: {acordes.errores.join(', ')}</p>}
        <VistaAcordes pasos={acordes.pasos} lineas={acordes.lineas} />
        <h2>2. Melodía</h2>
        <button className="main" disabled={malaMelodia} onClick={() => setPentagrama(true)}>Editar en pentagrama</button>
        <textarea rows="5" placeholder="Sol La Si Do' -" value={form.melodia} onChange={(e) => escribir('melodia', e.target.value)} />
        <p className="mu">"-" alarga la nota y Do' es el Do agudo.</p>
        {malaMelodia && <p className="box">En la melodía deja solo notas, sin letra ni acordes como Am.</p>}
        {!listo && (
          <p className="box">
            {!form.titulo.trim() ? 'Falta el nombre de la canción.' : !hayAlgo ? 'Falta la letra con acordes o la melodía.' : 'Corrige lo que está marcado arriba para poder guardar.'}
          </p>
        )}
        <button className="main" onClick={() => terminar(false)}>Guardar</button>
        {hayNube && nube.codigoGuardado() && <button className="main" onClick={() => terminar(true)}>Guardar y compartir con el grupo</button>}
        {estadoNube && <p className="box" aria-live="polite">{estadoNube}</p>}
        {form.id && (
          <button className="main" onClick={() => {
            if (!borrar) return setBorrar(true)
            guardar(mias.filter((x) => x.id !== form.id))
            localStorage.removeItem(`foto:${form.id}`)
            setForm(null); setBorrar(false)
          }}>{borrar ? 'Toca otra vez para borrar' : 'Borrar canción'}</button>
        )}
      </>
    )
  }

  return (
    <>
      <Volver onClick={onBack} />
      <h1>Canciones</h1>
      <button className="main" onClick={() => { setAviso(''); setForm({ titulo: '', texto: '', melodia: '', nuevoId: String(Date.now()) }) }}>+ Agregar canción</button>
      {mias.length > 0 && (
        <Plegable clave="mias" titulo="Mis canciones" cuantas={mias.length} abierta>
          {mias.map((c) => (
            <div key={c.id} className="fila-cancion">
              <button onClick={() => setActual(c)}>{c.titulo}</button>
              <button className="icono-boton" aria-label={`Editar ${c.titulo}`} onClick={() => editar(c)}>✎</button>
            </div>
          ))}
        </Plegable>
      )}
      {hayNube && <Plegable clave="grupo" titulo="Canciones del grupo"><Compartidas onAbrir={setActual} /></Plegable>}
      <Plegable clave="himnario" titulo="Acordes del himnario" cuantas={HIMNARIO.length}>
        {HIMNARIO.map((c) => (
          <div key={c.titulo} className="fila-cancion">
            <button onClick={() => setActual(mias.find((x) => x.titulo === c.titulo) ?? c)}>{c.titulo}</button>
            <button className="icono-boton" aria-label={`Completar ${c.titulo}`} onClick={() => editar(mias.find((x) => x.titulo === c.titulo) ?? c)}>✎</button>
          </div>
        ))}
      </Plegable>
      <Plegable clave="clasicas" titulo="Para practicar" cuantas={CLASICAS.length}>
        {CLASICAS.map((c) => <div key={c.id} className="fila-cancion"><button onClick={() => setActual(c)}>{c.titulo}</button></div>)}
      </Plegable>
    </>
  )
}
