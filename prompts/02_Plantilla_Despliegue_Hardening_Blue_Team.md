# Plantilla 02 — Despliegue, hardening y telemetría

**Flujo:** Yellow Team / AppSec → Blue Team  
**Finalidad:** proporcionar el contexto operativo necesario para proteger el entorno donde se ejecutará el código validado.

## 1. Identificación y versión

- **Proyecto / aplicación:**
- **Repositorio:**
- **Rama y commit exactos:**
- **Versión de la aplicación:**
- **Entorno:** desarrollo / pruebas / preproducción / producción.
- **Responsable de entrega:**
- **Fecha:**

## 2. Arquitectura y exposición

- **Infraestructura y sistema operativo:**
- **Servidor web / proxy inverso:**
- **Contenedores u orquestador:**
- **Exposición de red:** pública / privada / VPN / otra.
- **Terminación TLS:**
- **Usuario y privilegios de ejecución:**
- **Servicios y puertos expuestos:**
- **Dependencias:** base de datos, colas, almacenamiento, APIs y servicios externos.
- **Diagrama o descripción del flujo:**

## 3. Controles externos y riesgos residuales

| ID | Riesgo o control requerido | Capa responsable | Estado | Evidencia / referencia |
|---|---|---|---|---|
| R-XX | [Descripción] | [Aplicación / proxy / SO / proveedor] | pendiente / implementado / verificado | [Ruta, configuración o prueba] |

Registrar por separado los controles:
- **Verificados:** existe evidencia de su aplicación y eficacia.
- **Implementados, pendientes de verificar:** están configurados, pero no se ha probado su efecto.
- **Asumidos:** se presupone que existen; no hay evidencia.
- **Pendientes:** todavía no están implementados.

## 4. Límites operativos requeridos

| Control | Valor y unidad | Capa donde se aplica | Evidencia / prueba |
|---|---|---|---|
| Tamaño máximo de petición | | | |
| Tamaño máximo de subida | | | |
| Timeout de conexión / lectura / ejecución | | | |
| Concurrencia máxima | | | |
| Límites de CPU y memoria | | | |
| Frecuencia máxima de solicitudes | | | |
| Cuotas / almacenamiento | | | |

**Operaciones costosas o sensibles:** generación de archivos, consultas pesadas, procesamiento de imágenes, importaciones, correo u otras.

## 5. Secretos y datos sensibles

- **Tipos de credenciales requeridas:** no incluir valores reales.
- **Mecanismo de inyección:** variables de entorno / gestor de secretos / almacén del sistema.
- **Responsable de custodia:**
- **Política de rotación:**
- **Datos que nunca deben registrarse:** contraseñas, tokens, claves, cabeceras de autorización y datos personales innecesarios.
- **Rutas con permisos de escritura:**
- **Procedimiento ante exposición:** preservar evidencia, evaluar alcance, revocar/rotar con autorización y auditar accesos.

No copiar secretos, tokens ni credenciales en esta plantilla, informes, tickets o repositorios.

## 6. Telemetría y detección

| Evento / métrica | Fuente | Condición de generación | Destino | Alerta requerida |
|---|---|---|---|---|
| Fallos de autenticación | | | | |
| Rechazos de autorización | | | | |
| Rechazos de validación crítica | | | | |
| Abuso de recursos | | | | |
| Errores de servicios críticos | | | | |

- **Stack de logs y monitorización:**
- **Formato y campos de correlación:**
- **Retención y almacenamiento:**
- **Control de acceso e integridad:**
- **Sanitización de datos controlados por usuarios:** prevención de Log Forging (CWE-117).
- **Protección frente a saturación de logs:** límites, muestreo y rotación.
- **Alertas:** umbral, destinatario y actuación esperada.

## 7. Continuidad y recuperación

- **Sistema de copias:**
- **Ubicación y aislamiento:**
- **Cifrado y permisos:**
- **Frecuencia y retención:**
- **Última restauración probada:** fecha y resultado.
- **RTO:** tiempo objetivo de recuperación.
- **RPO:** pérdida máxima de datos expresada en tiempo.
- **Dependencias críticas:**
- **Procedimiento de recuperación:**

## 8. Entrega de Blue Team: evidencia por control

Completar por cada control relevante.

- **Control:**
- **Riesgo que reduce:**
- **Archivo / recurso y parámetro:**
- **Estado:** recomendado / implementado / ejecutado / verificado.
- **Prueba realizada:**
- **Resultado y evidencia:**
- **Impacto operativo:**
- **Riesgo residual:**

## 9. Estado de salida

- **Controles implementados:**
- **Controles verificados:**
- **Controles pendientes:**
- **Configuraciones modificadas:**
- **Pruebas de hardening y resiliencia:**
- **Eventos y alertas verificados:**
- **Riesgos residuales y responsables:**
- **Estado:** pendiente / preparado para preproducción / validado en preproducción / desplegado con autorización.

No declarar verificado un control por el mero hecho de que exista una directiva o configuración. Debe aportarse evidencia de su efecto.
