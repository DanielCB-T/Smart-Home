"""Envío de correo contra un servidor SMTP real de pruebas (aiosmtpd), como Mailpit."""

import socket

import pytest
from aiosmtpd.controller import Controller

from app.servicios.correo import ErrorCorreo, enviar_correo


class Bandeja:
    def __init__(self):
        self.mensajes = []

    async def handle_DATA(self, server, session, envelope):
        self.mensajes.append({
            "para": envelope.rcpt_tos,
            "de": envelope.mail_from,
            "contenido": envelope.content.decode("utf-8", errors="replace"),
        })
        return "250 OK"


def puerto_libre() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture
def smtp(monkeypatch):
    bandeja = Bandeja()
    puerto = puerto_libre()
    controlador = Controller(bandeja, hostname="127.0.0.1", port=puerto)
    controlador.start()
    monkeypatch.setenv("SMTP_HOST", "127.0.0.1")
    monkeypatch.setenv("SMTP_PORT", str(puerto))
    monkeypatch.setenv("SMTP_FROM", "casa@smarthome.local")
    try:
        yield bandeja
    finally:
        controlador.stop()


def test_el_correo_llega_al_servidor_de_pruebas(smtp):
    enviar_correo("usuario@ejemplo.com", "Hola, esta es una prueba")
    assert len(smtp.mensajes) == 1
    mensaje = smtp.mensajes[0]
    assert mensaje["para"] == ["usuario@ejemplo.com"]
    assert mensaje["de"] == "casa@smarthome.local"
    assert "Hola, esta es una prueba" in mensaje["contenido"]


def test_servidor_inaccesible_lanza_error_de_correo(monkeypatch):
    monkeypatch.setenv("SMTP_HOST", "127.0.0.1")
    monkeypatch.setenv("SMTP_PORT", str(puerto_libre()))
    with pytest.raises(ErrorCorreo, match="No se pudo enviar"):
        enviar_correo("usuario@ejemplo.com", "x")
