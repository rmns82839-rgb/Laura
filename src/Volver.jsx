import Horizontal from './Horizontal.jsx'

export default function Volver({ onClick }) {
  return (
    <div className="g g2">
      <button onClick={onClick}>← Volver atrás</button>
      <Horizontal />
    </div>
  )
}
