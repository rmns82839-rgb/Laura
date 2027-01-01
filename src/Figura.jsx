// Dibujos de figuras y silencios. (x, y) es el centro de la cabeza de la nota.
export function Nota({ x, y, fig, punto, abajo }) {
  const hueca = fig === 'r' || fig === 'b'
  const px = abajo ? x - 5.2 : x + 5.2
  const fin = abajo ? y + 30 : y - 30
  const s = abajo ? -1 : 1
  return (
    <g fill="currentColor" stroke="currentColor">
      <ellipse cx={x} cy={y} rx="5.8" ry="4.3" transform={`rotate(-20 ${x} ${y})`} fill={hueca ? 'none' : 'currentColor'} strokeWidth={hueca ? 2 : 1} />
      {fig !== 'r' && <line x1={px} y1={y} x2={px} y2={fin} strokeWidth="1.4" />}
      {(fig === 'c' || fig === 's') && <path d={`M${px} ${fin}q1 ${7 * s} 7 ${11 * s}q3 ${4 * s} 1 ${10 * s}`} fill="none" strokeWidth="1.8" />}
      {fig === 's' && <path d={`M${px} ${fin + 7 * s}q1 ${7 * s} 7 ${11 * s}q3 ${3 * s} 1 ${8 * s}`} fill="none" strokeWidth="1.8" />}
      {punto && <circle cx={x + 10} cy={y - 2} r="1.8" stroke="none" />}
    </g>
  )
}

// (x, y): y es la línea del medio del pentagrama
export function Silencio({ x, y, fig, punto }) {
  return (
    <g fill="currentColor" stroke="currentColor">
      {fig === 'r' && <rect x={x - 6} y={y - 10} width="12" height="5" />}
      {fig === 'b' && <rect x={x - 6} y={y - 5} width="12" height="5" />}
      {fig === 'n' && <path d={`M${x - 3} ${y - 15}l7 9l-5 6l5 8q-9 -3 -4 7`} fill="none" strokeWidth="2.4" />}
      {(fig === 'c' || fig === 's') && <>
        <circle cx={x - 4} cy={y - 5} r="2.6" />
        <path d={`M${x - 4} ${y - 3}q6 2 10 -4l-7 20`} fill="none" strokeWidth="1.7" />
      </>}
      {fig === 's' && <><circle cx={x - 6} cy={y + 4} r="2.6" /><path d={`M${x - 6} ${y + 6}q5 2 9 -3`} fill="none" strokeWidth="1.7" /></>}
      {punto && <circle cx={x + 9} cy={y - 5} r="1.8" stroke="none" />}
    </g>
  )
}

export function Icono({ fig, punto, silencio }) {
  return (
    <svg className="icono" viewBox="0 0 30 44" aria-hidden="true">
      {silencio ? <Silencio x={14} y={24} fig={fig} punto={punto} /> : <Nota x={12} y={35} fig={fig} punto={punto} />}
    </svg>
  )
}
