# Informe de preanálisis — ProtegeMe AI (Etapa 0)

**Equipo responsable:** 🟡 Yellow Team — Secure by Design
**Fecha:** 21-12-2026
**Estado:** aprobado por el usuario (confirmación de inicio de Etapa 1)
**Alcance:** preanálisis técnico; no autoriza por sí solo la implementación.

> Nota sobre la evidencia: los hechos de plataforma y librería se obtuvieron de documentación oficial
> consultada vía Context7 el 21-12-2026 (Vercel, Cohere Python SDK, FastAPI). Las pruebas mencionadas
> están **diseñadas**, no ejecutadas. Todo lo marcado como pendiente de verificar NO se presenta como comprobado.

---

## 1. Alcance y decisiones (confirmación)

Leído el dossier íntegro (`docs/ProtegeMe_AI/ProtegeMe_AI_Dossier.md`; la ruta `docs/dossier/...` de §18.1 no existe, se usa la real). El informe no autoriza implementación. Decisiones fijadas en §3.2 que condicionan el diseño:

- Público sin registro; sin BD, historial ni panel admin.
- React + Vite (frontend), Python + FastAPI (backend), Cohere como motor principal, Vercel previsto para publicar.
- Prioridad a gratuito/OSS y a la mínima complejidad que demuestre el flujo completo.

En el repositorio actual (RUEDA DE COLORES) **no existe código de la aplicación**; solo documentación, `prompts/`, `scripts/` y `.env.example` en la raíz del repo.

## 2. Viabilidad de React + Vite y FastAPI en Vercel

**Hechos comprobados (documentación oficial consultada el 21-12-2026):**

| Hecho | Fuente |
|---|---|
| Vercel soporta **FastAPI** como framework de backend; la app se empaqueta en una sola Vercel Function a partir de su *entrypoint* (`app/main.py` o `[tool.vercel] entrypoint = "modulo:app"` en `pyproject.toml`) | vercel.com/docs/frameworks/backend/fastapi, /docs/functions/runtimes/python |
| Versiones Python disponibles: **3.12 (por defecto)**, 3.13, 3.14, 3.15; se fija con `.python-version` o `requires-python` | /docs/functions/runtimes/python/python-version |
| Límite estándar de bundle Python: **500 MB sin comprimir** (Large Functions hasta 5 GB en beta, con Fluid compute) | /docs/functions/limitations, /docs/functions/runtimes/python |
| Cuerpo de petición: **4,5 MB por defecto**; 20 MiB en *beta* solo con Fluid compute + memoria Performance (planes Pro/Enterprise) + variable `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1` | /docs/functions/limitations |
| Fluid compute activo por defecto; plan **Hobby: 300 s de duración máx. y 2 GB / 1 vCPU**; Pro permite hasta 4 GB / 2 vCPU | /docs/limits, /docs/functions/limitations |
| `maxDuration` se configura por función en `vercel.json` (`functions: { "<entrypoint>": { "maxDuration": N } }`) | /docs/functions/configuring-functions/duration |
| **Vercel Services** permite desplegar frontend y backend separados dentro de **un mismo proyecto**, con `rewrites` (ej.: `/api/(.*)` → servicio backend; `/(.*)` → frontend) y un único dominio | /docs/services, /docs/project-configuration/vercel-toml |
| FastAPI: `CORSMiddleware` tiene valores por defecto restrictivos y exige listar orígenes; `UploadFile.size` está disponible; los límites de cuerpo/formulario se configuran en la aplicación | fastapi.tiangolo.com/tutorial/cors, /reference/uploadfile, /advanced/request-body-limits |

**Conclusión (recomendación):** React+Vite y FastAPI en Vercel son **viables**. Consecuencia práctica: el límite de 4,5 MB de cuerpo obliga a fijar un tamaño máximo de imagen por debajo (Base64/multipart añaden sobrecarga), y la duración por defecto (300 s en Hobby) es holgada frente a una llamada Cohere si se fija un timeout propio y un `maxDuration` explícito.

**Pendiente de verificar:** disponibilidad de *Vercel Services* en el plan real del usuario; configuración exacta del entrypoint para `backend/app/main.py`; límites por plan efectivos; rate limiting/firewall de Vercel y su plan (lo materializa Blue Team).

## 3. Cohere: autenticación desde Python y modelos

**Hechos comprobados (Cohere Python SDK v2, consultado el 21-12-2026):**

| Hecho | Detalle |
|---|---|
| Cliente | `cohere.ClientV2()` lee la clave de `CO_API_KEY` (documentación del constructor indica además `COHERE_API_KEY`) |
| Llamada | `co.chat(model=..., messages=[{"role": "user", "content": ...}])` → endpoint `v2/chat` |
| Salida | `resp.message.content[0].text`, `resp.finish_reason`, `resp.usage.tokens.*` |
| Formato JSON | `response_format={"type": "json_object"}` (soportado; `json_schema` aparece como experimental/estructurado en la misma referencia) |
| Controles | `max_tokens`, `temperature` (defecto 0.3), `timeout` (defecto 300 s), `max_retries` (defecto 2) |
| Modelos | `co.models.list()` (GET `/v1/models`), con filtros `endpoint="chat"`, `default_only`, etc. |
| Errores | El SDK lanza errores tipados en respuestas no-2xx |

**Implicaciones de diseño:**
- Usar el SDK oficial `cohere` (no peticiones HTTP artesanales) salvo razón contraria; construye las cabeceras de autorización sin exponer la clave.
- **No fijar el nombre de modelo en código**: leerlo de `COHERE_MODEL` (variable de entorno) y **resolverlo en la Etapa 2** consultando `co.models.list()` con la cuenta real. Los nombres de modelo de la documentación son **ejemplos**, no una garantía de disponibilidad en el plan del usuario.
- Fijar `timeout` corto (p. ej. 20–40 s, cifra a decidir en Etapa 2) y `max_tokens` acotado; desactivar/sustituir reintentos automáticos si consumen cuota.
- `COHERE_API_KEY` es el nombre del dossier; verificar en Etapa 2 si `ClientV2()` lo toma directamente o si conviene mapearlo a `CO_API_KEY`. **Pendiente de comprobar con la cuenta.**

**Pendiente de verificar (no inventar):** modelo(s) disponibles, cuota gratuita, límites de tasa, condiciones de tratamiento de datos del proveedor. Todo ello requiere la cuenta del usuario y se marca como pendiente.

## 4. Viabilidad de Tesseract / OpenCV en el runtime de Vercel

**Estado: NO CONFIRMADO.** La documentación oficial consultada confirma el runtime Python (versiones, 500 MB de bundle) pero **no** documenta que se puedan instalar binarios de sistema (Tesseract/idiomas) ni que `opencv-python-headless` quepa y cargue dentro del runtime serverless. Las páginas de "system packages" de Vercel se refieren a **Vercel Sandbox**, que es otro producto.

**Recomendación de diseño:**
- Tratar OCR como **función condicional a un *spike* de viabilidad** en la Etapa 6 (o antes si se quiere descartar pronto), con criterio de éxito: extraer texto de una captura PNG/JPEG legible dentro de una Function Python, dentro del límite de 500 MB y del tiempo de ejecución.
- Si el spike falla: **aplazar OCR** (el dossier §10.3 y §16.2 lo permiten explícitamente) sin añadir infraestructura. No incorporar OpenCV salvo que el OCR básico lo necesite (p. ej., preprocesado); `pytesseract` sin OpenCV es la alternativa más simple.
- El OCR debe ejecutarse **sobre la imagen en memoria**, sin escribir a disco ni ejecutar el archivo, con validación de tipo real (firma de bytes) y tamaño máximo.

## 5. Estructura mínima propuesta del repositorio

Se recomienda ubicar la aplicación en **subcarpeta `protegeme-ai/`** dentro del repositorio actual para no mezclar con los materiales de RUEDA DE COLORES, adaptando §14 (la documentación normativa sigue en `docs/` y `prompts/` del repo).

> **Decisión posterior del usuario (Etapa 1):** la carpeta de la aplicación será `app/` (no `protegeme-ai/`) dentro de `F:\Proyectos\Protegeme_IA`. Se conserva la propuesta original como registro del preanálisis.

```text
protegeme-ai/                     ← raíz de la aplicación (dentro del repo actual)
├── frontend/                     ← React + Vite (raíz del servicio frontend)
│   ├── src/
│   │   ├── components/           ← se crean cuando exista cada componente
│   │   ├── pages/                ← idem
│   │   └── App.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/                      ← FastAPI (raíz del servicio backend)
│   ├── app/
│   │   ├── main.py               ← instancia FastAPI + incluya routers
│   │   ├── api/                  ← routers por tipo de análisis
│   │   ├── core/                 ← configuración (lectura de env), límites
│   │   ├── schemas/              ← modelos Pydantic de entrada/salida
│   │   ├── analyzers/            ← reglas auxiliares y extracción de URLs
│   │   └── services/cohere_service.py   ← único lugar que llama a Cohere
│   ├── .python-version           ← p. ej. 3.12 (fijar en Etapa 1)
│   ├── requirements.txt
│   └── pyproject.toml            ← opcional; solo si Vercel lo requiere
├── vercel.json                   ← configuración de funciones/servicios (Etapa 8)
├── .env.example                  ← nombres y valores ficticios; NUNCA claves reales
└── .gitignore                    ← incluye .env local, node_modules, __pycache__, .venv
```

**Criterio:** no crear directorios vacíos por anticipado (§14). Se crean al implementar cada responsabilidad.

## 6. Endpoints mínimos propuestos

| Método y ruta | Entrada | Salida | Etapa |
|---|---|---|---|
| `GET /api/health` | — | `{ "status": "ok" }` | 1 |
| `POST /api/analyze/message` | JSON `{ "text": ... }` | `AnalysisResult` | 3 |
| `POST /api/analyze/email` | JSON `{ "sender_name"?, "sender_address"?, "subject"?, "body" }` | `AnalysisResult` | 4 |
| `POST /api/analyze/url` | JSON `{ "url": ... }` (análisis textual, **sin visitar**) | `AnalysisResult` | 5 |
| `POST /api/analyze/image` | `multipart/form-data` campo `image` | `AnalysisResult` | 6 |
| `POST /api/guidance` | JSON `{ "actions_taken": [...enum], "risk_level"?: ... }` | `GuidanceResult` (pasos por acción) | 7 |

- Todo bajo prefijo `/api/` (convención compatible con `rewrites` de Vercel Services).
- Sin estado en servidor: un `analysis_id` opcional (UUID) sirve solo para correlacionar una petición y su respuesta; **no se persiste ni se registra**.
- Si no se implanta el OCR, `/api/analyze/image` no existe y la interfaz oculta/marca la opción como no disponible.

## 7. Contrato JSON de entrada y salida

### 7.1 `AnalysisResult` (salida común, alineado con §6.1 y §9.2)

```json
{
  "content_type": "message | email | url | image",
  "summary": "Texto breve en español, prudente",
  "risk_level": "low | caution | high | critical",
  "confidence": "low | medium | high",
  "signals": [
    { "name": "Urgencia", "evidence": "Amenaza de bloqueo inmediato",
      "explanation": "Busca presionar al destinatario" }
  ],
  "preventive_actions": ["No abrir el enlace", "..."],
  "if_already_interacted": ["Si facilitaste una contraseña, ..."],
  "limitations": ["No se ha verificado técnicamente la identidad del remitente"]
}
```

- `risk_level` y `confidence` como **enumeraciones cerradas** (lista blanca): cualquier otro valor que devuelva el modelo → respuesta controlada, nunca se muestra en bruto.
- `signals` como lista de objetos tipados (máx. p. ej. 10 elementos, textos acotados), `preventive_actions`/`if_already_interacted`/`limitations` como listas de cadenas acotadas en longitud y número (límites a fijar en Etapa 2).
- Si la respuesta de Cohere no es JSON válido o no supera la validación Pydantic → error controlado `UPSTREAM_INVALID` (no se reinterpreta ni se muestra texto crudo).

### 7.2 `ErrorResponse` (sobre común)

```json
{ "error": { "code": "INVALID_INPUT | PAYLOAD_TOO_LARGE | UNSUPPORTED_MEDIA_TYPE | RATE_LIMITED | UPSTREAM_UNAVAILABLE | UPSTREAM_TIMEOUT | INTERNAL",
             "message": "Mensaje claro en español, sin detalles internos" } }
```

Códigos HTTP: 400/413/415/429/502/504/500. Nunca traceback, nombres de variables de entorno ni cuerpo de error del proveedor en la respuesta.

### 7.3 Validación de entrada (lista blanca — propuesta de la Etapa 0)

| Campo | Regla recomendada | Punto limitante |
|---|---|---|
| `message.text` | Obligatorio; normalizar eliminando caracteres de control salvo `\n` y `\t`; no vacío tras normalizar | 5.000 caracteres |
| `email.body` | Obligatorio | 8.000 caracteres |
| `email.subject` / `sender_name` | Opcionales | 500 / 200 caracteres |
| `email.sender_address` | Opcional; si existe, formato de dirección de correo estricto | 254 caracteres |
| `url.url` | Obligatoria; esquema `http`/`https` únicamente; sin espacios ni controles; parseo con `urllib.parse` | 2.048 caracteres |
| `image` | Solo `image/png`, `image/jpeg`, `image/webp`; verificar **firma de bytes** (magic bytes), no solo `Content-Type` | 2 MB (deja margen bajo el límite de 4,5 MB del cuerpo) |
| `guidance.actions_taken` | Lista de enumerados cerrada (las 6 acciones de §6.4) | máx. 6, mín. 1 |

Estos límites son recomendaciones propias del proyecto, no cifras del proveedor. **Aprobados por el usuario para la Etapa 1.**

## 8. Riesgos básicos de seguridad y privacidad (preliminares R-XX)

Marco de coordinación: son **riesgos preliminares de diseño**, no hallazgos `H-XX` verificados. La asignación de CWE definitiva corresponderá a AppSec; se indica un candidato para enfocar la revisión.

| ID | Riesgo | Candidato CWE (a confirmar) | Frontera / punto | Mitigación de diseño propuesta |
|---|---|---|---|---|
| R-01 | *Prompt injection* en el contenido analizado (mensaje/correo/URL/OCR) | CWE-1427 | Entrada usuario → prompt Cohere | Instrucciones de sistema fijas en el servidor; contenido delimitado como dato no confiable; nunca concatenar instrucciones del contenido; validar salida con esquema |
| R-02 | Salida generativa no validada / falsa certeza | CWE-1426 | Cohere → respuesta → UI | Esquema Pydantic estricto; enums cerrados; textos acotados; la UI usa lenguaje prudente (§12.3) |
| R-03 | Fuga de la clave `COHERE_API_KEY` (frontend, logs, errores) | CWE-798 / CWE-532 | Configuración y registro | Clave solo en entorno backend; prohibido prefijo `VITE_`; `cohere_service.py` único punto de uso; sin imprimir cabeceras ni excepciones del proveedor; `.env` ignorado en Git |
| R-04 | SSRF si se visitan URL | CWE-918 | Endpoint URL → red interna | **MVP sin visitar URLs** (análisis textual únicamente); si se añade consulta, lista blanca de esquemas, resolución DNS y bloqueo de rangos privados/loopback/link-local, límite de redirecciones y tiempo |
| R-05 | Abuso/coste por endpoint público sin registro | CWE-770 | Internet → API → cuota Cohere | Límites de tamaño, `max_tokens`, timeout, `maxDuration`; flag de servicio `SERVICE_ENABLED`; limitación de frecuencia en plataforma (la implementa Blue; verificar plan) |
| R-06 | Carga de archivos: tipo falso, imagen maliciosa, tamaño excesivo | CWE-434 / CWE-20 | multipart → OCR | Validación por firma de bytes, límite de tamaño, procesamiento en memoria, sin ejecutar ni persistir; error controlado de OCR |
| R-07 | Privacidad: contenido enviado a terceros (Cohere) y posible registro | (riesgo de privacidad) | Usuario → backend → Cohere | Sin almacenamiento ni historial; sin registrar contenido ni URLs; aviso al usuario de que el contenido se envía a Cohere; revisar condiciones del proveedor antes de publicar |
| R-08 | CORS demasiado permisivo | CWE-942 | Navegador → API | Si frontend y API comparten dominio (Vercel Services), no hace falta CORS; si se separan, lista exacta de orígenes, sin `*` con credenciales |
| R-09 | Fuga de trazas/errores internos | CWE-209 | API → usuario | Manejador de errores global que devuelve solo `ErrorResponse`; logs sin contenido ni secretos |
| R-10 | Dependencia de OCR no viable en el runtime | (disponibilidad) | Build/ejecución serverless | Spike condicional; aplazar sin infraestructura adicional si falla |

**Flujo de datos (Source → Sink) resumido:** navegador (no confiable) → TLS/Vercel → **validación Pydantic/límites** (FastAPI, Python) → construcción de prompt con contenido delimitado → **Cohere (externo)** → **validación de salida** → respuesta tipada → render en frontend **sin HTML crudo** (`dangerouslySetInnerHTML` prohibido). La única salida sensible es la clave hacia Cohere, que nunca retorna al cliente.

## 9. Etapas pequeñas y pruebas diseñadas

Las etapas replican §15 con un recorte explícitamente mínimo para el MVP; cada una termina en una parada de aprobación.

| Etapa | Alcance mínimo | Prueba de aceptación (diseñada, TEST-XX) |
|---|---|---|
| 1. Preparación | Estructura mínima, FastAPI con `/api/health`, frontend Vite que compile con las 4 opciones, `.env.example`, `.gitignore` | TEST-01 (salud local 200 JSON), TEST-02 (build de frontend) |
| 2. Cohere | `cohere_service.py`, consulta de modelos con la cuenta real, llamada de prueba, validación Pydantic de salida, manejo de error/timeout | TEST-03 (texto de prueba devuelve `AnalysisResult` válido), TEST-04 (Cohere no disponible → error controlado, sin resultado inventado) |
| 3. Mensajes | Formulario, `POST /api/analyze/message`, prompt de sistema, resultado en pantalla | TEST-05 (mensaje legítimo no inventa señales), TEST-06 (mensaje con urgencia y enlace), TEST-07 (entrada vacía → validación), TEST-08 (*prompt injection* tratado como contenido), TEST-09 (texto ambiguo muestra incertidumbre) |
| 4. Correos | Formulario con asunto/remitente/cuerpo; extracción de URLs; limitaciones explícitas | TEST-10 (correo que pide contraseña), TEST-11 (correo legítimo) |
| 5. Enlaces | Validación y análisis textual de URL, sin visitarla; reglas locales | TEST-12 (dominio visualmente engañoso), TEST-13 (URL desconocida → no confirmada), TEST-14 (esquema no permitido rechazado) |
| 6. Capturas (condicional) | *Spike* OCR en Vercel; si viable, subida validada + OCR + análisis | TEST-15 (captura legible), TEST-16 (captura borrosa → aviso), TEST-17 (archivo grande/tipo falso rechazado) |
| 7. Actuación | `POST /api/guidance` con acciones seleccionadas | TEST-18 (contraseña facilitada → pasos específicos), TEST-19 (transferencia → urgencia bancaria sin prometer reversión) |
| 8. Despliegue | `vercel.json`, variables en Vercel, verificación de que la clave no llega al navegador | TEST-20 (clave no presente en bundle público), TEST-21 (endpoint en producción), TEST-22 (CORS correcto) |

Cobertura de los 12 casos de §16.1: TEST-03, 04, 05–09, 10–16 mapados a todos los casos de la tabla; TEST-18/19 cubren §6.4.

## 10. Decisiones recomendadas sobre las cuestiones pendientes (§22)

| Cuestión | Recomendación |
|---|---|
| 1. Modelo Cohere | No decidir ahora. Resolverlo en Etapa 2 con `co.models.list()` usando la cuenta real; almacenar el nombre en `COHERE_MODEL`; proporcionar mensaje claro si la variable no está configurada |
| 2. FastAPI en Vercel | Publicar con **Vercel Services** en un único proyecto (documentado y verificado en la documentación: `services` + `rewrites` con `/api/(.*)`) |
| 3. OCR en el runtime | **Condicional**: *spike* en Etapa 6; si falla, aplazar sin infraestructura adicional (dentro de §16.2) |
| 4. Comprobación de enlaces | **Solo análisis local del texto de la URL**, sin peticiones HTTP; la reputación externa queda fuera del MVP |
| 5. Límites de uso | Tamaños máximos de la tabla §7.3 + `max_tokens` + timeout + `SERVICE_ENABLED`; la limitación de frecuencia en plataforma la materializa Blue y se confirma su disponibilidad en el plan |
| 6. Un proyecto o dos | **Un proyecto** con Vercel Services: mismo origen ⇒ sin CORS y `VITE_API_BASE_URL=/api`. Solo si Services no estuviera disponible en el plan: dos proyectos con lista exacta de orígenes |

## 11. Clasificación de la evidencia

**Hechos comprobados (con fuente y fecha 21-12-2026):** los apartados 2 y 3 (runtime Python de Vercel, FastAPI soportado, versiones de Python, límites de bundle/cuerpo/duración, Vercel Services con rewrites, API del SDK de Cohere: `ClientV2`, `chat`, `response_format`, `models.list`, `timeout`, `max_retries`; CORS y `UploadFile` de FastAPI).

**Recomendaciones (decisiones de diseño, no hechos):** todos los límites numéricos del apartado 7.3, la estructura de carpetas §5, los endpoints §6, el contrato §7, las mitigaciones §8, las etapas y pruebas §9, y las decisiones §10.

**Pendientes de verificar (no asumir):**
- Modelos disponibles, cuota, límites de tasa y condiciones de tratamiento de datos de la cuenta Cohere (requiere la cuenta real).
- Compatibilidad de Tesseract/OpenCV en el runtime Python de Vercel (spike Etapa 6).
- Disponibilidad de Vercel Services y de limitación de frecuencia en el plan real del usuario.
- Configuración exacta del entrypoint de FastAPI para `backend/app/main.py` y si conviene `vercel.json` o `[tool.vercel]`.
- Variable de entorno exacta que consume `ClientV2()` en la versión instalada del SDK (`CO_API_KEY` vs `COHERE_API_KEY`).
- Licencias exactas de cada dependencia al instalarla (§8: MIT/BSD/Apache según proyecto; confirmar antes de instalar).

## 12. Propuesta de primera etapa (Etapa 1 — Preparación)

**Qué se construirá:** esqueleto mínimo ejecutable en local, sin Cohere todavía.

**Archivos que se crearían** (previa autorización expresa, uno por uno):
- `app/backend/app/main.py` (FastAPI con `GET /api/health`)
- `app/backend/requirements.txt` (FastAPI + uvicorn)
- `app/backend/.python-version`
- `app/frontend/` (proyecto Vite + React mínimo: index.html, package.json, vite.config.js, src/App.jsx con las 4 opciones sin lógica)
- `app/.gitignore`, `app/.env.example` (nombres `COHERE_API_KEY`, `COHERE_MODEL`, `APP_ENV`, `SERVICE_ENABLED`, `VITE_API_BASE_URL`; valores ficticios, **sin claves**)

*(Nota: la ubicación definitiva aprobada es `app/` en lugar de `protegeme-ai/`.)*

**Dependencias:** FastAPI, uvicorn (solo desarrollo), React, React DOM, Vite. No se añaden dependencias de Cohere hasta la Etapa 2 ni de OCR hasta la Etapa 6.

**Cómo se comprobará:** arrancar backend y frontend en local; `GET /api/health` responde 200 con JSON; el frontend compila y muestra las 4 opciones; no hay claves en el repositorio ni en el bundle.

**Criterio de aceptación:** ambos servicios arrancan en local y el healthcheck responde; nada más.

## Trazabilidad preliminar (Plantilla 04)

| ID | Tipo | Descripción | Estado |
|---|---|---|---|
| R-01 … R-10 | Riesgo preliminar de diseño | Tabla del apartado 8 | Abierto (pendiente de revisión AppSec del diseño y de materializarse en etapas) |
| TEST-01 … TEST-22 | Prueba | Tabla del apartado 9 | **Diseñada** (ninguna ejecutada en Etapa 0) |

Sin hallazgos `H-XX` (no hay código auditado). La verificación independiente de las mitigaciones corresponde a Red Team / AppSec; el hardening de secretos, cuotas y telemetría a Blue Team; la automatización de regresiones a Purple Team.

## Parada y solicitud de aprobación

Conforme a §18.1, se detiene el trabajo y no se implementa la Etapa 1 hasta aprobación del usuario. La aprobación fue concedida y consta en el siguiente documento de trabajo de la Etapa 1.
