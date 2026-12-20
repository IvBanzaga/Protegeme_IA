# Plantilla 01 — Auditoría y remediación de código

**Flujo:** Red Team / AppSec ↔ Yellow Team  
**Finalidad:** transferir hallazgos reproducibles para corregir sus causas y verificar después la corrección de forma independiente.

## 1. Identificación del trabajo

- **Proyecto / aplicación:**
- **Componente:**
- **Lenguaje y versión:**
- **Framework y versión (si procede):**
- **Entorno de análisis:** local / laboratorio / pruebas
- **Repositorio:**
- **Rama:**
- **Commit o versión exacta:**
- **Fecha del análisis:**
- **Responsable del análisis:**

## 2. Contexto y contrato esperado

- **Función del componente:**
- **Entradas admitidas:** tipos, formatos, rangos, longitudes y estructuras.
- **Salidas esperadas:**
- **Reglas de negocio relevantes:**
- **Supuestos externos:** autenticación, middleware, ORM, WAF, proxy, reglas de red u otros controles.
- **Compatibilidad requerida:** mantener contrato / se admite cambio con plan de migración.
- **Información pendiente de confirmar:**

No se considerará ausente un control externo únicamente porque no aparezca en el fragmento analizado. Debe marcarse como pendiente de verificación.

## 3. Hallazgos de Red Team / AppSec

Repetir este bloque por cada hallazgo.

### [H-XX] Título técnico breve — CWE-XXX

- **Estado:** abierto / en remediación / pendiente de verificación / verificado / mitigado / riesgo aceptado / no reproducible.
- **Gravedad:** crítica / alta / media / baja / informativa.
- **Confianza:** confirmado / hipótesis reproducible / pendiente de verificar.
- **Componente y ubicación:** archivo, clase, función y línea si se conoce.
- **Versión afectada:** rama y commit.
- **Flujo Source → Sink:** origen de los datos, transformaciones, límites de confianza y operación sensible.
- **Evidencia:** fragmento de código o comportamiento observado.
- **Fallo observado:** descripción concreta.
- **Impacto técnico y operativo:**
- **Condiciones de explotación:** privilegios, precondiciones y limitaciones.
- **CWE:** identificador y nombre oficial; justificar la correspondencia.
- **CVE/CVSS:** solo si existe una CVE aplicable o datos suficientes para una valoración CVSS. No inventar identificadores ni puntuaciones.
- **Caso mínimo de reproducción:**

```text
[Entrada, payload, secuencia o comando. No inventar endpoints ni rutas.]
```

- **Resultado actual:**
- **Resultado seguro esperado:**
- **Limitaciones y controles externos pendientes:**

## 4. Entrega a Yellow Team

### Instrucciones de remediación

- Analizar la causa raíz, no limitarse a ocultar el síntoma.
- Priorizar correcciones estructurales y proporcionadas.
- Mantener contratos existentes cuando sea posible.
- Separar validación sintáctica, validación semántica y autorización.
- Analizar el recorrido Source → Sink y aplicar el tratamiento adecuado al contexto de uso.
- Aplicar Secure Defaults y defensa en profundidad.
- Identificar controles que no puedan resolverse exclusivamente desde el código.
- Conservar los casos originales para la verificación posterior.

### Resultado de Yellow Team

- **Commit o versión corregida:**
- **Archivos modificados:**
- **Hallazgos abordados:** H-XX.
- **Causa raíz corregida:**
- **Cambios de contrato:** ninguno / descripción y plan de migración.
- **Riesgos pendientes o aceptados:**
- **Pruebas diseñadas:**
- **Pruebas ejecutadas y evidencias:**
- **Código o referencia al cambio:**

## 5. Verificación independiente de AppSec

Para evitar sesgos, entregar al auditor el contexto, el contrato esperado, los casos de reproducción originales y el código corregido. No incluir la explicación de la solución salvo que sea necesaria para reproducir el entorno.

Por cada hallazgo:

- **H-XX:**
- **Prueba original repetida:** sí / no.
- **Variantes adicionales probadas:**
- **Resultado:** superada / fallida / no concluyente.
- **Regresiones detectadas:**
- **Evidencia:** salida, registro, captura o referencia al test.
- **Versión exacta verificada:**
- **Conclusión:** verificado / requiere corrección adicional / no reproducible / riesgo aceptado.

## 6. Criterio de transferencia

El hallazgo no se considera verificado por la mera existencia de código corregido. Se requiere evidencia de repetición de la prueba original y de las comprobaciones adicionales pertinentes.

**Estado de salida:** listo para transferencia a Blue Team / pendiente de corrección / pendiente de verificación / riesgo residual documentado.
