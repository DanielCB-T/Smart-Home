interface Props {
  valor: number;
  min: number;
  max: number;
  marcas: number[];
}

// Termómetro vertical: el mercurio sube según el valor y las marcas indican la escala.
const TUBO_ALTO = 150;
const BASE_Y = 172; // y donde termina el tubo, sobre el bulbo

export default function Termometro({ valor, min, max, marcas }: Props) {
  const proporcion = (v: number) => Math.min(1, Math.max(0, (v - min) / (max - min)));
  const altura = proporcion(valor) * TUBO_ALTO;

  return (
    <svg className="termometro" viewBox="0 0 96 214" role="img"
      aria-label={`Termómetro en ${valor} grados`}>
      <defs>
        <linearGradient id="mercurio" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#9D8108" />
          <stop offset="55%" stopColor="#ECB914" />
          <stop offset="100%" stopColor="#F6D579" />
        </linearGradient>
      </defs>

      {/* Tubo y bulbo */}
      <rect x="30" y="10" width="26" height={TUBO_ALTO + 12} rx="13" className="termo-tubo" />
      <circle cx="43" cy="186" r="22" className="termo-bulbo" />

      {/* Mercurio: sube y baja con la temperatura */}
      <rect x="37" y={BASE_Y - altura} width="12" height={altura} rx="6" fill="url(#mercurio)"
        className="termo-mercurio" />
      <circle cx="43" cy="186" r="15" fill="url(#mercurio)" />

      {/* Marcas de escala */}
      {marcas.map(m => {
        const y = BASE_Y - proporcion(m) * TUBO_ALTO;
        return (
          <g key={m}>
            <line x1="60" x2="66" y1={y} y2={y} className="termo-marca" />
            <text x="71" y={y + 4} className="termo-etiqueta">{m}</text>
          </g>
        );
      })}
    </svg>
  );
}
