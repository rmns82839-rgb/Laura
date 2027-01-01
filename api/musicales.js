// Videos del canal. Con YOUTUBE_API_KEY (solo en Vercel) se ven todos, de 15 en 15.
// La lista "MMM Musicales" también se lee por el feed público, sin clave.
import { LISTA, USUARIO } from '../src/datos/musicales.js'

const limpiar = (t) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

export function leerFeed(xml) {
  return xml.split('<entry>').slice(1).map((e) => ({
    id: e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1],
    titulo: limpiar(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
    fecha: e.match(/<published>([^<]+)<\/published>/)?.[1],
  })).filter((v) => v.id)
}

let subidos // lista "Subidos" del canal, se pide una sola vez

async function api(ruta, datos) {
  const url = `https://www.googleapis.com/youtube/v3/${ruta}?${new URLSearchParams({ ...datos, key: process.env.YOUTUBE_API_KEY })}`
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!r.ok) throw new Error(`YouTube ${r.status}`)
  return r.json()
}

async function todos(pagina) {
  subidos ??= (await api('channels', { part: 'contentDetails', forHandle: USUARIO })).items[0].contentDetails.relatedPlaylists.uploads
  const lista = await api('playlistItems', { part: 'contentDetails', playlistId: subidos, maxResults: 15, ...(pagina && { pageToken: pagina }) })
  const ids = lista.items.map((x) => x.contentDetails.videoId).join(',')
  const detalle = await api('videos', { part: 'snippet,liveStreamingDetails', id: ids })
  return {
    siguiente: lista.nextPageToken ?? '',
    // las transmisiones programadas que no han empezado no se muestran
    videos: detalle.items.filter((v) => v.snippet.liveBroadcastContent !== 'upcoming').map((v) => ({
      id: v.id,
      titulo: limpiar(v.snippet.title),
      fecha: v.liveStreamingDetails?.actualStartTime ?? v.snippet.publishedAt,
    })),
  }
}

export default async function handler(req, res) {
  const pideTodos = req.query?.lista === 'todos'
  const pagina = /^[\w-]{1,200}$/.test(req.query?.pagina ?? '') ? req.query.pagina : ''
  let datos = { videos: [], siguiente: '' }
  try {
    if (pideTodos) {
      if (!process.env.YOUTUBE_API_KEY) datos.sinClave = true
      else datos = await todos(pagina)
    } else {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${LISTA}`, { signal: AbortSignal.timeout(8000) })
      if (r.ok) datos.videos = leerFeed(await r.text())
    }
  } catch { datos.error = true }
  res.setHeader('Cache-Control', datos.videos.length ? 'public, s-maxage=600, stale-while-revalidate=3600' : 's-maxage=45')
  res.status(200).json(datos)
}
