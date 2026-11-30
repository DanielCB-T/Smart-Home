import type { Dispositivo } from '../types';
import IconoDispositivo from './IconoDispositivo';

const etiquetas = { luz: 'Iluminación', ventilador: 'Ventilación', puerta: 'Acceso', alarma: 'Seguridad' } as const;

const estadosLegibles: Record<string, string> = {
  ENCENDIDO: 'Encendido', APAGADO: 'Apagado',
  ABIERTA: 'Abierta', CERRADA: 'Cerrada',
  ACTIVADA: 'Activada', DESACTIVADA: 'Desactivada'
};

export function activo(d: Dispositivo): boolean {
  return d.type === 'puerta' ? Boolean(d.open) : Boolean(d.on);
}

export function accionSiguiente(d: Dispositivo): { action: string; verbo: string } {
  const on = activo(d);
  switch (d.type) {
    case 'luz':
    case 'ventilador': return on ? { action: 'APAGAR', verbo: 'Apagar' } : { action: 'ENCENDER', verbo: 'Encender' };
    case 'puerta': return on ? { action: 'CERRAR', verbo: 'Cerrar' } : { action: 'ABRIR', verbo: 'Abrir' };
    case 'alarma': return on ? { action: 'DESACTIVAR', verbo: 'Desactivar' } : { action: 'ACTIVAR', verbo: 'Activar' };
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
  const estado = estadosLegibles[dispositivo.estado] ?? dispositivo.estado;
  return (
    <article className={`dispositivo ${encendido ? 'activo' : ''}`}>
      <div className="dispositivo-cabecera">
        <span className="icono-dispositivo" aria-hidden="true">
          <IconoDispositivo tipo={dispositivo.type} />
        </span>
      </div>
      <div className="dispositivo-texto">
        <h3>{dispositivo.name}</h3>
        <p className="texto-suave">{etiquetas[dispositivo.type]} · <code>{dispositivo.id}</code></p>
      </div>
      <div className="fila-interruptor">
        <span className="etiqueta-estado">{estado}</span>
        <button type="button" role="switch" className="interruptor"
          aria-checked={encendido} disabled={ocupado}
          aria-label={`${accion.verbo} ${dispositivo.name}`}
          title={`${accion.verbo} ${dispositivo.name}`}
          onClick={() => onAccion(dispositivo.id, accion.action)} />
      </div>
      <div className="dispositivo-acciones">
        <button type="button" className="enlace-accion" disabled={ocupado}
          onClick={() => onEditar(dispositivo)} aria-label={`Editar ${dispositivo.name}`}>Editar</button>
        <button type="button" className="enlace-accion peligro" disabled={ocupado}
          onClick={() => onEliminar(dispositivo)} aria-label={`Eliminar ${dispositivo.name}`}>Eliminar</button>
      </div>
    </article>
  );
}
