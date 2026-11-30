import type { Dispositivo, TipoDispositivo } from '../types';

const etiquetas = { luz: 'Iluminación', ventilador: 'Ventilación', puerta: 'Acceso', alarma: 'Seguridad' } as const;

// Estados en lenguaje natural, sin mayúsculas sostenidas.
const estadosLegibles: Record<string, string> = {
  ENCENDIDO: 'Encendido', APAGADO: 'Apagado',
  ABIERTA: 'Abierta', CERRADA: 'Cerrada',
  ACTIVADA: 'Activada', DESACTIVADA: 'Desactivada'
};

function IconoDispositivo({ tipo, activo }: { tipo: TipoDispositivo; activo: boolean }) {
  switch (tipo) {
    case 'luz':
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18h6" />
          <path d="M10 21h4" />
          <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
          {activo && <path d="M12 2v1M4.2 5.2l.7.7M19.8 5.2l-.7.7" />}
        </svg>
      );
    case 'ventilador':
      return (
        <svg className={activo ? 'icono-girando' : undefined} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="2" />
          <path d="M12 10c0-3.5 2.5-6 5-5s2 4-1 6" />
          <path d="M13.7 13c3 1.8 4 5.2 1.8 6.8s-4.5-.2-4.5-3.8" />
          <path d="M10.3 13c-3 1.8-6.3 1-6.8-1.5s2.5-4.3 5.5-2.5" />
        </svg>
      );
    case 'puerta':
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 21h16" />
          {activo ? (
            <>
              <path d="M6 21V4h10v17" />
              <path d="M6 4l7 2.5V21" />
              <circle cx="10.5" cy="13" r="0.8" fill="currentColor" />
            </>
          ) : (
            <>
              <rect x="6" y="4" width="12" height="17" rx="1" />
              <circle cx="15" cy="12.5" r="0.9" fill="currentColor" />
            </>
          )}
        </svg>
      );
    case 'alarma':
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 18v-5a5 5 0 0 1 10 0v5" />
          <path d="M5 18h14v2H5z" />
          <path d="M12 3v2M4.5 9.5l1.4.8M19.5 9.5l-1.4.8" />
          {activo && <path d="M2.5 14l2-1M21.5 14l-2-1" />}
        </svg>
      );
  }
}

export function activo(d: Dispositivo): boolean {
  return d.type === 'puerta' ? Boolean(d.open) : Boolean(d.on);
}

export function accionSiguiente(d: Dispositivo): { action: string; label: string } {
  const on = activo(d);
  switch (d.type) {
    case 'luz':
    case 'ventilador': return on ? { action: 'APAGAR', label: 'Apagar' } : { action: 'ENCENDER', label: 'Encender' };
    case 'puerta': return on ? { action: 'CERRAR', label: 'Cerrar' } : { action: 'ABRIR', label: 'Abrir' };
    case 'alarma': return on ? { action: 'DESACTIVAR', label: 'Desactivar' } : { action: 'ACTIVAR', label: 'Activar' };
  }
}

interface Props {
  dispositivo: Dispositivo;
  ocupado: boolean;
  onAccion: (id: string, action: string) => void;
  onEditar: (dispositivo: Dispositivo) => void;
  onEliminar: (dispositivo: Dispositivo) => void;
}

export default function DeviceCard({ dispositivo, ocupado, onAccion, onEditar, onEliminar }: Props) {
  const encendido = activo(dispositivo);
  const accion = accionSiguiente(dispositivo);
  return (
    <article className={`dispositivo ${encendido ? 'activo' : ''}`}>
      <div className="dispositivo-cabecera">
        <div className="dispositivo-indicador">
          <span className="dispositivo-icono" aria-hidden="true">
            <IconoDispositivo tipo={dispositivo.type} activo={encendido} />
          </span>
          <span className="lampara" aria-hidden="true" />
        </div>
        <span className="dispositivo-estado">{estadosLegibles[dispositivo.estado] ?? dispositivo.estado}</span>
      </div>
      <div className="dispositivo-texto">
        <h3>{dispositivo.name}</h3>
        <p className="texto-suave">{etiquetas[dispositivo.type]} · <code>{dispositivo.id}</code></p>
      </div>
      <div className="dispositivo-acciones">
        <button type="button" className={encendido ? 'boton-secundario' : 'boton-primario'}
          disabled={ocupado} onClick={() => onAccion(dispositivo.id, accion.action)}>
          {accion.label}
        </button>
        <button type="button" className="enlace-accion" disabled={ocupado}
          onClick={() => onEditar(dispositivo)} aria-label={`Editar ${dispositivo.name}`}>Editar</button>
        <button type="button" className="enlace-accion peligro" disabled={ocupado}
          onClick={() => onEliminar(dispositivo)} aria-label={`Eliminar ${dispositivo.name}`}>Eliminar</button>
      </div>
    </article>
  );
}
