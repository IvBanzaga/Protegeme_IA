# PowerShell 7: Crear y configurar el perfil

El perfil de PowerShell permite personalizar el entorno de trabajo y ejecutar automáticamente funciones, alias, configuraciones y herramientas cada vez que abrimos una terminal.

## 1. Comprobar si existe el perfil

Abrir PowerShell 7 y ejecutar:

```powershell
Test-Path $PROFILE
```

- `True`: el perfil ya existe.
- `False`: todavía no está creado.

## 2. Crear el perfil si no existe

Ejecutar:

```powershell
if (!(Test-Path $PROFILE)) {
    New-Item -ItemType File -Path $PROFILE -Force
}
```

## 3. Abrir el perfil para editarlo

Ejecutar:

```powershell
notepad $PROFILE
```

Se abrirá el Bloc de notas con el archivo de configuración.

Aquí puedes incorporar personalizaciones como:

- Prompt personalizado.
- Mensaje de bienvenida.
- Configuración de PSReadLine.
- Funciones de ayuda para Git.
- Alias y funciones propias.

## 4. Activar el historial persistente

Dentro del perfil, añade estas instrucciones en la sección de PSReadLine:

```powershell
Import-Module PSReadLine

Set-PSReadLineOption -PredictionSource History
Set-PSReadLineOption -PredictionViewStyle ListView
Set-PSReadLineOption -EditMode Windows
Set-PSReadLineOption -HistorySaveStyle SaveIncrementally
Set-PSReadLineKeyHandler -Key Tab -Function MenuComplete
```

La opción `SaveIncrementally` guarda los comandos conforme se ejecutan, permitiendo recuperarlos en sesiones posteriores.

## 5. Guardar y activar los cambios

En el Bloc de notas:

1. Pulsa `Ctrl + S`.
2. Cierra el Bloc de notas.
3. Ejecuta en PowerShell:

```powershell
. $PROFILE
```

El punto seguido de un espacio y `$PROFILE` carga el archivo en la sesión actual.

También puedes cerrar y volver a abrir PowerShell.

## 6. Consultar el historial de comandos

**Ver la ubicación del historial:**

```powershell
(Get-PSReadLineOption).HistorySavePath
```

**Consultar todos los comandos guardados:**

```powershell
Get-Content (Get-PSReadLineOption).HistorySavePath
```

**Mostrar los últimos 30 comandos:**

```powershell
Get-Content (Get-PSReadLineOption).HistorySavePath -Tail 30
```

## 7. Atajos de teclado

| Atajo | Función |
|---|---|
| ↑ / ↓ | Recuperar comandos anteriores |
| Ctrl + R | Buscar en el historial |
| F7 | Mostrar historial interactivo |
| Alt + F7 | Limpiar el historial de la sesión |

## 8. Copia de seguridad del perfil

Antes de realizar modificaciones importantes:

```powershell
Copy-Item $PROFILE "$PROFILE.backup"
```

Para recuperar la copia:

```powershell
Copy-Item "$PROFILE.backup" $PROFILE -Force
```

## 9. Consultar la ubicación del perfil

```powershell
$PROFILE
```

En PowerShell 7 suele encontrarse en:

```text
C:\Users\USUARIO\Documents\PowerShell\Microsoft.PowerShell_profile.ps1
```

La ubicación real depende de la configuración de Windows y del tipo de terminal utilizado.

---

**Recomendación de seguridad:** evita escribir contraseñas, tokens o credenciales directamente en comandos, ya que pueden quedar almacenados en el historial de PowerShell.