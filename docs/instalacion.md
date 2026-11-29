# Instalación y ejecución

## Requisitos

- Docker Desktop (Windows o macOS) o Docker Engine con Compose (Linux).
- Para ejecutar sin Docker: Python 3.11+ y Node.js 20+.

## Con Docker

```bash
git clone <url-del-repositorio> smarthome
cd smarthome
cp .env.example .env        # en Windows: Copy-Item .env.example .env
docker compose up --build
```

| Servicio | Dirección | Descripción |
|---|---|---|
| Aplicación | http://localhost:5173 | Interfaz |
| API | http://localhost:3001/docs | Documentación interactiva |
| Mailpit | http://localhost:8025 | Correos de prueba |

Detener: `docker compose down`. Restablecer datos: `docker compose down -v`.

## Sin Docker

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --port 3001

# otra terminal
cd frontend
npm install
npm run dev
```

## Verificación en otra computadora (C-15)

Sigue esta lista en un equipo que no haya usado el proyecto antes:

- [ ] `docker --version` y `docker compose version` responden.
- [ ] `docker run hello-world` termina sin error.
- [ ] `cp .env.example .env` se ejecutó.
- [ ] `docker compose up --build` termina y los tres servicios aparecen como `running` en `docker compose ps`.
- [ ] `http://localhost:3001/api/health` responde `{"status":"ok"}`.
- [ ] La aplicación abre en `http://localhost:5173` y muestra siete dispositivos.
- [ ] Ejecutar `ENCENDER led1` cambia el LED a ENCENDIDO.
- [ ] Ejecutar `ENVIAR CORREO A "usuario@ejemplo.com" MENSAJE "Prueba"` deja el correo en Mailpit.
- [ ] Reiniciar con `docker compose restart` conserva los dispositivos creados.

Si un paso falla, anota el mensaje exacto y revisa `docker compose logs backend`.

## Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `port is already allocated` | Otro programa usa el puerto | Cambia `BACKEND_PORT`, `FRONTEND_PORT` o `MAILPIT_WEB_PORT` en `.env` |
| `Cannot connect to the Docker daemon` | Docker Desktop no está abierto | Ábrelo y espera a que esté en ejecución |
| El frontend dice "Sin conexión" | El backend aún no está listo | Revisa `docker compose logs backend` |
| El correo no llega a Mailpit | `SMTP_HOST` distinto de `mailpit` | Verifica `.env` y reinicia el backend |
| Otros dispositivos no ven la aplicación | Firewall o red pública | Ver `docs/acceso-red.md` |
