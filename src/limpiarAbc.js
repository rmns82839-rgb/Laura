// Saca solo el código ABC de una respuesta que trae explicaciones, comillas de código o citas [1]
export function limpiarAbc(respuesta) {
  const lineas = respuesta.replace(/\r/g, '').replace(/\[\d+\]/g, '').split('\n').map((l) => l.trim())
  let inicio = lineas.findIndex((l) => /^X:/.test(l))
  if (inicio < 0) inicio = lineas.findIndex((l) => /^[TMLQK]:/.test(l))
  if (inicio < 0) return ''
  const salida = []
  let conClave = false
  for (const l of lineas.slice(inicio)) {
    if (l.startsWith('```')) break
    if (!l) continue
    const campo = /^[A-Za-z]:(?!\|)/.test(l) || l.startsWith('%')
    const musica = conClave && /^[\sA-Ga-gzx0-9/^_=,'<>()[\]|:.~{}-]+$/.test(l.replace(/"[^"]*"|![^!]*!|\[V:[^\]]*\]/g, ''))
    if (!campo && !musica) break
    if (/^K:/.test(l)) conClave = true
    salida.push(l)
  }
  return conClave && salida.some((l) => l.includes('|')) ? salida.join('\n') : ''
}
