"""Optimizaciones del IR (S2-15 y S2-16) y sus condiciones de validez."""

from app.language.parser import analizar
from app.optimizador import optimizar
from app.semantic import generar_ir


def ir_de(texto):
    return generar_ir(analizar(texto))


def ops(ir):
    return [i["op"] for i in ir["instrucciones"]]


# ---- Optimización 1: SET_STATE redundante -------------------------------

def test_elimina_set_state_identico_consecutivo():
    optimizado, reporte = optimizar(ir_de("ENCENDER luz_sala\nENCENDER luz_sala"))
    assert ops(optimizado).count("SET_STATE") == 1
    assert [r["optimizacion"] for r in reporte] == ["SET_STATE_REDUNDANTE", "ASIGNACION_SOBRESCRITA"] or \
        any(r["optimizacion"] == "SET_STATE_REDUNDANTE" for r in reporte)


def test_no_elimina_set_state_con_valor_distinto_en_la_optimizacion_1():
    _, reporte = optimizar(ir_de("ENCENDER luz_sala\nAPAGAR luz_sala"))
    assert not any(r["optimizacion"] == "SET_STATE_REDUNDANTE" for r in reporte)


# ---- Optimización 2: asignación sobrescrita -----------------------------

def test_elimina_asignacion_sobrescrita():
    optimizado, reporte = optimizar(ir_de("ENCENDER luz_sala\nAPAGAR luz_sala"))
    sets = [i for i in optimizado["instrucciones"] if i["op"] == "SET_STATE"]
    assert len(sets) == 1 and sets[0]["valor"] == "APAGADO"
    assert any(r["optimizacion"] == "ASIGNACION_SOBRESCRITA" and r["valor_descartado"] == "ENCENDIDO"
               for r in reporte)


def test_no_elimina_si_se_lee_el_estado_intermedio():
    texto = "ENCENDER luz_sala\nCONSULTAR luz_sala\nAPAGAR luz_sala"
    optimizado, reporte = optimizar(ir_de(texto))
    assert not any(r["optimizacion"] == "ASIGNACION_SOBRESCRITA" for r in reporte)
    assert ops(optimizado).count("SET_STATE") == 2


def test_no_elimina_antes_de_un_efecto_externo():
    texto = 'ENCENDER luz_sala\nNOTIFICAR "hola"\nAPAGAR luz_sala'
    _, reporte = optimizar(ir_de(texto))
    assert not any(r["optimizacion"] == "ASIGNACION_SOBRESCRITA" for r in reporte)


def test_no_elimina_asignacion_que_es_destino_de_un_salto():
    texto = "SI luz_sala == APAGADO ENTONCES ENCENDER luz_sala\nAPAGAR luz_sala"
    ir = ir_de(texto)
    optimizado, _ = optimizar(ir)
    assert any("etiqueta" in i for i in optimizado["instrucciones"])


def test_nunca_elimina_operaciones_con_efectos_externos():
    texto = 'ENVIAR CORREO A "a@b.co" MENSAJE "hola"\nENVIAR CORREO A "a@b.co" MENSAJE "hola"'
    optimizado, _ = optimizar(ir_de(texto))
    assert ops(optimizado).count("SEND_EMAIL") == 2


def test_no_modifica_el_ir_original():
    ir = ir_de("ENCENDER luz_sala\nAPAGAR luz_sala")
    antes = repr(ir)
    optimizar(ir)
    assert repr(ir) == antes


def test_el_ir_optimizado_termina_con_halt():
    optimizado, _ = optimizar(ir_de("ENCENDER luz_sala\nAPAGAR luz_sala"))
    assert optimizado["instrucciones"][-1]["op"] == "HALT"
