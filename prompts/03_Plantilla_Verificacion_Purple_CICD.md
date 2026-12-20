# Plantilla 03 — Verificación continua y automatización Purple Team

**Flujo:** Red Team / AppSec + Yellow Team + Blue Team → Purple Team  
**Finalidad:** convertir hallazgos y controles en pruebas reproducibles que verifiquen la eficacia de las defensas y prevengan regresiones.

## 1. Identificación del entorno de pruebas

- **Proyecto / aplicación:**
- **Repositorio:**
- **Rama y commit del código:**
- **Versión de configuración operativa:**
- **Lenguaje y versión:**
- **Framework de pruebas:**
- **CI/CD:** GitHub Actions / GitLab CI / otro.
- **Entorno:** local / contenedor efímero / laboratorio aislado.
- **Dependencias externas simuladas:**
- **Responsable y fecha:**

No ejecutar pruebas destructivas, de carga o de explotación contra producción. Utilizar datos sintéticos y credenciales de prueba.

## 2. Material recibido

- **Hallazgos originales:** H-XX.
- **Clasificación CWE:**
- **Casos de reproducción originales:**
- **Correcciones Yellow Team:** commit, archivos y resumen técnico.
- **Verificación independiente AppSec:** resultados y evidencias.
- **Controles Blue Team:** configuración, capa, estado y evidencia.
- **Riesgos residuales:**
- **Artefactos recibidos:** código, configuración, fixtures, logs de prueba y documentación.

Si falta código, configuración o evidencia necesaria, registrar la limitación. No inferir que un control existe.

## 3. Matriz de correspondencia ataque-defensa

| Hallazgo | CWE | Vector hostil | Corrección Yellow | Control Blue | Capa a verificar |
|---|---|---|---|---|---|
| H-XX | CWE-XXX | [Caso] | [Cambio] | [Control] | Código / integración |

## 4. Especificación de cada prueba

Repetir por cada caso.

### [TEST-XX] — asociado a [H-XX]

- **Objetivo de seguridad:**
- **CWE asociado:**
- **Nivel:** 1 — código / 2 — integración y resiliencia.
- **Control que se verifica:**
- **Precondiciones:**
- **Datos sintéticos / fixture:**
- **Vector o secuencia de prueba:**
- **Comando de ejecución:**
- **Aserciones de seguridad:**
- **Resultado seguro esperado:**
- **Evidencia que debe capturarse:**
- **Limpieza y restauración del estado:**

### Requisitos de calidad

- Aislar IP simulada, token, sesión, caché y cuotas cuando puedan afectar al resultado.
- Evitar que el rate limiting de un caso contamine los siguientes.
- Capturar logs mediante logger de prueba o salida del entorno.
- Verificar que se genera el evento esperado y que no contiene secretos ni caracteres de control sin sanitizar.
- Comprobar que no hay excepciones no gestionadas, corrupción, fugas o estados inconsistentes.
- No considerar un HTTP 500, una caída o un timeout inesperado como bloqueo satisfactorio.
- Usar datos sintéticos y limpieza reproducible.

## 5. Niveles de ejecución

**Nivel 1 — pruebas rápidas de código**

Pruebas unitarias y de contrato sobre validación, autorización, integridad, codificación contextual y gestión de errores. Ejecutar en cada commit o pull request.

**Nivel 2 — integración y resiliencia**

Pruebas en entorno aislado sobre límites de tamaño, rate limiting, timeouts, concurrencia, cabeceras, telemetría, dependencias y recuperación. Ejecutar antes del despliegue.

## 6. Resultados y diagnóstico

Cada prueba debe quedar en uno de estos estados:

- **Diseñada:** especificación y aserciones definidas; no implica ejecución.
- **Ejecutada:** existe evidencia de que se lanzó.
- **Verificada:** las aserciones se ejecutaron y el resultado esperado está respaldado por evidencia.
- **Fallida:** el control no se comportó como se esperaba o la vulnerabilidad se reprodujo.
- **Inconclusa:** no se pudo determinar el resultado por una dependencia o limitación.
- **Error de infraestructura:** fallo del entorno de prueba, separado del resultado de seguridad.

| TEST | H asociado | Estado | Resultado | Evidencia | Commit probado |
|---|---|---|---|---|---|
| TEST-XX | H-XX | diseñada / ejecutada / verificada / fallida / inconclusa | | | |

## 7. Integración CI/CD

- **Comando de pruebas Nivel 1:**
- **Comando de pruebas Nivel 2:**
- **Workflow / pipeline:**
- **Artefactos de resultados:**
- **Formato JUnit XML:** sí / no / no compatible.
- **Regla de bloqueo:** las pruebas obligatorias fallidas impiden integrar o desplegar según la política definida.
- **Gestión de errores de infraestructura:** marcar como fallo o inconcluso; nunca como éxito.
- **Política de reintentos:** justificarla y evitar que oculte fallos intermitentes.

La batería solo devuelve código de salida `0` cuando todas las pruebas obligatorias han superado sus aserciones. Los fallos de seguridad, errores no controlados y pruebas inconclusas no deben convertirse en éxito.

## 8. Fiabilidad y cobertura

- Diferenciar cobertura de código de cobertura de controles y escenarios.
- Identificar hallazgos sin pruebas automatizadas.
- Evaluar pruebas inestables o dependientes del orden.
- Utilizar pruebas de mutación cuando aporten valor para comprobar que una prueba detecta la desactivación del control.
- Conservar las pruebas históricas; documentar cambios cuando se modifique justificadamente el contrato.
- Documentar controles que requieran verificación manual.

## 9. Entrega Purple Team

- **Pruebas creadas:**
- **Archivos y rutas:**
- **Comandos de ejecución:**
- **Workflow o pipeline:**
- **Informes generados:**
- **Matriz H-XX → CWE → corrección/control → TEST-XX:**
- **Resultados realmente ejecutados:**
- **Cobertura pendiente:**
- **Limitaciones y riesgos residuales:**
- **Estado global:** diseñado / ejecutado parcialmente / verificado según alcance / bloqueado por fallos / inconcluso.

La automatización verifica escenarios conocidos; no demuestra la ausencia de vulnerabilidades desconocidas.
