// Lee la lista de musicales del canal por el feed público de YouTube (no necesita clave)
import { LISTA } from '../src/datos/musicales.js'

const limpiar = (t) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

export function leerFeed(xml) {
  return xml.split('<entry>').slice(1).map((e) => ({
    id: e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1],
    titulo: limpiar(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
  })).filter((v) => v.id)
}

export default async function handler(req, res) {
  let videos = []
  try {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${LISTA}`, { signal: AbortSignal.timeout(8000) })
    if (r.ok) videos = leerFeed(await r.text())
  } catch { /* quedan los videos fijos */ }
  res.setHeader('Cache-Control', videos.length ? 'public, s-maxage=600, stale-while-revalidate=3600' : 's-maxage=45')
  res.status(200).json({ videos })
}
