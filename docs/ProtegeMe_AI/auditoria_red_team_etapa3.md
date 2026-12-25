# Auditoría Red Team / AppSec - ProtegeMe AI, Etapa 3 (análisis de mensajes)

> **Equipo:** Red Team / AppSec - auditoría independiente y de solo lectura.
> **Dictamen:** **APTO CON OBSERVACIONES** (detallado en la sección 12).
> **Fecha:** 21-12-2026 . **Responsable del análisis:** Red Team / AppSec (agente `red-auditor`).

---

## 1. Resumen ejecutivo

Se audita el código real de la Etapa 3 en el commit `0ba114d` (rama `main`, árbol de trabajo limpio). El
backend FastAPI y el frontend React presentan una base sólida: validación de entrada estricta, validación
estructurada de la respuesta del modelo, separación dato/instrucción con delimitador, manejo de errores sin
fugas de detalles, sin persistencia ni registro de contenido, sin secretos versionados y sin superficie XSS
identificable. Las **32 pruebas automatizadas** existentes (26 backend + 6 frontend) se ejecutaron y
**pasan todas**.

Se confirman **7 hallazgos**: dos de gravedad media (H-01 ausencia de limitación de frecuencia/uso a nivel
de aplicación; H-02 el indicador `SERVICE_ENABLED` se lee pero **no se aplica nunca**), uno de media con
explotación potencial no verificada (H-03 escape del delimitador incompleto frente a variantes sintácticas),
dos de baja (H-04 sin límite de tamaño de cuerpo en la aplicación; H-05 concurrencia sin cota hacia el
proveedor) y dos de carácter informativo (H-06 documentación OpenAPI expuesta en cualquier entorno; H-07
dependencias transitivas sin fijar). **No se detectan vulnerabilidades críticas ni altas demostradas.**

Ninguno de los hallazgos impide continuar con el desarrollo de etapas posteriores; H-01, H-02 y H-03 sí
deben cerrarse (o sus controles externos verificados por Blue Team) **antes del despliegue público (Etapa
8)**. Detalle completo en la sección 6; riesgos potenciales en la 7; aspectos no verificables en la 8.

---

## 2. Identificación del trabajo (Plantilla 01, apartado 1)

- **Proyecto / aplicación:** ProtegeMe AI - prototipo educativo de detección de fraude.
- **Componente:** Etapa 3 - flujo de análisis de mensajes (`POST /api/analyze/message`), servicio LiteLLM
  (`cohere_service.py`), prompt de sistema y frontend React del analizador.
- **Lenguaje y versión:** Python 3.13 (`.python-versión`), JavaScript/JSX (React 19.3.1, Vite 8.4.5).
- **Framework y versión:** FastAPI 0.135.2, Starlette 1.11.2, Pydantic 2.14.4, httpx 0.29.0, uvicorn
  0.41.0 (versiones instaladas verificadas en `.venv`; coincidentes con `requirements.txt` para
  fastapi/uvicorn/httpx).
- **Entorno de análisis:** local (repositorio + entorno virtual existente + `TestClient` y mocks; sin red).
- **Repositorio:** `F:\Proyectos\Protegeme_IA` . **Rama:** `main`.
- **Commit exacto:** `0ba114d2cdeb94c01e0a191f51c38098b0e6a880` (árbol limpio).
- **Fecha del análisis:** 21-12-2026.

## 3. Contexto y contrato esperado (Plantilla 01, apartado 2)

- **Función del componente:** recibir texto de usuario, validarlo, enviarlo como dato no confiable al
  proveedor LiteLLM/Cohere (`command-a-03-2025` vía proxy OpenAI-compatible) y devolver un `AnalysisResult`
  validado por Pydantic.
- **Entradas admitidas:** JSON `{"text": str}` - 1..5000 caracteres tras normalización (se eliminan
  caracteres de control `Cc`/`Cf` salvo `\n` y `\t`; `extra="forbid"`).
- **Salidas esperadas:** `AnalysisResult` (enums cerrados, listas acotadas) o error HTTP controlado
  (422/429/502/503/504) con mensajes estáticos en español.
- **Reglas de negocio relevantes:** público sin registro, sin BD ni historial (decisiones del preanálisis
  Etapa 0); el `content_type` lo fija el backend, no el modelo.
- **Supuestos externos:** limitación de frecuencia a nivel de plataforma (Vercel, delegado a Blue Team,
  riesgo R-05), mismo origen frontend/API en despliegue (Vercel Services, sin CORS), límite de cuerpo de
  4,5 MB de la plataforma, tratamiento de datos por parte del proveedor (R-07). **Ninguno de estos controles
  externos está verificado en esta auditoría** (ver sección 8).
- **Información pendiente de confirmar:** ver sección 8 (NV-01 a NV-06).

> Nota: no se recibieron las justificaciones defensivas de Yellow Team (auditoría a ciegas según la guía
> operativa, fase 2). El "informe de implementación" referido en el encargo **no fue localizado en el
> repositorio** (ver NV-01); la verificación se ha hecho sobre código y pruebas ejecutadas.

## 4. Metodología y evidencia

### 4.1 Pruebas ejecutadas (todas locales, con mocks, sin llamadas a Cohere/LiteLLM)

| # | Prueba | Resultado |
|---|---|---|
| E-1 | Suite backend `python -m unittest discover -s tests` (venv del proyecto) | **26/26 OK** (0.52 s) |
| E-2 | Suite frontend `node --test tests/analysis-result.test.mjs` | **6/6 OK** |
| E-3 | Sonda A: `SERVICE_ENABLED=false` y luego `POST /api/analyze/message` (mock) | 200 y llamada al servicio **realizada** (H-02) |
| E-4 | Sonda B: 20 `POST` consecutivos idénticos (mock) | 20/20 a 200, 20 llamadas al servicio (H-01) |
| E-5 | Sonda C: `_escape_untrusted_tags` con 7 variantes del delimitador | solo 1/7 neutralizadas (H-03) |
| E-6 | Sonda D: cuerpo JSON de ~5 MB (mock) | 422 tras parseo completo, **sin 413** (H-04) |
| E-7 | Sonda E: excepción inesperada (mock, `raise_server_exceptions=False`) | `500` genérico, sin fuga (control C-03) |
| E-8 | Sonda F: `GET /docs`, `/redoc`, `/openapi.json`, `/api/health`, `/noexiste` | 200/200/200/200/404 (H-06) |
| E-9 | `git ls-files` sobre `.env` ; grep de claves en `frontend/dist` ; grep de APIs peligrosas en `src` | solo `.env.example` trackeado; sin claves en bundle; sin `dangerouslySetInnerHTML`/`innerHTML`/`eval` |
| E-10 | Grep de `service_enabled`/`app_env` en `app/**/*.py` | solo `config.py`, tests y script de chequeo (H-02) |

Las sondas se ejecutaron desde un script efímero en el directorio temporal del sistema
(`%TEMP%\opencode\redteam_etapa3_sondas.py`); **no se modificó ningún archivo de la aplicación**.

### 4.2 Pruebas no ejecutadas (límites de la auditoría)

- Sin llamadas reales a Cohere ni a LiteLLM (prohibido por el encargo) -> comportamiento del modelo no
  verificado en vivo (NV-03).
- Sin pruebas de denegación de servicio, estrés ni agotamiento de recursos (prohibido) -> H-05 es hipótesis
  por análisis estático.
- Sin instalación de dependencias ni escaneo de CVEs (NV-05).
- Sin pruebas contra producción ni contra sistemas sin autorización documentada.
- Sin leer ni mostrar el contenido de `app/.env` ni de ningún archivo de credenciales.
## 5. Verificación de las afirmaciones del informe de Yellow Team

| Afirmación (resumida) | Verificación | Resultado |
|---|---|---|
| Pruebas automatizadas creadas y en verde | Ejecutadas E-1 y E-2 | **Confirmado** (32/32) |
| El contenido del usuario no se registra ni persiste | Inspección de `app/` (sin logger, sin BD, sin almacén) | **Confirmado** |
| Sin secretos en código, entorno versionado ni bundle | E-9 + `repr=False` + tests | **Confirmado** |
| Errores controlados sin fuga de detalles internos | E-7 + test `test_service_errors_are_controlled...` | **Confirmado** |
| Prompt injection tratado como dato (delimitador + escape) | E-5 + `test_user_cannot_break_out...` | **Parcial** -> H-03 (solo la forma exacta) |
| Respuesta del modelo validada estricta (enums, longitudes, `extra=forbid`, truncado) | Inspección `analysis.py` + tests | **Confirmado** |
| `SERVICE_ENABLED` como control de uso (R-05 del preanálisis) | E-3 y E-10 | **No confirmado** -> H-02 |
| Límite de frecuencia en plataforma (R-05) | Sin evidencia en el repositorio | **Pendiente de verificar** (Blue Team, NV-02) |
| Contrato de errores `ErrorResponse` con códigos 413/429 (preanálisis 7.2) | Inspección de `analysis.py` | **No implementado** (observación O-03, sección 10) |

## 6. Hallazgos (ordenados por gravedad)

### H-01 - Ausencia de limitación de frecuencia y de límites de uso a nivel de aplicación - CWE-770

- **Estado:** abierto . **Gravedad:** **media** (escala a **alta** si el despliegue público no cuenta con
  un control de plataforma verificado) . **Confianza:** confirmado.
- **Componente y ubicación:** `app/backend/app/api/analysis.py` (handler `analyze_message`, líneas 14-83);
  `app/backend/app/main.py` (sin middleware de límites, líneas 13-19). Versión: `main @ 0ba114d`.
- **Flujo Source -> Sink:** cliente arbitrario -> FastAPI (público, sin autenticación por diseño) ->
  `cohere_service.request_analysis` -> LiteLLM/Cohere (consumo de cuota y saldo reales).
- **Evidencia técnica:** no existe ningún throttling, contador, cuota ni cota de concurrencia en el código
  (grep en `app/backend/app`: sin rate limiter, sin `slowapi`, sin semáforo). El único `429` producido por
  la aplicación es el reenvio del `429` del proveedor (`analysis.py`, líneas 28-35). **Sonda E-4:** 20
  peticiones consecutivas -> 20 respuestas `200` y 20 llamadas al servicio simulado.
- **Fallo observado:** cualquier cliente puede invocar el endpoint de forma ilimitada; cada invocación
  dispara una llamada de pago al proveedor.
- **Impacto técnico y operativo:** agotamiento de cuota/saldo (impacto económico directo), degradación o
  indisponibilidad del análisis para el resto de usuarios y potenciación de H-05. Es la materialización
  pendiente del riesgo R-05 del preanálisis (Etapa 0).
- **Condiciones de explotación:** acceso de red al endpoint; sin credenciales requeridas (diseño público
  "sin registro"); no se ha verificado ningún control de plataforma (WAF/rate limit de Vercel), ver NV-02.
- **CWE:** **CWE-770 - "Allocation of Resources Without Limits or Throttling"**: el software no establece
  una tasa, cuota o límite para un recurso costoso (llamada al LLM) cuya asignación es controlable por el
  usuario. Justificación directa; sin CVE/CVSS aplicable (debilidad de diseño, no vulnerabilidad pública).
- **Caso mínimo de reproducción segura** (local, mock, sin red):

```text
20 peticiones -> client.post("/api/analyze/message", json={"text": f"prueba {i}"})
Salida observada: códigos = [200] x20 | request_analysis.call_count = 20
```

- **Resultado actual:** todas las peticiones se aceptan y consumen servicio.
- **Resultado seguro esperado:** tras un umbral configurado, `429` con mensaje controlado (sin consumir
  llamada al proveedor); de preferencia también cota de concurrencia saliente.
- **Limitaciones y controles externos pendientes:** el rate limiting en plataforma (R-05) corresponde a
  Blue Team y está sin verificar (NV-02); si existe y está verificado, la gravedad baja a "baja" como
  control delegado.
- **Recomendación:** implementar límite de frecuencia en la aplicación (p. ej. ventana deslizante por IP
  con almacén en memoria/Redis) y/o verificar el control de plataforma antes de publicar; acotar la
  concurrencia hacia el proveedor (relacionado con H-05).
- **Prueba de validación posterior:** `TEST-24` (sección 11).

### H-02 - `SERVICE_ENABLED` no desactiva el servicio: control declarado pero inefectivo - CWE-693

- **Estado:** abierto . **Gravedad:** **media** . **Confianza:** confirmado.
- **Componente y ubicación:** lectura en `app/backend/app/core/config.py:154`
  (`service_enabled=_read_bool("SERVICE_ENABLED", True)`); **ningún uso** en `app/main.py`,
  `app/api/analysis.py` ni `app/services/*` (grep E-10: solo `config.py`, tests y `scripts/check_cohere.py`).
- **Flujo Source -> Sink:** variable de entorno -> `Settings.service_enabled` -> *ningún punto de control*
  -> endpoint sigue operativo.
- **Evidencia técnica:**
  - Grep `service_enabled|app_env` en `app/**/*.py`: sin consumidores en la ruta de la petición.
  - **Sonda E-3:** con `SERVICE_ENABLED=false` recargado en `load_settings()`, el
    `POST /api/analyze/message` devuelve `200` y `request_analysis` **sí** se invoca.
- **Fallo observado:** un operador que define `SERVICE_ENABLED=false` (p. ej. durante un incidente o
  mantenimiento) asume que el servicio queda desactivado; sigue aceptando y procesando peticiones.
- **Impacto técnico y operativo:** control de contención inexistente (falsa sensación de apagado),
  imposibilidad técnica de desactivar el endpoint en producción sin desplegar código; la mitigación R-05
  ("flag de servicio `SERVICE_ENABLED`") queda sin materializar.
- **Condiciones de explotación:** acceso legítimo al endpoint; no requiere privilegios. El fallo es
  determinista (no depende del modelo ni de la red).
- **CWE:** **CWE-693 - "Protection Mechanism Failure"**: existe un mecanismo de protección configurado que
  no llega a ejecutarse en ninguna ruta. Alternativa razonable: CWE-670 ("Always-Incorrect Control Flow
  Implementation"). Sin CVE/CVSS aplicable.
- **Caso mínimo de reproducción segura** (local, mock):

```text
SERVICE_ENABLED=false -> cfg.load_settings() -> service_enabled=False
con patch(request_analysis): client.post("/api/analyze/message", json={"text": "Mensaje de prueba"})
Salida observada: HTTP 200 | request_analysis llamado: True
```

- **Resultado actual:** endpoint operativo con la bandera en `false`.
- **Resultado seguro esperado:** `503` con mensaje estático (servicio desactivado) sin llamar al proveedor.
- **Limitaciones:** ninguno relevante; confirmado por inspección y ejecución local.
- **Recomendación:** aplicar la bandera en un único punto de control (middleware o inicio del handler) que
  devuelva 503 estático; añadir prueba de regresión. Aprovechar para revisar también `app_env` (hoy sin
  efecto, relacionado con H-06).
- **Prueba de validación posterior:** `TEST-23` (sección 11).

### H-03 - Neutralización incompleta del delimitador de contenido no confiable - CWE-74

- **Estado:** abierto . **Gravedad:** **media** . **Confianza:** **confirmado** el fallo de neutralización;
  la **explotación es potencial** (depende de cómo interprete el modelo las variantes; no verificable sin
  llamar al proveedor, ver NV-03).
- **Componente y ubicación:** `app/backend/app/services/cohere_service.py` - `UNTRUSTED_TAG_PATTERN`
  (líneas 210-212) y `_escape_untrusted_tags` (líneas 215-225), usados en `request_analysis` (línea 246).
- **Flujo Source -> Sink:** texto del usuario -> normalización (`schemas/message.py`) -> *escape exacto del
  delimitador* -> mensaje `user` construido con `<contenido_no_confiable>...</contenido_no_confiable>` ->
  LiteLLM/Cohere -> interpretación del modelo -> respuesta validada estructuralmente (no semánticamente).
- **Evidencia técnica (Sonda E-5):** el regex `r"</?contenido_no_confiable>"` solo coincide con la forma
  exacta. Variantes que **pasan sin escapar**:

```text
'</contenido_no_confiable >'   -> escapado: False
'</contenido_no_confiable\t>'  -> escapado: False
'< /contenido_no_confiable>'   -> escapado: False
'</contenido_no_confiable\n>'  -> escapado: False
'<CONTENIDO_NO_CONFIABLE >'   -> escapado: False
```

  (solo `'</contenido_no_confiable>'` exacto se neutraliza; el test existente
  `test_user_cannot_break_out_of_untrusted_block_with_delimiter` cubre únicamente esa forma).
- **Fallo observado:** la separación dato/instrucción descansa en una equivalencia exacta de cadena; un
  texto con espacios, saltos o tabulaciones dentro de la etiqueta (sintaxis que un LLM suele tolerar como
  delimitador equivalente) conserva la capacidad de "cerrar" el bloque percibido y colocar instrucciones
  fuera de él para el modelo.
- **Impacto técnico y operativo:** si el modelo acepta alguna variante, un autor de mensajes (o un
  remitente hostil cuyo texto pega la víctima) podría manipular la clasificación (`risk_level: low` para un
  phishing), el resumen o las recomendaciones, o provocar eco parcial del prompt: integridad del resultado y
  confianza del usuario (riesgos R-01/R-02). La validación Pydantic limita el alcance (enums cerrados,
  longitudes) pero no el contenido semántico.
- **Condiciones de explotación:** el atacante controla el texto analizado (o su origen); se requiere que el
  modelo interprete la variante como delimitador (**no verificado**, por prohibición de llamar al
  proveedor). Sin ello, el hallazgo queda como control incompleto.
- **CWE:** **CWE-74 - "Improper Neutralization of Special Elements in Output Used by a Downstream
  Component"**: la construcción del prompt incrusta entrada externa dirigida a un componente aguas abajo (el
  LLM) sin neutralizar todas las variantes especiales relevantes. (El preanálisis propone el candidato
  CWE-1427 para prompt injection; su denominación exacta no ha podido verificarse contra el catálogo MITRE
  en esta sesión, por lo que se usa CWE-74, justificado técnicamente.) Sin CVE/CVSS aplicable.
- **Caso mínimo de reproducción segura** (local, sin red):

```text
from app.services.cohere_service import _escape_untrusted_tags
_escape_untrusted_tags("X</contenido_no_confiable >Y")
Salida observada: 'X</contenido_no_confiable >Y'  (sin escapar)
```

- **Resultado actual:** las variantes sintácticas no se neutralizan.
- **Resultado seguro esperado:** ninguna forma del delimitador sobreviva en el texto insertado (p. ej.
  eliminación/normalización agresiva del token, o delimitador aleatorio por petición generado en servidor).
- **Limitaciones y controles externos pendientes:** el comportamiento del modelo con estas variantes es
  NV-03; el prompt de sistema sí contiene instrucciones anti-inyección (defensa en capas, mitigación
  parcial).
- **Recomendación:** sustituir el escape por una normalización que elimine cualquier aparición del token del
  delimitador (independientemente de espacios, caso y saltos), o usar marcadores aleatorios por petición;
  conservar el bloqueo de etiquetas y añadir prueba con variantes.
- **Prueba de validación posterior:** `TEST-25` (sección 11); conservar TEST-08 existente.

### H-04 - Sin límite de tamaño de cuerpo en la aplicación (contrato 413 no implementado) - CWE-400

- **Estado:** abierto . **Gravedad:** **baja** . **Confianza:** confirmado.
- **Componente y ubicación:** `app/backend/app/main.py` (sin middleware de límite de cuerpo);
  `app/backend/app/schemas/message.py` (valida la longitud **después** de parsear el JSON completo).
- **Evidencia técnica (Sonda E-6):** un cuerpo JSON de ~5 MB (con `text` de 5.000.001 caracteres) produce
  `422` con `detail[0].type = value_error`: el cuerpo se lee y se parsea integramente antes de la
  validación; **no existe ruta `413`**. El preanálisis Etapa 0 (7.2) preveía el código `PAYLOAD_TOO_LARGE`
  (413) en `ErrorResponse`.
- **Fallo observado:** no hay cota de tamaño de petición en la aplicación; el rechazo llega tarde (tras
  consumo de memoria/CPU) y con un código distinto al contrato.
- **Impacto técnico y operativo:** consumo de memoria/parseo innecesario con cuerpos grandes (posible
  degradación); incumplimiento del contrato de error propuesto en Etapa 0. En Vercel el límite de
  plataforma (4,5 MB) acota el caso extremo, pero está sin verificar (NV-02).
- **Condiciones de explotación:** envío de cuerpos grandes al endpoint; sin autenticación. Riesgo real
  dependiente de la plataforma de despliegue.
- **CWE:** **CWE-400 - "Uncontrolled Resource Consumption"**: el software acepta entradas de tamaño
  ilimitado antes de aplicar límites de recursos. Sin CVE/CVSS aplicable.
- **Caso mínimo de reproducción segura** (local, mock):

```text
client.post("/api/analyze/message", json={"text": "a"*5_000_001})
Salida observada: HTTP 422 (value_error) - sin HTTP 413
```

- **Resultado actual / esperado:** 422 tardío frente a rechazo temprano `413` con `Content-Length`
  excesivo.
- **Limitaciones:** no se midió el consumo real de memoria (sin estrés); el hallazgo es de ausencia de
  control, confirmado por inspección y ejecución.
- **Recomendación:** middleware de límite de cuerpo (p. ej. 64 KB a 1 MB para texto) que devuelva 413
  estático; actualizar el contrato de errores.
- **Prueba de validación posterior:** `TEST-26` (sección 11).

### H-05 - Concurrencia sin cota: hilos de worker bloqueados hasta 30 s por petición - CWE-400

- **Estado:** abierto . **Gravedad:** **baja** . **Confianza:** hipótesis reproducible por análisis
  estático (**no ejecutada**: las pruebas de estrés están prohibidas por el encargo).
- **Componente y ubicación:** `app/backend/app/api/analysis.py:19` (handler `def` síncrono, se ejecuta en
  el threadpool por defecto de Starlette/anyio, ~40 hilos);
  `app/backend/app/services/cohere_service.py:77` (timeout del cliente configurable hasta 120 s; por
  defecto 30 s) sin cota de llamadas concurrentes.
- **Evidencia técnica:** endpoint síncrono con llamada bloqueante de hasta `cohere_timeout_seconds`; no hay
  semáforo, pool ni límite de concurrencia saliente en el código (grep). Con H-01 (sin rate limit), ~40
  peticiones simultáneas lentas pueden agotar el pool de workers.
- **Impacto:** indisponibilidad temporal del servicio (rechazo o colas de nuevas peticiones), denegación de
  servicio de baja sofisticación.
- **Condiciones de explotación:** capacidad de mantener concurrencia sostenida contra el endpoint; agravado
  si el proveedor responde lento (timeout alto). No probado en esta auditoría.
- **CWE:** **CWE-400 - "Uncontrolled Resource Consumption"** (consumo de hilos de ejecución sin cota).
  Sin CVE/CVSS aplicable.
- **Caso mínimo de reproducción segura:** *no ejecutado* (pruebas de agotamiento prohibidas).
  Comprobación estática: `analysis.py` usa `def` (no `async def`) y no existe control de concurrencia en
  `app/`.
- **Resultado seguro esperado:** cota de peticiones concurrentes al proveedor y rechazo controlado
  (`429`/`503`) al superarla.
- **Limitaciones:** sin evidencia dinámica; marcado explícitamente como hipótesis.
- **Recomendación:** semáforo asíncrono o límite de workers para llamadas salientes, combinado con H-01;
  valorar timeout más corto en producción.
- **Prueba de validación posterior:** `TEST-28` (sección 11), prueba de contrato con cota, sin estrés real.

### H-06 - Documentación OpenAPI expuesta en cualquier entorno - CWE-200

- **Estado:** abierto . **Gravedad:** **informativa** . **Confianza:** confirmado.
- **Componente y ubicación:** `app/backend/app/main.py:13-17` (`FastAPI(...)` sin desactivar `docs_url`,
  `redoc_url` ni `openapi_url`); `app_env` se lee (`config.py:153`) pero no se usa.
- **Evidencia técnica (Sonda E-8):** `GET /docs` -> 200, `GET /redoc` -> 200, `GET /openapi.json` -> 200
  independientemente del valor de `APP_ENV`.
- **Impacto:** enumeración de la superficie de API por parte de atacantes; no se exponen secretos ni datos
  (verificado). Riesgo bajo en sí mismo, útil como soporte de otros ataques.
- **Condiciones de explotación:** acceso HTTP al endpoint de documentación en el despliegue final.
- **CWE:** **CWE-200 - "Exposure of Sensitive Information to an Unauthorized Actor"** (información de
  esquema/estructura). Sin CVE/CVSS aplicable.
- **Reproducción segura:** `GET /docs` contra el servidor local (Sonda F).
- **Recomendación:** desactivar docs/redoc/openapi cuando `APP_ENV=production` (requiere antes hacer
  efectivo `app_env`, ver H-02).
- **Prueba de validación posterior:** `TEST-27` (sección 11).

### H-07 - Dependencias transitivas críticas sin fijar en `requirements.txt` - informativa

- **Estado:** abierto . **Gravedad:** **informativa** . **Confianza:** confirmado.
- **Componente y ubicación:** `app/backend/requirements.txt` (fija `fastapi==0.135.2`, `uvicorn==0.41.0`,
  `httpx==0.29.0`; **no** fija `pydantic` ni `starlette`, instalados como 2.14.4 y 1.11.2).
- **Evidencia técnica:** lectura de `requirements.txt` + `importlib.metadata` sobre el `.venv`.
- **Impacto:** deriva entre entornos y posibilidad de incorporar versiones distintas sin revisión
  (reproducibilidad/supply chain). **No es una vulnerabilidad per se**; no se encontró ninguna dependencia
  comprometida (no se consultaron asesorías de CVEs, ver NV-05).
- **CWE:** sin CWE justificable de forma estricta (no hay debilidad de código concreta); se documenta como
  deuda de configuración.
- **Recomendación:** fijar las transitivas de primer nivel (pydantic, starlette) o usar lockfile
  (`pip-compile`/`uv`) y escaneo de dependencias en CI.
- **Prueba de validación posterior:** `TEST-29` (sección 11).

## 7. Riesgos potenciales no demostrados (no constituyen vulnerabilidades confirmadas)

- **RP-01 - Manipulación semántica del modelo por prompt injection.** El prompt de sistema contiene
  instrucciones anti-inyección y el contenido va delimitado, pero el modelo puede seguir influido por el
  texto (p. ej. clasificar como `low` un phishing). Mitigación actual: temperatura 0.2, `max_tokens`
  acotado, enums cerrados y validación estricta (limita el alcance, no la semántica). **No demostrado:**
  prohibido llamar al proveedor (NV-03). Candidato CWE-1426/1427 del preanálisis, sin verificar.
- **RP-02 - Eco del prompt del sistema en la salida.** El contrato valida estructura y longitudes, no
  contenido: si el modelo repitiera fragmentos del prompt, se mostrarían al usuario dentro de los campos
  validados. **No demostrado.** Mitigación sugerida: barrido simple de marcadores del prompt en la salida.
- **RP-03 - Respuesta del proveedor de tamaño ilimitado.** `httpx` se configura con timeout pero sin cap
  de tamaño de respuesta; un proxy LiteLLM comprometido o defectuoso podría devolver un cuerpo muy grande.
  Depende de un componente interno de confianza; **no demostrado.**

## 8. Aspectos no verificables en esta auditoría

- **NV-01 - Informe de implementación de Yellow Team no localizado.** Se buscaron informes en `docs/`,
  `prompts/` y el árbol completo (`*informe*`, "Etapa 3"); solo existen el dossier, el preanálisis Etapa 0 y
  documentación auxiliar. Las afirmaciones del informe no pudieron contrastarse textualmente: la sección 5
  verifica lo que queda plasmado en código y pruebas. **Pendiente:** si el informe existe fuera del
  repositorio, adjuntarlo para completar la verificación.
- **NV-02 - Controles de plataforma.** Rate limiting/WAF de Vercel, límite de cuerpo de 4,5 MB, cabeceras
  de seguridad (CSP, HSTS, X-Content-Type-Options) y mismo origen frontend/API: dependen de plan y
  configuración reales; **no verificados**. Corresponde a Blue Team (Etapa 8).
- **NV-03 - Comportamiento real del modelo `command-a-03-2025`** ante inyección y ante las variantes de
  delimitador de H-03: **no verificado** por prohibición explicita de llamar a Cohere/LiteLLM.
- **NV-04 - Tratamiento de datos del proveedor** (R-07): condiciones, CPD y retención de LiteLLM/Cohere:
  sin verificar (requiere documentación contractual del usuario).
- **NV-05 - Vulnerabilidades conocidas (CVE) de dependencias instaladas:** sin acceso a asesorías oficiales
  en esta sesión y sin instalación de herramientas de escaneo.
- **NV-06 - Automatizacion en CI:** no existe workflow de CI (`.github/workflows` ausente); las 32
  pruebas se ejecutaron a manualmente en local. La automatizacion de regresión corresponde a Purple Team.
## 9. Controles verificados con resultado positivo

- **C-01 Secretos:** `.env` no está trackeado (`git ls-files` solo muestra `.env.example`); `.gitignore`
  raíz y `app/` cubren `.env` y `.env.*`; `litellm_api_key` usa `field(repr=False)` (test
  `test_secret_is_hidden_from_settings_repr` OK); `scripts/check_cohere.py` no imprime claves ni cabeceras;
  grep negativo de claves en `frontend/dist` (bundle limpio).
- **C-02 XSS en frontend:** sin `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `document.write` ni
  `new Function` (grep); todo el resultado se renderiza como texto en JSX (React escapa por defecto);
  `risk_level` se valida contra lista blanca antes de usarse en clases CSS. Test de escape del frontend OK
  (6/6), incluido `<script>alert("x")</script>`.
- **C-03 Manejo de errores sin fugas:** mensajes estáticos por código de error en `analysis.py`; los
  errores del proveedor se traducen sin cuerpo ni detalle (`_translate_error`); **Sonda E-7:** excepcion
  inesperada -> `500 Internal Server Error` sin detalle; test de no-fuga de `DETALLE-INTERNO-SENSIBLE` OK.
- **C-04 Validación de entrada:** Pydantic estricto (`extra="forbid"`), límite 5000 tras normalización,
  eliminación de caracteres de control salvo `\n`/`\t`, rechazo de vacío y de tipos no texto; TEST-07 OK
  (7 casos inválidos -> 422 sin llamar al servicio).
- **C-05 Separación dato/instrucción y salida del modelo:** delimitador `<contenido_no_confiable>`,
  escape de la forma exacta del token (test de breakout OK), `content_type` fijado por backend aunque el
  modelo devuelva otro, validación estricta de la respuesta (enums cerrados, listas acotadas, `extra=forbid`,
  rechazo de truncado por `finish_reason=length` y de JSON no valido), sin `response_format` confiando solo
  en el esquema. Ver H-03 para la limitación del escape.
- **C-06 Privacidad:** sin base de datos, sin almacenamiento ni historial; sin logging de contenido (no hay
  logger en `app/`; solo prints del script de chequeo sin secretos); aviso de privacidad visible en el
  formulario (`MessageAnalyzer.jsx`, línea 112) indicando que el texto se envía al proveedor y no se guarda.
- **C-07 Superficie de red:** solo dos rutas de negocio (`GET /api/health`, `POST /api/analyze/message`);
  sin endpoints que acepten URL (no hay SSRF en Etapa 3); `httpx.Client` con `follow_redirects=False`,
  base URL obligatoriamente HTTPS sin credenciales (`_read_base_url`) y timeout propio.
- **C-08 Pruebas automatizadas:** 26 tests backend + 6 tests frontend ejecutados en esta auditoría:
  **32/32 OK**.

## 10. Cobertura, limitaciones y observaciones

**Cobertura:** código fuente completo de `app/backend/app` y `app/frontend/src`, configuración, dependencias,
pruebas y documentación del dossier/preanálisis. No se revisó el contenido de `app/.env` (correcto) ni
dependencias de terceros más allá de sus versiones instaladas.

**Posibles falsos negativos:**
- H-03 podría no ser explotable si el modelo ignora variantes del delimitador (NV-03); el control sigue
  siendo incompleto.
- H-01/H-04/H-05 podrían estar mitigados en el despliegue final por controles de plataforma (NV-02) no
  visibles desde el repositorio.
- No se ejecutaron pruebas de carga ni fuzzing de JSON malformado más allá de los casos de TEST-07.

**Observaciones adicionales (sin hallazgo H-XX):**
- **O-01:** no hay pipeline CI que ejecute las pruebas en cada commit (`.github/workflows` ausente);
  responsabilidad de Purple Team (NV-06).
- **O-02:** no hay configuración CORS en el backend (restringido por defecto); coherente con el plan de
  mismo origen (Vercel Services), pero debe revisarse si se separan frontend y API (R-08).
- **O-03:** el contrato `ErrorResponse` del preanálisis 7.2 (códigos 413/429 con `error.code`) no está
  implementado: FastAPI devuelve `detail` y el 429 solo llega reenviado del proveedor. TEST-07 está alineado
  a 422 en el código actual; conviene unificar contrato antes de Etapa 8.
- **O-04:** `app_env` se lee pero no tiene ningún efecto (relacionado con H-02 y H-06).
- **O-05:** el frontend valida longitud con `maxLength` y `canSubmit`, pero la autoridad es el backend
  (correcto); el mapeo de errores del frontend ignora el campo `detail` del backend (no refleja contenido,
  correcto desde seguridad).
## 11. Prioridades para Yellow Team y pruebas propuestas

### Prioridades de remediación

| Prioridad | Hallazgos | Accion |
|---|---|---|
| **P1 - antes del despliegue público (Etapa 8)** | H-02, H-01, H-03 | H-02: hacer efectivo `SERVICE_ENABLED` (503 estático sin llamar al proveedor). H-01: límite de frecuencia en aplicación o control de plataforma verificado por Blue. H-03: normalización agresiva del token del delimitador o delimitador aleatorio por petición. |
| **P2 - siguiente iteracion de endurecimiento** | H-04, H-05, H-06 | Límite de cuerpo con 413; cota de concurrencia saliente y timeout de producción; docs de API desactivados en `APP_ENV=production` (requiere hacer efectivo `app_env`). |
| **P3 - mantenimiento y proceso** | H-07, O-01, O-03 | Fijar pydantic/starlette o lockfile; pipeline CI con las 32 pruebas (Purple); unificar contrato de errores con el preanálisis 7.2. |

### Trazabilidad propuesta (Plantilla 04)

| Hallazgo | CWE | Riesgo asociado | Correccion Yellow | Control Blue | Prueba Purple |
|---|---|---|---|---|---|
| H-01 | CWE-770 | R-05 | Rate limit en aplicación | WAF/rate limit Vercel (verificar) | TEST-24 |
| H-02 | CWE-693 | R-05 | Aplicar `SERVICE_ENABLED` | Procedimiento de apagado | TEST-23 |
| H-03 | CWE-74 | R-01 | Escape/normalización robusta | N/A | TEST-25 (+ TEST-08 existente) |
| H-04 | CWE-400 | R-05 | Middleware de límite de cuerpo | Límite de plataforma (verificar) | TEST-26 |
| H-05 | CWE-400 | R-05 | Cota de concurrencia saliente | Límite de conexiones (verificar) | TEST-28 |
| H-06 | CWE-200 | R-08/R-09 | Docs solo en desarrollo | N/A | TEST-27 |
| H-07 | sin CWE | supply chain | Fijar dependencias | Escaneo en CI | TEST-29 |

### Pruebas de validación posterior propuestas (diseñadas, no ejecutadas)

- **TEST-23:** con `SERVICE_ENABLED=false`, `POST /api/analyze/message` devuelve 503 con mensaje estático
  y `request_analysis` no se invoca.
- **TEST-24:** superado el umbral de peticiones configurado, el endpoint devuelve 429 sin llamar al
  proveedor; por debajo del umbral, 200.
- **TEST-25:** el texto que contenga cualquier variante del delimitador (espacio, salto, tabulación, case)
  no conserva ninguna forma interpretable de la etiqueta en el mensaje enviado al proveedor (verificar con
  transporte simulado, como el test de breakout existente).
- **TEST-26:** cuerpo por encima del límite configurado -> 413 estático; cuerpo valido por debajo -> 200.
- **TEST-27:** con `APP_ENV=production`, `GET /docs`, `/redoc` y `/openapi.json` devuelven 404.
- **TEST-28:** la concurrencia de llamadas salientes no supera la cota configurada (semáforo verificado
  con transporte simulado, sin estrés real).
- **TEST-29:** `requirements.txt` (o lockfile) fija todas las dependencias de primer nivel incluidas las
  transitivas críticas.

## 12. Dictamen

### **APTO CON OBSERVACIONES**

**Justificación:** no se han detectado vulnerabilidades críticas ni altas demostradas en la Etapa 3. Los
controles centrales de la etapa (validación de entrada, validación estricta de la salida del modelo,
separación dato/instrucción en su forma canónica, manejo de errores sin fugas, sin persistencia ni logging
de contenido, sin secretos versionados ni en el bundle, sin superficie XSS, pruebas automatizadas en verde
32/32) están implementados y verificados. Los 7 hallazgos son mejoras pendientes de gravedad media hacia
abajo; **ninguno impide continuar con el desarrollo de las etapas siguientes**.

**Condiciones para el cierre:**
- **H-01, H-02 y H-03 deben estar corregidos (o sus controles externos verificados por Blue Team con
  evidencia) antes del despliegue público (Etapa 8).**
- H-04, H-05 y H-06 deben abordarse antes o durante la Etapa 8; H-07 y las observaciones de proceso pueden
  tratarse como mantenimiento.
- Los aspectos no verificables de la sección 8 quedan registrados como pendientes; si NV-01 (informe de
  implementación) se aporta, la verificación de la sección 5 deberá completarse.

**Estado de salida (Plantilla 01, apartado 6):** listo para transferencia a Yellow Team con prioridades
P1/P2/P3; pendiente de verificación independiente de AppSec tras la remediación, y de los controles de Blue
Team para los puntos NV-02/NV-04.

---

*Fin del informe. Generado por Red Team / AppSec el 21-12-2026 sobre `main @ 0ba114d`. No se ha modificado
ningún archivo de la aplicación; este documento es el único entregable nuevo.*
