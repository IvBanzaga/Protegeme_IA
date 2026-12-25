# Configuración de Git: Identidades personales y CourseOps

## 1. Mantener tu identidad personal

La identidad global predeterminada de Git será la utilizada en los proyectos personales.

```powershell
git config --global user.name "Iván Bazaga"
git config --global user.email "ivan.cpweb@gmail.com"
```

## 2. Crear un alias para CourseOps

Permite cambiar a la identidad del aula cuando sea necesario.

```powershell
git config --global alias.identidad-courseops '!git config --global user.name "ivan" && git config --global user.email "ivan@courseops.local"'
```

## 3. Crear un alias para la identidad personal

Permite recuperar la identidad habitual.

```powershell
git config --global alias.identidad-personal '!git config --global user.name "Iván Bazaga" && git config --global user.email "ivan.cpweb@gmail.com"'
```

## 4. Cambiar de identidad

Activar CourseOps:

```powershell
git identidad-courseops
```

Volver a la identidad personal:

```powershell
git identidad-personal
```

## 5. Consultar la identidad activa

```powershell
git config --global user.name
git config --global user.email
```

## 6. Configuración adicional

Establecer `main` como rama inicial de nuevos repositorios:

```powershell
git config --global init.defaultBranch main
```

Mantener Git Credential Manager para gestionar las credenciales:

```powershell
git config --global credential.helper manager
```

No utilizar `credential.helper store` salvo que sea expresamente necesario, ya que almacena las credenciales sin cifrar.

## 7. Consultar toda la configuración

```powershell
git config --global --list
```

Para conocer el origen de cada configuración:

```powershell
git config --global --list --show-origin
```

## 8. Resumen de identidades

| Identidad | Usuario | Correo |
|---|---|---|
| Personal | Iván Bazaga | ivan.cpweb@gmail.com |
| CourseOps | ivan | ivan@courseops.local |

**Importante:** los alias modifican la identidad global de Git. El cambio afecta a todos los repositorios que no tengan una identidad local propia. La identidad determina el autor de los commits, no las credenciales utilizadas para acceder a GitHub o Gitea.