const PC = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 }
const TIPOS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6] }
const RE = /^(do|re|mi|fa|sol|la|si)([#♯b♭]?)(m7|m|7|dim)?(['’]?)$/i

function paso(w, tipo) {
  const m = w.match(RE)
  if (!m || (tipo === 'notas' && m[3])) return null
  const [, nombre, alt, sufijo = '', agudo] = m
  const pc = (PC[nombre.toLowerCase()] + (/[#♯]/.test(alt) ? 1 : alt ? -1 : 0) + 12) % 12
  const k = tipo === 'acordes' ? TIPOS[sufijo.toLowerCase()].map((x) => pc + x) : [pc + (agudo ? 12 : 0)]
  return { t: w, k, d: 1, letra: '' }
}

// Convierte un texto en pasos para la guía. "-" alarga el paso anterior.
// Con letra: "[Sol]Pala[Do]bra" pone cada nota antes de su sílaba.
export function leer(texto, tipo) {
  const pasos = [], errores = [], lineas = []
  const conLetra = texto.includes('[')
  const agregar = (w) => {
    if (w === '-') {
      const u = pasos[pasos.length - 1]
      if (u) u.d += 1
      return u
    }
    const p = paso(w, tipo)
    if (!p) return void errores.push(w)
    pasos.push(p)
    return p
  }
  if (!conLetra) {
    texto.split(/[\s|]+/).filter(Boolean).forEach(agregar)
    return { pasos, errores, lineas }
  }
  texto.split('\n').filter((l) => l.trim()).forEach((linea) => {
    const [antes, ...resto] = linea.split(/\[([^\]]*)\]/)
    const trozos = []
    const n = lineas.push(trozos) - 1
    if (antes) trozos.push({ texto: antes })
    for (let i = 0; i < resto.length; i += 2) {
      const w = resto[i].trim()
      const p = agregar(w)
      if (w !== '-' && p) p.linea = n
      trozos.push({ texto: resto[i + 1], paso: p && pasos.indexOf(p) })
    }
  })
  return { pasos, errores, lineas }
}

// Melodías de dominio público. Letras: originales en inglés (1779 y 1860).
export const CLASICAS = [
  {
    id: 'gracia', titulo: 'Sublime gracia', tipo: 'notas',
    texto: "[Re]A[Sol]ma[-][Si]zi[Sol]ng [Si]grace,[-] [La]how [Sol]sweet [-][Mi]the [Re]sound[-]\n[Re]That [Sol]saved [-][Si]a [Sol] [Si]wretch [-][La]like [Re']me![-]\n[Si]I [Re']once [-][Si]was [Re'] [Si]lost,[-] [Re]but [Mi]now [-][Sol]am [Sol] [Mi] [Re]found,[-]\n[Re]Was [Sol]blind, [-][Si]but [Sol] [Si]now [-][La]I [Sol]see.[-]",
  },
  {
    id: 'cristo', titulo: 'Cristo me ama', tipo: 'notas',
    texto: "[Sol]Je[Mi]sus [Mi]loves [Re]me! [Mi]This [Sol]I [Sol]know,[-]\n[La]For [La]the [Do']Bi[La]ble [La]tells [Sol]me [Sol]so;[-]\n[Sol]Lit[Mi]tle [Mi]ones [Re]to [Mi]Him [Sol]be[Sol]long;[-]\n[La]They [La]are [Sol]weak, [Do]but [Mi]He [Re]is [Do]strong.[-]",
  },
  { id: 'alegria', titulo: 'Himno de la alegría', tipo: 'notas', texto: 'Mi Mi Fa Sol Sol Fa Mi Re Do Do Re Mi Mi Re Re - Mi Mi Fa Sol Sol Fa Mi Re Do Do Re Mi Re Do Do -' },
]
