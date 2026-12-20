---
name: Python Engineering
description: Convenciones, estructura y calidad del código Python de VIGIA (backend, motor de reglas, capa LLM). Usar al escribir, revisar o refactorizar código Python del proyecto.
---

# Python Engineering — VIGIA

## Cuándo usarla

- Cualquier cambio en `backend/` (módulos, utilidades, configuración, scripts de apoyo).
- Revisiones de código donde se valoren convenciones, tipado o manejo de errores.

## Procedimiento

1. Respeta la estructura existente (`backend/app/{api,core,detection,tracking,rules,llm,storage}`) antes de crear módulos nuevos.
2. Identificadores en inglés y `snake_case`; documentación y docstrings en español cuando aporten al equipo.
3. Type hints en las firmas públicas; funciones cortas con una única responsabilidad.
4. Configuración mediante variables de entorno según el perfil (`home`/`center`, ver `.env.example`): nunca valores duros ni secretos en el código.
5. Manejo de errores: validación positiva y mensajes controlados; no exponer rutas internas, stack traces ni detalle de infraestructura desde la API.
6. Dependencias: prefiere la biblioteca estándar; añade paquetes solo cuando sea necesario y mantén `requirements.txt` actualizado (fijar versiones al cerrar la fase, con `pip freeze`).

## Criterios de calidad

- [ ] El código nuevo pasa lint y type-check cuando se instalen las herramientas (ruff/mypy: pendiente de decisión).
- [ ] Sin secretos, credenciales ni rutas absolutas de la máquina.
- [ ] Sin duplicación innecesaria ni `TODO` en código presentado como terminado.
- [ ] La configuración por entorno funciona igual en `home` y en `center`.

## Recursos

- Python: <https://docs.python.org/3/>
- FastAPI: <https://fastapi.tiangolo.com/>
