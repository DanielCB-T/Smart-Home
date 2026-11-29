"""Programas de varias líneas, optimización visible en la API y reversión ante errores."""


def comando(cliente, texto):
    return cliente.post("/api/command", json={"command": texto})


def test_programa_multilinea_se_ejecuta_en_orden(cliente):
    r = comando(cliente, "ENCENDER luz_sala\nAPAGAR luz_sala")
    assert r.status_code == 200
    assert cliente.get("/api/devices/luz_sala").json()["on"] is False


def test_la_api_informa_las_optimizaciones_aplicadas(cliente):
    r = comando(cliente, "ENCENDER luz_sala\nENCENDER luz_sala")
    optimizaciones = r.json()["analysis"]["optimizaciones"]
    assert any(o["optimizacion"] == "SET_STATE_REDUNDANTE" for o in optimizaciones)


def test_el_ir_tac_muestra_el_programa_optimizado(cliente):
    r = cliente.post("/api/analyze", json={"command": "ENCENDER luz_sala\nAPAGAR luz_sala"})
    assert r.json()["ir_tac"] == ["luz_sala = APAGADO", "halt"] or r.json()["ir_tac"] == ["luz_sala = APAGADO"]


def test_un_error_a_mitad_del_programa_revierte_todo(cliente):
    # La primera línea cambia la luz; la segunda falla en ejecución (temperatura fuera de rango).
    r = comando(cliente, "ENCENDER luz_sala\nESTABLECER temperatura 99")
    assert r.status_code == 422
    assert cliente.get("/api/devices/luz_sala").json()["on"] is False
    assert cliente.get("/api/state").json()["temperature"] == 28


def test_error_de_ejecucion_se_registra_en_el_historial(cliente):
    comando(cliente, "ESTABLECER temperatura 99")
    historial = cliente.get("/api/history").json()
    assert historial[0]["success"] is False
