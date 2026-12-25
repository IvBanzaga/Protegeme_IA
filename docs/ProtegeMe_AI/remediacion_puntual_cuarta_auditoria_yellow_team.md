# Remediación puntual de la cuarta auditoría Red Team — Yellow Team

**Fecha:** 24-12-2026  
**Rol:** Yellow Team (desarrollo seguro / corrección de causa raíz)  
**Estado global:** cambios locales sin commit, pendientes de verificación independiente por Red Team / AppSec

---

## 1. Identificación del trabajo y estado Git inicial (Plantilla 01 §1)

- **Proyecto / aplicación:** ProtegeMe AI.
- **Componente:** backend FastAPI de análisis de mensajes, correos electrónicos, URLs y capturas de pantalla (OCR): middleware `RequestGuardMiddleware`, endpoints `/api/analyze/*`, controles de concurrencia en memoria, integración con proveedor y pruebas backend.
- **Lenguaje y versión:** Python 3.13.8 (intérprete de `app/backend/.venv`; `.python-version` declara `3.13`).
- **Framework y versiones observadas:** FastAPI 0.135.2, Starlette 1.11.2, Uvicorn 0.41.0, httpx 0.29.0 (según el entorno auditado; no se modificaron dependencias).
- **Entorno de análisis:** local aislado mediante pruebas en proceso con `TestClient`/ASGI, `httpx.MockTransport`, OCR local y proveedor simulado; sin red externa ni llamadas reales.
- **Repositorio:** `F:\Proyectos\Protegeme_IA`.
- **Rama:** `main`.
- **Commit base auditado:** `d4fb376` (`docs(auditoría): añadir informe de la cuarta auditoría Red Team`), padre `33e772a` (`test(security): añadir pruebas de control de frecuencia y Unicode`).
- **Estado Git inicial comprobado antes de editar:** árbol de trabajo limpio (`git status --porcelain` vacío), sin cambios locales ajenos que preservar.
- **Fecha del análisis y remediación:** 24-12-2026.
- **Responsable:** Yellow Team.

No se reescribió historial ni se descartaron cambios. Los cambios de esta ronda se realizaron sobre el árbol limpio de `d4fb376` y quedan como modificaciones locales sin commit ni push.

---

## 2. Contexto, contrato y alcance autorizado (Plantilla 01 §2)

- **Función del componente:** validar y acotar entradas de análisis, aplicar controles tempranos de tamaño, servicio, frecuencia y concurrencia, extraer texto OCR localmente y enviar el contenido como dato no confiable al proveedor OpenAI-compatible configurado.
- **Entradas admitidas:**
  - `POST /api/analyze/message`: texto de mensaje.
  - `POST /api/analyze/email`: remitente, asunto, cuerpo y enlaces como texto.
  - `POST /api/analyze/url`: URL analizada solo textualmente, sin visita.
  - `POST /api/analyze/image` (y alias con barras finales canonicalizados): `multipart/form-data` con campo `image` PNG/JPEG/WebP; límites existentes de tamaño, lado máximo y píxeles.
- **Salidas esperadas:** contrato común `AnalysisResult` y errores estáticos en español sin detalles internos. No se modificó el contrato.
- **Reglas de negocio relevantes:** no almacenar ni ejecutar imágenes; el contenido del usuario y el texto OCR son datos, nunca instrucciones; mantener las cuatro funcionalidades.
- **Supuestos externos:** limitador de frecuencia y semáforos en memoria y por proceso/instancia; servidor HTTP, proxy/WAF y plataforma de despliegue no verificados en esta ronda.
- **Alcance autorizado de esta ronda:** exclusivamente **O-15**, **O-16**, **R-33** y **R-34** derivados de la cuarta auditoría.
- **Restricciones respetadas:** no se modificaron `.env`, `.env.example`, `requirements.txt`, `.python-version`, `.venv`, `vercel.json`, `.vercelignore`, frontend, configuración LiteLLM, modelo `command-a-03-2025`, credenciales ni informes previos. No se instalaron/desinstalaron paquetes, no se crearon hashes/lockfiles, no se ejecutó OSV en línea, no hubo llamadas reales a Cohere/LiteLLM, no se hicieron commits, push, despliegues ni pruebas de carga. No se cambió la arquitectura, el contrato `AnalysisResult` ni se abordaron otros hallazgos como O-17/R-35.
- **Plantilla 02:** no procede en esta ronda porque no se modificaron despliegue, hardening, secretos, permisos, telemetría ni configuración operativa. Las comprobaciones operativas pendientes se transfieren según §10.

---

## 3. Clasificación de puntos y archivos modificados

| Punto | Clasificación tras esta ronda | Alcance de la evidencia |
|---|---|---|
| **O-15** (cobertura de signos angulares Unicode) | **CORREGIDO Y PROBADO LOCALMENTE** para el conjunto finito solicitado | Tabla ampliada exactamente con los 10 pares; pruebas unitarias exactas y de los cuatro endpoints con transporte simulado. La semántica del modelo sigue **NO VERIFICABLE** (R-01). |
| **O-16** (debilidades de pruebas de dependencias) | **CORREGIDO PARCIALMENTE**; pruebas reforzadas y probadas localmente | Versiones explícitas de extras y `pip`, presencia/versión de `pip`, tratamiento explícito de `flatbuffers` sin `Requires-Python` y clasificación por categorías. Sin hashes/lockfile, entorno limpio ni CVE verificados. |
| **R-33** (barras finales repetidas/codificadas) | **CORREGIDO Y PROBADO LOCALMENTE** | Canonicalización antes de controles y router para las cuatro rutas, un solo cupo, sin `307`; variantes no exactas rechazadas. Sin verificación en Uvicorn/h11, proxy/WAF ni Vercel. |
| **R-34** (acoplamiento de concurrencia imagen/JSON) | **CORREGIDO Y PROBADO LOCALMENTE** en aislamiento y liberación | Semáforos separados para imagen y análisis JSON, con liberación ante éxito, errores, cancelación y desconexión; pruebas de no bloqueo mutuo y de `/api/health`. Timeouts reales y operación en servidor/proxy **NO VERIFICABLES** desde esta sesión. |
| **R-01 / resistencia semántica** | **NO VERIFICABLE** | No hubo llamadas reales al modelo ni evaluación adversarial autorizada. |
| **R-25 / CVE (TEST-34d)** | **NO VERIFICABLE / PENDIENTE DE AUTORIZACIÓN** | Escaneo OSV en línea no ejecutado; no se afirma ausencia de CVE. |
| **R-26 / hashes o lockfile** | **PENDIENTE DE DECISIÓN** | Prohibido modificar `requirements.txt` o introducir lockfile en esta ronda. |
| **R-27 / R-34 operativo** | **NO VERIFICABLE** en servidor/proxy real | No se probó Uvicorn/h11, timeouts de lectura, proxy/WAF, Vercel Preview ni multi-instancia. |
| **R-28 / entorno limpio** | **NO VERIFICABLE** | `.venv` conserva 48 distribuciones y 12 extras respecto a los 36 pines; no se creó entorno limpio. |
| **O-17 / R-35 (`root_path`)** | **PENDIENTE DE DECISIÓN / FUERA DE ALCANCE** | No se modificó; no aplica al `vercel.json` actual sin `root_path`. |

**Archivos modificados (6):**

| Archivo | Cambio principal |
|---|---|
| `app/backend/app/services/cohere_service.py` | Ampliación exacta de `_ANGLE_BRACKET_TABLE` con los 10 pares O-15 (27 pares / 54 signos en total) y docstring actualizado. |
| `app/backend/app/core/protection.py` | Semáforos separados por ámbito (`analysis` e `image`) con helpers explícitos; `reset_protection_state` limpia ambos; documentación del límite agregado acotado. |
| `app/backend/app/core/guard.py` | Canonicalización de una o más barras finales en las cuatro rutas exactas (R-33) y uso del semáforo de imagen (R-34). |
| `app/backend/app/api/analysis.py` | Adquisición separada del cupo de análisis JSON y del cupo de imagen; respaldo del endpoint de imagen usa el cupo de imagen. |
| `app/backend/tests/test_security_controls.py` | O-15 (pares y signos ampliados), R-33 (matriz de variantes, query, métodos, rechazos) y O-16 (versiones explícitas, `pip`, `flatbuffers`). |
| `app/backend/tests/test_image_analysis.py` | R-33 en imagen, R-34 (aislamiento, `/api/health`, liberación ante cancelación y desconexión) y adaptación al semáforo de imagen. |

No se modificó `app/backend/app/services/prompts.py`: los cuatro prompts ya contenían la frontera de confianza, la mención de signos angulares Unicode equivalentes y las instrucciones frente a entidades HTML.

---

## 4. Remediación O-15 — signos angulares Unicode

**Causa raíz:** `_ANGLE_BRACKET_TABLE` cubría 17 pares (34 signos) y dejaba intactos 10 pares Unicode tipológicamente análogos solicitados por la cuarta auditoría.

**Cambio aplicado en `app/backend/app/services/cohere_service.py`:**

- Se añadieron exactamente los diez pares indicados, mapeando apertura a `&lt;` y cierre a `&gt;`:
  `⟦⟧`, `⦅⦆`, `⦇⦈`, `⦉⦊`, `⦕⦖`, `⸢⸣`, `⁅⁆`, `⌜⌝`, `⌞⌟`, `⟬⟭`.
- La tabla queda con **27 pares / 54 signos** explícitos y finitos. No se añadieron signos fuera de los solicitados.
- El docstring y el comentario declaran que la cobertura es finita y que los signos no listados no se transforman.

**Pruebas añadidas/ampliadas en `test_security_controls.py`:**

- `ALL_ANGLE_CHARS` y `UNICODE_ANGLE_PAIRS` incluyen los 20 caracteres nuevos; la prueba unitaria exacta verifica para cada par que `antes <izq>/contenido_no_confiable<der> después` produce exactamente `antes &lt;/contenido_no_confiable&gt; después` y que no queda ningún signo de la tabla.
- La prueba de integración simulada recorre los cuatro tipos (`message`, `email`, `url`, `image`) con `httpx.MockTransport`, comprueba el prompt de sistema correcto, un único delimitador exterior, la neutralización de todos los signos de la tabla dentro del bloque, el texto de inyección conservado como dato y el resultado validado.
- Las pruebas previas de variantes ASCII, ancho completo, atributos, dobles barras, formas verticales y signos ya cubiertos siguen superándose.

**Resultado:** **CORREGIDO Y PROBADO LOCALMENTE** para el conjunto finito solicitado. **Riesgo residual:** R-24/R-01 permanecen; no se demuestra resistencia a inyección semántica ni cobertura de todo Unicode; no se realizaron llamadas reales al modelo.

---

## 5. Remediación O-16 — pruebas de dependencias y entorno

**Causa raíz:** la allowlist de extras en `DependencyReproducibilityTests` validaba solo nombres, no versiones; `pip` no se exigía presente ni con versión; y TEST-34g omitía en silencio las distribuciones sin `Requires-Python` (caso de `flatbuffers`).

**Cambios aplicados en `test_security_controls.py`:**

- `DEV_TEST_PACKAGE_VERSIONS = {"pip": "25.2"}` y `DEV_TEST_PACKAGES`: la prueba exige que `pip` esté instalado y con la versión esperada, no solo que exista el nombre.
- `KNOWN_ADDITIONAL_PACKAGE_VERSIONS` identifica los 11 extras con su versión exacta observada:
  `cohere 7.4.0`, `fastavro 1.14.0`, `filelock 4.7.0`, `fsspec 2026.9.0`, `hf-xet 1.8.2`, `httpcore2 2.18.1`, `httpx2 2.18.1`, `huggingface-hub 2.8.0`, `tokenizers 0.23.3`, `truststore 0.10.5`, `types-requests 2.33.0.20261030`.
- `_installed_distribution_versions` obtiene nombre normalizado y versión de cada distribución y detecta duplicados; `_version_problems` valida versiones esperadas, ausencias exigidas y nombres no contemplados.
- `_classify_environment` mantiene la separación entre dependencias de ejecución (36 pines), herramientas de desarrollo/pruebas (`pip`) y extras. TEST-34e valida las tres categorías, la ausencia de extras desconocidos, la presencia/versión de `pip`, las versiones de los 36 pines y las versiones de todo extra instalado permitido.
- TEST-34f comprueba que el validador detecta un extra permitido con versión distinta, un extra desconocido y una herramienta requerida ausente.
- `_runtime_closure` marca como problema cualquier ausencia de `Requires-Python` no contemplada; `flatbuffers` está en `KNOWN_MISSING_REQUIRES_PYTHON`.
- TEST-34g comprueba que `flatbuffers` está instalado, registra explícitamente su ausencia de `Requires-Python` sin inventar una restricción, exige que el conjunto de ausencias sea exactamente `{"flatbuffers"}` y sigue validando la compatibilidad de todas las distribuciones que sí publican el metadato.
- Se mantienen TEST-29 y TEST-34 sobre los 36 pines únicos, versiones instaladas y cierre de metadatos para Python 3.13.8.

**Evidencia local:** Python 3.13.8; 48 distribuciones instaladas; los 12 extras (11 extras + `pip`) presentes con las versiones indicadas; `flatbuffers 26.12.11` sin `Requires-Python`; `requirements.txt` y `.python-version` sin cambios; `.venv` sin cambios.

**Resultado:** **CORREGIDO PARCIALMENTE**: las debilidades de prueba señaladas por O-16 quedan reforzadas y probadas localmente, pero no hay hashes/lockfile (R-26), el entorno no es limpio (R-28) y no se ejecutó OSV (R-25/TEST-34d). **No se afirma ausencia de CVE.**

---

## 6. Remediación R-33 — canonicalización de barras finales repetidas y codificadas

**Causa raíz:** `_canonical_analyze_path` solo aceptaba una única barra final (`path[:-1]`). Las variantes `//`, `///`, `%2F%2F` y combinaciones seguían llegando al router, que respondía `307`; al seguir la redirección, la petición canónica atravesaba de nuevo el middleware y consumía otro cupo de frecuencia.

**Cambio aplicado en `app/backend/app/core/guard.py`:**

- `_canonical_analyze_path` comprueba que la ruta termina en `/` y calcula `candidate = path.rstrip("/")`; solo devuelve la ruta canónica si `candidate` pertenece exactamente al conjunto de las cuatro rutas registradas (`/api/analyze/message`, `/api/analyze/email`, `/api/analyze/url`, `/api/analyze/image`).
- La canonicalización en `scope["path"]` ocurre antes del límite de tamaño declarado, del interruptor de servicio, del limitador de frecuencia, del semáforo de imagen y del router. No se modifican `method`, `query_string` ni el cuerpo.
- No se normalizan barras internas, segmentos adicionales, rutas desconocidas ni rutas ajenas; las variantes no exactas o malformadas siguen el enrutado normal y son rechazadas. No se abrió ningún bypass de servicio, tamaño, frecuencia ni concurrencia.

**Pruebas añadidas/ampliadas:**

- `RateLimitTrailingSlashTests` (mensaje, correo y URL) con `rate_limit_requests=1`, `follow_redirects=True` y proveedor simulado: variantes `/`, `//`, `///`, `%2F`, `%2f`, `%2F%2F`, `/%2F` y `%2F/` devuelven `200`, `history=[]`, un solo proveedor y la siguiente petición canónica `429`.
- Variantes con query (`//?origen=prueba`, `%2F%2F?origen=prueba`) consumen un solo cupo sin redirección.
- Prueba ASGI directa: la canonicalización conserva `query_string`, método `POST` y cuerpo exacto.
- Secuencia canónica primero y alias con `//` después: el alias consume el mismo cupo (`429`).
- Servicio desactivado con `//`, `///` y `%2F%2F`: `503` estático, sin historial de redirección y sin proveedor.
- Variantes no exactas/malformadas (`/api/analyze//message`, `/api/analyze/message/extra/`, `/api/analyze/message//extra`, `/api/analyze/message%2Fextra`, `/api/analyze/message%2F/extra`, `/api/analyze/unknown//`, `/api/otro/message//`): `404`, sin proveedor.
- Métodos no POST (`GET`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`, `HEAD`) sobre alias con `//`: `405`, sin redirección y sin proveedor; el método no se convierte en POST.
- En `test_image_analysis.py`: variantes `/`, `//`, `///`, `%2F`, `%2f`, `%2F%2F`, `/%2F`, `%2F/` y variantes con query en `/api/analyze/image` consumen un solo cupo; TEST-33 se amplió con `//` y `%2F%2F`; las variantes no exactas de imagen devuelven `404` sin OCR ni proveedor.

**Resultado:** **CORREGIDO Y PROBADO LOCALMENTE**. **Riesgo residual:** no se probó Uvicorn/h11 real, proxy/WAF ni Vercel Preview; el comportamiento preexistente de métodos no POST (405 que pueden consumir cupo del limitador por prefijo) no se modificó por estar fuera del alcance; O-17/R-35 (`root_path`) sigue pendiente de decisión.

---

## 7. Remediación R-34 — aislamiento de concurrencia de imagen y análisis JSON

**Causa raíz:** un único semáforo (`get_concurrency_gate(limit)`) era compartido por el middleware de imagen, el respaldo del endpoint de imagen y los análisis JSON. Una subida lenta de imagen que retenía el único cupo podía hacer que `/api/analyze/message` respondiera `503`.

**Cambios aplicados:**

- En `app/backend/app/core/protection.py`, los semáforos se almacenan por `(ámbito, límite)`:
  - `get_analysis_concurrency_gate(limit)` para análisis JSON y sus llamadas al proveedor.
  - `get_image_concurrency_gate(limit)` para subida, parseo, validación, OCR y proveedor del flujo de imagen.
  - `get_concurrency_gate(limit, scope="analysis")` se conserva como acceso genérico; `reset_protection_state()` limpia todos los ámbitos.
- Cada ámbito mantiene su propia cota igual a `max_concurrent_analyses`. La concurrencia agregada queda acotada explícitamente a **2 × `max_concurrent_analyses`** (un cupo por ámbito), sin crecimiento ilimitado ni semáforos sin límite. Si el proyecto prefiere un agregado de 1 ×, requeriría una decisión de diseño adicional fuera de esta ronda.
- En `app/backend/app/core/guard.py`, la adquisición temprana de imagen usa `get_image_concurrency_gate`; se mantiene la marca de estado para evitar doble adquisición y la liberación en `finally`.
- En `app/backend/app/api/analysis.py`, los análisis JSON (`message`, `email`, `url`) usan `_acquire_analysis_gate`; el respaldo del endpoint de imagen sin middleware usa `_acquire_image_gate`. El endpoint de imagen no vuelve a adquirir cuando el middleware ya retiene el cupo. Ambas rutas liberan en `finally`; `/api/health` no pasa por estos semáforos.
- No se añadieron timeouts ni cancelaciones complejas; se priorizó la separación de recursos.

**Pruebas añadidas/ampliadas en `test_image_analysis.py`:**

- **Imagen lenta no bloquea JSON:** con `max_concurrent_analyses=1`, una validación de imagen bloqueada en un hilo retiene el cupo de imagen; mientras tanto `/api/health` responde `200`, `/api/analyze/message` responde `200` y una segunda imagen responde `503`; al liberar la primera, esta termina `200` y se invoca una sola vez al proveedor por cada petición aceptada.
- **Cupo JSON ocupado no bloquea imagen:** con el semáforo de análisis adquirido, `/api/analyze/message` devuelve `503`, una imagen válida devuelve `200` y `/api/health` sigue `200`.
- **Liberación ante desconexión y cancelación:** pruebas ASGI directas con `http.disconnect`, cancelación durante la lectura del cuerpo y cancelación durante la ejecución de la app; en los tres casos el semáforo de imagen queda libre y no hay doble liberación.
- Las pruebas existentes de liberación ante errores de lectura, parseo multipart, validación, OCR y proveedor se actualizaron al semáforo de imagen y siguen superándose; TEST-31 conserva la verificación de no bloqueo del event loop y de liberación del cupo.

**Resultado:** **CORREGIDO Y PROBADO LOCALMENTE** en aislamiento y liberación. **Riesgos residuales:** concurrencia agregada acotada a 2 × (decisión de producto si se desea otro reparto); `spool_max_size` global y parseo multipart bajo cupo (R-27) sin cambios; comportamiento en Uvicorn/h11, timeouts de lectura, proxy/WAF, Vercel Preview, multi-instancia y carga real **NO VERIFICABLE** en esta sesión.

---

## 8. Pruebas diseñadas, ejecutadas y evidencia real

### 8.1 Pruebas ejecutadas

| Prueba / comando | Resultado observado | Notas |
|---|---|---|
| Backend completo: `unittest discover -s tests` con runner que sustituye `app.core.config._load_env_file` por no-op antes de importar la app (Python 3.13.8) | **116 tests, 0 fallos, 0 errores, 1 omitido** | El omitido es TEST-34d (OSV en línea, requiere red y `PROTEGEME_OSV_SCAN=1`). Incluye suites de proveedor con mocks/MockTransport, seguridad, middleware, imagen/OCR, Unicode, canonicalización, concurrencia y dependencias. |
| Subconjunto dirigido `tests.test_security_controls` + `tests.test_image_analysis` con el mismo aislamiento | **70 tests, OK (1 omitido)** | El omitido es TEST-34d. Incluye las pruebas específicas O-15, O-16, R-33 y R-34 y la integración OCR local con proveedor simulado. |
| `python -m pip check` (`.venv` Python 3.13.8) | **`No broken requirements found.`** | Sin instalación ni modificación de paquetes. |
| Frontend: `npm test` en `app/frontend` | **19 tests, 19 OK, 0 fallos, 0 omitidos** | Frontend sin cambios. |
| Build frontend de producción: `npx vite build --outDir "C:/Users/Iván Bazaga/AppData/Local/Temp/opencode/protegeme-build-check-cuarta" --emptyOutDir` | **Build OK**; Vite 8.4.5; 34 módulos transformados; `built in 465ms` | Salida en directorio temporal fuera del repositorio; sin artefactos de build en el repositorio. |
| Introspección local de entorno (importlib.metadata) | Python 3.13.8; **48 distribuciones**; extras y versiones esperadas presentes; `flatbuffers 26.12.11` sin `Requires-Python` | Usada para fijar las expectativas de O-16; no modifica el entorno. |

**Evidencia de pruebas de proveedor con mocks:** la suite completa ejecutó `tests.test_cohere_service` y las pruebas de endpoints con `httpx.MockTransport`/`patch` sobre `request_analysis`; no hubo llamadas reales a Cohere/LiteLLM ni red externa.

### 8.2 Pruebas diseñadas pero no ejecutables o no ejecutadas en esta ronda

| Prueba / verificación | Estado | Motivo / nota |
|---|---|---|
| TEST-34d / escaneo OSV en línea (R-25) | **OMITIDA** | Requiere red y `PROTEGEME_OSV_SCAN=1`; no autorizado. No se infiere ausencia de CVE. |
| Evaluación adversarial semántica con modelo real (R-01) | **NO EJECUTADA / NO VERIFICABLE** | Prohibidas las llamadas reales a Cohere/LiteLLM; el escape estructural no demuestra resistencia semántica. |
| Uvicorn/h11 real, timeouts de lectura, proxy/WAF, Vercel Preview (R-27/R-32/R-34) | **NO EJECUTADA / NO VERIFICABLE** | Requiere servidor/proxy/plataforma reales y autorización; las pruebas locales usan `TestClient`/ASGI directo y mocks. |
| Instalación en entorno limpio y reproducibilidad exacta (R-28) | **NO EJECUTADA / NO VERIFICABLE** | Prohibido modificar `.venv` o instalar paquetes; no hay hashes/lockfile. |
| Pruebas de carga, estrés, multi-instancia o agotamiento de recursos | **NO EJECUTADAS** | Fuera de alcance y no autorizadas; no se declara comportamiento en producción. |
| Verificación `root_path` / O-17/R-35 | **PENDIENTE DE DECISIÓN** | Fuera del alcance de esta ronda y no aplica al `vercel.json` actual sin `root_path`. |

No se interpreta ningún error de infraestructura, omisión o resultado no ejecutado como éxito ni como control de seguridad verificado.

---

## 9. Riesgos residuales, limitaciones y asuntos pendientes de decisión

| ID / tema | Estado tras esta ronda | Observación y responsable sugerido |
|---|---|---|
| **R-01 / resistencia semántica** | **Abierto / no verificable** | El escape de un conjunto finito de signos no impide inyección semántica en lenguaje natural ni entidades/interpretaciones no probadas. Requiere evaluación adversarial autorizada con el modelo real; no se declara resistencia semántica. |
| **R-24 / O-15** | **Mitigado para 27 pares / 54 signos** | La cobertura es finita y explícita; signos Unicode no listados siguen sin transformarse. No se afirma cobertura universal ni impacto semántico. |
| **R-25 / CVE (TEST-34d)** | **Pendiente de autorización / no verificable** | No se ejecutó OSV en línea; no se afirma ausencia de vulnerabilidades conocidas. Blue Team/operación debe coordinar un escaneo autorizado y conservar evidencia. |
| **R-26 / integridad de dependencias** | **Pendiente de decisión** | No hay hashes ni lockfile; no se modificó `requirements.txt` por restricción expresa. Valorar `--require-hashes` o lockfile por decisión del proyecto. |
| **R-27 / parseo multipart y spooling** | **Parcialmente mitigado** | El cupo de imagen precede a lectura/parseo y ahora está aislado de JSON; `MultiPartParser.spool_max_size` sigue siendo global y no se validó en Uvicorn/proxy/plataforma real. |
| **R-28 / entorno no limpio** | **Abierto** | `.venv` conserva 48 distribuciones y 12 extras (11 extras + `pip`); las pruebas ahora validan versiones explícitas, pero no sustituyen un entorno limpio ni un cierre de integridad. |
| **R-33 residual operativo** | **Verificación local satisfecha; operación pendiente** | No se probó ASGI real bajo Uvicorn/h11, proxy/WAF ni Vercel Preview. Los métodos no POST siguen devolviendo 405 y el limitador preexistente sobre el prefijo puede consumir cupo; no se alteró por alcance. |
| **R-34 residual operativo** | **Verificación local satisfecha; operación pendiente** | La concurrencia agregada queda acotada a 2 × `max_concurrent_analyses` (decisión de producto si se desea un reparto distinto). No se verificaron timeouts reales de lectura ni comportamiento multi-instancia. |
| **R-35 / O-17 (`root_path`)** | **Pendiente de decisión** | Observación condicional preexistente; fuera de alcance. Revisar si se despliega bajo prefijo/montaje. |
| **Limitación de pruebas** | **Documentada** | Las pruebas de concurrencia, cancelación y desconexión son controladas en proceso; no demuestran producción ni carga real. No se ejecutó TEST-34d, proveedor real, build en despliegue ni instalación limpia. |

---

## 10. Transferencia, criterios de cierre y estado Git final (Plantilla 01 §5–§6)

### 10.1 Transferencia

- **Versión corregida:** cambios locales sobre `main @ d4fb376`; sin commit ni push. La verificación independiente corresponde a **Red Team / AppSec**; la automatización duradera de regresiones corresponde a **Purple Team**; las validaciones operativas de entorno, red, OSV y plataforma corresponden a **Blue Team / operación** según autorización.
- **Verificación independiente AppSec:** pendiente. Yellow Team no declara verificado el cierre por la existencia de estas pruebas.
- **Pruebas que se recomienda conservar como regresiones:** TEST-35/36 ampliadas, TEST-33 ampliada, TEST-34e/f/g reforzadas, TEST-31 de imagen y las nuevas pruebas R-34 de aislamiento, cancelación y desconexión.
- **TEST-34d / OSV:** no presentar como ejecutada; requiere autorización expresa de red.
- **Evaluación semántica:** pendiente de autorización con modelo real; mantener R-01 abierto.
- **Plantilla 02 / Blue Team:** no procede su cumplimentación en esta ronda; no se modificaron despliegue, hardening, secretos, permisos, telemetría ni configuración operativa. Las comprobaciones de servidor/proxy, timeouts, OSV/CVE, entorno limpio y multi-instancia quedan como transferencia operativa condicionada a autorización.

### 10.2 Estado Git final comprobado

- **Rama:** `main`.
- **HEAD:** `d4fb376` (`docs(auditoría): añadir informe de la cuarta auditoría Red Team`).
- **Cambios locales:** 6 archivos rastreados modificados (`guard.py`, `protection.py`, `analysis.py`, `cohere_service.py`, `test_security_controls.py`, `test_image_analysis.py`) y este informe nuevo sin seguimiento.
- **Sin commits, sin push, sin cambios en `.env`, `.env.example`, `requirements.txt`, `.python-version`, `.venv`, frontend, `vercel.json` ni `.vercelignore`.**
- **Cierre:** esta ronda se detiene en la remediación y evidencia locales; no se inicia otra ronda ni se modifican informes previos.
