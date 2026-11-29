import { useState, type KeyboardEvent } from 'react';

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
  { etiqueta: 'SI led1 == ENCENDIDO ENTONCES APAGAR led1', texto: 'SI led1 == ENCENDIDO ENTONCES APAGAR led1' },
  { etiqueta: 'NOTIFICAR "Prueba"', texto: 'NOTIFICAR "Prueba"' },
  { etiqueta: 'Programa de 3 líneas (se optimiza)', texto: 'ENCENDER led1\nENCENDER led1\nAPAGAR led1' },
  { etiqueta: 'ENCENDER dispositivo99', texto: 'ENCENDER dispositivo99' },
  { etiqueta: 'ENCENDER led1@', texto: 'ENCENDER led1@' }
];

interface Props {
  ocupado: boolean;
  onEjecutar: (texto: string) => void;
}

export default function CommandConsole({ ocupado, onEjecutar }: Props) {
  const [texto, setTexto] = useState('');
  const [historial, setHistorial] = useState<string[]>([]);
  const [indice, setIndice] = useState<number | null>(null);

  const lineas = texto.split('\n').length;

  function enviar(valor = texto) {
    const limpio = valor.trim();
    if (!limpio || ocupado) return;
    setHistorial(prev => [limpio, ...prev.filter(c => c !== limpio)].slice(0, 20));
    setIndice(null);
    onEjecutar(limpio);
    setTexto('');
  }

  function teclas(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter ejecuta; Shift+Enter agrega una línea (programa de varias instrucciones).
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      enviar();
      return;
    }
    // Flechas arriba/abajo repiten comandos solo cuando el campo tiene una sola línea.
    if (lineas > 1) return;
    if (e.key === 'ArrowUp' && historial.length) {
      e.preventDefault();
      const siguiente = indice === null ? 0 : Math.min(indice + 1, historial.length - 1);
      setIndice(siguiente);
      setTexto(historial[siguiente]);
    }
    if (e.key === 'ArrowDown' && indice !== null) {
      e.preventDefault();
      const siguiente = indice - 1;
      if (siguiente < 0) { setIndice(null); setTexto(''); }
      else { setIndice(siguiente); setTexto(historial[siguiente]); }
    }
  }

  return (
    <section className="tarjeta consola" aria-labelledby="titulo-consola">
      <header className="tarjeta-titulo">
        <div>
          <h2 id="titulo-consola">Consola de instrucciones</h2>
          <p className="texto-suave">Enter ejecuta · Shift+Enter agrega una línea</p>
        </div>
        <span className="texto-suave">{lineas} {lineas === 1 ? 'línea' : 'líneas'}</span>
      </header>
      <div className="entrada-comando">
        <span className="prompt" aria-hidden="true">&gt;</span>
        <textarea
          value={texto}
          rows={Math.min(Math.max(lineas, 1), 6)}
          maxLength={1000}
          placeholder="Escribe una instrucción, por ejemplo: ENCENDER led1"
          onChange={e => setTexto(e.target.value)}
          onKeyDown={teclas}
          aria-label="Instrucción"
          spellCheck={false}
          autoComplete="off"
        />
        <button type="button" className="boton-primario" disabled={ocupado || !texto.trim()} onClick={() => enviar()}>
          {ocupado ? 'Ejecutando…' : 'Ejecutar'}
        </button>
      </div>
      <div className="ejemplos">
        <span className="texto-suave">Prueba:</span>
        {ejemplos.map(ej => (
          <button key={ej.etiqueta} type="button" className="chip chip-codigo" onClick={() => enviar(ej.texto)} disabled={ocupado}>
            {ej.etiqueta}
          </button>
        ))}
      </div>
    </section>
  );
}
