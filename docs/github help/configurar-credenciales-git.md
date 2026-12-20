# Configurar credenciales de Git para GitHub y CourseOps

## 1. Objetivo

Git necesita autenticarse cuando accedemos a repositorios privados.

En este ejemplo utilizaremos dos servidores:

- GitHub para proyectos personales.
- Gitea para el entorno CourseOps.

La configuración mantiene Git Credential Manager para el uso habitual y establece Git Credential Store exclusivamente para el servidor de CourseOps.

## 2. Mantener Git Credential Manager

Git Credential Manager (GCM) permite gestionar las credenciales de Git.

Establecemos este gestor como predeterminado:

```powershell
git config --global credential.helper manager
```

Así mantenemos el gestor habitual para GitHub y otros repositorios.

## 3. Configurar CourseOps por separado

Servidor de CourseOps:

```text
https://vps-62a2ebc6.vps.ovh.net
```

Primero indicamos a Git que no herede los gestores globales para este servidor:

```powershell
git config --global --add 'credential.https://vps-62a2ebc6.vps.ovh.net.helper' ''
```

Después asignamos el gestor `store`:

```powershell
git config --global --add 'credential.https://vps-62a2ebc6.vps.ovh.net.helper' store
```

### ¿Qué hace cada comando?

- El valor vacío del primer comando interrumpe la herencia de los gestores configurados globalmente para esa URL.
- El segundo establece `store` como gestor específico de CourseOps.

De esta forma, Git utiliza un gestor específico para CourseOps y mantiene el gestor general para los demás servicios.

## 4. Comprobar la configuración

Consultar el gestor global:

```powershell
git config --show-origin --get-all credential.helper
```

Consultar el gestor específico de CourseOps:

```powershell
git config --get-all credential.https://vps-62a2ebc6.vps.ovh.net.helper
```

La configuración específica debería mostrar:

```text
store
```

## 5. ¿Dónde se guardan las credenciales?

Git Credential Store guarda normalmente las credenciales en:

```text
%USERPROFILE%\.git-credentials
```

**Advertencia de seguridad:** este archivo almacena las credenciales en texto plano, sin cifrar.

Por tanto:

- Utiliza credenciales específicas del entorno formativo.
- No reutilices contraseñas personales.
- No compartas el archivo `.git-credentials`.
- Protege el acceso a tu cuenta de Windows.
- Evita escribir contraseñas directamente en comandos que puedan quedar registrados en el historial.

## 6. Clonar el repositorio de CourseOps

Una vez configurado el gestor, podemos clonar el repositorio:

```powershell
git clone https://vps-62a2ebc6.vps.ovh.net/git/ivan/lab01.git
```

Si Gitea solicita autenticación, introduce las credenciales proporcionadas por el aula.

Si `store` está correctamente configurado, Git podrá reutilizarlas en operaciones posteriores.

## 7. Resumen

| Servicio | Gestor de credenciales |
|---|---|
| GitHub y proyectos personales | Git Credential Manager |
| CourseOps / Gitea | Git Credential Store |

## 8. Consultar la configuración

Para revisar la configuración global y conocer el archivo de origen de cada valor:

```powershell
git config --global --list --show-origin
```

Esto permite comprobar qué valores están configurados y de dónde proceden.
