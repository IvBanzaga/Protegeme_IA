---
name: Pytest Testing
description: Estrategia de pruebas de VIGIA: casos P-01 a P-10, fixtures con vídeos sintéticos, marcadores y estados de evidencia. Usar al diseñar, ejecutar o revisar pruebas.
---

# Pytest Testing — VIGIA

## Cuándo usarla

- `backend/tests/` y verificación de cualquier cambio antes de declararlo terminado.
- Definir o revisar marcadores, fixtures y evidencias de ejecución.

## Procedimiento

1. Estructura: pruebas unitarias por módulo y pruebas de integración de extremo a extremo con **vídeos sintéticos** (sin material real de personas).
2. Mapea cada caso de la spec §13.1 (P-01…P-10) a una prueba con nombre identificable, p. ej. `test_p03_entrada_zona_restringida`.
3. Marcadores propuestos: `fast` (CPU, sin modelo) y `model` (requiere pesos o GPU) — pendiente de fijar.
4. Ejecución: `python -m pytest` desde `backend/`. Requiere dependencias instaladas; mientras no lo estén, las pruebas quedan como **diseñadas, no ejecutadas**.
5. Registra siempre el estado real en la Plantilla 04 §6: **diseñada / ejecutada / verificada / fallida / inconclusa**. Un error de infraestructura nunca se presenta como éxito.

## Criterios de calidad

- [ ] Cada caso P-01…P-10 tiene prueba asociada o excepción justificada.
- [ ] Los fallos incluyen salida y commit probado.
- [ ] Ningún test depende de la red ni de Cohere/Ollama reales (dobles o `LLM_PROVIDER` simulado; casos P-08 y P-09).
- [ ] La evidencia de ejecución incluye versión/commit y limitaciones.

## Recursos

- Pytest: <https://docs.pytest.org/>
