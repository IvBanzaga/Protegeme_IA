# Revisión Blue Team — Despliegue previsto y hallazgos H-01, H-05 y H-08

> **Equipo:** 🔵 Blue Team — hardening, contención y protección operativa.
> **Fecha:** 22-12-2026.
> **Referencia principal:** `docs/ProtegeMe_AI/segunda_auditoria_red_team_etapa3.md` (Red Team, 22-12-2026).
> **Referencias de contexto:** `docs/ProtegeMe_AI/remediacion_etapa3_yellow_team.md`, `docs/ProtegeMe_AI/ProtegeMe_AI_Dossier.md`, `docs/ProtegeMe_AI/preanalisis_etapa0.md`.
> **Alcance:** auditoría defensiva y revisión de infraestructura **antes de implementar cambios**. Este informe es el único entregable nuevo.
> **Estado:** **análisis y recomendaciones; sin implementación.** Pendiente de autorización del usuario.

---

## 0. Método, evidencia y límites

**Actividades realizadas (solo lectura):**

- Inspección estática del código de la aplicación (`app/backend/app/**`, `app/frontend/**`, tests y estructura del repositorio).
- Consulta de documentación oficial de proveedor (Vercel y Uvicorn) vía Context7 el 22-12-2026. Se citan las páginas de origen en cada afirmación.
- Reutilización como evidencia existente de las pruebas ejecutadas por Red Team (E-13 a E-19, E-23, E-24, E-29) y por Yellow Team; **no se han vuelto a ejecutar**.
- Comprobación de ausencia de artefactos de despliegue en el repositorio (`vercel.json`, `Dockerfile`, `Procfile`, configuración de proxy o unidad `systemd`).

**Límites respetados:**

- No se ha modificado código ni configuración, no se han instalado dependencias ni añadido servicios.
- No se ha accedido a `app/.env` ni a ningún archivo `.env` real. Una búsqueda automática en el árbol produjo una única coincidencia no sensible en `app/.env.example` (`VITE_API_BASE_URL`), archivo que **no se ha abierto**; la documentación de variables nuevas en `.env.example` queda **pendiente de verificación** por el responsable (coincide con NV-04 de Red Team).
- No se han realizado llamadas a Cohere ni a LiteLLM, ni despliegues, ni commits/push.
- No se han ejecutado comandos de shell ni pruebas: los resultados de pruebas que aparecen en este informe son los ya registrados por Red Team o, si son nuevos, se marcan como **diseñados y no ejecutados**.
- No se ha modificado ningún informe de Red Team ni de Yellow Team y no se avanza a Etapa 4.

**Leyenda de estado aplicada en todo el informe:**

| Marca | Significado |
|---|---|
| **[V-R]** Verificado en el repositorio | Hecho comprobado por inspección del código o configuración versionada. |
| **[D-P]** Documentado por proveedor | Afirmación tomada de documentación oficial el 22-12-2026; **no verificada** en la cuenta, el plan ni el proyecto reales. |
| **[H]** Hipótesis | Deducción razonada pendiente de comprobar en el entorno real. |
| **[P]** Pendiente de información | Falta un dato del usuario, del servidor o de la plataforma. |

---

## 1. Arquitectura prevista y elementos realmente verificados

### 1.1 Arquitectura declarada en el encargo

| Componente | Tecnología prevista | Estado |
|---|---|---|
| Frontend | React + Vite en **Vercel** | **[P]** prevista; sin configuración de despliegue en el repositorio. |
| Backend | **FastAPI sobre servidor Ubuntu** | **[P]** prevista; sin artefacto de despliegue, proxy, TLS ni unidad de servicio en el repositorio. |
| Comunicación | **HTTPS** entre frontend y backend | **[P]** no existe terminación TLS ni configuración de transporte en el repo. |
| Servicio de IA | **LiteLLM en VPS OVH** | **[H]** referenciado en el código (`cohere_service.py:1,54-60`) como API OpenAI-compatible; la URL real vive en variables de entorno **[P]**. En `.opencode/opencode.json` aparece el mismo host/path `/ia/v1` para el asistente del editor; si comparten instancia y cuota es **[P]**. |
| Modelo | Cohere `command-a-03-2025` | **[H]** citado en las auditorías y en el informe de remediación; el valor efectivo se inyecta por `COHERE_MODEL` (`config.py:181`) **[P]** disponibilidad en la cuenta. |

### 1.2 Discrepancia documental que requiere confirmación

El dossier (`ProtegeMe_AI_Dossier.md` §13.1, líneas 591-603) y el preanálisis (`preanalisis_etapa0.md` §2) planificaban **FastAPI desplegado en Vercel** (Vercel Functions o Vercel Services con frontend y backend en el mismo proyecto). El encargo actual describe **FastAPI sobre servidor Ubuntu**. Ninguno de los dos documentos se ha actualizado y el repositorio no contiene configuración de ninguno de los dos escenarios. **[P]**

Consecuencia: **no se puede asumir que exista despliegue alguno**. Todo lo que sigue distingue configuración prevista, existente y verificada.

### 1.3 Elementos realmente verificados en el repositorio

| Elemento | Evidencia | Estado |
|---|---|---|
| Frontend llama a `/api/analyze/message` con **URL relativa** (mismo origen) | `app/frontend/src/components/MessageAnalyzer.jsx:64` | **[V-R]** |
| En desarrollo, Vite redirige `/api` a `http://127.0.0.1:8000` | `app/frontend/vite.config.js:6-13` | **[V-R]** (solo `server.proxy` de desarrollo) |
| El backend **no** registra `CORSMiddleware` ni permite orígenes cruzados | grep en `app/backend/app`: sin `CORS`; `main.py:39-53` no lo añade | **[V-R]** |
| Si frontend y API están en orígenes distintos, el navegador bloqueará la llamada salvo proxy del mismo origen o cambio de código (CORS) | Combinación de los dos puntos anteriores | **[H]** mecánica estándar del navegador; a verificar en despliegue |
| Backend sin configuración de número de workers, puerto, TLS ni proxy | No hay `Dockerfile`, `Procfile`, `vercel.json`, `*.service`, `nginx.conf`; `app/backend` solo contiene `app/`, `scripts/`, `tests/`, `requirements.txt`, `.python-version` | **[V-R]** |
| Middleware de guarda: orden cuerpo → `SERVICE_ENABLED` → rate limit sobre `/api/analyze/*` | `app/backend/app/core/guard.py:132-179` | **[V-R]** |
| Limitador de ventana deslizante en memoria (`threading.Lock`) | `app/backend/app/core/protection.py:36-69` | **[V-R]** |
| Semáforo de concurrencia en memoria (`BoundedSemaphore` por límite) | `app/backend/app/core/protection.py:94-101`; `app/api/analysis.py:36-38,98-99` | **[V-R]** |
| Resolución de IP de cliente: `scope["client"]` por defecto; si se configura `RATE_LIMIT_CLIENT_IP_HEADER`, toma la **última** entrada válida de esa cabecera | `app/backend/app/core/protection.py:124-155` | **[V-R]** |
| Configuración cacheada una vez por proceso (`lru_cache(maxsize=1)`) y leída al importar la aplicación (`app = create_app()`) | `app/backend/app/core/config.py:210-213`; `app/main.py:35,56` | **[V-R]** |
| Valores por defecto: `APP_ENV=development`, `SERVICE_ENABLED=true`, `RATE_LIMIT_REQUESTS=10`, `RATE_LIMIT_WINDOW_SECONDS=60`, `RATE_LIMIT_MAX_CLIENTS=10000`, `RATE_LIMIT_CLIENT_IP_HEADER` vacío, `MAX_CONCURRENT_ANALYSES=4`, `MAX_REQUEST_BODY_BYTES=65536`, `COHERE_TIMEOUT_SECONDS=30` | `app/backend/app/core/config.py:153-158,176-206` | **[V-R]** |
| Cliente HTTP hacia LiteLLM sin reintentos y sin redirecciones, con timeout configurable (1–120 s) | `app/backend/app/services/cohere_service.py:63-79`; `httpx.Client(..., follow_redirects=False)` | **[V-R]** |
| No existe capa de *logging* propia en el backend (sin `logging`/`logger` en `app/`) | grep en `app/backend/app` | **[V-R]** |
| `.env` y `.env.*` están ignorados en Git (salvo `.env.example`) | `app/.gitignore:1-4` | **[V-R]** |

### 1.4 Artefactos de despliegue ausentes (todos **[P]**)

- `vercel.json` o `vercel.toml` (rewrite hacia el backend, cabeceras, región, plan).
- Proxy inverso y terminación TLS en Ubuntu (nginx, Caddy u otro).
- Unidad `systemd` (o contenedor) y usuario de ejecución no privilegiado.
- Número de workers/réplicas, puertos de escucha, firewall del VPS y reglas de red.
- Copias de seguridad, retención, RTO/RPO y procedimiento de reinicio.
- Mecanismo de provisión de secretos (variables de Vercel, `EnvironmentFile` de systemd, gestor de secretos).
- Documentación de despliegue y registro de la configuración real de Vercel (plan Hobby/Pro/Enterprise).

---

## 2. Flujo de red y proxies identificados

### 2.1 Flujo en desarrollo (verificado en el repositorio)

```text
Navegador → Vite dev server (puerto local) --/api--> http://127.0.0.1:8000 → FastAPI (uvicorn) → LiteLLM HTTPS → Cohere
```

`vite.config.js:6-13` es un proxy **solo de desarrollo**; no protege ni representa el entorno público. **[V-R]**

### 2.2 Flujo de producción previsto (hipótesis a confirmar)

Como el frontend usa una URL relativa y el backend no tiene CORS, la opción compatible sin tocar código es el **mismo origen**:

```text
Navegador
  │ HTTPS
  ▼
Vercel Edge / Firewall (proyecto frontend)
  │ rewrite externo HTTPS  /api/:path*  →  backend
  ▼
Proxy inverso en Ubuntu (nginx/Caddy)  ← terminación TLS y filtro de origen  [P: cuál]
  │ HTTP loopback (127.0.0.1)
  ▼
uvicorn  [P: workers; 1 o N]
  │ HTTPS saliente (COHERE_TIMEOUT_SECONDS)
  ▼
LiteLLM en VPS OVH  →  Cohere command-a-03-2025
```

Alternativa sin Vercel en la ruta de la API: el navegador llama directamente a `https://api.dominio` (Ubuntu). **No es viable sin cambios de código**, porque el backend no tiene CORS y el frontend usa ruta relativa; exigiría coordinación con Yellow Team (R-08/O-02). Queda registrada como decisión pendiente.

### 2.3 Qué hace el primer proxy (Vercel) con las cabeceras de cliente

Según la documentación oficial consultada el 22-12-2026 **[D-P]**:

| Hecho documentado | Fuente |
|---|---|
| Vercel **sobrescribe** `X-Forwarded-For` y **no reenvía IPs externas** aportadas por el visitante, para evitar suplantación. | vercel.com/docs/headers/request-headers |
| `x-real-ip` es idéntico a `x-forwarded-for`. | vercel.com/docs/headers/request-headers |
| `x-vercel-forwarded-for` es equivalente, pero a salvo de que un proxy situado delante de Vercel lo sobrescriba. | vercel.com/docs/headers/request-headers |
| En **rewrites a orígenes externos**, Vercel reenvía al origen `x-real-ip`, `x-forwarded-for`, `x-forwarded-host` y `x-forwarded-proto` con la IP pública del visitante. | vercel.com/docs/routing/rewrites |
| Vercel recomienda que el origen **solo acepte tráfico de Vercel**: cabecera secreta fijada con `routes` + `transforms` (`op: "set"`, que reemplaza cualquier valor del visitante) o restricción equivalente, y comparación en tiempo constante. | vercel.com/docs/routing/rewrites |
| En rewrites externos Vercel puede cachear respuestas según `Cache-Control` del origen; existe `x-vercel-enable-rewrite-caching: 0` para desactivarlo. | vercel.com/docs/routing/rewrites |

No está verificado en el proyecto real que exista ese rewrite ni que el plan contratado permita todas las funciones; **[P]**.

### 2.4 Qué hace el proxy de Ubuntu (no existe todavía)

No hay configuración de proxy en el repositorio. El comportamiento real de `X-Forwarded-For` en Ubuntu **no está verificado**. **[P]**

Punto crítico **[H]** (deducción técnica): si se usa nginx con la pauta habitual `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`, nginx **añade** la IP del salto anterior (la IP de salida de Vercel) al final de la lista. La cabecera que llega al backend sería `IP_del_visitante, IP_de_salida_de_Vercel`. Como `resolve_client_ip` toma la **última** entrada válida (`protection.py:146-154`), el limitador usaría la IP de salida de Vercel como clave: **todos los visitantes volverían a compartir cubo** (el escenario H-08 persiste aunque Vercel haga bien su parte).

Además, uvicorn tiene por defecto `proxy_headers=True` y `forwarded_allow_ips=127.0.0.1,::1` **[D-P]** (docs de Uvicorn). Si nginx escucha en el mismo host y reenvía la lista `visitante, vercel`, uvicorn puede reescribir `scope["client"]` hacia la última entrada no confiable (la IP de Vercel) **[H]**, con el mismo efecto de cubo compartido cuando la aplicación usa `scope["client"]` (valor por defecto). Esto **no se ha podido verificar en ejecución** (NV-05/NV-06 siguen abiertas).

### 2.5 Regla de diseño para H-08 (síntesis)

El backend solo puede confiar en una cabecera de cliente si se cumplen **las tres condiciones**:

1. El límite superior (Vercel y/o firewall del VPS) impide que un cliente externo llegue directamente al backend salteándose el proxy.
2. El proxy que ve al visitante **sobrescribe** (no concatena) la cabecera en la que se confía, o la construye a partir de un dato verificado.
3. La aplicación apunta explícitamente a **esa** cabecera mediante `RATE_LIMIT_CLIENT_IP_HEADER`.

Si falla cualquiera de las tres, el resultado es indisponibilidad compartida (si el proxy no configura nada) o evasión del límite (si se confía en una cabecera manipulable).

---

## 3. Análisis de H-08 — Identificación del cliente detrás del proxy (CWE-770)

### 3.1 Comportamiento actual del código **[V-R]**

- `resolve_client_ip(scope, header_name)` (`protection.py:124-155`):
  - Sin cabecera configurada devuelve `scope["client"][0]`.
  - Con cabecera configurada lee `values[-1]` (la última cabecera del mismo nombre) y recorre sus valores separados por coma de derecha a izquierda; devuelve la primera entrada que sea una IP válida; si no hay ninguna, vuelve a `scope["client"]`.
- La cabecera se valida como nombre HTTP (`config.py:107-116`) y el valor como IP (`ipaddress.ip_address`).
- Efecto comprobado por Red Team: E-15 (tres IPs de cabecera distintas sin cabecera configurada → `[200, 200, 429]`, cubo único); E-16 (desalojo de cubos y reinicio del cupo); E-17 (con cabecera configurada se usa la última entrada válida). **[Evidencia de Red Team, no re-ejecutada]**

### 3.2 Escenarios de producción y su resultado

| Escenario | Configuración | Resultado para el límite | Estado |
|---|---|---|---|
| S1 — Local, un proceso, sin proxy | Cabecera vacía; `scope["client"]` real | Un cubo por cliente; correcto. | **[V-R]** + E-13 |
| S2 — Proxy sin configurar y sin cabecera | `scope["client"]` es la IP del proxy | **Cubo único para todos**; 10 peticiones agotan el cupo global → indisponibilidad. | **[H]** sobre E-15; condiciones de proxy |
| S3 — Cabecera configurada y proxy que concatena | `..._HEADER=x-forwarded-for`, nginx con `$proxy_add_x_forwarded_for` | Última entrada = IP de salida de Vercel → **cubo único compartido** entre todos los visitantes. | **[H]** (docs Vercel + uvicorn + `protection.py:146-154`) |
| S4 — Origen accesible directamente y cabecera confiable configurada | Cualquier cabecera sin filtro de origen | El atacante envía la cabecera que quiera → **evasión total** (un cubo nuevo por petición, limitado solo por `max_clients`). | **[H]** sobre E-16 |
| S5 — Cadena correcta | Origen solo acepta tráfico del proxy/Vercel verificado; la cabecera confiable se **sobrescribe**; `RATE_LIMIT_CLIENT_IP_HEADER` apunta a ella | Un cubo independiente por visitante; agotar uno no afecta a los demás. | **[H]** — requiere configuración y prueba en despliegue |

### 3.3 Cabeceras disponibles de la plataforma **[D-P]**

| Cabecera | Comportamiento documentado por Vercel | Idoneidad |
|---|---|---|
| `X-Forwarded-For` | Vercel la sobrescribe; en rewrite externo envía la IP del visitante. Riesgo: el proxy de Ubuntu la concatene y que el código tome la última entrada. | Apta **solo** si el proxy de Ubuntu la sobrescribe o no la modifica. |
| `X-Real-IP` | Documentada como idéntica a `X-Forwarded-For` (IP del visitante, no manipulable por el visitante a través de Vercel). | **Recomendada** como cabecera de confianza si nginx la propaga sin alterarla y el origen solo acepta tráfico de Vercel. |
| `X-Vercel-Forwarded-For` | Equivalente; resiste proxies delante de Vercel. | Válida; algo más específica de plataforma; el proxy de Ubuntu también debe tratarla con cuidado. |

Ninguna de estas cabeceras es segura si el origen es alcanzable sin pasar por el proxy o Vercel **[H]**.

### 3.4 Riesgos residuales propios de H-08 (no eliminables solo con la cabecera)

- **IPv6 con rotación de direcciones:** cada dirección es un cubo nuevo; combinado con `max_clients=10 000` puede provocar desalojo de cubos de otros usuarios (E-16). **[H]**
- **CGNAT / IP compartida:** usuarios legítimos tras la misma IP comparten cupo; un abusador puede agotar el de otros de esa IP. **[H]**
- **Reinicio del proceso:** reinicia los contadores (no es evasión directa, pero debilita la ventana). **[V-R]** por diseño en memoria.
- **Plataforma WAF también cuenta por IP** (y JA4 en todos los planes) **[D-P]**; no resuelve por sí sola la rotación IPv6.

### 3.5 Conclusión H-08

**[H]** H-08 **no se resuelve cambiando solo una variable**: exige cerrar la cadena de confianza (Vercel → proxy Ubuntu → backend) y demostrar con prueba en preproducción que (a) un visitante no puede suplantar la cabecera, (b) agotar el cupo de un cliente no afecta a otro y (c) el origen rechaza peticiones directas. El diseño de cabecera recomendado se detalla en §7.

---

## 4. Análisis de H-01 — Rate limit (CWE-770)

### 4.1 Limitador actual **[V-R]**

- Ventana deslizante en memoria, protegido por `threading.Lock`, con purga de marcas antiguas y `Retry-After` calculado (`protection.py:36-69`).
- Se instancia una vez por proceso por combinación de configuración (`protection.py:79-91`).
- Se aplica a cualquier ruta con prefijo `/api/analyze/` (incluidos métodos no soportados: `OPTIONS`/`GET` consumen cupo, O-07) y **después** de `SERVICE_ENABLED` y del límite de cuerpo (`guard.py:132-178`).
- No hay cuota por usuario autenticado (la aplicación es pública sin registro): la única clave posible es la IP del cliente.

### 4.2 Procesos y réplicas: qué se sabe

- **Configuración prevista:** servidor Ubuntu (encargo). **[P]**
- **Configuración existente en el repositorio:** ninguna que fije `--workers`. Si se arranca `uvicorn app.main:app` sin `--workers`, hay **un proceso**; con `--workers N` o varios contenedores, hay **N procesos**. **[V-R]** ausencia de configuración; **[H]** dependencia del arranque real.
- **Veredicto:** con **1 proceso**, el limitador en memoria es, de hecho, un límite global para esa única instancia. Con **>1 proceso o réplica**, el umbral efectivo se multiplica por N y deja de ser un límite global. **[H]** condicionada al arranque.

### 4.3 Suficiencia para el despliegue previsto

| Supuesto de despliegue | Límite efectivo (por defecto 10/60 s) | ¿Suficiente? |
|---|---|---|
| 1 VPS Ubuntu, 1 proceso uvicorn, cabecera confiable bien configurada | 10 peticiones/min por IP | **Sí** para el MVP, siempre que H-08 esté resuelto. |
| 1 VPS, N workers uvicorn | 10·N peticiones/min por IP | **Parcial**: multiplica el cupo y la concurrencia (H-05). |
| Varias réplicas/contenedores o serverless | 10·N por IP sin coordinación; además cubos por instancia | **No** sin almacén compartido o control de plataforma. |

### 4.4 Controles de frecuencia disponibles en cada capa

| Capa | Control | Datos documentados | Estado |
|---|---|---|---|
| **Vercel (borde)** | Vercel Firewall / WAF Rate Limiting | Plan Hobby: **1 regla por proyecto**, algoritmo de ventana fija, ventana **10 s–10 min**, claves IP y JA4 Digest, 1 000 000 solicitudes permitidas; Pro: 40 reglas; Enterprise: claves de cabecera/User-Agent y token bucket. DDoS mitigation automática en todos los planes. Funciones de pago según plan. | **[D-P]** — aplicar al rewrite externo concreto **[P]** |
| **Vercel** | Límite de tamaño de petición | 4,5 MB por defecto en Functions (20 MiB en beta con Fluid compute y plan Pro/Enterprise). Comportamiento exacto en rewrites externos: **[P]**. | **[D-P]** |
| **Proxy en Ubuntu** | nginx `limit_req_zone` / `limit_conn_zone`, o módulo equivalente | No hay configuración actual. Caddy no incluye rate limit nativo en el núcleo. | **[P]** |
| **SO / VPS** | `iptables`/`nftables` `connlimit`, `fail2ban` sobre logs | No hay configuración actual; depende del proveedor del VPS Ubuntu. | **[P]** |
| **uvicorn** | `--limit-concurrency`, `--workers`, `--backlog` | No configurado. Limita conexiones simultáneas, no frecuencia. | **[V-R]** ausencia |
| **Aplicación** | Limitador en memoria actual | Activo por defecto (`guard.py:161-178`). | **[V-R]** verificado en local por Red Team |

### 4.5 ¿Puede un usuario agotar el cupo de los demás?

- **Sí**, en los escenarios S2/S3 (cubo compartido): 10 peticiones agotan el cupo de todos. Es el riesgo de indisponibilidad de H-08. **[H]** sobre E-15.
- **No**, con S5 (cabecera confiable + origen restringido) mientras se mantenga un solo proceso: cada IP tiene su propio cubo. **[H]**
- **Sí, de forma parcial**, entre usuarios que comparten IP (CGNAT) o mediante IPv6 rotatorio/desalojo de cubos. **[H]** residual.

### 4.6 Conclusión H-01

La recomendación es **mantener el limitador en memoria** bajo la restricción explícita de **un solo proceso uvicorn** en el VPS Ubuntu, corregir la identificación del cliente (H-08) y añadir, como defensa en profundidad en el borde, **una regla de rate limiting de Vercel** si el plan lo permite **[D-P]**. No añadir Redis/Upstash mientras no exista multi-proceso/multi-réplica. Si en el futuro se escala horizontalmente, el limitador en memoria deja de ser aceptable y habrá que pasar a almacén compartido (con cambio de código de Yellow Team).

---

## 5. Análisis de H-05 — Concurrencia hacia el proveedor (CWE-400)

### 5.1 Mecanismo actual **[V-R]**

- `analysis.py:26` define el endpoint como `def` **síncrono**: FastAPI lo ejecuta en el *threadpool* de AnyIO (del orden de ~40 hilos por proceso; cifra estimada de Starlette/AnyIO).
- Antes de llamar al proveedor adquiere un `BoundedSemaphore` no bloqueante (`analysis.py:36-38`) y lo libera en `finally` (`analysis.py:98-99`). Si no hay cupo devuelve `503` estático sin llamar al proveedor.
- El semáforo es **por proceso** y se comparte por combinación de límite (`protection.py:94-101`).
- El `503` de concurrencia **consume cupo** del limitador de frecuencia porque el middleware actúa antes (residual reconocido por Red Team).
- `build_client` (`cohere_service.py:63-79`) crea un `httpx.Client` por petición con `timeout=COHERE_TIMEOUT_SECONDS` (30 s por defecto, rango 1–120 s), **sin reintentos** y con `follow_redirects=False`. No hay amplificación por reintentos. **[V-R]**
- No se reutiliza conexión entre peticiones (cliente nuevo por llamada): impacto de rendimiento y conexiones salientes, no de seguridad. **[V-R]**

### 5.2 Máximo de peticiones simultáneas al proveedor

| Supuesto | Llamadas simultáneas máximas a LiteLLM | Estado |
|---|---|---|
| 1 proceso uvicorn, `MAX_CONCURRENT_ANALYSES=4` (valor por defecto) | **4** | **[H]** según código |
| 1 proceso, endpoint síncrono | Además acotado por el threadpool (~40 hilos): un valor de `MAX_CONCURRENT_ANALYSES` > ~40 no se alcanzaría | **[H]** |
| N workers uvicorn en 1 VPS | **4·N** | **[H]** |
| Varias réplicas | **4·N·R** | **[H]** |

Observación de configuración: el rango permitido de `MAX_CONCURRENT_ANALYSES` es 1–100 (`config.py:199-201`). Un valor alto no está respaldado por la capacidad conocida del proveedor **[P]**.

### 5.3 Límites del proveedor LiteLLM/Cohere

- No consta en el repositorio ni en los informes la capacidad del VPS OVH, el número máximo de peticiones paralelas configurado en LiteLLM, sus límites de tasa (RPM/TPM) ni la cuota de la cuenta Cohere. **[P]**
- El mismo host `/ia/v1` aparece en la configuración del asistente del editor (`.opencode/opencode.json`), por lo que la instancia podría ser compartida con otros consumidores; si comparten clave, cuota o `max_parallel_requests` es **[P]**.
- Sin esos datos, `MAX_CONCURRENT_ANALYSES=4` es una **hipótesis razonable de partida para un prototipo académico**, no un valor verificado frente al proveedor. **[H]**

### 5.4 Límites de conexión y timeout disponibles

| Control | Dónde | Valor/recomendación | Estado |
|---|---|---|---|
| Timeout de la llamada al proveedor | `COHERE_TIMEOUT_SECONDS` | 20–30 s (por defecto 30); no subir salvo necesidad medida | **[V-R]** configurable |
| Peticiones concurrentes al proveedor | `MAX_CONCURRENT_ANALYSES` | 4 con 1 worker; alinear con la capacidad real de LiteLLM | **[V-R]** configurable |
| Conexiones simultáneas entrantes por proceso | uvicorn `--limit-concurrency` | p. ej. 32–64 (evita acumulación de conexiones lentas) | **[P]** propuesta |
| Conexiones por IP / tasa en proxy | nginx `limit_conn`, `limit_req` | Opcional, defensa en profundidad | **[P]** propuesta |
| Paralelismo del proveedor | LiteLLM/Cohere | Fijar `max_parallel_requests`/límites por clave en el VPS | **[P]** requiere acceso al VPS |
| Plazo máximo de la petición en el borde | Vercel WAF/Functions/rewrite | Límites del plan y comportamiento en rewrite externo | **[P]** |
| Tiempo de espera del frontend | `fetch` sin `AbortController` | Si el usuario cierra la pestaña, el backend sigue consumiendo cupo hasta terminar el timeout | **[V-R]** `MessageAnalyzer.jsx:64-68` |

### 5.5 Conclusión H-05

Con un único proceso y `MAX_CONCURRENT_ANALYSES=4`, el techo es **4 llamadas simultáneas** al proveedor, y el resto recibe `503` inmediato. Es suficiente y controlado **si** se confirma la capacidad de LiteLLM/Cohere y se mantiene un solo proceso. Si se usan varios workers/réplicas, el techo se multiplica y habrá que limitar en el proveedor (LiteLLM) o pasar a un mecanismo compartido. El timeout de 30 s es adecuado; conviene revisar junto con el operador del VPS.

---

## 6. Configuración de producción

### 6.1 `APP_ENV=production` y `SERVICE_ENABLED` **[V-R]**

- `APP_ENV` se normaliza con `strip().lower()` (`config.py:168-170`); si es `production`, `main.py:36,43-45` desactiva `/docs`, `/redoc` y `/openapi.json`.
- La configuración se evalúa **al importar** `app.main` (`main.py:56`). Por tanto, `APP_ENV` debe estar en el entorno del proceso **antes de arrancar**; no basta con definirla después. Un arranque sin esa variable cae en `development` por defecto (`config.py:177`) y expondría la documentación (riesgo de H-06).
- `SERVICE_ENABLED` se lee una vez por proceso (`lru_cache`, `config.py:210-213`); cambiarlo exige **reiniciar el proceso**. No es un interruptor en caliente (coincide con O-09 de Red Team).
- `_load_env_file` (`config.py:31-58`) carga `app/.env` solo para variables **ausentes** del entorno del proceso (las del proceso tienen prioridad, línea 53). Por tanto: en producción, definir las variables críticas en el entorno gestionado (systemd/plataforma) y **no desplegar** `app/.env`; de lo contrario, cualquier variable olvidada podría tomar un valor de desarrollo del archivo. **[V-R]** mecanismo; contenido de `app/.env` no leído por política **[P]**.

### 6.2 Aplicación de cambios de configuración y reinicios (propuesta operativa, no implementada)

No existe procedimiento en el repositorio. Propuesta a autorizar **[H]/[P]**:

1. Fichero de entorno de producción propiedad de `root` y grupo del servicio, permisos `0640`, fuera del repositorio y fuera de rutas servidas por el proxy.
2. Unidad `systemd` con `EnvironmentFile=`, usuario dedicado sin privilegios, `WorkingDirectory=app/backend`, `ExecStart` con uvicorn escuchando **solo en `127.0.0.1`** y, como opción recomendada, **un solo worker**.
3. Cambio de configuración = editar el fichero de entorno + `systemctl restart`. Verificar después: `/api/health` 200; `/docs`, `/redoc`, `/openapi.json` 404; comportamiento esperado únicamente en preproducción.
4. Apagado de emergencia (`SERVICE_ENABLED=false`): editar entorno, reiniciar, comprobar que `POST /api/analyze/message` devuelve `503` sin invocar al proveedor y `/api/health` sigue 200. Impacto: interrupción breve del servicio y reinicio de contadores en memoria (documentarlo en el procedimiento). Alternativa de contención inmediata sin reinicio: bloquear `/api/analyze/*` en Vercel Firewall o en el proxy. **[H]**
5. Configuración inválida (p. ej. booleano o rango incorrecto) hace fallar el arranque con `ConfigurationError` (`config.py:69-78,134-138`): el servicio queda caído (fallo cerrado) y debe haber alerta del gestor de servicios.
6. Las pruebas de humo posteriores al despliegue deben formar parte del procedimiento (ver §12).

### 6.3 Límites de tamaño de petición

| Capa | Límite | Estado |
|---|---|---|
| Aplicación | `MAX_REQUEST_BODY_BYTES`, por defecto **65 536 B (64 KiB)**; rango 1 KiB–10 MiB | **[V-R]** `config.py:202-206` |
| Proxy Ubuntu | `client_max_body_size` (nginx) o equivalente | **[P]** no configurado. Recomendación: fijarlo **por encima** del límite de la aplicación (p. ej. 96–128 KiB) para que el `413` JSON lo emita la aplicación; si el proxy corta antes, devolverá su propia página y romperá el contrato. |
| Vercel | 4,5 MB por defecto en Functions **[D-P]**; comportamiento en rewrite externo **[P]** | **[D-P]/[P]** |
| Negocio | Un mensaje válido de 5 000 caracteres puede ocupar ~20 KB en UTF-8 (O-08) | **[H]** documentado por Red Team. Recomendación: no bajar de 24–32 KiB; el valor por defecto de 64 KiB es coherente. |

Caché: por la documentación de Vercel, en rewrites externos el CDN puede honrar cabeceras de caché del origen; para `/api/*` (respuestas con contenido de usuario y contadores) debe **evitarse cualquier caché**: cabecera `x-vercel-enable-rewrite-caching: 0` en la configuración de rutas o `Cache-Control: no-store` en el origen, a verificar. **[D-P]/[H]**

### 6.4 Documentación de variables nuevas sin exponer secretos

No se ha abierto `app/.env.example` por política; **no se puede confirmar** que las variables de protección estén documentadas (NV-04 sigue abierta) **[P]**. El responsable debe comprobar que aparezcan (con valores ficticios/comentarios, nunca secretos reales) las variables de §9. En particular, `LITELLM_API_KEY` nunca debe documentarse con valor real ni con prefijo `VITE_`; `LITELLM_BASE_URL` no es secreto pero sí infraestructura interna.

### 6.5 Telemetría mínima (Blue Team) **[V-R] ausente**

- No hay emisión de eventos de seguridad desde la aplicación (sin `logging`). Actualmente solo existirían los logs de acceso de uvicorn/proxy (que incluyen IP y ruta, pero **no** el cuerpo) y el journal de systemd. **[V-R]/[H]**
- Recomendación (no implementada): registrar de forma estructurada rechazos `429`, `503` (servicio desactivado y concurrencia) y `413`, errores de proveedor (`502/504/503`) y reinicios, con marca temporal, identificador de correlación y resultado; **sin cuerpos, sin cabeceras de autorización, sin `x-origin-secret` y sin `LITELLM_API_KEY`**. Limitar la tasa de eventos repetidos para evitar saturación de disco (CWE-117/CWE-400), con retención definida y alertas sobre picos de `429`/`503` y sobre el servicio caído. La IP del cliente en logs es dato personal: minimizar y aplicar retención.
- Evidencia de eficacia pendiente: sin despliegue no hay logs que verificar. **[P]**

---

## 7. Comparación de alternativas

Se comparan las cuatro alternativas del encargo, **sin implementar ninguna**. Las valoraciones de coste y complejidad son cualitativas y se marcan como **[H]** porque dependen del plan real de Vercel y de la capacidad del VPS **[P]**.

| Criterio | 1. Rate limiting en proxy/plataforma (Vercel WAF y/o nginx) | 2. Cabecera de cliente sobrescrita de forma segura | 3. Almacén compartido (Redis/Upstash) | 4. Mantener limitador por proceso |
|---|---|---|---|---|
| Qué resuelve | Abuso en el borde antes del origen; contiene picos y bots; enmascara el fallo de la app | **H-08**: identifica bien al cliente y evita cubo compartido; aislamiento por usuario | Contadores globales entre procesos/réplicas; límite real en multi-instancia | Suficiente con 1 proceso y H-08 resuelto |
| Seguridad | Alta en el borde; pero depende del plan (Hobby: 1 regla, ventana fija 10 s–10 min, claves IP/JA4; Pro: 40 reglas **[D-P]**); no limita concurrencia saliente; **no protege si se accede directo al origen** | **Esencial y de bajo coste** si se cumplen las 3 condiciones de §2.5; insegura si el origen es accesible directamente o si el proxy concatena la cabecera | Buena si se protege con TLS+autenticación y se decide fallo cerrado/abierto; añade un tercero con la IP del cliente; depende de la disponibilidad de Redis | Media: correcta solo en 1 proceso; en N procesos multiplica el cupo; reinicio borra contadores; desalojo de cubos |
| Coste | Vercel Firewall: funciones gratuitas y de pago según plan; según docs consultadas Hobby incluye 1 regla y 1 000 000 solicitudes permitidas **[D-P]**; nginx sin coste | **0 €** (solo configuración) | Plan gratuito limitado; para uso serio, coste mensual del servicio gestionado o de un Redis propio; más mantenimiento | **0 €** |
| Complejidad operativa | Baja en Vercel (panel/`vercel.json`); media si se añade nginx | **Media**: `vercel.json` con transform de secreto, secreto en Vercel y en Ubuntu, comprobación en nginx, variable de entorno; fácil de romper si no se prueba | **Alta**: aprovisionar servicio, credenciales, red, TLS, monitorización, y cambio de código (fuera del alcance de Blue) | **Muy baja** |
| Mantenimiento | Nulo/bajo (plataforma) | Bajo; rotación del secreto coordinada Vercel↔origen | Medio-alto (actualizaciones, copias, salud del almacén, límites del plan) | Muy bajo; pero deuda si se escala |
| Adecuación al proyecto (prototipo académico, 1 VPS Ubuntu, tráfico bajo) | **Alta como defensa en profundidad** | **Alta e imprescindible** | **Baja hoy**; justificada solo si hay multi-instancia | **Alta con 1 worker**; insuficiente si hay varios |
| Riesgo de introducir servicios innecesarios | No | No | **Sí** (contradice criterio del dossier y del encargo) | No |

**Conclusión de la comparación:** la combinación **2 + 4 + 1** (cabecera confiable con origen restringido + limitador en memoria con un único worker + regla de borde en Vercel como defensa en profundidad) es la que mejor se ajusta. La alternativa 3 (Redis/Upstash) solo se justificaría si se decide escalar a varios procesos/réplicas; en ese caso debe coordinarse con Yellow Team porque exige cambio de código y un nuevo componente.

---

## 8. Solución recomendada y justificación

> **Naturaleza:** recomendación **no implementada**. Todo lo siguiente requiere autorización (§11).

### 8.1 Topología recomendada

```text
Navegador
  │ HTTPS
  ▼
Vercel (frontend + rewrite /api/:path* → https://backend.dominio + secreto de origen)
  │ HTTPS
  ▼
nginx (o Caddy) en Ubuntu
  ├─ TLS (certificado válido)
  ├─ rechaza con 403 toda petición sin el secreto de origen válido (comparación en tiempo constante)
  ├─ sobrescribe X-Real-IP y X-Forwarded-For con la IP verificada del visitante (nunca concatena)
  └─ límite de cuerpo y, opcionalmente, limit_req/limit_conn
  │ HTTP 127.0.0.1
  ▼
uvicorn — 1 worker, escucha solo en loopback
  ├─ APP_ENV=production (docs/redoc/openapi 404)
  ├─ RATE_LIMIT_CLIENT_IP_HEADER=x-real-ip
  ├─ MAX_CONCURRENT_ANALYSES=4 · COHERE_TIMEOUT_SECONDS=30
  ▼
LiteLLM VPS OVH (HTTPS) → Cohere command-a-03-2025
```

**Justificación:** es la única combinación que elimina el cubo compartido y la evasión sin añadir infraestructura ni modificar lógica de negocio, coherente con las restricciones del encargo. Con un único worker, el limitador en memoria es efectivamente global; el techo de concurrencia es exactamente el configurado.

### 8.2 Control de cada riesgo

| Riesgo | Control recomendado | Capa | Justificación |
|---|---|---|---|
| H-08 cubo compartido | Vercel sobrescribe `x-forwarded-for`/`x-real-ip` **[D-P]**; nginx **sobrescribe** `X-Real-IP`/`X-Forwarded-For` con el valor verificado; `RATE_LIMIT_CLIENT_IP_HEADER=x-real-ip` | Vercel + proxy + app | Evita la concatenación que reinicia el cubo compartido (§2.4) |
| H-08 evasión / acceso directo | Secreto de origen fijado por Vercel (`routes`/`transforms`, `op: set`) **[D-P]** y comprobado en el proxy de Ubuntu; opcionalmente, restricción de red a rangos de Vercel si el plan/registro lo permite **[P]** | Vercel + proxy/red | Sin secreto, cualquiera podría llamar al origen con cabeceras falsas |
| H-01 límite no global | Mantener **1 worker uvicorn**; documentar la restricción. Si se necesita más capacidad, pasar a almacén compartido (decisión aparte) | Servicio | Con 1 proceso no hay multiplicación |
| H-01 abuso en el borde | Regla de Vercel Firewall Rate Limiting sobre `/api/:path*` (si el plan lo permite: Hobby 1 regla, ventana fija 10 s–10 min) **[D-P]** | Vercel | Corta antes de consumir origen y cubo local; a verificar en el proyecto |
| H-01 método no soportado | En nginx, rechazar métodos distintos de `POST` en `/api/analyze/` (el navegador solo usa POST) | Proxy | Evita `OPTIONS`/`GET` consumiendo cupo (O-07) |
| H-05 concurrencia | `MAX_CONCURRENT_ANALYSES=4` con 1 worker; alinear con la capacidad real de LiteLLM; timeout 30 s | app + VPS IA | Techo determinista de 4 llamadas simultáneas |
| H-05 conexiones entrantes | uvicorn `--limit-concurrency` y/o `limit_conn` en nginx | Servicio/proxy | Evita acumulación de conexiones lentas |
| H-06 docs expuestas | `APP_ENV=production` en el entorno del proceso; comprobar 404 tras cada despliegue | Config | La configuración por defecto es `development` |
| H-02 apagado | Procedimiento documentado: `SERVICE_ENABLED=false` + reinicio; alternativa inmediata: bloqueo en Vercel/proxy | Config/plataforma | Sin reinicio no surte efecto (caché) |
| H-04 / tamaño | `MAX_REQUEST_BODY_BYTES=65536` (no bajar de ~32 KiB); nginx por encima (96–128 KiB); Vercel 4,5 MB | app + proxy + plataforma | Corta temprano sin rechazar mensajes válidos |
| Caché de respuestas de usuario | `x-vercel-enable-rewrite-caching: 0` en la ruta `/api/:path*` **[D-P]** | Vercel | Evita que un rewrite externo cachee respuestas |
| Observabilidad | Logs de acceso + eventos de rechazo sin datos sensibles; alertas de picos y caídas | SO/servicio | Detecta abuso y fallos sin saturar disco |

### 8.3 Decisiones condicionales que evitar

- **No** configurar `RATE_LIMIT_CLIENT_IP_HEADER=x-forwarded-for` si el proxy de Ubuntu va a concatenar entradas; usar `x-real-ip` sobrescrita por el proxy (o `x-vercel-forwarded-for` si se decide usarla) y demostrarlo en preproducción.
- **No** confiar en `x-forwarded-for`/`x-real-ip` mientras el origen sea alcanzable directamente sin secreto de origen o sin restricción de red.
- **No** añadir Redis/Upstash con la arquitectura actual de un solo VPS.
- **No** aumentar `MAX_CONCURRENT_ANALYSES` sin conocer los límites del VPS LiteLLM/Cohere.
- **No** "solucionar" H-01/H-05 con solo una regla de WAF: no limita concurrencia saliente ni protege si se accede directo al origen.
- **No** implementar CORS abierto en el backend como atajo para separar orígenes; si se separa el API, lista exacta de orígenes y coordinación con Yellow Team (R-08).

### 8.4 Evidencia que faltará hasta probar en preproducción

Las configuraciones descritas son **implementables**, no verificadas. La eficacia solo podrá declararse tras ejecutar las pruebas diseñadas de §12 en un entorno de preproducción autorizado. Mientras tanto, los controles deben figurar como **recomendados/pendientes**, no como verificados.

---

## 9. Variables de configuración necesarias

Ningún valor de esta tabla es un secreto real. Los secretos se provisionan por el mecanismo seguro que decida el usuario (gestor de secretos o `EnvironmentFile` con permisos restringidos), nunca pegados en el chat, informes ni repositorio.

| Variable | Finalidad | Valor recomendado en producción | ¿Secreto? | Estado / observaciones |
|---|---|---|---|---|
| `APP_ENV` | Desactiva docs/redoc/openapi | `production` | No | **[V-R]** debe existir antes del arranque; verificar 404 |
| `SERVICE_ENABLED` | Interruptor de apagado | `true` (explícito) | No | **[V-R]** requiere reinicio; procedimiento de emergencia a `false` |
| `LITELLM_BASE_URL` | Endpoint OpenAI-compatible del VPS OVH | URL HTTPS válida ya acordada (sin credenciales) | No | **[V-R]** validación HTTPS en `config.py:81-104`; valor real **[P]** |
| `LITELLM_API_KEY` | Autenticación contra LiteLLM | Provista por gestor seguro | **Sí** | Nunca en repo, logs, respuestas ni `VITE_*`; rotación **[P]** |
| `COHERE_MODEL` | Modelo a invocar | `command-a-03-2025` (previsto) | No | **[P]** confirmar disponibilidad real en la cuenta/modelo |
| `COHERE_TIMEOUT_SECONDS` | Timeout de la llamada saliente | `30` (rango 1–120) | No | **[V-R]** `config.py:182-184` |
| `COHERE_MAX_TOKENS` | Cota de salida | `700` (rango 64–2048) | No | **[V-R]** mantener acotado |
| `COHERE_TEMPERATURE` | Temperatura | `0.2` | No | **[V-R]** |
| `RATE_LIMIT_REQUESTS` | Peticiones por ventana y cliente | `10` (valorar 5 en producción) | No | **[V-R]** |
| `RATE_LIMIT_WINDOW_SECONDS` | Ventana deslizante | `60` | No | **[V-R]** |
| `RATE_LIMIT_MAX_CLIENTS` | Tope de cubos en memoria | `10000` | No | **[V-R]** desalojo al superar el tope (E-16) |
| `RATE_LIMIT_CLIENT_IP_HEADER` | Cabecera de IP confiable | `x-real-ip` **solo tras** cerrar la cadena de confianza | No | **[V-R]** por defecto vacío; configurar en preproducción tras verificar §2.5 |
| `MAX_CONCURRENT_ANALYSES` | Semáforo de concurrencia | `4` | No | **[V-R]** rango 1–100; alinear con LiteLLM |
| `MAX_REQUEST_BODY_BYTES` | Límite temprano de cuerpo | `65536` (no menos de ~32768) | No | **[V-R]** rango 1 KiB–10 MiB; O-08 |
| `ORIGIN_SECRET` | Secreto compartido Vercel↔proxy Ubuntu para el rewrite | Valor aleatorio largo (gestión de secretos) | **Sí** | **[D-P]** variable en Vercel; almacenar el mismo valor en el proxy de Ubuntu; rotación coordinada |
| `VITE_API_BASE_URL` (frontend) | Base de la API | `/api` (mismo origen) | No | **[V-R]** si se mantiene el rewrite; la URL pública no es secreta |
| `FORWARDED_ALLOW_IPS` / `--forwarded-allow-ips` (uvicorn) | Confianza de uvicorn en cabeceras de proxy | `127.0.0.1` (valor por defecto) o deshabilitar si se usa cabecera explícita | No | **[D-P]** no usar `*`; documentar la decisión |

Variables de proxy (nginx, nombres de directivas, no secretos): `client_max_body_size`, `proxy_set_header X-Real-IP`, `proxy_set_header X-Forwarded-For`, comprobación de `x-origin-secret`, `limit_req`/`limit_conn` opcionales.

**Pendiente:** confirmar si estas variables están en `app/.env.example` con valores ficticios y descripción (NV-04) **[P]**.

---

## 10. Riesgos que permanecen abiertos

| ID | Riesgo residual | Origen | Condición / estado | Responsable |
|---|---|---|---|---|
| R-11 | **Cubo compartido o evasión del límite** si la cadena de confianza de la cabecera no se configura o se configura mal (H-08) | H-08 | **Abierto** hasta configurar y probar en preproducción; S2/S3/S4 de §3.2 | Blue (config) + usuario (autorización); Purple (prueba) |
| R-12 | **Límite multiplicado por procesos** si se arrancan varios workers/réplicas (H-01) | H-01 | **Abierto** hasta fijar y documentar 1 worker o migrar a almacén compartido | Blue / operación |
| R-13 | **Saturación del proveedor** por concurrencia no alineada o cuota desconocida de LiteLLM/Cohere (H-05) | H-05 | **Abierto** hasta obtener límites del VPS y probar | Usuario/VPS + Blue |
| R-14 | **Acceso directo al origen** saltándose Vercel (cabeceras falsificables, abuso del API, bypass de WAF) | H-08 / R-05 | **Abierto** mientras no exista secreto de origen o restricción de red | Blue (proxy/red) |
| R-15 | **Caché de respuestas de usuario** en el rewrite externo de Vercel | Privacidad / integridad | **Pendiente de verificar**; mitigación: `x-vercel-enable-rewrite-caching: 0` | Blue |
| R-16 | **Exposición de `/docs`** si `APP_ENV` no está definida antes del arranque | H-06 | **Pendiente de verificar** tras despliegue (404) | Blue |
| R-17 | **Sin telemetría de seguridad propia** ni alertas de picos/rechazos; logs de acceso sin retención definida | Blue Team | **Abierto**; solo logs de plataforma/servicio por defecto | Blue |
| R-18 | **Ausencia de copia/recuperación definida** del VPS (configuración, unidad systemd, certificados, secretos referenciados) y de RTO/RPO | Continuidad | **Abierto**; no hay datos persistidos de usuarios, pero sí configuración operativa | Usuario/Blue |
| R-19 | **Rotación/gestión de secretos** (`LITELLM_API_KEY`, `ORIGIN_SECRET`) no definida (custodia, rotación, revocación) | R-03 | **Pendiente** de decisión del usuario | Usuario/Blue |
| R-20 | **IP compartida (CGNAT) e IPv6 rotatorio** permiten agotar cupo ajeno o eludir; desalojo de cubos al superar `max_clients` | H-01/H-08 | **Abierto y aceptado como residual** si se mantiene el prototipo; mitigación parcial con WAF en el borde | Blue |
| R-21 | **Sin CI ni escaneo de dependencias** (O-01/O-10, NV-03) y evidencia de pruebas con cambios sin commit (O-04) | Trazabilidad | **Abierto**; corresponde a Purple y a la coordinación | Purple / usuario |
| R-22 | **Plan de Vercel desconocido**: número de reglas WAF, rewrites externos, cuerpo y plazos varían por plan | Plataforma | **Pendiente de información** | Usuario |
| R-23 | **Instancia LiteLLM posiblemente compartida** con otras herramientas (mismo host/path en `.opencode/opencode.json`); impacto en cuota y concurrencia | H-05 | **Pendiente de confirmar** | Usuario |

Riesgos previos que siguen vigentes fuera de este alcance: H-03 semántico (Red/Purple, NV-02), O-03 contrato de errores y pruebas de frontend (Yellow/Purple), O-04/O-06/O-10 (trazabilidad/CI, Purple).

---

## 11. Decisiones que requieren autorización del usuario

Ninguna de las siguientes se ha ejecutado ni se ejecutará sin autorización expresa:

1. **Confirmar la arquitectura de referencia** y resolver la discrepancia documental: ¿backend FastAPI en servidor Ubuntu (encargo actual) o en Vercel (dossier/preanálisis)? ¿Se actualiza la documentación?
2. **Confirmar la topología de comunicación**: (a) mismo origen con rewrite de Vercel hacia Ubuntu (recomendado; no requiere CORS), o (b) dominio de API separado con CORS restringido (requiere cambio de código de Yellow Team).
3. **Aprobar el patrón H-08**: secreto de origen Vercel↔proxy Ubuntu, restricción del origen a tráfico verificado, proxy que sobrescribe `X-Real-IP`/`X-Forwarded-For` y `RATE_LIMIT_CLIENT_IP_HEADER=x-real-ip`. Supone crear/editar `vercel.json`, una variable secreta `ORIGIN_SECRET` en Vercel y configuración de proxy en Ubuntu (cambios de infraestructura no realizados).
4. **Elegir el proxy inverso/TLS en Ubuntu** (nginx o Caddy) y confirmar **1 worker uvicorn** (recomendado) o asumir multi-worker (implicaría almacén compartido y cambio de código).
5. **Decidir sobre el plan de Vercel y la regla de rate limiting de borde**: qué plan tiene la cuenta, si se crea una regla WAF para `/api/:path*` y quién la administra (no se crean cuentas ni se contratan servicios).
6. **Aprobar la configuración de producción y el procedimiento de cambios/reinicios**: fichero de entorno restringido, unidad systemd, usuario dedicado, comprobaciones posteriores (404 en docs, 503 con `SERVICE_ENABLED=false`), y quién custodia `LITELLM_API_KEY` y `ORIGIN_SECRET` (sin compartir valores).
7. **Aportar la información del VPS LiteLLM/Cohere** necesaria para H-05 (capacidad, `max_parallel_requests`, cuota/RPM, si se comparte con el editor) y confirmar `COHERE_MODEL`.
8. **Autorizar la actualización documental** de `.env.example`/documentación de variables (sin secretos) y su verificación, dado que Blue no ha accedido a esos archivos.
9. **Autorizar pruebas de validación en preproducción** (§12) y, más adelante, cambios de configuración/despliegue. Hasta entonces, los controles quedan como **recomendados**, no implementados ni verificados.
10. **Decidir si se implementa telemetría y copias/recuperación** del VPS en esta etapa o se pospone a la preparación del despliegue (Etapa 8), con RTO/RPO y retención.
11. **Confirmar que no se avanza a Etapa 4** y que no se modifica el código de la aplicación (cualquier cambio de CORS, cabeceras o almacén compartido corresponde a Yellow Team con la correspondiente transferencia).

---

## 12. Verificación diseñada (no ejecutada)

Pruebas propuestas para el entorno de preproducción autorizado. Ninguna se ha ejecutado. Deben separar **configuración presente** de **eficacia demostrada**.

| ID | Prueba | Resultado esperado | Estado |
|---|---|---|---|
| V-01 | `GET /docs`, `/redoc`, `/openapi.json` en preproducción con `APP_ENV=production` | `404` en las tres; `/api/health` `200` | Diseñada, no ejecutada |
| V-02 | Dos IPs públicas distintas; cliente A agota su cupo | A recibe `429` con `Retry-After`; B sigue recibiendo `200` (sin cubo compartido) | Diseñada, no ejecutada |
| V-03 | Petición directa al origen sin `x-origin-secret` | Rechazo `403`/`404` (según diseño) sin llegar a la aplicación | Diseñada, no ejecutada |
| V-04 | Petición a través de Vercel con `X-Real-IP`/`X-Forwarded-For` falsificados por el cliente | El backend usa la IP real del visitante (no la inyectada); el límite no se elude | Diseñada, no ejecutada |
| V-05 | Repetición de V-02 con dos procesos/instancias (si se autoriza multi-worker) | El umbral debe ser global o estar cubierto por el borde; si no, evidencia de R-12 | Diseñada, no ejecutada |
| V-06 | `SERVICE_ENABLED=false` + reinicio | `503` estático, proveedor no invocado, `/api/health` `200`, sin fuga de configuración | Diseñada, no ejecutada |
| V-07 | Cuerpo de 100 KiB y de 5 MB | `413` con JSON estático en el límite de la aplicación o del borde; sin llamada al proveedor | Diseñada, no ejecutada |
| V-08 | Carga controlada con `MAX_CONCURRENT_ANALYSES=4` y proveedor lento simulado | Máximo 4 llamadas simultáneas por proceso; resto `503`; liberación tras finalizar y tras excepción | Diseñada, no ejecutada |
| V-09 | Inspección de cabeceras de respuesta del rewrite `/api/*` | Sin caché de respuestas de análisis; sin cabeceras que revelen tecnología/versiones innecesarias | Diseñada, no ejecutada |
| V-10 | Revisión de logs tras V-02/V-03/V-06 | Eventos de rechazo registrados sin cuerpo ni secretos, con retención y alerta operativa | Diseñada, no ejecutada |

---

## Anexo A — Plantilla 02 (Despliegue, hardening y telemetría) cumplimentada

**Flujo:** Yellow Team / AppSec → Blue Team.
**Finalidad:** contexto operativo para proteger el entorno; se cumplimenta con lo disponible y se marcan los huecos.

### 1. Identificación y versión
- **Proyecto / aplicación:** ProtegeMe AI (backend FastAPI + frontend React/Vite).
- **Repositorio:** `F:\Proyectos\Protegeme_IA` (carpeta `app/`).
- **Rama y commit exactos:** rama `main`; Red Team declara base `c13e02a` con cambios de árbol de trabajo (O-04 sin cerrar). **[P]** porque Blue no ha ejecutado Git.
- **Versión de la aplicación:** `0.1.0` (`app/backend/app/main.py:16`).
- **Entorno:** desarrollo local verificado; preproducción/producción **no existen verificados** **[P]**.
- **Responsable de entrega:** Yellow Team / Red Team (informes de Etapa 3).
- **Fecha:** 22-12-2026.

### 2. Arquitectura y exposición
- **Infraestructura y sistema operativo:** Ubuntu previsto (encargo); versión concreta **[P]**.
- **Servidor web / proxy inverso:** nginx/Caddy previsto; **no configurado** **[P]**.
- **Contenedores u orquestador:** no definidos **[P]**.
- **Exposición de red:** pública a través de Vercel (previsto); puertos y firewall del VPS **[P]**.
- **Terminación TLS:** prevista en Vercel y en el proxy de Ubuntu; certificados **[P]**.
- **Usuario y privilegios de ejecución:** dedicado sin privilegios (propuesto); actual **[P]**.
- **Servicios y puertos expuestos:** 443 público en Vercel/proxy; backend en `127.0.0.1` (propuesto); actual **[P]**.
- **Dependencias:** LiteLLM en VPS OVH (HTTPS) → Cohere `command-a-03-2025`; sin base de datos ni colas. Secretos vía variables de entorno/gestor **[P]**.
- **Flujo:** §2.2 y §8.1 de este informe.

### 3. Controles externos y riesgos residuales

| ID | Control / riesgo | Capa | Estado | Evidencia |
|---|---|---|---|---|
| R-11 | Identificación de cliente y cubo por cliente (H-08) | Vercel + proxy Ubuntu + app | **Pendiente** (recomendado) | §2.5, §3, §8.2 |
| R-12 | Límite global (H-01) | Servicio (1 worker) | **Pendiente** de confirmar arranque | §4 |
| R-13 | Concurrencia saliente (H-05) | Servicio + VPS IA | **Pendiente** de datos del proveedor | §5 |
| R-14 | Origen restringido a tráfico de Vercel | Vercel + proxy/red | **Pendiente** | §2.3, §8.2 |
| R-16 | Desactivación de OpenAPI (H-06) | Config (`APP_ENV`) | **Pendiente** de verificar tras despliegue | `main.py:36,43-45` |
| R-15 | Sin caché de respuestas `/api/*` | Vercel/rewrite | **Pendiente** | §6.3 |
| R-17 | Telemetría y alertas | App/SO | **Pendiente** (no implementado) | §6.5 |
| R-18/R-19 | Copias/recuperación y gestión de secretos | VPS/gestor | **Pendiente** de decisión | §10 |
| — | Regla de rate limiting de borde | Vercel WAF | **Asumido/condicionado al plan** | §4.4 |

### 4. Límites operativos requeridos

| Control | Valor y unidad | Capa | Evidencia |
|---|---|---|---|
| Tamaño máximo de petición | 65 536 B (app, por defecto); 96–128 KiB en proxy (propuesto); 4,5 MB Vercel Functions **[D-P]** | App / proxy / plataforma | `config.py:202-206` **[V-R]** |
| Tamaño máximo de subida | No aplica en Etapa 3 (solo JSON); futuro OCR pendiente | — | — |
| Timeout conexión/lectura/ejecución | Proveedor: 30 s (`COHERE_TIMEOUT_SECONDS`); proxy/uvicorn **[P]** | App / servicio | `cohere_service.py:77` **[V-R]** |
| Concurrencia máxima | 4 por proceso (`MAX_CONCURRENT_ANALYSES`) con 1 worker | App | `analysis.py:36-38` **[V-R]** |
| Límites CPU/memoria | No configurados; VPS a definir | SO/VPS | **[P]** |
| Frecuencia máxima | 10 peticiones/60 s por IP (app) + propuesta WAF | App / Vercel | `config.py:153-158` **[V-R]**; WAF **[D-P]** |
| Cuotas / almacenamiento | Sin persistencia; LiteLLM/Cohere **[P]** | VPS IA | — |

**Operaciones costosas:** cada `POST /api/analyze/message` invoca a un LLM externo (cuota y coste); las llamadas bloquean un hilo del *threadpool* hasta el timeout.

### 5. Secretos y datos sensibles
- **Credenciales requeridas:** `LITELLM_API_KEY` (proveedor); `ORIGIN_SECRET` (Vercel↔origen, propuesto). Sin valores en este informe.
- **Mecanismo de inyección:** entorno del proceso (Vercel Environment Variables / `EnvironmentFile` de systemd o gestor de secretos); nunca `app/.env` desplegado ni prefijo `VITE_` **[P]**.
- **Custodia/rotación:** **[P]** — decisión del usuario (R-19). `ORIGIN_SECRET` con rotación coordinada Vercel↔origen.
- **Datos que nunca deben registrarse:** claves, cabeceras de autorización, `x-origin-secret`, texto de los mensajes analizados, IPs más allá de lo mínimo con retención.
- **Rutas de escritura:** no definidas; la aplicación no persiste datos **[V-R]**.
- **Procedimiento ante exposición:** preservar evidencia, evaluar alcance, revocar/rotar con autorización y auditar accesos (política Blue).

### 6. Telemetría y detección
- **Estado:** sin telemetría propia; solo logs de servicio/proxy por defecto **[V-R]/[P]**.
- **Eventos recomendados:** rechazos 413/429/503, errores 502/504, reinicios, fallos de arranque por configuración, accesos rechazados por secreto de origen (403).
- **Formato:** estructurado con marca temporal, nivel, identificador de correlación, componente, operación y resultado; sin cuerpo ni secretos. Sanitizar todo dato controlado por el usuario (CWE-117).
- **Protección:** limitar tasa de eventos repetidos, rotación/retención definida, acceso restringido e integridad.
- **Alertas propuestas:** pico de 429/503, ausencia de `/api/health`, fallo de servicio, error de proveedor sostenido.
- **Evidencia:** pendiente de despliegue y de ejecución de V-10.

### 7. Continuidad y recuperación
- **Copias/aislamiento/cifrado/frecuencia:** **[P]** — no definidas. Sin datos de usuario persistentes, pero sí configuración y secretos referenciados.
- **Última restauración probada:** no existe.
- **RTO/RPO:** **[P]** — a decidir; para prototipo sin persistencia, el RPO de datos es no aplicable y el RTO depende del tiempo de reprovisión del VPS.
- **Dependencias críticas:** Vercel, VPS Ubuntu, VPS LiteLLM/OVH, cuenta Cohere.
- **Procedimiento de recuperación:** **[P]** — a documentar (reprovisión, configuración, secretos, verificación V-01/V-06).

### 8. Entrega de Blue Team: evidencia por control (estado actual)

| Control | Riesgo que reduce | Recurso / parámetro | Estado | Prueba | Resultado/evidencia |
|---|---|---|---|---|---|
| Limitador en memoria | H-01 | `protection.py:36-69`; `guard.py:161-178`; `RATE_LIMIT_*` | **Implementado y verificado en local** (evidencia Red Team E-13/E-14/E-15/E-29); **no verificado en despliegue** | E-13/E-14/E-15/E-29 (Red Team) | Parcial: falta escenario proxy |
| Semáforo de concurrencia | H-05 | `analysis.py:36-38,98-99`; `protection.py:94-101`; `MAX_CONCURRENT_ANALYSES` | **Implementado y verificado en local** (E-24); **no verificado en despliegue** | E-24 (Red Team) | Parcial: falta capacidad proveedor y multi-proceso |
| Resolución de IP confiable | H-08 | `protection.py:124-155`; `RATE_LIMIT_CLIENT_IP_HEADER` | **Recomendado / pendiente** | V-02, V-03, V-04 (diseñadas) | Sin evidencia en despliegue |
| Secreto de origen | H-08/R-14 | `vercel.json` (transform), proxy Ubuntu, `ORIGIN_SECRET` | **Recomendado / no implementado** | V-03 (diseñada) | Sin evidencia |
| Regla WAF de borde | H-01 | Vercel Firewall | **Recomendado / condicionado al plan** | V-02 (diseñada) | Sin evidencia |
| `APP_ENV=production` | H-06 | entorno del proceso | **Verificado en local** (E-25); **no verificado en despliegue** | V-01 (diseñada) | Pendiente en producción |
| `SERVICE_ENABLED` | H-02 | entorno + reinicio | **Implementado y verificado en local** (E-18/E-19); procedimiento **recomendado** | V-06 (diseñada) | Pendiente de procedimiento |
| Límite de cuerpo | H-04 | `MAX_REQUEST_BODY_BYTES` + proxy/plataforma | **Implementado y verificado en local** (E-23); plataforma **[P]** | V-07 (diseñada) | Parcial |

### 9. Estado de salida
- **Controles implementados (en código, verificados en local):** límite de frecuencia, semáforo de concurrencia, límite de cuerpo, interruptor de servicio, OpenAPI desactivada en producción.
- **Controles verificados en el entorno de despliegue:** **ninguno** (no hay despliegue verificado).
- **Controles pendientes (recomendados):** identificación de cliente confiable, secreto de origen, cabeceras del proxy, WAF de borde, límites de proxy/uvicorn, telemetría/alertas, configuración de producción y procedimientos de reinicio, copias/recuperación, gestión de secretos.
- **Configuraciones modificadas:** ninguna.
- **Pruebas de hardening y resiliencia:** diseñadas V-01 a V-10, no ejecutadas.
- **Eventos y alertas verificados:** ninguno.
- **Riesgos residuales y responsables:** §10.
- **Estado:** **pendiente de autorización y de información**; no preparado para declarar producción.

---

## Anexo B — Trazabilidad

| Hallazgo | CWE | Corrección de código (Yellow/Red ya verificada) | Control Blue (este informe) | Estado Blue | Prueba (Purple / futura) |
|---|---|---|---|---|---|
| H-08 | CWE-770 | `resolve_client_ip` con cabecera opcional validada (`protection.py:124-155`) | Secreto de origen Vercel↔proxy; proxy que sobrescribe `X-Real-IP`/`X-Forwarded-For`; `RATE_LIMIT_CLIENT_IP_HEADER=x-real-ip`; restringir origen | **Recomendado / pendiente** | TEST-XX (V-02, V-03, V-04) |
| H-01 | CWE-770 | Limitador en memoria y middleware (`protection.py:36-69`, `guard.py:161-178`) | 1 worker uvicorn; regla de borde Vercel WAF; rechazo de métodos no soportados en proxy | **Pendiente de configuración** | TEST-24 (local) + V-02/V-05 |
| H-05 | CWE-400 | Semáforo por proceso (`analysis.py:36-38`) | 1 worker; `MAX_CONCURRENT_ANALYSES=4` alineado con LiteLLM; `COHERE_TIMEOUT_SECONDS=30`; `--limit-concurrency`/`limit_conn` | **Pendiente de datos del proveedor** | TEST-28 (local) + V-08 |
| H-02 | CWE-693 | `SERVICE_ENABLED` en middleware | Procedimiento de apagado con reinicio; bloqueo alternativo en borde | **Recomendado** | V-06 |
| H-04 | CWE-400 | Límite temprano de cuerpo | Coherencia de límites app/proxy/plataforma; no cachear `/api/*` | **Parcial** | V-07, V-09 |
| H-06 | CWE-200 | OpenAPI desactivada con `APP_ENV=production` | `APP_ENV=production` en entorno del proceso + comprobación 404 | **Pendiente de verificación** | V-01 |
| H-07 | — | Dependencias fijadas | Construir entorno desde `requirements.txt` (Etapa 8) | **Pendiente** | TEST-29 / CI (Purple) |

---

*Fin del informe. Generado por Blue Team el 22-12-2026 sobre inspección estática del repositorio y documentación oficial de Vercel y Uvicorn consultada el 22-12-2026. No se ha modificado código, configuración, `.env`, informes previos ni pruebas; no se han realizado llamadas a proveedores, despliegues, commits ni push. Pendiente de autorización del usuario para cualquier paso posterior. No se avanza a Etapa 4.*
