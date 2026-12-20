# Configuración de OpenCode en proyectos con LiteLLM

> **Fecha de revisión:** 13/12/2026  
> **Versión comprobada:** OpenCode 2.5.1 (Windows)  
> **Estado de la configuración de referencia:** 45 modelos disponibles e inferencia probada.

## 1. Configuración dentro del proyecto

OpenCode permite guardar una configuración específica para cada proyecto. Para utilizar LiteLLM, la estructura necesaria es:

```text
proyecto/
├── .opencode/
│   └── opencode.json
└── .secrets/
    └── litellm-api-key
```

- `.opencode/`: contiene la configuración de OpenCode para ese proyecto.
- `.secrets/`: contiene la clave de acceso al servidor LiteLLM.

La carpeta debe llamarse exactamente `.opencode`, con el punto inicial y en minúsculas.

## 2. Ubicaciones de configuración

OpenCode puede utilizar archivos de configuración de distintos ámbitos:

| Ámbito | Ruta en Windows | Función |
|---|---|---|
| Global | `%USERPROFILE%\.config\opencode\opencode.json` | Configuración general del usuario. |
| Proyecto | `proyecto\opencode.json` | Configuración en la raíz del proyecto. |
| Proyecto | `proyecto\.opencode\opencode.json` | Configuración específica del proyecto. |
| Sistema | `%ProgramData%\opencode\opencode.json` | Configuración administrada del sistema, si existe. |
| CLI/TUI | `%USERPROFILE%\.config\opencode\cli.json` | Preferencias de la interfaz de terminal. No sustituye a `opencode.json`. |

Los archivos de configuración pueden combinarse. En el entorno comprobado, el archivo `.opencode/opencode.json` añade el proveedor LiteLLM y establece el modelo predeterminado, manteniendo los ajustes generales definidos en la configuración global.

## 3. Archivo `opencode.json`

Ubicación: `.opencode/opencode.json`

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
        "apiKey": "{file:../.secrets/litellm-api-key}"
      }
    }
  },
  "model": "litellm/qwen3-coder-480b"
}
```

### Función de las propiedades

| Propiedad | Función |
|---|---|
| `experimental.litellm` | Activa la integración de LiteLLM en la versión comprobada. |
| `providers.litellm` | Define el proveedor de modelos. |
| `baseURL` | Dirección de la API del servidor LiteLLM. |
| `apiKey` | Indica dónde está guardada la clave de acceso. |
| `model` | Establece el modelo predeterminado del proyecto. |

### Ruta de la clave

La referencia `{file:../.secrets/litellm-api-key}` indica a OpenCode que lea la clave desde el archivo situado en `.secrets/`, al mismo nivel que `.opencode/`.

El segmento `..` permite subir desde `.opencode/` hasta la raíz del proyecto.

## 4. Archivo de credenciales

La clave debe guardarse en:

```text
.secrets/litellm-api-key
```

El archivo debe contener la clave API, sin comillas ni texto adicional. Si en un proyecto se utiliza otro nombre o ubicación, hay que actualizar también la propiedad `apiKey` de `opencode.json`.

En la configuración inicial, el archivo se llamaba `courseops-key`. Para adoptar el nombre genérico de esta documentación, se puede renombrar desde la raíz del proyecto:

```powershell
Rename-Item .secrets\courseops-key litellm-api-key
```

Cambiar el nombre del archivo no modifica la clave API ni genera una nueva.

## 5. Comprobar los modelos disponibles

### Desde OpenCode

Ejecuta en la interfaz:

```text
/models
```

Busca la sección `litellm` y comprueba que aparecen los modelos disponibles.

### Desde CMD

```cmd
opencode models | findstr litellm
```

### Desde PowerShell

```powershell
(opencode models | Select-String litellm).Count
```

En la configuración de referencia aparecían 45 modelos. La cantidad puede cambiar si se modifica el catálogo del servidor.

### Cambiar el modelo

Utiliza `/models` para seleccionar otro modelo disponible. Cambiar el valor `model` en el archivo establece el modelo predeterminado del proyecto; no cambia automáticamente el modelo de una sesión que ya está abierta.

## 6. Cómo comprobar qué configuración utiliza OpenCode

Desde la terminal se pueden consultar la configuración y los modelos asociados a una ubicación:

```cmd
opencode api get /api/config?location[directory]=<ruta-del-proyecto>
opencode api get /api/model?location[directory]=<ruta-del-proyecto>
```

Sustituye `<ruta-del-proyecto>` por la ruta real del proyecto.

En las pruebas realizadas, los cambios de configuración también se podían recargar mediante la petición:

```http
POST /api/location/reload
```

## 7. Solución de problemas

| Problema | Comprobación |
|---|---|
| No aparecen modelos de LiteLLM. | Verifica que `experimental.litellm` esté establecido en `true` y que OpenCode esté leyendo el archivo del proyecto. |
| Error de autenticación o HTTP 401. | Comprueba que la clave sea correcta y que el archivo indicado en `apiKey` exista. |
| No encuentra el archivo de credenciales. | Revisa el nombre y la ruta relativa configurada en `apiKey`. |
| No carga la configuración del proyecto. | Comprueba que OpenCode se haya iniciado en el proyecto correspondiente y que la carpeta se llame exactamente `.opencode`. |
| El modelo predeterminado no está disponible. | Ejecuta `opencode models` y comprueba el identificador de modelo que ofrece el servidor. |

## 8. Observaciones de la configuración comprobada

Estas observaciones corresponden a las pruebas realizadas con OpenCode 2.5.1 y el servidor LiteLLM utilizado:

1. La opción `experimental.litellm: true` fue necesaria para que se cargaran los modelos. Sin ella aparecían cero modelos; al activarla aparecían 45.
2. La configuración pudo recargarse sin cerrar OpenCode mediante `POST /api/location/reload`.
3. El proveedor descubrió los modelos disponibles desde el servidor, sin necesidad de declararlos individualmente en el archivo.

Estos resultados deben volver a comprobarse si cambia la versión de OpenCode o la configuración del servidor.

## 9. Comandos útiles

| Comando | Función |
|---|---|
| `opencode models` | Lista los modelos disponibles. |
| `opencode models \| findstr litellm` | Filtra los modelos LiteLLM en CMD. |
| `opencode run --model litellm/qwen3-coder-480b "hola"` | Prueba la inferencia con el modelo indicado. |
| `opencode service status` | Consulta el estado del servicio de OpenCode. |

---

*Documento basado en la configuración comprobada el 12/12/2026.*
