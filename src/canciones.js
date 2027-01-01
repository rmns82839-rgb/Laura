const PC = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 }
const TIPOS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6] }
const RE = /^(do|re|mi|fa|sol|la|si)([#♯b♭]?)(m7|m|7|dim)?(['’]?)$/i

// Convierte un texto en pasos para la guía. "-" alarga el paso anterior.
export function leer(texto, tipo) {
  const pasos = [], errores = []
  texto.trim().split(/[\s|]+/).filter(Boolean).forEach((w) => {
    if (w === '-') {
      const u = pasos[pasos.length - 1]
      if (u) u.d += 1
      return
    }
    const m = w.match(RE)
    if (!m || (tipo === 'notas' && m[3])) return errores.push(w)
    const [, nombre, alt, sufijo = '', agudo] = m
    const pc = (PC[nombre.toLowerCase()] + (/[#♯]/.test(alt) ? 1 : alt ? -1 : 0) + 12) % 12
    const k = tipo === 'acordes' ? TIPOS[sufijo.toLowerCase()].map((x) => pc + x) : [pc + (agudo ? 12 : 0)]
    pasos.push({ t: w, k, d: 1 })
  })
  return { pasos, errores }
}

// Melodías de dominio público
export const CLASICAS = [
  { id: 'alegria', titulo: 'Himno de la alegría', tipo: 'notas', texto: 'Mi Mi Fa Sol Sol Fa Mi Re Do Do Re Mi Mi Re Re - Mi Mi Fa Sol Sol Fa Mi Re Do Do Re Mi Re Do Do -' },
  { id: 'cristo', titulo: 'Cristo me ama', tipo: 'notas', texto: "Sol Mi Mi Re Mi Sol Sol - La La Do' La La Sol Sol - Sol Mi Mi Re Mi Sol Sol - La La Sol Do Mi Re Do -" },
  { id: 'gracia', titulo: 'Sublime gracia', tipo: 'notas', texto: "Re Sol - Si Sol Si - La Sol - Mi Re - Re Sol - Si Sol Si - La Re' -" },
]
