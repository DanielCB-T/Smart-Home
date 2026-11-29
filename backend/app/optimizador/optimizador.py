"""Dos optimizaciones sobre el IR. Cada una conserva el comportamiento observable del programa.

1. SET_STATE_REDUNDANTE: dos SET_STATE idénticos consecutivos. SET_STATE es idempotente,
   así que el segundo no cambia el estado. Solo se elimina si no es destino de un salto.

2. ASIGNACION_SOBRESCRITA: un SET_STATE sobre un dispositivo que se reemplaza por otro
   SET_STATE sobre el mismo dispositivo, sin que nadie lea ese estado en medio. Se detiene
   en saltos, etiquetas y efectos externos, porque ahí el valor intermedio sí puede
   observarse. Solo se elimina si el primer SET_STATE no es destino de un salto.

Las operaciones con efectos externos (NOTIFY, SEND_EMAIL, LIST_DEVICES) nunca se eliminan
ni se reordenan.
"""

from __future__ import annotations

from typing import Any

EFECTOS_EXTERNOS = {"NOTIFY", "SEND_EMAIL", "LIST_DEVICES"}
FRONTERAS = {"JUMP_IF_FALSE", "HALT"} | EFECTOS_EXTERNOS


def optimizar(ir: dict[str, Any]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Devuelve (IR optimizado, reporte de optimizaciones aplicadas)."""
    reporte: list[dict[str, Any]] = []
    instrucciones = [dict(i) for i in ir["instrucciones"]]
    instrucciones = _eliminar_redundantes(instrucciones, reporte)
    instrucciones = _eliminar_sobrescritas(instrucciones, reporte)
    return {"version": ir["version"], "instrucciones": instrucciones}, reporte


def _eliminar_redundantes(instrucciones: list[dict], reporte: list[dict]) -> list[dict]:
    salida: list[dict] = []
    for instr in instrucciones:
        anterior = salida[-1] if salida else None
        if (
            instr["op"] == "SET_STATE"
            and "etiqueta" not in instr
            and anterior is not None
            and anterior["op"] == "SET_STATE"
            and anterior["dispositivo"] == instr["dispositivo"]
            and anterior["valor"] == instr["valor"]
        ):
            reporte.append({
                "optimizacion": "SET_STATE_REDUNDANTE",
                "linea": instr.get("linea"),
                "dispositivo": instr["dispositivo"],
                "valor": instr["valor"],
            })
            continue
        salida.append(instr)
    return salida


def _eliminar_sobrescritas(instrucciones: list[dict], reporte: list[dict]) -> list[dict]:
    eliminar: set[int] = set()
    for i, instr in enumerate(instrucciones):
        if instr["op"] != "SET_STATE" or "etiqueta" in instr:
            continue
        dispositivo = instr["dispositivo"]
        for siguiente in instrucciones[i + 1:]:
            if "etiqueta" in siguiente or siguiente["op"] in FRONTERAS:
                break
            if siguiente["op"] == "GET_STATE" and siguiente["dispositivo"] == dispositivo:
                break  # alguien lee el estado intermedio: no se puede eliminar
            if siguiente["op"] == "SET_STATE" and siguiente["dispositivo"] == dispositivo:
                eliminar.add(i)
                reporte.append({
                    "optimizacion": "ASIGNACION_SOBRESCRITA",
                    "linea": instr.get("linea"),
                    "dispositivo": dispositivo,
                    "valor_descartado": instr["valor"],
                    "valor_final": siguiente["valor"],
                })
                break
    return [instr for i, instr in enumerate(instrucciones) if i not in eliminar]
