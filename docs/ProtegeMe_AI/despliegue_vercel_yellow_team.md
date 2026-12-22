# Preparación del despliegue en Vercel — Yellow Team (Etapa 3)

> **Equipo:** Yellow Team (implementación / Secure by Design)
> **Fecha:** 22-12-2026
> **Referencias:** `docs/ProtegeMe_AI/ProtegeMe_AI_Dossier.md` (§13), `docs/ProtegeMe_AI/preanalisis_etapa0.md` y `docs/ProtegeMe_AI/revision_blue_team_despliegue.md` (v2 corregida).
> **Alcance:** preparar la configuración de despliegue de frontend React + Vite y backend FastAPI en Vercel bajo el mismo dominio, conservando LiteLLM en el VPS OVH y Cohere `command-a-03-2025`.
> **Estado:** configuración y comprobaciones locales preparadas. **No se ha desplegado en Vercel**; la compatibilidad efectiva y los controles de plataforma deben verificarse en un despliegue Preview autorizado.

---

## 1. Compatibilidad revisada con la estructura actual

| Aspecto | Situación actual | Encaje con Vercel |
|---|---|---|
| Estructura de la aplicación | `app/frontend/` y `app/backend/` | Vercel Services puede declarar ambos servicios dentro de un mismo proyecto; el proyecto debe configurarse con **Root Directory = `app`**. |
| Frontend | React 19 + Vite 8; `fetch('/api/analyze/message')` con URL relativa | Vercel detecta Vite, ejecuta `vite build` y sirve `dist/`. Al usar el mismo dominio no hace falta CORS. |
| Backend | FastAPI 0.135.2; `app/backend/app/main.py` expone `app = create_app()` | Vercel detecta FastAPI desde `requirements.txt`; el servicio backend declara `root: "backend/"` y `entrypoint: "app.main:app"`. |
| Versión de Python | `app/backend/.python-version` = `3.13` | Vercel admite Python 3.13 según el preanálisis; debe confirmarse en Preview. |
| Dependencias Python | `requirements.txt` con cierre completo fijado (H-07) | Instalación reproducible; sin dependencias nativas propias. |
| Rutas `/api/*` | `GET /api/health`, `POST /api/analyze/message` | El rewrite `/api/(.*)` hacia el servicio backend se evalúa antes del catch-all del frontend y conserva la ruta original. |
| CORS | Backend sin `CORSMiddleware`; frontend y API comparten dominio | Correcto para mismo origen; no se ha añadido CORS. |
| Variables de entorno | `APP_ENV`, `SERVICE_ENABLED`, límites y cabecera de cliente ya soportados por `config.py` | Se configuran en Vercel por ámbito; `LITELLM_API_KEY` como Sensitive/Secret. |
| Secretos | `LITELLM_API_KEY` solo se usa en backend; frontend no referencia variables de IA ni secretos | No se usa prefijo `VITE_` para secretos; Vite solo expone variables `VITE_*` públicas. |

---

## 2. Configuración de despliegue creada

### `app/vercel.json`

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "services": {
    "frontend": {
      "root": "frontend/"
    },
    "backend": {
      "root": "backend/",
      "entrypoint": "app.main:app"
    }
  },
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": {
        "service": "backend"
      }
    },
    {
      "source": "/(.*)",
      "destination": {
        "service": "frontend"
      }
    }
  ]
}
```

- El rewrite de `/api/(.*)` va **antes** del catch-all del frontend.
- El destino al servicio backend no define `path`, por lo que la ruta original `/api/...` se conserva.
- El proyecto Vercel debe tener **Root Directory = `app`** para que se lea `app/vercel.json` y los `root` relativos apunten a `frontend/` y `backend/`.

### `app/.vercelignore`

Excluye del paquete de despliegue los archivos `.env` y `.env.*` reales, entornos virtuales, cachés de Python, `node_modules`, `dist`, `.vite` y `.vercel`. Es una capa adicional de defensa frente al `.gitignore` de `app/`.

### `.env.example`

**Incidencia:** el intento de actualizar `app/.env.example` fue rechazado por la política de permisos del entorno (`Permission denied: edit`). No se ha modificado ni se ha leído `app/.env` real. El contenido actual de `app/.env.example` solo refleja la configuración antigua (`COHERE_API_KEY`, `COHERE_MODEL`, `APP_ENV`, `SERVICE_ENABLED`, `VITE_API_BASE_URL`) y **no documenta** `LITELLM_BASE_URL`, `LITELLM_API_KEY`, los parámetros `COHERE_*` restantes ni los controles de protección.

Bloque propuesto para sustituir el contenido de `app/.env.example` (sin secretos reales; requiere autorización/permiso de edición):

```env
# ProtegeMe AI — plantilla de variables de entorno (sin secretos reales).
# Nunca incluir valores reales en este archivo ni subir app/.env a Git.

# Backend: entorno y proveedor de IA (LiteLLM en VPS OVH -> Cohere)
APP_ENV=development
SERVICE_ENABLED=true
LITELLM_BASE_URL=https://litellm-vps.example/ia/v1
LITELLM_API_KEY=TU_CLAVE_LITELLM_FICTICIA
COHERE_MODEL=command-a-03-2025
COHERE_TIMEOUT_SECONDS=30
COHERE_MAX_TOKENS=700
COHERE_TEMPERATURE=0.2

# Backend: controles de protección
RATE_LIMIT_REQUESTS=10
RATE_LIMIT_WINDOW_SECONDS=60
RATE_LIMIT_MAX_CLIENTS=10000
RATE_LIMIT_CLIENT_IP_HEADER=
MAX_CONCURRENT_ANALYSES=4
MAX_REQUEST_BODY_BYTES=65536

# Frontend (solo valores públicos)
VITE_API_BASE_URL=/api
```

---

## 3. Variables de entorno y valores recomendados

| Variable | Uso | Valor local (`.env`) | Valor Vercel Production | Secreto |
|---|---|---|---|---|
| `APP_ENV` | Desactiva `/docs`, `/redoc`, `/openapi.json` con `production` | `development` | `production` | No |
| `SERVICE_ENABLED` | Interruptor del análisis (`503` estático si `false`) | `true` | `true` | No |
| `LITELLM_BASE_URL` | Endpoint HTTPS de LiteLLM en OVH | URL acordada | URL acordada | No (infraestructura) |
| `LITELLM_API_KEY` | Autenticación con LiteLLM | ficticia/local | **Sensitive/Secret** en Vercel | **Sí** |
| `COHERE_MODEL` | Modelo a invocar | `command-a-03-2025` | `command-a-03-2025` | No |
| `COHERE_TIMEOUT_SECONDS` | Timeout de la llamada al proveedor | `30` | `30` | No |
| `COHERE_MAX_TOKENS` | Cota de salida | `700` | `700` | No |
| `COHERE_TEMPERATURE` | Temperatura | `0.2` | `0.2` | No |
| `RATE_LIMIT_REQUESTS` | Peticiones por ventana y cliente (por instancia) | `10` | `10` | No |
| `RATE_LIMIT_WINDOW_SECONDS` | Ventana deslizante | `60` | `60` | No |
| `RATE_LIMIT_MAX_CLIENTS` | Cubos máximos por instancia | `10000` | `10000` | No |
| `RATE_LIMIT_CLIENT_IP_HEADER` | Cabecera de IP del cliente | vacío | `x-vercel-forwarded-for` (alternativa: `x-forwarded-for`) | No |
| `MAX_CONCURRENT_ANALYSES` | Semáforo de llamadas simultáneas por instancia | `4` | `4` (o menor según LiteLLM) | No |
| `MAX_REQUEST_BODY_BYTES` | Límite temprano de cuerpo | `65536` | `65536` | No |
| `VITE_API_BASE_URL` | URL pública de la API | `/api` | `/api` | No |

Notas:

- Los cambios de variables de entorno en Vercel **no se aplican a despliegues existentes hasta redesplegar**.
- `RATE_LIMIT_CLIENT_IP_HEADER` debe quedar configurada en Vercel Production con `x-vercel-forwarded-for` (o `x-forwarded-for` si en Preview no llegara la primera) para evitar que todos los clientes compartan el cubo de `scope["client"]` (H-08, informe Blue Team).
- La regla WAF de rate limiting (`/api/analyze`, 10 peticiones/60 s por IP, 429) y el límite de concurrencia en LiteLLM son configuración de plataforma/VPS y **no** se incluyen en `vercel.json` ni en código; quedan a cargo de Blue Team/administrador con autorización.
- No se ha añadido Redis, Upstash ni ningún servicio adicional.

---

## 4. Preparación de controles existentes

- **`APP_ENV`**: `create_app()` desactiva la documentación OpenAPI cuando `APP_ENV=production`. Debe existir antes de importar `app.main` y tras cualquier cambio requiere nuevo despliegue.
- **`SERVICE_ENABLED`**: aplicado en `RequestGuardMiddleware` sobre `/api/analyze/*` con `503` estático y sin invocar al proveedor. Requiere redespliegue; para contención inmediata Blue Team dispone de reglas WAF `deny`/`challenge`.
- **`RATE_LIMIT_CLIENT_IP_HEADER`**: soportada y validada como nombre de cabecera; el valor de IP se valida con `ipaddress`. Vacía en local usa la IP de conexión; en Vercel debe apuntarse a la cabecera que Vercel sobrescribe.
- **Límites**: `RATE_LIMIT_REQUESTS`, `RATE_LIMIT_WINDOW_SECONDS`, `RATE_LIMIT_MAX_CLIENTS`, `MAX_CONCURRENT_ANALYSES`, `MAX_REQUEST_BODY_BYTES` y `COHERE_TIMEOUT_SECONDS` están implementados, validados y con valores por defecto compatibles con la configuración recomendada.
- **Limitación conocida:** el limitador y el semáforo son en memoria y por instancia; Vercel puede escalar varias instancias y reiniciarlas. El borde WAF y el límite de concurrencia de LiteLLM son las barreras globales pendientes de configurar y verificar.

---

## 5. Comprobaciones locales realizadas

| Comprobación | Resultado |
|---|---|
| `app/vercel.json` parseo JSON, servicios y rewrites | Válido; `/api/(.*)` antes de `/(.*)`; `root` existentes; entrypoint `app.main:app` importable desde `app/backend` |
| Backend: `python -m unittest discover -s tests` | **42/42 OK** |
| Frontend: `npm test` | **6/6 OK** |
| Frontend: `npm run build` | **OK** |
| `pip check` | **OK** (`No broken requirements found`) |
| Escaneo de secretos en `app/frontend/src` y `dist` | Sin referencias a `LITELLM_*`, `COHERE_*`, `API_KEY` ni `Bearer`; solo `fetch('/api/analyze/message')` |
| Revisión de `.gitignore` / `.vercelignore` | `.env` y `.env.*` excluidos de Git y del despliegue |

No se han realizado llamadas a Cohere/LiteLLM, no se ha desplegado, no se ha modificado `app/.env` real, no se han hecho commits ni push y no se ha avanzado a otra etapa.

---

## 6. Pasos que necesariamente deben comprobarse en Preview

1. **Proyecto Vercel:** conectar el repositorio con **Root Directory = `app`** y confirmar que Vercel Services (beta) está disponible en el plan.
2. **Detección de servicios:** comprobar que el frontend detecta Vite y compila, y que el backend detecta FastAPI/Python 3.13 y resuelve el entrypoint `app.main:app`.
3. **Enrutado:** verificar que `GET /api/health` llega al backend y responde `200`, y que `POST /api/analyze/message` conserva la ruta `/api/analyze/message`. Verificar que el frontend se sirve en `/`.
4. **Variables:** definir las variables en Production/Preview y redesplegar; confirmar que `APP_ENV=production` produce `404` en `/docs`, `/redoc` y `/openapi.json` (V-01).
5. **Identificación de cliente:** confirmar que `x-vercel-forwarded-for` llega al backend y que `RATE_LIMIT_CLIENT_IP_HEADER=x-vercel-forwarded-for` aísla clientes por IP; comprobar que cabeceras falsificadas por el cliente no cambian la clave (V-02, V-03, V-04).
6. **Rate limit:** superar el umbral y comprobar `429` sin invocar al proveedor; verificar que el límite por instancia no se multiplica de forma descontrolada y que la regla WAF de borde (si se configura) responde 429 (V-02, V-05).
7. **Interruptor de servicio:** con `SERVICE_ENABLED=false` y nuevo despliegue, comprobar `503` estático, `/api/health` `200` y ninguna llamada al proveedor (V-06).
8. **Cuerpo:** comprobar `413` de la aplicación con cuerpo > 64 KiB y `413` de plataforma con cuerpo > 4,5 MB, sin llamada al proveedor (V-07).
9. **Concurrencia:** coordinar con el VPS LiteLLM el límite de paralelismo y comprobar rechazos controlados y liberación de cupo (V-08).
10. **Cabeceras, caché y logs:** revisar que las respuestas de `/api/*` no se cachean ni revelan tecnología/versiones internas y que los logs de Vercel no contienen secretos ni cuerpos de mensajes (V-09, V-10).
11. **Paquete desplegado:** confirmar que `app/.env` real no se ha subido y que `LITELLM_API_KEY` solo está disponible en el runtime del backend (no en el bundle del navegador).
12. **Plan y reglas WAF:** confirmar plan real de Vercel y configurar/verificar la regla WAF de rate limiting y las reglas de contingencia fuera del repositorio.

Si el entrypoint `app.main:app` no fuera resuelto por la versión actual del runtime en Preview, la alternativa a validar es omitir `entrypoint` y dejar que Vercel detecte `app/main.py` dentro de `backend/`, o usar `pyproject.toml` con `[tool.vercel] entrypoint`; cualquier ajuste se hará tras la evidencia de Preview y con autorización.
