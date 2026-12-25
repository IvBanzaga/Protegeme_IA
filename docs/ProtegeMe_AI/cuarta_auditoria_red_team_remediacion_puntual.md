# Cuarta auditoría Red Team / AppSec — Verificación independiente de la remediación puntual de la tercera auditoría

> **Equipo:** Red Team / AppSec  
> **Alcance:** verificación independiente de la remediación Yellow Team sobre **H-11, H-10, O-14 y O-13** en el backend de análisis de ProtegeMe AI (mensaje, correo, URL e imagen/OCR).  
> **Versión auditada:** rama `main`, commit **`33e772a`** (`test(security): añadir pruebas de control de frecuencia y Unicode`), padre `09e1c39` (`chore: actualizar dependencias del proyecto`), base de la tercera auditoría `20772a1`.  
> **Estado Git al inicio:** árbol limpio (`git status --porcelain` vacío).  
> **Fecha:** 24-12-2026  
> **Carácter:** auditoría de solo lectura. No se modificó código, configuración, pruebas, `requirements.txt`, `.venv`, `.env`, informes previos ni documentos normativos. No se realizaron llamadas reales a Cohere/LiteLLM ni escaneo OSV en línea, ni commits, push, ramas o despliegues. El único archivo creado es este informe.  
> **Dictamen:** **APTO CON OBSERVACIONES**.

---

## 1. Resumen ejecutivo

La remediación puntual de Yellow Team corrige de forma verificable el defecto de concurrencia **H-10** en el ámbito local: el semáforo de imagen se adquiere en el middleware antes de leer el cuerpo y antes del parseo multipart, y se libera en `finally` en los escenarios de éxito, error, cancelación y desconexión sintéticos probados. También se confirma la corrección de **H-11** para el alias exacto con una barra final —incluido `%2F`/`%2f`—, que ahora consume un solo cupo y no emite redirección. Sin embargo, **R-33 queda confirmado**: las variantes con dos o más barras finales (`//`, `///`, `%2F%2F`) mantienen la redirección `307` de Starlette y, si el cliente la sigue, consumen dos cupos. No se observó bypass del límite hacia el proveedor; el efecto es sobre-restricción y consumo doble.

La tabla de **O-14** cubre exactamente los 17 pares / 34 signos declarados y los cuatro endpoints los neutralizan dentro del bloque no confiable, pero la cobertura sigue siendo finita: **10 signos Unicode adicionales tipológicamente análogos no contemplados permanecen intactos** dentro del contenido enviado al proveedor simulado. Además, la resistencia semántica frente a inyección en lenguaje natural **no es verificable** sin proveedor real (R-01). Por ello O-14 se clasifica como **PARCIALMENTE CORREGIDO**.

**O-13** mejora con pruebas locales de inventario y detección de extras desconocidos, pero sigue **PARCIALMENTE CORREGIDO**: los 12 extras continúan instalados, no hay hashes ni lockfile, la allowlist de pruebas solo valida nombres y no versiones o integridad, `flatbuffers` carece de `Requires-Python` y la prueba lo omite, y TEST-34d/OSV no se ejecutó. No se afirma ausencia de CVE.

| Punto verificado | Clasificación | Evidencia breve |
|---|---|---|
| **H-11** — doble consumo en alias con barra final | **CORREGIDO** para el alias exacto de una barra (`/` y `%2F`/`%2f`); **R-33 PENDIENTE** para `//` y superiores | Cuatro rutas: `200`, sin historial de redirección, un solo proveedor y segundo POST canónico `429`; `//`, `///` y `%2F%2F`: `307` y doble cupo al seguir redirección. |
| **H-10** — cupo de concurrencia antes de leer/parsear | **CORREGIDO** en código, pruebas y ASGI locales; riesgos operativos R-27/R-34 permanecen | Con cupo ocupado: `503`, `receive=0`, `app=0`, `parse=0`; liberación en éxito/error/cancelación/desconexión; endpoint sin middleware conserva respaldo. |
| **O-14** — signos angulares Unicode | **PARCIALMENTE CORREGIDO** | Los 17 pares declarados producen `&lt;`/`&gt;` exactos y desaparecen del interior en los cuatro endpoints; 10 signos Unicode no listados siguen intactos; semántica no verificable. |
| **O-13** — dependencias y entorno | **PARCIALMENTE CORREGIDO** | 36 pines coherentes con el cierre y 48 distribuciones instaladas (12 extras); sin hashes/lockfile; TEST-34d omitida; debilidades en las pruebas de allowlist. |
| **TEST-34d / CVE** | **NO VERIFICABLE** | No autorizado el escaneo OSV en línea; no se ejecutó ni se infiere ausencia de vulnerabilidades. |
| **Resistencia semántica (R-01)** | **NO VERIFICABLE** | Sin llamadas reales al modelo; el escape estructural no demuestra resistencia semántica. |

No se aplicó ninguna corrección. Los hallazgos nuevos y riesgos que requieren decisión o nueva intervención de Yellow Team se detallan en §10, §11 y §14.

---

## 2. Estado Git y versión auditada

- **Repositorio:** `F:\Proyectos\Protegeme_IA`.
- **Rama:** `main`.
- **HEAD auditado:** `33e772a` — `test(security): añadir pruebas de control de frecuencia y Unicode`.
- **Commit padre:** `09e1c39` — `chore: actualizar dependencias del proyecto`.
- **Base de la tercera auditoría:** `20772a1` — `fix(remediacion): corregir hallazgos H-09, H-10, H-03, O-11 y O-13`.
- **Árbol de trabajo al inicio:** limpio; `git status --porcelain` sin salida.
- **Diff `20772a1..HEAD`:** 9 archivos. Incluye `app/backend/app/api/analysis.py`, `app/backend/app/core/guard.py`, `app/backend/app/core/protection.py`, `app/backend/app/services/cohere_service.py`, `app/backend/app/services/prompts.py`, `app/backend/tests/test_image_analysis.py`, `app/backend/tests/test_security_controls.py`, el informe de remediación Yellow y el informe de la tercera auditoría. No se modifican `requirements.txt` ni `.python-version` en ese diff.
- **Discrepancia documental:** el informe Yellow declara «cambios locales sin commit» sobre `09e1c39`; la versión real auditada ya contiene la remediación en el commit `33e772a` y el árbol estaba limpio al iniciar. Es una discrepancia de estado documental, no de contenido del código.
- **Estado al cierre:** se comprueba `git status --porcelain`; el único cambio esperado es este informe sin seguimiento.

---

## 3. Metodología

1. **Revisión estática dirigida:** lectura de la remediación y de los tests añadidos, contrastando cada afirmación de Yellow con el código real (`guard.py`, `analysis.py`, `protection.py`, `cohere_service.py`, `prompts.py`).
2. **Reproducción de suites existentes:** backend completo y dirigido, frontend, `pip check` y build Vite fuera del repositorio.
3. **Sondas independientes de solo lectura:** scripts propios en `%TEMP%\protegeme_audit4\`, fuera del repositorio:
   - `probe_h11.py`, `probe_h11_asgi.py`: matriz de rutas, alias, codificaciones, métodos, servicio desactivado, ASGI directo y `root_path`.
   - `probe_h10.py`, `probe_h10_endpoint_only.py`, `probe_extra.py`: orden de adquisición/lectura, cupo ocupado, errores, cancelación, desconexión, subida lenta, endpoint aislado sin middleware y doble barra con límite 2.
   - `probe_o14.py`: tabla Unicode, payloads de los cuatro endpoints con `httpx.MockTransport`.
   - `probe_o13.py`: pines, entorno instalado, extras, cadena de dependencias y metadatos `Requires-Python`.
4. **Aislamiento de configuración:** antes de importar la app se sustituyó `app.core.config._load_env_file` por una función nula y se inyectaron `Settings` sintéticos con URL y credenciales ficticias; no se leyó `.env` ni ningún secreto.
5. **Proveedor simulado:** las sondas de los cuatro endpoints y del flujo de imagen usaron `patch` sobre `request_analysis` o `httpx.MockTransport`; no hubo red externa ni llamadas reales a Cohere/LiteLLM.
6. **Criterio de evidencia:** se diferencian hechos comprobados en código, resultados reproducidos localmente y limitaciones del entorno. No se aceptaron como evidencia suficiente las afirmaciones ni los tests de Yellow sin reproducirlos o contrastarlos.
7. **Restricciones respetadas:** no se editaron archivos del producto, no se instalaron/descargaron paquetes, no se ejecutó OSV en línea, no se hicieron commits/push/despliegues ni pruebas de carga.

---

## 4. Archivos examinados

| Archivo | Motivo de examen |
|---|---|
| `docs/ProtegeMe_AI/remediacion_puntual_tercera_auditoria_yellow_team.md` | Afirmaciones, cambios declarados, pruebas y riesgos de Yellow. |
| `docs/ProtegeMe_AI/tercera_auditoria_red_team_remediacion_cuatro_funciones.md` | Línea base de H-10, H-11, O-13, O-14, R-01 y R-25 a R-28. |
| `app/backend/app/core/guard.py` | `_canonical_analyze_path`, `_read_bounded_body`, `replay_receive`, adquisición/liberación de `image_gate`, orden de controles y `scope["state"]`. |
| `app/backend/app/api/analysis.py` | Endpoint de imagen, marca `IMAGE_GATE_HELD_STATE_KEY`, respaldo de semáforo, `spool_max_size` y liberación en `finally`. |
| `app/backend/app/core/protection.py` | Constantes compartidas, semáforo de concurrencia y limitador de frecuencia. |
| `app/backend/app/services/cohere_service.py` | `_ANGLE_BRACKET_TABLE`, `_escape_untrusted_tags`, construcción del prompt y resultado del proveedor. |
| `app/backend/app/services/prompts.py` | Frontera de confianza en los cuatro prompts y mención de signos angulares Unicode. |
| `app/backend/app/core/config.py`, `app/backend/app/main.py` | Carga de configuración, registro de middleware y montaje de la app. |
| `app/backend/tests/test_security_controls.py` | TEST-34, TEST-35, TEST-36 y `DependencyReproducibilityTests`. |
| `app/backend/tests/test_image_analysis.py` | TEST-31, TEST-33 y TEST-35 en imagen; fábricas y OCR. |
| `app/backend/tests/factories.py` | `make_settings`, `make_result` y fixtures sintéticas. |
| `app/backend/requirements.txt` | 36 pines declarados; sin hashes. |
| `app/backend/.python-version` | `3.13`. |
| `app/vercel.json`, `app/.vercelignore` | Entrypoint `app.main:app`, rutas backend/frontend y ausencia de `root_path` configurado. |
| Sondas en `%TEMP%\protegeme_audit4\` | Evidencia complementaria de H-11, H-10, O-14 y O-13; fuera del repositorio. |

---

## 5. Verificación independiente de H-11

**Clasificación:** **CORREGIDO** para el alias exacto compuesto por la ruta canónica más una única barra final (incluidos `%2F` y `%2f`). **R-33 confirmado y PENDIENTE** para dos o más barras finales.

### 5.1 Alias exacto de una barra

Se reprodujo la matriz de las cuatro rutas (`message`, `email`, `url`, `image`) con `rate_limit_requests=1`, sin redirecciones y con el proveedor simulado:

- `POST /api/analyze/{message,email,url,image}/`: respuesta `200`, `history` vacío, proveedor invocado una sola vez; la siguiente petición canónica del mismo cliente devuelve `429`. El alias consume exactamente un cupo y resuelve el endpoint canónico.
- El mismo resultado se obtuvo para `%2F` y `%2f` (el ASGI decodifica la ruta) y para el alias acompañado de query string (`?x=1`).
- `/api/analyze//message` y `/api/analyze/message/extra/` devuelven `404`; las variantes no exactas no alcanzan el proveedor.
- Con el servicio desactivado, la ruta canónica, el alias `/` y `%2F` devuelven `503` estático sin invocar al proveedor.
- La canonicalización ocurre antes de los controles de tamaño, servicio y frecuencia y antes del enrutado, coherente con el código revisado en `guard.py`.

**Conclusión parcial:** la causa raíz de H-11 en el alias de una barra queda corregida y verificada localmente.

### 5.2 Variantes con barras repetidas — R-33

Se probaron `//`, `///` y `%2F%2F` en las cuatro rutas:

- Sin seguir redirecciones: respuesta `307` de Starlette con `Location` hacia la ruta canónica. La variante no invoca al proveedor por sí sola.
- Siguiendo redirecciones con límite 1: respuesta final `429`, historial `[307]` y proveedor 0. La primera petición ya consumió cupo antes de redirigir; la petición canónica siguiente fue rechazada. El resultado no es un bypass del límite, sino una sobre-restricción: una única petición lógica queda bloqueada.
- Siguiendo redirecciones con límite 2: la petición con `//` redirige y termina `200`; la siguiente petición canónica devuelve `429` y el proveedor solo se invoca una vez (total acumulado de la solicitud lógica `200` + segunda canónica: 1 llamada).
- Con el servicio desactivado, las variantes con `//` también responden `503` sin proveedor.

**Conclusión R-33:** confirmado. Las variantes de dos o más barras finales consumen doble cupo al seguir la redirección. No habilitan acceso ni invocación no autorizada al proveedor, pero afectan la disponibilidad y la contabilidad del limitador. Queda pendiente de decisión o corrección adicional por Yellow Team.

### 5.3 Métodos no POST

Las peticiones `GET`, `DELETE`, `PUT`, `PATCH`, `OPTIONS` y `HEAD` a `/api/analyze/message`, `/api/analyze/message/` y `/api/analyze/image/` devuelven `405`, no llaman al proveedor y **consumen un cupo** (`rate_limit_requests=1` seguido de un POST canónico devuelve `429`). `/api/health` no consume cupo y responde `200`/`405` según el método, sin afectar al POST siguiente. Es comportamiento preexistente del limitador sobre el prefijo `/api/analyze/`; no es una regresión de esta remediación, pero se documenta como riesgo residual de disponibilidad.

### 5.4 ASGI directo y `root_path`

- Con `scope["path"]` decodificado a `/api/analyze/message/` y `raw_path` con `%2F`, el guard reconoce el alias y la petición termina `200` sin redirección y con una llamada al proveedor.
- Si se construye un `scope` no conforme a ASGI con `path="/api/analyze/message%2F"` (sin decodificar), la ruta no se reconoce y termina `404`; no se observa bypass.
- Con `root_path="/prefix"` y `path="/prefix/api/analyze/message"`, el router de Starlette alcanza el endpoint (`200`), pero el guard no reconoce el prefijo y **omite el interruptor de servicio y el limitador de frecuencia** (`SERVICE_ENABLED=false` no se aplica en esa construcción sintética). El `vercel.json` auditado no configura `root_path` y el análisis no aplica a un despliegue con prefijo montado; se registra como observación condicional preexistente (O-17/R-35), no como defecto de la remediación en el despliegue actual.

---

## 6. Verificación independiente de H-10

**Clasificación:** **CORREGIDO** en código, pruebas y ASGI/TestClient locales. Los riesgos operativos R-27 y R-34 permanecen abiertos y requieren validación/decisiones posteriores.

### 6.1 Orden de adquisición y liberación

- En el flujo con middleware, el guard adquiere el semáforo de imagen **antes** de invocar `receive` y antes de llamar a la aplicación ASGI. En la sonda directa se observó: `receive` → `app_enter`; dentro de la app el marcador `scope["state"]["protegeme_image_gate_held"]` ya era `true`; `gate_acquired_inside=false`; adquisiciones `acq=1`, liberaciones `rel=1`, semáforo libre al finalizar y `status=200`.
- Con el cupo ocupado en `/api/analyze/image` y `/api/analyze/image/`: respuesta `503`, `receive=0` y `app=0`. En la app real con el cupo ocupado: `parse=0`, validación 0, OCR 0, proveedor 0 y detalle estático de concurrencia. El parseo multipart no se ejecuta.
- Cuerpo declarado excesivo: `413` antes de adquirir el semáforo (`receive=0`). Servicio desactivado: `503` sin leer ni adquirir. Límite de frecuencia excedido: `429` sin leer ni adquirir.
- Con el cupo libre y la ruta de imagen: el parseo ocurre una vez (`parse=1`) y el proveedor se invoca una vez (`200`). El endpoint no vuelve a adquirir el semáforo cuando el middleware ya lo retuvo.

### 6.2 Errores, cancelación y desconexión

- Cancelación durante la lectura del cuerpo y cancelación durante la aplicación: se propaga `CancelledError` y el semáforo queda libre.
- `http.disconnect` durante la lectura: la app no se invoca, no se genera respuesta y el semáforo queda libre.
- Error de lectura del cuerpo: la excepción se propaga y el semáforo queda libre.
- Cuerpo `chunked` excesivo: `413` y semáforo libre.
- Secuencia de tres peticiones correctas: `acq=3`, `rel=3`, sin doble liberación; tras liberar solo queda libre el único slot configurado.
- En la app real con `TestClient`: imagen válida `200` (`acq=1`, `rel=1`, `parse=1`); imagen inválida `422`; error de parseo `400` (`acq=1`, `rel=1`); error OCR `422`; error de proveedor `503`; sin fuga de detalles internos en las respuestas de error. El marcador de estado no queda expuesto en la respuesta.
- Endpoint aislado sin middleware (app mínima con el router): éxito `200` (`acq=1`, `rel=1`, semáforo libre); cupo ocupado `503` (`ocr=0`, `provider=0`); error OCR `422` (`acq=1`, `rel=1`, semáforo libre, sin fuga de detalle interno). El respaldo de adquisición del endpoint funciona.

### 6.3 Subida lenta y semáforo compartido

Con un POST multipart de imagen esperando el cuerpo y reteniendo el semáforo:

- `/api/health` responde `200` y no queda bloqueado.
- `/api/analyze/message` responde `503` por compartir el mismo semáforo de concurrencia (`MESSAGE_CONCURRENCY_LIMIT`).
- Al completar el cuerpo (caso inválido) la petición lenta termina `400` y el semáforo queda libre.

Esto confirma el orden de protección, pero muestra un **acoplamiento de disponibilidad**: un cliente lento puede retener el único cupo y provocar `503` en los demás endpoints de análisis mientras el cuerpo no se complete o agote. No se verificó si el servidor real impone un timeout de lectura de cuerpo; se registra como R-34, sin declarar bypass ni agotamiento explotable en producción.

### 6.4 Límites de la verificación H-10

Las pruebas usan `TestClient`, ASGI directo y cancelaciones sintéticas en proceso; no se probó Uvicorn/h11 real, proxy/WAF, carga concurrente real, multi-instancia ni el comportamiento de `spool_max_size` con cuerpos grandes en disco. R-27 continúa parcialmente mitigado: la adquisición precede al parseo, pero el parseo sigue siendo multipart y el límite de `spool_max_size` permanece global.

---

## 7. Verificación independiente de O-14

**Clasificación:** **PARCIALMENTE CORREGIDO**. La cobertura declarada de 17 pares / 34 signos se cumple exactamente; quedan signos Unicode análogos no contemplados y la resistencia semántica no es verificable.

### 7.1 Tabla declarada y neutralización

- `_ANGLE_BRACKET_TABLE` contiene exactamente **17 pares / 34 caracteres**. Todos los caracteres de apertura se traducen a `&lt;` y los de cierre a `&gt;`; ninguno de los valores de reemplazo contiene `<` o `>` crudos.
- Los 17 pares declarados (`< >`, `＜ ＞`, `﹤ ﹥`, `︽ ︾`, `︿ ﹀`, `⟨ ⟩`, `⟪ ⟫`, `〈 〉`, `《 》`, `〈 〉`, `❬ ❭`, `❮ ❯`, `❰ ❱`, `⦑ ⦒`, `⧼ ⧽`, `« »`, `‹ ›`) producen exactamente `&lt;/contenido_no_confiable&gt;` en la prueba de transformación directa: 17/17 correctos, 0 fallos.
- En los **cuatro endpoints reales** (`message`, `email`, `url`, `image`) con `MockTransport` y proveedor simulado: estado `200`; `system_ok=true`; el prompt contiene la mención «signos angulares Unicode»; el bloque envolvente tiene exactamente una apertura y un cierre `<contenido_no_confiable>` / `</contenido_no_confiable>`; el interior no contiene ninguno de los 34 caracteres declarados ni `<`/`>` ASCII; se cuentan 17/17 `&lt;` y 17/17 `&gt;`; el texto de inyección permanece presente como contenido; `content_type_ok=true`; el resultado del proveedor simulado es correcto.

### 7.2 Signos adicionales no contemplados

Se probaron 10 pares Unicode tipológicamente análogos que no están en la tabla:

`⟦⟧`, `⦅⦆`, `⦇⦈`, `⦉⦊`, `⦕⦖`, `⸢⸣`, `⁅⁆`, `⌜⌝`, `⌞⌟`, `⟬⟭`.

Todos permanecen intactos dentro del interior del bloque no confiable (`⟦⟧→⟦⟧`, etc.). La primera comprobación automatizada de la sonda devolvió `all False` por reutilización errónea de variables de bucle; la inspección detallada de los resultados parciales mostró que los 10 signos quedan sin transformar y así se documenta corregido en este informe. No se demuestra que estos signos permitan alterar la salida del modelo; se documenta que la neutralización estructural no los cubre.

### 7.3 Prompts y riesgo semántico

- Se comprobó en `prompts.py` que los cuatro prompts mencionan los signos angulares Unicode equivalentes en la frontera de confianza. Los endpoints reales con transporte simulado confirman `system_ok=true`.
- **R-01 permanece abierto/no verificable.** No se ejecutaron llamadas reales a Cohere/LiteLLM ni una evaluación adversarial semántica. El escape estructural del conjunto finito no demuestra resistencia a instrucciones en lenguaje natural, entidades HTML ni interpretación semántica de signos no listados. No se declara resistencia semántica.

---

## 8. Verificación independiente de O-13

**Clasificación:** **PARCIALMENTE CORREGIDO**. Mejora la detección local de inventario, pero no hay cierre de integridad, los extras siguen instalados, las pruebas de allowlist tienen debilidades y la verificación CVE/OSV no se ejecutó.

### 8.1 Inventario y coherencia local

- `requirements.txt`: **36 pines únicos**, 0 líneas inválidas/duplicadas y **0 líneas `--hash`**. No se encontraron lockfiles en `app/backend`.
- `.python-version` declara `3.13`; el intérprete auditado es Python **3.13.8**.
- El entorno `.venv` tiene **48 distribuciones** instaladas: los 36 pines están presentes, 0 ausentes y 0 discrepancias de versión.
- `pip check` devuelve `No broken requirements found.`; paquetes principales observados: FastAPI 0.135.2, Starlette 1.11.2, Uvicorn 0.41.0 y httpx 0.29.0.
- El cierre de dependencias calculado desde las raíces directas declaradas (`fastapi`, `httpx`, `onnxruntime`, `python-multipart`, `rapidocr`, `uvicorn`) con marcadores de Python 3.13.8 coincide exactamente con los 36 pines (0 problemas).

### 8.2 Extras instalados y cadena

Hay **12 extras** respecto a los 36 pines: los 11 adicionales conocidos (`cohere`, `fastavro`, `filelock`, `fsspec`, `hf-xet`, `httpcore2`, `httpx2`, `huggingface-hub`, `tokenizers`, `truststore`, `types-requests`) más `pip`.

Versiones observadas y compatibilidad con Python 3.13.8: `cohere` 7.4.0, `fastavro` 1.14.0, `filelock` 4.7.0, `fsspec` 2026.9.0, `hf-xet` 1.8.2, `httpcore2` 2.18.1, `httpx2` 2.18.1, `huggingface-hub` 2.8.0, `pip` 25.2, `tokenizers` 0.23.3, `truststore` 0.10.5, `types-requests` 2.33.0.20261030.

Cadena comprobada: `cohere` no es requerido por ningún paquete instalado de la aplicación y arrastra `fastavro`, `tokenizers` y `types-requests`; `tokenizers` requiere `huggingface-hub`; `huggingface-hub` requiere `filelock`, `fsspec`, `hf-xet` y `httpx2`; `httpx2` requiere `httpcore2` y `truststore`; `httpcore2` requiere `truststore`; `pip` no figura como requisito de la aplicación. Es decir, `cohere` y su cierre son extras/orphans no usados por la aplicación.

### 8.3 Requisitos de versión de Python

- 47 de 48 distribuciones publican `Requires-Python`. El único paquete sin ese metadato es `flatbuffers`.
- Todos los metadatos publicados son compatibles con Python 3.13.8; no se detectaron especificadores inválidos.
- La prueba TEST-34g omite los paquetes sin `Requires-Python`, por lo que `flatbuffers` no queda cubierto por esa comprobación.

### 8.4 Debilidades de las pruebas y cierre

- `KNOWN_ADDITIONAL_PACKAGES` autoriza los 11 extras por **nombre**, sin validar versión, integridad ni exigir su ausencia. TEST-34e solo falla ante nombres adicionales desconocidos: un extra con el mismo nombre y otra versión seguiría pasando.
- `DEV_TEST_PACKAGES={"pip"}` no exige la presencia de `pip` ni valida su versión.
- TEST-34g omite silenciosamente paquetes sin `Requires-Python` (`flatbuffers`).
- No hay hashes ni lockfile; la reproducibilidad exacta desde `requirements.txt` no puede afirmarse y el entorno no es limpio.
- TEST-34d (OSV en línea) no se ejecutó: **CVE no verificable**. No se afirma ausencia de vulnerabilidades.

---

## 9. Pruebas ejecutadas y resultados

| Prueba | Resultado observado | Notas |
|---|---|---|
| Backend completo: `python -m unittest discover -s tests` (con sustitución de carga de `.env` y `Settings` sintéticos) | **110 tests, 0 fallos, 0 errores, 1 omitido** | El omitido es TEST-34d (OSV en línea); no se ejecutó por restricción de red. |
| Suites dirigidas: `tests.test_security_controls` + `tests.test_image_analysis` | **64 tests, 0 fallos, 0 errores, 1 omitido** | Mismo omitido TEST-34d. |
| `pip check` | `No broken requirements found.` | Python 3.13.8; FastAPI 0.135.2; Starlette 1.11.2; Uvicorn 0.41.0; httpx 0.29.0. |
| Frontend: `npm test` | **19 tests, 19 OK, 0 fallos** | Sin cambios en frontend. |
| Build frontend: `npx vite build --outDir <temp fuera del repo> --emptyOutDir` | **OK**, Vite 8.4.5, 34 módulos transformados | Salida en directorio temporal fuera del repositorio; `git status` sin cambios del repositorio por el build. |
| `probe_h11.py` / `probe_h11_asgi.py` | Matriz H-11, métodos, servicio desactivado, ASGI y `root_path` | Resultados en §5. |
| `probe_h10.py` / `probe_h10_endpoint_only.py` / `probe_extra.py` | Orden, cupo ocupado, errores, cancelación, desconexión, subida lenta, endpoint aislado y `//` con límite 2 | Resultados en §5.2, §5.3 y §6. |
| `probe_o14.py` | 17 pares / 34 signos; cuatro endpoints con transporte simulado; 10 signos extra sin transformar | Resultados en §7. |
| `probe_o13.py` | 36 pines, 48 distribuciones, 12 extras, cadena, `Requires-Python` y cierre | Resultados en §8. |

No se ejecutaron TEST-34d, llamadas reales a Cohere/LiteLLM, pruebas de carga, Uvicorn/h11 real, proxy/WAF, Vercel Preview, instalación en entorno limpio ni verificación multi-instancia. Las pruebas de concurrencia y cancelación son controladas y locales.

---

## 10. Hallazgos nuevos

Los identificadores nuevos se proponen con la numeración siguiente a la usada por la tercera auditoría; no se modifican los catálogos previos.

| ID propuesto | Tipo | Descripción y evidencia | Impacto / alcance |
|---|---|---|---|
| **O-15** | Observación de cobertura (O-14) | La tabla de 17 pares no incluye al menos 10 signos Unicode análogos (`⟦⟧`, `⦅⦆`, `⦇⦈`, `⦉⦊`, `⦕⦖`, `⸢⸣`, `⁅⁆`, `⌜⌝`, `⌞⌟`, `⟬⟭`), que permanecen intactos dentro del bloque no confiable. Evidencia: `probe_o14.py`; §7.2. | Cobertura estructural incompleta fuera del conjunto declarado. No se demuestra impacto semántico; R-01 no verificable. |
| **O-16** | Debilidad de pruebas (O-13) | La allowlist de extras valida solo nombres, no versiones ni integridad; `pip` no se exige presente/validado; TEST-34g omite paquetes sin `Requires-Python` (`flatbuffers`). Evidencia: lectura de `DependencyReproducibilityTests` y `probe_o13.py`; §8.4. | Un extra permitido con versión distinta pasaría; el inventario local no garantiza reproducibilidad ni integridad. No se ejecutó OSV. |
| **O-17** | Observación condicional preexistente (H-11) | Con `root_path="/prefix"` y `path="/prefix/api/analyze/message"`, el router alcanza el endpoint pero el guard no aplica servicio desactivado ni rate limit. Evidencia: `probe_h11_asgi.py`; §5.4. | No aplica al `vercel.json` actual (sin `root_path`). Requiere revisión si se despliega bajo prefijo/montaje. |
| **R-34** | Riesgo de disponibilidad (H-10) | Una subida lenta de imagen retiene el semáforo compartido; mientras tanto `/api/analyze/message` responde `503` y `/api/health` responde `200`. Evidencia: `probe_h10.py`; §6.3. | Acoplamiento entre endpoints de análisis y posible agotamiento temporal por cliente lento. No verificado timeout real de Uvicorn/proxy; no se declara bypass. |

**Comportamiento preexistente confirmado, no hallazgo nuevo:** los métodos no POST a rutas `/api/analyze/*` devuelven `405` pero consumen un cupo (§5.3). Debe conservarse en el registro de riesgos de disponibilidad y no atribuirse a esta remediación.

---

## 11. Riesgos residuales

| ID | Riesgo / limitación | Estado tras esta auditoría | Observación |
|---|---|---|---|
| **R-01** | Inyección semántica en lenguaje natural; el escape estructural no elimina instrucciones semánticas | **Abierto / no verificable** | Requiere evaluación adversarial autorizada con proveedor real; no se declara resistencia semántica. |
| **R-23 / H-11** | Doble consumo de cupo en alias con barra final | **Corregido para alias exacto**; R-33 pendiente | Verificado en las cuatro rutas, `%2F`/`%2f` y query string. |
| **R-24 / O-14** | Signos angulares Unicode fuera del conjunto finito | **Parcialmente mitigado** | 17 pares cubiertos; O-15 documenta 10 signos adicionales no transformados; sin verificación semántica. |
| **R-25** | CVE de dependencias fijadas no verificados en línea (TEST-34d omitida) | **Pendiente de autorización/ejecución** | No se afirma ausencia de CVE; requiere escaneo OSV autorizado y evidencia. |
| **R-26** | Dependencias sin hashes ni lockfile de integridad | **Abierto** | No implementado; valorar `--require-hashes` o lockfile por decisión del proyecto. |
| **R-27** | Parseo multipart bajo cupo, `spool_max_size` global y posible uso de almacenamiento temporal | **Parcialmente mitigado** | El cupo ya precede a lectura y parseo; falta validar Uvicorn/h11, proxy/WAF, plataforma y configuración real. |
| **R-28** | 12 extras en `.venv` y reproducibilidad no exacta desde `requirements.txt` | **Parcialmente mitigado en pruebas; entorno sin limpiar** | Los tests detectan nombres extra desconocidos, pero la allowlist no valida versiones/integridad (O-16); validar en entorno limpio autorizado. |
| **R-29 a R-32** | Limitaciones preexistentes de método/cuerpo, trazabilidad, multi-instancia y despliegue | **No modificadas en esta ronda** | Conservar trazabilidad de la tercera auditoría; no se reauditaron individualmente aquí. |
| **R-33** | Variantes `//`, `///` y `%2F%2F` con redirección `307` y doble consumo de cupo | **Confirmado / abierto** | No hay bypass al proveedor; sobre-restricción y contabilidad de frecuencia. Requiere corrección o aceptación expresa. |
| **R-34** | Subida lenta retiene el semáforo compartido y provoca `503` en otros endpoints de análisis | **Nuevo / abierto** | Observado en sonda ASGI; `/api/health` no se afecta. Verificar timeouts reales y decidir mitigación/aceptación. |
| **R-35** | Prefijo `root_path` no reconocido por el guard en construcción sintética | **Condicional / preexistente** | No aplica al `vercel.json` actual; revisar si el despliegue monta prefijo. |

---

## 12. Limitaciones

- **Sin red externa ni proveedor real:** no se ejecutaron llamadas a Cohere/LiteLLM ni evaluación semántica de inyección; R-01 y cualquier efecto semántico de O-14/O-15 quedan no verificables.
- **Sin OSV ni auditoría CVE:** TEST-34d quedó omitida; no se puede afirmar que las 36 dependencias o los extras carezcan de vulnerabilidades conocidas.
- **Sin entorno limpio:** se auditó el `.venv` existente con 48 distribuciones y 12 extras; no se reprodujo una instalación desde cero ni se comprobó integridad con hashes/lockfile.
- **Sin servidor real:** no se probó Uvicorn/h11, timeouts de lectura, cancelaciones de cliente reales, proxy/WAF, Vercel Preview, ni carga o concurrencia multi-instancia. Las pruebas de cancelación/desconexión y subida lenta son sintéticas o con `TestClient`.
- **ASGI directo:** las construcciones de `scope` con `root_path` o `raw_path` no conformes son sondas de laboratorio; sus conclusiones son condicionales y no describen necesariamente el servidor de despliegue.
- **Pruebas de solo lectura:** no se modificaron código, pruebas ni configuración; las recomendaciones de §14 no se implementaron.
- **Evidencia de sondas:** los scripts se conservaron fuera del repositorio; los resultados se transcribieron en este informe. La salida inicial errónea de la comprobación de signos extra en O-14 fue corregida metodológicamente y se documenta la observación real de los detalles.

---

## 13. Comparación con las afirmaciones de Yellow Team

| Afirmación de Yellow Team | Resultado de la verificación independiente | Grado de coincidencia |
|---|---|---|
| «Cambios locales sin commit» sobre `09e1c39`; estado global pendiente de verificación | El HEAD real es `33e772a`, con la remediación ya commiteada; árbol limpio al inicio. El contenido coincide, pero el estado Git declarado está desactualizado. | **Discrepancia documental** |
| H-11 **CORREGIDO**: alias exacto con una barra consume un solo cupo; `//` queda como R-33 | Confirmado para `/`, `%2F`/`%2f` y query string en las cuatro rutas; R-33 confirmado con doble consumo al seguir la redirección, sin bypass. | **Coincide en el alcance corregido**; R-33 confirmado |
| `/api/analyze//message` y `/api/analyze/message/extra/` devuelven `404`; otras variantes no invocan proveedor por sí solas | Confirmado para las variantes exactas probadas; las variantes `//` sí emiten `307` y, seguidas, consumen dos cupos. | **Coincide** |
| H-10 **CORREGIDO**: semáforo antes de lectura/parseo; cupo ocupado `503` sin leer/parsear | Confirmado en ASGI/TestClient: `receive=0`, `app=0`, `parse=0` con cupo ocupado; liberación en `finally` también ante errores, cancelación y desconexión. | **Coincide** |
| R-27 parcialmente mitigado: `spool_max_size` global, sin verificación real | Confirmado; además se observa el acoplamiento de subida lenta con `/api/analyze/message` (R-34) y no se probó timeout real. | **Coincide con observación adicional** |
| O-14 **CORREGIDO**: 17 pares / 34 signos; prompts actualizados; cobertura finita | Los 17 pares se traducen exactamente y los cuatro endpoints los neutralizan; prompts confirmados. Pero 10 signos Unicode adicionales no listados permanecen intactos y la semántica no es verificable. | **Parcialmente coincide**; se reclasifica a parcialmente corregido |
| O-13 **PARCIALMENTE CORREGIDO**: pruebas de inventario, extras y `Requires-Python`; sin OSV, hashes ni entorno limpio | Confirmado el inventario (36 pines, 48 distribuciones, 12 extras) y la compatibilidad publicada; se añaden debilidades: allowlist solo por nombre, `pip` no exigido, `flatbuffers` omitido por falta de `Requires-Python`. | **Coincide, con observaciones adicionales** |
| Pruebas: 110 backend (1 omitida), 64 dirigidas (1 omitida), `pip check` OK, 19 frontend, build Vite OK | Reproducidas y coincidentes. | **Coincide** |
| No se modificaron `requirements.txt`, `.venv`, frontend ni despliegue | Verificado: el diff de la remediación no incluye `requirements.txt` ni `.python-version`; el build se realizó fuera del repositorio. | **Coincide** |
| No se ejecutaron OSV, llamadas reales ni despliegues | No se ejecutaron en esta auditoría tampoco; CVE y semántica no verificables. | **Coincide** |

---

## 14. Dictamen final

### 14.1 Dictamen

**Dictamen global: APTO CON OBSERVACIONES.**

La remediación puntual es aceptable en su núcleo: **H-11 queda corregido** en el alias exacto de una barra y **H-10 queda corregido** en el ámbito local verificado, con liberación del semáforo en los supuestos probados. No se observó bypass del límite de frecuencia, del semáforo ni del bloqueo por servicio desactivado en el despliegue configurado actual. No obstante, no procede un cierre sin observaciones porque **O-14** y **O-13** permanecen parcialmente corregidos, **R-33** sigue abierto, el modelo semántico y los CVE no son verificables con las restricciones de esta ronda y se han identificado debilidades nuevas en pruebas y disponibilidad.

| Punto | Clasificación final |
|---|---|
| **H-11** | **CORREGIDO** para alias exacto de una barra; **R-33 PENDIENTE** para `//` y superiores. |
| **H-10** | **CORREGIDO** en código y pruebas locales; R-27/R-34 permanecen como riesgos operativos. |
| **O-14** | **PARCIALMENTE CORREGIDO** (17 pares exactos; O-15 por 10 signos no cubiertos; semántica no verificable). |
| **O-13** | **PARCIALMENTE CORREGIDO** (inventario local OK; O-16, R-25, R-26 y R-28 pendientes). |
| **TEST-34d / CVE** | **NO VERIFICABLE**. |
| **R-01 / resistencia semántica** | **NO VERIFICABLE**. |

### 14.2 Hallazgos que requieren nueva intervención o decisión de Yellow Team

1. **O-15 (derivado de O-14):** decidir si se amplía la neutralización estructural a los 10 pares Unicode no contemplados —y a otros que se declaren expresamente— o si se acepta formalmente la cobertura finita. Cualquier ampliación debe mantener la tabla finita, pruebas exactas de `&lt;`/`&gt;` y la advertencia de que no garantiza resistencia semántica. No se corrigió por Red Team.
2. **O-16 (derivado de O-13):** reforzar las pruebas de dependencias para validar versión/integridad de los extras permitidos, exigir o justificar la presencia de `pip` y dejar de omitir silenciosamente `flatbuffers` por falta de `Requires-Python`. La decisión sobre lockfile/hashes y la ejecución de TEST-34d/OSV requieren autorización expresa; no se afirma ausencia de CVE.
3. **R-33:** decidir entre normalizar las variantes de barras repetidas para evitar el `307` y el doble consumo, o aceptar el riesgo documentado. No es bypass del proveedor, pero afecta la contabilidad del limitador y la experiencia del cliente.
4. **R-34:** evaluar timeout de lectura de cuerpo, separación de semáforos entre imagen y análisis JSON, o aceptación expresa del `503` temporal en otros endpoints durante una subida lenta; validar con Uvicorn/proxy real.
5. **O-17/R-35:** si se prevé despliegue con `root_path`, revisar el reconocimiento del prefijo en el guard; en el `vercel.json` actual no está configurado y no se observa en el despliegue auditado.

### 14.3 Transferencia y cierre de esta ronda

- **No se aplicaron correcciones** ni se modificaron código, pruebas, dependencias, configuración o informes previos.
- **Evidencia de auditoría:** este informe, las suites reproducidas y las sondas locales fuera del repositorio; las sondas persistentes de regresión corresponden a Purple Team.
- **Bloqueos externos:** CVE/OSV (R-25), evaluación semántica (R-01), entorno limpio (R-28/R-26), servidor/proxy real y carga (R-27/R-34) quedan fuera de esta ronda por autorización y alcance.
- **Cierre de la ronda:** el único artefacto nuevo es `docs/ProtegeMe_AI/cuarta_auditoria_red_team_remediacion_puntual.md`. La siguiente intervención de Yellow Team, si el usuario la autoriza, debe limitarse a los puntos de §14.2 y conservar los identificadores H-10, H-11, O-13, O-14, O-15, O-16, O-17, R-01, R-23 a R-28, R-33, R-34 y R-35.
