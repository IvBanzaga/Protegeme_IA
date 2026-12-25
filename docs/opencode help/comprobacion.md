Entonces, ¿por qué en casa sí funcionaba?
Se mantiene la misma conclusión de antes: diferencia de instalación/estado, no de red — otra versión de OpenCode con el runtime incluido, u otro config (global o conexión /connect) allí. La única forma de confirmarlo sigue siendo correr en casa:
opencode --version
opencode debug config
opencode models | findstr litellm
Si al hacer esas 3 comprobaciones en casa sale una versión distinta de 2.5.0/2.5.1, ahí está la respuesta. Y si quieres, cuando vuelvas a casa me pasas la salida y lo comparamos con la de aquí.