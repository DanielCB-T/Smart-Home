"""Pruebas de equivalencia (C-12 y C-13): el programa optimizado produce el mismo
comportamiento observable que el original, sobre el mismo estado inicial."""

import pytest

from app.db import abrir, inicializar
from app.ejecucion.vm import MaquinaVirtual
from app.language.parser import analizar
from app.optimizador import optimizar
from app.semantic import generar_ir

PROGRAMAS = [
    "ENCENDER luz_sala\nENCENDER luz_sala",
    "ENCENDER luz_sala\nAPAGAR luz_sala",
    "ENCENDER luz_sala\nAPAGAR luz_sala\nENCENDER luz_sala",
    "ENCENDER luz_sala\nCONSULTAR luz_sala\nAPAGAR luz_sala",
    'ENCENDER luz_sala\nNOTIFICAR "aviso"\nAPAGAR luz_sala',
    "ABRIR puerta_principal\nCERRAR puerta_principal\nABRIR puerta_principal",
    "ESTABLECER temperatura 40\nESTABLECER temperatura 10",
    "SI temperatura > 30 ENTONCES ENCENDER ventilador1\nAPAGAR luz_cocina",
    "ENCENDER luz_sala\nSI luz_sala == ENCENDIDO ENTONCES APAGAR luz_sala\nENCENDER luz_sala",
    "LISTAR DISPOSITIVOS\nENCENDER luz_sala\nLISTAR DISPOSITIVOS",
]


def traza_y_estado(ruta, ir):
    """Ejecuta el IR sobre una base de datos limpia y devuelve lo observable."""
    inicializar(ruta)
    with abrir(ruta) as conexion:
        resultado = MaquinaVirtual(conexion, correo=lambda d, m: None).ejecutar_programa(ir)
        estado = tuple(
            tuple(fila) for fila in conexion.execute("SELECT id, enabled FROM devices ORDER BY id")
        )
        temperatura = conexion.execute("SELECT value FROM settings WHERE key='temperature'").fetchone()[0]
    return resultado.trazas, resultado.notificaciones, resultado.omitida, estado, temperatura


@pytest.mark.parametrize("texto", PROGRAMAS)
def test_optimizado_equivale_al_original(tmp_path, texto):
    ir_original = generar_ir(analizar(texto))
    ir_optimizado, _ = optimizar(ir_original)

    original = traza_y_estado(tmp_path / "original.sqlite", ir_original)
    optimizado = traza_y_estado(tmp_path / "optimizado.sqlite", ir_optimizado)

    assert optimizado == original


@pytest.mark.parametrize("texto", PROGRAMAS)
def test_las_optimizaciones_no_aumentan_las_instrucciones(texto):
    ir_original = generar_ir(analizar(texto))
    ir_optimizado, _ = optimizar(ir_original)
    assert len(ir_optimizado["instrucciones"]) <= len(ir_original["instrucciones"])
