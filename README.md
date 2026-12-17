# Sorteo de ahorro programado (4 cadenas)

Ruleta para asignar las fechas de entrega (15 y 30, enero a junio de 2027) de cuatro cadenas, con consulta pública y panel de administrador.

- Página: GitHub Pages (`index.html`, `admin.html`)
- Datos: Google Sheets + Google Apps Script (`apps-script/Code.gs`)

## Actualizar desde la versión de una sola cadena

### En Google (primero)
1. En la hoja: **Extensiones > Apps Script**. Reemplaza todo el código por el nuevo `Code.gs` y guarda.
2. Recarga la hoja y usa **Sorteo > 1. Preparar hojas**. Crea la pestaña `Cadenas` y la columna `cadena`. No borra nada.
3. En Apps Script: **Implementar > Administrar implementaciones > Editar (lápiz) > Versión: Nueva versión > Implementar**. La URL no cambia.

La clave de administrador sigue igual.

### En GitHub (después)
Sube `index.html`, `admin.html`, `estilo.css`, `textos.js`, `README.md` y la carpeta `apps-script` con **Add file > Upload files**, y pulsa **Commit changes**.

**No reemplaces `config.js`:** allí está tu URL.

## Qué se cambia y dónde

| Quiero cambiar | Dónde |
|---|---|
| Título, nombre, aporte de una cadena | `admin.html` (queda en la hoja) |
| Botón, mensajes, "Tablero de entregas" | `textos.js` |
| Colores | primeras líneas de `estilo.css` |
| Fechas | `admin.html`, sección Calendario |

Para editar un archivo en GitHub: ábrelo, pulsa el lápiz, cambia y pulsa **Commit changes**. Espera unos minutos y recarga con Ctrl+F5.

## La hoja de cálculo

| Pestaña | Columnas |
|---|---|
| `Cadenas` | id, nombre, titulo, aporte, quien_recibe_aporta, sorteo_abierto |
| `Integrantes` | token, nombre, fecha, turno, entregado, sorteado_el, entregado_el, cadena |
| `Fechas` | cupo, fecha |

La pestaña `Config` de la versión anterior ya no se usa.

## Cómo se usa
1. En `admin.html` elige la cadena.
2. Agrega **todos** sus integrantes (máximo 12).
3. Pulsa **Abrir sorteo** y envía a cada uno su enlace personal.
4. Quien esté en dos cadenas recibe un enlace por cada una.
5. Cuando alguien reciba el ahorro, marca **Recibió**.

## Reglas del sistema
- El sorteo se hace en el servidor; la ruleta solo muestra el resultado.
- Cada cadena tiene su propio sorteo. Con N integrantes se sortean las primeras N fechas.
- Un enlace que ya giró siempre muestra la misma fecha.

## Instalación desde cero
1. Hoja de cálculo nueva, pega `Code.gs`, recarga y usa los dos puntos del menú **Sorteo**.
2. **Implementar > Nueva implementación > Aplicación web**. Ejecutar como: Yo. Acceso: Cualquier usuario.
3. Copia `config.js`, pon tu URL `/exec` y sube todo a un repositorio público.
4. **Settings > Pages > Deploy from a branch**, `main`, `/ (root)`.

## Privacidad
- La consulta es visible para quien tenga la dirección: usa nombres cortos.
- No subas tu clave, teléfonos, cédulas ni cuentas bancarias.
- Quien tenga el enlace personal de alguien puede girar por esa persona.
