import { useContext, useEffect, useRef, useState } from 'react'
import { useRecordado } from './useRecordado.js'
import Volver from './Volver.jsx'
import { acordesConTiempo, acordesDelAudio, acordesSugeridos, escribirMelodia, notasDeAcorde } from './sacar/analisis.js'
import { leer } from './canciones.js'
import { audio as motor, piano } from './audio.js'
import { Navegacion } from './navegacion.js'
import * as nube from './nube.js'
import { embed } from './video.js'

const SR = 22050
const MAXIMO = 6 * 60

// deja el audio en un solo canal; opcionalmente recortado a la zona de la voz
async function preparar(audio, filtrar) {
  const ctx = new OfflineAudioContext(1, Math.ceil(Math.min(audio.duration, MAXIMO) * SR), SR)
  const fuente = ctx.createBufferSource()
  fuente.buffer = audio
  let nodo = fuente
  if (filtrar) {
    for (const [tipo, hz] of [['highpass', 220], ['lowpass', 1400]]) {
      const f = ctx.createBiquadFilter()
      f.type = tipo; f.frequency.value = hz
      nodo = nodo.connect(f)
    }
  }
  nodo.connect(ctx.destination)
  fuente.start()
  return (await ctx.startRendering()).getChannelData(0)
}

// video: cuando se llega desde Musicales, suena aquí mismo mientras la app escucha
export default function Sacar({ onBack, video }) {
  const { ir } = useContext(Navegacion)
  const [elegido, setTipo] = useRecordado('sacar-tipo', 'solo')
  const tipo = video ? 'banda' : elegido
  const [res, setRes] = useRecordado(video ? `sacar:${video.id}` : 'sacar-resultado', null)
  const [avance, setAvance] = useState(null)
  const [error, setError] = useState('')
  const [grabando, setGrabando] = useState(0)
  const grabadora = useRef(null)
  const trabajo = useRef(null)
  const [oir, setOir] = useState('todo')
  const sonando = useRef([])

  const callar = () => { sonando.current.forEach((f) => f()); sonando.current = [] }
  useEffect(() => () => {
    callar()
    trabajo.current?.terminate()
    if (grabadora.current) { grabadora.current.onstop = null; grabadora.current.stream.getTracks().forEach((t) => t.stop()) }
  }, [])
  useEffect(() => {
    if (!grabando) return
    const t = setTimeout(() => (grabando > MAXIMO ? parar() : setGrabando(grabando + 1)), 1000)
    return () => clearTimeout(t)
  }, [grabando])

  const analizar = async (blob, titulo) => {
    setError(''); setRes(null); setAvance(0)
    try {
      const ctx = new AudioContext()
      const audio = await ctx.decodeAudioData(await blob.arrayBuffer())
      ctx.close()
      const muestras = await preparar(audio, tipo === 'banda')
      const banda = tipo === 'banda' ? await preparar(audio, false) : null
      const w = new Worker(new URL('./sacar/analisis.worker.js', import.meta.url), { type: 'module' })
      trabajo.current = w
      w.onmessage = ({ data }) => {
        if (!data.listo) return setAvance(data.avance)
        w.terminate(); setAvance(null)
        const { notas, oido, pulso } = data.listo
        if (!notas.length) return setError('No reconocí notas. Prueba con un audio más claro o más fuerte.')
        setRes(armar({ titulo, notas, oido }, pulso))
      }
      w.onerror = () => { w.terminate(); setAvance(null); setError('No pude analizar ese audio.') }
      w.postMessage({ muestras, sr: SR, banda })
    } catch {
      setAvance(null)
      setError('No pude abrir ese archivo. Prueba con MP3, M4A o WAV.')
    }
  }

  // con el pulso se escriben de nuevo las figuras y los acordes
  function armar(base, pulso) {
    const { texto, pasos } = escribirMelodia(base.notas, pulso)
    const acordes = base.oido ? (base.oido.bajo ? acordesDelAudio(base.oido) : base.acordes) : acordesSugeridos(pasos)
    return { ...base, pulso, melodia: texto, acordes, original: { melodia: texto, acordes } }
  }

  const grabar = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      const g = new MediaRecorder(stream), partes = []
      g.ondataavailable = (e) => partes.push(e.data)
      g.onstop = () => { stream.getTracks().forEach((t) => t.stop()); analizar(new Blob(partes, { type: g.mimeType }), video?.titulo ?? '') }
      g.start()
      grabadora.current = g
      setRes(null); setGrabando(1)
    } catch {
      setError('No pude usar el micrófono. Dale permiso en el navegador.')
    }
  }
  function parar() {
    setGrabando(0)
    grabadora.current?.state === 'recording' && grabadora.current.stop()
  }

  // melodía y acordes a la vez. Si no se ha editado el texto, cada nota suena
  // en el mismo momento que en el audio; si se editó, se sigue el pulso
  const escuchar = () => {
    if (sonando.current.length) return callar()
    const t0 = motor().currentTime + 0.1, beat = 60 / res.pulso, melodiaT = [], acordesT = []
    if (res.melodia === res.original?.melodia) {
      const medio = res.notas.map((n) => n.midi).sort((a, b) => a - b)[res.notas.length >> 1]
      const octavas = Math.round((66 - medio) / 12) * 12
      res.notas.forEach((n) => melodiaT.push({ k: [n.midi + octavas - 60], ini: n.ini, d: n.fin - n.ini }))
    } else {
      let t = 0
      leer(res.melodia, 'notas').pasos.forEach((p) => { melodiaT.push({ k: p.k, ini: t, d: p.d * beat }); t += p.d * beat })
    }
    if (res.oido?.bajo && res.acordes === res.original?.acordes) {
      acordesConTiempo(res.oido).forEach((a) => acordesT.push({ k: notasDeAcorde(a.nombre), ini: a.ini, d: a.fin - a.ini }))
    } else {
      res.acordes.split(/[\s|-]+/).filter(Boolean).forEach((a, i) => acordesT.push({ k: notasDeAcorde(a), ini: i * beat * 2, d: beat * 2 }))
    }
    const todo = [
      ...(oir !== 'acordes' ? melodiaT.map((n) => ({ ...n, f: 1 })) : []),
      // un acorde largo se vuelve a pulsar cada dos tiempos
      ...(oir !== 'melodia' ? acordesT.flatMap((a) => {
        const veces = Math.max(1, Math.round(a.d / (beat * 2))), d = a.d / veces
        return Array.from({ length: veces }, (_, i) => ({ k: a.k, ini: a.ini + i * d, d, f: 0.45 }))
      }) : []),
    ].sort((a, b) => a.ini - b.ini)
    if (!todo.length) return
    // se programa de a pocos segundos para no crear miles de osciladores de golpe
    let i = 0, fin = 0
    const vivas = []
    const cargar = () => {
      for (; i < todo.length && t0 + todo[i].ini - todo[0].ini < motor().currentTime + 3; i++) {
        const n = todo[i], cuando = t0 + n.ini - todo[0].ini
        n.k.forEach((k) => vivas.push(piano(k, cuando, n.d, n.f)))
        fin = Math.max(fin, cuando + n.d)
      }
      if (i >= todo.length && motor().currentTime > fin) callar()
    }
    const reloj = setInterval(cargar, 500)
    sonando.current = [() => clearInterval(reloj), () => vivas.forEach((f) => f())]
    cargar()
  }

  const guardar = async (paraTodos) => {
    callar()
    if (!res.titulo.trim()) return setError('Ponle nombre a la canción para guardarla.')
    const conAcordes = !!res.acordes.trim()
    const c = {
      id: res.id ?? String(Date.now()), titulo: res.titulo.trim(),
      tipo: conAcordes ? 'acordes' : 'notas',
      texto: conAcordes ? res.acordes : res.melodia,
      melodia: conAcordes ? res.melodia : '',
      pulso: res.pulso, compas: 4,
    }
    let mias = []
    try { mias = JSON.parse(localStorage.getItem('mis-canciones')) || [] } catch { /* vacío */ }
    localStorage.setItem('mis-canciones', JSON.stringify([...mias.filter((x) => x.id !== c.id), c]))
    if (paraTodos) {
      try { await nube.compartir(c) } catch (e) { setRes({ ...res, id: c.id }); return setError(`Se guardó en tu celular, pero no se compartió. ${e.message}`) }
    }
    setRes(null)
    ir('canciones')
  }

  const malas = res ? [...leer(res.acordes, 'acordes').errores, ...leer(res.melodia, 'notas').errores] : []
  const cambiarPulso = (p) => { callar(); setRes(armar(res, Math.max(40, Math.min(180, p)))) }

  return (
    <>
      <Volver onClick={() => { callar(); if (res) return setRes(null); onBack() }} />
      <h1>{video ? 'Sacar los acordes' : 'Sacar de un audio'}</h1>
      {video && !res && avance === null && <>
        <div className="reproductor">
          <iframe src={embed(video.id)} title={video.titulo} allow="autoplay; encrypted-media" />
        </div>
        <p className="titulo-video">{video.titulo}</p>
        <button className="main" onClick={grabando ? parar : grabar}>
          {grabando ? `■ Terminar (${Math.floor((grabando - 1) / 60)}:${String((grabando - 1) % 60).padStart(2, '0')})` : '● Escuchar desde aquí'}
        </button>
        <div className="box">
          <p><b>1.</b> Dale play al video.</p>
          <p><b>2.</b> Cuando pase la intro del canal y empiece el canto, toca «Escuchar desde aquí».</p>
          <p><b>3.</b> Toca «Terminar» al acabar el coro.</p>
          <p className="mu">Sin audífonos y con volumen alto.</p>
        </div>
      </>}
      {!video && !res && avance === null && <>
        <div className="segmentos">
          {[['solo', 'Voz o instrumento'], ['banda', 'Con acompañamiento']].map(([id, n]) => (
            <button key={id} className={tipo === id ? 'on' : ''} aria-pressed={tipo === id} onClick={() => setTipo(id)}>{n}</button>
          ))}
        </div>
        <p className="mu">{tipo === 'solo' ? 'Lo que mejor sale: una sola voz, un silbido o un instrumento. Los acordes serán sugeridos.' : 'Los acordes salen del audio. La melodía puede quedar con errores.'}</p>
        {grabando
          ? <button className="main" onClick={parar}>■ Terminar ({Math.floor((grabando - 1) / 60)}:{String((grabando - 1) % 60).padStart(2, '0')})</button>
          : <>
            <button className="main" onClick={grabar}>● Grabar</button>
            <label className="main archivo">Subir un audio
              <input type="file" accept="audio/*,video/mp4" hidden onChange={(e) => {
                const f = e.target.files[0]
                e.target.value = ''
                if (f) analizar(f, f.name.replace(/\.[^.]+$/, ''))
              }} />
            </label>
          </>}
        <div className="box">
          <p><b>¿Está en YouTube?</b></p>
          <p>La app no puede abrir enlaces. Reprodúcela en otro equipo y toca «Grabar» aquí cerca del parlante.</p>
        </div>
      </>}
      {avance !== null && (
        <div className="box c">
          <p><b>Escuchando la canción…</b></p>
          <div className="sostener"><i style={{ width: `${Math.round(avance * 100)}%` }} /></div>
        </div>
      )}
      {error && <p className="box" aria-live="polite">{error}</p>}
      {res && <>
        <input placeholder="Nombre de la canción" value={res.titulo} onChange={(e) => { setError(''); setRes({ ...res, titulo: e.target.value }) }} />
        <div className="tono">
          <button aria-label="Pulso más lento" onClick={() => cambiarPulso(res.pulso - 4)}>−</button>
          <button>Pulso {res.pulso}</button>
          <button aria-label="Pulso más rápido" onClick={() => cambiarPulso(res.pulso + 4)}>+</button>
        </div>
        <h2>{res.oido ? 'Acordes' : 'Acordes sugeridos'}</h2>
        <textarea rows="4" value={res.acordes} onChange={(e) => setRes({ ...res, acordes: e.target.value })} />
        <h2>Melodía</h2>
        <textarea rows="6" value={res.melodia} onChange={(e) => { callar(); setRes({ ...res, melodia: e.target.value }) }} />
        <p className="mu">Revísala de oído: puede traer errores. Cambiar el pulso la vuelve a escribir.</p>
        {malas.length > 0 && <p className="box">No entiendo: {malas.join(', ')}</p>}
        <div className="segmentos">
          {[['todo', 'Todo'], ['melodia', 'Melodía'], ['acordes', 'Acordes']].map(([id, n]) => (
            <button key={id} className={oir === id ? 'on' : ''} aria-pressed={oir === id} onClick={() => { callar(); setOir(id) }}>{n}</button>
          ))}
        </div>
        <button className="main" onClick={escuchar}>▶ Escuchar en piano o detener</button>
        <button className="main" disabled={malas.length > 0} onClick={() => guardar(false)}>Guardar</button>
        {nube.codigoGuardado() && <button className="main" disabled={malas.length > 0} onClick={() => guardar(true)}>Guardar y compartir con el grupo</button>}
      </>}
    </>
  )
}
