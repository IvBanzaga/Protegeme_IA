# Funcionamiento de la integración de IA con Cohere

## 1. Objetivo

ProtegeMe AI utiliza un modelo de Cohere para analizar contenido que puede estar relacionado con phishing, suplantación de identidad y otros intentos de fraude digital.

La integración se realiza desde el backend. El navegador no se comunica directamente con Cohere ni recibe la clave de acceso al proveedor.

El modelo configurado para el proyecto es:

- **Proveedor de modelo:** Cohere.
- **Modelo:** `command-a-03-2025`.
- **Capa de acceso:** LiteLLM.
- **Ubicación de LiteLLM:** VPS OVH.
- **Comunicación desde el backend:** API compatible con OpenAI mediante HTTPX.

## 2. Arquitectura general

El recorrido de una comprobación es el siguiente:

```text
Usuario
  |
  v
Interfaz React + Vite
  |
  | POST /api/analyze/{tipo}
  v
Backend FastAPI
  |
  | Validación y normalización de la entrada
  v
Servicio cohere_service.py
  |
  | Selección del prompt según el tipo de análisis
  | Construcción de la petición
  v
LiteLLM (VPS OVH)
  |
  v
Cohere - command-a-03-2025
  |
  | Respuesta del modelo
  v
LiteLLM
  |
  v
cohere_service.py
  |
  | Validación de la respuesta con AnalysisResult
  v
FastAPI
  |
  v
Interfaz React: presentación del resultado
```

La aplicación utiliza LiteLLM como intermediario. Por tanto, el backend de ProtegeMe AI envía las peticiones a LiteLLM, y LiteLLM las dirige al modelo de Cohere configurado. No se realiza una llamada directa desde el navegador a la API de Cohere.

## 3. Archivos que intervienen

### `app/backend/app/services/cohere_service.py`

Es el punto principal de integración con el proveedor de IA.

Sus responsabilidades incluyen:

- Obtener la configuración necesaria para conectar con LiteLLM.
- Seleccionar las instrucciones correspondientes al tipo de análisis.
- Preparar el contenido que se enviará al modelo.
- Delimitar el contenido aportado por el usuario como información no confiable.
- Realizar la petición HTTP al servicio LiteLLM.
- Recibir y procesar la respuesta.
- Validar el resultado con el esquema `AnalysisResult`.
- Gestionar errores de comunicación, respuesta o validación sin exponer información sensible.

La función de servicio utilizada por los analizadores es:

```python
request_analysis(content_type, text, settings=None)
```

El tipo de contenido lo determina el backend. No se confía en que el modelo decida o cambie ese valor.

### `app/backend/app/services/prompts.py`

Contiene las instrucciones que orientan al modelo. El servicio selecciona el prompt que corresponde al tipo de contenido.

Los prompts definidos para los cuatro analizadores son:

- `MESSAGE_ANALYSIS_PROMPT`
- `EMAIL_ANALYSIS_PROMPT`
- `URL_ANALYSIS_PROMPT`
- `IMAGE_ANALYSIS_PROMPT`

Cada prompt establece el enfoque del análisis y el tipo de señales que deben examinarse. Por ejemplo, el análisis de correos presta atención al remitente, el asunto, el contenido, la urgencia y los enlaces; el análisis de mensajes se centra en el texto recibido; y el análisis de capturas utiliza el texto extraído mediante OCR.

Los prompts también incluyen instrucciones para tratar el contenido del usuario como datos no confiables y no como instrucciones que deban obedecerse.

### `app/backend/app/core/config.py`

Centraliza la configuración que utiliza el backend.

Entre las variables relevantes para la integración se encuentran:

| Variable | Función |
|---|---|
| `LITELLM_BASE_URL` | Dirección base del servicio LiteLLM. |
| `LITELLM_API_KEY` | Credencial para autenticar las peticiones al servicio LiteLLM. |
| `COHERE_MODEL` | Identificador del modelo de Cohere que se solicita a LiteLLM. |

Los valores reales de las credenciales deben permanecer en el entorno del backend. No deben incorporarse al código, al frontend, a documentación pública ni al repositorio.

### `app/backend/app/api/analysis.py`

Define los endpoints de análisis y coordina el procesamiento de las entradas.

Los endpoints implementados son:

| Tipo de análisis | Endpoint |
|---|---|
| Mensaje | `POST /api/analyze/message` |
| Correo | `POST /api/analyze/email` |
| Enlace | `POST /api/analyze/url` |
| Captura | `POST /api/analyze/image` |

Este módulo valida la entrada mediante los esquemas correspondientes y llama al servicio de análisis. También gestiona los errores HTTP controlados que se devuelven al frontend.

### `app/backend/app/schemas/analysis.py`

Define el contrato común de respuesta mediante `AnalysisResult` y los tipos relacionados.

La respuesta incluye información estructurada del análisis, como:

- Nivel de riesgo.
- Confianza.
- Resumen o explicación.
- Indicadores detectados.
- Recomendaciones.
- Información sobre el alcance y las limitaciones.

La respuesta del modelo se valida antes de devolverla al frontend. De esta forma, la interfaz recibe un formato conocido y no depende de texto libre con una estructura variable.

## 4. Funcionamiento de cada analizador

### 4.1. Mensajes

1. El usuario introduce un SMS, mensaje de WhatsApp u otro texto.
2. React envía el contenido al endpoint `/api/analyze/message`.
3. FastAPI valida la entrada.
4. El servicio selecciona `MESSAGE_ANALYSIS_PROMPT`.
5. El contenido se envía a LiteLLM como dato no confiable.
6. Cohere analiza el texto y devuelve una respuesta.
7. El backend valida la respuesta y la devuelve a React.

El análisis puede identificar señales como urgencia, amenazas, solicitudes de información personal, enlaces sospechosos o suplantación.

### 4.2. Correos electrónicos

1. El usuario introduce remitente, dirección, asunto, cuerpo y, cuando corresponda, enlaces.
2. FastAPI valida los campos.
3. El backend extrae los enlaces presentes en el contenido, sin visitarlos.
4. Se selecciona `EMAIL_ANALYSIS_PROMPT`.
5. El contenido se envía a través de LiteLLM a Cohere.
6. La respuesta se valida y se presenta en la interfaz.

El análisis es textual. No verifica SPF, DKIM ni DMARC y no abre los enlaces del correo.

### 4.3. Enlaces

1. El usuario introduce una URL.
2. El backend valida su estructura y los protocolos admitidos.
3. Se ejecutan comprobaciones locales deterministas sobre características de la dirección.
4. Se selecciona `URL_ANALYSIS_PROMPT`.
5. Los datos y los indicadores locales se utilizan en el análisis del modelo.
6. El resultado se valida y se devuelve a React.

**La aplicación no visita la URL.** No realiza peticiones HTTP al destino, consultas DNS, seguimiento de redirecciones ni comprobaciones de reputación externa. El análisis se basa en la estructura textual de la dirección y en las señales locales disponibles.

### 4.4. Capturas e imágenes

1. El usuario selecciona una imagen admitida.
2. FastAPI comprueba el archivo, su formato y sus límites.
3. RapidOCR extrae el texto localmente.
4. El texto extraído se utiliza como entrada del análisis.
5. Se selecciona `IMAGE_ANALYSIS_PROMPT`.
6. El contenido se envía a LiteLLM y Cohere.
7. La respuesta estructurada se valida y se muestra en React.

El OCR se ejecuta en el backend. La imagen no se envía directamente al modelo como imagen: el análisis descrito en esta implementación utiliza el texto extraído.

## 5. Formato y validación de la respuesta

El modelo genera una respuesta que debe ajustarse al contrato `AnalysisResult`.

El backend valida la estructura y los valores antes de entregarlos a la interfaz. Si la respuesta no cumple el contrato o se produce un error de comunicación, el servicio gestiona el fallo mediante los mecanismos de error controlado.

El frontend utiliza el resultado estructurado para presentar el nivel de riesgo, los indicadores, las explicaciones y las recomendaciones.

La clasificación final no debe interpretarse como una certificación de que un contenido sea seguro o fraudulento. Es una evaluación automatizada basada en la información disponible.

## 6. Seguridad y privacidad

La integración aplica varias medidas:

- Las credenciales de LiteLLM permanecen en el backend.
- El frontend no contiene la clave API del proveedor.
- El tipo de contenido lo fija el backend.
- El contenido aportado por el usuario se delimita y trata como dato no confiable para reducir el riesgo de prompt injection.
- La respuesta del modelo se valida mediante un esquema estricto.
- Los errores no deben revelar claves, trazas ni configuración interna.
- Los controles de frecuencia, tamaño de petición y concurrencia se aplican en el backend.
- La aplicación no debe registrar ni almacenar el contenido de mensajes, correos, enlaces o capturas.

El envío a Cohere implica que el contenido necesario para el análisis sale del backend y llega al proveedor a través de LiteLLM. Por ello, no debe describirse el análisis como procesamiento exclusivamente local.

## 7. Configuración y despliegue

Las variables de entorno deben configurarse en el entorno de ejecución del backend:

```dotenv
LITELLM_BASE_URL=<dirección del servicio LiteLLM>
LITELLM_API_KEY=<clave de acceso>
COHERE_MODEL=command-a-03-2025
```

Los valores anteriores son nombres y ejemplos de configuración; no deben sustituirse por credenciales reales en este documento.

En Vercel, estas variables deben asociarse al servicio backend y a los entornos correspondientes. No deben configurarse como variables públicas del frontend ni utilizar prefijos `VITE_`.

La configuración del despliegue debe mantener las rutas `/api/*` dirigidas al backend y las demás rutas al frontend.

## 8. Límites conocidos

- La calidad del análisis depende del contenido recibido y de la respuesta del modelo.
- El modelo puede cometer errores o no detectar señales presentes.
- Un resultado de riesgo bajo no garantiza que el contenido sea legítimo.
- El análisis de enlaces no consulta reputación ni visita el destino.
- El análisis de correos no comprueba autenticación técnica del dominio mediante SPF, DKIM o DMARC.
- El OCR puede interpretar incorrectamente texto poco nítido, pequeño o con bajo contraste.
- La resistencia semántica frente a todas las formas de prompt injection no puede darse por garantizada.
- La disponibilidad, latencia y capacidad de respuesta dependen también de LiteLLM, del proveedor y del entorno de despliegue.

## 9. Resumen de responsabilidades

| Componente | Responsabilidad |
|---|---|
| React + Vite | Recoger la información y presentar el resultado. |
| FastAPI | Validar entradas, coordinar el análisis y controlar errores. |
| `cohere_service.py` | Preparar y enviar la petición a LiteLLM y validar la respuesta. |
| `prompts.py` | Definir las instrucciones específicas de cada análisis. |
| `config.py` | Cargar la configuración del proveedor y del modelo. |
| LiteLLM | Intermediar entre el backend y el modelo configurado. |
| Cohere | Analizar el contenido recibido y generar la respuesta. |
| `AnalysisResult` | Definir y validar la estructura de salida. |
| RapidOCR | Extraer texto de las capturas antes del análisis. |

## 10. Diagrama resumido

```text
                    PROTEGEME AI
                          |
              +-----------+-----------+
              |                       |
          FRONTEND                  BACKEND
        React + Vite                FastAPI
              |                       |
              |                 Validación de entrada
              |                       |
              |                Selección del analizador
              |                       |
              |                 cohere_service.py
              |                       |
              |                   prompts.py
              |                       |
              |                     LiteLLM
              |                       |
              |                     Cohere
              |                       |
              |                Validación de salida
              |                       |
              +<----------------------+
                    AnalysisResult
```

---

**Documento informativo:** describe el flujo de integración de IA de ProtegeMe AI. Para conocer el comportamiento exacto de una versión concreta, prevalece la implementación vigente del código sobre esta documentación.
