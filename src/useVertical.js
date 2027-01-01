import { useEffect, useState } from 'react'

const consulta = '(orientation: portrait)'

export function useVertical() {
  const [vertical, setVertical] = useState(() => matchMedia(consulta).matches)
  useEffect(() => {
    const m = matchMedia(consulta)
    const cambio = () => setVertical(m.matches)
    m.addEventListener('change', cambio)
    return () => m.removeEventListener('change', cambio)
  }, [])
  return vertical
}
