// Canciones compartidas: la única puerta a la base de datos. DATABASE_URL vive solo en Vercel.
import { neon } from '@neondatabase/serverless'

const ACCIONES = {
  rol: ['select public.rol($1) as datos', (b) => [b.codigo]],
  listar: ['select * from public.listar($1)', (b) => [b.codigo]],
  compartir: ['select public.compartir($1, $2, $3, $4::jsonb)', (b) => [b.codigo, b.id, b.titulo, JSON.stringify(b.cancion)]],
  borrar: ['select public.borrar($1, $2)', (b) => [b.codigo, b.id]],
}

export function crear(consultar) {
  return async function atender(req, res) {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method === 'GET') return res.status(200).json({ hay: !!consultar })
    if (req.method !== 'POST' || !consultar) return res.status(404).json({ error: 'No disponible.' })
    const cuerpo = req.body || {}
    if (!Object.hasOwn(ACCIONES, cuerpo.accion)) return res.status(400).json({ error: 'Petición no válida.' })
    const [texto, valores] = ACCIONES[cuerpo.accion]
    try {
      const filas = await consultar(texto, valores(cuerpo))
      const datos = cuerpo.accion === 'listar' ? filas : filas[0]?.datos ?? null
      return res.status(200).json({ datos })
    } catch (e) {
      // P0001: los mensajes propios de las funciones (código incorrecto, solo el administrador…)
      if (e.code === 'P0001') return res.status(400).json({ error: e.message })
      console.error(e.code, e.message)
      return res.status(500).json({ error: 'La base de datos no respondió. Intenta de nuevo.' })
    }
  }
}

const url = process.env.DATABASE_URL
const sql = url ? neon(url) : null

export default crear(sql && ((texto, valores) => sql.query(texto, valores)))
