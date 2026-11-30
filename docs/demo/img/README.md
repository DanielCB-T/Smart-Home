# Imágenes de demostración

Guarda cada captura en esta carpeta con el nombre exacto de la tabla. El README ya tiene la línea de imagen para cada una.

| Nombre del archivo | Qué capturar y cómo llegar |
|---|---|
| `01-consola.png` | Escribe `SI led1 == ENCENDIDO ENTONCES APAGAR led1` en la consola sin pulsar Enter. Captura el área de la consola con la instrucción escrita y las plantillas visibles. |
| `02-dispositivos.png` | Enciende `LED 1` con su interruptor y captura la cuadrícula completa. Debe verse el icono encendido en color miel. |
| `03-resultado.png` | Escribe `ENCENDER led3` y pulsa Enter. Captura el panel Resultado con las tres etapas y la sugerencia «¿Quisiste decir?». |
| `04-ir-optimizacion.png` | Escribe el programa de tres líneas `ENCENDER led1`, `ENCENDER led1`, `APAGAR led1` (Shift+Enter entre líneas) y pulsa Ejecutar. Captura el panel de IR con el código de tres direcciones y la lista de optimizaciones. |
| `05-programa-multilinea.png` | Captura la consola con el programa de tres líneas escrito, antes de pulsar Ejecutar. Muestra el contador de líneas. |
| `06-correo-mailpit.png` | Usa la plantilla «Enviar un correo de prueba», pulsa Ejecutar y abre `http://localhost:8025`. Captura el correo recibido con su asunto y destinatario. |
| `07-condicional.png` | Usa la plantilla «Ventilador si hace calor» con la temperatura en 28 °C: el resultado indica condición falsa. Luego sube la temperatura a 35 °C con el termómetro, repite la instrucción y captura el resultado con el ventilador encendido. |
| `08-modo-claro.png` | Pulsa el botón «Modo claro» de la barra superior y captura la página completa o la parte de dispositivos y temperatura. |
| `09-movil.png` | Abre la aplicación desde el navegador del teléfono o en el modo de dispositivo móvil (ancho de 390 px) y captura la pantalla con la consola y los dispositivos. |
| `10-gestion-dispositivos.png` | Pulsa «Agregar dispositivo» y captura el modal con los campos llenos. Luego pulsa «Eliminar» en una tarjeta y captura la confirmación de SweetAlert2. |
| `11-docker.png` | En la carpeta del proyecto ejecuta `docker compose ps` y captura la salida con los tres servicios en estado running. |
| `12-pruebas.png` | En `backend` ejecuta `python -m pytest -q` y captura la línea final con el número de pruebas aprobadas. |
