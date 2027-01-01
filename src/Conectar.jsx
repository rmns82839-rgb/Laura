import Volver from './Volver.jsx'

const Dibujo = ({ children, alt }) => (
  <svg viewBox="0 0 320 110" role="img" aria-label={alt} className="dibujo">{children}</svg>
)
const T = ({ x, y, children, ...p }) => <text x={x} y={y} textAnchor="middle" fontSize="12" fill="currentColor" {...p}>{children}</text>

const PASOS = [
  ['Prende la organeta y busca atrás el puerto cuadrado USB TO HOST.', (
    <Dibujo alt="Parte de atrás de la organeta con el puerto USB TO HOST resaltado">
      <rect x="10" y="20" width="300" height="70" rx="8" fill="#33323a" />
      {[50, 120, 190].map((x) => <circle key={x} cx={x} cy="50" r="12" fill="#111" stroke="#999" strokeWidth="3" />)}
      <T x="50" y="80" fill="#ddd" fontSize="10">SUSTAIN</T><T x="120" y="80" fill="#ddd" fontSize="10">PHONES</T><T x="190" y="80" fill="#ddd" fontSize="10">AUX IN</T>
      <rect x="244" y="34" width="34" height="30" rx="3" fill="#eee" /><path d="M251 44l5-5h10l5 5v14h-20z" fill="#333" />
      <rect x="236" y="26" width="50" height="46" rx="6" fill="none" stroke="var(--root)" strokeWidth="4" />
      <T x="261" y="85" fill="#fff" fontSize="10" fontWeight="700">USB TO HOST</T>
    </Dibujo>
  )],
  ['Conéctala al celular con un cable USB-C a USB-B, o con el cable de impresora y un adaptador OTG.', (
    <Dibujo alt="Cable que une el puerto de la organeta con el celular">
      <rect x="20" y="35" width="38" height="36" rx="4" fill="#999" /><path d="M27 46l6-6h12l6 6v18H27z" fill="#333" />
      <path d="M58 53C120 53 120 90 170 80S220 53 252 53" fill="none" stroke="var(--ac)" strokeWidth="7" />
      <rect x="250" y="45" width="24" height="16" rx="7" fill="#999" />
      <rect x="276" y="12" width="34" height="82" rx="6" fill="none" stroke="currentColor" strokeWidth="3" />
      <T x="39" y="92">USB-B</T><T x="250" y="92">USB-C</T>
    </Dibujo>
  )],
  ['Abre Canciones o Practicar guiado, abre la lista «Tocar aquí», elige «Organeta por cable» y acepta el permiso.', (
    <Dibujo alt="Botón Organeta por cable siendo presionado">
      <rect x="50" y="20" width="220" height="44" rx="12" fill="var(--ac)" />
      <T x="160" y="47" fill="#fff" fontSize="15" fontWeight="700">Organeta por cable</T>
      <circle cx="232" cy="62" r="17" fill="var(--root)" opacity=".75" />
      <T x="160" y="100">Chrome en Android o en PC</T>
    </Dibujo>
  )],
  ['Cuando diga «Conectado», toca en la organeta las teclas naranjas.', (
    <Dibujo alt="Piano con tres teclas naranjas">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={48 + i * 32} y="10" width="32" height="90" rx="3" fill={[0, 2, 4].includes(i) ? 'var(--root)' : '#fff'} stroke="#222" strokeWidth="2" />)}
      {[0, 1, 3, 4, 5].map((i) => <rect key={i} x={70 + i * 32} y="10" width="20" height="54" rx="3" fill="#1b1a1f" />)}
    </Dibujo>
  )],
]

export default function Conectar({ onBack }) {
  return (
    <>
      <Volver onClick={onBack} />
      <h1>Cómo conectar la organeta</h1>
      <div className="pasos">
        {PASOS.map(([texto, dibujo], i) => (
          <div key={i} className="box">
            <p><b>{i + 1}.</b> {texto}</p>
            {dibujo}
          </div>
        ))}
      </div>
      <h2>Sin cable: con el micrófono</h2>
      <div className="box">
        <p>En la lista «Tocar aquí» elige «Oír con micrófono», pon el celular cerca del parlante y sube el volumen. Usa un lugar en silencio.</p>
        <p>En las melodías toca una nota a la vez. En los acordes, hunde las 3 teclas juntas y sostenlas un momento.</p>
        <p className="mu">No uses el botón Auto mientras escucha.</p>
      </div>
    </>
  )
}
