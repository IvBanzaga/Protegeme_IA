# Remediación Yellow Team — ProtegeMe AI, Etapa 3

> **Equipo:** Yellow Team (implementación / Secure by Design)
> **Alcance:** remediación de los hallazgos H-01 a H-07 y observación O-03 del informe
> `docs/ProtegeMe_AI/auditoria_red_team_etapa3.md`.
> **Fecha:** 22-12-2026
> **Punto de partida auditado:** `main @ 0ba114d` (Etapa 3).
> **Estado:** cambios y pruebas locales entregados a Red Team / AppSec para verificación
> independiente. No se declara la etapa cerrada desde Yellow Team.
> **Restricciones respetadas:** sin llamadas reales a Cohere/LiteLLM, sin secretos leídos
> ni impresos, sin cambios de proveedor/modelo/arquitectura, sin base de datos, sin
> almacenamiento de mensajes, sin despliegues y sin commits ni push realizados por
> Yellow Team. El informe de auditoría original no se ha modificado.

---

## 1. Resumen de cambios

Se han implementado controles de aplicación para los siete hallazgos y se ha revisado
la coherencia del contrato de errores:

- **H-01 (CWE-770):** limitador de frecuencia en memoria por cliente mediante ventana
  deslizante, configurable y con respuesta `429` estática + `Retry-After`, sin llamar
  al proveedor. Por defecto **no** se confía en `X-Forwarded-For` ni cabeceras
  equivalentes; solo se usa una cabecera si se configura expresamente.
- **H-02 (CWE-693):** `SERVICE_ENABLED=false` se aplica en un middleware central:
  `503` estático en `/api/analyze/*`, sin invocar `request_analysis`. `/api/health`
  sigue disponible para monitorización.
- **H-03 (CWE-74):** neutralización ampliada del delimitador frente a mayúsculas,
  espacios internos, tabulaciones, saltos de línea, barras opcionales y variantes de
  apertura/cierre. Se mantiene como defensa en profundidad, no como barrera única.
- **H-04 (CWE-400):** middleware ASGI de límite temprano de cuerpo (`413` estático)
  por `Content-Length` y por lectura acotada en streaming; se conserva la validación
  Pydantic de 5.000 caracteres.
- **H-05 (CWE-400):** cota configurable de llamadas simultáneas al proveedor mediante
  semáforo en memoria; `503` controlado al superar la cota y liberación garantizada
  con `try/finally` también ante excepción. El timeout del cliente no cambia.
- **H-06 (CWE-200):** `APP_ENV=production` desactiva `/docs`, `/redoc` y
  `/openapi.json`; en desarrollo permanecen disponibles.
- **H-07:** `requirements.txt` fija ahora el cierre completo de dependencias de
  `fastapi`, `uvicorn` y `httpx` con versiones exactas coincidentes con el entorno
  verificado.
- **O-03:** se mantiene el contrato de error actual `{"detail": "<texto estático>"}`
  para no romper el frontend; se añade el mapeo de `413` en el frontend y se conserva
  el de `429`/`503`.

Las 26 pruebas backend previas y las 6 pruebas frontend previas siguen pasando. Se han
añadido 16 pruebas backend nuevas (total **42/42** backend y **6/6** frontend).

---

## 2. Relación H-01 a H-07

| Hallazgo | CWE | Gravedad auditada | Solución Yellow | Prueba | Estado |
|---|---|---|---|---|---|
| H-01 | CWE-770 | Media | Rate limit en memoria por cliente, configurable, `429` sin llamar al proveedor; cabeceras de proxy no confiables por defecto | TEST-24 + pruebas de cabecera | **Corregido** (limitación por proceso documentada) |
| H-02 | CWE-693 | Media | Middleware aplica `SERVICE_ENABLED`; `503` estático sin invocar el proveedor | TEST-23 | **Corregido** |
| H-03 | CWE-74 | Media | Regex robusta del delimitador con escape de ángulos para todas las variantes | TEST-25 (+ TEST-08) | **Corregido** |
| H-04 | CWE-400 | Baja | Límite de cuerpo ASGI temprano (`413`), configurable, con soporte chunked | TEST-26 + chunked | **Corregido** |
| H-05 | CWE-400 | Baja | Semáforo de concurrencia saliente configurable con `503` controlado y liberación en `finally` | TEST-28 + liberación en excepción | **Corregido** |
| H-06 | CWE-200 | Informativa | `create_app` desactiva docs/redoc/openapi con `APP_ENV=production` | TEST-27 | **Corregido** |
| H-07 | Sin CWE | Informativa | Cierre de dependencias fijado con versiones exactas en `requirements.txt` | TEST-29 | **Corregido** |
| O-03 | Observación | — | Contrato `detail` mantenido; `413` añadido al frontend; `429`/`503` ya cubiertos | Pruebas 413/429/503 | **Parcialmente corregido** (no se adopta `error.code`) |

---

## 3. Archivos revisados y modificados

### Archivos revisados

- `docs/ProtegeMe_AI/auditoria_red_team_etapa3.md` (solo lectura; no modificado por Yellow Team)
- `app/backend/app/core/config.py`
- `app/backend/app/main.py`
- `app/backend/app/api/analysis.py`
- `app/backend/app/services/cohere_service.py`
- `app/backend/app/schemas/message.py`
- `app/backend/app/schemas/analysis.py`
- `app/backend/app/services/prompts.py`
- `app/backend/scripts/check_cohere.py` (sin ejecución)
- `app/backend/tests/test_message_analysis.py`
- `app/backend/tests/test_cohere_service.py`
- `app/backend/requirements.txt`
- `app/frontend/src/components/MessageAnalyzer.jsx`
- `app/frontend/src/components/AnalysisResult.jsx`
- Configuración y estructura del repositorio en busca de despliegue/proxy (`vercel.json`, `Procfile`, `Dockerfile`, etc.: no existen en el repositorio)

### Archivos modificados o creados

| Archivo | Tipo | Cambio |
|---|---|---|
| `app/backend/app/core/config.py` | Modificado | Nuevos parámetros de límites y `is_production`; validación del nombre de cabecera de proxy |
| `app/backend/app/core/protection.py` | **Nuevo** | Limitador de ventana deslizante, semáforos de concurrencia, resolución validada de IP de cliente y reinicio de estado para pruebas |
| `app/backend/app/core/guard.py` | **Nuevo** | Middleware ASGI: límite de cuerpo (413), `SERVICE_ENABLED` (503) y rate limit (429) |
| `app/backend/app/main.py` | Modificado | Fábrica `create_app`, desactivación de OpenAPI en producción, registro del middleware y ruta de salud |
| `app/backend/app/api/analysis.py` | Modificado | Cota de concurrencia con semáforo y `503` controlado; liberación en `finally` |
| `app/backend/app/services/cohere_service.py` | Modificado | Neutralización robusta de variantes del delimitador |
| `app/backend/requirements.txt` | Modificado | Fijadas dependencias directas y transitivas relevantes |
| `app/frontend/src/components/MessageAnalyzer.jsx` | Modificado | Mapeo de error HTTP `413` con mensaje estático en español |
| `app/backend/tests/test_message_analysis.py` | Modificado | Aislamiento de estado de límites y configuración determinista en pruebas existentes |
| `app/backend/tests/test_security_controls.py` | **Nuevo** | Pruebas TEST-23 a TEST-29 y casos adicionales de cabecera, chunked, excepciones y configuración |

No se ha modificado `app/.env` ni ningún archivo de secretos. No se ha modificado el
informe de auditoría original.

---

## 4. Solución aplicada a cada hallazgo

### H-01 — Limitación de frecuencia (CWE-770)

- **Cómo se ejecuta el backend:** el repositorio no contiene configuración de despliegue
  (`vercel.json`, `Procfile`, `Dockerfile`, configuración de proxy) ni un script de
  arranque con número de workers. El backend se ejecuta con `uvicorn` de forma local;
  el diseño asume un único proceso salvo indicación contraria de Blue Team.
- **Implementación:** `SlidingWindowRateLimiter` en `app/core/protection.py`, invocado
  por `RequestGuardMiddleware` para rutas `/api/analyze/*`.
- **Configuración (variables de entorno):**
  - `RATE_LIMIT_REQUESTS` (por defecto 10)
  - `RATE_LIMIT_WINDOW_SECONDS` (por defecto 60)
  - `RATE_LIMIT_MAX_CLIENTS` (por defecto 10 000; evita crecimiento ilimitado)
  - `RATE_LIMIT_CLIENT_IP_HEADER` (por defecto vacío: no se confía en ninguna cabecera)
- **Respuesta:** `429` con `{"detail": "..."}` estático en español y cabecera
  `Retry-After`; la petición rechazada no llega al handler ni al proveedor.
- **IP de cliente:** por defecto `scope["client"][0]`. Si se configura
  `RATE_LIMIT_CLIENT_IP_HEADER`, se valida el nombre de la cabecera, se toma la última
  entrada válida como dirección IP (`ipaddress.ip_address`) y, si no existe o no es
  válida, se usa la IP de conexión. Así una cabecera manipulada no permite eludir el
  límite por defecto.
- **Privacidad:** solo se almacenan la clave de cliente (IP) y marcas temporales
  monótonas; nunca el texto del mensaje. No hay base de datos.
- **Limitación expresa:** el contador es **en memoria y por proceso**. Con varios
  workers de `uvicorn` o varias instancias (por ejemplo Vercel Functions), cada proceso
  mantiene su propio contador y el límite efectivo se multiplica; además, detrás de un
  proxy no configurado todos los clientes compartirían la IP del proxy. Para producción
  multiinstancia se requiere un almacén compartido (Redis/Upstash) o un control de
  plataforma verificado por Blue Team; no se ha incorporado ningún servicio externo.

### H-02 — Aplicación de `SERVICE_ENABLED` (CWE-693)

- **Implementación:** `RequestGuardMiddleware` comprueba `settings.service_enabled`
  antes de atender cualquier ruta `/api/analyze/*`.
- **Comportamiento con `false`:** responde `503` con mensaje estático en español
  («El servicio de análisis está temporalmente desactivado…»), no invoca
  `request_analysis` y no incluye configuración ni secretos.
- **Salud:** `/api/health` permanece operativo para supervisión.
- **Prueba:** TEST-23 verifica el `503`, la ausencia de llamada al proveedor y que la
  respuesta no contiene `SERVICE_ENABLED` ni la clave ficticia.

### H-03 — Neutralización del delimitador (CWE-74)

- **Implementación:** `UNTRUSTED_TAG_PATTERN` pasa a:
  `<\s*/?\s*contenido[\s_-]*no[\s_-]*confiable\s*/?\s*>` con `re.IGNORECASE`.
- **Cobertura:** mayúsculas/minúsculas, espacios internos, tabulaciones, saltos de
  línea, barra de cierre opcional, variantes de apertura y cierre, separadores
  `_`, `-` o espacios.
- **Neutralización:** se escapan `<` y `>` como `&lt;`/`&gt;`, por lo que ninguna
  variante puede cerrar o reabrir el bloque `<contenido_no_confiable>`.
- **Defensa en profundidad:** se mantienen las instrucciones de sistema separadas del
  contenido no confiable, la validación estructural Pydantic y el aviso de que el
  delimitador no es una protección completa frente a prompt injection.
- **Prueba:** TEST-25 verifica con transporte simulado que ninguna variante sobrevive en
  el bloque de usuario enviado al proveedor; TEST-08 existente se conserva.

### H-04 — Límite del cuerpo HTTP (CWE-400)

- **Implementación:** middleware ASGI puro que:
  1. Rechaza con `413` estático si `Content-Length` supera el límite, sin leer el cuerpo.
  2. Si no hay `Content-Length` o el cliente usa chunked, lee por bloques y rechaza en
     cuanto se supera el límite, sin invocar la aplicación ni parsear JSON.
  3. Reproduce el cuerpo ya leído hacia FastAPI cuando está dentro del límite.
- **Configuración:** `MAX_REQUEST_BODY_BYTES` (por defecto `65536` = 64 KiB; rango
  permitido 1 KiB–10 MiB).
- **Validación de negocio:** se mantiene intacta la validación Pydantic de 5.000
  caracteres (un mensaje de 5.000 caracteres sigue siendo válido).
- **Prueba:** TEST-26 cubre cuerpo pequeño (200), cuerpo grande con `Content-Length`
  (413 sin llamar al proveedor) y cuerpo chunked sin `Content-Length` (413).

### H-05 — Control de concurrencia (CWE-400)

- **Implementación:** `threading.BoundedSemaphore` en memoria por límite configurado,
  adquirido sin bloqueo en el handler antes de `request_analysis`.
- **Configuración:** `MAX_CONCURRENT_ANALYSES` (por defecto 4).
- **Comportamiento al superar la cota:** `503` con mensaje estático en español; no se
  llama al proveedor.
- **Liberación:** `try/finally` garantiza la liberación al terminar o ante excepción.
- **Timeout:** se mantiene `COHERE_TIMEOUT_SECONDS` y el cliente HTTP sin cambios.
- **Prueba:** TEST-28 usa hilos y un mock controlado para comprobar que no se supera la
  cota, que la tercera petición recibe `503` sin llamada adicional, que las dos primeras
  terminan en `200`, que el cupo se libera después y que también se libera tras una
  excepción del servicio.

### H-06 — Documentación OpenAPI (CWE-200)

- **Implementación:** `create_app()` decide `docs_url`, `redoc_url` y `openapi_url`
  según `Settings.is_production` (`APP_ENV=production`, sin distinguir mayúsculas).
- **Producción:** las tres rutas devuelven `404`.
- **Desarrollo:** `/docs`, `/redoc` y `/openapi.json` siguen disponibles.
- **Prueba:** TEST-27 verifica ambos entornos y que `/api/health` sigue respondiendo en
  producción.

### H-07 — Dependencias reproducibles

- **Implementación:** `requirements.txt` fija con `==` las dependencias directas y todo
  el cierre transitivo de `fastapi`, `uvicorn` y `httpx` en Python 3.13, con las
  versiones instaladas y verificadas localmente:
  `annotated-doc`, `annotated-types`, `anyio`, `certifi`, `click`, `fastapi`, `h11`,
  `httpcore`, `httpx`, `idna`, `pydantic`, `pydantic_core`, `starlette`,
  `typing_extensions`, `typing-inspection`, `uvicorn`.
- **Sin cambios de versión:** no se ha actualizado ninguna versión; solo se han fijado
  las ya instaladas.
- **Prueba:** TEST-29 exige que todas las líneas estén fijadas con `==`, sin duplicados,
  que el cierre esperado esté completo y que las versiones fijadas coincidan con las
  instaladas en el entorno.

### O-03 — Contrato de errores HTTP

- Se mantiene el contrato actual `{"detail": "<mensaje estático>"}` porque el frontend
  mapea por código HTTP y no por `error.code`; cambiarlo habría requerido una
  coordinación de contrato no incluida en el alcance.
- Se añade el mapeo de `413` en `MessageAnalyzer.jsx`; `429`, `503`, `502`, `504` y
  `422` ya estaban contemplados.
- Los mensajes de `413`, `429`, `503` (servicio desactivado y concurrencia) y el `503`
  del proveedor son estáticos, en español y sin detalles internos.
- Queda pendiente decidir si se adopta el `ErrorResponse` con `error.code` del
  preanálisis 7.2 en una iteración coordinada con frontend.

---

## 5. Pruebas realizadas y resultados

### Comandos y resultados

| Comprobación | Comando | Resultado |
|---|---|---|
| Suite backend | `app/backend/.venv/Scripts/python.exe -m unittest discover -s tests -v` | **42/42 OK** (0,66 s) |
| Suite frontend | `npm test` en `app/frontend` | **6/6 OK** |
| Build producción frontend | `npm run build` en `app/frontend` | **OK** (19 módulos; 230,24 kB JS; 8,73 kB CSS) |
| Consistencia de dependencias | `.venv/Scripts/python.exe -m pip check` | **OK** (`No broken requirements found`) |
| API inseguras en frontend | búsqueda de `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, `document.write`, `new Function` | **Sin coincidencias** |
| Llamadas reales en pruebas nuevas | revisión de `test_security_controls.py` | Solo `httpx.Client` con `MockTransport`; sin red |

### Pruebas obligatorias de la remediación

| Prueba | Descripción | Resultado |
|---|---|---|
| **TEST-23** | `SERVICE_ENABLED=false`: `POST /api/analyze/message` → `503` estático y `request_analysis` no invocado | OK |
| **TEST-24** | Superado `RATE_LIMIT_REQUESTS`: `429` con `Retry-After` y sin llamada al proveedor; debajo del umbral `200` | OK |
| **TEST-25** | Variantes del delimitador (espacios, tabulaciones, saltos, mayúsculas, barras, separadores internos): ninguna etiqueta cruda sobrevive en el mensaje enviado al proveedor | OK |
| **TEST-26** | Cuerpo por encima del límite → `413` estático sin procesar; cuerpo válido por debajo → `200`; caso chunked → `413` | OK |
| **TEST-27** | `APP_ENV=production`: `/docs`, `/redoc`, `/openapi.json` → `404`; en desarrollo → `200` | OK |
| **TEST-28** | Cota de concurrencia con hilos y mock: no se supera el máximo, tercera petición `503` sin llamada, liberación tras finalizar y tras excepción | OK |
| **TEST-29** | `requirements.txt` con cierre completo fijado y coincidente con versiones instaladas | OK |

### Pruebas adicionales añadidas

- Rate limit no eludible con `X-Forwarded-For` cuando la cabecera no está configurada.
- Cabecera de proxy configurada con validación de IP y caída a la IP de conexión ante
  valores inválidos.
- Cuerpo chunked sin `Content-Length` rechazado con `413`.
- Liberación del semáforo de concurrencia ante excepción del servicio.
- Parseo y validación de los nuevos parámetros de configuración y rechazo de nombres de
  cabecera inválidos.
- Documentación OpenAPI disponible en desarrollo.

### Pruebas existentes conservadas

Las 26 pruebas backend anteriores (TEST-05, TEST-06, TEST-06b, TEST-07, TEST-08,
TEST-09, esquema, prompt, errores controlados del endpoint y del servicio con
`httpx.MockTransport`) y las 6 pruebas frontend anteriores siguen en verde.

---

## 6. Limitaciones que continúan pendientes

1. **Rate limit y concurrencia en memoria por proceso:** no se comparten entre varios
   workers o instancias. Si el despliegue final usa más de un proceso/instancia, el
   límite efectivo no será global. Se requiere Redis/Upstash u otro almacén compartido,
   o un control de plataforma verificado por Blue Team.
2. **IP detrás de proxy:** si el backend se despliega detrás de un proxy inverso, la IP
   de conexión será la del proxy. Blue Team debe verificar el comportamiento del proxy
   y configurar `RATE_LIMIT_CLIENT_IP_HEADER`; sin esa configuración, todos los clientes
   compartirían el mismo cupo (más restrictivo, pero no por cliente).
3. **Controles de plataforma no verificados (NV-02):** WAF/rate limit de Vercel, límite
   de cuerpo de plataforma, cabeceras de seguridad y mismo origen no se han podido
   verificar desde el repositorio. Corresponden a Blue Team.
4. **Comportamiento real del modelo (NV-03):** no se han hecho llamadas reales a
   Cohere/LiteLLM; no se ha verificado en vivo el efecto de las variantes del
   delimitador ni la calidad de las respuestas con el prompt actual. La neutralización
   de H-03 es defensa en profundidad, no una garantía frente a prompt injection
   semántico.
5. **Escaneo de vulnerabilidades de dependencias (NV-05) y CI (O-01):** no se ha
   ejecutado escaneo de CVEs ni existe pipeline de CI; la reproducibilidad de versiones
   está fijada, pero el escaneo y la automatización quedan para Purple/Blue Team.
6. **Contrato `ErrorResponse` (O-03):** no se ha adoptado el campo `error.code` del
   preanálisis 7.2; los errores siguen usando `detail` para no romper el frontend.
7. **Riesgos potenciales no incluidos en H-01–H-07:** no se ha añadido límite de
   tamaño a la respuesta del proveedor (RP-03) ni barrido de eco del prompt (RP-02),
   que estaban fuera del alcance autorizado de esta remediación.
8. **Estado del árbol de trabajo:** Yellow Team no ha realizado commits ni push. El
   historial muestra el commit `c13e02a` del usuario que incluye gran parte de estos
   cambios; en el árbol de trabajo queda la actualización de
   `test_security_controls.py` y una modificación previa del informe de auditoría
   (solo tildes/ortografía) ajena a esta intervención y no tocada por Yellow Team.

---

## 7. Decisiones de arquitectura que requieren autorización

1. **Almacén compartido para rate limiting y concurrencia** (Redis/Upstash u otro
   servicio) si el despliegue previsto tiene varios procesos o instancias. Implica
   incorporar un servicio externo y nuevas variables de entorno; no se ha hecho sin
   autorización.
2. **Confianza en cabecera de proxy:** configurar `RATE_LIMIT_CLIENT_IP_HEADER` solo
   después de que Blue Team confirme que el proxy sobrescribe o añade de forma fiable
   la IP del cliente. El valor por defecto es no confiar en cabeceras.
3. **Contrato de errores con `error.code`:** adoptar el `ErrorResponse` del preanálisis
   7.2 requeriría coordinar backend y frontend y actualizar pruebas; queda como
   propuesta.
4. **Endurecimiento de producción:** valorar timeout más corto de `COHERE_TIMEOUT_SECONDS`,
   límites de plataforma y cabeceras de seguridad en la fase de Blue Team (Etapa 8).
5. **CI/CD:** incorporar la ejecución automática de las 42 pruebas backend y 6 frontend
   en el pipeline corresponde a Purple Team (O-01).

---

## 8. Confirmación de ausencia de llamadas reales al proveedor

- No se ha realizado ninguna llamada real a Cohere ni a LiteLLM durante la remediación
  ni durante la ejecución de las pruebas.
- Las pruebas del endpoint usan `unittest.mock.patch` sobre
  `cohere_service.request_analysis`.
- Las pruebas de delimitador usan `httpx.MockTransport` con un cliente HTTP simulado.
- No se ha ejecutado `scripts/check_cohere.py` ni se han levantado servidores reales.
- No se han leído, impreso, copiado ni modificado secretos ni `app/.env`.
- No se han instalado dependencias nuevas ni se han actualizado versiones.

---

## 9. Estado final de cada hallazgo

| Hallazgo | Estado | Observaciones |
|---|---|---|
| H-01 | **Corregido** | Rate limit en aplicación; limitación en memoria por proceso y configuración de proxy pendiente de Blue Team para producción multiinstancia |
| H-02 | **Corregido** | `SERVICE_ENABLED` efectivo; TEST-23 en verde |
| H-03 | **Corregido** | Neutralización de variantes del delimitador; TEST-25 en verde; no sustituye a la defensa semántica del modelo |
| H-04 | **Corregido** | Límite de cuerpo ASGI temprano con 413; TEST-26 en verde |
| H-05 | **Corregido** | Semáforo de concurrencia con liberación garantizada; TEST-28 en verde |
| H-06 | **Corregido** | Docs/redoc/openapi desactivados en producción; TEST-27 en verde |
| H-07 | **Corregido** | Dependencias transitivas fijadas; TEST-29 en verde; escaneo CVE y CI pendiente de otras fases |
| O-03 | **Parcialmente corregido** | Coherencia 413/429/503 con frontend; no se adopta `error.code` |

---

## 10. Transferencia a Red Team / AppSec

Yellow Team entrega los cambios y las pruebas para **verificación independiente**. No
se sustituye la auditoría de Red Team / AppSec ni se atribuye trabajo a Blue o Purple.

**Puntos sugeridos para la revisión independiente:**

- Reproducir TEST-23 a TEST-29 y confirmar que las 42 pruebas backend y 6 frontend pasan.
- Revisar el orden y alcance del middleware (`body limit` → `SERVICE_ENABLED` →
  `rate limit` → handler → semáforo) y la ausencia de llamadas al proveedor en rechazos.
- Validar la semántica de `resolve_client_ip` según el proxy real que defina Blue Team.
- Confirmar que la documentación OpenAPI queda realmente oculta con `APP_ENV=production`
  en el entorno de despliegue.
- Verificar que `requirements.txt` cubre el cierre de dependencias sin introducir
  versiones distintas de las instaladas.
- Cuando se autoricen llamadas reales, repetir las pruebas funcionales con el modelo
  `command-a-03-2025` y las variantes de H-03 (NV-03).

Al finalizar la verificación, Red Team / AppSec decidirá el cierre de los hallazgos y
la continuidad del ciclo.
