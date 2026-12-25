# Revisión Blue Team — Despliegue previsto en Vercel y hallazgos H-01, H-05 y H-08

> **Equipo:** 🔵 Blue Team — hardening, contención y protección operativa.
> **Fecha:** 22-12-2026. **Versión:** 2 (revisión corregida; sustituye íntegramente a la versión anterior).
> **Referencia principal:** `docs/ProtegeMe_AI/ProtegeMe_AI_Dossier.md` (§13 y §15) y `docs/ProtegeMe_AI/preanalisis_etapa0.md`.
> **Referencias de auditoría:** `docs/ProtegeMe_AI/segunda_auditoria_red_team_etapa3.md` (Red Team, 22-12-2026) y `docs/ProtegeMe_AI/remediacion_etapa3_yellow_team.md`.
> **Alcance:** revisión de infraestructura y hardening **antes de implementar cambios**; entrega documental, sin modificar código ni configuración.
> **Estado:** **análisis y recomendaciones; sin implementación.** Pendiente de autorización del usuario.

---

## 0. Nota de corrección y método

### 0.1 Constancia de la premisa incorrecta de la versión anterior

La versión anterior de este informe partió de una premisa **incorrecta**: situar el backend en un servidor Ubuntu con Nginx/Caddy, `systemd` y un proxy propio. Esa infraestructura **no forma parte de la arquitectura establecida en el dossier**, que prevé React + Vite y FastAPI desplegados en **Vercel**. En consecuencia, quedan **retiradas y sustituidas** todas las conclusiones, variables y recomendaciones de la versión anterior que dependían de:

- servidor Ubuntu, Nginx/Caddy, terminación TLS propia, `systemd`, `EnvironmentFile`, usuario dedicado y reinicios por `systemctl`;
- rewrite externo de Vercel hacia un origen propio, cabecera `x-origin-secret`, `ORIGIN_SECRET`, restricción del origen a tráfico de Vercel y sobrescritura de cabeceras en Nginx;
- número de workers de uvicorn (`--workers`), `--limit-concurrency`, `limit_conn`/`limit_req` de Nginx y archivo de entorno local en el servidor.

Nada de lo anterior se ha implementado. La arquitectura válida es la del dossier: **frontend React + Vite en Vercel, backend Python + FastAPI con despliegue previsto en Vercel (compatibilidad pendiente de verificar), IA mediante Cohere a través de LiteLLM en el VPS OVH con el modelo `command-a-03-2025`**. Las afirmaciones sobre Vercel de la versión anterior que siguen siendo válidas (cabeceras de cliente, rewrite de Servicios, límite de cuerpo) se conservan y se reconfirmaron en la documentación oficial.

### 0.2 Actividades realizadas (solo lectura)

- Inspección estática del código (`app/backend/app/**`, `app/frontend/**`, tests) y de la estructura del repositorio.
- Consulta de documentación oficial de Vercel vía Context7 el 22-12-2026 (Functions, Fluid compute, Services, FastAPI en Vercel, cabeceras de petición, WAF/rate limiting, variables de entorno). Se cita la página de origen en cada afirmación.
- Reutilización de la evidencia ya ejecutada por Red Team (E-13 a E-19, E-23, E-24, E-29); **no se han vuelto a ejecutar pruebas**.

### 0.3 Límites respetados

- No se ha modificado código, configuración ni archivos `.env`; no se han instalado dependencias ni añadido servicios (ni Redis/Upstash).
- No se ha accedido a `app/.env` ni a ningún `.env` real. Una búsqueda automática del turno anterior produjo una única coincidencia no sensible en `app/.env.example` (`VITE_API_BASE_URL`), archivo que **no se ha abierto**; la documentación de variables nuevas en `.env.example` queda **pendiente de verificación** (NV-04).
- No se han realizado llamadas a Cohere ni a LiteLLM, ni despliegues, ni commits/push, ni se ha avanzado de etapa.
- No se ha cambiado la arquitectura del dossier; no se genera ningún informe adicional.
- No se han ejecutado comandos de shell. Las pruebas nuevas de este informe están **diseñadas y no ejecutadas**.

### 0.4 Leyenda de estado

| Marca | Significado |
|---|---|
| **[D]** Dossier / preanálisis | Establecido en la documentación del proyecto. |
| **[V-R]** Verificado en el repositorio | Comprobado por inspección del código o la configuración versionada. |
| **[D-P]** Documentado por Vercel | Tomado de documentación oficial de Vercel el 22-12-2026; **no verificado** en la cuenta, el plan ni el proyecto reales. |
| **[H]** Hipótesis | Deducción razonada pendiente de comprobar en el entorno real. |
| **[P]** Pendiente de información | Falta un dato del usuario, del proyecto Vercel o del VPS de IA. |

---

## 1. Arquitectura: qué está establecido, qué está en el repositorio y qué falta

### 1.1 Establecido en el dossier y el preanálisis **[D]**

| Elemento | Dossier / preanálisis |
|---|---|
| Frontend | React + Vite alojado en **Vercel**. |
| Backend | Python + FastAPI con **despliegue previsto en Vercel**, sujeto a verificar compatibilidad técnica, límites y runtime. |
| Unidad de despliegue | Frontend y API acoplados en un proyecto (Vercel Services con `rewrites`, o proyecto único) para compartir dominio y evitar CORS; secreto solo en el backend, nunca con prefijo `VITE_`. |
| IA | Cohere consumido **desde el backend** mediante **LiteLLM en el VPS OVH** (API OpenAI-compatible); modelo configurado `command-a-03-2025` vía `COHERE_MODEL`. |
| Datos | Sin base de datos, historial ni panel administrativo; acceso público sin registro; sin CORS permisivo. |
| Criterio de ingeniería | Prioridad a gratuito/open source, arquitectura sencilla, no añadir servicios sin justificar. |
| Acceso al modelo | `LITELLM_BASE_URL` HTTPS sin credenciales embebidas y `LITELLM_API_KEY` solo en entorno del backend **[V-R]** (`config.py:81-104, 179-181`). |

### 1.2 Comprobado en el repositorio **[V-R]**

| Elemento | Evidencia |
|---|---|
| Frontend llama a `/api/analyze/message` con **URL relativa** (mismo origen). | `app/frontend/src/components/MessageAnalyzer.jsx:64` |
| Proxy de desarrollo de Vite: `/api` → `http://127.0.0.1:8000`; no es configuración de producción. | `app/frontend/vite.config.js:6-13` |
| El backend **no** tiene `CORSMiddleware`; no admite orígenes cruzados. | `app/main.py:39-53` (sin CORS en `app/`) |
| La aplicación FastAPI expone la variable de nivel superior `app = create_app()` (import al cargar el módulo). | `app/backend/app/main.py:28-56` |
| No existe `vercel.json`, `vercel.toml`, `Dockerfile` ni `Procfile` que configuren el despliegue. | Estructura de `app/` y del repositorio |
| Middleware de guarda: tamaño de cuerpo → `SERVICE_ENABLED` → rate limit sobre `/api/analyze/*`. | `app/backend/app/core/guard.py:132-179` |
| Limitador de ventana deslizante **en memoria del proceso/instancia** con `threading.Lock`. | `app/backend/app/core/protection.py:36-69` |
| Semáforo de concurrencia **en memoria de la instancia** (`BoundedSemaphore` por límite). | `protection.py:94-101`; `app/api/analysis.py:36-38,98-99` |
| Endpoint `def` síncrono (se ejecuta en el *threadpool* del runtime ASGI). | `app/api/analysis.py:26` |
| IP de cliente: por defecto `scope["client"][0]`; si se configura cabecera, toma la **última entrada válida**. | `protection.py:124-155` |
| Configuración cacheada por instancia (`lru_cache(maxsize=1)`). | `config.py:210-213` |
| Valores por defecto: `APP_ENV=development`, `SERVICE_ENABLED=true`, `RATE_LIMIT_REQUESTS=10`, `RATE_LIMIT_WINDOW_SECONDS=60`, `RATE_LIMIT_MAX_CLIENTS=10000`, `RATE_LIMIT_CLIENT_IP_HEADER` vacío, `MAX_CONCURRENT_ANALYSES=4`, `MAX_REQUEST_BODY_BYTES=65536`, `COHERE_TIMEOUT_SECONDS=30`. | `config.py:153-158, 176-206` |
| Cliente HTTP hacia LiteLLM sin reintentos ni redirecciones; timeout configurable 1–120 s; un cliente por petición. | `app/services/cohere_service.py:63-79, 265` |
| Sin capa de *logging* propia en el backend. | grep en `app/backend/app`: sin `logging` |
| `.env` y `.env.*` ignorados en Git salvo `.env.example`; `.vercel/` ignorado. | `app/.gitignore:1-4, 20-21` |
| `app/backend/.python-version` presente (Red Team indica 3.13). | Inventario de `app/backend`; auditoría Roja §2.2 |

### 1.3 Verificado en la documentación oficial de Vercel **[D-P]**

| Hecho | Fuente |
|---|---|
| FastAPI es framework backend soportado; Vercel lo detecta desde `requirements.txt`/`pyproject.toml` y carga la variable `app` de un *entrypoint* como `app.py`/`main.py`. | vercel.com/docs/frameworks/backend/fastapi · /docs/functions/runtimes/python |
| **Vercel Services** (frontend y backend en un mismo proyecto, con `rewrites` en `vercel.json`/`vercel.toml`) está en **Beta disponible en todos los planes**. | vercel.com/docs/services |
| En Services, un rewrite `/api/(.*)` hacia el servicio backend **conserva la ruta original**: `POST /api/analyze/message` llega al backend como `/api/analyze/message`. | vercel.com/docs/services/routing |
| **Firewall y Deployment Protection se aplican a las peticiones públicas de todo el despliegue**, incluidos los servicios enrutados. | vercel.com/docs/services |
| Los proyectos nuevos usan **Fluid compute** por defecto: una instancia puede atender **varias invocaciones concurrentes** (Node.js y Python); Vercel abre instancias nuevas cuando no hay capacidad libre (escalado automático). | vercel.com/docs/fluid-compute · /docs/fundamentals/what-is-compute · /docs/frameworks/backend/fastapi |
| Las invocaciones concurrentes de una misma instancia **comparten estado global/proceso**; los datos específicos de petición no deben residir en estado global. | vercel.com/docs/fluid-compute · /docs/functions |
| Límites de Vercel Functions — Hobby: duración máxima **300 s** (por defecto y máximo), memoria **2 GB / 1 vCPU**; Pro/Enterprise: hasta 4 GB / 2 vCPU y 800 s (1800 s en beta). | vercel.com/docs/limits · /docs/functions/limitations |
| Cuerpo de petición: **4,5 MB** por defecto (20 MiB en beta pública solo con Fluid compute + memoria Performance en Pro/Enterprise); por encima, `413 FUNCTION_PAYLOAD_TOO_LARGE` de plataforma. Respuesta: 4,5 MB salvo streaming. | vercel.com/docs/functions/limitations · /docs/errors/function_payload_too_large |
| Sistema de archivos de solo lectura con `/tmp` local a la instancia; archivos y estado en memoria no se comparten entre instancias ni persisten al detenerse. | vercel.com/docs/functions/runtimes · /docs/functions/limitations |
| Cabeceras de cliente: Vercel **sobrescribe `X-Forwarded-For` y no reenvía IPs externas** (anti-suplantación); `x-real-ip` es idéntica; `x-vercel-forwarded-for` es equivalente y no se ve afectada por un proxy situado por encima de Vercel. | vercel.com/docs/headers/request-headers |
| SDK Python: `vercel.functions.ip_address(request)` devuelve la IP de la petición **a partir de las cabeceras**. | vercel.com/docs/functions/functions-api-reference/vercel-sdk-python |
| WAF Rate Limiting: Hobby **1 regla por proyecto**, ventana fija, ventana **10 s–10 min**, claves incluidas **IP y JA4 Digest**, 1 000 000 de peticiones permitidas; Pro 40 reglas; Enterprise claves de cabecera/User-Agent y token bucket. Las reglas de rate limit cuentan dentro del total de reglas personalizadas (Hobby: 3). Respuesta por defecto al superar: **429**. | vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting · /docs/vercel-firewall/vercel-waf |
| Reglas de firewall (incluida `deny`, que devuelve `403` y **no llega a la aplicación**) y su publicación tienen efecto **sin necesidad de redesplegar**; las acciones son `log`, `challenge`, `deny`, `bypass`, `redirect`, `rate_limit`. | vercel.com/docs/vercel-firewall/vercel-waf/rule-configuration · /docs/vercel-firewall/firewall-observability |
| DDoS automático, bloqueo de IP y reglas personalizadas disponibles en todos los planes; el rate limiting es una función tarifada según plan (Hobby con 1 regla y el cupo indicado). | vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing |
| Variables de entorno con ámbitos Production/Preview/Development; variables «Secret/Sensitive» cuyo valor no se puede releer; **un cambio de variable no surte efecto hasta redesplegar**. | vercel.com/docs/environment-variables · /docs/environment-variables/sensitive-environment-variables |
| FastAPI en Vercel: tras `SIGTERM` hay como máximo 500 ms para limpieza (eventos `lifespan`). | vercel.com/docs/frameworks/backend/fastapi |
| SDK `@vercel/firewall` (`checkRateLimit`) está documentado para TypeScript/Node.js. | vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting-sdk |

### 1.4 Lo que todavía no se ha podido comprobar **[P]**

- Plan real de Vercel (Hobby/Pro/Enterprise) y si Vercel Services (beta) y su entrypoint funcionan en este repositorio.
- Compatibilidad efectiva de FastAPI con la estructura actual (`app/backend`, módulo `app.main:app`), versión de Python y detección automática en un despliegue de Preview.
- Si `scope["client"]` de FastAPI sobre el runtime Python de Vercel contiene la IP pública del cliente o una dirección interna (la documentación solo garantiza el dato por cabeceras).
- Cuota/rendimiento real de LiteLLM en VPS OVH y Cohere (concurrencia, RPM/TPM, si la instancia es compartida con otras herramientas —el mismo host/path `/ia/v1` aparece en `.opencode/opencode.json`—).
- Si `COHERE_MODEL=command-a-03-2025` está disponible y responde en la cuenta real (sin llamadas, NV-02).
- Si las variables nuevas (`RATE_LIMIT_*`, `MAX_CONCURRENT_ANALYSES`, `MAX_REQUEST_BODY_BYTES`, `RATE_LIMIT_CLIENT_IP_HEADER`) están documentadas en `.env.example` (no leído por política, NV-04).
- Número máximo de instancias concurrentes o cupo de invocaciones aplicable al plan (no localizado en la documentación consultada).
- Contenido real de `app/.env` (no leído por política) y estado de versionado (O-04 abierto según Red Team).

---

## 2. Flujo de red y proxies en la arquitectura Vercel

### 2.1 Flujo previsto (hipótesis a confirmar en Preview)

```text
Navegador
  │ HTTPS
  ▼
Vercel Edge / Firewall (CDN + WAF + DDoS)     ← primer y único proxy de cara al público
  │ rewrite interno  /api/(.*) → servicio backend (misma ruta)
  ▼
Vercel Function (FastAPI, Python, Fluid compute)
  │  instancia(s) con estado en memoria POR instancia
  │  HTTPS saliente (timeout 30 s, sin reintentos)
  ▼
LiteLLM en VPS OVH (API OpenAI-compatible) → Cohere command-a-03-2025
```

- **No existe origen propio, Nginx, Caddy, systemd ni redirección a servidor Ubuntu.** La revisión anterior queda descartada.
- Si se elige **Vercel Services** en un mismo proyecto, frontend y backend comparten dominio y las rutas `/api/...` llegan al backend sin quitar el prefijo **[D-P]**, con lo que el `fetch` relativo actual funciona sin CORS ni cambio de código **[V-R]**. Services está en **Beta en todos los planes [D-P]**; su disponibilidad y encaje con la estructura actual son **[P]**.
- Alternativa sin Services: proyecto backend en Vercel con dominio propio y rewrite desde el proyecto frontend o CORS explícito. Introduciría más configuración o cambios de código (CORS) innecesarios; **no recomendada** frente a Services/proyecto único.
- Todo el tráfico público pasa por el borde de Vercel: **no hay un endpoint de función al que un cliente externo pueda conectar saltándose el proxy** **[D-P]** (el acceso a URLs de despliegue/preview sigue pasando por Vercel y por Deployment Protection).

### 2.2 Cabeceras de cliente en Vercel

| Cabecera | Comportamiento documentado **[D-P]** | Uso recomendado para H-08 |
|---|---|---|
| `X-Forwarded-For` | Vercel la **sobrescribe** con la IP pública del visitante y **no reenvía IPs externas** (anti-suplantación). Puede verse afectada si hay un proxy por encima de Vercel. | Apta. Primera opción en ausencia de proxy por encima. |
| `X-Real-IP` | Idéntica a `X-Forwarded-For`. | Apta como alternativa. |
| `X-Vercel-Forwarded-For` | Idéntica, pero no se ve afectada si hay un proxy por encima de Vercel. | **Recomendada** por robustez; confirmar en Preview que llega presente. |
| `scope["client"]` de FastAPI | No documentado para el runtime Python de Vercel; `ip_address(request)` del SDK lee las **cabeceras**, no `scope["client"]`. | **No fiable por defecto** **[P]**: no usarlo como única clave sin verificar. |

**Consecuencia clave para H-08:** a diferencia de un despliegue con proxy propio, en Vercel **no hay que confiar en una cabecera que el cliente pudiera inyectar en un origen alcanzable directamente**, porque Vercel sobrescribe esas cabeceras en el borde. Basta con **apuntar la aplicación a la cabecera correcta** mediante configuración de entorno (`RATE_LIMIT_CLIENT_IP_HEADER`). No se necesita `ORIGIN_SECRET` ni restricción de origen propia.

---

## 3. Análisis de H-08 — Identificación del cliente en Vercel (CWE-770)

### 3.1 Comportamiento actual del código **[V-R]**

- `resolve_client_ip(scope, header_name)` (`protection.py:124-155`):
  - con `RATE_LIMIT_CLIENT_IP_HEADER` vacío → `scope["client"][0]`;
  - con cabecera configurada → última cabecera de ese nombre y, dentro de ella, **última entrada válida** como IP; si no hay IP válida → `scope["client"]`.
- La cabecera se valida como nombre HTTP (`config.py:107-116`) y el valor con `ipaddress.ip_address`.
- Evidencia previa de Red Team (no re-ejecutada): E-15 (sin cabecera configurada todos comparten cubo), E-16 (desalojo de cubos con `max_clients`), E-17 (con cabecera configurada usa la última entrada válida).

### 3.2 Escenarios en Vercel

| Escenario | Configuración | Efecto | Estado |
|---|---|---|---|
| S1 — `RATE_LIMIT_CLIENT_IP_HEADER` vacío en Vercel | Se usa `scope["client"]` | Si `scope["client"]` es la IP interna del runtime/proxy de Vercel, **todos los clientes de esa instancia comparten cubo** → 10 peticiones agotan el cupo de todos los atendidos por la instancia. Si fuese la IP pública, funcionaría por instancia. | **[H]/[P]** — no documentado; debe probarse en Preview |
| S2 — Cabecera configurada a `x-vercel-forwarded-for` (o `x-forwarded-for`) | Vercel sobrescribe la cabecera con la IP pública del visitante | Un cubo por IP, aislado por instancia (el limitador sigue siendo en memoria). Un cliente no agota el cupo de otro en la misma instancia; entre instancias, cada una tiene su contador. | **[D-P]** cabecera + **[H]** efecto conjunto; verificar en Preview |
| S3 — Cliente envía `X-Forwarded-For`/`X-Real-IP`/`X-Vercel-Forwarded-For` falsificados | Vercel **sobrescribe** XFF y no reenvía IPs externas | La IP falsificada no llega a la aplicación; **no hay evasión** por esta vía. | **[D-P]**; confirmar en Preview |
| S4 — Cliente rota IPv6 o comparte IP (CGNAT) | Cualquier defensa por IP | Rotación: cubos nuevos; CGNAT: usuarios legítimos comparten IP. El desalojo con `max_clients` (E-16) puede reiniciar cubos si un atacante inunda con muchas IPs. | **[H]** residual |
| S5 — Regla de rate limiting en WAF por IP | Borde de Vercel, contador global de plataforma | Un cubo global por IP antes de la función; un cliente no consume el cupo de otro. No depende de instancias ni de reinicios en frío. | **[D-P]**; eficacia sobre este proyecto **[P]** |

### 3.3 Veredicto H-08

- La **causa raíz** (cubo compartido) se elimina configurando `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for` (alternativa: `x-forwarded-for`) en las variables de entorno de Vercel. Es **configuración, no cambio de código**.
- La **eficacia** debe demostrarse en Preview/Producción: (a) dos clientes con IP distinta tienen cupos independientes; (b) una cabecera falsificada por el cliente no cambia la clave; (c) el 429 aparece antes o sin llamar al proveedor. Ver §13 (V-02, V-03, V-04).
- No se usa `scope["client"]` como suposición: hasta probar lo contrario, considerar H-08 **abierto** con la configuración actual (cabecera vacía).
- El límite por instancia sigue siendo local; la garantía global la aporta la regla WAF (§4). Las limitaciones de IP (IPv6, CGNAT) permanecen como residuales.

---

## 4. Análisis de H-01 — Rate limit en serverless (CWE-770)

### 4.1 Limitador actual y comportamiento en Vercel

- Ventana deslizante en memoria con `threading.Lock`, una por instancia y proceso (`protection.py:36-91`). **En Vercel no hay un único proceso**: la plataforma crea y recicla instancias según la carga y, con Fluid compute, cada instancia atiende varias invocaciones concurrentes compartiendo ese estado en memoria **[D-P]**.
- El estado en memoria **no se comparte entre instancias** y se pierde cuando una instancia se recicla o arranca en frío **[D-P]**. Por tanto, con el limitador solo:
  - el umbral efectivo es aproximadamente `10 × número de instancias activas` por IP (y se reinicia con instancias nuevas);
  - un mismo cliente puede repartir peticiones entre instancias y recibir más de 10/min;
  - el desalojo de cubos con `max_clients` (E-16) sigue siendo posible dentro de cada instancia.
- Además, mientras no se configuré la cabecera (H-08), cada instancia puede compartir un único cubo entre todos sus clientes → **indisponibilidad**.
- El limitador sí conserva valor como **segunda capa dentro de cada instancia** (protección ante ráfagas que superen el borde, y freno del proveedor en combinación con el semáforo).

### 4.2 Controles de frecuencia disponibles en la arquitectura

| Capa | Control | Datos oficiales | Estado |
|---|---|---|---|
| **Vercel — borde (primera línea)** | WAF Rate Limiting sobre la ruta `/api/analyze` | Todos los planes; Hobby: **1 regla por proyecto**, ventana fija **10 s–10 min**, claves IP y JA4, 1 000 000 de peticiones permitidas; Pro 40 reglas; Enterprise claves de cabecera/User-Agent y token bucket. Acción por defecto al superar: **429**; la regla se aplica en el borde del despliegue y puede publicarse sin redesplegar. | **[D-P]**; aplicación al proyecto concreto **[P]** |
| **Vercel — reglas personalizadas** | `deny`/`challenge`/`redirect` por ruta o método (p. ej. bloquear métodos distintos de POST en `/api/analyze/*` para evitar O-07) | Disponibles en todos los planes; Hobby hasta 3 reglas personalizadas en total (la regla de rate limit consume una). `deny` devuelve 403 y no llega a la aplicación. | **[D-P]** |
| **Vercel — DDoS** | Mitigación automática L3/L4/L7 y bloqueo de IP | Incluida en todos los planes. | **[D-P]** |
| **Vercel Functions** | Escalado automático y router que encola y modela el tráfico | No es un límite de frecuencia por cliente; no sustituye al rate limiting. | **[D-P]** |
| **Aplicación** | Limitador en memoria actual (`RATE_LIMIT_*`) | Activo por defecto; por instancia; en local verificado por Red Team (E-13/E-14/E-29). | **[V-R]** |
| **VPS LiteLLM** | Límites de clave/proveedor (RPM/TPM) | No consta configuración; sirve de última barrera de coste. | **[P]** |

No existe en la arquitectura un proxy propio donde aplicar `limit_req`/`limit_conn` (retirado de la versión anterior). El SDK `@vercel/firewall` está documentado para TypeScript/Node.js **[D-P]**; no se ha confirmado SDK Python, por lo que no se propone como control sin cambio de código.

### 4.3 ¿Puede un usuario agotar el cupo de los demás?

- **Con la configuración actual (cabecera vacía) y varias instancias o `scope["client"]` interno:** sí, cada instancia puede compartir cubo; cualquier cliente puede agotarlo para los demás **[H]**.
- **Con cabecera confiable + regla WAF por IP:** no a nivel de cubo global: la regla del borde cuenta por IP en un contador de plataforma; agotar el cupo de una IP no afecta a otra. Quedan compartidos los casos de CGNAT (varias personas tras una IP) y la rotación IPv6 puede eludir el conteo por IP **[H]** residual.
- El control del borde **no depende del número de instancias ni se reinicia con cold starts**, lo que resuelve la debilidad estructural del limitador en memoria **[D-P]**.

### 4.4 Configuración propuesta (sin implementar)

- **WAF Rate Limiting** en Vercel: regla sobre ruta `/api/analyze` (prefijo; cubre `/api/analyze/message` y futuros endpoints de análisis), acción `rate_limit`, clave `ip`, ventana **60 s**, límite **10 peticiones** (coherente con el valor por defecto de la aplicación), respuesta 429. En Hobby es la única regla de rate limit: suficiente para el endpoint actual y los futuros bajo el mismo prefijo.
- **Aplicación:** mantener el limitador en memoria con `RATE_LIMIT_REQUESTS=10`, `RATE_LIMIT_WINDOW_SECONDS=60`, `RATE_LIMIT_MAX_CLIENTS=10000` y `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for`. El borde es el límite global; la aplicación actúa como defensa en profundidad por instancia.
- **Opcional:** regla personalizada que bloquee métodos distintos de POST en `/api/analyze/*` (O-07); y una regla `deny`/`challenge` sobre `/api/analyze/*` como **contención inmediata** en caso de abuso (efecto sin redespliegue, a diferencia de `SERVICE_ENABLED`).

---

## 5. Análisis de H-05 — Concurrencia saliente en serverless (CWE-400)

### 5.1 Mecanismo actual y efecto de Fluid compute

- El semáforo `BoundedSemaphore` con `MAX_CONCURRENT_ANALYSES=4` es **por instancia**; el endpoint síncrono se ejecuta en el *threadpool* del runtime ASGI de esa instancia y el semáforo libera en `finally` (`analysis.py:36-38, 98-99`) **[V-R]**.
- Con Fluid compute, una instancia atiende **varias invocaciones concurrentes** y Vercel **añade instancias nuevas cuando no hay capacidad libre** **[D-P]**. Por tanto:
  - el máximo de llamadas simultáneas al proveedor no es global: es `4 × número de instancias activas` (y cada instancia puede reiniciarse) **[H]**;
  - el número de instancias no lo controla la aplicación; lo gobiernan la carga, el router de Vercel y los límites del plan **[D-P]/[P]**;
  - bajo una oleada distribuida (muchas IPs), el borde (WAF) no impide que se creen instancias y que cada una abra 4 llamadas al proveedor simultáneamente.
- No hay reintentos ni redirecciones (`httpx.Client`, `cohere_service.py:63-79`) → no hay amplificación por reintento **[V-R]**. Cada petición crea su propio cliente/conexión (sin pool compartido); dentro de una instancia coexisten hasta 4 conexiones salientes activas.
- El `503` de concurrencia consume cupo del limitador de frecuencia (residual reconocido por Red Team) **[V-R]**.

### 5.2 Límites y timeouts disponibles

| Control | Dónde | Valor/recomendación | Estado |
|---|---|---|---|
| Timeout de la llamada al proveedor | `COHERE_TIMEOUT_SECONDS` | 30 s por defecto (rango 1–120) | **[V-R]** |
| Duración máxima de la función | Vercel Functions | Hobby: 300 s (por defecto y máximo); Pro/Enterprise hasta 800 s | **[D-P]** |
| Margen proveedor vs función | — | 30 s < 300 s: la función no corta antes que el cliente HTTP; se conserva margen | **[D-P]** + **[V-R]** |
| Concurrencia saliente por instancia | `MAX_CONCURRENT_ANALYSES` | 4 por defecto; rango 1–100; el threadpool del runtime también acota | **[V-R]** |
| Concurrencia global hacia LiteLLM | LiteLLM / VPS OVH | **Debe fijarse en el proveedor** (límite de concurrencia/paralelismo por clave/modelo); es la única barrera real entre instancias | **[P]** |
| Tamaño de petición/respuesta | Vercel + aplicación | Vercel 4,5 MB; aplicación 64 KiB (previo al parseo); respuesta 4,5 MB (la aplicación devuelve JSON pequeño) | **[D-P]** + **[V-R]** |
| Memoria/CPU | Vercel Functions | Hobby 2 GB / 1 vCPU; suficiente para una llamada HTTP saliente y cuerpo ≤64 KiB | **[D-P]** |
| Límite de instancias concurrentes | Plan Vercel | No localizado en la documentación consultada | **[P]** |
| El cliente cierra la pestaña | Frontend | El backend sigue hasta agotar el timeout (no hay `AbortController` en el envío); solo afecta a cupo/duración, no a seguridad | **[V-R]** `MessageAnalyzer.jsx:64-68` |

### 5.3 Veredicto H-05

- La cota de 4 **por instancia** es correcta para proteger cada instancia, pero **no acota globalmente** al proveedor en un despliegue serverless. El techo máximo depende de cuántas instancias escale Vercel.
- La solución proporcionada y sin servicios nuevos es **fijar la concurrencia máxima en LiteLLM/VPS OVH** (límite de paralelismo y, si aplica, RPM/TPM de la clave) de forma coherente con `MAX_CONCURRENT_ANALYSES`. Si el proveedor solo admite un límite menor (p. ej. 2), reducir `MAX_CONCURRENT_ANALYSES` o asumir rechazos controlados `503/429`.
- Mantener `COHERE_TIMEOUT_SECONDS=30`; no subirlo salvo justificación medida (la duración máxima de la función en Hobby es 300 s).
- La regla WAF de §4 reduce la tasa de entrada y, con ella, la probabilidad de escalado por abuso trivial, pero **no sustituye** al límite del proveedor. Ambos son necesarios.
- H-05 queda **abierto con condiciones**: funciona en local (E-24) y por instancia; la garantía global depende de LiteLLM **[P]**.

---

## 6. Compatibilidad, límites y configuración de producción en Vercel

### 6.1 Compatibilidad técnica con Vercel

| Aspecto | Estado |
|---|---|
| FastAPI como framework soportado; entrada `app` de nivel superior (`app/main.py` actual cumple la forma) | **[D-P]** + **[V-R]** |
| Detección de `requirements.txt` y versión de Python (`.python-version` 3.13; Vercel admite 3.12–3.15 según preanálisis) | **[D-P]**; prueba en Preview **[P]** |
| Estructura monorepo `app/frontend` + `app/backend`: encaje con **Vercel Services** (Beta, todos los planes) o proyecto único | **[D-P]**; prueba en Preview **[P]** |
| Tamaño del paquete: dependencias mínimas (`fastapi`, `uvicorn`, `httpx`, `pydantic` y cierre); límite de bundle Python 500 MB (preanálisis) | **[D-P]** + **[V-R]** |
| Sin estado persistente ni sistema de archivos escribible (salvo `/tmp` local e efímero): la aplicación no persiste datos; solo contadores en memoria | **[D-P]** + **[V-R]** |
| Fluid compute por defecto en proyectos nuevos con concurrencia optimizada también para Python | **[D-P]** |
| Limpieza tras `SIGTERM`: 500 ms máximo (`lifespan`); la aplicación no registra `lifespan` ni recursos persistentes | **[D-P]** + **[V-R]** |
| CORS: innecesario con Services/mismo dominio; una separación de dominios exigiría `CORSMiddleware` (cambio de código de Yellow Team) | **[V-R]** |
| OCR futuro (Etapa 6): Tesseract/OpenCV podrían no ser viables en el runtime serverless (preanálisis §4, no confirmado); fuera del alcance actual | **[P]** |

**Conclusión de compatibilidad:** FastAPI sobre Vercel es **viable según la documentación** y las dependencias de la Etapa 3 son pequeñas; la compatibilidad efectiva (entrypoint en la estructura actual, Services beta, cabeceras recibidas, versión Python) **no está verificada** y requiere un despliegue de Preview autorizado **[P]**. No se asume desplegada.

### 6.2 Variables de entorno, producción y cambios

- `APP_ENV=production` debe definirse en las **Environment Variables de Vercel para Production** (y convencionalmente también en Preview si es accesible) y **redesplegar**: los cambios de variables no afectan a despliegues existentes hasta el siguiente despliegue **[D-P]**. Como la configuración se lee al importar cada instancia (`config.py:210-213`, `main.py:56`), cualquier cambio de variable **exige un nuevo despliegue** (o, como mínimo, nuevas instancias) — no es un interruptor en caliente **[V-R]**.
- Si `APP_ENV` no está definida antes de cargar el módulo, el valor por defecto es `development` y se expondrían `/docs`, `/redoc`, `/openapi.json` (H-06) **[V-R]**. Verificación obligatoria tras cada despliegue: las tres rutas deben dar **404** y `/api/health` **200**.
- `SERVICE_ENABLED=false` **no es inmediato**: requiere cambiar la variable y redesplegar **[D-P]**. Para **contención inmediata** es preferible una regla WAF `deny`/`challenge` sobre `/api/analyze/*`, que se publica y aplica sin redespliegue **[D-P]** (devuelve 403/desafío, distinto del 503 estático de la aplicación; el frontend muestra su mensaje genérico, aceptable en emergencia). Debe documentarse ambos procedimientos.
- Las variables críticas se definen en el ámbito **Production**; `LITELLM_API_KEY` como variable **Secret/Sensitive** (valor no releíble) **[D-P]**. Nunca `VITE_*` para secretos; la clave solo la usa el backend. No se copian valores en informes.
- `_load_env_file` (`config.py:31-58`) solo lee `app/.env` si la variable no existe en el entorno; en Vercel las variables del proyecto tienen prioridad. **No debe subirse `app/.env` al despliegue**; el repositorio ya lo ignora (`app/.gitignore:1-4`) **[V-R]**.
- Un valor inválido (`ConfigurationError`) hace fallar la inicialización de la función; Vercel devolvería un error de invocación (500 de plataforma), no una respuesta abierta. Debe verificarse con configuración inválida en Preview y comprobarse en los logs **[H]**.

### 6.3 Límites de tamaño de petición

| Capa | Límite | Efecto | Estado |
|---|---|---|---|
| Vercel (borde) | 4,5 MB por defecto (20 MiB solo beta y Pro/Enterprise con Fluid compute + memoria Performance) | Por encima devuelve `413 FUNCTION_PAYLOAD_TOO_LARGE` de plataforma; no llega a la función | **[D-P]** |
| Aplicación (`RequestGuardMiddleware`) | `MAX_REQUEST_BODY_BYTES=65536` (64 KiB), rango 1 KiB–10 MiB | `413` JSON estático en español antes de rutar y sin llamar al proveedor | **[V-R]**; E-23 Red Team |
| Negocio | Mensaje de 5.000 caracteres ≈ hasta ~20 KB en UTF-8 (O-08) | 64 KiB es holgado y suficiente; no bajar de ~32 KiB | **[H]** |
| Respuesta | Vercel 4,5 MB (salvo streaming) | Irrelevante: la respuesta es un `AnalysisResult` pequeño | **[D-P]** |

El `413` del borde de Vercel y el de la aplicación tienen cuerpos distintos; el frontend mapea por **código HTTP 413** (`MessageAnalyzer.jsx:7-14`), por lo que el contrato de experiencia no se rompe. Para el MVP de texto, el límite real efectivo es el de 64 KiB de la aplicación; el de 4,5 MB es la red de seguridad de plataforma. Si en etapas futuras se añade imagen/OCR, habrá que revisar estos límites (fuera del alcance actual).

### 6.4 Documentación de variables nuevas sin secretos

No se ha abierto `app/.env.example` por política (NV-04 sigue abierta) **[P]**. El responsable debe confirmar que figuren con valores ficticios o comentarios los nombres listados en §10, sin ningún secreto real y sin prefijos `VITE_` salvo la URL pública del frontend (que no es secreta). `LITELLM_BASE_URL` no es secreto pero sí infraestructura interna; `LITELLM_API_KEY` es secreto y solo se provisiona en Vercel (Sensitive).

### 6.5 Telemetría y continuidad (recomendación Blue)

- La aplicación no emite eventos de seguridad propios (sin `logging`) **[V-R]**. En Vercel existen logs de invocación/función y observabilidad del Firewall (cada registro incluye `wafAction`, estado HTTP, ruta; los filtros dependen del plan) **[D-P]**. La retención y los campos disponibles dependen del plan **[P]**.
- Recomendación (no implementada): usar la observabilidad WAF/Function de Vercel para vigilar **429 del borde, 403 de reglas de bloqueo, 413, 5xx de función y errores del proveedor**; definir alertas o revisión periódica sobre picos de bloqueos y tasa de error; no registrar cuerpos ni secretos (la aplicación no lo hace; no añadir logging de cabeceras ni texto). Emitir eventos estructurados de seguridad con correlación requiere cambio de código de Yellow Team, fuera de este encargo. El coste/almacenamiento de logs según plan **[P]**.
- **Continuidad:** sin base de datos ni estado persistente, el RPO de datos de usuario no aplica; el estado operativo es la configuración del proyecto Vercel (variables, reglas WAF, `vercel.json`) y los secretos. No hay copias definidas de esa configuración **[P]**; como mínimo, `vercel.json` versionado en Git y el resto documentado en el procedimiento. RTO dependiente de la plataforma Vercel; dependencias críticas: Vercel, VPS LiteLLM/OVH, cuenta Cohere. Un fallo del proveedor devuelve 502/503/504 controlados sin inventar resultado **[V-R]**.

---

## 7. Qué se puede aplicar directamente en Vercel y qué exigiría cambio de aplicación

| Medida | ¿Directa en Vercel / configuración? | ¿Requiere cambio de código? | Notas |
|---|---|---|---|
| `APP_ENV=production` y `SERVICE_ENABLED` | **Sí** (Environment Variables + redespliegue) | No | Configuración por entorno; no hay hot reload |
| `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for` (H-08) | **Sí** (variable de entorno) | No | El código ya soporta cabecera configurable y valida IP |
| Parámetros `RATE_LIMIT_*`, `MAX_CONCURRENT_ANALYSES`, `MAX_REQUEST_BODY_BYTES`, `COHERE_TIMEOUT_SECONDS` | **Sí** (Environment Variables) | No | Ya existen en `config.py` |
| Regla WAF Rate Limiting en `/api/analyze` (H-01) | **Sí** (panel Firewall / CLI / API) | No | Hobby: 1 regla; efecto global sin redespliegue |
| Regla WAF `deny`/`challenge` para emergencia o métodos no POST | **Sí** | No | Hasta 3 reglas personalizadas en Hobby; `deny` no llega a la app |
| Protección DDoS, bloqueo de IP, Deployment Protection de Preview | **Sí** | No | DDoS e IP blocking incluidos en todos los planes |
| Rewrite `/api/(.*)` → servicio backend (Services) en `vercel.json` | **Sí** (configuración de proyecto en el repositorio) | No | Necesario para mismo origen; beta en todos los planes; conserva la ruta |
| Variables Secret/Sensitive para `LITELLM_API_KEY` | **Sí** | No | Valor no releíble; solo entorno Production (y Preview si procede) |
| Concurrencia global hacia LiteLLM (H-05) | **Sí en el VPS LiteLLM** (configuración del proveedor de IA) | No | Única barrera real entre instancias; requiere acceso al VPS |
| Uso de `vercel.functions.ip_address(request)` en lugar de leer la cabecera | No | **Sí (opcional)** | Alternativa a la variable; no necesaria si la cabecera configurada funciona |
| Limitador global compartido (Redis/Upstash) | No | **Sí** | No recomendado ahora; añade servicio |
| CORS si frontend/backend van en dominios distintos | No | **Sí** | Evitable usando Services/mismo proyecto |
| Logging estructurado y eventos de seguridad propios | No | **Sí** | Recomendable a futuro; no bloquea este encargo |
| `AbortController` en el frontend | No | **Sí** | Mejora de UX/cupo, no de seguridad |

**Conclusión:** las dos medidas que resuelven H-08 y aportan el límite global de H-01 (**cabecera confiable configurada + regla WAF**) y la alineación de H-05 (**límite en LiteLLM + parámetros de entorno**) se aplican **sin modificar el código de la aplicación**. No se necesita introducir ningún servicio adicional.

---

## 8. Comparación de alternativas (sin implementar)

| Criterio | 1. Rate limiting en Vercel WAF (borde) | 2. Cabecera de cliente confiable de Vercel (`RATE_LIMIT_CLIENT_IP_HEADER`) | 3. Almacén compartido (Redis/Upstash) | 4. Mantener solo el limitador en memoria por instancia |
|---|---|---|---|---|
| Qué resuelve | Límite **global por IP** antes de la función; H-01 multi-instancia; abuso trivial; contención inmediata | **H-08**: identifica correctamente al cliente y evita cubo compartido | Contadores/semáforos globales exactos entre instancias | Nada global: solo protege ráfagas dentro de una instancia |
| Seguridad | Alta en el borde; independiente de instancias y reinicios. Limitada por plan (Hobby: 1 regla, ventana fija 10 s–10 min, claves IP/JA4); no limita concurrencia saliente por sí sola; no evita CGNAT/IPv6 | Alta dentro de Vercel: Vercel sobrescribe XFF y no reenvía IPs externas; no hay origen directo que suplantar. Sigue siendo por instancia el contador resultante | Buena si se protege (TLS, credenciales) y se decide fallo cerrado/abierto; añade dependencia externa y procesa IPs de clientes; requiere cambio de código | **Insuficiente**: el límite efectivo se multiplica por instancias y se reinicia en frío |
| Coste | Incluido en Hobby: 1 regla y 1 000 000 peticiones permitidas; funciones tarifadas según plan **[D-P]**; 0 € adicionales si el plan lo cubre | **0 €** (variable de entorno) | Plan gratuito limitado; coste/gestión si crece; mayor complejidad | 0 € |
| Complejidad operativa | Baja: configuración en Firewall/CLI; sin redespliegue para cambios de regla | **Muy baja**: una variable y redespliegue | **Alta**: aprovisionar, secretos, red, monitorización, salud, código | Muy baja, pero no cumple el objetivo |
| Mantenimiento | Bajo (plataforma) | Muy bajo | Medio-alto | Bajo |
| Adecuación al proyecto | **Alta como primera línea** | **Alta e imprescindible** para que el limitador de la aplicación sea justo | **Baja hoy**: sin necesidad de contadores exactos compartidos si el borde limita y LiteLLM acota concurrencia | **Baja** como único control |
| Riesgo de complejidad innecesaria | No | No | **Sí** (contradice el criterio del dossier) | No, pero deja H-01/H-08/H-05 abiertos |

**Conclusión:** combinación **2 + 1 + 4 como defensa en profundidad** (cabecera confiable + regla WAF global + limitador en memoria como segunda capa por instancia). La alternativa 3 no está justificada hoy; solo tendría sentido si se necesitara un contador exacto compartido entre instancias por requisito de negocio, lo que exigiría cambio de código y un servicio nuevo.

---

## 9. Solución recomendada y justificación

**Recomendación proporcionada, sin servicios adicionales y sin cambios de código:**

1. **Mismo proyecto con Vercel Services** (o proyecto único con rewrite `/api`): frontend React/Vite y backend FastAPI en el mismo dominio; las rutas `/api/...` se conservan y no hace falta CORS. Verificar en Preview la compatibilidad del *entrypoint* FastAPI y que Services beta está disponible en el plan **[D-P]/[P]**.
2. **H-08:** fijar `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for` (si en la prueba de Preview no llegara presente, `x-forwarded-for`). Vercel sobrescribe esas cabeceras en el borde y no existe origen directo alcanzable; el cliente no puede elegir su clave. La aplicación ya implementa la validación de IP y el uso de la última entrada válida.
3. **H-01:** crear **una regla WAF Rate Limiting** en Vercel sobre la ruta `/api/analyze` (prefijo), acción `rate_limit` (429 por defecto), clave `ip`, ventana 60 s, límite 10 peticiones. Es el límite global por cliente, no depende de instancias y no se reinicia. Mantener el limitador en memoria de la aplicación como segunda capa con los valores por defecto.
4. **H-05:** fijar la **concurrencia máxima en LiteLLM/VPS OVH** (límite de paralelismo por clave/modelo) coherente con `MAX_CONCURRENT_ANALYSES=4`; mantener `COHERE_TIMEOUT_SECONDS=30` (muy por debajo de los 300 s de duración máxima de Hobby); sin reintentos. Si el VPS solo admite menos paralelismo, reducir `MAX_CONCURRENT_ANALYSES`.
5. **Configuración de producción:** `APP_ENV=production`, `SERVICE_ENABLED=true`, variables de límites y secretos como Sensitive en Vercel; redesplegar tras cualquier cambio; comprobar tras el despliegue **404** en `/docs`, `/redoc`, `/openapi.json`, `200` en `/api/health`, comportamiento de `429` y `413`, y ausencia de datos sensibles en logs.
6. **Contención inmediata:** documentar el procedimiento con regla WAF `deny`/`challenge` sobre `/api/analyze/*` (efecto sin redespliegue) como alternativa rápida a `SERVICE_ENABLED=false` (que exige redesplegar). Opcionalmente, regla para bloquear métodos distintos de POST en `/api/analyze/*` (Hobby permite hasta 3 reglas personalizadas en total, la de rate limit incluida).
7. **No hacer:** no añadir Redis/Upstash; no añadir proxy propio ni servidor Ubuntu; no implementar CORS abierto; no usar `scope["client"]` como fuente de IP sin verificarlo; no confiar en `X-Forwarded-For` si se antepone un proxy/CDN delante de Vercel (en ese caso usar `x-vercel-forwarded-for` y revisar la cadena).

**Por qué es proporcionada:** usa solo capacidades de la plataforma ya prevista (Vercel Firewall/Services/variables) y la configuración existente del código; no añade servicios ni dependencias; deja el limitador en memoria como respaldo en lugar de sustituirlo por infraestructura pesada; y concentra la garantía global donde corresponde (borde de Vercel para frecuencia, VPS LiteLLM para concurrencia saliente).

**Advertencia de evidencia:** todo lo anterior es una **recomendación no implementada**. Que una regla exista o una variable esté definida no demuestra su eficacia; las pruebas V-01 a V-10 de §13 deben ejecutarse en Preview/entorno autorizado antes de declarar los controles como verificados.

---

## 10. Variables de configuración necesarias

Ningún valor es un secreto real. Los secretos se provisionan en Vercel como variables **Secret/Sensitive** del ámbito Production (y Preview si aplica); nunca en el repositorio, en informes ni con prefijo `VITE_`.

| Variable | Finalidad | Valor recomendado | ¿Secreto? | Estado |
|---|---|---|---|---|
| `APP_ENV` | Desactivar docs/redoc/openapi | `production` | No | **[V-R]** debe existir antes de cargar `app.main`; redesplegar tras cambio |
| `SERVICE_ENABLED` | Interruptor de servicio | `true` (explícito) | No | **[V-R]** requiere redespliegue; contingencia inmediata vía WAF |
| `LITELLM_BASE_URL` | Endpoint LiteLLM del VPS OVH | URL HTTPS ya acordada (sin credenciales) | No | **[V-R]** validada en `config.py:81-104`; valor real **[P]** |
| `LITELLM_API_KEY` | Autenticación en LiteLLM | Gestionada como Secret en Vercel | **Sí** | **[D-P]**; nunca `VITE_*`; rotación **[P]** |
| `COHERE_MODEL` | Modelo a invocar | `command-a-03-2025` (previsto) | No | **[D]**; disponibilidad real **[P]** |
| `COHERE_TIMEOUT_SECONDS` | Timeout de la llamada al proveedor | `30` (rango 1–120) | No | **[V-R]**; holgado frente a 300 s de función |
| `COHERE_MAX_TOKENS` | Cota de salida | `700` (rango 64–2048) | No | **[V-R]** |
| `COHERE_TEMPERATURE` | Temperatura | `0.2` | No | **[V-R]** |
| `RATE_LIMIT_CLIENT_IP_HEADER` | Cabecera confiable para la IP del cliente | `x-vercel-forwarded-for` (alternativa: `x-forwarded-for`) | No | **[V-R]** por defecto vacío; **cambio clave de H-08**; verificar en Preview |
| `RATE_LIMIT_REQUESTS` | Peticiones por ventana y cliente (por instancia) | `10` | No | **[V-R]** alinear con la regla WAF |
| `RATE_LIMIT_WINDOW_SECONDS` | Ventana deslizante | `60` | No | **[V-R]** |
| `RATE_LIMIT_MAX_CLIENTS` | Tope de cubos por instancia | `10000` | No | **[V-R]**; desalojo al superar (E-16) |
| `MAX_CONCURRENT_ANALYSES` | Semáforo por instancia | `4` (o menor si LiteLLM admite menos) | No | **[V-R]** rango 1–100 |
| `MAX_REQUEST_BODY_BYTES` | Límite temprano de cuerpo | `65536` (no menos de ~32768) | No | **[V-R]** rango 1 KiB–10 MiB; O-08 |
| `VITE_API_BASE_URL` (frontend) | Base de la API | `/api` (mismo origen) | No | Referencia del dossier; el componente actual usa `/api` literal; la URL pública no es secreta |
| Regla WAF (configuración, no variable) | Rate limiting de borde en `/api/analyze` | Ventana 60 s, 10 peticiones, clave IP, acción rate_limit | No | **Configuración Vercel**, no variable de entorno; **[D-P]** |

Variables retiradas respecto a la versión anterior: `ORIGIN_SECRET` y `FORWARDED_ALLOW_IPS`/`--forwarded-allow-ips` (solo aplicaban a un origen Ubuntu con proxy propio, inexistente en la arquitectura del dossier).

**Pendiente:** confirmar documentación de las variables de protección en `app/.env.example` con valores ficticios (NV-04) **[P]**.

---

## 11. Riesgos que permanecen abiertos

| ID | Riesgo residual | Condición / estado | Mitigación recomendada |
|---|---|---|---|
| R-11 | **H-08 abierto**: con `RATE_LIMIT_CLIENT_IP_HEADER` vacío, el limitador puede usar `scope["client"]` interno de Vercel y compartir cubo por instancia (o no identificar por cliente) | **Abierto** hasta configurar y probar la cabecera en Preview | `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for` + V-02/V-03/V-04 |
| R-12 | **H-01 no global**: el limitador en memoria es por instancia, se multiplica con el escalado y se reinicia en frío | **Abierto** hasta activar la regla WAF y verificar | Regla WAF `/api/analyze` por IP (10/60 s) como límite global; app como segunda capa |
| R-13 | **H-05 no global**: el semáforo es por instancia (4 × instancias); el techo real hacia LiteLLM depende del escalado automático | **Abierto** hasta fijar límite en LiteLLM | Límite de concurrencia en LiteLLM/VPS; ajustar `MAX_CONCURRENT_ANALYSES`; V-08 |
| R-14 | **Capacidad desconocida del VPS LiteLLM/Cohere** y posible instancia compartida (mismo host/path en `.opencode/opencode.json`) | **Pendiente de información** | Confirmar límites y aislamiento con el responsable del VPS |
| R-15 | **Protección de plataforma no verificada en el plan real**: Hobby solo 1 regla de rate limit, ventana fija, claves IP/JA4; cupo de peticiones; la regla no evita del todo CGNAT/IPv6 | **Pendiente/abierto** | Confirmar plan; aceptar residual para prototipo; valorar JA4 si se observa abuso |
| R-16 | **Contención de emergencia no documentada**: `SERVICE_ENABLED` requiere redespliegue y no es inmediato | **Abierto** | Documentar regla WAF `deny`/`challenge` sobre `/api/analyze/*` |
| R-17 | **Sin telemetría de seguridad propia ni alertas configuradas**; observabilidad y retención de Vercel dependen del plan | **Abierto** | Configurar/revisar observabilidad WAF y de funciones; alertas/umbrales; sin cuerpos ni secretos |
| R-18 | **Compatibilidad con Vercel no verificada**: entrypoint FastAPI en la estructura actual, Services beta, Python 3.13, cabeceras recibidas y `scope["client"]` | **Pendiente de comprobar** en Preview | Despliegue de Preview autorizado y pruebas V-01 a V-10 |
| R-19 | **Exposición de docs si `APP_ENV` no está definida antes del arranque** (H-06) | **Pendiente de verificar** tras despliegue | `APP_ENV=production` + comprobar 404 en tres rutas |
| R-20 | **Gestión de secretos y copia de la configuración operativa**: custodia/rotación de `LITELLM_API_KEY`, copias de variables y reglas WAF no definidas; RTO/RPO sin documentar | **Pendiente de decisión** | Secret en Vercel; `vercel.json` versionado; procedimiento de configuración y recuperación documentado |
| R-21 | **CORS** si finalmente se separan dominios en lugar de usar Services/mismo proyecto | **Pendiente de decisión** | Mantener mismo origen; si no, CORS restrictivo por Yellow Team |
| R-22 | **Trazabilidad/CI pendiente** (O-04/O-10/NV-03): cambios de tests sin commit y ausencia de pipeline/escaneo de dependencias | **Abierto**; corresponde a Purple/coordinación | Cerrar O-04 y añadir CI (fuera de este encargo) |

Riesgos previos fuera de este alcance que siguen vigentes: H-03 semántico (Red/Purple, NV-02), O-03 contrato de errores y pruebas de frontend (Yellow/Purple), O-06/O-10 (Purple).

---

## 12. Decisiones que requieren autorización del usuario

Ninguna se ha ejecutado. Todas requieren autorización expresa:

1. **Confirmar Vercel Services (beta) o proyecto único con rewrite `/api`** como forma de despliegue del frontend y el backend en el mismo dominio; y confirmar el plan de Vercel disponible (Hobby/Pro) por su efecto en reglas WAF, cupo y límites.
2. **Aprobar la creación de la regla WAF Rate Limiting** en `/api/analyze` (clave IP, 10 peticiones/60 s, acción rate_limit) y, opcionalmente, reglas personalizadas de método o de contención inmediata. Es configuración en Vercel, no código.
3. **Aprobar la configuración de variables de entorno** en Vercel y el redespliegue correspondiente: `APP_ENV=production`, `SERVICE_ENABLED=true`, `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for`, límites por defecto y `LITELLM_API_KEY` como Secret/Sensitive.
4. **Aportar la información del VPS LiteLLM/Cohere** (concurrencia máxima, RPM/TPM, cuota, si se comparte con el editor) y autorizar la configuración de su límite de paralelismo; confirmar `COHERE_MODEL=command-a-03-2025`.
5. **Autorizar la verificación en Preview/entorno desplegado** de la compatibilidad FastAPI y de las pruebas V-01 a V-10 (§13), antes de declarar controles verificados.
6. **Aprobar la actualización documental** de `.env.example` y documentación de variables (sin secretos) una vez verificado su estado actual, y el procedimiento de contingencia (WAF vs `SERVICE_ENABLED`) y de recuperación/configuración.
7. **Confirmar que no se avanza a la siguiente etapa** ni se modifica código; cualquier cambio de CORS, logging estructurado, `ip_address` del SDK o almacén compartido corresponde a Yellow Team con transferencia independiente si el usuario lo decide más adelante.

---

## 13. Verificación diseñada (no ejecutada)

Pruebas para el entorno de Preview/despliegue autorizado. Ninguna se ha ejecutado; separan configuración presente de eficacia demostrada.

| ID | Prueba | Resultado esperado | Estado |
|---|---|---|---|
| V-01 | `GET /docs`, `/redoc`, `/openapi.json` en Production con `APP_ENV=production` | `404` en las tres; `/api/health` `200` | Diseñada, no ejecutada |
| V-02 | Dos IPs públicas distintas; cliente A supera el límite | A recibe `429` (borde y/o app); B sigue recibiendo `200` (sin cubo compartido) | Diseñada, no ejecutada |
| V-03 | Cliente envía `X-Forwarded-For`, `X-Real-IP` y `X-Vercel-Forwarded-For` falsificados | La clave del limitador corresponde a la IP real sobrescrita por Vercel; no se gana cupo extra | Diseñada, no ejecutada |
| V-04 | Comparar comportamiento con `RATE_LIMIT_CLIENT_IP_HEADER` vacío y configurado (observando límites con dos clientes) | Con la cabecera configurada, aislamiento por cliente; documentar qué usa `scope["client"]` por defecto en Vercel | Diseñada, no ejecutada |
| V-05 | Oleada de peticiones desde varias IPs simultáneas / comprobar instancias y 429 del borde | La regla WAF limita por IP en el borde independientemente de instancias; confirmar que las peticiones limitadas no ejecutan la función (o documentar el comportamiento real) | Diseñada, no ejecutada |
| V-06 | `SERVICE_ENABLED=false` + redespliegue | `503` estático, proveedor no invocado, `/api/health` `200`, sin fuga de configuración | Diseñada, no ejecutada |
| V-07 | Cuerpo de 100 KiB (app) y >4,5 MB (borde) | `413` en ambos casos; en el primero JSON estático de la app; sin llamada al proveedor | Diseñada, no ejecutada |
| V-08 | Concurrencia con límite en LiteLLM y varias instancias / llamadas lentas simuladas | Ninguna llamada por encima del límite fijado en el VPS; excesos rechazados de forma controlada; liberación tras finalizar y tras excepción | Diseñada, no ejecutada |
| V-09 | Revisión de cabeceras y respuestas de `/api/*` en Preview | Sin caché de respuestas de usuario, sin cabeceras innecesarias que revelen tecnología/versiones; contrato 413/429/503/502/504 intacto | Diseñada, no ejecutada |
| V-10 | Revisión de logs/observabilidad del Firewall y funciones tras V-02/V-03/V-06 | Eventos registrados con estado y acción WAF, sin cuerpos ni secretos; retención y alertas operativas definidas | Diseñada, no ejecutada |

---

## Anexo A — Plantilla 02 (Despliegue, hardening y telemetría) cumplimentada

**Flujo:** Yellow Team / AppSec → Blue Team.

### 1. Identificación y versión
- **Proyecto / aplicación:** ProtegeMe AI (frontend React/Vite + backend FastAPI, despliegue Vercel).
- **Repositorio:** `F:\Proyectos\Protegeme_IA` (carpeta `app/`).
- **Rama y commit exactos:** `main`; Red Team declara base `c13e02a` con cambios de árbol de trabajo (O-04 abierto). Blue no ha ejecutado Git **[P]**.
- **Versión de la aplicación:** `0.1.0` (`app/main.py:16`).
- **Entorno:** desarrollo local verificado; Preview/Producción **no verificados** **[P]**.
- **Responsable de entrega:** Yellow Team / Red Team (informes Etapa 3).
- **Fecha:** 22-12-2026.

### 2. Arquitectura y exposición
- **Infraestructura y sistema operativo:** Vercel (plataforma gestionada; entorno de ejecución Python); no hay servidor Ubuntu ni sistema operativo propio **[D]**.
- **Servidor web / proxy inverso:** Vercel Edge (CDN, WAF, DDoS) como único proxy de entrada **[D-P]**.
- **Contenedores u orquestador:** no; Vercel Functions con Fluid compute **[D-P]**.
- **Exposición de red:** pública a través de Vercel (Services/proyecto único); sin origen propio **[D]**.
- **Terminación TLS:** en Vercel **[D]**.
- **Usuario y privilegios de ejecución:** gestionados por la plataforma; sin privilegios propios **[D]**.
- **Servicios y puertos expuestos:** dominio Vercel con `/api/*` enrutado al servicio backend; sin otros puertos **[D]**.
- **Dependencias:** LiteLLM en VPS OVH (HTTPS) → Cohere `command-a-03-2025`; sin base de datos ni colas; variables/Secret de Vercel **[D]/[V-R]**.
- **Flujo:** §2.1 de este informe.

### 3. Controles externos y riesgos residuales

| ID | Control / riesgo | Capa | Estado | Evidencia |
|---|---|---|---|---|
| R-11 | Identificación de cliente (H-08) | Vercel + app (variable) | **Pendiente** (recomendado) | §3, §9 |
| R-12 | Límite global de frecuencia (H-01) | Vercel WAF + app | **Pendiente** (recomendado) | §4, §9 |
| R-13 | Concurrencia global hacia LiteLLM (H-05) | VPS IA + app | **Pendiente** de datos del proveedor | §5 |
| R-15 | Limitaciones de plan (reglas WAF, cupo) | Vercel | **Pendiente de información** | §4.2 |
| R-19 | Desactivación de OpenAPI (H-06) | Variable `APP_ENV` | **Pendiente** de verificar tras despliegue | `main.py:36,43-45` |
| R-16 | Contención inmediata (WAF deny vs `SERVICE_ENABLED`) | Vercel WAF / variable | **Pendiente** de procedimiento | §6.2 |
| R-17 | Telemetría, alertas y retención | Plataforma Vercel | **Pendiente** | §6.5 |
| R-18 | Compatibilidad FastAPI/Services/Python | Vercel Preview | **Pendiente** de prueba | §6.1 |
| R-20 | Secretos, configuración y recuperación | Vercel/coordinación | **Pendiente** de decisión | §11 |

### 4. Límites operativos requeridos

| Control | Valor y unidad | Capa | Evidencia |
|---|---|---|---|
| Tamaño máximo de petición | 65 536 B app (por defecto); 4,5 MB Vercel; 20 MiB solo beta Pro/Enterprise | App / plataforma | `config.py:202-206` **[V-R]**; Vercel **[D-P]** |
| Tamaño máximo de subida | No aplica en Etapa 3 (solo JSON); OCR futuro pendiente | — | — |
| Timeout conexión/lectura/ejecución | Proveedor 30 s (`COHERE_TIMEOUT_SECONDS`); función 300 s Hobby | App / Vercel | `cohere_service.py:77` **[V-R]**; Vercel **[D-P]** |
| Concurrencia máxima | 4 por instancia (`MAX_CONCURRENT_ANALYSES`); límite global pendiente en LiteLLM | App / VPS IA | `analysis.py:36-38` **[V-R]** |
| Límites CPU y memoria | Hobby 2 GB / 1 vCPU; Pro hasta 4 GB / 2 vCPU | Vercel | **[D-P]** |
| Frecuencia máxima | 10 peticiones/60 s por IP (app por instancia) + regla WAF 10/60 s por IP (global, propuesta) | App / Vercel | `config.py:153-158` **[V-R]**; WAF **[D-P]** |
| Cuotas / almacenamiento | Sin persistencia; LiteLLM/Cohere **[P]** | VPS IA | — |

**Operaciones costosas:** cada `POST /api/analyze/message` invoca un LLM externo (cuota/coste) y mantiene una invocación de función hasta 30 s de timeout.

### 5. Secretos y datos sensibles
- **Credenciales requeridas:** `LITELLM_API_KEY` (secreto); sin valores en este informe. No se requiere `ORIGIN_SECRET` en arquitectura Vercel.
- **Mecanismo de inyección:** Environment Variables de Vercel con ámbito Production (y Preview si procede); `LITELLM_API_KEY` como Secret/Sensitive; sin prefijo `VITE_`; no desplegar `app/.env` **[D-P]/[V-R]**.
- **Custodia/rotación:** **[P]** — decisión del usuario (R-20). Las variables Sensitive no se pueden releer en el panel **[D-P]**.
- **Datos que nunca deben registrarse:** claves, cabeceras de autorización, texto de los mensajes, IPs más allá de lo mínimo con retención.
- **Rutas de escritura:** no definidas; sin persistencia; `/tmp` local por instancia no usado por la aplicación **[V-R]/[D-P]**.
- **Procedimiento ante exposición:** preservar evidencia, evaluar alcance, revocar/rotar con autorización y auditar accesos.

### 6. Telemetría y detección
- **Estado:** sin telemetría propia; solo logs de Vercel Functions/Firewall **[V-R]/[D-P]/[P]**.
- **Eventos recomendados:** 429 del borde y de la app, 403 de reglas WAF, 413 de app/borde, 5xx de función, errores de proveedor (502/503/504), fallos de inicialización por configuración.
- **Formato y correlación:** nativo de Vercel (request ID de la plataforma); el logging estructurado propio requiere cambio de código (Yellow).
- **Protección:** no registrar cuerpos ni secretos; limitar retención/almacenamiento según plan; si se añade logging, sanitizar datos del usuario (CWE-117) y limitar tasa de eventos repetidos.
- **Alertas propuestas:** pico de 429/403 en Firewall, tasa de 5xx de función, ausencia de `/api/health`, errores sostenidos del proveedor.
- **Evidencia:** pendiente de despliegue y V-10.

### 7. Continuidad y recuperación
- **Copias:** configuración de proyecto (`vercel.json` versionado) y variables/reglas documentadas; no hay datos de usuario persistidos **[P]**.
- **Última restauración probada:** no existe procedimiento.
- **RTO/RPO:** **[P]** — sin datos persistidos el RPO de datos no aplica; RTO dependiente de Vercel y de la reprovisión de variables/reglas.
- **Dependencias críticas:** Vercel, VPS LiteLLM/OVH, cuenta Cohere.
- **Procedimiento de recuperación:** **[P]** — a documentar (redespliegue, variables, reglas WAF, verificación de V-01/V-06).

### 8. Entrega de Blue Team: evidencia por control (estado actual)

| Control | Riesgo que reduce | Recurso / parámetro | Estado | Prueba | Resultado/evidencia |
|---|---|---|---|---|---|
| Limitador en memoria | H-01 | `protection.py:36-69`; `guard.py:161-178`; `RATE_LIMIT_*` | **Implementado y verificado en local** (Red Team E-13/E-14/E-15/E-29); **no verificado en Vercel** | E-13/E-14/E-15/E-29 | Parcial: por instancia, sin cabecera configurada |
| Semáforo de concurrencia | H-05 | `analysis.py:36-38,98-99`; `MAX_CONCURRENT_ANALYSES` | **Implementado y verificado en local** (E-24); **no verificado en Vercel** | E-24 | Parcial: por instancia; techo global depende de LiteLLM |
| Resolución de IP confiable | H-08 | `protection.py:124-155`; `RATE_LIMIT_CLIENT_IP_HEADER` | **Recomendado / pendiente de configurar** | V-02/V-03/V-04 (diseñadas) | Sin evidencia en despliegue |
| Cabecera de cliente Vercel | H-08 | `x-vercel-forwarded-for` / `x-forwarded-for` | **Documentado por Vercel; pendiente de verificar en el proyecto** | V-03/V-04 (diseñadas) | — |
| Regla WAF Rate Limiting | H-01 | Vercel Firewall `/api/analyze` | **Recomendado / no implementado** | V-02/V-05 (diseñadas) | Sin evidencia |
| Reglas WAF de bloqueo/contingencia | H-01/H-02 | Vercel Firewall | **Recomendado / no implementado** | V-05 (diseñada) | Sin evidencia |
| `APP_ENV=production` | H-06 | variable Vercel | **Verificado en local** (E-25); **no verificado en despliegue** | V-01 (diseñada) | Pendiente |
| `SERVICE_ENABLED` | H-02 | variable Vercel + redespliegue | **Implementado y verificado en local** (E-18/E-19); procedimiento **recomendado** | V-06 (diseñada) | Pendiente |
| Límite de cuerpo | H-04 | `MAX_REQUEST_BODY_BYTES` + plataforma | **Implementado y verificado en local** (E-23); plataforma **[D-P]** | V-07 (diseñada) | Parcial |

### 9. Estado de salida
- **Controles implementados (código, verificados en local):** rate limit, semáforo, límite de cuerpo, interruptor de servicio, OpenAPI desactivada en producción.
- **Controles verificados en despliegue:** **ninguno** (no hay despliegue verificado).
- **Controles pendientes/recomendados:** variable de cabecera de cliente, regla WAF Rate Limiting, reglas personalizadas de contención, límite de concurrencia en LiteLLM, variables de producción y redespliegue, observabilidad/alertas, gestión de secretos y copia de configuración.
- **Configuraciones modificadas:** ninguna.
- **Pruebas de hardening y resiliencia:** V-01 a V-10 diseñadas, no ejecutadas.
- **Eventos y alertas verificados:** ninguno.
- **Riesgos residuales y responsables:** §11.
- **Estado:** **pendiente de autorización y de información**; no preparado para declarar producción.

---

## Anexo B — Trazabilidad

| Hallazgo | CWE | Corrección en código ya validada | Control Blue (este informe) | Estado Blue | Prueba propuesta |
|---|---|---|---|---|---|
| H-08 | CWE-770 | `resolve_client_ip` con cabecera opcional validada (`protection.py:124-155`) | `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for` (Vercel sobrescribe XFF; sin origen directo) | **Recomendado / pendiente de configurar y verificar** | V-02, V-03, V-04 |
| H-01 | CWE-770 | Limitador en memoria y middleware (`protection.py:36-69`, `guard.py:161-178`) | Regla WAF Rate Limiting `/api/analyze` por IP (global); limitador en memoria como segunda capa; opcional bloqueo de métodos no POST | **Recomendado / pendiente** | V-02, V-05 (TEST-24 local ya ejecutada) |
| H-05 | CWE-400 | Semáforo por instancia (`analysis.py:36-38`) | Límite de concurrencia en LiteLLM/VPS; `MAX_CONCURRENT_ANALYSES=4`; `COHERE_TIMEOUT_SECONDS=30`; sin reintentos | **Pendiente de datos del proveedor** | V-08 (TEST-28 local ya ejecutada) |
| H-02 | CWE-693 | `SERVICE_ENABLED` en middleware | Redespliegue con variable; contingencia inmediata con regla WAF `deny`/`challenge` | **Recomendado** | V-06 |
| H-04 | CWE-400 | Límite temprano de cuerpo | Coherencia app (64 KiB) / plataforma (4,5 MB) | **Parcial** | V-07 |
| H-06 | CWE-200 | OpenAPI desactivada con `APP_ENV=production` | `APP_ENV=production` en Vercel y comprobación 404 | **Pendiente de verificar** | V-01 |
| H-07 | — | Dependencias fijadas | Despliegue construido desde `requirements.txt`; CI/escaneo (Purple) | **Pendiente** | TEST-29 / CI |

---

## Dictamen

**Dictamen:** arquitectura Vercel **viable documentalmente y no verificada**; los controles de código de la Etapa 3 son reutilizables, pero **H-08, H-01 y H-05 no pueden considerarse resueltos en producción** hasta configurar y comprobar la plataforma. **No apto todavía para declarar verificados los controles de despliegue.**

**Riesgos que realmente siguen abiertos:**
1. **R-11 / H-08:** con la cabecera de cliente vacía, el limitador puede compartir cubo por instancia; falta configurar `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for` y demostrar en Preview que Vercel entrega la IP pública real y que el cliente no puede suplantarla.
2. **R-12 / H-01:** el limitador en memoria es por instancia, se multiplica con el escalado automático y se reinicia con cold starts; falta la regla WAF global por IP en `/api/analyze` (en Hobby solo hay 1 regla de rate limit).
3. **R-13 / R-14 / H-05:** el semáforo de 4 es por instancia; el techo real hacia LiteLLM es `4 × instancias` y faltan los límites reales del VPS/Cohere para fijar la barrera global.
4. **R-15/R-16:** plan de Vercel sin confirmar (reglas, cupo); `SERVICE_ENABLED` no es inmediato sin redespliegue (contingencia recomendada: regla WAF `deny`).
5. **R-17:** sin telemetría de seguridad propia ni alertas configuradas/revisadas.
6. **R-18 / R-19:** compatibilidad FastAPI/Services/Python y 404 de docs sin verificar en Preview/Producción.
7. **R-20:** gestión de secretos, copia de configuración operativa y RTO/RPO no definidos.
8. **R-22:** trazabilidad (O-04/O-10/NV-03) pendiente en Purple.

**Medidas recomendadas (sin implementar, pendientes de autorización):**
- Configurar `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for` (alternativa `x-forwarded-for`) y el resto de variables en Vercel Production; `LITELLM_API_KEY` como Secret; `APP_ENV=production`; redesplegar.
- Crear la regla WAF Rate Limiting de Vercel sobre `/api/analyze` (clave IP, 10 peticiones/60 s, 429) como límite global; mantener el limitador en memoria como segunda capa; opcionalmente bloquear métodos no POST y disponer de regla `deny` de contingencia.
- Fijar la concurrencia máxima en LiteLLM/VPS y mantener `MAX_CONCURRENT_ANALYSES=4` / `COHERE_TIMEOUT_SECONDS=30` alineados con el proveedor.
- Verificar en Preview/Producción, con autorización, V-01 a V-10 (404 de docs, aislamiento por IP, anti-suplantación, 429 del borde, 413, liberación de concurrencia, logs) antes de declarar los controles verificados.
- **No** añadir Redis/Upstash, proxy/Ubuntu, ni cambiar la arquitectura del dossier.

---

*Fin del informe. Versión 2 corregida, generada por Blue Team el 22-12-2026 sobre el dossier y preanálisis, inspección estática del repositorio y documentación oficial de Vercel consultada vía Context7 el 22-12-2026. Se deja constancia de que la versión 1 partió de una premisa incorrecta (backend en Ubuntu con proxy propio) y queda sustituida. No se ha modificado código, configuración, archivos `.env`, informes previos ni pruebas; no se han realizado llamadas a proveedores, despliegues, commits ni push. No se genera ningún otro informe ni se avanza a la siguiente etapa.*
