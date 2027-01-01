import Horizontal from './Horizontal.jsx'

export default function Volver({ onClick, titulo }) {
  return (
    <div className="cabeza">
      <button onClick={onClick}>← Volver atrás</button>
      <Horizontal />
      {titulo && <h1>{titulo}</h1>}
    </div>
  )
}
