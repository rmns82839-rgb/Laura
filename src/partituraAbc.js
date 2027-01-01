// Utilidades sobre el texto ABC: nombres Do Re Mi, reproducción, PDF y guardado
import { leerAbc } from './abc.js'

const NOMBRE = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' }
const SEMITONOS = [0, 2, 4, 5, 7, 9, 11]

// pone el nombre debajo de cada nota, solo para dibujar
const BEMOLES = { F: 'B', Dm: 'B', Bb: 'BE', Gm: 'BE', Eb: 'BEA', Cm: 'BEA', Ab: 'BEAD', Fm: 'BEAD' }
const SOSTENIDOS = { G: 'F', Em: 'F', D: 'FC', Bm: 'FC', A: 'FCG', 'F#m': 'FCG', E: 'FCGD', 'C#m': 'FCGD' }

export const conNombres = (abc) => {
  const k = abc.match(/^K:\s*([A-G][#b]?m?)/m)?.[1]
  const alterada = (l) => (BEMOLES[k]?.includes(l) ? '♭' : SOSTENIDOS[k]?.includes(l) ? '♯' : '')
  return abc.split('\n').map((linea) => {
  if (/^\s*([A-Za-z]:|%)/.test(linea)) return linea
  return linea.replace(/("[^"]*"|\[V:[^\]]*\]|![^!]*!)|(\[(?:[\^_=]*[A-Ga-g][,']*[\d/]*-?)+\][\d/]*-?)|([\^_=]*[A-Ga-g][,']*)/g, (todo, aparte, acorde, nota) => {
    if (aparte) return todo
    const letras = (acorde ?? nota).match(/[A-Ga-g]/g)
    const l = letras.at(-1).toUpperCase()
    return `"_${NOMBRE[l]}${alterada(l)}"${todo}`
  })
}).join('\n')
}

export function programar(abc) {
  let segundos = 0
  const notas = [0, 1].flatMap((voz) => {
    const v = leerAbc(abc, { voz, crudo: true })
    const tiempo = 60 / (v.pulso || 60)
    let en = 0
    const lista = v.notas.flatMap((n) => {
      const inicio = en
      en += n.t * tiempo
      const p = SEMITONOS[((n.grado % 7) + 7) % 7] + 12 * Math.floor(n.grado / 7) + (n.alt === '#' ? 1 : n.alt === 'b' ? -1 : 0)
      return n.silencio ? [] : [{ p, en: inicio, dura: n.t * tiempo }]
    })
    segundos = Math.max(segundos, en)
    return lista
  })
  return { notas, segundos }
}

const aImagen = (svg) => new Promise((ok, mal) => {
  const ancho = svg.viewBox.baseVal.width || svg.width.baseVal.value
  const alto = svg.viewBox.baseVal.height || svg.height.baseVal.value
  const copia = svg.cloneNode(true)
  copia.setAttribute('width', ancho); copia.setAttribute('height', alto)
  copia.setAttribute('color', '#000'); copia.style.color = '#000'
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copia)], { type: 'image/svg+xml' }))
  const img = new Image()
  img.onload = () => {
    const c = document.createElement('canvas')
    c.width = ancho * 2; c.height = alto * 2
    const x = c.getContext('2d')
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height)
    x.drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(url)
    ok({ datos: c.toDataURL('image/png'), ancho, alto })
  }
  img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('svg')) }
  img.src = url
})

export async function descargarPdf(abc, nombre) {
  const [{ default: abcjs }, { jsPDF }] = await Promise.all([import('abcjs'), import('jspdf')])
  const caja = document.createElement('div')
  caja.style.cssText = 'position:absolute;left:-9999px;top:0;width:760px;color:#000'
  document.body.appendChild(caja)
  try {
    // un dibujo por renglón, para no partir un pentagrama entre dos páginas
    abcjs.renderAbc(caja, abc, { staffwidth: 700, oneSvgPerLine: true })
    const pdf = new jsPDF({ unit: 'pt', format: 'letter' })
    const margen = 36, util = pdf.internal.pageSize.getWidth() - margen * 2, fondo = pdf.internal.pageSize.getHeight() - margen
    let y = margen
    for (const svg of caja.querySelectorAll('svg')) {
      const img = await aImagen(svg)
      const h = (img.alto * util) / img.ancho
      if (y + h > fondo && y > margen) { pdf.addPage(); y = margen }
      pdf.addImage(img.datos, 'PNG', margen, y, util, h, undefined, 'FAST')
      y += h
    }
    pdf.save(`${nombre.replace(/[\\/:*?"<>|]/g, ' ')}.pdf`)
  } finally {
    caja.remove()
  }
}

export function guardarCancion(abc, titulo) {
  const a = leerAbc(abc)
  let mias = []
  try { mias = JSON.parse(localStorage.getItem('mis-canciones')) || [] } catch { /* lista vacía */ }
  const cancion = { id: String(Date.now()), titulo, tipo: 'notas', texto: a.melodia, pulso: a.pulso ?? undefined, compas: a.compas ?? undefined }
  localStorage.setItem('mis-canciones', JSON.stringify([...mias, cancion]))
}
