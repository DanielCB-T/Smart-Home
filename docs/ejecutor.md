# Máquina virtual (ejecución del IR)

Implementada en `backend/app/ejecucion/vm.py`. Ejecuta el IR optimizado de un programa, instrucción por instrucción, sobre la base de datos.

## Los seis pasos

Cada instrucción del IR recorre los mismos seis pasos, en orden:

| Paso | Qué hace | Ejemplo |
|---|---|---|
| 1. Identificar la operación | Comprueba que `op` pertenece al contrato del IR. | `SET_STATE` |
| 2. Obtener el dispositivo | Busca el dispositivo (sin distinguir mayúsculas) o el sensor `temperatura`. Error si no existe. | `luz_sala` |
| 3. Validar el estado | Comprueba que el estado pertenece al tipo (ENCENDIDO/APAGADO para luces) o que la temperatura está entre -20 y 60 °C. | `ENCENDIDO` |
| 4. Actualizar el estado | Escribe en la base de datos, o ejecuta la acción externa (correo). Las lecturas y comparaciones guardan sus resultados en temporales. | `UPDATE devices ...` |
| 5. Guardar el resultado | Agrega el mensaje y la traza observable del paso. | "Luz de sala cambió a ENCENDIDO." |
| 6. Notificar a la interfaz | Registra las notificaciones y los dispositivos cambiados para la respuesta. | `cambios = [luz_sala]` |

## Operaciones del IR

| Operación | Efecto |
|---|---|
| SET_STATE | Asigna un estado a un dispositivo o una temperatura. Idempotente. |
| GET_STATE | Lee un estado o la temperatura en un temporal. Si `mostrar` es verdadero, genera un mensaje de lectura. |
| COMPARE | Compara dos operandos (temporal o constante) y guarda un booleano. |
| JUMP_IF_FALSE | Si la condición es falsa, salta a la etiqueta indicada. |
| NOTIFY | Registra una notificación. |
| SEND_EMAIL | Envía el correo mediante SMTP (ver `servicios/correo.py`). |
| LIST_DEVICES | Lista todos los dispositivos con su estado. |
| HALT | Termina el programa. |

## Resultado de una ejecución

La máquina virtual devuelve:

- `mensajes`: texto para el historial.
- `trazas`: lecturas, notificaciones, correos y listados (lo observable).
- `notificaciones` y `cambios`: para la interfaz.
- `omitida`: verdadero si una condición fue falsa y no se realizó ninguna acción.

## Reversión

Cada programa se ejecuta dentro de un punto de guardado (`SAVEPOINT`). Si cualquier instrucción falla, por ejemplo una temperatura fuera de rango o un correo que no se puede enviar, se revierten todos los cambios del programa y se registra el error en el historial.

## Correo

`SEND_EMAIL` usa `servicios/correo.py`. Lee `SMTP_HOST`, `SMTP_PORT` y `SMTP_FROM`. En Docker, el servidor es Mailpit (`SMTP_HOST=mailpit`, puerto 1025). Los mensajes aparecen en la bandeja de Mailpit (http://localhost:8025).

## Pruebas

```bash
cd backend
python -m pytest -q tests/ejecucion
```
