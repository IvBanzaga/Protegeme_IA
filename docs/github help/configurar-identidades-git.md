# Configurar identidades de Git

## 1. ¿Para qué sirve?

Git necesita conocer el nombre y el correo electrónico del autor de cada commit.

Si trabajamos con proyectos personales y con un entorno formativo como CourseOps, podemos utilizar identidades diferentes para evitar mezclar los autores.

En este ejemplo utilizaremos datos ficticios:

| Entorno | Nombre | Correo |
|---|---|---|
| Personal | Nombre Apellido | usuario@correo.com |
| Aula | Alumno Ejemplo | alumno@aula.local |

Sustituye estos datos por los que correspondan.

## 2. Configurar la identidad personal

Establecemos la identidad que utilizaremos habitualmente:

```powershell
git config --global user.name "Nombre Apellido"
git config --global user.email "usuario@correo.com"
```

El parámetro `--global` establece estos datos como predeterminados para todos los repositorios que no tengan una identidad propia.

## 3. Crear un alias para el aula

Creamos un comando abreviado para cambiar a la identidad del entorno formativo:

```powershell
git config --global alias.identidad-aula '!git config --global user.name "Alumno Ejemplo" && git config --global user.email "alumno@aula.local"'
```

## 4. Crear un alias para volver a la identidad personal

```powershell
git config --global alias.identidad-personal '!git config --global user.name "Nombre Apellido" && git config --global user.email "usuario@correo.com"'
```

## 5. Cambiar de identidad

Para trabajar en CourseOps:

```powershell
git identidad-aula
```

Para volver a los proyectos personales:

```powershell
git identidad-personal
```

## 6. Comprobar la identidad activa

```powershell
git config --global user.name
git config --global user.email
```

También podemos consultar toda la configuración global:

```powershell
git config --global --list
```

Para comprobar la identidad efectiva dentro de un repositorio:

```powershell
git config user.name
git config user.email
```

Si el repositorio tiene una identidad local propia, esta prevalece sobre la global.

## 7. Consideraciones importantes

- Los alias permiten cambiar rápidamente entre identidades.
- La identidad determina el nombre y correo que aparecen en los commits.
- No controla la autenticación ni las contraseñas de GitHub o Gitea.
- Los alias modifican la configuración global y afectan a los repositorios que no tengan una identidad local propia.

Para consultar de dónde procede cada valor:

```powershell
git config --show-origin --get user.name
git config --show-origin --get user.email
```
