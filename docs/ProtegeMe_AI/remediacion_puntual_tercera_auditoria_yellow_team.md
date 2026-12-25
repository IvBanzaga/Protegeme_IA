# Remediación puntual de la tercera auditoría Red Team — Yellow Team

**Fecha:** 23-12-2026  
**Rol:** Yellow Team (desarrollo seguro / corrección de causa raíz)  
**Estado global:** cambios locales sin commit, pendientes de verificación independiente por Red Team / AppSec

---

## 1. Identificación del trabajo (Plantilla 01 §1)

- **Proyecto / aplicación:** ProtegeMe AI.
- **Componente:** backend FastAPI de análisis de mensajes, correos electrónicos, URLs y capturas de pantalla (OCR).
- **Lenguaje y versión:** Python 3.13.8 (intérprete de `app/backend/.venv`; `.python-version` declara `3.13`).
- **Framework y versiones:** FastAPI 0.135.2, Starlette 1.11.2, Uvicorn 0.41.0, httpx 0.29.0 (según el entorno auditado).
- **Entorno de análisis:** local aislado mediante pruebas en proceso con `TestClient`/ASGI, `httpx.MockTransport` y OCR local; sin red externa ni proveedor real.
- **Repositorio:** `F:\Proyectos\Protegeme_IA`.
- **Rama:** `main`.
- **Commit o versión exacta usada como base:** `09e1c39` (`chore: actualizar dependencias del proyecto`).
- **Fecha del análisis y remediación:** 23-12-2026.
- **Responsable:** Yellow Team.

### Estado Git inicial y discrepancia de versión

Antes de editar se comprobó el estado real:

- Rama `main`, HEAD `09e1c39`.
- `git status --porcelain` vacío; árbol de trabajo limpio.
- El commit `09e1c39` solo añade `docs/ProtegeMe_AI/tercera_auditoria_red_team_remediacion_cuatro_funciones.md`; su padre es `20772a1` (`fix(remediacion): corregir hallazgos H-09, H-10, H-03, O-11 y O-13`), que es la versión auditada por el informe de tercera auditoría.

Existe una discrepancia documental: el encargo y el informe de auditoría citan `20772a1`, mientras que el HEAD real al iniciar esta ronda era `09e1c39`. No se reescribió historial ni se descartó ningún cambio; `09e1c39` no modifica código respecto a `20772a1`. Al finalizar, los cambios de esta remediación permanecen como modificaciones locales sin commit ni push; el informe de tercera auditoría no se modificó.

---

## 2. Contexto y contrato esperado (Plantilla 01 §2)

- **Función del componente:** validar y acotar entradas de análisis, aplicar controles tempranos de tamaño, servicio, frecuencia y concurrencia, extraer texto OCR localmente y enviar el contenido como dato no confiable al proveedor OpenAI-compatible configurado.
- **Entradas admitidas:**
  - `POST /api/analyze/message`: texto de mensaje.
  - `POST /api/analyze/email`: remitente, asunto, cuerpo y enlaces como texto.
  - `POST /api/analyze/url`: URL analizada solo textualmente, sin visita.
  - `POST /api/analyze/image` y `/api/analyze/image/`: `multipart/form-data` con campo `image` PNG/JPEG/WebP, 2.000.000 bytes por defecto, lado máximo 8192 px y 16.000.000 píxeles.
- **Salidas esperadas:** contrato común `AnalysisResult`, errores estáticos en español sin detalles internos.
- **Reglas de negocio relevantes:** no almacenar ni ejecutar imágenes; el contenido del usuario y el texto OCR son datos, nunca instrucciones; mantener las cuatro funcionalidades.
- **Supuestos externos:** limitador de frecuencia y semáforo de concurrencia en memoria y por proceso/instancia; servidor HTTP, proxy/WAF y plataforma de despliegue no verificados en esta ronda.
- **Compatibilidad requerida:** mantener arquitectura, endpoints, esquemas y códigos de control. Como consecuencia directa de la corrección de H-11, el alias exacto con una barra final de las rutas `/api/analyze/*` se resuelve dentro del middleware antes del router y deja de emitir el `307` de Starlette; la petición se atiende directamente con los mismos controles y endpoint canónico. Esta diferencia de comportamiento debe ser verificada por AppSec.

---

## 3. Alcance, archivos y restricciones respetadas

**Archivos modificados (7):**

| Archivo | Cambio principal |
|---|---|
| `app/backend/app/core/guard.py` | Canonicalización de alias exactos con barra final (H-11) y adquisición temprana del semáforo de imagen antes de leer/parsear el cuerpo (H-10/R-27). |
| `app/backend/app/api/analysis.py` | El endpoint de imagen respeta el cupo adquirido por el middleware y libera solo el cupo de respaldo; mensaje de concurrencia compartido. |
| `app/backend/app/core/protection.py` | Constantes compartidas `MESSAGE_CONCURRENCY_LIMIT` e `IMAGE_GATE_HELD_STATE_KEY`. |
| `app/backend/app/services/cohere_service.py` | Ampliación explícita y finita de `_ANGLE_BRACKET_TABLE` y docstring de cobertura (O-14). |
| `app/backend/app/services/prompts.py` | Mención de signos angulares Unicode equivalentes en la frontera de confianza de los cuatro prompts. |
| `app/backend/tests/test_image_analysis.py` | Pruebas TEST-31 (parseo multipart, concurrencia, liberación ante errores) y TEST-35 en imagen. |
| `app/backend/tests/test_security_controls.py` | Pruebas TEST-35 (H-11), TEST-36 (O-14) y TEST-34e/f/g (O-13). |

**No modificados:** `.env`, `.env.example`, `vercel.json`, `.vercelignore`, frontend, configuración de LiteLLM, modelo `command-a-03-2025`, `requirements.txt`, `.venv`, informes previos ni documentos normativos de `prompts/`. No se ejecutaron despliegues, commits, push, reescrituras de historial, llamadas reales a Cohere/LiteLLM, escaneo OSV en línea ni descargas/instalaciones de paquetes.

---

## 4. Clasificación de puntos

| Punto | Clasificación | Justificación breve |
|---|---|---|
| **H-11** (CWE-799, doble consumo de frecuencia en alias con barra final) | **CORREGIDO** | El alias exacto con una barra final se canonicaliza antes de los controles y del router; una petición lógica consume un solo cupo. Ver §5.1 y riesgo residual R-33 para dobles barras `//`. |
| **O-14** (signos angulares Unicode no mapeados) | **CORREGIDO** (cobertura estructural finita) | La tabla cubre 17 pares / 34 signos angulares Unicode relevantes declarados explícitamente; los prompts mencionan los equivalentes Unicode. El riesgo semántico R-01 no es verificable sin proveedor real. Ver §5.3. |
| **H-10** (observación de parseo multipart previo al cupo / R-27) | **CORREGIDO** en código y pruebas locales | El semáforo se adquiere en el middleware antes de leer el cuerpo y antes del parseo multipart; con cupo ocupado se responde `503` sin parsear ni leer. Persisten limitaciones operativas de R-27. Ver §5.2. |
| **O-13** (cierre y comprobación de dependencias) | **PARCIALMENTE CORREGIDO** | Se añaden pruebas de inventario, detección de extras y compatibilidad Python de lo instalado; no se ejecutó OSV en línea, no hay hashes/lockfile y el `.venv` conserva 12 extras no declarados. Ver §5.4. |
| **TEST-34d (OSV en línea)** | **PENDIENTE** | Requiere red, autorización y `PROTEGEME_OSV_SCAN=1`; no ejecutada. No se afirma ausencia de CVE. |
| **Despliegue/hardening, `.env`, frontend, dependencias, `.venv`** | **NO APLICABLE** | Sin cambios fuera del alcance de código/pruebas backend solicitado; Plantilla 02 no aplica en esta ronda. |

---

## 5. Remediación por causa raíz

### 5.1 H-11 — Doble consumo del cupo de frecuencia en rutas con barra final

**Causa raíz:** el middleware contaba la petición antes de que el router de FastAPI/Starlette resolviera el alias con barra final mediante `307`. Al seguir la redirección, el cliente realizaba una segunda petición que atravesaba de nuevo el middleware y consumía otro cupo; con `rate_limit_requests=1`, una única petición lógica recibía `429`.

**Cambio aplicado:**

- En `app/backend/app/core/guard.py`, `_canonical_analyze_path()` reconoce únicamente el alias exacto compuesto por una ruta canónica registrada más un único carácter `/` final (`/api/analyze/message/`, `/api/analyze/email/`, `/api/analyze/url/`, `/api/analyze/image/`) y devuelve la ruta canónica.
- La canonicalización se realiza antes del límite de tamaño declarado, del interruptor de servicio, del limitador de frecuencia, del semáforo de imagen y del enrutado (`scope["path"]` se copia y actualiza).
- No se normalizan barras internas, barras repetidas `//`, segmentos adicionales, ni rutas ajenas a las cuatro rutas canónicas. Un `/` codificado como `%2F` llega decodificado en `scope["path"]` y se beneficia de la misma resolución del alias exacto.
- Se mantienen intactos los controles de servicio desactivado (`503`), tamaño declarado (`413`) y frecuencia (`429`), y el endpoint que atiende la petición es el mismo que en la ruta canónica.

**Resultado local:**

- `POST /api/analyze/{message,email,url,image}/` con `rate_limit_requests=1` devuelve `200` y un solo proveedor invocado; la segunda petición canónica del mismo cliente devuelve `429`.
- `/api/analyze/message%2F` y `/api/analyze/image%2F` se resuelven con un único cupo.
- Servicio desactivado en el alias con barra final sigue devolviendo `503` estático sin proveedor.
- Variables no exactas: `/api/analyze//message`, `/api/analyze/message//extra`, `/api/analyze/message/extra/` devuelven `404`; `/api/analyze/message//` y `/api/analyze/image//` siguen produciendo el `307` de Starlette (no se normalizan por decisión expresa de alcance) y no invocan el proveedor por sí solos.

**Riesgo residual R-33 (propuesto):** la variante con dos o más barras finales `//` conserva la redirección `307` de Starlette y, si el cliente la sigue, puede seguir consumiendo dos cupos con límite 1. Queda fuera de la normalización solicitada (no normalizar barras dobles) y debe valorarse su tratamiento o aceptación en la siguiente revisión.

### 5.2 H-10 / R-27 — Cupo de concurrencia antes del parseo multipart

**Causa raíz de la observación:** aunque la validación, el OCR y el proveedor estaban dentro del semáforo, FastAPI parseaba el formulario multipart (creación del `UploadFile`) antes de ejecutar el endpoint; el semáforo se adquiría después del parseo.

**Cambio aplicado:**

- En `RequestGuardMiddleware` (`guard.py`), para `POST` a la ruta canónica `/api/analyze/image` (incluido el alias con barra final ya canonicalizado), se adquiere el semáforo de concurrencia antes de `_read_bounded_body()` y de invocar la aplicación ASGI.
- Si el cupo está ocupado, se responde `503` con `MESSAGE_CONCURRENCY_LIMIT` sin leer el cuerpo, sin parsear multipart, sin validar, sin OCR y sin llamar al proveedor.
- Se marca la petición en `scope["state"]` con `IMAGE_GATE_HELD_STATE_KEY`; `analyze_image` en `analysis.py` comprueba la marca para no readquirir el semáforo. Si el endpoint se invocara sin el middleware, conserva la adquisición de respaldo.
- El semáforo se libera siempre en `finally`, tanto en el middleware como en el endpoint cuando este último lo adquirió. La liberación cubre errores de lectura del cuerpo, parseo, validación, OCR y proveedor.
- El mensaje estático común se centraliza en `app/backend/app/core/protection.py`.

**Limitaciones que permanecen (R-27):**

- `MultiPartParser.spool_max_size` continúa configurado a nivel global de clase en `analysis.py`; no se cambió para no alterar el comportamiento ni dependencias.
- El parseo multipart sigue ocurriendo en memoria o, según configuración y tamaño, pudiera apoyarse en almacenamiento temporal del runtime. La cota de cuerpo sigue aplicándose en el guard.
- No se ha verificado bajo Uvicorn/h11 real, proxy/WAF, Vercel Preview ni carga real; el comportamiento multi-instancia del semáforo no cambia.

### 5.3 O-14 — Cobertura estructural de signos angulares Unicode

**Causa raíz:** `_ANGLE_BRACKET_TABLE` solo traducía ocho caracteres (`<`, `>`, `＜`, `＞`, `﹤`, `﹥`, `⟨`, `⟩`). Otros signos angulares Unicode tipológicamente análogos quedaban sin escapar dentro del bloque de contenido no confiable.

**Cambio aplicado:**

- En `app/backend/app/services/cohere_service.py` se amplía `_ANGLE_BRACKET_TABLE` con un conjunto explícito y finito de 17 pares (34 caracteres):
  - ASCII y ancho completo/formas pequeñas/presentación vertical: `< >`, `＜ ＞`, `﹤ ﹥`, `︽ ︾`, `︿ ﹀`.
  - Matemáticos y corchetes angulares Unicode: `⟨ ⟩`, `⟪ ⟫`, `〈 〉`, `《 》`, `〈 〉`, `❬ ❭`, `❮ ❯`, `❰ ❱`, `⦑ ⦒`, `⧼ ⧽`.
  - Comillas/ornamentos angulares: `« »`, `‹ ›`.
- Todos se traducen a `&lt;`/`&gt;` mediante `str.translate`; la sustitución no introduce `<` ni `>` nuevos.
- El docstring declara explícitamente que el conjunto es finito y que los signos Unicode no listados no se transforman. Los cuatro prompts (`app/backend/app/services/prompts.py`) incluyen ahora «signos angulares Unicode equivalentes» en la frontera de confianza.

**Riesgo residual:** R-01 (inyección semántica en lenguaje natural) permanece abierto y no verificable sin proveedor real autorizado. La cobertura es estructural para el conjunto declarado, no una garantía sobre todos los caracteres Unicode posibles ni sobre interpretación semántica del modelo.

### 5.4 O-13 — Pruebas de entorno y dependencias

**Cambios aplicados en `test_security_controls.py`:**

- Clasificación del inventario instalado en tres categorías: dependencias de ejecución (`requirements.txt`), herramientas de desarrollo/pruebas (`pip`, única herramienta detectada) y paquetes adicionales.
- Registro explícito de los 11 paquetes adicionales conocidos (`cohere`, `fastavro`, `filelock`, `fsspec`, `hf-xet`, `httpcore2`, `httpx2`, `huggingface-hub`, `tokenizers`, `truststore`, `types-requests`); junto con `pip` completan los 12 extras respecto a los 36 pines.
- Nueva prueba que falla si aparece un paquete adicional no contemplado, sin confundir extras con dependencias de ejecución o de desarrollo/pruebas.
- Nueva prueba de compatibilidad `Requires-Python` para todas las distribuciones instaladas que publican esa metadato frente a Python 3.13.8.
- La comprobación existente de coherencia se mantiene y precisa la versión de Python en `(3, 13, 8)`.

**Estado:** PARCIALMENTE CORREGIDO. No se modificó `requirements.txt` ni el `.venv` (los 12 extras siguen instalados), no hay hashes/lockfile, no se validó en un entorno limpio y TEST-34d (OSV en línea) sigue omitida. Los tests ahora detectan extras no previstos, pero no sustituyen un cierre de integridad ni una verificación CVE externa. No se afirma ausencia de CVE.

---

## 6. Pruebas diseñadas, ejecutadas y evidencia

### 6.1 Pruebas añadidas o ampliadas

- **TEST-35 (H-11):**
  - `test_security_controls.py`, clase `RateLimitTrailingSlashTests`: las cuatro rutas JSON con alias `/` y límite 1 consumen un solo cupo; la ruta canónica primero comparte el mismo cupo; alias codificado `%2F`; variantes no normalizadas (`//` conserva `307` del router y otras devuelven `404`); alias con barra final respeta `503` por servicio desactivado.
  - `test_image_analysis.py`: alias `/api/analyze/image/` como primera petición con límite 1 consume un solo cupo; alias `%2F` hace lo mismo; variantes no exactas no ejecutan OCR ni proveedor.
- **TEST-36 (O-14):**
  - `test_security_controls.py`: neutralización de los 13 pares Unicode de la prueba con salida exacta `&lt;...&gt;`; verificación de que en el payload enviado a los cuatro tipos de contenido no queda ninguno de los 34 signos angulares dentro del bloque y que los delimitadores externos reales solo aparecen una vez.
- **TEST-31 (H-10/R-27):**
  - `test_image_analysis.py`: el parseo multipart no se ejecuta con el semáforo ocupado y se ejecuta una vez al liberarse; dos peticiones multipart controladas en hilos respetan el cupo; liberación del cupo ante error de parseo, error OCR, error de proveedor, error de lectura del cuerpo y validación inválida; validación/OCR/proveedor dentro del cupo fuera del bucle de eventos (pruebas existentes ampliadas y ejecutadas).
- **TEST-34 (O-13):**
  - `test_security_controls.py`: inventario clasificado y detección de extras desconocidos; compatibilidad `Requires-Python` de lo instalado; comprobación de versión exacta Python 3.13.8.
- **TEST-34d:** omitida por defecto; no ejecutada.

### 6.2 Ejecuciones reales de esta ronda

| Comando / prueba | Resultado |
|---|---|
| `python -m unittest discover -s tests` (backend, `.venv` Python 3.13.8) | **110 pruebas, OK (1 skipped: TEST-34d OSV en línea)** |
| `python -m unittest tests.test_image_analysis tests.test_security_controls` | **64 pruebas, OK (1 skipped: TEST-34d)** |
| `python -m pip check` | **No broken requirements found** |
| `npm test` (frontend) | **19 pruebas, 19 OK, 0 fallos** |
| `npx vite build --outDir <temp fuera del repo> --emptyOutDir` | **Build OK** (Vite 8.4.5; 34 módulos; salida en directorio temporal fuera del repositorio) |

**Limitaciones de ejecución:** no se ejecutaron TEST-34d (red no autorizada), llamadas reales a Cohere/LiteLLM, pruebas de carga, Uvicorn/h11 real, proxy/WAF, Vercel Preview, ni instalación en entorno limpio. Las pruebas de concurrencia son controladas y locales; no demuestran comportamiento multi-instancia ni de producción.

---

## 7. Riesgos residuales y transferencia

| ID | Riesgo / limitación | Estado | Destinatario / nota |
|---|---|---|---|
| **R-01** | Inyección semántica en lenguaje natural; escape estructural no elimina instrucciones semánticas | Abierto / no verificable | Requiere evaluación autorizada con modelo real; no se declara resistencia semántica. |
| **R-23 / H-11** | Doble consumo de cupo en alias con barra final | **Corregido para alias exacto**; residual R-33 para `//` | Verificación independiente AppSec; Purple puede automatizar TEST-35. |
| **R-24 / O-14** | Signos Unicode no mapeados fuera del conjunto finito | **Acotado y declarado**; residual estructural menor | Cualquier signo no listado no se transforma; no se afirma cobertura universal. |
| **R-25** | CVE no verificados en línea (TEST-34d omitida) | Pendiente de autorización | No se afirma ausencia de CVE; requiere escaneo autorizado y evidencia. |
| **R-26** | Sin hashes/lockfile de integridad | Abierto | No implementado; valorar `--require-hashes` o lockfile en decisión de proyecto. |
| **R-27** | Parseo multipart bajo cupo, `spool_max_size` global y posible paso temporal a disco | **Parcialmente mitigado** | El cupo ya precede al parseo; validar bajo Uvicorn/proxy/plataforma y configuración real. |
| **R-28** | `.venv` con 12 extras no declarados; reproducibilidad no exacta desde `requirements.txt` | **Parcialmente mitigado en pruebas**; entorno sin limpiar | Los tests detectan extras desconocidos; validar en `.venv` limpio autorizado. |
| **R-29 a R-32** | Limitaciones preexistentes de método/cuerpo, trazabilidad, multi-instancia y despliegue | No modificadas | Conservar trazabilidad; verificar en servidor/proxy real. |
| **R-33 (propuesto)** | Variante `//` (dos o más barras finales) mantiene `307` de Starlette y posible doble cupo | Abierto / fuera de normalización permitida | Evaluar si se acepta o se autoriza corrección adicional; no afecta a la reproducción H-11 original. |

### Estado de transferencia (Plantilla 01 §5–§6)

- **Commit o versión corregida:** cambios locales sobre `09e1c39`; pendiente de commit/despliegue por decisión del usuario.
- **Verificación independiente:** pendiente. Yellow Team no sustituye la auditoría de Red Team / AppSec ni declara verificado el cierre por la existencia de estas pruebas.
- **Purple Team:** se recomienda convertir TEST-35, TEST-36 y las ampliaciones TEST-31/TEST-33/TEST-34 en regresiones persistentes; no presentar TEST-34d como ejecutada hasta autorización de red.
- **Blue Team / Plantilla 02:** no aplica en esta ronda porque no se modificaron despliegue, hardening, secretos, permisos, telemetría ni configuración operativa. Las verificaciones de entorno real y multi-instancia quedan pendientes para la fase operativa correspondiente.
- **Criterio de cierre:** H-11, O-14 y la observación H-10/R-27 quedan corregidos en código y pruebas locales; O-13 continúa parcialmente corregido; el cierre definitivo queda sujeto a verificación independiente y a las autorizaciones pendientes.
