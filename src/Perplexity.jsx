import { useState } from 'react'
import { limpiarAbc } from './limpiarAbc.js'
import { leerAbc } from './abc.js'
import { limpiarAcordes } from './limpiarAcordes.js'
import { useRecordado } from './useRecordado.js'

const FORMATO = `Responde solo con un bloque de código en notación ABC, sin explicaciones ni citas.
Usa este formato: X:1, T:título, M: compás, L:1/8, Q: pulso, K: tonalidad, y después las notas con sus barras de compás.
Escribe solo la melodía principal (la voz más aguda), con duraciones exactas, silencios y puntillos.
No escribas la letra. Si muestras acordes que no están en la fuente, márcalos como sugeridos, por ejemplo "^C sug.".`

const PEDIR_FOTO = `Transcribe a notación ABC la partitura de la foto que adjunto. Fíjate en la armadura (bemoles y sostenidos).
${FORMATO}
Si no puedes leer alguna parte, dilo en una línea después del bloque en vez de inventarla.`

const pedirCancion = (nombre) => `Dame en notación ABC la canción "${nombre}".
${FORMATO}
Si no encuentras una partitura confiable de esa canción, dilo en vez de inventar las notas.`

const TONOS = ['Original', 'C', 'D', 'E', 'F', 'G', 'A', 'Bb', 'Eb']

const PEDIR_ACORDES_FOTO = `Copia de la foto que adjunto los acordes, en cifrado americano, tal como están en la página.
Entrega todo en un solo bloque de código y en el orden en que se canta, sin títulos ni explicaciones.
Si en la foto hay letra, deja cada acorde encima de su sílaba.
No busques en internet ni completes nada: usa solo lo que se ve en la foto.`

const pedirAcordes = (nombre, autor, tono) => `Dame los acordes de la canción "${nombre}"${autor ? `, versión de ${autor},` : ''} en cifrado americano${tono === 'Original' ? '' : `, en tono de ${tono}`}.
Entrega la canción completa en un solo bloque de código, en el orden en que se canta, sin títulos como "Coro" o "Estrofa" y sin explicaciones ni citas.
Usa una sola versión y no mezcles otras canciones.
Si adjunto una foto de mi himnario o pego la letra, escribe cada acorde encima de la letra que yo te di. Si no, entrega solo los acordes.
Si no estás seguro de que sea esa canción, dilo en vez de completar.`

export default function Perplexity({ onLeido, cancion = '', clave = 'perplexity', usar = 'Ver en el pentagrama', onAcordes }) {
  const [nombre, setNombre] = useRecordado(`${clave}-cancion`, cancion)
  const [respuesta, setRespuesta] = useRecordado(`${clave}-respuesta`, '')
  const [tono, setTono] = useRecordado(`${clave}-tono`, 'Original')
  const [aviso, setAviso] = useState('')
  const [autor, setAutor] = useRecordado(`${clave}-autor`, '')
  const [que, setQue] = useRecordado(`${clave}-que`, onAcordes ? 'acordes' : 'melodia')

  const copiar = (texto, si) => {
    navigator.clipboard.writeText(texto).then(() => setAviso(si), () => setAviso('No pude copiar la petición. Intenta de nuevo.'))
  }
  // reconoce solo si es una partitura ABC o acordes
  const usarTexto = (texto) => {
    const abc = limpiarAbc(texto)
    if (abc && leerAbc(abc).cuantas) { setAviso(''); return onLeido(abc) }
    const acordes = onAcordes && limpiarAcordes(texto)
    if (acordes) { setAviso(''); return onAcordes(acordes) }
    setAviso(onAcordes
      ? 'No encuentro acordes ni partitura en lo que pegaste. Copia el cuadro completo de la respuesta.'
      : 'No encuentro código ABC en lo que pegaste. Copia la respuesta completa de Perplexity.')
  }
  const pegar = async () => {
    let texto
    try { texto = await navigator.clipboard.readText() } catch { return setAviso('El celular no dejó pegar. Pégalo en el cuadro de abajo.') }
    setRespuesta(texto)
    usarTexto(texto)
  }

  return (
    <>
      {onAcordes ? (
        <div className="segmentos">
          <button className={que === 'acordes' ? 'on' : ''} onClick={() => setQue('acordes')}>Acordes</button>
          <button className={que === 'melodia' ? 'on' : ''} onClick={() => setQue('melodia')}>Melodía</button>
        </div>
      ) : null}
      {que === 'acordes' && (
        <>
          <a className="main boton" href="https://www.perplexity.ai/" target="_blank" rel="noreferrer"
            onClick={() => copiar(PEDIR_ACORDES_FOTO, 'Petición copiada. En Perplexity adjunta la foto y pégala.')}>Con foto de mi himnario</a>
          <p className="mu">Con la foto no tiene que adivinar cuál canción es.</p>
          <p className="mu">Sin foto, dile de quién es:</p>
          <input placeholder="Nombre de la canción" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <input placeholder="Autor o cantante" value={autor} onChange={(e) => setAutor(e.target.value)} />
          <label className="campo">Tono
            <select value={tono} onChange={(e) => setTono(e.target.value)}>
              {TONOS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          {nombre.trim()
            ? <a className="boton entero" href={`https://www.perplexity.ai/search?q=${encodeURIComponent(pedirAcordes(nombre.trim(), autor.trim(), tono))}`} target="_blank" rel="noreferrer"
                onClick={() => copiar(pedirAcordes(nombre.trim(), autor.trim(), tono), 'Petición copiada. Si no aparece sola en Perplexity, pégala.')}>Pedir por el nombre</a>
            : <button className="main" disabled>Pedir por el nombre</button>}
        </>
      )}
      {que === 'melodia' && (<>
      <p className="mu">Con foto: adjúntala en Perplexity y pega la petición.</p>
      <a className="boton entero" href="https://www.perplexity.ai/" target="_blank" rel="noreferrer"
        onClick={() => copiar(PEDIR_FOTO, 'Petición copiada. Pégala en Perplexity junto con la foto.')}>Copiar petición y abrir Perplexity</a>
      {!onAcordes && (
        <>
      <p className="mu">Sin foto: escribe qué canción quieres.</p>
      <input placeholder="Nombre de la canción y autor" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      {nombre.trim()
        ? <a className="boton entero" href={`https://www.perplexity.ai/search?q=${encodeURIComponent(pedirCancion(nombre.trim()))}`} target="_blank" rel="noreferrer"
            onClick={() => copiar(pedirCancion(nombre.trim()), 'Petición copiada. Si no aparece sola en Perplexity, pégala.')}>Pedir canción a Perplexity</a>
        : <button className="main" disabled>Pedir canción a Perplexity</button>}
        </>
      )}
      {onAcordes && (nombre.trim()
        ? <a className="boton entero" href={`https://www.perplexity.ai/search?q=${encodeURIComponent(pedirCancion(nombre.trim()))}`} target="_blank" rel="noreferrer"
            onClick={() => copiar(pedirCancion(nombre.trim()), 'Petición copiada. Si no aparece sola en Perplexity, pégala.')}>Pedir melodía por el nombre</a>
        : <button className="main" disabled>Pedir melodía por el nombre</button>)}
      </>)}
      <h2>Pega aquí la respuesta</h2>
      <button className="main" onClick={pegar}>Pegar lo que copié</button>
      <textarea className="abc" rows="6" spellCheck="false" placeholder={onAcordes ? 'O pégalo aquí' : 'X:1 …'} value={respuesta} onChange={(e) => setRespuesta(e.target.value)} />
      <button className="main" disabled={!respuesta.trim()} onClick={() => usarTexto(respuesta)}>{usar}</button>
      {aviso && <p className="box" aria-live="polite">{aviso}</p>}
      <p className="mu">Perplexity puede inventar o cambiar notas, sobre todo si pides la canción por su nombre. Compara siempre con la partitura.</p>
    </>
  )
}
