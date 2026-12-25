# 📋 Instrucciones de configuración de OpenCode — Proyecto CiberSeguridad

> **Fecha:** 12/12/2026
> **Estado:** ✅ Verificado y funcionando (45 modelos disponibles, inferencia probada)
> **Versión de OpenCode:** 2.5.1 (Windows)

---

## 1. Resumen

Este proyecto usa un **provider propio (LiteLLM)** apuntando a un servidor de modelos remoto, con **45 modelos** disponibles. La configuración vive **dentro del proyecto**, por lo que funciona en cualquier ordenador donde se clone.

| Archivo | ¿Qué hace? |
|---|---|
| `.opencode\opencode.json` | Configuración del proyecto (provider + modelo por defecto) |
| `.secrets\courseops-key` | Contraseña de acceso al servidor de modelos |

---

## 2. ¿Dónde guarda OpenCode la configuración?

| Ámbito | Ruta | Descripción |
|---|---|---|
| **Global** (todo el PC) | `C:\Users\<usuario>\.config\opencode\opencode.json` | Permisos, agentes, MCP, proveedores generales |
| **Proyecto** (esta carpeta) | `...\CiberSeguridad\.opencode\opencode.json` | Configuración específica de este proyecto |
| **Sistema** (Windows) | `%ProgramData%\opencode\opencode.json` | Configuración administrada (no usada aquí) |
| **CLI / TUI** | `C:\Users\<usuario>\.config\opencode\cli.json` | Preferencias de la terminal (no es `opencode.json`) |

**Precedencia (de menor a mayor peso):**
global → `opencode.json` del proyecto → `.opencode/opencode.json` del proyecto → sistema → gestionado

---

## 3. Estructura de archivos en el proyecto

```
CiberSeguridad\
├── .opencode\
│   └── opencode.json        ← ⭐ Configuración del proyecto
├── .secrets\
│   └── courseops-key        ← 🔑 Contraseña del servidor
├── Opencode\
│   ├── opencode.json        ← ⚠️ ARCHIVO ANTIGUO (obsoleto, ver sección 8)
│   └── INSTRUCCIONES.md     ← Este archivo
└── ...
```

> ⚠️ La carpeta debe llamarse **`.opencode`** exactamente (con punto, en minúscula). `Opencode`, `OpenCode` o `.openCode` **no** los reconoce OpenCode.

---

## 4. Contenido de la configuración

Archivo: `.opencode\opencode.json`

```json
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": {
    "litellm": true
  },
  "providers": {
    "litellm": {
      "settings": {
        "baseURL": "https://vps-62a2ebc6.vps.ovh.net/ia/v1",
        "apiKey": "{file:../.secrets/courseops-key}"
      }
    }
  },
  "model": "litellm/qwen3-coder-480b"
}
```

### Explicación línea por línea

| Línea | Significado en lenguaje llano |
|---|---|
| `"experimental": { "litellm": true }` | **Interruptor obligatorio** (ver sección 7). Sin él, no aparece ningún modelo. |
| `"providers": { "litellm": { ... } }` | Define el proveedor: cómo conectar al servidor. |
| `"baseURL": "https://.../ia/v1"` | Dirección del servidor de modelos. |
| `"apiKey": "{file:../.secrets/courseops-key}"` | Lee la contraseña desde el archivo indicado. La ruta `../` significa *"sube una carpeta hasta la raíz del proyecto y busca ahí"*. |
| `"model": "litellm/qwen3-coder-480b"` | Modelo por defecto al abrir el proyecto. |

### Sobre la ruta relativa

`{file:../.secrets/courseops-key}` es **relativa al archivo de configuración** (que está en `.opencode\`). Por eso funciona aunque se mueva o clonen el proyecto en otro ordenador.

---

## 5. La contraseña

- **Ubicación:** `.secrets\courseops-key` (dentro del proyecto)
- **Contenido:** la API key del servidor LiteLLM (sin salto de línea final)
- **No** está en la carpeta de usuario; se eliminó la copia anterior (`~/.secrets/`)

> 🔒 **Aviso:** si este repositorio llegara a ser público, habría que **rotar la contraseña** en el servidor.

---

## 6. Cómo comprobar los modelos

### Opción A — Dentro de la aplicación (la más fácil)

```
/models
```

Bajar hasta la sección **litellm** → aparecen los 45 modelos.

### Opción B — Desde una ventana de terminal (cmd)

```cmd
cd C:\Users\Iván Bazaga\Desktop\ACELERADORA\CiberSeguridad
opencode models | findstr litellm
```

**Resultado esperado:** 45 líneas que empiezan por `litellm/`.

### Opción C — PowerShell (con conteo)

```powershell
(opencode models | Select-String litellm).Count
```

**Resultado esperado:** `45`

### Cambiar el modelo activo

Escribir `/models` en la aplicación. **La sesión abierta no cambia sola**: hay que seleccionarlo o abrir una sesión nueva.

---

## 7. Cómo funciona el mecanismo `.opencode`

1. OpenCode abre en la carpeta actual y **mira hacia arriba** hasta la raíz del disco.
2. Busca `opencode.json` y `.opencode/opencode.json` en cada carpeta.
3. Los **fusiona en capas** (lo último tiene más peso).

En este proyecto fusiona:

| Orden | Archivo | Aporta |
|---|---|---|
| 1 | Config interna de OpenCode | proveedor `opencode` |
| 2 | `~/.config/opencode/opencode.json` (global) | permisos, agentes, MCP, github-copilot, google… |
| 3 | `.opencode/opencode.json` (proyecto) | **litellm, modelo por defecto, interruptor experimental** |
| 4 | Carpetas especiales | agents, commands, skills, plugins |

> El archivo del proyecto **añade** encima del global; **no borra** lo que hay debajo.

### Consecuencias prácticas

| Situación | ¿Funciona? |
|---|---|
| OpenCode dentro de `...\CiberSeguridad` | ✅ Sí |
| OpenCode en otra carpeta | ❌ No (ese sitio no tiene `.opencode`) |
| Borrar la carpeta `.opencode` | ❌ Desaparecen los modelos |
| Clonar el proyecto en otro PC | ✅ Sí, todo está dentro del proyecto |

---

## 8. ⚠️ Pendiente: archivo antiguo

`Opencode\opencode.json` es el archivo **original, en formato antiguo (V1)** y **ya no se usa**. OpenCode lo ignora porque está en una subcarpeta normal.

**Problema:** lleva la contraseña escrita a lo bruto dentro.

**Acción recomendada:** borrarlo. (Pendiente de decisión del amo.)

---

## 9. Hallazgos técnicos importantes (no documentados oficialmente)

1. **`experimental.litellm` es obligatorio en OpenCode 2.5.1.** Sin él, el provider queda con `package: ""` y **0 modelos**. Verificado con control: sin el flag → 0 modelos; con el flag → 45 modelos.

2. **No hace falta reiniciar OpenCode** para recargar la configuración. Basta con:
   ```
   POST /api/location/reload
   ```
   Los cambios en `.opencode\opencode.json` se recargan en caliente al guardar.

3. **El provider nativo LiteLLM descubre los modelos automáticamente** desde `/model/info`, con límites, capacidades y costes. No hace falta listarlos a mano.

---

## 10. Comandos útiles

| Comando | Para qué sirve |
|---|---|
| `opencode models` | Lista todos los modelos disponibles |
| `opencode run --model litellm/qwen3-coder-480b "hola"` | Prueba rápida de inferencia |
| `opencode api get /api/config?location[directory]=<ruta>` | Ver qué archivos de config está leyendo OpenCode |
| `opencode api get /api/model?location[directory]=<ruta>` | Ver todos los modelos cargados |
| `opencode service status` | Estado del servicio de OpenCode |

---

## 11. Solución de problemas

| Problema | Causa probable | Solución |
|---|---|---|
| No aparecen los modelos `litellm` | Falta `experimental.litellm: true` | Añadirlo al `.opencode\opencode.json` y guardar |
| Error de autenticación / 401 | Contraseña incorrecta o archivo `.secrets\courseops-key` ausente | Comprobar que el archivo existe y tiene la clave correcta |
| El modelo no aparece al cambiar | El modelo se cargó pero no se refrescó | Ejecutar `POST /api/location/reload` o abrir sesión nueva |
| No encuentra la configuración | Carpeta mal nombrada (`Opencode` en vez de `.opencode`) | Renombrar a `.opencode` |

---

*Documento generado automáticamente durante la configuración del 12/12/2026.*
