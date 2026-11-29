import { useEffect, useState } from 'react';

const preajustes = [20, 25, 30, 35];
const MIN = -20;
const MAX = 60;
const marcas = [-20, 0, 20, 40, 60];

const porcentaje = (valor: number) => ((valor - MIN) / (MAX - MIN)) * 100;

interface Props {
  temperatura: number;
  ocupado: boolean;
  onFijar: (valor: number) => void;
}

export default function TemperaturePanel({ temperatura, ocupado, onFijar }: Props) {
  const [valor, setValor] = useState(temperatura);
  useEffect(() => setValor(temperatura), [temperatura]);

  const valido = Number.isFinite(valor) && valor >= MIN && valor <= MAX;
  const cursor = Math.min(100, Math.max(0, porcentaje(Number.isFinite(valor) ? valor : temperatura)));

  return (
    <section className="tarjeta temperatura" aria-labelledby="titulo-temperatura">
      <header className="tarjeta-titulo">
        <div>
          <h2 id="titulo-temperatura">Temperatura</h2>
          <p className="texto-suave">Sensor simulado. Las condiciones SI leen este valor.</p>
        </div>
      </header>

      <div className="temperatura-cabecera">
        <div className="temperatura-lectura">
          <strong>{temperatura}</strong><span>°C</span>
        </div>
        <p className="temperatura-estado">
          {valor !== temperatura && Number.isFinite(valor) ? `Vista previa: ${valor} °C` : 'Valor actual'}
        </p>
      </div>

      <div className="escala" aria-hidden="true">
        {marcas.map(m => (
          <span key={m} className="escala-marca" style={{ left: `${porcentaje(m)}%` }}>
            <span>{m}</span>
          </span>
        ))}
        <span className="escala-cursor" style={{ left: `${cursor}%` }} />
      </div>

      <div className="temperatura-controles">
        <input type="range" min={MIN} max={MAX} step={1}
          value={Number.isFinite(valor) ? valor : temperatura}
          onChange={e => setValor(Number(e.target.value))} aria-label="Ajustar temperatura" />
        <input type="number" min={MIN} max={MAX}
          value={Number.isFinite(valor) ? valor : ''}
          onChange={e => setValor(Number(e.target.value))} aria-label="Temperatura en grados" />
        <button type="button" className="boton-primario" disabled={ocupado || !valido} onClick={() => onFijar(valor)}>
          Aplicar
        </button>
      </div>

      <div className="preajustes">
        {preajustes.map(p => (
          <button key={p} type="button" className="chip" disabled={ocupado} onClick={() => onFijar(p)}>{p} °C</button>
        ))}
      </div>
    </section>
  );
}
