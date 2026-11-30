"""Configuración leída del entorno. Se consulta en cada uso para que las pruebas puedan cambiarla."""

import os
from pathlib import Path

RAIZ_BACKEND = Path(__file__).resolve().parents[1]
CARPETA_DB = RAIZ_BACKEND / "db"


def ruta_base_datos() -> Path:
    valor = os.environ.get("SMART_HOME_DB")
    return Path(valor).resolve() if valor else (RAIZ_BACKEND / "data" / "smarthome.sqlite").resolve()


def origenes_cors() -> list[str]:
    valor = os.environ.get("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    return [origen.strip() for origen in valor.split(",") if origen.strip()]


# Rangos privados (RFC 1918) y localhost: cualquier dispositivo de la LAN puede abrir la interfaz.
EXPRESION_LAN = (
    r"^https?://("
    r"localhost|127\.0\.0\.1|"
    r"192\.168\.\d{1,3}\.\d{1,3}|"
    r"10\.\d{1,3}\.\d{1,3}\.\d{1,3}|"
    r"172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}"
    r")(:\d{1,5})?$"
)


def expresion_origenes_lan() -> str | None:
    """Permite origen de LAN si CORS_LAN no está en 0 (activado por defecto)."""
    return None if os.environ.get("CORS_LAN", "1") == "0" else EXPRESION_LAN
