// Ritmo marcado a mano, guardado en el celular. d: pulsos hasta la siguiente, s: pulsos que suena
const clave = (titulo, nombre, pasos) => `ritmo:${titulo}:${nombre}:${pasos.map((p) => (p.fig ? p.t + p.d : p.t)).join()}`

export function leerRitmo(titulo, nombre, pasos) {
  try { return JSON.parse(localStorage.getItem(clave(titulo, nombre, pasos))) } catch { return null }
}

export function guardarRitmo(titulo, nombre, pasos, ritmo) {
  if (ritmo) localStorage.setItem(clave(titulo, nombre, pasos), JSON.stringify(ritmo))
  else localStorage.removeItem(clave(titulo, nombre, pasos))
}

// marcas: [{ inicio, fin }] en segundos
export function calcularRitmo(marcas, pulso) {
  const aPulsos = (seg) => Math.round(((seg * pulso) / 60) * 100) / 100
  return marcas.map((m, i) => {
    const s = Math.max(0.2, aPulsos(m.fin - m.inicio))
    const d = i + 1 < marcas.length ? aPulsos(marcas[i + 1].inicio - m.inicio) : s + 1
    return { d, s: Math.min(s, d) }
  })
}
