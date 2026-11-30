import { useMemo, useState, type KeyboardEvent, type RefObject } from 'react';
import type { Dispositivo } from '../types';

interface Ejemplo {
  etiqueta: string;
  texto: string;
}

export const ejemplos: Ejemplo[] = [
  { etiqueta: 'ENCENDER led1', texto: 'ENCENDER led1' },
  { etiqueta: 'CONSULTAR led1', texto: 'CONSULTAR led1' },
  { etiqueta: 'LISTAR DISPOSITIVOS', texto: 'LISTAR DISPOSITIVOS' },
  { etiqueta: 'ABRIR puerta_principal', texto: 'ABRIR puerta_principal' },
  { etiqueta: 'SI temperatura > 30 ENTONCES ENCENDER ventilador1', texto: 'SI temperatura > 30 ENTONCES ENCENDER ventilador1' },
  { etiqueta: 'ENVIAR CORREO', texto: 'ENVIAR CORREO A "usuario@ejemplo.com" MENSAJE "Hola desde SmartHome"' },
  { etiqueta: 'Programa de 3 líneas', texto: 'ENCENDER led1\nENCENDER led1\nAPAGAR led1' },
  { etiqueta: 'ENCENDER dispositivo99', texto: 'ENCENDER dispositivo99' },
  { etiqueta: 'ENCENDER led1@', texto: 'ENCENDER led1@' }
];

const palabras = ['ENCENDER', 'APAGAR', 'ACTIVAR', 'DESACTIVAR', 'ABRIR', 'CERRAR', 'CONSULTAR', 'LISTAR',
  'ESTABLECER', 'NOTIFICAR', 'ENVIAR', 'SI', 'ENTONCES', 'DISPOSITIVOS', 'CORREO'];

interface Props {
  ocupado: boolean;
  dispositivos: Dispositivo[];
  entradaRef: RefObject<HTMLTextAreaElement | null>;
  onEjecutar: (texto: string) => void;
}

interface Sugerencia {
  texto: string;
  detalle: string;
}

export default function CommandConsole({ ocupado, dispositivos, entradaRef, onEjecutar }: Props) {
  const [texto, setTexto] = useState('');
  const [historial, setHistorial] = useState<string[]>([]);
  const [indice, setIndice] = useState<number | null>(null);
  const [activa, setActiva] = useState(0);
  const [enfocado, setEnfocado] = useState(false);

  const lineas = texto.split('\n').length;

  // Sugerencias para la última palabra escrita: palabras clave e identificadores.
  const sugerencias = useMemo<Sugerencia[]>(() => {
    const palabra = texto.split(/\s+/).pop() ?? '';
    if (!palabra || lineas > 1) return [];
    const base = palabra.toUpperCase();
    const candidatas: Sugerencia[] = [
      ...palabras.filter(p => p.startsWith(base) && p !== base).map(p => ({ texto: p, detalle: 'palabra clave' })),
      ...dispositivos
        .filter(d => d.id.toLowerCase().startsWith(palabra.toLowerCase()) && d.id !== palabra)
        .map(d => ({ texto: d.id, detalle: d.name }))
    ];
    return candidatas.slice(0, 6);
  }, [texto, dispositivos, lineas]);

  const hayLista = sugerencias.length > 0 && enfocado;

  function aplicarSugerencia(s: Sugerencia) {
    const partes = texto.split(/(\s+)/);
    partes[partes.length - 1] = s.texto;
    setTexto(partes.join('') + ' ');
    setActiva(0);
    entradaRef.current?.focus();
  }

  function cargarEjemplo(valor: string) {
    setTexto(valor);
    setIndice(null);
    setActiva(0);
    setEnfocado(false);
    entradaRef.current?.focus();
  }

  function enviar(valor = texto) {
    const limpio = valor.trim();
    if (!limpio || ocupado) return;
    setHistorial(prev => [limpio, ...prev.filter(c => c !== limpio)].slice(0, 20));
    setIndice(null);
    onEjecutar(limpio);
    setTexto('');
  }

  function teclas(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (hayLista && e.key === 'ArrowDown') {
      e.preventDefault(); setActiva(a => (a + 1) % sugerencias.length); return;
    }
    if (hayLista && e.key === 'ArrowUp') {
      e.preventDefault(); setActiva(a => (a - 1 + sugerencias.length) % sugerencias.length); return;
    }
    if (hayLista && e.key === 'Tab') {
      e.preventDefault(); aplicarSugerencia(sugerencias[activa]); return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); enviar(); return;
    }
    if (e.key === 'Escape') { setEnfocado(false); return; }
    if (lineas > 1) return;
    if (e.key === 'ArrowUp' && historial.length && !hayLista) {
      e.preventDefault();
      const siguiente = indice === null ? 0 : Math.min(indice + 1, historial.length - 1);
      setIndice(siguiente); setTexto(historial[siguiente]);
    }
    if (e.key === 'ArrowDown' && indice !== null) {
      e.preventDefault();
      const siguiente = indice - 1;
      if (siguiente < 0) { setIndice(null); setTexto(''); }
      else { setIndice(siguiente); setTexto(historial[siguiente]); }
    }
  }

  return (
    <section className="consola" aria-label="Consola de instrucciones">
      <div className="entrada-comando">
        <span className="prompt" aria-hidden="true">&gt;</span>
        <div style={{ position: 'relative', minWidth: 0 }}>
          <textarea
            ref={entradaRef}
            value={texto}
            rows={Math.min(Math.max(lineas, 1), 6)}
            maxLength={1000}
            placeholder="Escribe una instrucción, por ejemplo: ENCENDER led1"
            onChange={e => { setTexto(e.target.value); setActiva(0); }}
            onKeyDown={teclas}
            onFocus={() => setEnfocado(true)}
            onBlur={() => setTimeout(() => setEnfocado(false), 120)}
            aria-label="Instrucción"
            aria-autocomplete="list"
            aria-expanded={hayLista}
            spellCheck={false}
            autoComplete="off"
          />
          {hayLista && (
            <ul className="sugerencias" role="listbox" aria-label="Sugerencias">
              {sugerencias.map((s, i) => (
                <li key={s.texto} role="option" aria-selected={i === activa}
                  className={i === activa ? 'activa' : ''}
                  onMouseDown={e => { e.preventDefault(); aplicarSugerencia(s); }}>
                  <span>{s.texto}</span>
                  <small>{s.detalle}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="button" className="boton-primario" disabled={ocupado || !texto.trim()} onClick={() => enviar()}>
          {ocupado ? 'Ejecutando…' : 'Ejecutar'}
        </button>
      </div>

      <div className="consola-pie">
        <div className="ejemplos">
          <span className="texto-suave">Probar</span>
          {ejemplos.map(ej => (
            <button key={ej.etiqueta} type="button" className="chip chip-codigo"
              title="Insertar instrucción en la consola para ejecutarla después"
              onClick={() => cargarEjemplo(ej.texto)} disabled={ocupado}>
              {ej.etiqueta}
            </button>
          ))}
        </div>
        <p className="atajo"><kbd>Enter</kbd> ejecuta · <kbd>Shift</kbd>+<kbd>Enter</kbd> nueva línea · <kbd>Tab</kbd> sugiere</p>
      </div>
    </section>
  );
}
