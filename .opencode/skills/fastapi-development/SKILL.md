---
name: FastAPI Development
description: Desarrollo del backend VIGIA con FastAPI: estructura de la API, esquemas Pydantic, validación, manejo de errores y configuración. Usar al crear o modificar endpoints, modelos o lógica de servidor.
---

# FastAPI Development — VIGIA

## Cuándo usarla

- Crear o modificar endpoints (`backend/app/api/`), esquemas o la aplicación (`backend/app/main.py`).

## Procedimiento

1. Revisa la estructura existente y las convenciones de la skill `python-engineering`.
2. Define los esquemas Pydantic de entrada/salida antes que la lógica; usa el evento de ejemplo de la spec §6.1 como referencia del dominio.
3. Valida entradas con validación positiva; limita peticiones y gestiona errores sin información sensible (rutas internas, stack traces, credenciales).
4. Mantén separada la API de la lógica de negocio (motor de reglas) y del almacenamiento.
5. Configura únicamente mediante variables de entorno (`.env.example`): nunca secretos en el código ni en las respuestas.
6. Añade o actualiza pruebas de contrato en `backend/tests/` con cada endpoint nuevo.

## Criterios de calidad

- [ ] Cada endpoint tiene esquema de respuesta definido.
- [ ] Los errores devuelven mensajes controlados y códigos HTTP adecuados.
- [ ] Sin secretos, valores de entorno duros ni datos personales en respuestas.
- [ ] Pruebas de los casos relevantes pasan (ver skill `pytest-testing`).

## Recursos

- FastAPI: <https://fastapi.tiangolo.com/>
- Pydantic: <https://docs.pydantic.dev/>
