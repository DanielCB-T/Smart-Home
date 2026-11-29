"""Pruebas funcionales obligatorias de la sección 16 del proyecto (C-10).

Usa los nombres literales del documento: led1, led2, alarma1, ventilador1, dispositivo99.
"""

import pytest


def comando(cliente, texto):
    return cliente.post("/api/command", json={"command": texto})


CASOS = [
    # entrada, código HTTP esperado, tipo de error (None si es correcta)
    ("ENCENDER led1", 200, None),
    ("APAGAR led1", 200, None),
    ("ACTIVAR alarma1", 200, None),
    ("DESACTIVAR alarma1", 200, None),
    ("CONSULTAR led1", 200, None),
    ("LISTAR DISPOSITIVOS", 200, None),
    ("ENCENDER dispositivo99", 422, "Error semántico"),
    ("ENCENDER alarma1", 422, "Error semántico"),
    ("ENCENDER", 422, "Error sintáctico"),
    ("ENCENDER led1@", 422, "Error léxico"),
    ('NOTIFICAR "Prueba"', 200, None),
    ("SI led1 == ENCENDIDO ENTONCES APAGAR led1", 200, None),
]


@pytest.mark.parametrize("entrada,codigo,tipo_error", CASOS)
def test_escenario_de_la_seccion_16(cliente, entrada, codigo, tipo_error):
    cliente.post("/api/command", json={"command": "ENCENDER led1"})  # estado conocido
    r = comando(cliente, entrada)
    assert r.status_code == codigo
    if tipo_error:
        assert r.json()["analysis"]["error"]["tipo"] == tipo_error


def test_encender_led1_deja_el_led_encendido(cliente):
    comando(cliente, "ENCENDER led1")
    assert cliente.get("/api/devices/led1").json()["estado"] == "ENCENDIDO"


def test_listar_muestra_todos_los_dispositivos(cliente):
    r = comando(cliente, "LISTAR DISPOSITIVOS")
    assert "LED 1 (led1): APAGADO" in r.json()["result"]["message"]


def test_envio_de_correo_visible_en_smtp_de_pruebas(cliente, monkeypatch):
    from aiosmtpd.controller import Controller
    from tests.servicios.test_correo import Bandeja, puerto_libre

    bandeja = Bandeja()
    puerto = puerto_libre()
    controlador = Controller(bandeja, hostname="127.0.0.1", port=puerto)
    controlador.start()
    monkeypatch.setenv("SMTP_HOST", "127.0.0.1")
    monkeypatch.setenv("SMTP_PORT", str(puerto))
    try:
        r = comando(cliente, 'ENVIAR CORREO A "usuario@ejemplo.com" MENSAJE "Hola, esta es una prueba"')
    finally:
        controlador.stop()
    assert r.status_code == 200
    assert bandeja.mensajes[0]["para"] == ["usuario@ejemplo.com"]


def test_envio_sin_servidor_smtp_falla_con_mensaje_claro(cliente, monkeypatch):
    from tests.servicios.test_correo import puerto_libre

    monkeypatch.setenv("SMTP_HOST", "127.0.0.1")
    monkeypatch.setenv("SMTP_PORT", str(puerto_libre()))
    r = comando(cliente, 'ENVIAR CORREO A "usuario@ejemplo.com" MENSAJE "x"')
    assert r.status_code == 422
    assert "No se pudo enviar" in r.json()["result"]["message"]
