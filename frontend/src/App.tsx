import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ErrorApi } from './api';
import CommandConsole from './components/CommandConsole';
import DeviceCard from './components/DeviceCard';
import DeviceModal from './components/DeviceModal';
import HistoryPanel from './components/HistoryPanel';
import IrPanel from './components/IrPanel';
import ResultPanel from './components/ResultPanel';
import TemperaturePanel from './components/TemperaturePanel';
import { confirmarEliminacion, notificarError, notificarExito } from './alertas';
import { aplicarTema, temaInicial, type Tema } from './tema';
import type { Dispositivo, DispositivoEntrada, Estado, RespuestaComando } from './types';

const INTERVALO_ACTUALIZACION_MS = 5000;

function mensaje(error: unknown): string {
  return error instanceof Error ? error.message : 'Error inesperado.';
}

export default function App() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [ultimo, setUltimo] = useState<RespuestaComando | null>(null);
  const [conectado, setConectado] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [tema, setTema] = useState<Tema>(temaInicial);
  const [modal, setModal] = useState<{ dispositivo: Dispositivo | null } | null>(null);
  const [borrador, setBorrador] = useState('');
  const entradaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => aplicarTema(tema), [tema]);

  const cargar = useCallback(async () => {
    try {
      setEstado(await api.estado());
      setConectado(true);
    } catch {
      setConectado(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
    const temporizador = window.setInterval(() => void cargar(), INTERVALO_ACTUALIZACION_MS);
    return () => window.clearInterval(temporizador);
  }, [cargar]);

  // "/" enfoca la consola desde cualquier parte, salvo que ya se esté escribiendo.
  useEffect(() => {
    function alPresionar(e: KeyboardEvent) {
      const destino = e.target as HTMLElement | null;
      const escribiendo = destino && (destino.tagName === 'INPUT' || destino.tagName === 'TEXTAREA' || destino.isContentEditable);
      if (e.key === '/' && !escribiendo && !modal) {
        e.preventDefault();
        entradaRef.current?.focus();
      }
    }
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [modal]);

  const aplicar = (r: Estado) => setEstado({ devices: r.devices, temperature: r.temperature, history: r.history });

  async function ejecutar(texto: string) {
    setOcupado(true); setAviso(null);
    try {
      const respuesta = await api.comando(texto);
      aplicar(respuesta);
      setUltimo(respuesta);
      setConectado(true);
      // En pantallas pequeñas el resultado queda fuera de vista: se lleva ahí.
      if (window.matchMedia('(max-width: 1024px)').matches) {
        requestAnimationFrame(() => document.getElementById('resultado')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      }
    } catch (error) {
      setAviso(mensaje(error));
      setConectado(false);
    } finally {
      setOcupado(false);
    }
  }

  function corregir(texto: string) {
    setBorrador(texto);
    requestAnimationFrame(() => entradaRef.current?.focus());
  }

  async function accion(id: string, action: string) {
    setOcupado(true); setAviso(null);
    try {
      const respuesta = await api.accion(id, action);
      aplicar(respuesta);
      setUltimo(respuesta);
    } catch (error) {
      setAviso(mensaje(error));
    } finally {
      setOcupado(false);
    }
  }

  async function fijarTemperatura(valor: number) {
    setOcupado(true); setAviso(null);
    try {
      aplicar(await api.temperatura(valor));
    } catch (error) {
      setAviso(mensaje(error));
    } finally {
      setOcupado(false);
    }
  }

  async function guardarDispositivo(datos: DispositivoEntrada, idOriginal: string | null): Promise<boolean> {
    setOcupado(true);
    try {
      const respuesta = idOriginal
        ? await api.editarDispositivo(idOriginal, datos)
        : await api.crearDispositivo(datos);
      aplicar(respuesta);
      notificarExito(idOriginal ? 'Dispositivo actualizado' : 'Dispositivo registrado', `${datos.name} (${datos.id})`);
      return true;
    } catch (error) {
      notificarError(mensaje(error));
      return false;
    } finally {
      setOcupado(false);
    }
  }

  async function eliminarDispositivo(dispositivo: Dispositivo) {
    const confirmado = await confirmarEliminacion(dispositivo.name, dispositivo.id);
    if (!confirmado) return;
    setOcupado(true);
    try {
      aplicar(await api.eliminarDispositivo(dispositivo.id));
      notificarExito('Dispositivo eliminado', dispositivo.name);
    } catch (error) {
      notificarError(error instanceof ErrorApi ? error.message : mensaje(error));
    } finally {
      setOcupado(false);
    }
  }

  const dispositivos = estado?.devices ?? [];
  const encendidos = dispositivos.filter(d => d.on || d.open).length;

  return (
    <div className="app">
      <header className="encabezado">
        <div className="identidad">
          <span className={`logo ${encendidos > 0 ? 'encendido' : ''}`} aria-hidden="true" />
          <div className="titulo-fila">
            <strong>SmartHome</strong>
          </div>
        </div>

        <div className="resumen" aria-label="Resumen">
          <span className="metrica"><strong>{dispositivos.length || '—'}</strong>dispositivos</span>
          <span className="metrica"><strong>{encendidos}</strong>encendidos</span>
          <span className="metrica"><strong>{estado?.temperature ?? '—'}°C</strong>en casa</span>
        </div>

        <div className="acciones-encabezado">
          <span className={`estado-conexion ${conectado ? 'en-linea' : 'sin-conexion'}`}>
            {conectado ? 'En línea' : 'Sin conexión'}
          </span>
          <button type="button" className="boton-tema"
            data-etiqueta={tema === 'oscuro' ? 'Modo claro' : 'Modo oscuro'}
            onClick={() => setTema(t => (t === 'oscuro' ? 'claro' : 'oscuro'))}
            aria-label={tema === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} />
        </div>
      </header>

      <main className="contenido">
        {aviso && (
          <div className="aviso" role="alert">
            <span>{aviso}</span>
            <button type="button" className="boton-texto" onClick={() => setAviso(null)} aria-label="Cerrar aviso">Cerrar</button>
          </div>
        )}

        <section className="hero" aria-labelledby="titulo-hero">
          <h1 id="titulo-hero">Escribe lo que quieres que pase en tu casa.</h1>
          <p className="hero-texto">
            Escribe lo que quieres hacer y pulsa Enter. Si algo no está bien, te decimos qué corregir.
          </p>
          <CommandConsole texto={borrador} onTextoChange={setBorrador} ocupado={ocupado} dispositivos={dispositivos} entradaRef={entradaRef} onEjecutar={ejecutar} />
        </section>

        <section aria-labelledby="titulo-dispositivos">
          <div className="cabecera-seccion">
            <div>
              <h2 id="titulo-dispositivos">Dispositivos</h2>
              <p className="texto-suave">Usa el interruptor de cada dispositivo o escribe una instrucción arriba.</p>
            </div>
            <button type="button" className="boton-secundario" onClick={() => setModal({ dispositivo: null })} disabled={!estado}>
              Agregar dispositivo
            </button>
          </div>

          {estado ? (
            <div className="cuadricula">
              {dispositivos.map(dispositivo => (
                <DeviceCard key={dispositivo.id} dispositivo={dispositivo} ocupado={ocupado}
                  onAccion={accion} onEditar={d => setModal({ dispositivo: d })} onEliminar={eliminarDispositivo} />
              ))}
              <button type="button" className="tarjeta-nueva" onClick={() => setModal({ dispositivo: null })}>
                <span className="tarjeta-nueva-icono" aria-hidden="true">+</span>
                <strong>Nuevo dispositivo</strong>
                <span className="texto-suave">Dale un nombre y un identificador.</span>
              </button>
            </div>
          ) : (
            <p className="texto-suave">{conectado ? 'Cargando dispositivos…' : 'No hay conexión con la API. Revisa que el backend esté activo en el puerto 3001.'}</p>
          )}
        </section>

        <div className="dos-columnas">
          <div className="columna">
            <ResultPanel key={ultimo?.result.id ?? 'vacio'} respuesta={ultimo} dispositivos={dispositivos} onCorregir={corregir} />
            <IrPanel analisis={ultimo?.analysis ?? null} />
          </div>
          <div className="columna">
            <TemperaturePanel temperatura={estado?.temperature ?? 28} ocupado={ocupado} onFijar={fijarTemperatura} />
            <div className="columna-historial">
              <HistoryPanel historial={estado?.history ?? []} />
            </div>
          </div>
        </div>
      </main>

      <footer className="pie">
        <span>SmartHome · Proyecto integrador · Lenguajes y Autómatas II</span>
        <span>Atajo: / para escribir una instrucción</span>
      </footer>

      <DeviceModal
        abierto={modal !== null}
        dispositivo={modal?.dispositivo ?? null}
        onCerrar={() => setModal(null)}
        onGuardar={guardarDispositivo}
      />
    </div>
  );
}
