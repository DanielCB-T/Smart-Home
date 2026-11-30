import { parecidos } from '../lib/texto';
import type { Dispositivo, RespuestaComando } from '../types';

interface Props {
  respuesta: RespuestaComando | null;
  dispositivos: Dispositivo[];
  onCorregir: (texto: string) => void;
}

// Si el error dice que un dispositivo no existe, propone el nombre más parecido.
function correcciones(r: RespuestaComando, dispositivos: Dispositivo[]): { mal: string; ids: string[] } | null {
  const error = r.analysis.error;
  if (!error || error.tipo !== 'Error semántico') return null;
  const coincidencia = /["']([^"']+)["'] no existe/i.exec(error.mensaje);
  if (!coincidencia) return null;
  const ids = parecidos(coincidencia[1], dispositivos.map(d => d.id));
  return ids.length ? { mal: coincidencia[1], ids } : null;
}

type Paso = { titulo: string; estado: 'ok' | 'error' | 'aviso' | 'neutro'; detalle: string };

function pasos(r: RespuestaComando): Paso[] {
  const instruccion = r.result.command.trim().split(/\s+/)[0]?.toUpperCase() || '—';
  const error = r.analysis.error;
  const fallaAntesDeReconocer = Boolean(error && (error.tipo === 'Error léxico' || error.tipo === 'Error sintáctico'));

  const reconocida: Paso = fallaAntesDeReconocer
    ? { titulo: 'Reconocida', estado: 'error', detalle: 'No reconocida' }
    : { titulo: 'Reconocida', estado: 'ok', detalle: instruccion };

  if (fallaAntesDeReconocer) {
    return [reconocida,
      { titulo: 'Validada', estado: 'neutro', detalle: 'No se llegó a validar' },
      { titulo: 'Ejecutada', estado: 'neutro', detalle: 'No se ejecutó' }];
  }
  if (error) {
    return [reconocida,
      { titulo: 'Validada', estado: 'error', detalle: error.tipo },
      { titulo: 'Ejecutada', estado: 'neutro', detalle: 'No se ejecutó' }];
  }
  const ejecucion: Paso = r.result.success
    ? r.result.skipped
      ? { titulo: 'Ejecutada', estado: 'aviso', detalle: 'Omitida: la condición fue falsa' }
      : { titulo: 'Ejecutada', estado: 'ok', detalle: 'Sin errores' }
    : { titulo: 'Ejecutada', estado: 'error', detalle: 'Falló' };
  return [reconocida, { titulo: 'Validada', estado: 'ok', detalle: 'Correcta' }, ejecucion];
}

const marcas = { ok: '✓', error: '×', aviso: '○', neutro: '·' } as const;

export default function ResultPanel({ respuesta, dispositivos, onCorregir }: Props) {
  if (!respuesta) {
    return (
      <section className="tarjeta resultado" aria-live="polite">
        <header className="tarjeta-titulo"><h2>Resultado</h2></header>
        <p className="texto-suave">Cada instrucción pasa por tres etapas. Aquí verás en cuál se detiene, si lo hace.</p>
      </section>
    );
  }
  const { analysis, result } = respuesta;
  const error = analysis.error;
  const sugerida = correcciones(respuesta, dispositivos);
  return (
    <section className="tarjeta resultado" id="resultado" aria-live="polite">
      <header className="tarjeta-titulo"><h2>Resultado</h2></header>
      <ol className="pasos">
        {pasos(respuesta).map(paso => (
          <li key={paso.titulo} className={`paso paso-${paso.estado}`}>
            <span className="paso-marca" aria-hidden="true">{marcas[paso.estado]}</span>
            <div>
              <strong>{paso.titulo}</strong>
              <span className="texto-suave">{paso.detalle}</span>
            </div>
          </li>
        ))}
      </ol>
      <p className={`mensaje ${result.success ? 'mensaje-ok' : 'mensaje-error'}`}>
        {error ? `${error.tipo} en la línea ${error.linea}, columna ${error.columna}: ${error.mensaje}` : result.message}
      </p>
      {sugerida && (
        <div className="sugerencia-correccion">
          <span>¿Quisiste decir?</span>
          {sugerida.ids.map(id => (
            <button key={id} type="button" className="chip chip-codigo"
              onClick={() => onCorregir(result.command.replace(new RegExp(`\\b${sugerida.mal}\\b`, 'i'), id))}>
              {id}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
