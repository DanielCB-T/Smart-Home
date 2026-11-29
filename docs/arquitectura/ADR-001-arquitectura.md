# ADR-001: Arquitectura en capas del pipeline de instrucciones

- **Estado:** aceptada
- **Fecha:** 23 de noviembre de 2026
- **Responsable:** P1 (líder técnico)

## Contexto

SmartHome debe reconocer instrucciones escritas por el usuario, validarlas, ejecutarlas y mostrar el resultado. El proyecto exige separar el procesamiento del lenguaje de la ejecución de acciones, para poder agregar comandos sin rediseñar el sistema.

## Decisión

El sistema se organiza en cuatro capas:

1. **Interfaz (frontend, React + TypeScript + Vite).** Envía texto y muestra respuestas. No interpreta nada.
2. **API (backend, FastAPI).** Recibe las solicitudes, coordina el análisis y la ejecución, y guarda el historial. Expone la documentación OpenAPI en `/docs`.
3. **Pipeline de lenguaje (Python).** Tres fases dentro del mismo proceso:
   - Léxica y sintáctica: `app/language/` (lexer, parser, AST).
   - Semántica: `app/semantic/` (tabla de símbolos, validador, construcción de instrucciones, IR y código de tres direcciones).
4. **Optimización y ejecución.** `app/optimizador/` aplica dos optimizaciones al IR. `app/ejecucion/vm.py` ejecuta el IR optimizado en seis pasos por instrucción, sobre la base de datos (ver `docs/ejecutor.md`).

## Flujo de una instrucción

1. La interfaz envía `POST /api/command` con el texto.
2. La API analiza el texto con el parser.
3. La tabla de símbolos se carga desde la base de datos, para que el análisis use los dispositivos reales.
4. El validador semántico comprueba existencia, compatibilidad y estados. Se detiene en el primer error.
5. Se construyen las instrucciones semánticas y el IR.
6. El optimizador reduce el IR y la máquina virtual lo ejecuta dentro de un punto de guardado: si una instrucción falla, se revierte todo el programa.
7. La API devuelve el resultado, el AST, el IR y el estado completo del sistema.

## Consecuencias

- El análisis y la ejecución comparten la misma base de datos, así que no hay riesgo de que la validación use datos distintos de los que se modifican.
- Cada fase tiene su módulo y sus pruebas en `backend/tests/`.
- Todas las instrucciones del lenguaje son ejecutables: control de dispositivos, consultas, listados, notificaciones, correo y condicionales.
- La máquina virtual ejecuta el IR, no el AST. Por eso las optimizaciones afectan lo que realmente se ejecuta.
