# Git: Gestores de credenciales para GitHub y CourseOps

## 1. Objetivo

Configurar gestores de credenciales independientes según el servidor:

- **GitHub y proyectos personales:** Git Credential Manager (`manager`).
- **CourseOps / Gitea:** Git Credential Store (`store`).

De esta forma, CourseOps utiliza su propio mecanismo de almacenamiento sin modificar el gestor habitual de Windows.

## 2. Mantener Git Credential Manager global

Ejecutar en PowerShell:

```powershell
git config --global credential.helper manager
```

Esta configuración mantiene Git Credential Manager como gestor predeterminado.

## 3. Configurar Store exclusivamente para CourseOps

Servidor:

```text
https://vps-62a2ebc6.vps.ovh.net
```

Primero, vaciar la lista de gestores heredados para ese servidor:

```powershell
git config --global --add 'credential.https://vps-62a2ebc6.vps.ovh.net.helper' ''
```

Después, asignar el gestor `store`:

```powershell
git config --global --add 'credential.https://vps-62a2ebc6.vps.ovh.net.helper' store
```

El valor vacío permite evitar que se hereden los gestores configurados globalmente para esa URL.

## 4. Comprobar la configuración

Consultar el gestor global:

```powershell
git config --show-origin --get-all credential.helper
```

Resultado esperado:

```text
manager
```

Consultar el gestor específico de CourseOps:

```powershell
git config --get-all credential.https://vps-62a2ebc6.vps.ovh.net.helper
```

Resultado esperado:

```text
store
```

## 5. Funcionamiento

| Servicio | Gestor de credenciales |
|---|---|
| GitHub | Git Credential Manager |
| CourseOps / Gitea | Git Credential Store |

Git seleccionará el gestor específico cuando accedas al servidor CourseOps y mantendrá el gestor general para los demás servicios.

## 6. Ubicación de las credenciales

Git Credential Store guarda las credenciales normalmente en:

```text
%USERPROFILE%\.git-credentials
```

**Advertencia de seguridad:** las credenciales se almacenan en texto sin cifrar. Utiliza credenciales específicas del aula y evita reutilizar contraseñas personales.

## 7. Clonar el repositorio de CourseOps

Una vez configurado el gestor:

```powershell
git clone https://vps-62a2ebc6.vps.ovh.net/git/ivan/lab01.git
```

Si Gitea solicita autenticación, introduce las credenciales proporcionadas por el aula.

## 8. Consultar toda la configuración

```powershell
git config --global --list --show-origin
```

Permite revisar los valores configurados y el archivo del que procede cada uno.