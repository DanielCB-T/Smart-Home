"""Pruebas de extremo a extremo de la interfaz (C-04).

Requisitos:   pip install playwright && python -m playwright install chromium
Uso:          python e2e/recorrido_ui.py http://localhost:5173
              (la aplicación debe estar en ejecución: API en 3001 y frontend en 5173)
"""

import json
import sys
import urllib.request

from playwright.sync_api import expect, sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173"
API = URL.replace(":5173", ":3001")


def estado_api() -> dict:
    with urllib.request.urlopen(f"{API}/api/state") as r:
        return json.load(r)


def verificar(condicion: bool, descripcion: str) -> None:
    print(("OK    " if condicion else "FALLA ") + descripcion)
    if not condicion:
        raise SystemExit(1)


def main() -> None:
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        pagina = navegador.new_page(viewport={"width": 1366, "height": 900})
        pagina.goto(URL, wait_until="networkidle")
        pagina.wait_for_selector("text=LED 1")

        # Alta de dispositivo con SweetAlert2
        pagina.click("button:has-text('Nuevo dispositivo')")
        expect(pagina.get_by_role("dialog")).to_be_visible()
        pagina.fill("#campo-nombre", "Luz del pasillo")
        verificar(pagina.input_value("#campo-id") == "luz_del_pasillo", "identificador sugerido desde el nombre")
        pagina.click(".modal button[type='submit']")
        pagina.wait_for_selector("text=Dispositivo registrado")
        verificar("luz_del_pasillo" in [d["id"] for d in estado_api()["devices"]], "dispositivo creado en la API")

        # Edición
        pagina.click("button[aria-label='Editar Luz del pasillo']")
        pagina.fill("#campo-nombre", "Luz de pasillo principal")
        pagina.click("button:has-text('Guardar cambios')")
        pagina.wait_for_selector("text=Dispositivo actualizado")
        verificar(any(d["name"] == "Luz de pasillo principal" for d in estado_api()["devices"]), "nombre editado")

        # Eliminación con confirmación
        pagina.click("button[aria-label='Eliminar Luz de pasillo principal']")
        pagina.wait_for_selector("text=¿Eliminar dispositivo?")
        pagina.click("button:has-text('Sí, eliminar')")
        pagina.wait_for_selector("text=Dispositivo eliminado")
        pagina.wait_for_timeout(400)
        verificar("luz_del_pasillo" not in [d["id"] for d in estado_api()["devices"]], "dispositivo eliminado")

        # Validación de identificador reservado
        pagina.click("button:has-text('Nuevo dispositivo')")
        pagina.fill("#campo-nombre", "Encender")
        pagina.fill("#campo-id", "ENCENDER")
        pagina.click(".modal button[type='submit']")
        pagina.wait_for_selector("text=No se pudo completar")
        verificar("palabra reservada" in pagina.inner_text("body"), "identificador reservado rechazado")
        pagina.click("button:has-text('Entendido')")
        pagina.wait_for_timeout(600)
        pagina.keyboard.press("Escape")
        expect(pagina.get_by_role("dialog")).to_have_count(0)

        # Programa de varias líneas: la optimización debe aparecer
        pagina.fill("textarea[aria-label='Instrucción']", "ENCENDER led1\nENCENDER led1\nAPAGAR led1")
        pagina.click("button:has-text('Ejecutar')")
        pagina.wait_for_timeout(700)
        verificar(pagina.locator(".optimizaciones").count() == 1, "optimizaciones visibles en el panel de IR")
        verificar("led1 = APAGADO" in pagina.locator(".codigo-ir").inner_text(), "IR de tres direcciones optimizado")

        # Condición con temperatura
        pagina.fill("textarea[aria-label='Instrucción']", "SI temperatura > 30 ENTONCES ENCENDER ventilador1")
        pagina.keyboard.press("Enter")
        pagina.wait_for_timeout(600)
        verificar("Condición falsa" in pagina.locator(".resultado").inner_text(), "condición falsa omitida sin error")

        # Error semántico
        pagina.fill("textarea[aria-label='Instrucción']", "ENCENDER alarma1")
        pagina.keyboard.press("Enter")
        pagina.wait_for_timeout(600)
        verificar("Error semántico" in pagina.locator(".resultado").inner_text(), "error semántico mostrado")

        # Tema claro y oscuro
        tema = pagina.evaluate("document.documentElement.dataset.theme")
        pagina.click(".boton-tema")
        verificar(pagina.evaluate("document.documentElement.dataset.theme") != tema, "cambio de tema")

        # Vista móvil
        pagina.set_viewport_size({"width": 390, "height": 844})
        pagina.wait_for_timeout(300)
        pagina.click("button:has-text('Nuevo dispositivo')")
        verificar(pagina.locator(".modal").is_visible(), "modal utilizable en móvil")

        navegador.close()
    print("\nTodas las comprobaciones de la interfaz pasaron.")


if __name__ == "__main__":
    main()
