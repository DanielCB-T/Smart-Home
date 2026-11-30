import type { ReactElement } from 'react';
import type { TipoDispositivo } from '../types';

// Iconos en SVG con trazo: heredan el color del texto, así cambian con el estado y el tema.
const trazos = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true
};

const dibujos: Record<TipoDispositivo, ReactElement> = {
  // Bombilla: luces y LED.
  luz: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2V16h5.4v-.2c0-.8.3-1.5.9-2A6 6 0 0 0 12 3z" />
    </>
  ),
  // Aspas: ventilador.
  ventilador: (
    <>
      <circle cx="12" cy="12" r="1.6" />
      <path d="M12 10.4C10.6 7 9.2 4.6 7.6 4.6 6 4.6 5.6 7.4 7.4 9.3c.9.9 3 1.4 4.6 1.1" />
      <path d="M13.6 12c3.4-1.4 5.8-2.8 5.8-4.4 0-1.6-2.8-2-4.7-.2-.9.9-1.4 3-1.1 4.6" />
      <path d="M12 13.6c1.4 3.4 2.8 5.8 4.4 5.8 1.6 0 2-2.8.2-4.7-.9-.9-3-1.4-4.6-1.1" />
      <path d="M10.4 12c-3.4 1.4-5.8 2.8-5.8 4.4 0 1.6 2.8 2 4.7.2.9-.9 1.4-3 1.1-4.6" />
    </>
  ),
  // Puerta con pomo.
  puerta: (
    <>
      <path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h11A1.5 1.5 0 0 1 19 4.5V21" />
      <path d="M3 21h18" />
      <path d="M14.5 12.5h.01" strokeWidth={2.6} />
    </>
  ),
  // Campana: alarmas.
  alarma: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
      <path d="M12 3v1.5" />
    </>
  )
};

export const nombresTipo: Record<TipoDispositivo, string> = {
  luz: 'Luz',
  ventilador: 'Ventilador',
  puerta: 'Puerta',
  alarma: 'Alarma'
};

export default function IconoDispositivo({ tipo, size = 26 }: { tipo: TipoDispositivo; size?: number }) {
  return (
    <svg {...trazos} width={size} height={size} role="img" aria-label={nombresTipo[tipo]}>
      {dibujos[tipo]}
    </svg>
  );
}
