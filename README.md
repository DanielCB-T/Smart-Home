# SmartHome

SmartHome es una plataforma web para controlar dispositivos de una casa escribiendo instrucciones. Cada instrucción pasa por un compilador completo: análisis léxico, sintáctico y semántico, generación de código intermedio, optimización y ejecución en una máquina virtual. La interfaz muestra en qué etapa se detuvo cada instrucción y qué código se generó.

Proyecto integrador de Lenguajes y Autómatas II. Opción 1: SmartHome.

## Integrantes

| Nombre | GitHub | Rol principal | Módulo |
|---|---|---|---|
| Josué Saul López Trujillo | @Saul-LT | Líder técnico | Arquitectura, contratos, integración |
| Suyay Fernanda Crespo Castañón | @SuyayCC | Frontend | Consola, panel, historial |
| Dalia Montserrat Caballero Silva | @MontseCaballero2 | Backend | API, SQLite, persistencia |
| Alessandro Santiago Álvarez Martínez | @AlessandroSantiagoAM | Lenguaje | Catálogo, lexer, parser, AST |
| Heber Velasco Velasco | @EverV774 | Semántico e IR | Tabla de símbolos, validaciones, IR |
| José Daniel Cruz Barrera | @DanielCB-T | Ejecución y DevOps | Optimizador, VM, SMTP, Docker |


## Arquitectura 
![Consola de instrucciones](docs/demo/img/diagrama-arquitectura.svg)

* **Capa de Presentación (Frontend):** Desarrollada en React 19, TypeScript y Vite. Provee la consola de comandos con autocompletado y plantillas, el panel visual de dispositivos, el simulador de temperatura, el riel de diagnóstico por etapas, el visor de código intermedio (IR) y el historial de eventos.
* **Capa de API y Servicios (Backend):** Construida con FastAPI y Uvicorn en Python 3.12. Expone endpoints REST (`/api/command`, `/api/analyze`, `/api/devices`, `/api/temperature`, `/api/history`) documentados bajo OpenAPI.
* **Pipeline del Compilador:**
  * **Análisis Léxico y Sintáctico:** Tokeniza la entrada y valida su estructura gramatical (EBNF) generando un Árbol de Sintaxis Abstracta (AST).
  * **Análisis Semántico:** Consulta la tabla de símbolos sincronizada con la base de datos para verificar la existencia de dispositivos, compatibilidad entre acciones y tipos de dispositivo, y validez de condiciones.
  * **Generación de Código Intermedio (IR):** Traduce el AST validado a instrucciones de tres direcciones (`GET_STATE`, `SET_STATE`, `COMPARE`, `JUMP_IF_FALSE`, `NOTIFY`, `SEND_EMAIL`, `LIST_DEVICES`, `HALT`).
  * **Optimizador:** Aplica pasadas de optimización sobre el IR (eliminación de asignaciones redundantes/idempotentes y eliminación de escrituras sobrescritas sin lectura intermedia) preservando efectos externos y saltos.
* **Motor de Ejecución (Máquina Virtual):** Ejecuta el IR optimizado paso a paso bajo un esquema transaccional con punto de guardado; si una instrucción falla en tiempo de ejecución, revierte todo el programa.
* **Persistencia y Servicios Externos:** Utiliza SQLite para almacenar dispositivos, estados, temperatura e historial, y se integra con Mailpit mediante SMTP (puerto 1025) para simular el envío real de correos electrónicos.
* **Infraestructura y Despliegue:** Orquestado mediante Docker Compose en tres contenedores independientes (`frontend`, `backend` y `mailpit`), accesible desde la red local.


## Demostración


### 1. Consola de instrucciones

Muestra la interfaz principal de entrada de comandos donde el usuario escribe instrucciones en el lenguaje de dominio específico (como `SI led1 == ENCENDIDO ENTONCES APAGAR`). Incluye atajos de teclado (`Enter` para ejecutar, `Shift+Enter` para multilínea, `Tab` para autocompletar), plantillas rápidas para probar comandos comunes y una barra superior con el estado global de la casa (total de dispositivos, encendidos y temperatura actual).

![Consola de instrucciones](docs/demo/img/01-consola.png)

### 2. Dispositivos con iconos

Presenta la cuadrícula visual de los 7 dispositivos iniciales registrados en el sistema (`luz_sala`, `luz_cocina`, `ventilador1`, `puerta_principal`, `alarma1`, `led1` y `led2`). Cada tarjeta muestra su categoría, identificador interno, un interruptor manual de control directo y un icono representativo que se ilumina en tono ámbar cuando el dispositivo cambia a estado activo o encendido.

![Dispositivos con iconos](docs/demo/img/02-dispositivos.png)

### 3. Resultado con error semántico

Ilustra el comportamiento del compilador al detectar un error en tiempo de análisis semántico (por ejemplo, intentar ejecutar `ENCENDER led3` cuando `led3` no existe). El riel de progreso marca como *Reconocida* la etapa léxico-sintáctica, detiene el flujo en *Validada* señalando el error exacto (línea y columna), ofrece sugerencias de dispositivos similares (`led1`, `led2`) mediante distancia de edición, y bloquea tanto la generación de IR como la ejecución.

![Resultado con error semántico](docs/demo/img/03-resultado.png)

### 4. Código intermedio y optimización

Evidencia el funcionamiento del generador de código de tres direcciones y del módulo optimizador. Ante una secuencia redundante, el panel muestra el IR resultante limpio (`led1 = APAGADO`) junto con el desglose explícito de las optimizaciones aplicadas: eliminación de instrucciones idempotentes repetidas y descarte de asignaciones que son sobrescritas inmediatamente sin lecturas intermedias.

![Código intermedio y optimización](docs/demo/img/04-ir-optimizacion.png)

### 5. Programa de varias líneas

Demuestra la capacidad de la consola para recibir y procesar bloques de código compuestos por múltiples instrucciones secuenciales (por ejemplo, dos `ENCENDER led1` seguidos de un `APAGAR led1`). El sistema compila el bloque como una sola unidad atómica antes de pasarlo al optimizador y a la máquina virtual.

![Programa de varias líneas](docs/demo/img/05-programa-multilinea.png)

### 6. Correo en Mailpit

Muestra la ejecución de la instrucción `ENVIAR CORREO A "usuario@ejemplo.com" MENSAJE "Hola Mundo!!"` desde la consola y su recepción efectiva en la bandeja web de Mailpit (puerto 8025). Valida la integración del motor de ejecución con el protocolo SMTP para disparar notificaciones externas reales desde el lenguaje.

![Correo en Mailpit](docs/demo/img/06-correo-mailpit.png)
![Correo en Mailpit](docs/demo/img/07-correo-mailpit.png)

### 7. Condicional SI … ENTONCES

Ejemplifica la evaluación lógica dinámica mediante la regla `SI temperatura > 30 ENTONCES ENCENDER ventilador1`. Se contrastan dos escenarios: cuando el sensor simulado marca 28 °C, el flujo evalúa la condición como falsa y omite la acción (`Omitida: la condición fue falsa`); al ajustar el sensor a 34 °C, la condición se cumple y la máquina virtual ejecuta el salto condicional para encender `ventilador1`.

![Condicional SI … ENTONCES](docs/demo/img/08-condicional.png)
Escenario 1
![Condicional SI … ENTONCES](docs/demo/img/09-condicional.png)
Escenario 2
![Condicional SI … ENTONCES](docs/demo/img/10-condicional.png)


### 8. Modo oscuro

Muestra la adaptación visual completa de la interfaz al tema nocturno ("taller nocturno") frente al tema claro predeterminado ("papel de plano"), conservando la legibilidad de la consola, el contraste de los estados de dispositivos y la persistencia de la preferencia del usuario en el navegador.

![Modo claro](docs/demo/img/11-modo-oscuro.png)

### 9. Vista móvil

Demuestra el diseño responsivo de la aplicación web en pantallas pequeñas: la consola de comandos y las tarjetas de dispositivos se apilan verticalmente ocupando el ancho disponible y los cuadros de diálogo modales se despliegan desde la parte inferior para facilitar la interacción táctil.

![Vista móvil](docs/demo/img/12-movil.jpeg)

### 10. Gestión de dispositivos

Ilustra el ciclo de vida completo (CRUD) de los dispositivos desde la interfaz gráfica mediante modales interactivos y alertas SweetAlert2. Permite crear nuevos dispositivos asignando nombre, tipo e identificador, editar los existentes o eliminarlos, validando que no se utilicen palabras reservadas del lenguaje ni identificadores duplicados, y actualizando dinámicamente la tabla de símbolos.

![Gestión de dispositivos](docs/demo/img/13-gestion-dispositivos.png)
![Gestión de dispositivos](docs/demo/img/14-gestion-dispositivos.png)
![Gestión de dispositivos](docs/demo/img/15-gestion-dispositivos.png)

### 11. Docker

Muestra el despliegue integral de la plataforma mediante `docker compose up --build`, levantando de forma simultánea y comunicada los tres servicios definidos en `docker-compose.yml` (`frontend` en el puerto 5173, `backend` en el 3001 y `mailpit` en los puertos 1025/8025), habilitando el acceso desde cualquier dispositivo en la red local.

![Docker](docs/demo/img/16-docker.png)

### 12. Pruebas automatizadas

Evidencia la ejecución de la suite de 380 pruebas automatizadas con `pytest` en el backend (cubriendo léxico, sintaxis, AST, semántica, optimizador, máquina virtual, API y contratos) junto con las pruebas de extremo a extremo (E2E) en Chromium mediante Playwright, garantizando la integridad y equivalencia funcional de todo el compilador.

![Pruebas automatizadas](docs/demo/img/17-pruebas.png)

## Cumplimiento de criterios de evaluación

La tabla sigue los criterios de la sección 18 del documento del proyecto. La columna **Estado** distingue lo implementado y verificado en este repositorio de lo que depende de herramientas o acuerdos del equipo.

| Criterio | Peso | Qué se implementó | Evidencia | Estado |
|---|---|---|---|---|
| Diseño del lenguaje, lexer, parser y AST | 20 % | Gramática EBNF, lexer con errores léxicos con posición, parser descendente con errores sintácticos, AST con nodos `SI … ENTONCES`, `LISTAR`, `NOTIFICAR`, `ENVIAR CORREO` | `backend/app/language/`, `docs/lenguaje/gramatica.ebnf`, `docs/lenguaje/tokens.md`, `contratos/ast.schema.json`, `backend/tests/language/` (230 pruebas) | Completo |
| Análisis semántico y tabla de símbolos | 15 % | Tabla de símbolos desde la base de datos (sin distinguir mayúsculas), validación de existencia, compatibilidad operación-tipo, estados por tipo, tipos en condiciones y estructura de correo | `backend/app/semantic/tabla_simbolos.py`, `validador.py`, `docs/semantica/`, `backend/tests/semantic/` | Completo |
| Generación de código intermedio | 15 % | IR con operaciones `GET_STATE`, `SET_STATE`, `COMPARE`, `JUMP_IF_FALSE`, `NOTIFY`, `SEND_EMAIL`, `LIST_DEVICES`, `HALT`, temporales y etiquetas. Versión legible en código de tres direcciones | `backend/app/semantic/ir.py`, `tac.py`, `contratos/ir.md`, `docs/ir/especificacion.md` | Completo |
| Optimización | 10 % | Dos optimizaciones con precondiciones: `SET_STATE` redundante y asignación sobrescrita. Ambas dejan intactos los efectos externos y los destinos de salto | `backend/app/optimizador/optimizador.py`, `docs/optimizaciones/optimizaciones.md`, `backend/tests/optimizador/` (29 pruebas, incluidas 10 de equivalencia) | Completo |
| Motor de ejecución | 15 % | Máquina virtual que ejecuta el IR en seis pasos por instrucción, con punto de guardado: si una línea falla, se revierte el programa completo. Envío de correo por SMTP | `backend/app/ejecucion/vm.py`, `backend/app/servicios/comandos.py`, `correo.py`, `docs/ejecutor.md`, `backend/tests/ejecucion/` | Completo |
| Aplicación web e integración | 10 % | API FastAPI con documentación OpenAPI, interfaz React y TypeScript con consola, sugerencias, panel de resultado, IR, historial, gestión de dispositivos, tema claro y oscuro y diseño responsivo | `backend/app/api/`, `frontend/src/`, `contratos/openapi.yaml`, `backend/tests/api/` (68 pruebas), `e2e/recorrido_ui.py` | Completo |
| Git, Kanban y colaboración | 5 % | Ramas `feature/*` por tarjeta, commits con formato `tipo(módulo): descripción`, documentación de tarjetas y roles | Historial de Git, tablero en GitHub Projects | Completo |
| Docker y despliegue | 5 % | `docker-compose.yml` con backend, frontend y Mailpit; Dockerfiles; `.env.example`; puertos enlazados a todas las interfaces para acceso desde la LAN | `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `docs/instalacion.md`, `docs/acceso-red.md` | Configuración lista. Pendiente de comprobar en al menos dos computadoras con `docker compose up --build` |
| Documentación y presentación | 5 % | Documentación técnica por tema, guion de demostración, índice y capturas | `docs/documentacion_tecnica.md`, `docs/demo/guion.md`, `docs/demo/img/` | Documentación completa. Faltan las capturas de la sección Demostración |

### Requisitos mínimos (sección 15)

| Requisito | Cumple | Dónde |
|---|---|---|
| Aplicación web | Sí | Interfaz en `frontend/` |
| Consola de instrucciones | Sí | `CommandConsole.tsx` |
| Panel visual de dispositivos | Sí | Cuadrícula de dispositivos con iconos |
| Mínimo 3 dispositivos simulados | Sí | 7 dispositivos iniciales |
| ENCENDER, APAGAR, ACTIVAR, DESACTIVAR, CONSULTAR, LISTAR, NOTIFICAR | Sí | Catálogo en `docs/lenguaje/catalogo_comandos.md` |
| Análisis léxico, sintáctico, AST, tabla de símbolos, validación semántica, IR | Sí | Ver la tabla anterior |
| Dos optimizaciones | Sí | `optimizador.py` |
| Motor de ejecución y persistencia | Sí | SQLite, `vm.py` |
| Pruebas automatizadas | Sí | 380 pruebas en `backend/tests/` |
| Docker Compose | Configuración lista | `docker-compose.yml` |
| Envío de correo mediante SMTP de pruebas | Sí | Mailpit, `servicios/correo.py` |
| Condicional SI … ENTONCES | Sí | Con dispositivos y con temperatura |
| Repetición | No requerido | — |

### Pruebas obligatorias (sección 16)

Cada escenario de la sección 16 tiene su prueba en `backend/tests/api/test_seccion16.py`. Los nombres son los literales del documento: `led1` y `led2` son dispositivos reales de la base de datos. El detalle está en `docs/pruebas.md`.

## Funcionalidades

**Consola de instrucciones**
- Enter ejecuta. Shift+Enter agrega una línea para escribir un programa de varias instrucciones.
- Las sugerencias aparecen mientras escribes: palabras clave e identificadores de dispositivo. Tab acepta la primera.
- Las plantillas de prueba solo escriben la instrucción en la consola. Ejecutar es decisión del usuario.
- Flechas ↑ y ↓ repiten comandos anteriores cuando la instrucción tiene una línea.
- La tecla `/` enfoca la consola desde cualquier parte de la página.

**Análisis y resultado**
- El riel de resultado muestra las tres etapas: reconocida, validada y ejecutada. Se detiene en la etapa donde falla la instrucción.
- El panel de IR muestra el código de tres direcciones del programa optimizado:

```
t1 = temperatura
t2 = t1 > 30
if_false t2 goto L1
ventilador1 = ENCENDIDO
L1:
```

- Debajo del código se listan las optimizaciones aplicadas.

**Dispositivos**
- Siete dispositivos iniciales: `led1`, `led2`, `luz_sala`, `luz_cocina`, `ventilador1`, `puerta_principal` y `alarma1`.
- Cada tipo tiene su icono: bombilla para luces, aspas para el ventilador, puerta con pomo y campana para la alarma. Al encenderse, el icono brilla en ámbar.
- Agregar, editar y eliminar dispositivos desde un modal. Las alertas usan SweetAlert2. Los identificadores reservados del lenguaje y los duplicados se rechazan.

**Sensor de temperatura**
- Escala de -20 a 60 °C, con control deslizante, campo numérico y preajustes. Las condiciones `SI` leen este valor.

**Historial**
- Línea de tiempo con filtros: todos, exitosos, errores y omitidos. Cada alta, edición y baja de dispositivo queda registrada.

**Tema y diseño**
- Modo oscuro ("taller nocturno") y modo claro ("papel de plano"). La preferencia se guarda en el navegador.
- Diseño responsivo: en pantallas pequeñas la consola ocupa todo el ancho y el modal sube desde abajo.

**Acceso desde la red local**
- Cualquier dispositivo de la misma red puede abrir `http://<IP>:5173`. Ver `docs/acceso-red.md`.

## Ejemplos del lenguaje

```
ENCENDER led1
APAGAR led1
ACTIVAR alarma1
DESACTIVAR alarma1
ABRIR puerta_principal
CONSULTAR led1
LISTAR DISPOSITIVOS
NOTIFICAR "Prueba"
ENVIAR CORREO A "usuario@ejemplo.com" MENSAJE "Hola, esta es una prueba"
SI temperatura > 30 ENTONCES ENCENDER ventilador1
SI led1 == ENCENDIDO ENTONCES APAGAR led1
ESTABLECER temperatura 35
```

Programa de varias líneas: las dos primeras instrucciones se optimizan.

```
ENCENDER led1
ENCENDER led1
APAGAR led1
```

Errores que muestra la consola:

| Entrada | Tipo | Mensaje |
|---|---|---|
| `ENCENDER led1@` | Léxico | carácter '@' no reconocido |
| `ENCENDER` | Sintáctico | se esperaba un identificador de dispositivo |
| `ENCENDER dispositivo99` | Semántico | El dispositivo "dispositivo99" no existe. |
| `ENCENDER alarma1` | Semántico | La acción ENCENDER no es compatible con "alarma1" |

## Stack

| Capa | Tecnología |
|---|---|
| API | FastAPI y Uvicorn (Python 3.12) |
| Lenguaje (léxico, sintaxis, semántica, IR, optimización, VM) | Python |
| Persistencia | SQLite (`sqlite3`), migraciones SQL en `backend/db/` |
| Interfaz | React 19, TypeScript y Vite |
| Alertas | SweetAlert2 |
| Correo de pruebas | Mailpit (SMTP en el puerto 1025, bandeja en el 8025) |
| Contenedores | Docker Compose |

## Ejecución local (sin Docker)

Requisitos: Python 3.11 o superior, Node.js 20 o superior y npm.

```bash
# API
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --port 3001 --host 0.0.0.0

# Interfaz, en otra terminal
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. La documentación interactiva de la API está en `http://localhost:3001/docs`.

## Ejecución con Docker

```bash
cp .env.example .env               # Windows: Copy-Item .env.example .env
docker compose up --build
```

| Servicio | Dirección |
|---|---|
| Interfaz | http://localhost:5173 |
| API y documentación | http://localhost:3001/docs |
| Mailpit | http://localhost:8025 |

Detener: `docker compose down`. Borrar también los datos: `docker compose down -v`.

Guía completa, incluida la verificación en otra computadora: `docs/instalacion.md`.

## Acceso desde otros dispositivos

Los dispositivos conectados a la misma red local pueden abrir `http://<IP-de-tu-computadora>:5173`. En Windows, `scripts/acceso-lan.ps1` crea las reglas de firewall y muestra las direcciones de la red actual. La guía completa está en `docs/acceso-red.md`.

La aplicación no tiene autenticación: úsala solo en redes de confianza.

## Pruebas

```bash
cd backend
python -m pytest -q                       # 380 pruebas
python -m pytest -q tests/language        # léxico, sintaxis y AST
python -m pytest -q tests/semantic        # tabla de símbolos, validación e IR
python -m pytest -q tests/optimizador     # optimizaciones y equivalencia
python -m pytest -q tests/ejecucion       # máquina virtual
python -m pytest -q tests/api             # API y escenarios de la sección 16
python -m pytest -q tests/servicios       # correo contra un servidor SMTP real
python -m pytest -q tests/contratos       # AST, IR y OpenAPI contra contratos/
```

Pruebas de extremo a extremo de la interfaz (requieren la aplicación en ejecución):

```bash
pip install playwright
python -m playwright install chromium
python e2e/recorrido_ui.py http://localhost:5173
```

Compilación del frontend:

```bash
cd frontend && npm run build
```

Los resultados esperados y la correspondencia con cada requisito están en `docs/pruebas.md`.

## API

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/command` | Analiza, optimiza y ejecuta una instrucción o un programa |
| POST | `/api/analyze` | Analiza y optimiza sin ejecutar |
| GET | `/api/state` | Dispositivos, temperatura e historial |
| GET / POST / PUT / DELETE | `/api/devices[/{id}]` | Consulta, alta, edición y baja de dispositivos |
| PATCH | `/api/devices/{id}` | Acción directa sobre un dispositivo |
| GET / PUT | `/api/temperature` | Lectura y ajuste de la temperatura |
| GET | `/api/history?limit=` | Historial de operaciones |

Referencia completa: `docs/api.md` y `contratos/openapi.yaml`.

## Documentación

El índice completo, ordenado por los puntos de la sección 17, está en `docs/documentacion_tecnica.md`.

| Tema | Documento |
|---|---|
| Arquitectura | `docs/arquitectura/ADR-001-arquitectura.md`, `ADR-002-persistencia.md` |
| Gramática, tokens y catálogo | `docs/lenguaje/` |
| Tabla de símbolos y reglas semánticas | `docs/semantica/` |
| Representación intermedia | `contratos/ir.md`, `docs/ir/especificacion.md` |
| Optimizaciones | `docs/optimizaciones/optimizaciones.md` |
| Máquina virtual | `docs/ejecutor.md` |
| Base de datos | `docs/base_datos.md` |
| Instalación y acceso en red | `docs/instalacion.md`, `docs/acceso-red.md` |
| Pruebas | `docs/pruebas.md` |
| Guion de demostración | `docs/demo/guion.md` |

## Estructura del repositorio

```
backend/
├── app/
│   ├── main.py             Aplicación FastAPI y configuración de CORS
│   ├── config.py           Variables de entorno
│   ├── db.py               SQLite: conexión, migraciones y consultas
│   ├── api/                Rutas y esquemas HTTP
│   ├── servicios/          Pipeline de comandos, dispositivos y correo
│   ├── language/           Lexer, parser, AST y errores
│   ├── semantic/           Tabla de símbolos, validador, IR y código de tres direcciones
│   ├── optimizador/        Optimizaciones del IR
│   └── ejecucion/          Máquina virtual
├── db/                     Migraciones y semillas SQL
├── tests/                  Pruebas por área
└── Dockerfile
frontend/
├── src/
│   ├── App.tsx             Estructura de la página y estado
│   ├── api.ts              Cliente HTTP
│   ├── components/         Consola, dispositivos, resultado, IR, historial y modal
│   └── styles.css          Temas claro y oscuro, diseño responsivo
└── Dockerfile
contratos/                  AST (JSON Schema), IR y OpenAPI
docs/                       Documentación técnica y guion de demostración
e2e/                        Pruebas de extremo a extremo de la interfaz
scripts/                    Acceso desde la red local
docker-compose.yml
```

## Solución de problemas

**`ModuleNotFoundError: No module named 'app'`.** Ejecuta los comandos desde la carpeta `backend`.

**La interfaz muestra "Sin conexión".** Revisa que `http://localhost:3001/api/health` responda.

**Un puerto ya está en uso.** Cierra el programa que lo usa o cambia el valor en `.env`.

**El correo no llega a Mailpit.** Revisa que `SMTP_HOST=mailpit` esté en `.env` y reinicia con `docker compose restart backend`.

**Quiero reiniciar los datos.** Borra `backend/data/smarthome.sqlite` (en Docker, `docker compose down -v`).

## Flujo de trabajo

Ramas: `main` (versión entregable), `develop` (integración) y `feature/<id>-<descripción>` por tarjeta. Cada cambio entra por Pull Request con la aprobación de otra persona. Commits con formato `tipo(módulo): descripción`.

## Licencia

Proyecto académico, de uso educativo.
