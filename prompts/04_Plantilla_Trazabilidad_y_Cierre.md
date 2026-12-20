# Plantilla 04 — Trazabilidad y cierre del ciclo de seguridad

**Finalidad:** mantener un registro único de hallazgos, correcciones, controles, pruebas y decisiones de riesgo desde su detección hasta su cierre.

## 1. Identificación del proyecto

- **Proyecto / aplicación:**
- **Repositorio:**
- **Rama principal:**
- **Versión / release:**
- **Responsable de coordinación:**
- **Fecha de actualización:**

## 2. Registro maestro de hallazgos

| ID | CWE | Hallazgo | Severidad | Versión afectada | Estado |
|---|---|---|---|---|---|
| H-XX | CWE-XXX | [Título] | [Nivel] | [Commit] | [Estado] |

## 3. Matriz de trazabilidad

| Hallazgo | Evidencia Red Team | Corrección Yellow | Verificación AppSec | Control Blue | Prueba Purple | Estado final |
|---|---|---|---|---|---|---|
| H-XX | [Ref./resultado] | [Commit] | [Resultado] | [Control/evidencia] | TEST-XX | [Estado] |

La relación de trazabilidad debe conservarse de forma explícita:

**[H-XX] → CWE → Corrección Yellow → Verificación AppSec → Control Blue → [TEST-XX]**

No todos los hallazgos requieren necesariamente un control de infraestructura o una prueba de integración. Cuando una etapa no aplique, indicar el motivo en lugar de dejar una ambigüedad.

## 4. Estados permitidos

- **Abierto:** hallazgo identificado y pendiente de tratamiento.
- **En remediación:** Yellow Team está trabajando en la corrección.
- **Pendiente de verificación:** existe una corrección declarada, pero AppSec no la ha validado.
- **Verificado:** las pruebas pertinentes confirman la corrección en una versión identificada.
- **Mitigado:** existen controles compensatorios, pero la causa original permanece.
- **Riesgo aceptado:** decisión formal, con responsable, justificación y fecha de revisión.
- **No reproducible:** no se ha reproducido con las condiciones disponibles; no equivale automáticamente a corregido.
- **Inconcluso:** no hay evidencia suficiente para determinar el resultado.

## 5. Criterios de cierre

Antes de cerrar un hallazgo, comprobar:

- [ ] Existe evidencia suficiente de la identificación y del comportamiento inicial.
- [ ] La versión afectada está identificada.
- [ ] La corrección está vinculada a un commit o versión.
- [ ] AppSec ha repetido los casos originales y documentado el resultado.
- [ ] Se han registrado regresiones o variantes relevantes.
- [ ] Los controles Blue aplicables tienen evidencia de implementación y verificación.
- [ ] Las pruebas Purple aplicables tienen identificador, resultado y evidencia.
- [ ] Los riesgos residuales tienen responsable y tratamiento.
- [ ] La decisión de aceptación de riesgo, si existe, está autorizada y fechada.

Un hallazgo no se cierra únicamente porque se haya modificado el código, porque un test esté escrito o porque exista una configuración.

## 6. Registro de pruebas

| TEST | H asociado | Nivel | Commit probado | Estado | Evidencia / informe |
|---|---|---|---|---|---|
| TEST-XX | H-XX | 1 / 2 | [Commit] | diseñada / ejecutada / verificada / fallida / inconclusa | [Ruta o referencia] |

## 7. Riesgos aceptados y excepciones

Por cada excepción:

- **ID del riesgo:**
- **Hallazgo asociado:**
- **Descripción:**
- **Justificación de aceptación:**
- **Impacto residual:**
- **Medidas compensatorias:**
- **Responsable que acepta:**
- **Fecha de aprobación:**
- **Fecha de revisión o caducidad:**

## 8. Resumen de cierre

- **Hallazgos abiertos:**
- **En remediación:**
- **Pendientes de verificación:**
- **Verificados:**
- **Mitigados:**
- **Riesgos aceptados:**
- **No reproducibles / inconclusos:**
- **Pruebas obligatorias fallidas:**
- **Limitaciones conocidas:**
- **Decisión:** ciclo abierto / cierre parcial / cierre según alcance documentado.

## 9. Historial de cambios

| Fecha | Elemento | Cambio | Responsable | Evidencia |
|---|---|---|---|---|
| | | | | |
