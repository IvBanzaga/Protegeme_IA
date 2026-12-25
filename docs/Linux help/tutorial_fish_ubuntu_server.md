# Guía reproducible: Fish y herramientas de terminal en Ubuntu Server

**Objetivo:** preparar otro Ubuntu Server con una configuración similar a `vpshouse`: Fish, Fisher, Tide v6, Zoxide, FZF, Fresh y un saludo ASCII personalizado.

Los comandos indican si deben ejecutarse en Bash o Fish. Adapta usuario, hostname e IP. No copies claves API, contraseñas, tokens ni el archivo completo `fish_variables`.

## 0. Datos de referencia

| Dato | Ejemplo |
|---|---|
| Usuario nuevo | `ivan` |
| Hostname nuevo | `srv-fia-ivan` |
| Usuario antiguo | `adminsystem` |
| IP nueva | `192.168.1.130` |

Comprueba el usuario y hostname:

```bash
whoami
hostnamectl
```

## 1. Actualizar Ubuntu e instalar paquetes base

En **Bash**, en el servidor nuevo:

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y fish git curl unzip fzf zoxide
```

Comprueba:

```bash
fish --version
git --version
curl --version
fzf --version
zoxide --version
```

Si APT devuelve errores `404`, actualiza los índices antes de modificar repositorios:

```bash
sudo apt clean
sudo rm -rf /var/lib/apt/lists/*
sudo apt update
```

Después vuelve a instalar los paquetes que falten. Si persiste el error, revisa `apt update` y `apt policy` antes de cambiar repositorios.

## 2. Entrar en Fish

Desde Bash:

```bash
fish
```

Los siguientes comandos marcados como Fish se ejecutan dentro de Fish.

## 3. Instalar Fisher y Tide v6

### Instalar Fisher

```fish
curl -sL https://raw.githubusercontent.com/jorgebucaran/fisher/main/functions/fisher.fish | source
and fisher install jorgebucaran/fisher
```

### Instalar Tide v6

Cuando Fisher haya terminado correctamente:

```fish
fisher install ilancosman/tide@v6
```

### Comprobar

```fish
fisher list
```

Deben aparecer:

```text
jorgebucaran/fisher
ilancosman/tide
```

**Importante:** no actives `bobthefish` junto con Tide. `bobthefish` pertenece a Oh My Fish; esta configuración utiliza Fisher y Tide. No es necesario instalar Oh My Fish.

## 4. Configurar la distribución de Tide

Distribución izquierda:

```fish
set -U tide_left_prompt_items os pwd git character
```

Distribución derecha:

```fish
set -U tide_right_prompt_items status cmd_duration context jobs direnv bun node python rustc java php pulumi ruby go gcloud kubectl distrobox toolbox terraform aws nix_shell crystal elixir zig time
```

Ajustes de presentación:

```fish
set -U tide_prompt_add_newline_before true
set -U tide_prompt_pad_items true
```

Los segmentos de herramientas como Node, Python, Kubernetes o AWS se muestran cuando Tide detecta esos entornos. No es necesario instalar todas esas herramientas.

## 5. Importar colores y ajustes Tide desde otro servidor (opcional)

No copies `fish_variables` completo. Transfiere únicamente las variables `tide_*`.

### En el servidor antiguo, dentro de Fish

```fish
set -U | string match -r '^tide_.*' | string replace -r '^' 'set -U ' > ~/tide-config-import.fish
```

Revisa el archivo:

```fish
less ~/tide-config-import.fish
```

Cada línea debe comenzar por `set -U tide_`. Si ves líneas truncadas, incompletas o con `…`, no lo importes. Sal de `less` con `q`.

### Transferir desde el servidor antiguo

En el servidor antiguo:

```bash
scp ~/tide-config-import.fish ivan@192.168.1.130:/home/ivan/
```

Adapta usuario, IP y ruta de destino.

### En el servidor nuevo, dentro de Fish

```fish
source ~/tide-config-import.fish
```

Comprueba:

```fish
set -U tide_left_prompt_items
set -U tide_right_prompt_items
set -U tide_pwd_bg_color
set -U tide_git_bg_color
```

Si `source` muestra errores, detente y revisa el archivo. No ejecutes archivos de configuración cuyo contenido no hayas comprobado.

## 6. Configurar Zoxide

En Fish:

```fish
mkdir -p ~/.config/fish/conf.d
echo 'zoxide init fish | source' > ~/.config/fish/conf.d/zoxide.fish
```

Uso:

```fish
z nombre_directorio
zi
```

`z` permite volver a directorios que Zoxide ha aprendido al navegar. `zi` abre el selector interactivo cuando FZF está disponible.

## 7. Configurar FZF y la búsqueda interactiva del historial

FZF (*Fuzzy Finder*) permite buscar de forma interactiva en el historial de comandos, archivos y directorios. La combinación `Ctrl + R` resulta especialmente útil para recuperar comandos anteriores sin recorrer el historial manualmente.

### 7.1 Instalar FZF

FZF ya se incluye en la instalación de paquetes base del apartado 1. Si no está instalado:

```bash
sudo apt install -y fzf
```

### 7.2 Activar la integración con Fish

En Fish:

```fish
mkdir -p ~/.config/fish/conf.d
echo 'fzf_key_bindings' > ~/.config/fish/conf.d/fzf.fish
```

Esta configuración carga los atajos al iniciar Fish. En algunas versiones de FZF de Ubuntu no existe la opción `fzf --fish`; se utiliza `fzf_key_bindings`, incluida por el paquete de Ubuntu.

Si Fish no encuentra esa función, comprueba dónde la instaló el paquete:

```bash
dpkg -L fzf | grep fish
```

### 7.3 Atajos disponibles

| Atajo | Función |
|---|---|
| `Ctrl + R` | Abre la búsqueda interactiva del historial de comandos. |
| `Ctrl + T` | Busca archivos y permite insertar la selección en la línea de comandos. |
| `Alt + C` | Busca directorios y permite cambiar al directorio seleccionado. |

### 7.4 Usar Ctrl + R

1. Pulsa `Ctrl + R` dentro de Fish.
2. Escribe una parte del comando que quieras recuperar.
3. FZF filtrará las coincidencias mientras escribes.
4. Muévete por los resultados con las flechas.
5. Pulsa `Enter` para colocar el comando seleccionado en la línea de comandos.

El comando se recupera para que puedas revisarlo; no se ejecuta automáticamente al seleccionarlo.

### 7.5 Recargar Fish

Para cargar la configuración sin cerrar la conexión:

```fish
exec fish
```

Prueba `Ctrl + R` y comprueba también `Ctrl + T` y `Alt + C`.

## 8. Instalar Fresh

Sal de Fish:

```fish
exit
```

En Bash instala Fresh:

```bash
curl -fsSL https://raw.githubusercontent.com/sinelaw/fresh/refs/heads/master/scripts/install.sh | sh -s -- --no-desktop-integration
```

Añade `~/.local/bin` al PATH universal de Fish:

```bash
fish -c 'fish_add_path -U ~/.local/bin'
```

Configura Fresh como editor de terminal y Git:

```bash
fish -c 'set -Ux EDITOR fresh'
fish -c 'set -Ux VISUAL fresh'
git config --global core.editor "fresh"
```

Comprueba:

```bash
fish -c 'which fresh'
```

## 9. Crear la función `take`

Entra en Fish:

```bash
fish
```

Crea la función:

```fish
function take
    if test (count $argv) -ne 1
        echo "Uso: take nombre_directorio"
        return 1
    end

    mkdir -p -- "$argv[1]"
    and cd -- "$argv[1]"
end
```

Guárdala:

```fish
funcsave take
```

Prueba:

```fish
take proyecto
pwd
```

## 10. Instalar dependencias del saludo ASCII

El script utiliza `paste` (de `coreutils`), `figlet` y `lolcat`.

En Bash:

```bash
sudo apt update
sudo apt install -y coreutils figlet lolcat
```

Comprueba:

```bash
command -v paste
command -v figlet
command -v lolcat
```

## 11. Crear el saludo `Laboratorio`

En el servidor nuevo:

```bash
nano ~/saludo
```

Introduce exactamente:

```bash
#!/bin/bash

paste -d "" <(printf "               \n   ╭───────╮   \n   │ ◕ ◡ ◕ │   \n   ╰──┬─┬──╯   \n      |_|      ") \
            <(figlet -f small "Laboratorio") | lolcat
```

Guarda con `Ctrl + O`, Enter y `Ctrl + X`.

Da permisos:

```bash
chmod 700 ~/saludo
```

Ejecuta desde cualquier directorio:

```bash
~/saludo
```

No uses `./saludo` si no estás en tu directorio personal: `./saludo` busca el archivo en el directorio actual; `~/saludo` utiliza la ruta del directorio personal.

## 12. Ejecutar el saludo al iniciar Fish

En Fish:

```fish
fresh ~/.config/fish/config.fish
```

Añade:

```fish
if status is-interactive
    set -g fish_greeting
    bash ~/saludo
end
```

Guarda y prueba:

```fish
exec fish
```

El saludo aparecerá al iniciar una sesión interactiva de Fish.

## 13. Instalar eza y configurar los listados

`eza` sustituye a `ls` y permite mostrar iconos, colores y directorios agrupados. Es lo que proporciona el aspecto visual del listado de `vpshouse`.

### 13.1 Comprobar si está disponible en APT

En Bash:

```bash
apt policy eza
```

Si aparece una versión candidata, instala:

```bash
sudo apt install -y eza
```

Si no aparece ninguna versión candidata, no continúes con los alias: tendrás que instalar eza mediante el método oficial compatible con tu versión de Ubuntu.

Comprueba la instalación:

```bash
eza --version
```

### 13.2 Crear los alias en Fish

En Fish, añade estos alias a `~/.config/fish/config.fish`:

```fish
alias ls="eza --icons --group-directories-first"
alias ll="eza --icons -lah --group-directories-first"
alias la="eza --icons -a --group-directories-first"
alias lt="eza --icons --tree --group-directories-first"
alias l="eza --icons -1 --group-directories-first"
```

Guárdalos como funciones persistentes de Fish:

```fish
funcsave ls ll la lt l
```

### 13.3 Probar los listados

```fish
ls -la
ll
la
lt
l
```

- `ls -la`: listado detallado, incluidos archivos ocultos.
- `ll`: listado largo con permisos, propietario, tamaño y fecha.
- `la`: muestra también los archivos ocultos.
- `lt`: muestra el árbol de directorios.
- `l`: muestra un elemento por línea.

**Importante:** instala `eza` antes de crear estos alias. Si `eza` no está instalado, los alias no funcionarán.

## 14. Otras herramientas opcionales del servidor antiguo

No son necesarias para Fish, Tide ni para el saludo.

| Herramienta | Función |
|---|---|
| `vivid` | Genera esquemas de colores para listados; se utilizaba para `LS_COLORS`. |
| `pnpm` | Gestor de paquetes Node.js. |
| Tailscale | Red privada entre dispositivos; requiere autenticación propia. |
| Cloudflare WARP | Cliente de conectividad WARP; requiere configuración propia. |

No copies credenciales, tokens ni archivos de estado de Tailscale o WARP desde otro servidor.

Alias del servidor antiguo, solo si los clientes correspondientes están instalados:

```fish
alias on="warp-cli connect"
alias off="warp-cli disconnect"
alias info="warp-cli status"

alias on2="sudo tailscale up"
alias off2="sudo tailscale down"
alias info2="tailscale status"
```

Otros alias:

```fish
alias usebash="bash"
alias usezsh="zsh"
alias apagar="sudo poweroff"
alias suspender="sudo systemctl suspend"
```

`usezsh` requiere Zsh. `apagar` y `suspender` ejecutan acciones sobre el sistema.

## 15. Establecer Fish como shell predeterminada

En Bash:

```bash
command -v fish
grep fish /etc/shells
```

Si la ruta es `/usr/bin/fish` y aparece en `/etc/shells`:

```bash
chsh -s /usr/bin/fish
```

Conserva abierta la sesión SSH actual. Abre otra conexión para comprobar que Fish inicia automáticamente. Si algo falla, puedes iniciar Bash con `bash`.

## 16. Comprobación final

En una sesión nueva de Fish:

```fish
echo $SHELL
fish --version
fisher list
fzf --version
zoxide --version
which fresh
functions take
ls -l ~/saludo
```

Prueba el saludo:

```fish
~/saludo
```

Comprueba las variables Tide:

```fish
set -U | string match -r '^tide_.*'
```

Comprueba los archivos:

```fish
ls -lah ~/.config/fish/
ls -lah ~/.config/fish/conf.d/
ls -lah ~/.config/fish/functions/
```

Resultado esperado:

- Fish inicia correctamente.
- `fisher list` muestra Fisher y Tide v6.
- Tide presenta los segmentos izquierdo y derecho configurados.
- Zoxide y FZF cargan su integración.
- Fresh está disponible en el PATH.
- `take` crea un directorio y entra en él.
- `~/saludo` muestra el robot y el texto `Laboratorio`.
- El saludo aparece al iniciar Fish si se añadió el bloque a `config.fish`.

## 17. Archivos de configuración implicados

```text
/home/USUARIO/
├── saludo
├── tide-config-import.fish        # Solo si se importan variables desde otro servidor
└── .config/
    └── fish/
        ├── config.fish
        ├── fish_plugins
        ├── conf.d/
        │   ├── zoxide.fish
        │   └── fzf.fish
        └── functions/
            └── take.fish
```

## 18. Orden resumido para repetir la instalación

1. Actualizar Ubuntu e instalar paquetes base.
2. Entrar en Fish.
3. Instalar Fisher.
4. Instalar Tide v6.
5. Configurar los segmentos del prompt.
6. Importar variables `tide_*` si se quiere clonar otro servidor.
7. Configurar Zoxide y FZF.
8. Instalar Fresh y configurarlo como editor.
9. Crear y guardar `take`.
10. Instalar `figlet` y `lolcat`.
11. Crear y probar `~/saludo`.
12. Añadir el saludo a `config.fish`.
13. Instalar eza y configurar los alias de listado.
14. Instalar las demás herramientas opcionales necesarias.
15. Cambiar la shell predeterminada y verificar una nueva conexión.

**Seguridad:** revisa `tide-config-import.fish` antes de ejecutarlo. Debe contener exclusivamente asignaciones `set -U tide_...`. No transfieras claves API, contraseñas, tokens ni el archivo completo `fish_variables`.
