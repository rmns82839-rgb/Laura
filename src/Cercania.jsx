import { MARGEN } from './useAfinacion.js'

const BARRAS = 24

// Barra como un medidor de sonido: se llena y cambia de color al acercarse a la nota
export default function Cercania({ dif }) {
  const lejos = dif === null ? null : Math.max(0, Math.abs(dif) - MARGEN) / 575
  const nivel = lejos === null ? 0 : (1 - Math.min(1, lejos)) ** 1.6
  const prendidas = Math.round(nivel * BARRAS)
  const color = nivel >= 1 ? '#1f9d55' : nivel > 0.6 ? '#e3b418' : nivel > 0.35 ? '#e8792b' : '#d64545'
  return (
    <div className="cercania" role="meter" aria-label="Qué tan cerca estás" aria-valuenow={Math.round(nivel * 100)}>
      {Array.from({ length: BARRAS }, (_, n) => (
        <i key={n} style={{ height: `${30 + (70 * (n + 1)) / BARRAS}%`, background: n < prendidas ? color : undefined }} />
      ))}
    </div>
  )
}
