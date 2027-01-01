// Musicales y videos del canal. Con YOUTUBE_API_KEY (solo en Vercel) se ven de 15 en 15;
// sin clave quedan los últimos 15 de la lista, por el feed público.
import { LISTA } from '../src/datos/musicales.js'

const limpiar = (t) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

export function leerFeed(xml) {
  return xml.split('<entry>').slice(1).map((e) => ({
    id: e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1],
    titulo: limpiar(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
    fecha: e.match(/<published>([^<]+)<\/published>/)?.[1],
  })).filter((v) => v.id)
}

let subidos // lista con todos los videos del canal dueño de los musicales

async function api(ruta, datos) {
  const url = `https://www.googleapis.com/youtube/v3/${ruta}?${new URLSearchParams({ ...datos, key: process.env.YOUTUBE_API_KEY })}`
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!r.ok) throw new Error(`YouTube ${r.status}`)
  return r.json()
}

async function deLista(playlistId, pagina) {
  const lista = await api('playlistItems', { part: 'contentDetails', playlistId, maxResults: 15, ...(pagina && { pageToken: pagina }) })
  const ids = lista.items.map((x) => x.contentDetails.videoId).join(',')
  // los borrados o privados no vienen en los detalles
  const detalle = await api('videos', { part: 'snippet,liveStreamingDetails,status', id: ids })
  return {
    siguiente: lista.nextPageToken ?? '',
    // fuera las transmisiones sin empezar y los que no dejan verse aquí
    videos: detalle.items.filter((v) => v.snippet.liveBroadcastContent !== 'upcoming' && v.status?.embeddable !== false).map((v) => ({
      id: v.id,
      titulo: limpiar(v.snippet.title),
      fecha: v.liveStreamingDetails?.actualStartTime ?? v.snippet.publishedAt,
    })),
  }
}

async function todos(pagina) {
  if (!subidos) {
    const dueno = (await api('playlists', { part: 'snippet', id: LISTA })).items[0].snippet.channelId
    subidos = `UU${dueno.slice(2)}`
  }
  return deLista(subidos, pagina)
}

export default async function handler(req, res) {
  const pideTodos = req.query?.lista === 'todos'
  const pagina = /^[\w-]{1,200}$/.test(req.query?.pagina ?? '') ? req.query.pagina : ''
  let datos = { videos: [], siguiente: '' }
  try {
    if (process.env.YOUTUBE_API_KEY) datos = await (pideTodos ? todos(pagina) : deLista(LISTA, pagina))
    else if (pideTodos) datos.sinClave = true
    else {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${LISTA}`, { signal: AbortSignal.timeout(8000) })
      if (r.ok) datos.videos = leerFeed(await r.text())
    }
  } catch { datos.error = true }
  res.setHeader('Cache-Control', datos.videos.length ? 'public, s-maxage=600, stale-while-revalidate=3600' : 's-maxage=45')
  res.status(200).json(datos)
}
