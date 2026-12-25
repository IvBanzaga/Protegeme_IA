![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000000)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=ffffff)
![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=for-the-badge&logo=python&logoColor=ffffff)
![FastAPI](https://img.shields.io/badge/FastAPI-0.135-009688?style=for-the-badge&logo=fastapi&logoColor=ffffff)
![RapidOCR](https://img.shields.io/badge/OCR-RapidOCR_%2B_ONNX-0B3154?style=for-the-badge)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=ffffff)

# ProtegeMe AI — Repositorio de Ciberseguridad e IA

![Portada ilustrada de ProtegeMe AI](docs/ProtegeMe_AI/imagenes/portada-ilustrada.png)

> **ProtegeMe AI** es una aplicación web educativa y de aprendizaje diseñada para ayudar a personas sin conocimientos técnicos a identificar posibles intentos de *phishing*, suplantaciones de identidad, enlaces sospechosos y fraudes digitales antes de confiar en ellos.

Además de la aplicación principal en `app/`, este repositorio reúne documentación técnica, auditorías de seguridad bajo la metodología **RUEDA DE COLORES** (`prompts/`), guías operativas (`docs/`) y el diseño conceptual del proyecto complementario **VIGIA 1.0**.

---

## Índice

- [Descripción general](#descripción-general)
- [Funcionalidades principales](#funcionalidades-principales)
- [Niveles orientativos de riesgo](#niveles-orientativos-de-riesgo)
- [Arquitectura y flujo de análisis](#arquitectura-y-flujo-de-análisis)
- [Stack tecnológico](#stack-tecnológico)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Requisitos](#requisitos)
- [Instalación y ejecución local](#instalación-y-ejecución-local)
- [Configuración de variables de entorno](#configuración-de-variables-de-entorno)
- [Endpoints de la API](#endpoints-de-la-api)
- [Seguridad, privacidad y controles](#seguridad-privacidad-y-controles)
- [Pruebas](#pruebas)
- [Despliegue](#despliegue)
- [Hoja de ruta](#hoja-de-ruta)
- [Otros proyectos y documentación del repositorio](#otros-proyectos-y-documentación-del-repositorio)
- [Contribuir](#contribuir)
- [Licencia](#licencia)
- [Autor](#autor)

---

## Descripción general

El propósito de **ProtegeMe AI** es transformar el análisis de posibles amenazas digitales en explicaciones claras, comprensibles y accionables. En lugar de ofrecer únicamente una etiqueta binaria («seguro» o «phishing»), cada evaluación devuelve:

1. **Conclusión clara** sobre lo que podría estar ocurriendo.
2. **Nivel orientativo de riesgo** (*bajo*, *precaución*, *alto* o *crítico*).
3. **Señales detectadas** presentes en el contenido analizado.
4. **Explicación en lenguaje cotidiano** sobre por qué esas señales merecen atención.
5. **Recomendaciones preventivas** y pasos a seguir si el usuario ya interactuó con el contenido.
6. **Limitaciones e incertidumbre** indicando expresamente qué no se pudo verificar técnicamente.

---

## Funcionalidades principales

La interfaz ofrece cuatro herramientas accesibles directamente, sin registro ni almacenamiento del contenido enviado:

| Analizar un mensaje | Analizar un correo electrónico | Comprobar un enlace | Analizar una captura |
| :---: | :---: | :---: | :---: |
| ![Analizar un mensaje](app/frontend/src/assets/images/tool_card_message_1797939865777.jpg) | ![Analizar un correo electrónico](app/frontend/src/assets/images/tool_card_email_1797939867753.jpg) | ![Comprobar un enlace](app/frontend/src/assets/images/tool_card_link_1797939866990.jpg) | ![Analizar una captura de pantalla](app/frontend/src/assets/images/tool_card_screenshot_1797939869613.jpg) |
| Detecta urgencia artificial, suplantaciones, amenazas de bloqueo y peticiones de claves o pagos en SMS, WhatsApp o redes. | Evalúa remitente visible, asunto, cuerpo y enlaces extraídos como texto (sin acceder al buzón ni validar SPF/DKIM/DMARC). | Inspecciona la estructura textual de la URL (esquema, subdominios, IPs, puertos, acortadores e imitación de marcas) **sin visitarla**. | Valida la imagen en memoria (PNG, JPEG o WebP), extrae el texto localmente mediante OCR y lo analiza. |

---

## Niveles orientativos de riesgo

![Niveles de riesgo de ProtegeMe AI](docs/ProtegeMe_AI/imagenes/niveles-riesgo.svg)

| Nivel | Significado | Orientación |
| :--- | :--- | :--- |
| **Bajo** | No se observan señales relevantes en el contenido analizado. | Mantener precaución habitual y verificar por canales oficiales. |
| **Precaución** | Existen elementos ambiguos o señales que merecen revisión. | No facilitar datos personales y contrastar el origen. |
| **Alto** | Se detectan varias señales claras de posible fraude o suplantación. | No responder, no pulsar enlaces ni descargar archivos. |
| **Crítico** | Indicios fuertes de estafa o el usuario ya ha interactuado con el riesgo. | Aplicar medidas inmediatas de protección (cambiar contraseñas, avisar al banco, revisar sesiones). |

> Los resultados son orientativos y tienen finalidad educativa; no sustituyen una verificación oficial ni constituyen una garantía absoluta.

---

## Arquitectura y flujo de análisis

El sistema separa el cliente web (**React + Vite**) de la API de análisis (**Python + FastAPI**), que coordina la validación de entradas, las comprobaciones locales (análisis estructural de URLs y OCR local en memoria con RapidOCR/ONNXRuntime) y la invocación controlada al proveedor de IA.

![Arquitectura de ProtegeMe AI](docs/ProtegeMe_AI/imagenes/arquitectura.svg)

### Flujo de análisis paso a paso

![Flujo de análisis de ProtegeMe AI](docs/ProtegeMe_AI/imagenes/flujo-analisis.svg)

---

## Stack tecnológico

| Capa | Tecnologías principales |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, JavaScript (ESM), CSS moderno con tokens de diseño accesibles |
| **Backend** | Python 3.13, FastAPI, Uvicorn, Pydantic v2, HTTPX |
| **OCR local** | RapidOCR, ONNXRuntime, Pillow, OpenCV (`opencv-python-headless`) |
| **IA / Proveedor LLM** | Integración HTTP compatible con OpenAI/LiteLLM orientada a modelos de Cohere |
| **Despliegue** | Vercel (servicios separados de `frontend/` y `backend/` mediante `app/vercel.json`) |
| **Pruebas** | Node Test Runner (frontend) y `pytest` (backend) |

---

## Estructura del repositorio

```text
.
├── app/
│   ├── backend/                # API FastAPI, esquemas, validaciones, OCR, analizadores y tests
│   │   ├── app/
│   │   │   ├── api/            # Endpoints REST (/api/health y /api/analyze/*)
│   │   │   ├── core/           # Configuración, middleware de protección y límites de concurrencia
│   │   │   ├── schemas/        # Contratos Pydantic de entrada y salida (AnalysisResult)
│   │   │   └── services/       # Integración LLM, OCR local, análisis de URLs, correos y prompts
│   │   ├── scripts/            # Utilidades de comprobación de conectividad
│   │   ├── tests/              # Suite de pruebas unitarias, funcionales y de seguridad
│   │   └── requirements.txt    # Dependencias fijadas de Python 3.13
│   ├── frontend/               # Aplicación SPA en React + Vite
│   │   ├── src/
│   │   │   ├── assets/images/  # Recursos gráficos de la interfaz
│   │   │   ├── components/     # Analizadores, modales, resultado estructurado y navegación
│   │   │   └── lib/            # Cliente HTTP y lógica auxiliar de análisis
│   │   └── tests/              # Pruebas automatizadas del frontend
│   └── vercel.json             # Enrutamiento de servicios frontend y backend para Vercel
├── docs/
│   ├── ProtegeMe_AI/           # Dossier técnico, diagramas, auditorías Red/Yellow/Blue Team
│   ├── Proyecto Vigia/         # Documentación y diseños conceptuales de VIGIA 1.0
│   └── ...                     # Guías de Linux, Git/GitHub, OpenCode, PowerShell y VS Code
├── prompts/                    # Metodología de seguridad RUEDA DE COLORES y plantillas
├── scripts/                    # Hooks de Git para higiene y seguridad
├── .env.example                # Plantilla de variables de entorno (sin secretos)
├── AGENTS.md                   # Reglas de coordinación y roles de seguridad
└── package.json                # Scripts raíz del workspace frontend
```

---

## Requisitos

- **Node.js** 20+ y **npm** (para el frontend).
- **Python** 3.13 (ver `app/backend/.python-version`) y `pip` (para el backend).
- Credenciales válidas de un endpoint compatible con LiteLLM / Cohere configuradas exclusivamente mediante variables de entorno locales o del proveedor de despliegue.

---

## Instalación y ejecución local

### 1. Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
cd <DIRECTORIO_DEL_REPOSITORIO>
```

### 2. Preparar el backend (FastAPI)

```bash
python3.13 -m venv app/backend/.venv
source app/backend/.venv/bin/activate
pip install -r app/backend/requirements.txt
```

Arrancar la API en desarrollo:

```bash
uvicorn app.main:app --app-dir app/backend --reload --port 8000
```

### 3. Preparar el frontend (React + Vite)

```bash
npm install
npm run dev
```

La interfaz quedará disponible en `http://localhost:3000`.

---

## Configuración de variables de entorno

> **Importante:** Nunca incluyas claves, tokens ni credenciales reales en archivos versionados ni en la documentación. Usa únicamente archivos `.env` locales ignorados por Git o secretos gestionados en tu plataforma de despliegue.

Consulta `.env.example` como plantilla base. Las variables admitidas por la aplicación son:

### Backend (`app/.env` o variables del entorno de ejecución)

| Variable | Obligatoria | Descripción |
| :--- | :---: | :--- |
| `APP_ENV` | No | Entorno de ejecución (`development` o `production`). En `production` se deshabilitan `/docs`, `/redoc` y `/openapi.json`. |
| `SERVICE_ENABLED` | No | Interruptor general del servicio (`true` / `false`). |
| `LITELLM_BASE_URL` | Sí | URL base HTTPS del proxy o endpoint compatible (sin credenciales embebidas). |
| `LITELLM_API_KEY` | Sí | Clave de acceso al proveedor LLM (configurar únicamente como secreto de entorno). |
| `COHERE_MODEL` | Sí | Identificador del modelo a invocar. |
| `COHERE_TIMEOUT_SECONDS` | No | Tiempo máximo de espera por solicitud (por defecto `30.0`, rango `1`–`120`). |
| `COHERE_MAX_TOKENS` | No | Límite máximo de tokens de salida (por defecto `700`, rango `64`–`2048`). |
| `COHERE_TEMPERATURE` | No | Temperatura de generación (por defecto `0.2`, rango `0.0`–`1.0`). |
| `RATE_LIMIT_REQUESTS` | No | Máximo de peticiones por ventana y cliente (por defecto `10`). |
| `RATE_LIMIT_WINDOW_SECONDS` | No | Duración de la ventana de limitación de frecuencia en segundos (por defecto `60`). |
| `RATE_LIMIT_MAX_CLIENTS` | No | Número máximo de clientes rastreados en memoria (por defecto `10000`). |
| `RATE_LIMIT_CLIENT_IP_HEADER` | No | Cabecera HTTP opcional para identificar IP tras proxy confiable. |
| `MAX_CONCURRENT_ANALYSES` | No | Cupo máximo de análisis concurrentes (por defecto `4`). |
| `MAX_REQUEST_BODY_BYTES` | No | Tamaño máximo de cuerpo JSON en bytes (por defecto `65536`). |
| `MAX_IMAGE_UPLOAD_BYTES` | No | Tamaño máximo permitido para capturas de pantalla (por defecto `2000000`, máximo `4000000`). |

### Frontend

| Variable | Obligatoria | Descripción |
| :--- | :---: | :--- |
| `VITE_API_BASE_URL` | No | URL base de la API backend cuando el frontend no comparte el mismo origen. |

---

## Endpoints de la API

| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| `GET` | `/api/health` | Devuelve el estado básico y la versión del servicio. |
| `POST` | `/api/analyze/message` | Analiza texto de mensajes (SMS, WhatsApp, redes sociales). |
| `POST` | `/api/analyze/email` | Analiza remitente, asunto, cuerpo y enlaces de un correo pegado manualmente. |
| `POST` | `/api/analyze/url` | Realiza comprobaciones estructurales locales y análisis IA de una URL sin abrirla. |
| `POST` | `/api/analyze/image` | Valida una captura en memoria, extrae su texto con OCR local y analiza el contenido. |

---

## Seguridad, privacidad y controles

ProtegeMe AI incorpora múltiples controles de seguridad verificados durante auditorías internas (documentadas en `docs/ProtegeMe_AI/`):

- **Sin almacenamiento de datos del usuario:** los mensajes, correos, enlaces y capturas se procesan en memoria y no se guardan en base de datos ni historial.
- **Sin navegación hacia enlaces sospechosos:** las URLs se analizan de forma puramente textual para evitar riesgos de SSRF o exposición a destinos maliciosos.
- **Validación estricta de imágenes:** verificación por firma de bytes (PNG, JPEG, WebP), límites de tamaño/dimensiones y procesamiento OCR local en memoria sin escribir archivos en disco.
- **Protección contra abuso (`RequestGuardMiddleware`):** límite de tamaño de cuerpo, *rate limiting* por cliente, semáforos independientes de concurrencia para análisis JSON e imágenes, e interruptor de emergencia (`SERVICE_ENABLED`).
- **Endurecimiento en producción:** desactivación automática de documentación OpenAPI (`/docs`, `/redoc`, `/openapi.json`) cuando `APP_ENV=production` y sanitización de mensajes de error para evitar fugas de detalles internos o secretos.

---

## Pruebas

### Pruebas del frontend

```bash
npm test
```

### Pruebas del backend

Desde el entorno virtual de Python con las dependencias de prueba instaladas:

```bash
pytest app/backend/tests
```

La suite del backend cubre análisis de mensajes, correos, URLs, imágenes/OCR, integración con el servicio de IA y controles de seguridad (`test_security_controls.py`).

---

## Despliegue

El archivo `app/vercel.json` configura el despliegue conjunto de:

- **Frontend:** servido desde `app/frontend/` para todas las rutas de aplicación (`/(.*)`).
- **Backend:** servido desde `app/backend/` (`app.main:app`) para las rutas `/api/(.*)`.

Para desplegar en producción, define las variables de entorno requeridas directamente en el panel de configuración del proyecto en Vercel (con `APP_ENV=production`) sin almacenar secretos en el repositorio.

---

## Hoja de ruta

![Hoja de ruta de ProtegeMe AI](docs/ProtegeMe_AI/imagenes/hoja-ruta.svg)

---

## Otros proyectos y documentación del repositorio

### Proyecto VIGIA 1.0 (documentación conceptual)

En `docs/Proyecto Vigia/` se encuentra la propuesta técnica de **VIGIA 1.0**, un prototipo de vigilancia inteligente de zonas restringidas que combina visión artificial (detección y seguimiento anónimo de personas), motor de reglas determinista y generación de informes asistida por LLM (Cohere u Ollama local).

| Concepto general | Arquitectura propuesta | Maqueta de dashboard |
| :---: | :---: | :---: |
| ![Concepto de VIGIA 1.0](docs/Proyecto%20Vigia/imagenes/vigia_concepto.png) | ![Arquitectura de VIGIA 1.0](docs/Proyecto%20Vigia/imagenes/vigia_arquitectura.png) | ![Dashboard conceptual de VIGIA 1.0](docs/Proyecto%20Vigia/imagenes/vigia_dashboard.png) |

### Metodología RUEDA DE COLORES

La carpeta `prompts/` junto con `AGENTS.md` define los roles, límites y plantillas de trazabilidad del ciclo de seguridad:

- **Red Team / AppSec:** auditoría, identificación y reproducción de hallazgos.
- **Yellow Team:** remediación segura del código fuente.
- **Blue Team:** hardening, gestión de secretos, permisos y recuperación.
- **Purple Team:** automatización de verificaciones, regresiones y CI/CD.

---

## Contribuir

- Abrir un issue describiendo la propuesta.
- Crear un fork y enviar un pull request con tests y descripción clara.

## Licencia

Licencia del proyecto (ej.: MIT). Añadir archivo LICENSE en el repositorio.

## Autor

### 👨‍💻 Iván Bazaga

🚀 Desarrollador Frontend especializado en Angular y ecosistemas

Estudiante Intermedio con pasión por crear aplicaciones web modernas y eficientes. Este proyecto representa la aplicación práctica de conceptos avanzados.

### ☎️ Información de Contacto

| Plataforma | Enlace | Descripción |
| :--- | :--- | :--- |
| GitHub | [@IvBanzaga](https://github.com/IvBanzaga/) | Repositorios y proyectos de código |
| LinkedIn | [Iván Bazaga](https://www.linkedin.com/in/ivan-bazaga-gonzalez/) | Perfil profesional y networking |
| Email | [ivan.cpweb@gmail.com](mailto:ivan.cpweb@gmail.com) | Contacto directo para oportunidades |
| Portfolio | [Ivandevs.netlify.app](https://ivandevs.netlify.app/) | Showcase de proyectos y skills |
| Proyecto | [Creamiproyecto.com](https://creamiproyecto.com/) | Showcase de proyectos y skills |

### 🧰 Stack Tecnológico de Especialización

```text
Frontend: Java SprinBoot • Astro • Angular 20 • TypeScript • RxJS • Bootstrap 5 • HTML5 • CSS3
Tools: Angular CLI • Git • VS Code • Prettier • Jasmine • Karma
```
