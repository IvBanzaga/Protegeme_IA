# Guía operativa — Ciclo de seguridad de RUEDA DE COLORES

## 1. Propósito

RUEDA DE COLORES organiza el trabajo de seguridad en cuatro proyectos especializados e independientes. Cada proyecto conserva sus responsabilidades; los resultados se conectan mediante plantillas y una trazabilidad común.

## 2. Responsabilidades

| Equipo | Responsabilidad | Entrega principal |
|---|---|---|
| 🔴 Red Team / AppSec | Buscar, reproducir y documentar debilidades desde una perspectiva adversarial. | Hallazgos H-XX, CWE y casos reproducibles. |
| 🟡 Yellow Team | Corregir causas raíz mediante diseño y desarrollo seguro. | Código corregido, cambios identificados y pruebas. |
| 🔵 Blue Team | Proteger el entorno de ejecución, contener abusos y establecer telemetría y recuperación. | Configuración, controles operativos y evidencias. |
| 🟣 Purple Team | Automatizar escenarios adversariales y verificar controles y regresiones. | Pruebas TEST-XX, informes y pipeline. |

## 3. Flujo estándar

### Fase 1 — Construcción segura

Yellow Team analiza requisitos, contratos y arquitectura; define validaciones y límites de confianza, implementa la solución y crea pruebas iniciales.

### Fase 2 — Auditoría adversarial

Red Team / AppSec recibe el código, los contratos esperados y los supuestos externos. Busca debilidades, documenta evidencia, asigna CWE cuando corresponda y proporciona casos mínimos reproducibles.

No recibe las justificaciones defensivas de Yellow Team durante una reauditoría a ciegas.

### Fase 3 — Remediación y verificación independiente

Yellow Team corrige las causas raíz y conserva los casos originales. AppSec vuelve a probar la versión corregida sin depender de las explicaciones de implementación.

Si la prueba falla, se devuelve a remediación. Si el resultado es inconcluso, no se declara verificado.

### Fase 4 — Despliegue y protección operativa

Blue Team recibe el código validado y la configuración real del entorno. Implementa o revisa límites de recursos, permisos, secretos, telemetría, alertas, copias y recuperación.

Los controles se clasifican como recomendados, implementados, ejecutados o verificados. Una configuración presente no demuestra por sí sola su eficacia.

### Fase 5 — Verificación continua

Purple Team recibe hallazgos, correcciones y controles operativos. Convierte los escenarios pertinentes en pruebas automatizadas, separando pruebas rápidas de código y pruebas de integración.

Los fallos de seguridad obligatorios bloquean la integración según la política del pipeline. Los errores de infraestructura y las pruebas inconclusas nunca se presentan como éxito.

## 4. Ciclo inverso ante incidentes

1. **Blue Team:** analiza señales y evidencias, contiene el impacto con autorización y conserva la información necesaria.
2. **Red Team / AppSec:** transforma la secuencia observada en un caso reproducible y analiza la debilidad subyacente.
3. **Yellow Team:** corrige la causa raíz en el código.
4. **Purple Team:** incorpora el escenario como prueba de regresión y verifica los controles aplicables.

La contención no debe destruir evidencias ni interrumpir servicios sin valorar el impacto y contar con la autorización correspondiente.

## 5. Trazabilidad común

Usar identificadores estables:

- **H-XX:** hallazgo de seguridad.
- **CWE-XXX:** clasificación de la debilidad, cuando corresponda.
- **R-XX:** riesgo residual o control delegado.
- **TEST-XX:** prueba automatizada vinculada al hallazgo.

Relación recomendada:

**H-XX → CWE → corrección Yellow → verificación AppSec → control Blue → TEST-XX**

Cada resultado debe asociarse a una versión o commit identificable.

## 6. Reglas de coordinación

- No mezclar responsabilidades ni pedir a un equipo que sustituya el trabajo especializado de otro.
- No inventar configuraciones, resultados, evidencias, rutas o salidas de comandos.
- Si falta información, marcarla como desconocida o pendiente de verificar.
- Distinguir pruebas diseñadas, ejecutadas y verificadas.
- No interpretar un HTTP 500, una caída o un error de infraestructura como una defensa eficaz.
- No compartir secretos ni datos personales en plantillas, pruebas o informes.
- Realizar pruebas ofensivas y de carga solo en entornos autorizados y aislados.
- No ejecutar cambios sensibles en producción sin autorización expresa.
- Documentar limitaciones, falsos negativos posibles y riesgos residuales.

## 7. Documentos operativos

1. **Plantilla 01 — Auditoría y remediación:** Red Team / AppSec ↔ Yellow Team.
2. **Plantilla 02 — Despliegue, hardening y telemetría:** Yellow Team / AppSec → Blue Team.
3. **Plantilla 03 — Verificación continua:** AppSec + Yellow + Blue → Purple Team.
4. **Plantilla 04 — Trazabilidad y cierre:** registro transversal del ciclo.

Las instrucciones individuales de cada equipo siguen siendo la referencia para su especialidad. Esta guía coordina el proceso, pero no las sustituye.
