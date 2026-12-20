# Configuración de OpenCode en un proyecto con los proveedores LiteLLM 

Esta configuración permite utilizar OpenCode con el proveedor LiteLLM desde un proyecto concreto.

## 1. Carpetas del proyecto

En la raíz del proyecto se crean las carpetas `.opencode` y `.secrets`.

![Carpetas .opencode y .secrets en el proyecto](imagenes/estructura-carpetas.webp)

- `.opencode`: contiene la configuración de OpenCode.
- `.secrets`: contiene la clave de acceso al servidor LiteLLM.

Los nombres deben escribirse exactamente así, incluyendo el punto inicial.

## 2. Archivos necesarios

Dentro de `.opencode` se crea `opencode.json`. Dentro de `.secrets` se crea `courseops-key`.

![Archivos opencode.json y courseops-key](imagenes/archivos-configuracion.webp)

La estructura resultante es:

```text
CiberSeguridad/
├── .opencode/
│   └── opencode.json
└── .secrets/
    └── courseops-key
```

## 3. Archivo `.opencode/opencode.json`

Crear `opencode.json` dentro de `.opencode` con este contenido:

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

La configuración activa el soporte de LiteLLM, indica la dirección del servidor, establece la ruta del archivo con la clave y selecciona el modelo predeterminado.

La ruta `../.secrets/courseops-key` parte de `.opencode`, sube a la raíz del proyecto y entra en `.secrets`.

## 4. Archivo `.secrets/courseops-key`

Crear el archivo `courseops-key` dentro de `.secrets`. Su contenido debe ser únicamente la clave de acceso proporcionada para el servidor LiteLLM, sin comillas ni texto adicional.

En ejemplos y capturas se puede utilizar una clave ficticia. Para conectar con el servidor debe utilizarse una clave válida.

## 5. Comprobación

Abre una terminal en la raíz del proyecto y ejecuta:

```powershell
opencode models
```

Comprueba que aparecen los modelos del proveedor `litellm`.

Para probar el modelo configurado:

```powershell
opencode run --model litellm/qwen3-coder-480b "hola"
```

Si no aparecen los modelos, comprueba que las carpetas y los archivos tienen los nombres y ubicaciones indicados, y que la clave es válida.
