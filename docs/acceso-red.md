# Acceso desde otros dispositivos

La aplicación se publica en el puerto 5173 de la computadora que ejecuta Docker. Desde otro equipo de la misma red se accede con la IP de la computadora: `http://<IP>:5173`.

Para obtener la IP en Windows: `ipconfig` (Dirección IPv4 del adaptador activo).

Para permitir el puerto en el firewall (PowerShell como administrador):

```powershell
New-NetFirewallRule -DisplayName "SmartHome frontend" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow -Profile Any
```

Como la aplicación no tiene usuarios ni autenticación, usa esta configuración solo en una red de confianza.
