import type { Dispositivo } from '../types';

const etiquetas = { luz: 'Iluminación', ventilador: 'Ventilación', puerta: 'Acceso', alarma: 'Seguridad' } as const;

// Estados en lenguaje natural, sin mayúsculas sostenidas.
const estadosLegibles: Record<string, string> = {
  ENCENDIDO: 'Encendido', APAGADO: 'Apagado',
  ABIERTA: 'Abierta', CERRADA: 'Cerrada',
  ACTIVADA: 'Activada', DESACTIVADA: 'Desactivada'
};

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
        <span className="lampara" aria-hidden="true" />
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
