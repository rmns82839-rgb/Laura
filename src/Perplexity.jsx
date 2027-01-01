import { useState } from 'react'
import { limpiarAbc } from './limpiarAbc.js'
import { leerAbc } from './abc.js'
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

export default function Perplexity({ onLeido, cancion = '', clave = 'perplexity', usar = 'Ver en el pentagrama' }) {
  const [nombre, setNombre] = useRecordado(`${clave}-cancion`, cancion)
  const [respuesta, setRespuesta] = useRecordado(`${clave}-respuesta`, '')
  const [aviso, setAviso] = useState('')

  const copiar = (texto, si) => {
    navigator.clipboard.writeText(texto).then(() => setAviso(si), () => setAviso('No pude copiar la petición. Intenta de nuevo.'))
  }
  const ver = () => {
    const abc = limpiarAbc(respuesta)
    if (!abc || !leerAbc(abc).cuantas) return setAviso('No encuentro código ABC en lo que pegaste. Copia la respuesta completa de Perplexity.')
    setAviso('')
    onLeido(abc)
  }

  return (
    <>
      <h2>Con ayuda de Perplexity</h2>
      <p className="mu">Con una foto: toca el botón, adjunta la foto en Perplexity, pega la petición y envíala.</p>
      <a className="boton entero" href="https://www.perplexity.ai/" target="_blank" rel="noreferrer"
        onClick={() => copiar(PEDIR_FOTO, 'Petición copiada. Pégala en Perplexity junto con la foto.')}>Copiar petición y abrir Perplexity</a>
      <p className="mu">Sin foto: escribe qué canción quieres.</p>
      <input placeholder="Nombre de la canción y autor" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      {nombre.trim()
        ? <a className="boton entero" href={`https://www.perplexity.ai/search?q=${encodeURIComponent(pedirCancion(nombre.trim()))}`} target="_blank" rel="noreferrer"
            onClick={() => copiar(pedirCancion(nombre.trim()), 'Petición copiada. Si no aparece sola en Perplexity, pégala.')}>Pedir canción a Perplexity</a>
        : <button className="main" disabled>Pedir canción a Perplexity</button>}
      <h2>Pega aquí la respuesta</h2>
      <textarea className="abc" rows="6" spellCheck="false" placeholder="X:1 …" value={respuesta} onChange={(e) => setRespuesta(e.target.value)} />
      <button className="main" disabled={!respuesta.trim()} onClick={ver}>{usar}</button>
      {aviso && <p className="box" aria-live="polite">{aviso}</p>}
      <p className="mu">Perplexity puede inventar o cambiar notas, sobre todo si pides la canción por su nombre. Compara siempre con la partitura.</p>
    </>
  )
}
