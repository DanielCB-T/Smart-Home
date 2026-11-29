"""Pipeline completo: análisis, IR, optimización, ejecución en la VM y registro en el historial."""

from __future__ import annotations

from pathlib import Path
from typing import Optional

from app.config import ruta_base_datos
from app.db import abrir, leer_dispositivos, leer_historial, leer_temperatura, registrar
from app.ejecucion.vm import ErrorEjecucion, MaquinaVirtual
from app.language.errors import ErrorLenguaje
from app.language.parser import analizar
from app.optimizador import optimizar
from app.semantic import TablaSimbolos, analizar_y_construir, generar_ir
from app.semantic.tac import formatear_tac

LONGITUD_MAXIMA = 1000


def normalizar(texto: str) -> str:
    return texto.strip()


def _ruta(ruta: Optional[Path]) -> Path:
    return Path(ruta) if ruta else ruta_base_datos()


def _validar_longitud(comando: str) -> Optional[tuple[int, dict]]:
    if not comando or len(comando) > LONGITUD_MAXIMA:
        return 400, {"error": f"El comando debe tener de 1 a {LONGITUD_MAXIMA} caracteres."}
    return None


def _analizar(comando: str, ruta: Path):
    """Devuelve (programa, IR optimizado, reporte, ir_tac) o lanza ErrorLenguaje."""
    programa = analizar(comando)
    tabla = TablaSimbolos.desde_sqlite(ruta)
    analizar_y_construir(programa, tabla)
    ir_optimizado, reporte = optimizar(generar_ir(programa))
    return programa, ir_optimizado, reporte, formatear_tac(ir_optimizado)


def procesar(texto: str, ruta: Optional[Path] = None) -> tuple[int, dict]:
    """Analiza, optimiza y ejecuta una instrucción o un programa. Devuelve (código HTTP, cuerpo)."""
    comando = normalizar(texto)
    invalido = _validar_longitud(comando)
    if invalido:
        return invalido
    ruta_real = _ruta(ruta)

    with abrir(ruta) as conexion:
        try:
            programa, ir, reporte, ir_tac = _analizar(comando, ruta_real)
        except ErrorLenguaje as error:
            resultado = registrar(conexion, comando, error.mensaje, False)
            return 422, _respuesta(conexion, resultado, {"ok": False, "error": error.a_dict()})

        analisis = {
            "ok": True,
            "ast": programa.a_dict(),
            "ir": ir,
            "ir_tac": ir_tac,
            "optimizaciones": reporte,
        }

        # Punto de guardado: si una instrucción falla, se revierte todo el programa.
        conexion.execute("SAVEPOINT ejecucion")
        try:
            resultado_vm = MaquinaVirtual(conexion).ejecutar_programa(ir)
        except ErrorEjecucion as error:
            conexion.execute("ROLLBACK TO ejecucion")
            conexion.execute("RELEASE ejecucion")
            resultado = registrar(conexion, comando, str(error), False)
            return 422, _respuesta(conexion, resultado, analisis)
        conexion.execute("RELEASE ejecucion")

        mensaje = " ".join(resultado_vm.mensajes) or "Operación completada."
        resultado = registrar(conexion, comando, mensaje, True, resultado_vm.omitida)
        return 200, _respuesta(conexion, resultado, analisis)


def analizar_solo(texto: str, ruta: Optional[Path] = None) -> tuple[int, dict]:
    """Solo analiza y optimiza, sin ejecutar ni registrar en el historial."""
    comando = normalizar(texto)
    invalido = _validar_longitud(comando)
    if invalido:
        return invalido
    try:
        programa, ir, reporte, ir_tac = _analizar(comando, _ruta(ruta))
    except ErrorLenguaje as error:
        return 422, {"ok": False, "error": error.a_dict()}
    return 200, {"ok": True, "ast": programa.a_dict(), "ir": ir, "ir_tac": ir_tac, "optimizaciones": reporte}


def _respuesta(conexion, resultado: dict, analisis: dict) -> dict:
    return {
        "result": resultado,
        "analysis": analisis,
        "devices": leer_dispositivos(conexion),
        "temperature": leer_temperatura(conexion),
        "history": leer_historial(conexion),
    }
