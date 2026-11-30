"""Acceso desde la red local: CORS acepta orígenes privados y rechaza públicos."""


def preflight(cliente, origen):
    return cliente.options(
        "/api/health",
        headers={"Origin": origen, "Access-Control-Request-Method": "GET"},
    )


def test_acepta_origen_de_red_local(cliente):
    r = preflight(cliente, "http://192.168.1.45:5173")
    assert r.headers.get("access-control-allow-origin") == "http://192.168.1.45:5173"


def test_acepta_rangos_10_y_172(cliente):
    assert preflight(cliente, "http://10.0.0.7:5173").headers.get("access-control-allow-origin")
    assert preflight(cliente, "http://172.20.3.9:5173").headers.get("access-control-allow-origin")


def test_rechaza_origen_publico(cliente):
    r = preflight(cliente, "https://sitio-ajeno.com")
    assert r.headers.get("access-control-allow-origin") is None


def test_cors_lan_se_puede_desactivar(monkeypatch):
    # El middleware lee CORS_LAN al arrancar el proceso; aquí se prueba la función que lo decide.
    from app.config import expresion_origenes_lan
    monkeypatch.setenv("CORS_LAN", "0")
    assert expresion_origenes_lan() is None
    monkeypatch.setenv("CORS_LAN", "1")
    assert expresion_origenes_lan() is not None
