"""Máquina virtual que ejecuta el IR (contratos/ir.md).

Cada instrucción pasa por los seis pasos del proyecto:

    1. Identificar la operación.
    2. Obtener el dispositivo (o el sensor de temperatura).
    3. Validar el estado solicitado.
    4. Actualizar el estado (o ejecutar la acción externa, como el correo).
    5. Guardar el resultado (mensaje y traza observable).
    6. Notificar a la interfaz (lista de notificaciones y dispositivos cambiados).

Las instrucciones GET_STATE, COMPARE y JUMP_IF_FALSE trabajan con temporales (t1, t2, …)
y etiquetas (L1, …) del propio IR.
"""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass, field
from typing import Any, Callable, Optional

from app.db import ESTADOS, leer_temperatura
from app.servicios.correo import enviar_correo

PASOS: tuple[str, ...] = (
    "identificar_operacion",
    "obtener_dispositivo",
    "validar_estado",
    "actualizar_estado",
    "guardar_resultado",
    "notificar_interfaz",
)

OPERACIONES_IR: frozenset[str] = frozenset({
    "SET_STATE", "GET_STATE", "COMPARE", "JUMP_IF_FALSE",
    "NOTIFY", "SEND_EMAIL", "LIST_DEVICES", "HALT",
})

# Operaciones que cuentan como acción realizada (para saber si una condición omitió todo).
OPERACIONES_CON_EFECTO: frozenset[str] = frozenset({"SET_STATE", "NOTIFY", "SEND_EMAIL", "LIST_DEVICES"})

ACTIVOS = {"ENCENDIDO", "ACTIVADA", "ABIERTA"}
RANGO_TEMPERATURA = (-20.0, 60.0)
OPERADORES: dict[str, Callable[[Any, Any], bool]] = {
    ">": lambda a, b: a > b,
    "<": lambda a, b: a < b,
    ">=": lambda a, b: a >= b,
    "<=": lambda a, b: a <= b,
    "==": lambda a, b: a == b,
    "!=": lambda a, b: a != b,
}


class ErrorEjecucion(Exception):
    """La instrucción es válida, pero no puede ejecutarse en el estado actual del sistema."""


class OperacionDesconocida(ValueError):
    """La instrucción del IR no pertenece al conjunto del contrato."""


@dataclass
class Resultado:
    mensajes: list[str] = field(default_factory=list)
    # Traza observable: lecturas, notificaciones, correos y listados. No incluye los cambios
    # de estado internos, que no son observables por el usuario (ver docs/optimizaciones).
    trazas: list[tuple] = field(default_factory=list)
    notificaciones: list[str] = field(default_factory=list)
    cambios: list[str] = field(default_factory=list)
    efectos: bool = False
    omitida: bool = False


class MaquinaVirtual:
    def __init__(self, conexion: sqlite3.Connection, correo: Callable[[str, str], None] = enviar_correo):
        self.conexion = conexion
        self.correo = correo
        self.temporales: dict[str, Any] = {}
        self.etiquetas: dict[str, int] = {}
        self.condicion_falsa = False
        self.resultado = Resultado()

    # ------------------------------------------------------------------ bucle
    def ejecutar_programa(self, ir: dict[str, Any]) -> Resultado:
        instrucciones = ir["instrucciones"]
        self.etiquetas = {i["etiqueta"]: n for n, i in enumerate(instrucciones) if "etiqueta" in i}
        pc = 0
        while pc < len(instrucciones):
            contexto = {"instruccion": instrucciones[pc], "pc": pc}
            for paso in PASOS:
                contexto = getattr(self, paso)(contexto)
                if contexto.get("parar"):
                    break
            if contexto.get("parar"):
                break
            pc = contexto.get("siguiente", pc + 1)
        self.resultado.omitida = self.condicion_falsa and not self.resultado.efectos
        return self.resultado

    # --------------------------------------------------------- los seis pasos
    def identificar_operacion(self, contexto: dict) -> dict:
        operacion = contexto["instruccion"].get("op")
        if operacion not in OPERACIONES_IR:
            raise OperacionDesconocida(f"Operación fuera del contrato del IR: {operacion!r}")
        contexto["operacion"] = operacion
        if operacion == "HALT":
            contexto["parar"] = True
        return contexto

    def obtener_dispositivo(self, contexto: dict) -> dict:
        instruccion = contexto["instruccion"]
        if contexto["operacion"] not in ("SET_STATE", "GET_STATE"):
            return contexto
        nombre = instruccion["dispositivo"]
        if nombre.lower() == "temperatura":
            contexto["sensor"] = True
            return contexto
        fila = self.conexion.execute(
            "SELECT id, name, type, enabled FROM devices WHERE lower(id) = lower(?)", (nombre,)
        ).fetchone()
        if fila is None:
            raise ErrorEjecucion(f'El dispositivo "{nombre}" no existe.')
        contexto["fila"] = dict(fila)
        return contexto

    def validar_estado(self, contexto: dict) -> dict:
        instruccion = contexto["instruccion"]
        if contexto["operacion"] != "SET_STATE":
            return contexto
        valor = instruccion["valor"]
        if contexto.get("sensor"):
            if not isinstance(valor, (int, float)):
                raise ErrorEjecucion("La temperatura solo admite valores numéricos.")
            minimo, maximo = RANGO_TEMPERATURA
            if not minimo <= valor <= maximo:
                raise ErrorEjecucion(f"La temperatura debe estar entre {minimo:g} y {maximo:g} °C.")
            return contexto
        tipo = contexto["fila"]["type"]
        if valor not in ESTADOS[tipo]:
            validos = ", ".join(ESTADOS[tipo])
            raise ErrorEjecucion(f'El estado {valor} no existe para "{contexto["fila"]["id"]}". Estados válidos: {validos}.')
        return contexto

    def actualizar_estado(self, contexto: dict) -> dict:
        instruccion = contexto["instruccion"]
        operacion = contexto["operacion"]

        if operacion == "SET_STATE":
            if contexto.get("sensor"):
                anterior = leer_temperatura(self.conexion)
                contexto["cambio"] = float(instruccion["valor"]) != anterior
                if contexto["cambio"]:
                    self.conexion.execute("UPDATE settings SET value = ? WHERE key = 'temperature'", (float(instruccion["valor"]),))
            else:
                fila = contexto["fila"]
                nuevo_activo = instruccion["valor"] in ACTIVOS
                contexto["cambio"] = bool(fila["enabled"]) != nuevo_activo
                if contexto["cambio"]:
                    self.conexion.execute("UPDATE devices SET enabled = ? WHERE id = ?", (int(nuevo_activo), fila["id"]))

        elif operacion == "GET_STATE":
            if contexto.get("sensor"):
                lectura: Any = leer_temperatura(self.conexion)
            else:
                fila = contexto["fila"]
                activo_valor, inactivo_valor = ESTADOS[fila["type"]]
                lectura = activo_valor if fila["enabled"] else inactivo_valor
            self.temporales[instruccion["destino"]] = lectura
            contexto["lectura"] = lectura

        elif operacion == "COMPARE":
            izquierda = self._operando(instruccion["izquierda"])
            derecha = self._operando(instruccion["derecha"])
            try:
                resultado = OPERADORES[instruccion["operador"]](izquierda, derecha)
            except TypeError as error:
                raise ErrorEjecucion("No se pueden comparar esos valores.") from error
            self.temporales[instruccion["destino"]] = bool(resultado)

        elif operacion == "JUMP_IF_FALSE":
            condicion = self.temporales[instruccion["condicion"]]
            contexto["cond"] = bool(condicion)
            if not condicion:
                contexto["siguiente"] = self.etiquetas[instruccion["salto_a"]]
                self.condicion_falsa = True
                contexto["salto"] = True

        elif operacion == "SEND_EMAIL":
            try:
                self.correo(instruccion["destinatario"], instruccion["mensaje"])
            except Exception as error:  # el servicio de correo lanza ErrorCorreo
                raise ErrorEjecucion(str(error)) from error

        elif operacion == "LIST_DEVICES":
            filas = self.conexion.execute("SELECT id, name, type, enabled FROM devices ORDER BY rowid").fetchall()
            contexto["filas"] = [dict(f) for f in filas]

        return contexto

    def guardar_resultado(self, contexto: dict) -> dict:
        instruccion = contexto["instruccion"]
        operacion = contexto["operacion"]
        res = self.resultado

        if operacion == "SET_STATE":
            res.efectos = True
            if contexto.get("sensor"):
                valor = float(instruccion["valor"])
                mensaje = f"Temperatura ajustada a {valor:g} °C."
                if not contexto["cambio"]:
                    mensaje = f"La temperatura ya estaba en {valor:g} °C."
                res.mensajes.append(mensaje)
            else:
                nombre = contexto["fila"]["name"]
                valor = instruccion["valor"]
                if contexto["cambio"]:
                    res.mensajes.append(f"{nombre} cambió a {valor}.")
                    res.cambios.append(contexto["fila"]["id"])
                else:
                    res.mensajes.append(f"{nombre} ya estaba {valor}.")

        elif operacion == "GET_STATE" and instruccion.get("mostrar"):
            res.efectos = True
            if contexto.get("sensor"):
                res.mensajes.append(f"La temperatura es {contexto['lectura']:g} °C.")
                res.trazas.append(("LECTURA", "temperatura", contexto["lectura"]))
            else:
                nombre = contexto["fila"]["name"]
                res.mensajes.append(f"{nombre} está {contexto['lectura']}.")
                res.trazas.append(("LECTURA", contexto["fila"]["id"], contexto["lectura"]))

        elif operacion == "JUMP_IF_FALSE":
            if contexto.get("salto"):
                res.mensajes.append("Condición falsa.")
            else:
                res.mensajes.append("Condición verdadera.")

        elif operacion == "NOTIFY":
            res.efectos = True
            res.notificaciones.append(instruccion["mensaje"])
            res.mensajes.append(f"Notificación registrada: {instruccion['mensaje']}")
            res.trazas.append(("NOTIFICACION", instruccion["mensaje"]))

        elif operacion == "SEND_EMAIL":
            res.efectos = True
            res.mensajes.append(f'Correo enviado a {instruccion["destinatario"]}.')
            res.trazas.append(("CORREO", instruccion["destinatario"], instruccion["mensaje"]))

        elif operacion == "LIST_DEVICES":
            res.efectos = True
            lineas = [f'{f["name"]} ({f["id"]}): {ESTADOS[f["type"]][0 if f["enabled"] else 1]}' for f in contexto["filas"]]
            res.mensajes.append("Dispositivos: " + "; ".join(lineas) + ".")
            res.trazas.append(("LISTA", tuple(f["id"] for f in contexto["filas"])))

        return contexto

    def notificar_interfaz(self, contexto: dict) -> dict:
        # Los cambios y notificaciones ya quedaron en self.resultado; aquí se cierra el paso.
        contexto["notificada"] = True
        return contexto

    # ------------------------------------------------------------- auxiliares
    def _operando(self, operando: dict) -> Any:
        if "temp" in operando:
            return self.temporales[operando["temp"]]
        return operando["valor"]
