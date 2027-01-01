// Canciones compartidas en Neon, a través de /api/canciones. Sin la base de datos, la app no muestra esta parte.
import { useEffect, useState } from 'react'

const RUTA = '/api/canciones'

const leerTexto = (k) => { try { return localStorage.getItem(k) || '' } catch { return '' } }
export const codigoGuardado = () => leerTexto('grupo-codigo')
export const rolGuardado = () => leerTexto('grupo-rol')
export const copiaGuardada = () => { try { return JSON.parse(leerTexto('grupo-canciones')) || [] } catch { return [] } }

// recuerda la última respuesta para que la pantalla no espere a la red
export function useHayNube() {
  const [hay, setHay] = useState(() => leerTexto('grupo-hay') === 'si')
  useEffect(() => {
    fetch(RUTA).then((r) => r.json()).then(({ hay }) => {
      localStorage.setItem('grupo-hay', hay ? 'si' : 'no')
      setHay(!!hay)
    }).catch(() => { /* sin internet: se queda lo recordado */ })
  }, [])
  return hay
}

async function llamar(accion, datos) {
  let r
  try {
    r = await fetch(RUTA, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion, ...datos }),
      signal: AbortSignal.timeout(12000),
    })
  } catch { throw new Error('No hay conexión con la base de datos. Revisa el internet.') }
  const cuerpo = await r.json().catch(() => null)
  if (!r.ok || !cuerpo) throw new Error(cuerpo?.error || 'La base de datos no respondió. Intenta de nuevo.')
  return cuerpo.datos
}

export async function listar(codigo = codigoGuardado()) {
  const filas = await llamar('listar', { codigo })
  const canciones = filas.map((f) => ({ ...f.datos, id: f.id, titulo: f.titulo }))
  localStorage.setItem('grupo-canciones', JSON.stringify(canciones))
  return canciones
}

export async function entrar(codigo) {
  const rol = await llamar('rol', { codigo })
  localStorage.setItem('grupo-codigo', codigo)
  localStorage.setItem('grupo-rol', rol)
  return rol
}

export function salir() {
  for (const k of ['grupo-codigo', 'grupo-rol', 'grupo-canciones']) localStorage.removeItem(k)
}

export const compartir = ({ id, titulo, ...datos }) =>
  llamar('compartir', { codigo: codigoGuardado(), id, titulo: titulo.trim(), cancion: datos })

export const borrar = (id) => llamar('borrar', { codigo: codigoGuardado(), id })
