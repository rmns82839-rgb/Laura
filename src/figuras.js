export const FIGURAS = [
  { id: 'r', nombre: 'Redonda', d: 4 },
  { id: 'b', nombre: 'Blanca', d: 2 },
  { id: 'n', nombre: 'Negra', d: 1 },
  { id: 'c', nombre: 'Corchea', d: 0.5 },
  { id: 's', nombre: 'Semicorchea', d: 0.25 },
]
export const dura = (f, punto) => FIGURAS.find((x) => x.id === f).d * (punto ? 1.5 : 1)
export const nombreFigura = (p) => `${FIGURAS.find((x) => x.id === p.fig).nombre}${p.punto ? ' con puntillo' : ''}`
