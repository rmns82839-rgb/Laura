// Saca los acordes (solos o encima de la letra) de lo que se copió de un chat
import { leer } from './canciones.js'

const TITULO = /^\s*[*#]*\s*(coro|estrofa|estribillo|verso|puente|pre-?coro|intro|final)\s*(\d+|[IVX]+)?\s*(\([^)]*\))?\s*:?\s*[*]*\s*$/i

export function limpiarAcordes(respuesta) {
  let texto = respuesta.replace(/\r/g, '').replace(/\[\d+\]/g, '')
  // si trae bloques de código se juntan todos y se deja por fuera la explicación
  const bloques = [...texto.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1])
  if (bloques.length) texto = bloques.join('\n')
  texto = texto.split('\n').filter((l) => l.trim() && !TITULO.test(l)).join('\n').trimEnd()
  const { pasos, errores } = leer(texto, 'acordes')
  return pasos.length >= 2 && !errores.length ? texto : ''
}
