# Acceso desde otros dispositivos de la red local (LAN)

SmartHome puede abrirse desde cualquier dispositivo conectado a la misma red Wi-Fi o cable: teléfono, tableta u otra computadora.

## Pasos

1. Inicia SmartHome en la computadora anfitriona (`docker compose up --build`).
2. Obtén la IP de la computadora:
   - Windows: `ipconfig` y busca la **Dirección IPv4** del adaptador activo (Wi-Fi o Ethernet). Ignora los adaptadores `vEthernet`, `WSL` y `Docker`.
   - Linux o macOS: `./scripts/acceso-lan.sh`.
3. Abre en el otro dispositivo `http://<IP>:5173`.

Para dejar todo listo en Windows (una vez por red), ejecuta como administrador en la carpeta del proyecto:

```powershell
.\scripts\acceso-lan.ps1
```

El script crea las reglas de firewall para los puertos 5173, 3001 y 8025 si faltan, y muestra las direcciones de la red actual. Como las reglas usan el perfil "Cualquiera", funcionan aunque Windows clasifique la red como pública.

## Qué se publica

| Servicio | Puerto | Acceso desde la LAN |
|---|---|---|
| Interfaz | 5173 | `http://<IP>:5173` |
| API y documentación | 3001 | `http://<IP>:3001/docs` |
| Mailpit (correos de prueba) | 8025 | `http://<IP>:8025` |

Los puertos de Docker están enlazados a `0.0.0.0`, es decir, a todas las interfaces de red. El frontend reenvía `/api` al backend dentro de Docker, así que el otro dispositivo solo necesita el puerto 5173.

## Orígenes permitidos

La API acepta peticiones desde orígenes de redes privadas (`192.168.x.x`, `10.x.x.x` y `172.16–31.x.x`) y desde `localhost`. Para desactivarlo, define `CORS_LAN=0` en el entorno del backend.

## Seguridad

SmartHome no tiene usuarios ni autenticación: quien llegue a la dirección puede controlar los dispositivos y enviar correos desde el servidor. Úsalo solo en una red de confianza. No abras los puertos en redes públicas (cafeterías, aeropuertos) ni los publiques en internet.

## Si no conecta

- **Prueba desde la misma computadora:** `http://localhost:5173` debe abrir.
- **Revisa la red:** el otro dispositivo debe estar en la misma red. Algunas redes de escuelas o cafeterías aíslan a los clientes y no permiten que se vean entre sí.
- **Prueba el puerto desde el otro equipo:** en Windows, `Test-NetConnection -ComputerName <IP> -Port 5173`. Si `TcpTestSucceeded` es `False`, el firewall o la red lo está bloqueando.
- **Revisa la IP:** si cambiaste de red, la IP cambió. Vuelve a obtenerla.
