"""Máquina virtual: los seis pasos y la ejecución del IR (S1-18 y S2-17)."""

import pytest

from app.db import inicializar
from app.ejecucion.vm import ErrorEjecucion, MaquinaVirtual, OperacionDesconocida, PASOS
from app.db import abrir
from app.language.parser import analizar
from app.semantic import generar_ir


@pytest.fixture
def conexion(tmp_path):
    ruta = tmp_path / "vm.sqlite"
    inicializar(ruta)
    with abrir(ruta) as c:
        yield c


def ejecutar(conexion, texto, correo=None):
    ir = generar_ir(analizar(texto))
    vm = MaquinaVirtual(conexion, correo=correo or (lambda d, m: None))
    return vm.ejecutar_programa(ir)


def test_los_seis_pasos_estan_en_el_orden_del_proyecto():
    assert PASOS == (
        "identificar_operacion",
        "obtener_dispositivo",
        "validar_estado",
        "actualizar_estado",
        "guardar_resultado",
        "notificar_interfaz",
    )


def test_cada_instruccion_recorre_los_seis_pasos_en_orden(conexion, monkeypatch):
    llamadas = []

    def registrar(nombre):
        original = getattr(MaquinaVirtual, nombre)

        def paso(self, contexto):
            llamadas.append(nombre)
            return original(self, contexto)
        return paso

    for nombre in PASOS:
        monkeypatch.setattr(MaquinaVirtual, nombre, registrar(nombre))

    ejecutar(conexion, "ENCENDER luz_sala")
    assert llamadas[:6] == list(PASOS)


def test_encender_cambia_el_estado(conexion):
    resultado = ejecutar(conexion, "ENCENDER luz_sala")
    fila = conexion.execute("SELECT enabled FROM devices WHERE id = 'luz_sala'").fetchone()
    assert fila["enabled"] == 1
    assert resultado.mensajes == ["Luz de sala cambió a ENCENDIDO."]
    assert resultado.cambios == ["luz_sala"]


def test_set_state_es_idempotente(conexion):
    resultado = ejecutar(conexion, "ENCENDER luz_sala\nENCENDER luz_sala")
    assert resultado.mensajes[-1] == "Luz de sala ya estaba ENCENDIDO."


def test_condicion_falsa_omite_la_accion(conexion):
    resultado = ejecutar(conexion, "SI temperatura > 30 ENTONCES ENCENDER ventilador1")
    assert resultado.omitida is True
    fila = conexion.execute("SELECT enabled FROM devices WHERE id = 'ventilador1'").fetchone()
    assert fila["enabled"] == 0


def test_condicion_verdadera_ejecuta_la_accion(conexion):
    conexion.execute("UPDATE settings SET value = 35 WHERE key = 'temperature'")
    resultado = ejecutar(conexion, "SI temperatura > 30 ENTONCES ENCENDER ventilador1")
    assert resultado.omitida is False
    fila = conexion.execute("SELECT enabled FROM devices WHERE id = 'ventilador1'").fetchone()
    assert fila["enabled"] == 1


def test_consultar_devuelve_lectura_en_la_traza(conexion):
    resultado = ejecutar(conexion, "CONSULTAR luz_sala")
    assert resultado.mensajes == ["Luz de sala está APAGADO."]
    assert resultado.trazas == [("LECTURA", "luz_sala", "APAGADO")]


def test_listar_incluye_todos_los_dispositivos(conexion):
    resultado = ejecutar(conexion, "LISTAR DISPOSITIVOS")
    assert "luz_sala" in resultado.trazas[0][1]
    assert len(resultado.trazas[0][1]) == 7


def test_notificar_queda_registrado(conexion):
    resultado = ejecutar(conexion, 'NOTIFICAR "Hola"')
    assert resultado.notificaciones == ["Hola"]


def test_enviar_correo_usa_el_servicio(conexion):
    enviados = []
    resultado = ejecutar(conexion, 'ENVIAR CORREO A "a@b.co" MENSAJE "Hola"',
                         correo=lambda d, m: enviados.append((d, m)))
    assert enviados == [("a@b.co", "Hola")]
    assert resultado.trazas == [("CORREO", "a@b.co", "Hola")]


def test_fallo_del_correo_es_error_de_ejecucion(conexion):
    from app.servicios.correo import ErrorCorreo

    def fallar(d, m):
        raise ErrorCorreo("servidor caído")

    with pytest.raises(ErrorEjecucion, match="servidor caído"):
        ejecutar(conexion, 'ENVIAR CORREO A "a@b.co" MENSAJE "x"', correo=fallar)


def test_temperatura_fuera_de_rango_es_error(conexion):
    with pytest.raises(ErrorEjecucion, match="entre -20 y 60"):
        ejecutar(conexion, "ESTABLECER temperatura 99")


def test_establecer_cambia_la_temperatura(conexion):
    ejecutar(conexion, "ESTABLECER temperatura 33")
    valor = conexion.execute("SELECT value FROM settings WHERE key = 'temperature'").fetchone()["value"]
    assert valor == 33


def test_operacion_fuera_del_contrato(conexion):
    vm = MaquinaVirtual(conexion)
    with pytest.raises(OperacionDesconocida):
        vm.ejecutar_programa({"version": "1.0", "instrucciones": [{"op": "MULTIPLY"}]})
