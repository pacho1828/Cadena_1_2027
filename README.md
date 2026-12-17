# Sorteo de ahorro programado

Ruleta para asignar las fechas de entrega (15 y 30, enero a junio de 2027), con consulta pública y panel de administrador.

- Página: GitHub Pages (`index.html` y `admin.html`)
- Datos: Google Sheets + Google Apps Script (`apps-script/Code.gs`)

## Instalación

### 1. Google Sheets
1. Crea una hoja de cálculo nueva en tu Google Drive. **No la compartas.**
2. Abre **Extensiones > Apps Script**, borra lo que aparece, pega el contenido de `apps-script/Code.gs` y guarda.
3. Recarga la hoja. Aparece el menú **Sorteo**.
4. **Sorteo > 1. Preparar hojas**. La primera vez Google pide permisos y puede avisar que la app no está verificada: es tu propio script (Configuración avanzada > Ir al proyecto).
5. **Sorteo > 2. Definir clave de administrador** (mínimo 8 caracteres, que no uses en otro sitio).

### 2. Publicar el servidor
1. En Apps Script: **Implementar > Nueva implementación > Aplicación web**.
2. *Ejecutar como*: **Yo**. *Quién tiene acceso*: **Cualquier persona**.
3. Copia la URL que termina en `/exec`.
4. Pégala en `config.js`, en `API_URL`.

### 3. GitHub Pages
1. Crea un repositorio público, por ejemplo `sorteo-ahorro`.
2. Sube `index.html`, `admin.html`, `estilo.css`, `config.js`, `README.md` y la carpeta `apps-script`.
3. **Settings > Pages > Deploy from a branch**, rama `main`, carpeta `/ (root)`.
4. En unos minutos queda en `https://TU_USUARIO.github.io/sorteo-ahorro/`.

## Cómo se usa
1. Entra a `.../admin.html` con tu clave.
2. Agrega **todos** los integrantes (máximo 12). Para dos cupos: `Ana` y `Ana (2)`.
3. Revisa nombre del grupo, aporte y calendario.
4. Pulsa **Abrir sorteo** y envía a cada uno su enlace personal.
5. Cada quien gira una vez. El orden en que giran queda en la columna *Turno*.
6. Cuando alguien reciba el ahorro, marca **Recibió**.

Haz primero un ensayo con nombres de prueba y luego usa **Reiniciar sorteo** y elimínalos.

## Reglas del sistema
- El sorteo se hace en el servidor; la ruleta solo muestra el resultado.
- Con N integrantes se sortean las primeras N fechas.
- Un enlace que ya giró siempre muestra la misma fecha.
- Febrero usa el día 28.

## Privacidad y seguridad
- La página de consulta es visible para quien tenga la dirección: usa nombres cortos o apodos.
- No subas al repositorio tu clave, teléfonos, cédulas ni cuentas bancarias.
- Quien tenga el enlace personal de alguien puede girar por esa persona.
- Tras 5 claves erradas, el panel se bloquea 10 minutos. La hoja se puede seguir editando.

## Si cambias el código del servidor
**Implementar > Administrar implementaciones > Editar > Nueva versión**. Así la URL no cambia.
