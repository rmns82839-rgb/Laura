// Canciones que tienen melodía y por eso se pueden cantar
import { CLASICAS, leer } from './canciones.js'
import { copiaGuardada } from './nube.js'
import { transportar } from './transportar.js'

const leerLocal = (k, vacio) => { try { return JSON.parse(localStorage.getItem(k)) ?? vacio } catch { return vacio } }

function preparar(c) {
  const melodia = c.tipo === 'notas' ? c.texto : c.melodia
  if (!melodia?.trim()) return null
  const { pasos, lineas } = leer(melodia, 'notas')
  // respeta el tono que se le dejó a la canción
  const tono = +leerLocal(`tono:${c.titulo}`, 0) || 0
  const subidos = transportar(pasos, null, tono).pasos
  return subidos.some((p) => p.k.length) ? { titulo: c.titulo, pasos: subidos, lineas } : null
}

export function cantables() {
  const vistas = new Set()
  return [...leerLocal('canciones', []), ...copiaGuardada(), ...CLASICAS]
    .filter((c) => !vistas.has(c.titulo) && vistas.add(c.titulo))
    .map(preparar).filter(Boolean)
}
