import { useEffect, useState } from 'react'

// Como useState, pero sobrevive a recargar la página. Al salir de la pantalla
// (volver atrás) se olvida; al recargar no, porque ahí React no desmonta nada.
export function useRecordado(clave, inicial) {
  const k = `pantalla:${clave}`
  const [v, setV] = useState(() => {
    try {
      const g = sessionStorage.getItem(k)
      if (g !== null) return JSON.parse(g)
    } catch { /* sin memoria: se empieza de cero */ }
    return inicial
  })
  useEffect(() => {
    try { sessionStorage.setItem(k, JSON.stringify(v)) } catch { /* no cabe */ }
  }, [k, v])
  useEffect(() => () => { try { sessionStorage.removeItem(k) } catch { /* nada */ } }, [k])
  return [v, setV]
}
