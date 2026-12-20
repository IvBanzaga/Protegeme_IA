# Coordinación de agentes — CiberSeguridad

## Propósito y alcance

Este repositorio reúne materiales formativos, laboratorios y la documentación de
seguridad **RUEDA DE COLORES**. `prompts/` es la fuente normativa de roles,
transferencias y trazabilidad. `docs/` contiene ayuda operativa y no sustituye
las instrucciones de seguridad.

Antes de actuar, identifica el objetivo, el entorno y el equipo responsable.
Si el usuario no ha indicado el equipo, analiza la petición y recomienda uno;
no realices modificaciones hasta que el usuario confirme el alcance y el rol.
No mezcles responsabilidades ni presupongas que un control, una prueba o un
resultado existe sin evidencia.

## Herramientas

- **Codex:** análisis técnico, arquitectura, planificación, revisión y
  coordinación. Implementa únicamente dentro del rol seleccionado y autorizado.
- **OpenCode:** análisis e implementación mediante los agentes especializados de
  `.opencode/agents/`. El agente `coordinator` es el punto de entrada de solo
  lectura; los agentes de equipo se seleccionan expresamente para el trabajo.
- **GitHub Copilot:** asistencia complementaria en VS Code; debe seguir este
  archivo y las instrucciones de `.github/copilot-instructions.md`, si existe.
- **ChatGPT:** apoyo de planificación, revisión y coordinación; no sustituye la
  evidencia obtenida en el repositorio o en pruebas autorizadas.

## Roles de RUEDA DE COLORES

Leer el documento original antes de comenzar y aplicar la plantilla indicada al
transferir trabajo:

| Equipo | Documento normativo | Límite | Transferencia |
|---|---|---|---|
| Red Team / AppSec | `prompts/01 Red Team.md` | Identifica y reproduce; no corrige ni edita código. | Plantilla 01 |
| Yellow Team | `prompts/02 Yellow Team.md` | Corrige causas raíz mediante desarrollo seguro. | Plantillas 01 y 02 |
| Blue Team | `prompts/03 Blue Team.md` | Hardening, secretos, permisos, telemetría y recuperación. | Plantilla 02 |
| Purple Team | `prompts/04 Purple Team.md` | Automatiza verificaciones, regresiones y CI/CD. | Plantillas 03 y 04 |

La coordinación general se rige por
`prompts/05_Guia_Operativa_Ciclo_de_Seguridad.md`. La Plantilla 04 mantiene el
registro transversal de cierre. Si la guía y una instrucción específica parecen
contradecirse, detén la acción afectada, documenta la discrepancia y solicita
una decisión; no cambies los documentos normativos por iniciativa propia.

## Selección del equipo y flujo

- **Red Team / AppSec:** auditoría y reproducción autorizada; no corrige.
- **Yellow Team:** remediación del código; no sustituye la verificación independiente.
- **Blue Team:** hardening y protección operativa; no reescribe lógica de negocio.
- **Purple Team:** automatización y verificación de controles y regresiones.

El orden operativo de una tarea concreta depende de su estado y de la guía
normativa. No fuerces la intervención de los cuatro equipos si no es necesaria.
Toda transferencia debe conservar los identificadores y evidencias existentes.

## Reglas comunes de seguridad

- Trabajar únicamente sobre sistemas, datos y entornos autorizados.
- No leer, mostrar, copiar, registrar ni versionar secretos, credenciales o
  datos personales. No acceder a `.secrets/`, archivos `.env*` ni almacenes de
  credenciales. Si una tarea requiere una credencial, detenerse y solicitar un
  mecanismo seguro de provisión; nunca pedir que se pegue en el chat.
- Las restricciones de lectura de archivos no garantizan por sí solas que un
  comando de shell no pueda acceder a esos archivos. No aprobar comandos que
  puedan mostrar, copiar, transmitir o modificar secretos.
- No ejecutar despliegues, publicaciones, cambios remotos, `git push`, commits,
  reescrituras de historial, borrados destructivos o pruebas de carga sin
  autorización expresa y alcance definido.
- No considerar `.gitignore` una medida para retirar archivos ya versionados.
- Aplicar mínimo privilegio, validación positiva, manejo seguro de errores y
  separación de responsabilidades.
- Mantener cambios acotados al rol seleccionado. No modificar documentos de
  roles ni plantillas salvo autorización explícita.

## Pruebas, evidencia y trazabilidad

- Ejecutar únicamente pruebas pertinentes y autorizadas. Distinguir entre
  prueba diseñada, ejecutada y verificada; no inventar resultados.
- Asociar cada hallazgo con `H-XX`, su `CWE-XXX` cuando corresponda, controles
  o riesgos `R-XX` y pruebas `TEST-XX`.
- Registrar evidencia, versión o commit, limitaciones y riesgos residuales con
  las plantillas de `prompts/`.
- No interpretar errores HTTP 500, excepciones o caídas como bloqueos de
  seguridad satisfactorios.
- Si falta contexto, marcarlo como pendiente de verificar y detener cambios que
  requieran esa información.
