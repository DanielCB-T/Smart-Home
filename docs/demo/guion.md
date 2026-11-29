# Guion de la demostración (C-03 y C-06)

Duración estimada: 10 minutos. Antes de empezar, ejecuta `docker compose up --build` y abre la aplicación en `http://localhost:5173` y Mailpit en `http://localhost:8025`.

## 1. Presentación (1 min)

SmartHome interpreta instrucciones escritas. El flujo es: texto → léxico → sintáctico → AST → semántico → IR → optimización → máquina virtual.

## 2. Control de dispositivos (2 min)

| Acción | Qué mostrar |
|---|---|
| `ENCENDER led1` | El LED cambia a ENCENDIDO. Panel de resultado con las tres etapas en verde. |
| `APAGAR led1` | Cambio de estado. |
| `ACTIVAR alarma1` / `DESACTIVAR alarma1` | La alarma cambia. |
| `CONSULTAR led1` | Lectura del estado en el historial. |
| `LISTAR DISPOSITIVOS` | Lista completa de dispositivos. |

## 3. Errores (2 min)

Muestra cada tipo de error en el panel de resultado:

| Instrucción | Error |
|---|---|
| `ENCENDER led1@` | Léxico: carácter no reconocido |
| `ENCENDER` | Sintáctico: falta el identificador |
| `ENCENDER dispositivo99` | Semántico: el dispositivo no existe |
| `ENCENDER alarma1` | Semántico: operación incompatible |

## 4. Condicionales (1 min)

`SI temperatura > 30 ENTONCES ENCENDER ventilador1` se omite con 28 °C. Ajusta la temperatura a 35 con el control deslizante y repite la instrucción: el ventilador se enciende.

## 5. Código intermedio y optimización (2 min)

Escribe el programa de tres líneas (usa Shift+Enter para cada línea):

```
ENCENDER led1
ENCENDER led1
APAGAR led1
```

Muestra el panel de IR: `led1 = APAGADO` es el único código generado. Explica las dos optimizaciones que aparecen debajo: la repetición se elimina porque `SET_STATE` es idempotente, y la primera asignación se elimina porque se sobrescribe sin lecturas intermedias.

## 6. Correo (1 min)

`ENVIAR CORREO A "usuario@ejemplo.com" MENSAJE "Hola, esta es una prueba"`. Abre Mailpit y muestra el correo recibido.

## 7. Gestión de dispositivos (1 min)

Crea un dispositivo desde el modal, edítalo y elimínalo con la confirmación de SweetAlert2. Cambia entre modo claro y oscuro.

## 8. Cierre (30 s)

Muestra `docker compose ps` y la documentación en `/docs`. Menciona que las pruebas automatizadas son 376 y que la sección 16 tiene un caso por cada escenario obligatorio.

## Plan B

Si la aplicación no responde, ejecuta `docker compose restart backend` y recarga la página. Si Mailpit no muestra correos, verifica `SMTP_HOST=mailpit` en `.env`.
