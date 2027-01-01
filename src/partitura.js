// Convierte el texto de la melodía en notas editables y al revés
import { normalizar } from './canciones.js'
import { dura } from './figuras.js'

export const NOMBRES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']
const CIFRADO = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' }
const RE = /^(do|re|mi|fa|sol|la|si|[A-G]|sil)([#♯b♭]?)(['’]?)(?::([rbncs])(\.?))?$/i

// de tiempos a figura, para los textos escritos con "-"
function figuraDe(t) {
  for (const f of ['r', 'b', 'n', 'c', 's']) {
    for (const punto of [true, false]) if (dura(f, punto) === t) return { fig: f, punto }
  }
  return { fig: 'r', punto: false }
}

export function aNotas(texto) {
  texto = normalizar(texto, 'notas')
  const conLetra = texto.includes('[')
  const notas = []
  const agregar = (w, letra, salto) => {
    if (w === '-') {
      const u = notas[notas.length - 1]
      if (!u) return
      Object.assign(u, figuraDe(dura(u.fig, u.punto) + 1))
      u.letra += letra
      return
    }
    const m = w.match(RE)
    if (!m) return
    const [, n, alt, agudo, fig, punto] = m
    const silencio = n.toLowerCase() === 'sil'
    const nombre = silencio ? 'Do' : CIFRADO[n] ?? n[0].toUpperCase() + n.slice(1).toLowerCase()
    notas.push({
      grado: NOMBRES.indexOf(nombre) + (agudo ? 7 : 0), alt: /[#♯]/.test(alt) ? '#' : alt ? 'b' : '',
      fig: fig || 'n', punto: !!punto, silencio, letra, salto,
    })
  }
  if (!conLetra) texto.split(/[\s|]+/).filter(Boolean).forEach((w) => agregar(w, '', false))
  else texto.split('\n').filter((l) => l.trim()).forEach((linea, n) => {
    const [, ...resto] = linea.split(/\[([^\]]*)\]/)
    for (let i = 0; i < resto.length; i += 2) agregar(resto[i].trim(), resto[i + 1], n > 0 && i === 0)
  })
  return notas
}

export const token = (p) => (p.silencio ? 'Sil' : NOMBRES[p.grado % 7] + p.alt + (p.grado > 6 ? "'" : '')) + `:${p.fig}${p.punto ? '.' : ''}`

export function aTexto(notas) {
  if (!notas.some((p) => p.letra || p.salto)) return notas.map(token).join(' ')
  return notas.map((p, i) => `${p.salto && i ? '\n' : ''}[${token(p)}]${p.letra}`).join('')
}
