// Canciones compartidas en Supabase. Sin las dos variables, la app funciona igual y no muestra esta parte.
const URL = import.meta.env.VITE_SUPABASE_URL
const LLAVE = import.meta.env.VITE_SUPABASE_ANON_KEY

export const hayNube = !!(URL && LLAVE)

const leerTexto = (k) => { try { return localStorage.getItem(k) || '' } catch { return '' } }
export const codigoGuardado = () => leerTexto('grupo-codigo')
export const rolGuardado = () => leerTexto('grupo-rol')
export const copiaGuardada = () => { try { return JSON.parse(leerTexto('grupo-canciones')) || [] } catch { return [] } }

async function llamar(funcion, datos) {
  let r
  try {
    r = await fetch(`${URL.replace(/\/$/, '')}/rest/v1/rpc/${funcion}`, {
      method: 'POST', headers: { apikey: LLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(datos),
    })
  } catch { throw new Error('No hay conexión con la base de datos. Revisa el internet.') }
  const texto = await r.text()
  if (!r.ok) {
    let mensaje
    try { mensaje = JSON.parse(texto).message } catch { /* sin detalle */ }
    throw new Error(mensaje || 'La base de datos no respondió. Puede estar pausada.')
  }
  return texto ? JSON.parse(texto) : null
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
  llamar('compartir', { codigo: codigoGuardado(), p_id: id, p_titulo: titulo.trim(), p_datos: datos })

export const borrar = (id) => llamar('borrar', { codigo: codigoGuardado(), p_id: id })
