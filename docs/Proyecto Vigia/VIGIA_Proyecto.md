# VIGIA 1.0

## Sistema inteligente de vigilancia de zonas restringidas mediante visión artificial y LLM

**Tipo de proyecto:** prototipo de ciberseguridad e inteligencia artificial  
**Versión del documento:** 0.2 — propuesta técnica actualizada  
**Fecha:** 18 de diciembre de 2026  
**Nombre provisional:** VIGIA (*Vigilancia Inteligente de Áreas*)

![Ilustración conceptual de VIGIA: una cámara detecta una persona dentro de una zona restringida](imagenes/vigia_concepto.png)

> **Resumen.** VIGIA será una aplicación local que analizará vídeo de una cámara, detectará personas, hará un seguimiento temporal mediante identificadores anónimos y comprobará si entran o permanecen en áreas delimitadas. Un motor de reglas generará eventos verificables y un LLM seleccionable permitirá interpretarlos y redactar informes mediante Cohere (API) u Ollama (local). La aplicación ofrecerá un panel de supervisión, un historial de alertas y evidencias técnicas.

---

## Índice

1. [Descripción del proyecto](#1-descripción-del-proyecto)
2. [Objetivos](#2-objetivos)
3. [Escenario de funcionamiento](#3-escenario-de-funcionamiento)
4. [Eventos que se quieren detectar](#4-eventos-que-se-quieren-detectar)
5. [Arquitectura técnica](#5-arquitectura-técnica)
6. [Función del LLM](#6-función-del-llm)
7. [Proveedores de LLM y entornos de ejecución](#7-proveedores-de-llm-y-entornos-de-ejecución)
8. [Tecnologías propuestas](#8-tecnologías-propuestas)
9. [Funcionalidades de VIGIA 1.0](#9-funcionalidades-de-vigia-10)
10. [Seguridad y enfoque de ciberseguridad](#10-seguridad-y-enfoque-de-ciberseguridad)
11. [Privacidad y límites de uso](#11-privacidad-y-límites-de-uso)
12. [Plan de desarrollo](#12-plan-de-desarrollo)
13. [Pruebas y criterios de validación](#13-pruebas-y-criterios-de-validación)
14. [Estructura inicial del proyecto](#14-estructura-inicial-del-proyecto)
15. [Riesgos y limitaciones](#15-riesgos-y-limitaciones)
16. [Resultado esperado](#16-resultado-esperado)
17. [Fuentes y documentación técnica](#17-fuentes-y-documentación-técnica)

---

## 1. Descripción del proyecto

VIGIA es un sistema de vigilancia inteligente orientado a detectar accesos y permanencias en zonas restringidas. Su finalidad es ayudar a supervisar instalaciones, generar alertas contextualizadas y conservar un registro de los acontecimientos relevantes.

El sistema combinará tres bloques principales:

- **Visión artificial:** analiza los fotogramas del vídeo, detecta personas y mantiene un seguimiento temporal de cada detección.
- **Motor de reglas:** compara la posición y el tiempo de permanencia con las zonas, los horarios y los umbrales configurados.
- **LLM local:** recibe los eventos estructurados, los interpreta, los clasifica y genera explicaciones e informes para el operador.

La aplicación se diseñará inicialmente para funcionar en un equipo local. No será necesario enviar los vídeos a un servicio externo ni utilizar una API comercial de inteligencia artificial.

### 1.1. Qué significa «reconocimiento de personas» en este proyecto

En la primera versión, VIGIA **detectará personas, pero no identificará quiénes son**. El sistema podrá asignar un identificador temporal de seguimiento —por ejemplo, `PERSONA #07`— para relacionar detecciones de varios fotogramas. Ese identificador no representa una identidad real y podrá cambiar si la persona desaparece de la escena, queda oculta o el rastreador pierde la trayectoria.

No se contempla reconocimiento facial, identificación biométrica ni comparación con bases de datos de personas.

## 2. Objetivos

### 2.1. Objetivo general

Desarrollar un prototipo local que detecte la presencia de personas en zonas delimitadas, genere alertas mediante reglas configurables y utilice un LLM para facilitar el análisis y la documentación de los incidentes.

### 2.2. Objetivos específicos

1. Capturar vídeo desde un archivo, una webcam y, en una fase posterior, una cámara IP.
2. Detectar personas en los fotogramas mediante un modelo de visión artificial.
3. Seguir las detecciones a lo largo del tiempo mediante identificadores temporales.
4. Permitir dibujar y configurar zonas restringidas sobre la imagen de la cámara.
5. Detectar entradas, permanencias prolongadas y accesos fuera del horario permitido.
6. Generar eventos estructurados con fecha, cámara, zona, tipo de evento y evidencia asociada.
7. Enviar al LLM información estructurada para obtener una explicación y una clasificación contextual.
8. Consultar los eventos desde un dashboard web.
9. Proteger el acceso a la aplicación y preservar la integridad de los registros y las evidencias.

## 3. Escenario de funcionamiento

Se plantea una instalación con una o varias cámaras y distintas áreas de acceso. Para el prototipo inicial se utilizará **una única cámara fija y una zona restringida**.

| Zona | Descripción | Regla inicial |
|---|---|---|
| Zona pública | Área donde se permite el tránsito | No genera alerta por presencia |
| Zona restringida | Área de acceso limitado | Genera evento al detectar una entrada |
| Zona crítica | Área de especial protección | Genera alerta de prioridad alta al entrar una persona |

El operador podrá dibujar un polígono sobre la imagen para delimitar cada zona. El motor de reglas comprobará si el punto de referencia de la persona —preferiblemente la parte inferior central de la caja de detección, aproximación a la posición de los pies— se encuentra dentro del polígono.

![Representación de la vista del dashboard de VIGIA con una persona detectada dentro de un polígono restringido](imagenes/vigia_dashboard.png)

*La imagen es una maqueta conceptual del panel. Los indicadores y eventos que aparecen son datos simulados, no resultados de una instalación real.*

### Flujo básico

1. La cámara o el archivo de vídeo proporciona fotogramas.
2. El detector localiza las personas presentes en cada fotograma.
3. El rastreador asocia detecciones consecutivas y mantiene un identificador temporal.
4. El motor geométrico comprueba si la persona está dentro o fuera de una zona.
5. El motor de reglas verifica horarios y tiempos de permanencia.
6. Cuando se cumple una regla, se crea un evento estructurado.
7. El backend guarda el evento y, cuando corresponda, una imagen de evidencia.
8. El LLM recibe el evento y genera una explicación en un formato controlado.
9. El dashboard muestra la alerta y permite revisar el registro.

## 4. Eventos que se quieren detectar

Los eventos se incorporarán progresivamente. No todos requieren un modelo de IA: varios se resolverán de forma más fiable mediante reglas deterministas.

| Evento | Descripción | Mecanismo inicial |
|---|---|---|
| Entrada en zona restringida | Una persona pasa de estar fuera a estar dentro del polígono | Detección, seguimiento y geometría |
| Permanencia prolongada | Una persona continúa dentro más tiempo del permitido | Temporizador asociado al seguimiento |
| Acceso fuera de horario | Se detecta una entrada en un periodo no autorizado | Horario configurado y evento de entrada |
| Acceso múltiple | Varias personas entran en la zona en un intervalo | Conteo de identificadores temporales |
| Pérdida de cámara | La fuente de vídeo deja de estar disponible | Supervisión de conexión |
| Cámara obstruida o alterada | La imagen queda tapada, desenfocada o congelada | Comprobaciones de imagen y de flujo |

**Movimiento sospechoso** no formará parte de los criterios automáticos de la primera versión. Es una categoría subjetiva que exigiría definir comportamientos observables, disponer de datos de prueba y evaluar sus falsos positivos. No se etiquetará a una persona como sospechosa por su apariencia o por una interpretación no verificable.

### 4.1. Prioridad de las alertas

La prioridad será calculada inicialmente por el motor de reglas, no por el LLM.

| Prioridad | Ejemplo |
|---|---|
| Informativa | Cámara conectada, inicio de análisis o cambio de configuración |
| Media | Permanencia superior al umbral configurado |
| Alta | Entrada en zona restringida fuera del horario permitido |
| Crítica | Entrada en una zona marcada como crítica, según las reglas de la instalación de prueba |

La prioridad podrá revisarse posteriormente, pero el LLM no deberá elevarla por su cuenta sin una regla o evidencia que lo justifique.

## 5. Arquitectura técnica

La arquitectura se dividirá en cinco capas para mantener separadas la captura, la detección, las reglas, el análisis mediante LLM y la presentación.

![Diagrama de arquitectura técnica de VIGIA 1.0: captura, visión artificial, motor de reglas, LLM y aplicación](imagenes/vigia_arquitectura.png)

### 5.1. Captura de vídeo

Responsabilidades:

- Abrir un archivo de vídeo MP4 para las primeras pruebas.
- Permitir posteriormente la captura desde webcam.
- Incorporar más adelante una fuente RTSP de cámara IP.
- Controlar errores de lectura, desconexiones y pérdida de fotogramas.

### 5.2. Visión artificial

Se propone utilizar OpenCV para leer y preparar los fotogramas, un modelo de detección de personas de la familia YOLO y ByteTrack para asociar detecciones entre fotogramas.

El detector proporcionará las cajas delimitadoras y las clases. El rastreador intentará mantener un identificador temporal para cada trayectoria. Para una cámara fija, ByteTrack es una opción inicial razonable por su bajo coste de seguimiento; deberá comprobarse su comportamiento con los vídeos de prueba.

### 5.3. Motor de reglas

Será un módulo independiente del LLM. Sus responsabilidades serán:

- Comprobar si la posición de una persona se encuentra dentro de un polígono.
- Detectar la transición de fuera a dentro para no generar una alerta nueva en cada fotograma.
- Medir el tiempo de permanencia.
- Consultar el horario configurado.
- Aplicar umbrales y prioridades.
- Crear un evento normalizado cuando se cumpla una condición.

### 5.4. Servicio de LLM

El backend enviará los eventos a un proveedor de LLM mediante una capa de integración común. En modo Cohere, utilizará la API alojada de Cohere; en modo local, enviará las peticiones a Ollama mediante su API HTTP. El modelo recibirá contexto limitado y estructurado, sin acceso directo a la cámara, al sistema operativo ni a las credenciales de los dispositivos.

### 5.5. Aplicación y persistencia

FastAPI expondrá los endpoints necesarios para recibir eventos, consultar cámaras y zonas, obtener el análisis del LLM y presentar el historial. React permitirá configurar zonas y consultar el estado del sistema. SQLite será suficiente para el primer prototipo; PostgreSQL podrá incorporarse cuando existan varios usuarios o una mayor cantidad de registros.

## 6. Función del LLM

El LLM no será el detector de personas ni el responsable de decidir geométricamente si alguien ha cruzado una zona. Esa información procederá del detector y del motor de reglas.

Su función será convertir datos técnicos en información comprensible para el operador:

- Resumir qué ha ocurrido.
- Explicar qué regla ha generado el evento.
- Relacionar eventos consecutivos de una misma trayectoria temporal, cuando el sistema disponga de esa relación.
- Proponer comprobaciones para el operador.
- Redactar informes de incidentes.
- Clasificar el texto del informe utilizando categorías predefinidas, sin alterar los hechos registrados.

### 6.1. Ejemplo de evento enviado al LLM

```json
{
  "event_id": "EVT-00042",
  "camera_id": "CAM-01",
  "track_id": "TRACK-07",
  "event_type": "restricted_zone_entry",
  "zone_id": "ZONE-02",
  "timestamp": "2026-12-18T22:15:00Z",
  "dwell_seconds": 0,
  "schedule_status": "outside_allowed_hours",
  "rule_priority": "high",
  "confidence": 0.91,
  "evidence": "evidence/EVT-00042.jpg"
}
```

Los valores son ilustrativos. La confianza representa la puntuación proporcionada por el detector o el proceso de detección definido; no equivale a una probabilidad de que se haya cometido una intrusión.

### 6.2. Ejemplo de respuesta esperada

> **Incidente:** entrada en zona restringida fuera del horario permitido.  
> **Descripción:** la cámara CAM-01 ha registrado una trayectoria temporal que ha cruzado el polígono ZONE-02. El horario configurado indica que el acceso no está permitido en ese momento.  
> **Comprobaciones recomendadas:** revisar la imagen de evidencia, comprobar si existe una autorización excepcional y verificar los registros del sistema de control de accesos.

El informe debe indicar que se genera a partir de eventos detectados automáticamente y que requiere revisión humana.

### 6.3. Controles para el uso del LLM

- El modelo solo recibirá los campos necesarios para el análisis.
- Las instrucciones del sistema estarán separadas de los datos del evento.
- La salida deberá ajustarse a un esquema JSON definido por la aplicación.
- El backend validará la respuesta antes de almacenarla o mostrarla.
- El modelo no podrá ejecutar comandos, cambiar configuraciones ni activar medidas físicas.
- Si el LLM no responde, la alerta original seguirá registrándose.
- Los textos generados se considerarán asistencia al operador, no hechos probados.

## 7. Proveedores de LLM y entornos de ejecución

VIGIA se diseñará para utilizar más de un proveedor de modelos de lenguaje. La aplicación no dependerá de un único servicio ni de que el ordenador de desarrollo disponga de una GPU potente. El proveedor se seleccionará mediante configuración y el resto de los módulos trabajará con una interfaz común.

### 7.1. Cohere mediante API

Se contempla utilizar los modelos de Cohere desde su API. En el Playground de la cuenta facilitada para el proyecto se ha observado **Command A+**, con el identificador mostrado `command-a-plus-05-2026`. Será el primer modelo que se probará, sujeto a que la cuenta permita su uso mediante API y a los límites, créditos y condiciones asociados.

Usos previstos:

- Interpretar eventos estructurados generados por el motor de reglas.
- Redactar resúmenes e informes de incidentes en español.
- Proponer comprobaciones para el operador sin afirmar hechos que no estén en los datos.
- En una prueba separada, evaluar el análisis de imágenes si la modalidad y el endpoint habilitados en la cuenta lo permiten.

La integración se realizará desde el backend. La clave API se almacenará en una variable de entorno o gestor de secretos y nunca se incluirá en el frontend, en Git ni en documentos públicos. Antes de enviar imágenes o datos de vídeo a Cohere se revisarán las condiciones de tratamiento, retención y uso de datos aplicables a la cuenta. Las primeras pruebas utilizarán eventos sintéticos y material de laboratorio autorizado.

### 7.2. Ollama como alternativa local

Ollama permitirá ejecutar un modelo local cuando el equipo disponible tenga recursos suficientes. En el centro de estudios se podrán realizar pruebas con la GPU disponible y comparar los resultados con Cohere. En casa, donde la GPU dispone de 2 GB de memoria, el desarrollo continuará sin depender de ejecutar un LLM local: se utilizará Cohere mediante API o respuestas simuladas durante las pruebas de interfaz y backend.

La aplicación deberá seguir registrando los eventos aunque el proveedor de LLM no esté disponible. El análisis del LLM será complementario y nunca bloqueará el motor de detección ni el almacenamiento del evento original.

### 7.3. Capa de abstracción de proveedores

Se implementará una interfaz común para cambiar entre Cohere y Ollama sin modificar el motor de reglas ni el dashboard. Una organización inicial posible será:

```text
backend/app/llm/
├── base.py
├── cohere_provider.py
├── ollama_provider.py
└── service.py
```

El servicio recibirá un evento normalizado y devolverá una respuesta validada con campos definidos por VIGIA. Se registrarán el proveedor, el identificador del modelo, la fecha, la duración de la petición y el estado de validación. No se almacenarán claves API ni razonamientos internos del modelo.

### 7.4. Distribución del trabajo entre casa y centro de estudios

El proyecto tendrá un único repositorio y una única base de código. La configuración permitirá adaptar el procesamiento al equipo disponible.

| Actividad | En casa (GPU de 2 GB) | Centro de estudios (RTX 4070 disponible) |
|---|---|---|
| Desarrollo Python, FastAPI y React | Sí | Sí |
| Diseño de base de datos y motor de reglas | Sí | Sí |
| Pruebas con eventos sintéticos | Sí | Sí |
| OpenCV y vídeo de prueba | CPU, con resolución reducida si hace falta | CPU/GPU según configuración |
| YOLO | CPU para pruebas funcionales y modelos ligeros | GPU para rendimiento y vídeo en directo |
| ByteTrack | Pruebas con vídeos cortos | Pruebas de seguimiento en tiempo real |
| Cohere | API, sin usar la GPU local | API |
| Ollama | Opcional; no es requisito | Pruebas con modelos locales |

Los perfiles serán configurables, por ejemplo `home` y `center`. No se guardarán secretos en los archivos de configuración versionados. El repositorio incluirá un `.env.example` con valores ficticios; cada equipo mantendrá sus credenciales en un archivo local excluido de Git.

Ejemplo orientativo para el perfil doméstico:

```env
VIGIA_ENV=home
VISION_DEVICE=cpu
LLM_PROVIDER=cohere
COHERE_MODEL=command-a-plus-05-2026
```

En el centro se podrá configurar `VISION_DEVICE=0` y `LLM_PROVIDER=ollama`, junto con la dirección local de Ollama. El identificador del modelo y los parámetros de API se verificarán en la documentación vigente de Cohere antes de implementar la integración. La disponibilidad observada en el Playground no garantiza por sí sola que la cuenta tenga créditos, permisos o límites suficientes para todas las pruebas.

## 8. Tecnologías propuestas

| Área | Tecnología | Uso previsto |
|---|---|---|
| Lenguaje principal | Python | Captura, procesamiento y backend |
| Vídeo | OpenCV | Lectura, transformación y análisis básico de fotogramas |
| Detección | YOLO | Detección de personas |
| Seguimiento | ByteTrack | Asociación temporal de detecciones |
| API | FastAPI | Comunicación entre módulos y aplicación web |
| LLM en la nube | Cohere API | Interpretación de eventos y generación de informes mediante un modelo disponible en la cuenta |
| LLM local | Ollama | Alternativa de ejecución local y comparación experimental |
| Modelos | Command A+ y modelo local validado | Análisis de eventos; la selección final dependerá de pruebas y disponibilidad |
| Interfaz | React + Vite | Dashboard y configuración visual |
| Base de datos inicial | SQLite | Cámaras, zonas, eventos y análisis |
| Base de datos ampliada | PostgreSQL | Persistencia multiusuario o despliegue más amplio |
| Integridad | SHA-256 | Huella digital de evidencias y ficheros seleccionados |

La elección concreta de modelo, versión y tamaño se hará después de medir precisión, velocidad de procesamiento y consumo de memoria en el equipo disponible. No se dará por hecho que el modelo de mayor tamaño sea el más apropiado para el sistema.

### 8.1. Integración de Ollama

Cuando se utilice el perfil local, la API de Ollama se encuentra habitualmente disponible en `http://localhost:11434/api`. El backend puede utilizar el endpoint de chat para enviar el evento, el contexto y las instrucciones de salida. La dirección y el modelo se configurarán mediante variables de entorno, no mediante valores repartidos por el código.

## 9. Funcionalidades de VIGIA 1.0

El alcance de la primera versión será deliberadamente limitado:

1. Cargar un vídeo MP4 de prueba.
2. Mostrar el vídeo procesado con las cajas de detección y los identificadores temporales.
3. Dibujar una única zona restringida sobre la imagen.
4. Detectar la entrada de una persona en esa zona.
5. Registrar la hora y el identificador temporal de seguimiento.
6. Generar una imagen de evidencia para el evento, si está activada esa opción.
7. Enviar el evento al proveedor LLM seleccionado para generar un resumen.
8. Mostrar en el dashboard el estado de la cámara y el historial de eventos.
9. Permitir consultar el detalle y el informe generado.

### Fuera del alcance de la primera versión

- Reconocimiento facial o identificación biométrica.
- Identificación de personas por nombre.
- Reconocimiento de matrículas.
- Gestión de varias instalaciones y decenas de cámaras.
- Decisiones automáticas de intervención o bloqueo físico.
- Detección avanzada de acciones o comportamientos complejos.
- Despliegue productivo con garantías de disponibilidad.

## 10. Seguridad y enfoque de ciberseguridad

La ciberseguridad no debe limitarse a detectar personas. También habrá que proteger los dispositivos, los flujos de vídeo, la API, la base de datos, los informes y las evidencias.

### 10.1. Controles técnicos previstos

| Área | Control propuesto |
|---|---|
| Cámaras IP | Credenciales únicas, cambio de contraseñas predeterminadas y firmware actualizado |
| Red | Separar las cámaras de la red de usuarios; permitir solo las comunicaciones necesarias |
| Fuente RTSP | Evitar exponer el flujo de vídeo a redes no confiables |
| Backend | Validar entradas, limitar peticiones y gestionar errores sin revelar información sensible |
| Dashboard | Autenticación y control de permisos por usuario |
| Base de datos | Acceso restringido y copias de seguridad protegidas |
| Credenciales | Variables de entorno o almacén de secretos; nunca incluirlas en Git |
| Evidencias | Hash SHA-256, control de acceso y registro de operaciones |
| LLM | Sin acceso a herramientas del sistema ni capacidad de ejecutar acciones; control de datos enviados a Cohere |
| Auditoría | Registrar quién consulta, modifica o exporta información relevante |

### 10.2. Integridad de evidencias

Cuando se guarde una imagen asociada a un evento, se calculará su hash SHA-256. El registro podrá conservar:

- Identificador del evento.
- Fecha y hora de captura.
- Identificador de la cámara.
- Ruta del fichero.
- Hash SHA-256 del fichero.
- Usuario que consulta o exporta la evidencia, cuando proceda.

El hash ayuda a detectar modificaciones posteriores del fichero, pero por sí solo no demuestra la autenticidad del vídeo ni garantiza una cadena de custodia completa. Para ello harían falta controles adicionales de origen, acceso, tiempo y conservación.

### 10.3. Posibles amenazas a evaluar

- Acceso no autorizado al panel de vigilancia.
- Robo o exposición de credenciales RTSP.
- Manipulación o sustitución del flujo de vídeo.
- Eliminación o modificación de registros.
- Acceso indebido a imágenes almacenadas.
- Suplantación de eventos enviados a la API.
- Manipulación de las instrucciones o de los datos que se entregan al LLM.
- Denegación de servicio o saturación del procesamiento.

## 11. Privacidad y límites de uso

El prototipo se desarrollará inicialmente con vídeos de prueba, material generado para el proyecto o grabaciones realizadas en un entorno controlado con autorización. No se utilizarán cámaras de terceros ni imágenes de personas sin una base legítima para ello.

La imagen de una persona identificada o identificable puede ser un dato personal. Por tanto, una instalación real de videovigilancia debe analizarse conforme al RGPD, la normativa española aplicable y las orientaciones de la Agencia Española de Protección de Datos (AEPD).

Para un eventual despliegue real deberán analizarse, entre otras cuestiones:

- La finalidad y la base jurídica del tratamiento.
- La necesidad y proporcionalidad del sistema.
- La información que debe facilitarse a las personas afectadas.
- La limitación de las zonas captadas y la minimización de imágenes.
- Los perfiles autorizados para consultar las grabaciones.
- Los plazos de conservación y la eliminación de los datos.
- La necesidad de realizar una evaluación de impacto, cuando proceda.

El uso de Ollama local reduce la necesidad de enviar datos a terceros, pero **no elimina las obligaciones de protección de datos**. Cuando se utilice Cohere, habrá que evaluar además qué datos se transmiten al proveedor, las condiciones contractuales y los controles disponibles para la cuenta. Este proyecto es un prototipo formativo y no constituye una certificación de cumplimiento normativo.

## 12. Plan de desarrollo

El desarrollo se organizará por fases. Cada fase debe dejar un resultado comprobable antes de añadir más componentes.

| Fase | Trabajo | Resultado verificable |
|---|---|---|
| 0. Preparación | Definir escenario, vídeos de prueba, zonas y reglas | Especificación del prototipo |
| 1. Captura y detección | Leer un MP4, detectar personas y dibujar cajas | Vídeo procesado con detecciones visibles |
| 2. Seguimiento y zonas | Incorporar ByteTrack y polígonos configurables | Detección de entradas en una zona |
| 3. Motor de eventos | Añadir horarios, temporizadores y prioridades | Eventos estructurados y reproducibles |
| 4. Integración LLM | Crear la interfaz común e integrar Cohere; añadir Ollama como alternativa y validar respuestas | Resumen automático de eventos con selección de proveedor |
| 5. Dashboard | Construir la interfaz React y guardar datos | Aplicación web funcional |
| 6. Seguridad y pruebas | Autenticación, registros, hashes y pruebas de fallos | Prototipo documentado y evaluado |
| 7. Ampliación | Webcam y cámara IP RTSP | Prueba con fuente de vídeo en directo |

### Orden recomendado de implementación

La primera meta técnica debe ser sencilla: **detectar una persona en un vídeo y dibujar una caja alrededor de ella**. No conviene empezar por el dashboard, la base de datos o el LLM antes de comprobar que la detección funciona correctamente en el equipo.

Después se añadirá el seguimiento, la geometría de zonas y las reglas. Cuando esos eventos sean fiables, se incorporará Ollama.

## 13. Pruebas y criterios de validación

La validación se realizará con vídeos controlados que representen situaciones conocidas. Cada prueba tendrá un resultado esperado para poder comparar la salida del sistema con la realidad del vídeo.

### 13.1. Casos de prueba iniciales

| Caso | Escenario | Resultado esperado |
|---|---|---|
| P-01 | Vídeo sin personas | No se genera evento de entrada |
| P-02 | Persona pasa por zona pública | No se genera alerta de zona restringida |
| P-03 | Persona entra en zona restringida | Se genera un evento de entrada |
| P-04 | Persona permanece dentro más del umbral | Se genera un evento de permanencia |
| P-05 | Entrada durante horario permitido | Se registra la entrada sin marcarla como fuera de horario |
| P-06 | Entrada fuera de horario | El evento incluye la condición horaria |
| P-07 | Se interrumpe el vídeo | Se registra la pérdida de fuente |
| P-08 | El proveedor LLM seleccionado no está disponible (Cohere u Ollama) | El evento se guarda igualmente y se marca el fallo de análisis |
| P-09 | Respuesta del LLM con formato incorrecto | El backend rechaza o normaliza el resultado sin perder el evento original |
| P-10 | Se altera una evidencia guardada | El hash calculado deja de coincidir |

### 13.2. Métricas que se medirán

- Precisión de detección de personas en los vídeos seleccionados.
- Número de entradas reales detectadas y número de entradas omitidas.
- Falsas alertas por cada vídeo o periodo de prueba.
- Tiempo medio entre la entrada en zona y la creación del evento.
- Fotogramas procesados por segundo.
- Tiempo de respuesta del LLM.
- Porcentaje de respuestas del LLM que cumplen el esquema esperado.
- Disponibilidad del procesamiento cuando Ollama no está operativo.

Los objetivos numéricos se definirán después de obtener una primera medición de referencia. No se deben anunciar porcentajes de precisión sin un conjunto de pruebas documentado.

## 14. Estructura inicial del proyecto

Una posible organización del repositorio sería:

```text
VIGIA/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── detection/
│   │   ├── tracking/
│   │   ├── rules/
│   │   ├── llm/
│   │   │   ├── base.py
│   │   │   ├── cohere_provider.py
│   │   │   ├── ollama_provider.py
│   │   │   └── service.py
│   │   │   ├── base.py
│   │   │   ├── cohere_provider.py
│   │   │   ├── ollama_provider.py
│   │   │   └── service.py
│   │   ├── storage/
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   └── package.json
├── data/
│   ├── videos/
│   ├── evidence/
│   └── database/
├── docs/
│   ├── arquitectura.md
│   └── pruebas.md
├── .env.example
├── .gitignore
└── README.md
```

Los vídeos y las evidencias reales no deben incorporarse al repositorio Git. Se utilizarán datos de prueba y reglas de exclusión en `.gitignore`.

## 15. Riesgos y limitaciones

| Riesgo o limitación | Consecuencia posible | Mitigación prevista |
|---|---|---|
| Iluminación deficiente | Detecciones incorrectas | Probar distintos escenarios y ajustar la cámara |
| Oclusiones | Pérdida o cambio del ID temporal | Ajustar el rastreador y evitar interpretar el ID como identidad |
| Perspectiva de cámara | La posición estimada puede no coincidir con el punto de entrada | Dibujar zonas sobre la imagen real y utilizar un punto de referencia coherente |
| Falsos positivos | Alertas innecesarias | Ajustar umbrales y validar con vídeos etiquetados |
| Falsos negativos | Una entrada puede no detectarse | Probar distintos ángulos y condiciones |
| Sobrecarga de GPU/CPU | Menor tasa de fotogramas | Elegir un modelo ligero y controlar la resolución |
| LLM impreciso o proveedor no disponible | Informes incorrectos, exagerados o análisis no generado | Validar la salida, exigir revisión humana y conservar el evento original aunque falle Cohere u Ollama |
| Envío de datos a un servicio externo | Exposición de imágenes o datos de eventos | Minimizar y seudonimizar datos; probar con material autorizado y revisar las condiciones de la cuenta Cohere |
| Pérdida de conectividad | Interrupción del vídeo | Detectar desconexiones y registrar el estado de la fuente |
| Licencia del modelo | Restricciones para distribuir o reutilizar el proyecto | Revisar la licencia antes de publicar o desplegar |

### 15.1. Consideración sobre la licencia de YOLO

La licencia de Ultralytics debe revisarse antes de distribuir el proyecto. La página oficial describe el uso de AGPL-3.0 para aprendizaje, experimentación y proyectos que acepten sus condiciones de publicación, y contempla una licencia Enterprise para determinados usos privados, integrados o comerciales. La elección de YOLO no debe considerarse cerrada hasta comprobar que la licencia encaja con el modo de entrega del proyecto.

## 16. Resultado esperado

Al terminar VIGIA 1.0 se espera disponer de una aplicación local que permita:

- Cargar un vídeo y visualizar el análisis.
- Detectar personas y mantener identificadores temporales de seguimiento.
- Delimitar una zona restringida.
- Registrar entradas y permanencias mediante reglas configuradas.
- Generar evidencias asociadas a los eventos.
- Solicitar al LLM local una explicación estructurada.
- Consultar alertas, historial y estado desde un dashboard.
- Proteger el acceso y comprobar la integridad de las evidencias.

El resultado será un prototipo demostrable y documentado. No debe presentarse como un sistema de seguridad certificado ni como sustituto de la supervisión humana.

## 17. Fuentes y documentación técnica

Las siguientes fuentes se utilizarán como punto de partida para seleccionar, configurar y validar los componentes. Es necesario comprobar sus versiones y condiciones de uso cuando comience la implementación.

1. **Ultralytics — Seguimiento de objetos con YOLO.** Documentación sobre detección y seguimiento en vídeo, configuración de rastreadores y uso de ByteTrack.  
   <https://docs.ultralytics.com/es/modes/track/>

2. **Ultralytics — Licencias.** Condiciones de AGPL-3.0 y licencia Enterprise. Revisar antes de distribuir el código o utilizarlo fuera del ámbito de aprendizaje.  
   <https://www.ultralytics.com/es/license>

3. **Cohere — Modelos.** Catálogo y documentación de los modelos disponibles; comprobar identificadores, capacidades y disponibilidad en la cuenta.  
   <https://docs.cohere.com/docs/models>

4. **Cohere — API Reference.** Documentación para integrar los modelos desde el backend.  
   <https://docs.cohere.com/reference/about>

5. **Ollama — API.** Introducción a la API para integrar modelos locales y alojados. La API local se utiliza habitualmente desde `http://localhost:11434/api`.  
   <https://github.com/ollama/ollama/blob/main/docs/api/introduction.mdx>

6. **Agencia Española de Protección de Datos — Videovigilancia.** Guías, fichas e información sobre el tratamiento de imágenes mediante cámaras.  
   <https://www.aepd.es/areas-de-actuacion/videovigilancia>

7. **AEPD — Obligaciones para la instalación de videocámaras.** Información sobre finalidad, minimización, deber de informar, seguridad y análisis del tratamiento.  
   <https://www.aepd.es/preguntas-frecuentes/8-videovigilancia/FAQ-0802-que-obligaciones-se-deben-cumplir-para-la-instalacion-de-videocamaras>

---

## Estado de la propuesta

**Estado actual:** propuesta inicial preparada; arquitectura y alcance del MVP definidos a nivel funcional.  
**Siguiente hito técnico:** preparar el repositorio y los perfiles de configuración; cargar un vídeo MP4 de prueba y conseguir la primera detección de personas. En paralelo, comprobar el acceso a la API de Cohere sin incorporar imágenes reales.

> Las imágenes incluidas en este documento son ilustraciones originales creadas para explicar el concepto y la arquitectura. La interfaz representada es una maqueta y no una captura de una aplicación ya implementada.
