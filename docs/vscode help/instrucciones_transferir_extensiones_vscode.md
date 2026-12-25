# Transferir extensiones de Visual Studio Code a otro ordenador

Estas instrucciones permiten instalar en un segundo equipo las mismas
extensiones de VS Code que tienes en el primero.

## 1. Exportar la lista de extensiones en el ordenador antiguo

Abre PowerShell y ejecuta:

``` powershell
code --list-extensions | Out-File "$HOME\Desktop\extensiones-vscode.txt"
```

Se creará el archivo `extensiones-vscode.txt` en el Escritorio.

## 2. Copiar el archivo al ordenador nuevo

Transfiere `extensiones-vscode.txt` al segundo ordenador. Por ejemplo,
guárdalo en su Escritorio:

``` text
C:\Users\TuUsuario\Desktop\extensiones-vscode.txt
```

## 3. Instalar las extensiones en el ordenador nuevo

Abre PowerShell en el segundo ordenador y ejecuta:

``` powershell
Get-Content "$HOME\Desktop\extensiones-vscode.txt" | ForEach-Object {
    code --install-extension $_
}
```

VS Code instalará las extensiones incluidas en el archivo. Es necesario
tener el comando `code` disponible en PowerShell y conexión a Internet.

## 4. Comprobar la instalación

Ejecuta:

``` powershell
code --list-extensions
```

Compara la lista resultante con el archivo transferido.

## 5. Instalar el paquete de idioma español

Si no se ha instalado, ejecuta:

``` powershell
code --install-extension MS-CEINTL.vscode-language-pack-es
```

Después, en VS Code:

1.  Pulsa `Ctrl + Shift + P`.
2.  Busca `Configure Display Language`.
3.  Selecciona `es`.
4.  Reinicia VS Code si lo solicita.

## 6. Copiar también la configuración personal

La lista anterior solo transfiere las extensiones. Para trasladar
preferencias, atajos y fragmentos, copia la carpeta:

``` text
%APPDATA%\Code\User
```

En el ordenador nuevo, coloca su contenido en la misma ubicación. Haz
antes una copia de seguridad de la carpeta de destino para evitar
sobrescribir configuraciones que quieras conservar.

Las extensiones instaladas se almacenan normalmente en:

``` text
%USERPROFILE%\.vscode\extensions
```

No es necesario copiar esta carpeta si ya has instalado las extensiones
mediante el procedimiento del apartado 3.

## Nota

También puedes utilizar **Settings Sync** de VS Code para sincronizar,
mediante una cuenta de GitHub o Microsoft, la configuración, las
extensiones, los atajos de teclado, los fragmentos y otros elementos
compatibles.
