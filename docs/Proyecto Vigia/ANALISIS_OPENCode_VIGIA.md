# Auditoría técnica y propuesta de configuración de OpenCode para VIGIA

**Versión del informe:** 1.1
**Fecha:** 18 de diciembre de 2026
**Versión de OpenCode analizada:** 2.6.4 (configuración V2)
**Alcance:** el análisis inicial (fase 1) fue de inspección y planificación exclusivamente. La Fase A se ejecutó después con autorización expresa y quedó registrada en la §15 y cerrada en la §16. Este informe es el entregable de la auditoría y el registro de cierre.

---

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Estado actual del proyecto](#2-estado-actual-del-proyecto)
3. [Diagnóstico de los agentes existentes](#3-diagnóstico-de-los-agentes-existentes)
4. [Arquitectura recomendada de agentes](#4-arquitectura-recomendada-de-agentes)
5. [Matriz de permisos](#5-matriz-de-permisos)
6. [Propuesta de Skills](#6-propuesta-de-skills)
7. [Evaluación de MCP](#7-evaluación-de-mcp)
8. [Flujos de colaboración](#8-flujos-de-colaboración)
9. [Estructura de directorios recomendada](#9-estructura-de-directorios-recomendada)
10. [Plan de implantación por fases](#10-plan-de-implantación-por-fases)
11. [Riesgos y decisiones pendientes](#11-riesgos-y-decisiones-pendientes)
12. [Referencias técnicas](#12-referencias-técnicas)
13. [Propuesta priorizada de implantación](#13-propuesta-priorizada-de-implantación)
14. [Resumen de conclusiones y limitaciones](#14-resumen-de-conclusiones-y-limitaciones)
15. [Registro de ejecución de la Fase A](#15-registro-de-ejecución-de-la-fase-a-18-de-diciembre-de-2026)
16. [Cierre formal de la Fase A](#16-cierre-formal-de-la-fase-a-18-de-diciembre-de-2026)

**Clasificación de afirmaciones:** en todo el informe se distingue entre **[E]** configuración existente, **[C]** funcionalidad comprobada, **[P]** propuesta de mejora y **[V]** recomendación pendiente de validación.

---

## 1. Resumen ejecutivo

VIGIA es un sistema de vigilancia de zonas restringidas por visión artificial (OpenCV + YOLO + ByteTrack), backend FastAPI, dashboard React + VITE, persistencia SQLite y análisis de eventos mediante LLM (Cohere API / Ollama local). Su especificación (`docs/Proyecto Vigia/VIGIA_Proyecto.md`, v0.2) está completa y es técnicamente sólida. Al momento del análisis el repositorio no contenía ninguna línea de código de aplicación; **tras la Fase A (§15) cuenta con un scaffold inicial** (`backend/`, `frontend/`, `.env.example`).

La configuración de OpenCode 2.6.4 existente es **válida en lo esencial** (la ruta `.opencode/opencode.json`, los campos `default_agent`, `instructions` y `providers`, y el formato Markdown con frontmatter de los agentes son soportados por el schema V2), pero presenta deuda de alineación y tres hallazgos críticos:

| # | Hallazgo crítico | Severidad | Sección |
|---|---|---|---|
| H-1 | **Clave API de LiteLLM en texto plano dentro de `.opencode/opencode.json`, con el archivo versionado en Git.** Contradice el propio patrón documentado por el proyecto (`{file:../.secrets/litellm-api-key}` en `docs/opencode help/CONFIGURACION.md`) y las reglas de `AGENTS.md`. Requiere rotación de la clave y retirada del historial (autorización humana). | Crítica | §2, §11 |
| H-2 | **Cadena de delegación rota:** `senior` permite delegar en los 4 equipos RUEDA, pero ellos están en `mode: primary`; en OpenCode V2 un agente `primary` no puede lanzarse como subagente (debe ser `subagent` o `all`). La delegación declarada no funciona. | Alta | §3, §4 |
| H-3 | **Agentes sin bloque de permisos:** `Junior` y `ciberseguridad` no declaran `permissions` ni `mode`, por lo que heredan permisos por defecto (mucho más permisivos que el resto), e `Junior` incluye instrucciones que chocan con la seguridad del repositorio (crear `.env` automáticamente, usar `fetch_webpage`, convenciones JavaScript ajenas a Python). | Alta | §3 |

Hallazgos adicionales relevantes:

- **[E]** Los 8 agentes están **triplicados** en `.opencode/agents/*.md`, `.github/agents/*.agent.md` (Copilot) y 7 en `.codex/agents/*.toml` (Codex): riesgo de deriva y triple mantenimiento.
- **[E]** No existe ninguna Skill de VIGIA. `.agents/skills/` contiene 4 skills de plantilla (`php-best-practices`, `mysql`, `javascript-pro`, `chrome-devtools`) contradictorias con el stack Python.
- **[E]** El `README.md` de la raíz es una plantilla genérica con badges de PHP/MySQL/Supabase, incoherente con VIGIA.
- **[E]** `AGENTS.md` y `prompts/` pertenecen a la normativa **RUEDA DE COLORES de un repositorio de formación en ciberseguridad**; conviven con un propósito de desarrollo de producto que aún no está definido en el repo.
- **[E]** Los MCP se configuran en el ámbito **global** (fuera del repositorio): no han podido inspeccionarse aquí (ver limitaciones, §13).
- **[E][C]** Existen duplicidades entre MCP habilitados (`context7` vs `context7_busqueda_docs`; `filesystem_archivos` vs herramientas nativas; `gh_grep_buscar_codigo` vs `github_gestion_repos`).

**Conclusión general:** el punto de partida es adecuado para arrancar VIGIA tras aplicar la Fase A del plan (§10): correr H-1, reparar H-2, cerrar H-3, fusionar el Context7 duplicado y crear 4-5 Skills esenciales. El resto puede desarrollarse por iteraciones.

---

## 2. Estado actual del proyecto

### 2.1 Inventario del repositorio **[E][C]**

| Elemento | Existe | Responsabilidad | Estado |
|---|---|---|---|
| `docs/Proyecto Vigia/VIGIA_Proyecto.md` | Sí (556 líneas) | Especificación técnica de VIGIA 1.0 (v0.2) | Completa y vigente |
| `docs/ANALISIS_OPENCode_VIGIA.md` | Este informe | Auditoría de configuración OpenCode | Generado en esta tarea |
| `.opencode/opencode.json` | Sí | Configuración del proyecto (proveedor LiteLLM, modelo, `default_agent`, `instructions`) | Válido en 2.6.4; **contiene clave API en texto plano (H-1)** |
| `.opencode/agents/` | 8 agentes | Agentes OpenCode (Markdown + frontmatter) | Formato V2 correcto; ver §3 |
| `AGENTS.md` | Sí | Normativa de coordinación RUEDA DE COLORES | Vigente, pero pertenece al ámbito de formación |
| `prompts/` | 11 documentos | Roles, guía operativa y plantillas de trazabilidad | Vigente |
| `README.md` (raíz) | Sí | Plantilla genérica | **Desactualizado**: badges y stack ajenos a VIGIA |
| `.agents/skills/` | 4 skills | Skills de plantilla (PHP, MySQL, JS, Chrome DevTools) | Sin relación con VIGIA |
| `.github/agents/` | 8 archivos `.agent.md` | Espejo de agentes para GitHub Copilot | Duplicación **[E]** |
| `.codex/agents/` | 7 archivos `.toml` | Espejo de agentes para Codex | Duplicación **[E]** |
| `scripts/` | Hooks Git + instaladores | Control de commits | Presente |
| `.gitignore` | Sí | Excluye `.secrets/`, `.env*`, vídeos/cachés | Correcto (no retira archivos ya versionados) |
| `.secrets/` | Presente | Credenciales locales | **No accedida** (norma del proyecto) |
| `backend/`, `frontend/`, `tests/` | **No** | Código VIGIA | **No existe aún** |
| `opencode.json` (raíz) | No | — | La configuración vive solo en `.opencode/` (ruta válida en 2.6.4 **[C]**) |
| `opencode.jsonc` | No | — | No existe |
| Skills de VIGIA | No | — | Pendiente (§6) |
| Estado Git | Rama `main`, limpia, 2 commits | — | Sin cambios pendientes |

### 2.2 Configuración actual de OpenCode **[E]**

- **[E]** Versión declarada por el usuario: OpenCode 2.5.1 en la documentación interna (`docs/opencode help/CONFIGURACION.md`, revisada el 13/12/2026); **este análisis se realiza contra la versión actual 2.6.4** y su documentación oficial.
- **[E]** `.opencode/opencode.json`: proveedor `litellm` con 24 modelos declarados, `model: litellm/qwen3-coder-480b`, `default_agent: coordinator`, `instructions: [prompts/05_Guia_Operativa_Ciclo_de_Seguridad.md, prompts/04_Plantilla_Trazabilidad_y_Cierre.md]`.
- **[C]** Todos los campos anteriores son válidos en el schema V2 de 2.6.4 (verificado: `default_agent`, `instructions`, `providers`).
- **[E]** No existe bloque `permissions` global ni `policies` en la configuración del proyecto.
- **[E]** No existe sección `mcp` en el proyecto → los MCP se configuran en el ámbito global (`~/.config/opencode/opencode.json`).
- **[V]** Context7 instalado con `npx ctx7 setup --opencode` y autenticado (declarado por el usuario; coherente con la disponibilidad de las herramientas `context7` y `context7_busqueda_docs` en esta sesión).

### 2.3 MCP declarados **[E]**

| Habilitados | Deshabilitados |
|---|---|
| context7, context7_busqueda_docs, everything_testing, filesystem_archivos, gh_grep_buscar_codigo, github_gestion_repos, memory_persistente | fetch_web, gdrive_google, git_operaciones, openmemory_vps, postgres_base_datos, sentry_monitoreo, sqlite_base_datos, time_fechas |

**[C]** Los 7 MCP habilitados coinciden con las herramientas MCP realmente disponibles en la sesión de análisis. Los deshabilitados no están conectados (coherente con el campo `disabled` de 2.6.4; en V1 era `enabled`).

---

## 3. Diagnóstico de los agentes existentes

**[C]** Todos los archivos de `.opencode/agents/` han leídos íntegramente. En 2.6.4 los modos son `primary` (agente principal de sesión), `subagent` (solo se lanza como hijo en sesión de fondo) y `all` (ambos); si se omite, el defecto es `primary`. Las reglas de permisos se evalúan en orden y **gana la última que coincide**.

### 3.1 Tabla por agente

| Agente | Modo **[E]** | Permisos **[E]** | Delegación **[E]** | Responsabilidad real (instrucciones) | Duplicidades / limitaciones | Compatibilidad VIGIA |
|---|---|---|---|---|---|---|
| `coordinator` | `primary` | Lectura total; `edit`/`shell`/web/subagente: **deny**; denegación de `.secrets*`, `.env*`, `credentials.json` | Ninguna (por diseño) | Analiza solicitudes, identifica el equipo RUEDA y coordina sin modificar archivos; lee `AGENTS.md` y `prompts/` | Ninguna. Orden de reglas correcto (amplias primero, excepciones después) | **Alta** como punto de entrada de solo lectura |
| `senior` | `primary` | Lectura total; `edit`/`shell`/web: **ask**; denegaciones de secretos y git destructivo (`push`, `commit`, `reset`, `clean`, `rm`, `Remove-Item`, `del`) | **Permite** coordinator + 4 equipos; **denie** el resto | Generalista: arquitectura, desarrollo, depuración; lee `prompts/06_Senior.md`; respeta RUEDA DE COLORES | **H-2:** permite delegar en agentes `mode: primary`, que V2 no lanza como subagente → la delegación declarada no funciona | **Alta**, pero requiere reparar la delegación |
| `yellow-implementer` | `primary` | Lectura; `edit`/`shell`: **ask**; web: deny; sin subagentes; sin secretos; sin git destructivo | Ninguna | Corrige causas raíz (Yellow Team), lee `prompts/02 Yellow Team.md` | Correcto dentro de RUEDA; `webfetch/websearch: deny` limita el acceso a documentación oficial | **Alta** (implementación segura) |
| `red-auditor` | `primary` | Lectura; `edit`: **deny**; `shell`: ask; web: deny; sin secretos; sin git destructivo | Ninguna | Audita y reproduce sin modificar código; lee `prompts/01 Red Team.md` | Correcto (auditor de solo lectura). `edit: deny` coherente con su límite | **Alta** (auditoría independiente) |
| `blue-hardening` | `primary` | Lectura; `edit`/`shell`: ask; web: deny; sin subagentes; sin secretos; sin git destructivo | Ninguna | Hardening, secretos, permisos, telemetría; lee `prompts/03 Blue Team.md` | Correcto; no debe reescribir lógica de negocio (así lo indica) | **Media-alta** (fase de despliegue/protección) |
| `purple-verifier` | `primary` | Lectura; `edit`/`shell`: ask; web: deny; sin subagentes; sin secretos; sin git destructivo | Ninguna | Automatiza pruebas, regresión y CI/CD; lee `prompts/04 Purple Team.md` | Correcto; distingue pruebas diseñadas/ejecutadas/verificadas | **Alta** (verificación continua) |
| `Junior` | **omitido → `primary`** | **Sin bloque `permissions`** (hereda permisos por defecto: mucho más permisivo) | Ninguna declarada | Contenido de **GitHub Copilot**: `fetch_webpage`, memoria en `.github/instructions/memory.instruction.md`, JSDoc/camelCase/kebab-case, listas de tareas; ordena **crear `.env` automáticamente si no existe** | **H-3.** Incompatible con Python (convenciones JS), con OpenCode (herramientas inexistentes: `fetch_webpage`, `get_errors`) y con `AGENTS.md` (creación de `.env`) | **Baja**: reescribir o retirar |
| `ciberseguridad` | `primary` | **Sin bloque `permissions`** (hereda permisos por defecto) | Ninguna | Asistente general de ciberseguridad y Linux (405 límites): laboratorios Kali/Ubuntu, CVE, informes; integra respetando a los demás agentes | **H-3** (sin permisos). Solapa parcialmente con red/blue. Enfoque de **laboratorios formativos**, no de producto | **Baja para VIGIA**: mantener como asistente de formación, fuera del flujo de desarrollo |

### 3.2 Hallazgos transversales de agentes

1. **[E] H-2 — Delegación rota.** En OpenCode 2.6.4, `subagent: allow` en `senior` solo tiene efecto si el agente destino puede ejecutarse como subagente (`mode: subagent` o `all`). Los 4 equipos están en `primary` ⇒ el flujo senior → equipos no funciona hoy.
2. **[E] H-3 — Permisos ausentes** en `Junior` y `ciberseguridad` (contradicen el mínimo privilegio aplicado al resto).
3. **[E] Triplicación** de agentes en `.opencode/`, `.github/agents/` y `.codex/agents/`: cualquier cambio debe replicarse en tres formatos; sin fuente única, la deriva es casi segura.
4. **[E] `webfetch`/`websearch: deny`** en todos los agentes de equipo: impide la consulta directa a fuentes oficiales (Ultralytics, Cohere, Ollama). Context7 (MCP) sigue disponible, pero la denegación debe revisarse **[V]**.
5. **[E] Denegaciones bien construidas** en los 6 agentes con permisos: orden correcto (reglas amplias primero, excepciones después), protección de `.env*`/`.secrets*`/`credentials.json` y de operaciones git destructivas. Es una base correcta sobre la que construir.

---

## 4. Arquitectura recomendada de agentes

### 4.1 Criterios

- Principio de mínimo privilegio y separación de responsabilidades: **auditoría, implementación, endurecimiento y verificación permanecen separados** (norma RUEDA y buen diseño de agentes).
- Conforme a 2.6.4: los agentes que se lanzan desde otro agente deben ser `mode: subagent`; los puntos de entrada de sesión, `mode: primary`; los que hacen ambos, `mode: all`.
- Los subagentes en V2 se ejecutan **en segundo plano con contexto fresco**, lo que permite paralelismo (varios subagentes a la vez) — ventaja a explotar en tareas independientes (p. ej. backend y frontend en paralelo).
- Sin ciclos: un único nivel de delegación (senior → subagentes); los subagentes no delegan.

### 4.2 Agentes propuestos

| Agente | Modo propuesto | Origen | Responsabilidad en VIGIA | Justificación |
|---|---|---|---|---|
| `coordinator` | `primary` | **Mantener** | Punto de entrada de solo lectura: analiza la petición, delimita alcance y equipo, propone plan y plantilla | Ya correcto; evita modificaciones no autorizadas |
| `senior` | `primary` | **Mantener** (reparar delegación) | Arquitectura, decisiones técnicas, delegación a subagentes, revisión de diseño | Generalista con buen marco RUEDA |
| `vision-engineer` | `subagent` | **Nuevo** | OpenCV, YOLO (Ultralytics) y ByteTrack: captura, detección, seguimiento, geometría de zonas | Dominio central y especializado de VIGIA; justifica agente propio |
| `backend-engineer` | `subagent` | **Nuevo** | Python + FastAPI, motor de reglas, endpoints, integración LLM, persistencia SQLite inicial | Absorbe el rol de «Backend Architect» y la fase inicial de «Database Engineer» (evita duplicidad con `yellow-implementer`) |
| `ai-engineer` | `subagent` | **Nuevo** | Capa de abstracción de proveedores (Cohere/Ollama), validación de respuestas LLM, prompts estructurados | Especificidad de integración LLM y comparación de proveedores entre entornos |
| `frontend-engineer` | `subagent` | **Nuevo** | React + Vite: dashboard, dibujo de zonas, historial de eventos | Frontend independiente; ejecutable en paralelo al backend |
| `qa-engineer` | `subagent` | **Nuevo** | Pytest, casos P-01…P-10 del spec, métricas, regresiones rápidas | Cubre «pruebas funcionales» sin sobrecargar a `purple-verifier` (que es de seguridad/CI) |
| `yellow-implementer` | `subagent` (cambiar de `primary`) | **Mantener** | Corrección de causas raíz sobre hallazgos de seguridad | Rol RUEDA propio; no se fusiona con ingeniería de producto |
| `red-auditor` | `subagent` (cambiar de `primary`) | **Mantener** | Auditoría adversarial en modo lectura | Independencia exigida por el ciclo |
| `blue-hardening` | `subagent` (cambiar de `primary`) | **Mantener** | Hardening, secretos, permisos, telemetría | Independencia exigida por el ciclo |
| `purple-verifier` | `subagent` (cambiar de `primary`) | **Mantener** | Verificación independiente, pruebas automatizadas, CI/CD | Independencia exigida por el ciclo |
| `Junior` | — | **Reescribir o retirar** | Tareas acotadas y documentación (si se reescribe) | El actual es un agente de Copilot con permisos abiertos e instrucciones inseguras |
| `ciberseguridad` | — (mantener fuera del flujo VIGIA) | **Mantener como asistente de formación** | Laboratorios y aprendizaje | No añade permisos hasta alinearlo; añadir `permissions` idénticas a `coordinator` **[P]** |

### 4.3 Rol propuesto y descartado

- **«Database Engineer» independiente:** **no se crea en fase 1.** SQLite lo gestiona `backend-engineer`; se valorará un agente propio solo cuando entre PostgreSQL (fase C).
- **«Backend Architect» vs `yellow-implementer`:** el arquitecto de producto (funcionalidad nueva) es `backend-engineer`; `yellow-implementer` queda reservado a remediación de seguridad. No deben fusionarse (separación de responsabilidades).
- **«Vision Engineer», «AI Engineer», «Frontend Engineer», «QA Engineer»:** **sí**, por especialización real y paralelismo de subagentes.
- **«Coordinator» y «Senior»:** **sí**, como únicos `primary` junto a un eventual uso puntual de `ciberseguridad`.

### 4.4 Jerarquía de delegación (sin ciclos)

```text
coordinator (primary, solo lectura, SIN delegación)
    │  (no delega; prepara la transferencia)
    ▼
senior (primary, único punto de delegación)
    ├── vision-engineer      (subagent)
    ├── backend-engineer     (subagent)
    ├── ai-engineer          (subagent)
    ├── frontend-engineer    (subagent)
    ├── qa-engineer          (subagent)
    ├── yellow-implementer   (subagent)
    ├── red-auditor          (subagent)
    ├── blue-hardening       (subagent)
    └── purple-verifier      (subagent)

Todos los subagentes: subagent: deny  →  sin ciclos ni delegación cruzada.
```

Regla de flujo: `coordinator` analiza → `senior` diseña y delega → subagentes ejecutan → `red-auditor` audita → `yellow-implementer` corrige → `red-auditor` re-verifica → `blue-hardening` protege → `purple-verifier` automatiza → **aprobación humana**.

---

## 5. Matriz de permisos

### 5.1 Principios aplicados **[P]**

1. Mínimo privilegio; los agentes de auditoría inician en lectura/анálisis.
2. Operaciones destructivas, commits, pushes, cambios de configuración y modificaciones sensibles → **autorización humana** (`ask` o `deny`).
3. Separación de auditoría / implementación / endurecimiento / verificación.
4. Ningún agente lee `.env*`, `.secrets/**` ni `credentials.json` (incluso `blue-hardening`: trabaja con referencias, nunca con valores).
5. Orden de reglas: **reglas amplias primero, excepciones después** (gana la última coincidencia — verificado en 2.6.4).
6. Reglas globales en `.opencode/opencode.json` + `policies` de denegación dura para lo crítico.

### 5.2 Matriz por agente **[P]**

| Acción | coordinator | senior | vision/backend/ai/frontend/qa-engineer | yellow-implementer | red-auditor | blue-hardening | purple-verifier |
|---|---|---|---|---|---|---|---|
| `read`/`glob`/`grep` | allow | allow | allow | allow | allow | allow | allow |
| `edit` | **deny** | ask | ask | ask | **deny** | ask | ask |
| `shell` | **deny** | ask | ask | ask | ask | ask | ask |
| `webfetch`/`websearch` | **deny** | ask | ask (vía Context7 en prioridad) | ask | ask (fuentes CVE/docs) | deny | deny |
| `subagent` | **deny** | allow (solo subagentes del proyecto) | **deny** | **deny** | **deny** | **deny** | **deny** |
| `skill` | allow | allow | allow (las de su dominio) | allow | allow (security-review) | allow (security-review) | allow (pytest/security) |
| lectura `.env*`, `.secrets/**`, `credentials.json` | **deny** | **deny** | **deny** | **deny** | **deny** | **deny** (solo referencias) | **deny** |
| escritura `.env*` y `.secrets/**` | **deny** | **deny** | **deny** | **deny** | **deny** | **deny** | **deny** |
| `git push/commit/reset/clean`, `rm`, `Remove-Item`, `del` | **deny** | **deny** (salvo petición explícita) | deny (salvo petición explícita) | **deny** | **deny** | **deny** | **deny** |
| Despliegues / producción | **deny** | **deny** | **deny** | **deny** | **deny** | **deny** | **deny** |

### 5.3 Reglas globales recomendadas **[P]**

```jsonc
// .opencode/opencode.json (adición futura; NO aplicada en este informe)
"permissions": [
  { "action": "read",  "resource": "**/.secrets/**", "effect": "deny" },
  { "action": "read",  "resource": "**/.env*",       "effect": "deny" },
  { "action": "edit",  "resource": "**/.env*",       "effect": "deny" },
  { "action": "skill", "resource": "*",              "effect": "allow" }
],
"policies": [
  { "action": "tool.use", "resource": "shell:git push *", "effect": "deny" },
  { "action": "tool.use", "resource": "edit:*.env",       "effect": "deny" }
]
```

**[V]** `policies` es un mecanismo de denegación dura de 2.6.4 que se aplica después de las reglas de agente y de las aprobaciones guardadas («Blocked by configuration policy»): ideal para secretos y push. Pendiente de validar en el entorno antes de generalizarlo.

---

## 6. Propuesta de Skills

### 6.1 Formato soportado por OpenCode 2.6.4 **[C]**

- Ubicación preferida: `.opencode/skills/<skill-id>/SKILL.md` (también se descubren desde `.agents/`; en V2 se prefiere `.opencode/skills/`).
- Frontmatter mínimo: `name` y `description` (la descripción determina cuándo se anuncia la skill).
- Control de acceso mediante la acción de permiso `skill` con el identificador como recurso (`allow`/`ask`/`deny`, última coincidencia gana), aplicable también por agente.
- La skill se carga on-demand con la herramienta `skill`, sin meterse en el prompt de todos los agentes.

### 6.2 Skills evaluadas **[P]**

| Skill | Objetivo | Agentes usuales | Docs necesarias | Procedimientos | Criterios de calidad | Dependencias | Solapamientos |
|---|---|---|---|---|---|---|---|
| `python-engineering` | Convenciones Python del proyecto (estructura, tipado, ruff/mypy, paquetes) | backend, ai, qa, yellow | python.org, docs de ruff/mypy | Estructura de módulos, manejo de errores, configuración por entorno (`home`/`center`) | Lint + type-check limpios; sin dependencias innecesarias | Ninguna | Base de las demás; no duplica `fastapi-development` |
| `opencv-vision` | Captura y procesamiento de vídeo con OpenCV | vision | docs.opencv.org | Lectura MP4/webcam/RTSP, manejo de fallos de fuente, reducción de resolución | FPS medidos; errores de fuente controlados (caso P-07) | `python-engineering` | Comparte fase inicial con `yolo-detection` |
| `yolo-detection` | Detección con Ultralytics YOLO + ByteTrack | vision | docs.ultralytics.com (track, licencia) | Modelo ligero, dispositivo `cpu`/`0` según perfil, tracker, licencia AGPL revisada | Detección visible en vídeo de prueba; licencia revisada (spec §15.1) | `opencv-vision` | **Fusionable con `opencv-vision`** en una sola skill de «visión» al inicio |
| `fastapi-development` | API, validación, límites de confianza, errores controlados | backend, yellow | fastapi.tiangolo.com | Endpoints, esquemas Pydantic, rate limiting, CORS/autenticación | Pruebas de contrato; errores sin fuga de información | `python-engineering` | Ninguno |
| `cohere-integration` | Integración Cohere: eventos → resumen/ informe | ai | docs.cohere.com (models, reference) | Clave en variable de entorno, esquema JSON de salida, validación, reintentos | Respuestas validadas al esquema; evento original nunca se pierde (P-08/P-09) | `fastapi-development` | Comparte patrón con `ollama-integration` |
| `ollama-integration` | Alternativa local (`localhost:11434/api`) | ai | docs.ollama.com | Perfil `center`, mismo contrato que Cohere, degradación sin LLM | Mismo esquema de salida; conmutación por configuración | `cohere-integration` (contrato común) | **Candidata a fusionarse** como «llm-providers» con una skill matricial |
| `react-dashboard` | Dashboard React + Vite: zonas, eventos, historial | frontend | react.dev, vitejs.dev | Componentes, dibujo de polígonos, consumo de API | UI funcional; sin secretos en cliente | `fastapi-development` (contrato API) | Ninguno |
| `pytest-testing` | Pruebas: unitarias, integración, casos P-01…P-10 | qa, purple, yellow | docs.pytest.org | Fixtures, vídeos sintéticos, marcadores `fast`/`gpu`, cobertura | Casos del spec §13.1 automatizados; estados diseñada/ejecutada/verificada | `python-engineering` | `purple-verifier` la usa para regresiones de seguridad |
| `security-review` | Revisión de seguridad (secretos, validación, mínimo privilegio) | red, blue, yellow, senior | OWLG, guía RUEDA | Checklist, trazabilidad H-XX/CWE/TEST-XX | Hallazgos con CWE y caso reproducible | — | Solapa parcial con RUEDA: **la skill complementa, no sustituye** los `prompts/` normativos |
| `git-workflow` | Flujo Git seguro: ramas, commits, hooks | todos (uso humano) | git-scm.com | Convención de commits, prohibición de push sin autorización, hooks de `scripts/` | Sin secretos ni evidencias en commits | — | Baja; puede reducirse a un apartado de `AGENTS.md` |

### 6.3 Prioridad de creación **[P]**

- **Fase A (arranque):** `python-engineering`, `opencv-vision` (+ yolo integrada), `fastapi-development`, `pytest-testing`.
- **Fase B:** `cohere-integration` + `ollama-integration` (o `llm-providers` unificada), `react-dashboard`, `security-review`.
- **Fase C:** `git-workflow` (si se confirma necesidad).
- **[E]** Retirar de la descubrimiento (decisión humana): `php-best-practices`, `mysql`, `javascript-pro`, `chrome-devtools` (ajenas a VIGIA).

---

## 7. Evaluación de MCP

**[E]** Los MCP se configuran en el ámbito global, fuera del repositorio. Esta evaluación se basa en la lista declarada por el usuario y en el estado observado en la sesión (los 7 habilitados responden). No se ha modificado ninguna configuración MCP.

| MCP | Utilidad para VIGIA | Agentes que lo necesitan | Permisos | Riesgos | Coste de contexto | Prioridad |
|---|---|---|---|---|---|---|
| `context7` | **Alta**: docs oficiales actualizadas (OpenCode, Ultralytics, Cohere, FastAPI…) | senior, todos los ingenieros | Solo lectura de docs | Bajo | Medio | **Mantener (ya autenticado)** |
| `context7_busqueda_docs` | **Duplicado** de context7 (mismo fin, segundo servidor) | — | Solo lectura | Bajo | **Alto (duplica capacidades)** | **[P] Fusionar/retirar uno** |
| `github_gestion_repos` | Media-alta: repos, issues, PRs (cuando haya remoto) | coordinator, senior | GitHub (scope mínimo: repo read/issues) | Medio (token) | Medio | Mantener con mínimo privilegio |
| `gh_grep_buscar_codigo` | Baja-media: grep en GitHub; **solapa** con `github_gestion_repos` y con grep nativo | — | GitHub | Medio | Medio | **[P] Evaluar retirada** |
| `everything_testing` | **Alta**: estructura de pruebas y ejecución para QA | qa-engineer, purple-verifier | Local | Bajo | Medio | Mantener |
| `filesystem_archivos` | **Baja**: duplica las herramientas nativas de lectura/escritura/glob/grep | — | FS | Medio (escritura redundante) | Medio | **[P] Candidato a deshabilitar** |
| `memory_persistente` | Media: contexto persistente entre sesiones | coordinator, senior | Local | Bajo (sin secretos) | Bajo-medio | Mantener; vigilar que no guarde datos personales |
| `sqlite_base_datos` (deshabilitado) | **Alta para VIGIA**: inspección de la BD de eventos | backend-engineer, qa-engineer | Solo lectura de BD de prueba | Bajo | Bajo | **[P] Habilitar en fase B** (con la BD creada) |
| `playwright` (**no instalado**) | **Alta**: pruebas E2E del dashboard React | qa-engineer, frontend-engineer | Navegador local | Bajo | Medio | **[P] Instalar en fase B** |
| `postgres_base_datos` (deshabilitado) | Futura (fase C, si hay PostgreSQL) | backend-engineer | Solo lectura | Medio | Bajo | Mantener deshabilitado |
| `sentry_monitoreo` (deshabilitado) | Media en producción; irrelevante en prototipo local | — | Token | Medio | Bajo | Mantener deshabilitado |
| `fetch_web` (deshabilitado) | **Duplica** el `webfetch` nativo | — | HTTP | Medio | Bajo | Mantener deshabilitado |
| `git_operaciones` (deshabilitado) | Duplica git nativo + riesgo de operaciones no autorizadas | — | Git | **Alto** (push/rewrite) | Bajo | **Mantener deshabilitado** |
| `gdrive_google`, `openmemory_vps`, `time_fechas` (deshabilitados) | Baja / sin necesidad demostrada | — | Externos | Medio-VPS | Bajo | Mantener deshabilitados |

**Duplicidades detectadas:** (1) `context7` ↔ `context7_busqueda_docs`; (2) `filesystem_archivos` ↔ herramientas nativas; (3) `gh_grep_buscar_codigo` ↔ `github_gestion_repos` + grep nativo; (4) `fetch_web` ↔ `webfetch` nativo; (5) `git_operaciones` ↔ `shell` con git.

**[V] Coste de contexto:** cada MCP conectado añade definiciones de herramientas al contexto de cada sesión. Reducir duplicados es la palanca más barata de optimización; validar el ahorro midiendo el uso antes/después.

---

## 8. Flujos de colaboración

### 8.1 Fases, agentes y entregables **[P]**

| # | Fase | Agente principal | Agentes de apoyo | Entregable | Plantilla / trazabilidad |
|---|---|---|---|---|---|
| 1 | Análisis de requisitos | `coordinator` | `senior` | Alcance, equipo responsable, supuestos y faltas de información | — |
| 2 | Diseño de arquitectura | `senior` | `vision`, `backend`, `ai`, `frontend` | ADRs, contratos de módulos, límites de confianza | — |
| 3 | Planificación de tareas | `senior` | `qa` | Lista de tareas comprobables con criterios de aceptación | — |
| 4 | Implementación | ingenieros (subagentes en paralelo) | `yellow-implementer` si hay hallazgo | Código + pruebas iniciales | — |
| 5 | Revisión de código | `senior` | `qa-engineer` | Comentarios de revisión, deuda técnica | — |
| 6 | Auditoría de seguridad | `red-auditor` (solo lectura) | — | Hallazgos H-XX con CWE y casos reproducibles | Plantilla 01 |
| 7 | Pruebas funcionales | `qa-engineer` | `purple-verifier` | Resultados P-01…P-10, métricas | — |
| 8 | Verificación independiente | `red-auditor` (reauditoría) + `purple-verifier` | — | Corrección verificada o devolución a remediación | Plantillas 01/03 |
| 9 | Documentación | `coordinator` + ingenieros | `Junior` (si se reescribe) | Docs actualizadas, trazabilidad | Plantilla 04 |
| 10 | **Aprobación humana** | **Usuario** | — | Autorización explícita para commit/push/despliegue | Registro en Plantilla 04 |

Reglas transversales: sin pasos 6→8 sin evidencia; un fallo de infraestructura nunca se presenta como control eficaz; el registro `H-XX → CWE → corrección Yellow → verificación AppSec → control Blue → TEST-XX` se mantiene en la Plantilla 04.

### 8.2 Ejemplo práctico: detección de persona en zona restringida (OpenCV + YOLO + ByteTrack)

Objetivo del spec (fases 1-2 del plan de desarrollo): cargar un MP4, detectar personas, dibujar cajas y identificadores, delimitar un polígono y registrar la entrada.

1. **`coordinator`** — confirma alcance: una cámara, una zona restringida, vídeo de prueba autorizado; identifica que no hay código aún y propone el plan (entregable: alcance acotado).
2. **`senior`** — diseña: `backend/app/detection` (YOLO), `backend/app/tracking` (ByteTrack), `backend/app/rules` (polígono + transición fuera→dentro), punto de referencia = centro inferior de la caja; define contratos y casos de prueba (entregable: diseño + tareas P-03/P-04).
3. **`vision-engineer`** — implementa: lectura MP4 con OpenCV, inferencia YOLO en `cpu` (perfil `home`), tracker ByteTrack, dibujo de cajas/IDs (entregable: módulo + vídeo procesado visible). Usa `opencv-vision`/`yolo-detection`.
4. **`backend-engineer`** — implementa el motor de reglas y el evento estructurado `restricted_zone_entry` con el esquema del spec §6.1 (entregable: endpoint + evento de ejemplo).
5. **`qa-engineer`** — diseña y ejecuta P-01 (vídeo sin personas → sin evento), P-02 (zona pública → sin alerta), P-03 (entrada → un evento), P-04 (permanencia → evento) con vídeos sintéticos (entregable: resultados con estado ejecutada/verificada).
6. **`red-auditor`** — audita en modo lectura: validación de entradas del endpoint, exposición del flujo de vídeo, manejo de evidencias (entregable: hallazgos H-XX con CWE).
7. **`yellow-implementer`** — corrige causas raíz manteniendo los casos originales (entregable: corrección + pruebas de regresión).
8. **`blue-hardening`** — endurece: límites de recursos, permisos de ficheros de evidencia, manejo seguro de errores (entregable: configuración + evidencia de comprobación, separando «configurado» de «verificado»).
9. **`purple-verifier`** — convierte el escenario en TEST-XX automatizado de regresión en CI (entregable: prueba con identificador y resultado).
10. **Usuario** — aprueba commit y siguiente fase. Solo entonces se versiona.

---

## 9. Estructura de directorios recomendada **[P]**

```text
Proyecto-Vigia/
├── AGENTS.md                      # normativa de coordinación (revisar ámbito: formación vs VIGIA)
├── prompts/                       # RUEDA DE COLORES (fuente normativa)
├── .opencode/
│   ├── opencode.json              # config V2: providers, model, default_agent, instructions, permissions, policies
│   ├── agents/                    # agentes Markdown (fuente única para OpenCode)
│   └── skills/
│       ├── python-engineering/SKILL.md
│       ├── opencv-vision/SKILL.md
│       ├── fastapi-development/SKILL.md
│       ├── pytest-testing/SKILL.md
│       └── ...                    # fase B: llm-providers, react-dashboard, security-review
├── .github/agents/                # espejo Copilot (mantenimiento derivado; fase C: consolidar)
├── .codex/agents/                 # espejo Codex  (idem)
├── .secrets/                      # credenciales locales (NO versionado, NO accedido por agentes)
├── backend/
│   ├── app/
│   │   ├── api/  core/  detection/  tracking/  rules/
│   │   ├── llm/                   # base.py, cohere_provider.py, ollama_provider.py, service.py
│   │   ├── storage/  main.py
│   ├── tests/
│   └── requirements.txt
├── frontend/                      # React + Vite (src/, package.json)
├── data/                          # videos/, evidence/, database/  → FUERA de Git
├── docs/
│   ├── Proyecto Vigia/            # especificación + imágenes
│   ├── ANALISIS_OPENCode_VIGIA.md # este informe
│   ├── arquitectura.md  pruebas.md
│   └── opencode help/             # ayuda interna de OpenCode
├── scripts/                       # hooks Git
├── .env.example                   # valores ficticios (único archivo .env versionado)
├── .gitignore
└── README.md                      # reescribir con el stack real de VIGIA
```

Notas:
- Corregir la duplicación de `llm/base.py`… presente en el árbol del spec (`VIGIA_Proyecto.md` §14, líneas 465-468): el árbol del spec repite el bloque `llm/` dos veces (errata a corregir en el spec, decisión humana).
- Vídeos y evidencias reales nunca se versionan (spec §14 y `.gitignore` actual ya lo prevén).

---

## 10. Plan de implantación por fases

### Fase A — Necesaria para comenzar el desarrollo de VIGIA **[P]**

| # | Acción | Elemento | Dependencia |
|---|---|---|---|
| A1 | **Rotar la clave API de LiteLLM expuesta**, moverla a `.secrets/litellm-api-key` con sintaxis `{file:...}` y retirarla del historial de Git | H-1 | **Autorización humana** (alcance de reescritura de historial a definir) |
| A2 | Cambiar `mode: subagent` en los 4 equipos RUEDA; verificar la delegación `senior` → equipos | H-2 | Ninguna |
| A3 | Añadir bloque `permissions` a `Junior` (o retirarlo) y a `ciberseguridad`; eliminar la instrucción de crear `.env` automáticamente | H-3 | Decisión sobre el destino de `Junior` |
| A4 | Añadir `permissions` y `policies` globales (secretos + git push) | §5.3 | Validación en entorno (V) |
| A5 | Fusionar/retirar `context7_busqueda_docs` (y evaluar `filesystem_archivos`, `gh_grep_buscar_codigo`) | §7 | Decisión humana sobre la config global |
| A6 | Crear 4 skills: `python-engineering`, `opencv-vision`, `fastapi-development`, `pytest-testing` | §6 | Ninguna |
| A7 | Decidir el ámbito del repo (formación RUEDA vs desarrollo VIGIA) y ajustar `AGENTS.md`/`instructions` en consecuencia | §2 | **Decisión humana** |
| A8 | Scaffold de `backend/`, `frontend/`, `.env.example`, README real | §9 | Ninguna (primer commit: autorización) |

### Fase B — Desarrollo de VIGIA

- Subagentes de dominio: `vision-engineer`, `backend-engineer`, `ai-engineer`, `frontend-engineer`, `qa-engineer`.
- Skills: `llm-providers` (Cohere+Ollama), `react-dashboard`, `security-review`.
- MCP: habilitar `sqlite_base_datos` (solo lectura), instalar Playwright para E2E del dashboard.
- Ejecutar el flujo de §8 sobre las fases 1-3 del plan del spec (captura → detección → seguimiento/zonas).

### Fase C — Puede esperar

- PostgreSQL + MCP `postgres_base_datos`; Sentry; skill `git-workflow`; consolidación de la triplicación de agentes (`.github`/`.codex`); reescritura completa del README; agente `database-engineer` independiente.

---

## 11. Riesgos y decisiones pendientes

| ID | Riesgo / decisión | Impacto | Responsable | Estado |
|---|---|---|---|---|
| R-1 | Clave API versionada en Git (H-1) | Crítico: acceso no autorizado al proveedor | Usuario | **Pendiente: rotación + limpieza de historial** |
| R-2 | Ámbito del repo: formación vs desarrollo VIGIA (A7) | Alto: confusión de normativas | Usuario | Pendiente |
| R-3 | Delegación rota (H-2) | Alto: los flujos declarados no funcionan | — | **Resuelto:** `mode: all` aplicado y verificado con delegación real (§15) |
| R-4 | Agentes sin permisos (H-3) | Alto: mínimo privilegio incompleto | — | **Resuelto:** permisos aplicados en Fase A (§15) |
| R-5 | Configuración global de MCP no inspeccionada | Medio: no se han verificado permisos ni secretos allí | Usuario | Limitación documentada (§13) |
| R-6 | Licencia YOLO (AGPL-3.0 / Enterprise, spec §15.1) | Alto si se distribuye el proyecto | Usuario | Pendiente de revisión |
| R-7 | Disponibilidad/límites de la cuenta Cohere | Medio: retrasa fase LLM | Usuario | Pendiente de comprobación |
| R-8 | Triplicación de agentes (3 formatos) | Medio: deriva de configuración | — | Fase C |
| R-9 | Convenciones JS/Copilot heredadas en `Junior` | Medio: instrucciones contradictorias | — | **Resuelto:** reescrito en Fase A, segunda pasada (§15) |
| R-10 | Duplicidad de MCP y coste de contexto | Medio: rendimiento y confusión | — | Fase A |
| R-11 | Privacidad/RGPD en un sistema de videovigilancia (spec §11) | Alto si se sale del prototipo formativo | Usuario | Vigente; fuera del alcance de OpenCode |

---

## 12. Referencias técnicas

**OpenCode 2.6.4 (consultadas vía Context7, `/anomalyco/opencode`, rama `dev`):**
- Agentes: modos `primary`/`subagent`/`all`, frontmatter Markdown, modelo por agente, subagentes en segundo plano.
- Permisos: reglas ordenadas `action`/`resource`/`effect`, «última coincidencia gana», acciones `shell`, `edit`, `read`, `glob`, `grep`, `webfetch`, `websearch`, `subagent`, `skill`; patrón de solo lectura del agente `Explore`.
- Policies: denegación dura `tool.use` (`Blocked by configuration policy`).
- Skills: `.opencode/skills/<id>/SKILL.md`, permisos `action: skill`, descubrimiento en `.opencode/` y `.agents/`.
- MCP: `mcp.servers` con `disabled` (V2) frente a `enabled` (V1).
- Configuración: rutas (`opencode.json(c)` en raíz o `.opencode/`), fusión (`.opencode` gana), campos `default_agent`, `instructions`, `providers`, `permissions`, `policies`, `agents`, `skills`.
- Fuentes: <https://opencode.ai/docs/> (agents, permissions, skills, mcp-servers, config, migrate-v1).

**Del proyecto:**
- `docs/Proyecto Vigia/VIGIA_Proyecto.md` (v0.2, 18/12/2026).
- `AGENTS.md`, `prompts/01`–`06` (RUEDA DE COLORES), `docs/opencode help/CONFIGURACION.md` (OpenCode 2.5.1, LiteLLM).

**Stack de VIGIA (por verificar antes de implementar, spec §17):**
- Ultralytics: <https://docs.ultralytics.com/es/modes/track/> · Licencia: <https://www.ultralytics.com/es/license>
- Cohere: <https://docs.cohere.com/docs/models> · <https://docs.cohere.com/reference/about>
- Ollama API: <https://github.com/ollama/ollama/blob/main/docs/api/introduction.mdx>
- OpenCV: <https://docs.opencv.org/> · FastAPI: <https://fastapi.tiangolo.com/> · React: <https://react.dev/> · Playwright: <https://playwright.dev/>
- AEPD (videovigilancia): <https://www.aepd.es/areas-de-actuacion/videovigilancia>

---

## 13. Propuesta priorizada de implantación

**Imprescindible para iniciar el desarrollo de VIGIA (Fase A) — ejecutado el 18/12/2026, ver §15:**
1. **A1 — Rotar y retirar la clave API expuesta** (bloqueante de seguridad; autorización humana). Retirada del config; **rotación y limpieza de historial siguen pendientes**.
2. **A2 — Reparar la delegación** (`mode: all` en `coordinator` y los 4 equipos; desviación justificada en §15).
3. **A3 — Cerrar los huecos de permisos** de `Junior`/`ciberseguridad`.
4. **A4 — Permisos y policies globales** (secretos + git push denegados).
5. **A6 — Cuatro skills esenciales** (python, visión, fastapi, pytest).
6. **A8 — Scaffold del código** (backend/frontend/.env.example) para poder empezar la fase 1 del spec.

**Puede esperar (Fases B y C):** subagentes de dominio completos, skills de LLM/frontend, MCP de SQLite y Playwright, consolidación de la triplicación de agentes, PostgreSQL/Sentry, reescritura del README y `git-workflow`.

---

## 14. Resumen de conclusiones y limitaciones

**Conclusiones principales:**
1. La especificación de VIGIA está lista; el repositorio tenía solo documentación y, tras la Fase A, cuenta con un scaffold inicial de backend/frontend (§15). La configuración de OpenCode 2.6.4 es funcional pero requirió una fase de higiene previa, ya ejecutada.
2. Tres hallazgos críticos: clave API en Git (H-1), delegación rota (H-2) y agentes sin permisos (H-3). H-2 y H-3 quedaron **resueltos y verificados**; H-1 quedó **mitigado** en configuración, con rotación y limpieza de historial aún pendientes.
3. La arquitectura recomendada mantiene `coordinator` + `senior` como únicos `primary` y añade 5 subagentes de dominio (visión, backend, IA, frontend, QA), con `coordinator` y los 4 equipos RUEDA en `mode: all` (permite tanto la delegación como la selección directa como agente principal), en jerarquía sin ciclos.
4. Las Skills no existen para VIGIA; el formato 2.6.4 está verificado y 4 skills son suficientes para arrancar.
5. Hay duplicidades claras entre MCP (sobre todo los dos Context7) y MCP de alta utilidad futura ya previstos (SQLite, Playwright).

**Limitaciones de la inspección:**
- **Configuración global de OpenCode (`~/.config/opencode/...`) no inspeccionada**: contiene la configuración de MCP y posiblemente credenciales; acceder a ella quedó fuera del alcance autorizado. Por tanto, los MCP se han evaluado a partir de la lista declarada y del estado observado en la sesión, no de su configuración real.
- **`.secrets/` no accedida** (norma del repositorio): no se ha podido verificar si la clave expuesta de `.opencode/opencode.json` coincide con la que allí se guarda.
- **No existe código VIGIA de producción** (el scaffold de la Fase A es un esqueleto: `main.py` con `/health` y paquetes vacíos; verificado por inspección del subagente `purple-verifier`). El análisis de «estructura de código existente» se limitó a la configuración y documentación.
- **La documentación de OpenCode se ha consultado para 2.6.4** (rama `dev` del repositorio oficial); la documentación interna del proyecto (13/12/2026) describe 2.5.1 y conviene actualizarla **[V]**.
- No se ha verificado el estado de conexión real de los MCP deshabilitados ni se ha ejecutado ningún cambio, prueba ofensiva ni comando que acceda a secretos.

---

## 15. Registro de ejecución de la Fase A (18 de diciembre de 2026)

Ejecutada con autorización del usuario. Los cambios se commitearon por el usuario en `385bf93` (Fase A) y `72bc13b` (ajuste de permisos y limpieza de instrucciones). *(Este informe fue movido a `docs/Proyecto Vigia/` y commitado antes de esta ejecución.)*

| Ítem | Acción aplicada | Estado |
|---|---|---|
| A1 · Clave API | `apiKey` sustituido por `{file:../.secrets/litellm-api-key}` en `.opencode/opencode.json` (sintaxis `{file:...}` verificada en 2.6.4). | **Aplicada.** Verificado: JSON válido, sin cadenas `sk-` en el árbol actual. **Pendiente (usuario):** rotar la clave en LiteLLM, sembrar `.secrets/litellm-api-key` (comprobado el 18/12/2026: aún **ausente**) y decidir la limpieza del historial (R-1). |
| A2 · Delegación | `coordinator` y los 4 equipos RUEDA pasan a `mode: all`. **Desviación justificada:** se usó `all` en lugar de `subagent` porque `subagent` impediría seleccionarlos directamente como agente principal de sesión, como exige `AGENTS.md`. `all` permite ambos y hace efectiva la delegación de `senior` (H-2). | **Aplicada y verificada:** delegación real `senior` → `purple-verifier` ejecutada en sesión hijo `ses_d76d0b6d7ffeafYP9xwE0riJpc` (solo lectura: 3 `glob` + 12 `read`, 0 escrituras, `git status` idéntico antes/después). |
| A3 · Permisos | Bloque `permissions` (mínimo privilegio) añadido a `Junior` y `ciberseguridad`; eliminada la instrucción de crear `.env`; corregidas las referencias a herramientas inexistentes (`fetch_webpage` → `webfetch`/`websearch`, `get_errors` → tests/linter); sección Git de `Junior` alineada con la denegación de commits. **Segunda pasada:** eliminadas la obligación de investigación web, la autonomía excesiva, las convenciones solo-JavaScript, la «memoria» de Copilot y los 95 espacios finales de línea (0 tras la corrección; `git diff --check` limpio). | **Aplicada.** |
| A4 · Reglas globales | Añadidos `permissions` (denegación de `.secrets/**` y `.env*` con excepción de `.env.example`/`.env.template`; `skill: allow`) y `policies` (denegación dura `shell:git push *` y `edit:*.env`) en `.opencode/opencode.json`. | **Aplicada.** Requiere recarga/reinicio de OpenCode para surtir efecto. |
| A5 · MCP global | Sin cambios en la configuración global (decisión del usuario). | **Diferida.** Pendientes documentados en §7. |
| A6 · Skills | Creadas `.opencode/skills/{python-engineering, opencv-vision, fastapi-development, pytest-testing}/SKILL.md` (registradas por OpenCode). | **Aplicada.** |
| A7 · Ámbito | Decisión: mantener RUEDA como normativa común al desarrollo de VIGIA; `AGENTS.md` y `prompts/` sin cambios. | **Decidida.** |
| A8 · Scaffold | Creados `backend/` (paquetes, `main.py` con `/health`, `requirements.txt`, `tests/`), `frontend/` (README de arranque), `.env.example`; reescrito el `readme.md` real con el stack de VIGIA (sección Autor/Contacto preservada). | **Aplicada.** Sin dependencias instaladas; `test_smoke.py` queda como **diseñada, no ejecutada**. |
| A9 · Revisión de cierre | Diff completo de `Junior.md` revisado (162+/167−): responsabilidades conservadas; restaurada la instrucción de continuidad «resume/continuar» perdida en la reescritura. Permisos efectivos verificados (senior 29 reglas, red 20, yellow/blue/purple 24 idénticas, coordinator 13; última coincidencia gana). Secretos verificados: `.secrets/` ignorada, 0 archivos trackeados, sin `sk-` en el árbol actual. | **Aplicada.** |

---

## 16. Cierre formal de la Fase A (18 de diciembre de 2026)

**Alcance cerrado:** A1 (retirada de la clave del config), A2, A3, A4, A6, A7, A8 y A9 (revisión de cierre). Ejecutado con autorización del usuario, sin pushes ni reescritura de historial.

**Evidencias de cierre:**

| Comprobación | Resultado |
|---|---|
| JSON de `.opencode/opencode.json` | Válido; `apiKey={file:../.secrets/litellm-api-key}`, 8 permisos globales, 2 policies |
| Delegación (H-2) | **Verificada** con sesión hijo real `ses_d76d0b6d7ffeafYP9xwE0riJpc`, solo lectura, sin modificaciones |
| Permisos de `Junior` (H-3) | Reescrito; 0 espacios finales, `git diff --check` limpio, sin instrucciones contradictorias |
| Secretos | `.secrets/` ignorada (`.gitignore` L2-L3), 0 trackeados, sin `sk-` en árbol actual |
| Skills | 4 creadas y registradas por OpenCode |
| Estado Git al cierre | Commits `385bf93` y `72bc13b` (usuario); pendiente de commitear solo la restauración de «resume/continuar» en `Junior.md` y este informe |

**Riesgos residuales y pendientes al cerrar (solo el usuario puede ejecutarlos):**

1. **R-1 · Rotación de la clave LiteLLM** (crítico): la clave antigua sigue viva en el historial (`64de427`, `9fa3daa`) y en GitHub; `.secrets/litellm-api-key` **aún no existe**, así que el proveedor fallará hasta que se siembre.
2. **Limpieza de historial** (opcional, decisión del usuario): requiere reescritura y force-push, ambas fuera del alcance autorizado.
3. **Reinicio de OpenCode** para cargar `permissions`, `policies` y los cambios de `mode`.
4. **Limitaciones abiertas:** MCP global no inspeccionada (A5, §7), licencia AGPL-3.0 de Ultralytics (R-6), límites de la cuenta Cohere (R-7), documentación interna en 2.5.1 (§14).

**Decisión:** **Fase A cerrada según alcance documentado.** Los hallazgos H-2 y H-3 quedan *verificados*; H-1 queda *mitigado en configuración* con rotación pendiente. Fases B (MCP/frontend/subagentes de dominio) y C (triplicación de agentes) siguen abiertas según §13.

**Historial de cambios del informe:** v1.0 — auditoría y propuesta (fase de análisis); v1.1 — registro de ejecución (§15) y cierre formal de la Fase A (§16).
