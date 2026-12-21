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
- **Lenguaje y versión:** Python 3.13 (`.python-version`), JavaScript/JSX (React 19.3.1, Vite 8.4.5).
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
## 5. Verificacion de las afirmaciones del informe de Yellow Team

| Afirmacion (resumida) | Verificacion | Resultado |
|---|---|---|
| Pruebas automatizadas creadas y en verde | Ejecutadas E-1 y E-2 | **Confirmado** (32/32) |
| El contenido del usuario no se registra ni persiste | Inspeccion de `app/` (sin logger, sin BD, sin almacen) | **Confirmado** |
| Sin secretos en codigo, entorno versionado ni bundle | E-9 + `repr=False` + tests | **Confirmado** |
| Errores controlados sin fuga de detalles internos | E-7 + test `test_service_errors_are_controlled...` | **Confirmado** |
| Prompt injection tratado como dato (delimitador + escape) | E-5 + `test_user_cannot_break_out...` | **Parcial** -> H-03 (solo la forma exacta) |
| Respuesta del modelo validada estricta (enums, longitudes, `extra=forbid`, truncado) | Inspeccion `analysis.py` + tests | **Confirmado** |
| `SERVICE_ENABLED` como control de uso (R-05 del preanalisis) | E-3 y E-10 | **No confirmado** -> H-02 |
| Limite de frecuencia en plataforma (R-05) | Sin evidencia en el repositorio | **Pendiente de verificar** (Blue Team, NV-02) |
| Contrato de errores `ErrorResponse` con codigos 413/429 (preanalisis 7.2) | Inspeccion de `analysis.py` | **No implementado** (observacion O-03, seccion 10) |

## 6. Hallazgos (ordenados por gravedad)

### H-01 - Ausencia de limitacion de frecuencia y de limites de uso a nivel de aplicacion - CWE-770

- **Estado:** abierto . **Gravedad:** **media** (escala a **alta** si el despliegue publico no cuenta con
  un control de plataforma verificado) . **Confianza:** confirmado.
- **Componente y ubicacion:** `app/backend/app/api/analysis.py` (handler `analyze_message`, lineas 14-83);
  `app/backend/app/main.py` (sin middleware de limites, lineas 13-19). Version: `main @ 0ba114d`.
- **Flujo Source -> Sink:** cliente arbitrario -> FastAPI (publico, sin autenticacion por diseno) ->
  `cohere_service.request_analysis` -> LiteLLM/Cohere (consumo de cuota y saldo reales).
- **Evidencia tecnica:** no existe ningun throttling, contador, cuota ni cota de concurrencia en el codigo
  (grep en `app/backend/app`: sin rate limiter, sin `slowapi`, sin semaforo). El unico `429` producido por
  la aplicacion es el reenvio del `429` del proveedor (`analysis.py`, lineas 28-35). **Sonda E-4:** 20
  peticiones consecutivas -> 20 respuestas `200` y 20 llamadas al servicio simulado.
- **Fallo observado:** cualquier cliente puede invocar el endpoint de forma ilimitada; cada invocacion
  dispara una llamada de pago al proveedor.
- **Impacto tecnico y operativo:** agotamiento de cuota/saldo (impacto economico directo), degradacion o
  indisponibilidad del analisis para el resto de usuarios y potenciacion de H-05. Es la materializacion
  pendiente del riesgo R-05 del preanalisis (Etapa 0).
- **Condiciones de explotacion:** acceso de red al endpoint; sin credenciales requeridas (diseno publico
  "sin registro"); no se ha verificado ningun control de plataforma (WAF/rate limit de Vercel), ver NV-02.
- **CWE:** **CWE-770 - "Allocation of Resources Without Limits or Throttling"**: el software no establece
  una tasa, cuota o limite para un recurso costoso (llamada al LLM) cuya asignacion es controlable por el
  usuario. Justificacion directa; sin CVE/CVSS aplicable (debilidad de diseno, no vulnerabilidad publica).
- **Caso minimo de reproduccion segura** (local, mock, sin red):

```text
20 peticiones -> client.post("/api/analyze/message", json={"text": f"prueba {i}"})
Salida observada: codigos = [200] x20 | request_analysis.call_count = 20
```

- **Resultado actual:** todas las peticiones se aceptan y consumen servicio.
- **Resultado seguro esperado:** tras un umbral configurado, `429` con mensaje controlado (sin consumir
  llamada al proveedor); de preferencia tambien cota de concurrencia saliente.
- **Limitaciones y controles externos pendientes:** el rate limiting en plataforma (R-05) corresponde a
  Blue Team y esta sin verificar (NV-02); si existe y esta verificado, la gravedad baja a "baja" como
  control delegado.
- **Recomendacion:** implementar limite de frecuencia en la aplicacion (p. ej. ventana deslizante por IP
  con almacen en memoria/Redis) y/o verificar el control de plataforma antes de publicar; acotar la
  concurrencia hacia el proveedor (relacionado con H-05).
- **Prueba de validacion posterior:** `TEST-24` (seccion 11).

### H-02 - `SERVICE_ENABLED` no desactiva el servicio: control declarado pero inefectivo - CWE-693

- **Estado:** abierto . **Gravedad:** **media** . **Confianza:** confirmado.
- **Componente y ubicacion:** lectura en `app/backend/app/core/config.py:154`
  (`service_enabled=_read_bool("SERVICE_ENABLED", True)`); **ningun uso** en `app/main.py`,
  `app/api/analysis.py` ni `app/services/*` (grep E-10: solo `config.py`, tests y `scripts/check_cohere.py`).
- **Flujo Source -> Sink:** variable de entorno -> `Settings.service_enabled` -> *ningun punto de control*
  -> endpoint sigue operativo.
- **Evidencia tecnica:**
  - Grep `service_enabled|app_env` en `app/**/*.py`: sin consumidores en la ruta de la peticion.
  - **Sonda E-3:** con `SERVICE_ENABLED=false` recargado en `load_settings()`, el
    `POST /api/analyze/message` devuelve `200` y `request_analysis` **si** se invoca.
- **Fallo observado:** un operador que define `SERVICE_ENABLED=false` (p. ej. durante un incidente o
  mantenimiento) asume que el servicio queda desactivado; sigue aceptando y procesando peticiones.
- **Impacto tecnico y operativo:** control de contencion inexistente (falsa sensacion de apagado),
  imposibilidad tecnica de desactivar el endpoint en produccion sin desplegar codigo; la mitigacion R-05
  ("flag de servicio `SERVICE_ENABLED`") queda sin materializar.
- **Condiciones de explotacion:** acceso legitimo al endpoint; no requiere privilegios. El fallo es
  determinista (no depende del modelo ni de la red).
- **CWE:** **CWE-693 - "Protection Mechanism Failure"**: existe un mecanismo de proteccion configurado que
  no llega a ejecutarse en ninguna ruta. Alternativa razonable: CWE-670 ("Always-Incorrect Control Flow
  Implementation"). Sin CVE/CVSS aplicable.
- **Caso minimo de reproduccion segura** (local, mock):

```text
SERVICE_ENABLED=false -> cfg.load_settings() -> service_enabled=False
con patch(request_analysis): client.post("/api/analyze/message", json={"text": "Mensaje de prueba"})
Salida observada: HTTP 200 | request_analysis llamado: True
```

- **Resultado actual:** endpoint operativo con la bandera en `false`.
- **Resultado seguro esperado:** `503` con mensaje estatico (servicio desactivado) sin llamar al proveedor.
- **Limitaciones:** ninguno relevante; confirmado por inspeccion y ejecucion local.
- **Recomendacion:** aplicar la bandera en un unico punto de control (middleware o inicio del handler) que
  devuelva 503 estatico; anadir prueba de regresion. Aprovechar para revisar tambien `app_env` (hoy sin
  efecto, relacionado con H-06).
- **Prueba de validacion posterior:** `TEST-23` (seccion 11).
### H-03 - Neutralizacion incompleta del delimitador de contenido no confiable - CWE-74

- **Estado:** abierto . **Gravedad:** **media** . **Confianza:** **confirmado** el fallo de neutralizacion;
  la **explotacion es potencial** (depende de como interprete el modelo las variantes; no verificable sin
  llamar al proveedor, ver NV-03).
- **Componente y ubicacion:** `app/backend/app/services/cohere_service.py` - `UNTRUSTED_TAG_PATTERN`
  (lineas 210-212) y `_escape_untrusted_tags` (lineas 215-225), usados en `request_analysis` (linea 246).
- **Flujo Source -> Sink:** texto del usuario -> normalizacion (`schemas/message.py`) -> *escape exacto del
  delimitador* -> mensaje `user` construido con `<contenido_no_confiable>...</contenido_no_confiable>` ->
  LiteLLM/Cohere -> interpretacion del modelo -> respuesta validada estructuralmente (no semanticamente).
- **Evidencia tecnica (Sonda E-5):** el regex `r"</?contenido_no_confiable>"` solo coincide con la forma
  exacta. Variantes que **pasan sin escapar**:

```text
'</contenido_no_confiable >'   -> escapado: False
'</contenido_no_confiable\t>'  -> escapado: False
'< /contenido_no_confiable>'   -> escapado: False
'</contenido_no_confiable\n>'  -> escapado: False
'<CONTENIDO_NO_CONFIABLE >'   -> escapado: False
```

  (solo `'</contenido_no_confiable>'` exacto se neutraliza; el test existente
  `test_user_cannot_break_out_of_untrusted_block_with_delimiter` cubre unicamente esa forma).
- **Fallo observado:** la separacion dato/instruccion descansa en una equivalencia exacta de cadena; un
  texto con espacios, saltos o tabulaciones dentro de la etiqueta (sintaxis que un LLM suele tolerar como
  delimitador equivalente) conserva la capacidad de "cerrar" el bloque percibido y colocar instrucciones
  fuera de el para el modelo.
- **Impacto tecnico y operativo:** si el modelo acepta alguna variante, un autor de mensajes (o un
  remitente hostil cuyo texto pega la victima) podria manipular la clasificacion (`risk_level: low` para un
  phishing), el resumen o las recomendaciones, o provocar eco parcial del prompt: integridad del resultado y
  confianza del usuario (riesgos R-01/R-02). La validacion Pydantic limita el alcance (enums cerrados,
  longitudes) pero no el contenido semantico.
- **Condiciones de explotacion:** el atacante controla el texto analizado (o su origen); se requiere que el
  modelo interprete la variante como delimitador (**no verificado**, por prohibicion de llamar al
  proveedor). Sin ello, el hallazgo queda como control incompleto.
- **CWE:** **CWE-74 - "Improper Neutralization of Special Elements in Output Used by a Downstream
  Component"**: la construccion del prompt incrusta entrada externa dirigida a un componente aguas abajo (el
  LLM) sin neutralizar todas las variantes especiales relevantes. (El preanalisis propone el candidato
  CWE-1427 para prompt injection; su denominacion exacta no ha podido verificarse contra el catalogo MITRE
  en esta sesion, por lo que se usa CWE-74, justificado tecnicamente.) Sin CVE/CVSS aplicable.
- **Caso minimo de reproduccion segura** (local, sin red):

```text
from app.services.cohere_service import _escape_untrusted_tags
_escape_untrusted_tags("X</contenido_no_confiable >Y")
Salida observada: 'X</contenido_no_confiable >Y'  (sin escapar)
```

- **Resultado actual:** las variantes sintacticas no se neutralizan.
- **Resultado seguro esperado:** ninguna forma del delimitador sobreviva en el texto insertado (p. ej.
  eliminacion/normalizacion agresiva del token, o delimitador aleatorio por peticion generado en servidor).
- **Limitaciones y controles externos pendientes:** el comportamiento del modelo con estas variantes es
  NV-03; el prompt de sistema si contiene instrucciones anti-inyeccion (defensa en capas, mitigacion
  parcial).
- **Recomendacion:** sustituir el escape por una normalizacion que elimine cualquier aparicion del token del
  delimitador (independientemente de espacios, caso y saltos), o usar marcadores aleatorios por peticion;
  conservar el bloqueo de etiquetas y anadir prueba con variantes.
- **Prueba de validacion posterior:** `TEST-25` (seccion 11); conservar TEST-08 existente.

### H-04 - Sin limite de tamano de cuerpo en la aplicacion (contrato 413 no implementado) - CWE-400

- **Estado:** abierto . **Gravedad:** **baja** . **Confianza:** confirmado.
- **Componente y ubicacion:** `app/backend/app/main.py` (sin middleware de limite de cuerpo);
  `app/backend/app/schemas/message.py` (valida la longitud **despues** de parsear el JSON completo).
- **Evidencia tecnica (Sonda E-6):** un cuerpo JSON de ~5 MB (con `text` de 5.000.001 caracteres) produce
  `422` con `detail[0].type = value_error`: el cuerpo se lee y se parsea integramente antes de la
  validacion; **no existe ruta `413`**. El preanalisis Etapa 0 (7.2) preveia el codigo `PAYLOAD_TOO_LARGE`
  (413) en `ErrorResponse`.
- **Fallo observado:** no hay cota de tamano de peticion en la aplicacion; el rechazo llega tarde (tras
  consumo de memoria/CPU) y con un codigo distinto al contrato.
- **Impacto tecnico y operativo:** consumo de memoria/parseo innecesario con cuerpos grandes (posible
  degradacion); incumplimiento del contrato de error propuesto en Etapa 0. En Vercel el limite de
  plataforma (4,5 MB) acota el caso extremo, pero esta sin verificar (NV-02).
- **Condiciones de explotacion:** envio de cuerpos grandes al endpoint; sin autenticacion. Riesgo real
  dependiente de la plataforma de despliegue.
- **CWE:** **CWE-400 - "Uncontrolled Resource Consumption"**: el software acepta entradas de tamano
  ilimitado antes de aplicar limites de recursos. Sin CVE/CVSS aplicable.
- **Caso minimo de reproduccion segura** (local, mock):

```text
client.post("/api/analyze/message", json={"text": "a"*5_000_001})
Salida observada: HTTP 422 (value_error) - sin HTTP 413
```

- **Resultado actual / esperado:** 422 tardio frente a rechazo temprano `413` con `Content-Length`
  excesivo.
- **Limitaciones:** no se midio el consumo real de memoria (sin estres); el hallazgo es de ausencia de
  control, confirmado por inspeccion y ejecucion.
- **Recomendacion:** middleware de limite de cuerpo (p. ej. 64 KB a 1 MB para texto) que devuelva 413
  estatico; actualizar el contrato de errores.
- **Prueba de validacion posterior:** `TEST-26` (seccion 11).
### H-05 - Concurrencia sin cota: hilos de worker bloqueados hasta 30 s por peticion - CWE-400

- **Estado:** abierto . **Gravedad:** **baja** . **Confianza:** hipotesis reproducible por analisis
  estatico (**no ejecutada**: las pruebas de estres estan prohibidas por el encargo).
- **Componente y ubicacion:** `app/backend/app/api/analysis.py:19` (handler `def` sincrono, se ejecuta en
  el threadpool por defecto de Starlette/anyio, ~40 hilos);
  `app/backend/app/services/cohere_service.py:77` (timeout del cliente configurable hasta 120 s; por
  defecto 30 s) sin cota de llamadas concurrentes.
- **Evidencia tecnica:** endpoint sincrono con llamada bloqueante de hasta `cohere_timeout_seconds`; no hay
  semaforo, pool ni limite de concurrencia saliente en el codigo (grep). Con H-01 (sin rate limit), ~40
  peticiones simultaneas lentas pueden agotar el pool de workers.
- **Impacto:** indisponibilidad temporal del servicio (rechazo o colas de nuevas peticiones), denegacion de
  servicio de baja sofisticacion.
- **Condiciones de explotacion:** capacidad de mantener concurrencia sostenida contra el endpoint; agravado
  si el proveedor responde lento (timeout alto). No probado en esta auditoria.
- **CWE:** **CWE-400 - "Uncontrolled Resource Consumption"** (consumo de hilos de ejecucion sin cota).
  Sin CVE/CVSS aplicable.
- **Caso minimo de reproduccion segura:** *no ejecutado* (pruebas de agotamiento prohibidas).
  Comprobacion estatica: `analysis.py` usa `def` (no `async def`) y no existe control de concurrencia en
  `app/`.
- **Resultado seguro esperado:** cota de peticiones concurrentes al proveedor y rechazo controlado
  (`429`/`503`) al superarla.
- **Limitaciones:** sin evidencia dinamica; marcado explicitamente como hipotesis.
- **Recomendacion:** semaforo asincrono o limite de workers para llamadas salientes, combinado con H-01;
  valorar timeout mas corto en produccion.
- **Prueba de validacion posterior:** `TEST-28` (seccion 11), prueba de contrato con cota, sin estres real.

### H-06 - Documentacion OpenAPI expuesta en cualquier entorno - CWE-200

- **Estado:** abierto . **Gravedad:** **informativa** . **Confianza:** confirmado.
- **Componente y ubicacion:** `app/backend/app/main.py:13-17` (`FastAPI(...)` sin desactivar `docs_url`,
  `redoc_url` ni `openapi_url`); `app_env` se lee (`config.py:153`) pero no se usa.
- **Evidencia tecnica (Sonda E-8):** `GET /docs` -> 200, `GET /redoc` -> 200, `GET /openapi.json` -> 200
  independientemente del valor de `APP_ENV`.
- **Impacto:** enumeracion de la superficie de API por parte de atacantes; no se exponen secretos ni datos
  (verificado). Riesgo bajo en si mismo, util como soporte de otros ataques.
- **Condiciones de explotacion:** acceso HTTP al endpoint de documentacion en el despliegue final.
- **CWE:** **CWE-200 - "Exposure of Sensitive Information to an Unauthorized Actor"** (informacion de
  esquema/estructura). Sin CVE/CVSS aplicable.
- **Reproduccion segura:** `GET /docs` contra el servidor local (Sonda F).
- **Recomendacion:** desactivar docs/redoc/openapi cuando `APP_ENV=production` (requiere antes hacer
  efectivo `app_env`, ver H-02).
- **Prueba de validacion posterior:** `TEST-27` (seccion 11).

### H-07 - Dependencias transitivas criticas sin fijar en `requirements.txt` - informativa

- **Estado:** abierto . **Gravedad:** **informativa** . **Confianza:** confirmado.
- **Componente y ubicacion:** `app/backend/requirements.txt` (fija `fastapi==0.135.2`, `uvicorn==0.41.0`,
  `httpx==0.29.0`; **no** fija `pydantic` ni `starlette`, instalados como 2.14.4 y 1.11.2).
- **Evidencia tecnica:** lectura de `requirements.txt` + `importlib.metadata` sobre el `.venv`.
- **Impacto:** deriva entre entornos y posibilidad de incorporar versiones distintas sin revision
  (reproducibilidad/supply chain). **No es una vulnerabilidad per se**; no se encontro ninguna dependencia
  comprometida (no se consultaron asesorias de CVEs, ver NV-05).
- **CWE:** sin CWE justificable de forma estricta (no hay debilidad de codigo concreta); se documenta como
  deuda de configuracion.
- **Recomendacion:** fijar las transitivas de primer nivel (pydantic, starlette) o usar lockfile
  (`pip-compile`/`uv`) y escaneo de dependencias en CI.
- **Prueba de validacion posterior:** `TEST-29` (seccion 11).

## 7. Riesgos potenciales no demostrados (no constituyen vulnerabilidades confirmadas)

- **RP-01 - Manipulacion semantica del modelo por prompt injection.** El prompt de sistema contiene
  instrucciones anti-inyeccion y el contenido va delimitado, pero el modelo puede seguir influido por el
  texto (p. ej. clasificar como `low` un phishing). Mitigacion actual: temperatura 0.2, `max_tokens`
  acotado, enums cerrados y validacion estricta (limita el alcance, no la semantica). **No demostrado:**
  prohibido llamar al proveedor (NV-03). Candidato CWE-1426/1427 del preanálisis, sin verificar.
- **RP-02 - Eco del prompt del sistema en la salida.** El contrato valida estructura y longitudes, no
  contenido: si el modelo repitiera fragmentos del prompt, se mostrarian al usuario dentro de los campos
  validados. **No demostrado.** Mitigacion sugerida: barrido simple de marcadores del prompt en la salida.
- **RP-03 - Respuesta del proveedor de tamano ilimitado.** `httpx` se configura con timeout pero sin cap
  de tamano de respuesta; un proxy LiteLLM comprometido o defectuoso podria devolver un cuerpo muy grande.
  Depende de un componente interno de confianza; **no demostrado.**

## 8. Aspectos no verificables en esta auditoria

- **NV-01 - Informe de implementacion de Yellow Team no localizado.** Se buscaron informes en `docs/`,
  `prompts/` y el arbol completo (`*informe*`, "Etapa 3"); solo existen el dossier, el preanalisis Etapa 0 y
  documentacion auxiliar. Las afirmaciones del informe no pudieron contrastarse textualmente: la seccion 5
  verifica lo que queda plasmado en codigo y pruebas. **Pendiente:** si el informe existe fuera del
  repositorio, adjuntarlo para completar la verificacion.
- **NV-02 - Controles de plataforma.** Rate limiting/WAF de Vercel, limite de cuerpo de 4,5 MB, cabeceras
  de seguridad (CSP, HSTS, X-Content-Type-Options) y mismo origen frontend/API: dependen de plan y
  configuracion reales; **no verificados**. Corresponde a Blue Team (Etapa 8).
- **NV-03 - Comportamiento real del modelo `command-a-03-2025`** ante inyeccion y ante las variantes de
  delimitador de H-03: **no verificado** por prohibicion explicita de llamar a Cohere/LiteLLM.
- **NV-04 - Tratamiento de datos del proveedor** (R-07): condiciones, CPD y retencion de LiteLLM/Cohere:
  sin verificar (requiere documentacion contractual del usuario).
- **NV-05 - Vulnerabilidades conocidas (CVE) de dependencias instaladas:** sin acceso a asesorias oficiales
  en esta sesion y sin instalacion de herramientas de escaneo.
- **NV-06 - Automatizacion en CI:** no existe workflow de CI (`.github/workflows` ausente); las 32
  pruebas se ejecutaron a manualmente en local. La automatizacion de regresion corresponde a Purple Team.
## 9. Controles verificados con resultado positivo

- **C-01 Secretos:** `.env` no esta trackeado (`git ls-files` solo muestra `.env.example`); `.gitignore`
  raiz y `app/` cubren `.env` y `.env.*`; `litellm_api_key` usa `field(repr=False)` (test
  `test_secret_is_hidden_from_settings_repr` OK); `scripts/check_cohere.py` no imprime claves ni cabeceras;
  grep negativo de claves en `frontend/dist` (bundle limpio).
- **C-02 XSS en frontend:** sin `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `document.write` ni
  `new Function` (grep); todo el resultado se renderiza como texto en JSX (React escapa por defecto);
  `risk_level` se valida contra lista blanca antes de usarse en clases CSS. Test de escape del frontend OK
  (6/6), incluido `<script>alert("x")</script>`.
- **C-03 Manejo de errores sin fugas:** mensajes estaticos por codigo de error en `analysis.py`; los
  errores del proveedor se traducen sin cuerpo ni detalle (`_translate_error`); **Sonda E-7:** excepcion
  inesperada -> `500 Internal Server Error` sin detalle; test de no-fuga de `DETALLE-INTERNO-SENSIBLE` OK.
- **C-04 Validacion de entrada:** Pydantic estricto (`extra="forbid"`), limite 5000 tras normalizacion,
  eliminacion de caracteres de control salvo `\n`/`\t`, rechazo de vacio y de tipos no texto; TEST-07 OK
  (7 casos invalidos -> 422 sin llamar al servicio).
- **C-05 Separacion dato/instruccion y salida del modelo:** delimitador `<contenido_no_confiable>`,
  escape de la forma exacta del token (test de breakout OK), `content_type` fijado por backend aunque el
  modelo devuelva otro, validacion estricta de la respuesta (enums cerrados, listas acotadas, `extra=forbid`,
  rechazo de truncado por `finish_reason=length` y de JSON no valido), sin `response_format` confiando solo
  en el esquema. Ver H-03 para la limitacion del escape.
- **C-06 Privacidad:** sin base de datos, sin almacenamiento ni historial; sin logging de contenido (no hay
  logger en `app/`; solo prints del script de chequeo sin secretos); aviso de privacidad visible en el
  formulario (`MessageAnalyzer.jsx`, linea 112) indicando que el texto se envia al proveedor y no se guarda.
- **C-07 Superficie de red:** solo dos rutas de negocio (`GET /api/health`, `POST /api/analyze/message`);
  sin endpoints que acepten URL (no hay SSRF en Etapa 3); `httpx.Client` con `follow_redirects=False`,
  base URL obligatoriamente HTTPS sin credenciales (`_read_base_url`) y timeout propio.
- **C-08 Pruebas automatizadas:** 26 tests backend + 6 tests frontend ejecutados en esta auditoria:
  **32/32 OK**.

## 10. Cobertura, limitaciones y observaciones

**Cobertura:** codigo fuente completo de `app/backend/app` y `app/frontend/src`, configuracion, dependencias,
pruebas y documentacion del dossier/preanalisis. No se reviso el contenido de `app/.env` (correcto) ni
dependencias de terceros mas alla de sus versiones instaladas.

**Posibles falsos negativos:**
- H-03 podria no ser explotable si el modelo ignora variantes del delimitador (NV-03); el control sigue
  siendo incompleto.
- H-01/H-04/H-05 podrian estar mitigados en el despliegue final por controles de plataforma (NV-02) no
  visibles desde el repositorio.
- No se ejecutaron pruebas de carga ni fuzzing de JSON malformado mas alla de los casos de TEST-07.

**Observaciones adicionales (sin hallazgo H-XX):**
- **O-01:** no hay pipeline CI que ejecute las pruebas en cada commit (`.github/workflows` ausente);
  responsabilidad de Purple Team (NV-06).
- **O-02:** no hay configuracion CORS en el backend (restringido por defecto); coherente con el plan de
  mismo origen (Vercel Services), pero debe revisarse si se separan frontend y API (R-08).
- **O-03:** el contrato `ErrorResponse` del preanalisis 7.2 (codigos 413/429 con `error.code`) no esta
  implementado: FastAPI devuelve `detail` y el 429 solo llega reenviado del proveedor. TEST-07 esta alineado
  a 422 en el codigo actual; conviene unificar contrato antes de Etapa 8.
- **O-04:** `app_env` se lee pero no tiene ningun efecto (relacionado con H-02 y H-06).
- **O-05:** el frontend valida longitud con `maxLength` y `canSubmit`, pero la autoridad es el backend
  (correcto); el mapeo de errores del frontend ignora el campo `detail` del backend (no refleja contenido,
  correcto desde seguridad).
## 11. Prioridades para Yellow Team y pruebas propuestas

### Prioridades de remediacion

| Prioridad | Hallazgos | Accion |
|---|---|---|
| **P1 - antes del despliegue publico (Etapa 8)** | H-02, H-01, H-03 | H-02: hacer efectivo `SERVICE_ENABLED` (503 estatico sin llamar al proveedor). H-01: limite de frecuencia en aplicacion o control de plataforma verificado por Blue. H-03: normalizacion agresiva del token del delimitador o delimitador aleatorio por peticion. |
| **P2 - siguiente iteracion de endurecimiento** | H-04, H-05, H-06 | Limite de cuerpo con 413; cota de concurrencia saliente y timeout de produccion; docs de API desactivados en `APP_ENV=production` (requiere hacer efectivo `app_env`). |
| **P3 - mantenimiento y proceso** | H-07, O-01, O-03 | Fijar pydantic/starlette o lockfile; pipeline CI con las 32 pruebas (Purple); unificar contrato de errores con el preanalisis 7.2. |

### Trazabilidad propuesta (Plantilla 04)

| Hallazgo | CWE | Riesgo asociado | Correccion Yellow | Control Blue | Prueba Purple |
|---|---|---|---|---|---|
| H-01 | CWE-770 | R-05 | Rate limit en aplicacion | WAF/rate limit Vercel (verificar) | TEST-24 |
| H-02 | CWE-693 | R-05 | Aplicar `SERVICE_ENABLED` | Procedimiento de apagado | TEST-23 |
| H-03 | CWE-74 | R-01 | Escape/normalizacion robusta | N/A | TEST-25 (+ TEST-08 existente) |
| H-04 | CWE-400 | R-05 | Middleware de limite de cuerpo | Limite de plataforma (verificar) | TEST-26 |
| H-05 | CWE-400 | R-05 | Cota de concurrencia saliente | Limite de conexiones (verificar) | TEST-28 |
| H-06 | CWE-200 | R-08/R-09 | Docs solo en desarrollo | N/A | TEST-27 |
| H-07 | sin CWE | supply chain | Fijar dependencias | Escaneo en CI | TEST-29 |

### Pruebas de validacion posterior propuestas (diseñadas, no ejecutadas)

- **TEST-23:** con `SERVICE_ENABLED=false`, `POST /api/analyze/message` devuelve 503 con mensaje estatico
  y `request_analysis` no se invoca.
- **TEST-24:** superado el umbral de peticiones configurado, el endpoint devuelve 429 sin llamar al
  proveedor; por debajo del umbral, 200.
- **TEST-25:** el texto que contenga cualquier variante del delimitador (espacio, salto, tabulacion, case)
  no conserva ninguna forma interpretable de la etiqueta en el mensaje enviado al proveedor (verificar con
  transporte simulado, como el test de breakout existente).
- **TEST-26:** cuerpo por encima del limite configurado -> 413 estatico; cuerpo valido por debajo -> 200.
- **TEST-27:** con `APP_ENV=production`, `GET /docs`, `/redoc` y `/openapi.json` devuelven 404.
- **TEST-28:** la concurrencia de llamadas salientes no supera la cota configurada (semaforo verificado
  con transporte simulado, sin estrés real).
- **TEST-29:** `requirements.txt` (o lockfile) fija todas las dependencias de primer nivel incluidas las
  transitivas criticas.

## 12. Dictamen

### **APTO CON OBSERVACIONES**

**Justificacion:** no se han detectado vulnerabilidades criticas ni altas demostradas en la Etapa 3. Los
controles centrales de la etapa (validacion de entrada, validacion estricta de la salida del modelo,
separacion dato/instruccion en su forma canonica, manejo de errores sin fugas, sin persistencia ni logging
de contenido, sin secretos versionados ni en el bundle, sin superficie XSS, pruebas automatizadas en verde
32/32) estan implementados y verificados. Los 7 hallazgos son mejoras pendientes de gravedad media hacia
abajo; **ninguno impide continuar con el desarrollo de las etapas siguientes**.

**Condiciones para el cierre:**
- **H-01, H-02 y H-03 deben estar corregidos (o sus controles externos verificados por Blue Team con
  evidencia) antes del despliegue publico (Etapa 8).**
- H-04, H-05 y H-06 deben abordarse antes o durante la Etapa 8; H-07 y las observaciones de proceso pueden
  tratarse como mantenimiento.
- Los aspectos no verificables de la seccion 8 quedan registrados como pendientes; si NV-01 (informe de
  implementacion) se aporta, la verificacion de la seccion 5 debera completarse.

**Estado de salida (Plantilla 01, apartado 6):** listo para transferencia a Yellow Team con prioridades
P1/P2/P3; pendiente de verificacion independiente de AppSec tras la remediacion, y de los controles de Blue
Team para los puntos NV-02/NV-04.

---

*Fin del informe. Generado por Red Team / AppSec el 21-12-2026 sobre `main @ 0ba114d`. No se ha modificado
ningun archivo de la aplicacion; este documento es el unico entregable nuevo.*
