# Optimizaciones del IR

Implementadas en `backend/app/optimizador/optimizador.py`. Se aplican al IR antes de ejecutarlo en la máquina virtual. La API informa cada optimización aplicada en `analysis.optimizaciones` y la interfaz la muestra debajo del código de tres direcciones.

## Qué conserva el comportamiento

Un programa optimizado debe producir lo mismo que el original en tres aspectos observables:

1. **Trazas observables:** lecturas de estado (CONSULTAR), notificaciones (NOTIFICAR), correos enviados (ENVIAR CORREO) y listados (LISTAR), en el mismo orden.
2. **Estado final** de todos los dispositivos y de la temperatura.
3. **Resultado de la condición** (si la acción se omitió o no).

Los cambios de estado intermedios no forman parte de la traza observable porque el historial registra cada comando, no cada cambio. Si el sistema registrara cada cambio como evento, la optimización 2 no sería válida en esos casos. Las pruebas de equivalencia (`backend/tests/optimizador/test_equivalencia.py`) comprueban estas tres propiedades sobre 10 programas.

## Optimización 1: SET_STATE redundante

Dos `SET_STATE` idénticos y consecutivos sobre el mismo dispositivo se reducen a uno.

```
ENCENDER led1          SET_STATE led1 ENCENDIDO
ENCENDER led1    →     (una sola instrucción)
```

**Precondiciones**

- `SET_STATE` es idempotente: aplicarlo dos veces produce el mismo estado que aplicarlo una vez. La máquina virtual implementa esto: si el dispositivo ya tiene ese estado, no cambia nada y responde "ya estaba".
- El segundo `SET_STATE` no es destino de un salto (no tiene etiqueta).

**Por qué conserva el comportamiento:** como el primer `SET_STATE` deja el estado en `valor`, el segundo lo deja igual. No hay lecturas ni efectos entre ambos.

## Optimización 2: asignación sobrescrita

Un `SET_STATE` sobre un dispositivo se elimina cuando otro `SET_STATE` sobre el mismo dispositivo lo reemplaza más adelante.

```
ENCENDER led1          SET_STATE led1 ENCENDIDO   (eliminada)
APAGAR led1      →     SET_STATE led1 APAGADO
```

**Precondiciones**

- Entre ambas asignaciones no hay `GET_STATE` del mismo dispositivo: nadie lee el valor intermedio.
- Entre ambas asignaciones no hay un salto (`JUMP_IF_FALSE`), una etiqueta ni un efecto externo (`NOTIFY`, `SEND_EMAIL`, `LIST_DEVICES`). Estos puntos delimitan el bloque básico.
- La asignación eliminada no es destino de un salto.

**Por qué conserva el comportamiento:** el estado final es el del último `SET_STATE`, y ningún otro paso lee el valor intermedio ni produce un efecto que dependa de él.

## Lo que nunca se elimina ni se reordena

- `NOTIFY`, `SEND_EMAIL` y `LIST_DEVICES` (efectos externos o visibles).
- `GET_STATE` y `COMPARE` (lecturas).
- Instrucciones con etiqueta (destinos de salto).
- `HALT`.

## Casos donde no se aplican

| Programa | Optimización | Motivo |
|---|---|---|
| `ENCENDER luz_sala` / `CONSULTAR luz_sala` / `APAGAR luz_sala` | Ninguna | La lectura intermedia es observable. |
| `ENCENDER luz_sala` / `NOTIFICAR "x"` / `APAGAR luz_sala` | Ninguna | Hay un efecto externo entre ambas. |
| `SI luz_sala == APAGADO ENTONCES ENCENDER luz_sala` / `APAGAR luz_sala` | Ninguna sobre la asignación con etiqueta | Es destino de un salto. |

## Cómo verificarlo

```bash
cd backend
python -m pytest -q tests/optimizador
```

Las pruebas `test_optimizador.py` comprueban cada precondición y `test_equivalencia.py` compara la ejecución original y la optimizada sobre bases de datos independientes.
