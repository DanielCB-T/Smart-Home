"""Envío de correos a través de SMTP (S2-18).

En desarrollo y en Docker el servidor es Mailpit (SMTP_HOST=mailpit, SMTP_PORT=1025).
Los correos no salen a internet: quedan en la bandeja de Mailpit (http://localhost:8025).
"""

from __future__ import annotations

import os
import smtplib
from email.message import EmailMessage


class ErrorCorreo(Exception):
    pass


def configuracion() -> tuple[str, int, str]:
    host = os.environ.get("SMTP_HOST", "localhost")
    puerto = int(os.environ.get("SMTP_PORT", "1025"))
    remitente = os.environ.get("SMTP_FROM", "smarthome@localhost")
    return host, puerto, remitente


def enviar_correo(destinatario: str, mensaje: str, asunto: str = "Notificación de SmartHome") -> None:
    host, puerto, remitente = configuracion()
    correo = EmailMessage()
    correo["From"] = remitente
    correo["To"] = destinatario
    correo["Subject"] = asunto
    correo.set_content(mensaje)
    try:
        with smtplib.SMTP(host, puerto, timeout=5) as servidor:
            servidor.send_message(correo)
    except (OSError, smtplib.SMTPException) as error:
        raise ErrorCorreo(f'No se pudo enviar el correo a "{destinatario}": {error}') from error
