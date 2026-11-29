# Pruebas del proyecto

## Cómo ejecutarlas

```bash
cd backend
python -m pytest -q                 # todas (376 pruebas)
python -m pytest -q tests/api       # API y escenarios de la sección 16
python -m pytest -q tests/language  # léxico, sintaxis y AST
python -m pytest -q tests/semantic  # tabla de símbolos, validación e IR
python -m pytest -q tests/optimizador
python -m pytest -q tests/ejecucion
python -m pytest -q tests/servicios # correo contra un SMTP real de pruebas
python -m pytest -q tests/contratos # AST, IR y OpenAPI contra contratos/
```

Pruebas de la interfaz (requieren la aplicación en ejecución):

```bash
pip install playwright
python -m playwright install chromium
python e2e/recorrido_ui.py http://localhost:5173
```

## Escenarios obligatorios de la sección 16

| Entrada | Resultado esperado | Prueba |
|---|---|---|
| `ENCENDER led1` | LED encendido | `tests/api/test_seccion16.py` |
| `APAGAR led1` | LED apagado | idem |
| `ACTIVAR alarma1` | Alarma activada | idem |
| `DESACTIVAR alarma1` | Alarma desactivada | idem |
| `CONSULTAR led1` | Estado actual | idem |
| `LISTAR DISPOSITIVOS` | Lista de dispositivos | idem |
| `ENCENDER dispositivo99` | Error semántico | idem |
| `ENCENDER alarma1` | Error de operación incompatible | idem |
| `ENCENDER` | Error sintáctico | idem |
| `ENCENDER led1@` | Error léxico | idem |
| `NOTIFICAR "Prueba"` | Notificación registrada | idem |
| `ENVIAR CORREO A ...` | Correo visible en el SMTP de pruebas | `test_envio_de_correo_visible_en_smtp_de_pruebas` |
| `SI led1 == ENCENDIDO ENTONCES APAGAR led1` | Ejecución condicional | `test_escenario_de_la_seccion_16` |

## Optimizaciones

| Requisito | Prueba |
|---|---|
| Eliminación de instrucciones redundantes | `test_elimina_set_state_identico_consecutivo` |
| Eliminación de asignaciones sobrescritas | `test_elimina_asignacion_sobrescrita` |
| Conservación del comportamiento | `tests/optimizador/test_equivalencia.py` (10 programas) |
| Efectos externos no se eliminan | `test_nunca_elimina_operaciones_con_efectos_externos` |

## Otras pruebas

| Área | Archivo |
|---|---|
| Lexer, parser y AST | `backend/tests/language/` |
| Tabla de símbolos, validación e IR | `backend/tests/semantic/` |
| Máquina virtual | `backend/tests/ejecucion/` |
| Programas multilínea y reversión | `backend/tests/api/test_programas.py` |
| Gestión de dispositivos | `backend/tests/api/test_dispositivos.py` |
| Contratos (AST, IR, OpenAPI) | `backend/tests/contratos/` |
