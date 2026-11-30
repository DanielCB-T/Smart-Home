#!/usr/bin/env bash
# Muestra las direcciones para acceder a SmartHome desde otros dispositivos de la LAN.
# Linux:  ./scripts/acceso-lan.sh     macOS: el mismo comando (usa ipconfig getifaddr).
set -euo pipefail

if command -v ipconfig >/dev/null 2>&1; then
  ip=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)
else
  ip=$(hostname -I 2>/dev/null | awk '{print $1}')
fi

echo "Esta computadora:    http://localhost:5173"
echo "Otros dispositivos:  http://${ip:-<IP-no-detectada>}:5173"
echo "Documentación API:   http://${ip:-<IP>}:3001/docs"
echo "Correos (Mailpit):   http://${ip:-<IP>}:8025"
echo
echo "Si otro dispositivo no conecta, abre los puertos 5173, 3001 y 8025 en el firewall."
