# Referencia de la API

La referencia completa e interactiva está en `http://localhost:3001/docs`. El contrato en formato OpenAPI está en `contratos/openapi.yaml` y se regenera con `python backend/scripts/exportar_openapi.py`.

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado del servicio |
| GET | `/api/state` | Dispositivos, temperatura e historial |
| GET | `/api/devices` | Lista de dispositivos |
| GET | `/api/devices/{id}` | Un dispositivo |
| POST | `/api/devices` | Registra un dispositivo (201) |
| PUT | `/api/devices/{id}` | Edita un dispositivo |
| DELETE | `/api/devices/{id}` | Elimina un dispositivo |
| PATCH | `/api/devices/{id}` | Ejecuta una acción sobre el dispositivo |
| POST | `/api/command` | Analiza, optimiza y ejecuta una instrucción o un programa |
| POST | `/api/analyze` | Analiza y optimiza sin ejecutar |
| GET | `/api/temperature` | Temperatura simulada |
| PUT | `/api/temperature` | Fija la temperatura (-20 a 60 °C) |
| GET | `/api/history` | Historial (parámetro `limit`, máximo 100) |

## Códigos de respuesta

| Código | Significado |
|---|---|
| 200 | Se ejecutó correctamente |
| 201 | Dispositivo registrado |
| 400 | Solicitud vacía o demasiado larga (máximo 1000 caracteres) |
| 404 | El dispositivo no existe |
| 409 | El identificador ya existe |
| 422 | Error léxico, sintáctico, semántico o de ejecución. La respuesta incluye el resultado y el análisis |

## Ejemplo

```bash
curl -X POST http://localhost:3001/api/command \
  -H "Content-Type: application/json" \
  -d '{"command": "ENCENDER led1\nENCENDER led1\nAPAGAR led1"}'
```

La respuesta incluye `analysis.optimizaciones` (las optimizaciones aplicadas), `analysis.ir_tac` (el código de tres direcciones optimizado) y `result` (el resultado de la ejecución).
