/**
 * Sorteo de ahorro programado, varias cadenas - servidor (Google Apps Script).
 * Pegar en: Hoja de cálculo > Extensiones > Apps Script.
 * Luego, en la hoja: menú "Sorteo" > 1. Preparar hojas.
 */

var MAX_CUPOS = 12;
var TOTAL_CADENAS = 4;

var FECHAS_INICIALES = [
  '2027-01-15', '2027-01-30', '2027-02-15', '2027-02-28',
  '2027-03-15', '2027-03-30', '2027-04-15', '2027-04-30',
  '2027-05-15', '2027-05-30', '2027-06-15', '2027-06-30'
];

// "cadena" va al final para no mover las columnas de una hoja que ya existe.
var COLS = ['token', 'nombre', 'fecha', 'turno', 'entregado', 'sorteado_el', 'entregado_el', 'cadena'];
var COLS_CADENA = ['id', 'nombre', 'titulo', 'aporte', 'quien_recibe_aporta', 'sorteo_abierto'];

/* ---------- Menú de la hoja ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Sorteo')
    .addItem('1. Preparar hojas', 'configurar')
    .addItem('2. Definir clave de administrador', 'definirClave')
    .addToUi();
}

/** Crea lo que falte y actualiza una hoja de la versión anterior. Se puede repetir. */
function configurar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  crearHoja_(ss, 'Integrantes', COLS, []);
  crearHoja_(ss, 'Fechas', ['cupo', 'fecha'], FECHAS_INICIALES.map(function (f, i) {
    return [String(i + 1), f];
  }));

  var h = ss.getSheetByName('Integrantes');
  h.getRange(1, COLS.length, 100, 1).setNumberFormat('@');
  h.getRange(1, COLS.length).setValue('cadena');
  integrantes_().forEach(function (g) {
    if (!texto_(h.getRange(g.fila, COLS.length).getValues()[0][0])) guardar_(g);
  });

  if (!ss.getSheetByName('Cadenas')) {
    var previo = {};
    if (ss.getSheetByName('Config')) {
      leer_('Config', ['clave', 'valor']).forEach(function (f) { previo[f.clave] = f.valor; });
    }
    var filas = [];
    for (var i = 1; i <= TOTAL_CADENAS; i++) {
      filas.push([
        String(i),
        'Cadena' + i,
        '¡Cadena de Ahorro ' + i + '!',
        i === 1 ? (previo.aporte || '0') : '0',
        i === 1 ? (previo.quien_recibe_aporta || 'NO') : 'NO',
        i === 1 ? (previo.sorteo_abierto || 'NO') : 'NO'
      ]);
    }
    crearHoja_(ss, 'Cadenas', COLS_CADENA, filas);
  }
}

function definirClave() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Clave de administrador', 'Escribe una clave de mínimo 8 caracteres:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var clave = r.getResponseText();
  if (clave.length < 8) {
    ui.alert('La clave debe tener mínimo 8 caracteres. No se guardó.');
    return;
  }
  var props = PropertiesService.getScriptProperties();
  var sal = Utilities.getUuid();
  props.setProperty('SAL', sal);
  props.setProperty('CLAVE', resumen_(sal + clave));
  ui.alert('Clave guardada.');
}

/* ---------- API web ---------- */

function doGet() {
  return json_({ ok: true, data: 'API del sorteo activa' });
}

function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents);
    var data = p.accion === 'estado' ? estado_(p.token, p.cadena) : conBloqueo_(function () { return ejecutar_(p); });
    return json_({ ok: true, data: data });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function ejecutar_(p) {
  if (p.accion === 'girar') return girar_(p.token);

  validarClave_(p.clave);
  var acciones = {
    admin: function () {},
    agregar: function () { agregar_(p.cadena, p.nombre); },
    renombrar: function () { renombrar_(p.token, p.nombre); },
    eliminar: function () { eliminar_(p.token); },
    asignar: function () { asignar_(p.token, p.fecha); },
    liberar: function () { liberar_(p.token); },
    entregado: function () { entregado_(p.token, p.valor); },
    nuevoEnlace: function () { nuevoEnlace_(p.token); },
    abrir: function () { abrir_(p.cadena, p.valor); },
    ajustes: function () { ajustes_(p.cadena, p.ajustes); },
    cambiarFecha: function () { cambiarFecha_(p.cupo, p.fecha); },
    reiniciar: function () { reiniciar_(p.cadena); }
  };
  if (!acciones.hasOwnProperty(p.accion)) throw new Error('Acción desconocida');
  acciones[p.accion]();
  SpreadsheetApp.flush();
  return datosAdmin_();
}

/* ---------- Consulta y sorteo ---------- */

function estado_(token, idPedido) {
  var cadenas = cadenas_();
  var todos = integrantes_();
  var yo = token ? buscar_(todos, 'token', token) : null;
  var cadena = buscar_(cadenas, 'id', String(yo ? yo.cadena : idPedido)) || cadenas[0];
  var gente = deCadena_(todos, cadena.id);
  var n = gente.length;
  var aporte = Number(cadena.aporte) || 0;
  var aportantes = cadena.quien_recibe_aporta === 'SI' ? n : Math.max(n - 1, 0);

  var calendario = [];
  fechas_().forEach(function (f, i) {
    var due = buscar_(gente, 'fecha', f.fecha);
    if (i < n || due) {
      calendario.push({
        fecha: f.fecha,
        nombre: due ? due.nombre : null,
        entregado: due ? due.entregado === 'SI' : false
      });
    }
  });

  return {
    cadenas: cadenas.map(function (c) { return { id: c.id, nombre: c.nombre }; }),
    cadena: {
      id: cadena.id,
      nombre: cadena.nombre,
      titulo: cadena.titulo,
      abierto: cadena.sorteo_abierto === 'SI',
      aporte: aporte,
      bolsa: aporte * aportantes
    },
    calendario: calendario,
    yo: yo ? { nombre: yo.nombre, fecha: yo.fecha || null } : null
  };
}

function girar_(token) {
  var todos = integrantes_();
  var yo = token && buscar_(todos, 'token', token);
  if (!yo) throw new Error('Este enlace no es válido. Pide uno nuevo al administrador.');

  // Si ya giró, se devuelve la misma fecha: el enlace sirve una sola vez.
  if (yo.fecha) return { fecha: yo.fecha, repetido: true, opciones: [yo.fecha] };

  if (cadena_(yo.cadena).sorteo_abierto !== 'SI') throw new Error('El sorteo todavía no está abierto.');

  var gente = deCadena_(todos, yo.cadena);
  var libres = libres_(gente);
  if (!libres.length) throw new Error('No quedan fechas disponibles. Avisa al administrador.');

  var elegida = libres[Math.floor(Math.random() * libres.length)];
  var turno = gente.reduce(function (max, g) { return Math.max(max, Number(g.turno) || 0); }, 0) + 1;

  yo.fecha = elegida;
  yo.turno = String(turno);
  yo.entregado = 'NO';
  yo.sorteado_el = ahora_();
  guardar_(yo);
  SpreadsheetApp.flush();

  return { fecha: elegida, repetido: false, opciones: libres };
}

/** Con N integrantes en la cadena solo participan las primeras N fechas. */
function libres_(gente) {
  var ocupadas = gente.map(function (g) { return g.fecha; });
  return fechas_().slice(0, gente.length)
    .map(function (f) { return f.fecha; })
    .filter(function (f) { return ocupadas.indexOf(f) === -1; });
}

/* ---------- Administración ---------- */

function datosAdmin_() {
  var gente = integrantes_();
  gente.forEach(function (g) {
    if (!g.token) { g.token = nuevoToken_(); guardar_(g); }
  });
  return {
    cadenas: cadenas_().map(function (c) {
      var o = {};
      COLS_CADENA.forEach(function (k) { o[k] = c[k]; });
      return o;
    }),
    fechas: fechas_(),
    integrantes: gente.map(function (g) {
      return { token: g.token, nombre: g.nombre, fecha: g.fecha, turno: g.turno, entregado: g.entregado === 'SI', cadena: g.cadena };
    })
  };
}

function agregar_(idCadena, nombre) {
  var cadena = cadena_(idCadena);
  nombre = limpiar_(nombre);
  if (!nombre) throw new Error('Escribe un nombre.');
  var gente = deCadena_(integrantes_(), cadena.id);
  if (gente.length >= MAX_CUPOS) throw new Error('Ya están los ' + MAX_CUPOS + ' cupos.');
  if (buscar_(gente, 'nombre', nombre)) throw new Error('Ese nombre ya existe en esta cadena. Para un segundo cupo usa, por ejemplo, "' + nombre + ' (2)".');
  var fila = hoja_('Integrantes').getLastRow() + 1;
  guardar_({ fila: fila, token: nuevoToken_(), nombre: nombre, entregado: 'NO', cadena: cadena.id });
}

function renombrar_(token, nombre) {
  var m = miembro_(token);
  nombre = limpiar_(nombre);
  if (!nombre) throw new Error('Escribe un nombre.');
  var otro = buscar_(deCadena_(integrantes_(), m.cadena), 'nombre', nombre);
  if (otro && otro.token !== token) throw new Error('Ese nombre ya existe.');
  m.nombre = nombre;
  guardar_(m);
}

function eliminar_(token) {
  var m = miembro_(token);
  if (m.entregado === 'SI') throw new Error('Ya recibió el ahorro. Desmárcalo antes de eliminar.');
  hoja_('Integrantes').deleteRow(m.fila);
}

/** Asigna una fecha a mano. Si otra persona de la cadena la tiene, se intercambian. */
function asignar_(token, fecha) {
  var m = miembro_(token);
  if (!buscar_(fechas_(), 'fecha', fecha)) throw new Error('Esa fecha no está en el calendario.');
  var otro = buscar_(deCadena_(integrantes_(), m.cadena), 'fecha', fecha);
  if (otro && otro.token === token) return;
  if (m.entregado === 'SI' || (otro && otro.entregado === 'SI')) {
    throw new Error('No se puede mover una fecha ya entregada. Desmárcala primero.');
  }
  var anterior = m.fecha;
  m.fecha = fecha;
  guardar_(m);
  if (otro) { otro.fecha = anterior; guardar_(otro); }
}

function liberar_(token) {
  var m = miembro_(token);
  if (m.entregado === 'SI') throw new Error('Ya recibió el ahorro. Desmárcalo primero.');
  m.fecha = ''; m.turno = ''; m.sorteado_el = '';
  guardar_(m);
}

function entregado_(token, valor) {
  var m = miembro_(token);
  if (valor && !m.fecha) throw new Error('Todavía no tiene fecha.');
  m.entregado = valor ? 'SI' : 'NO';
  m.entregado_el = valor ? ahora_() : '';
  guardar_(m);
}

function nuevoEnlace_(token) {
  var m = miembro_(token);
  m.token = nuevoToken_();
  guardar_(m);
}

function abrir_(idCadena, valor) {
  var cadena = cadena_(idCadena);
  if (valor) {
    var n = deCadena_(integrantes_(), cadena.id).length;
    if (n < 2) throw new Error('Agrega al menos 2 integrantes.');
    if (n > Math.min(MAX_CUPOS, fechas_().length)) throw new Error('Hay más integrantes que fechas.');
  }
  cadena.sorteo_abierto = valor ? 'SI' : 'NO';
  guardarCadena_(cadena);
}

function ajustes_(idCadena, a) {
  var cadena = cadena_(idCadena);
  a = a || {};
  cadena.nombre = limpiar_(a.nombre) || 'Cadena' + cadena.id;
  cadena.titulo = limpiar_(a.titulo, 60) || '¡Cadena de Ahorro ' + cadena.id + '!';
  cadena.aporte = String(Math.max(0, Math.round(Number(a.aporte) || 0)));
  cadena.quien_recibe_aporta = a.quien_recibe_aporta === 'SI' ? 'SI' : 'NO';
  guardarCadena_(cadena);
}

/** El calendario es común: el cambio aplica a todas las cadenas. */
function cambiarFecha_(cupo, nueva) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nueva)) throw new Error('Fecha no válida.');
  var fechas = fechas_();
  var actual = buscar_(fechas, 'cupo', String(cupo));
  if (!actual) throw new Error('Cupo no encontrado.');
  if (actual.fecha === nueva) return;
  if (buscar_(fechas, 'fecha', nueva)) throw new Error('Esa fecha ya está en el calendario.');
  var afectados = integrantes_().filter(function (g) { return g.fecha === actual.fecha; });
  hoja_('Fechas').getRange(actual.fila, 2).setValue(nueva);
  afectados.forEach(function (g) { g.fecha = nueva; guardar_(g); });
}

function reiniciar_(idCadena) {
  var cadena = cadena_(idCadena);
  var gente = deCadena_(integrantes_(), cadena.id);
  if (gente.some(function (g) { return g.entregado === 'SI'; })) {
    throw new Error('Ya hay entregas registradas. No se puede reiniciar.');
  }
  gente.forEach(function (g) {
    g.fecha = ''; g.turno = ''; g.sorteado_el = '';
    guardar_(g);
  });
  cadena.sorteo_abierto = 'NO';
  guardarCadena_(cadena);
}

/* ---------- Utilidades ---------- */

function validarClave_(clave) {
  var cache = CacheService.getScriptCache();
  var fallos = Number(cache.get('fallos')) || 0;
  if (fallos >= 5) throw new Error('Demasiados intentos fallidos. Espera 10 minutos.');
  var props = PropertiesService.getScriptProperties();
  var guardada = props.getProperty('CLAVE');
  if (!guardada) throw new Error('Falta definir la clave: menú Sorteo de la hoja.');
  if (!clave || resumen_(props.getProperty('SAL') + clave) !== guardada) {
    cache.put('fallos', String(fallos + 1), 600);
    throw new Error('Clave incorrecta.');
  }
  cache.remove('fallos');
}

function resumen_(texto) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function conBloqueo_(fn) {
  // Evita que dos giros simultáneos reciban la misma fecha.
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function hoja_(nombre) {
  var h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if (!h) throw new Error('Falta la hoja "' + nombre + '". Usa el menú Sorteo > Preparar hojas.');
  return h;
}

function crearHoja_(ss, nombre, encabezados, filas) {
  if (ss.getSheetByName(nombre)) return;
  var h = ss.insertSheet(nombre);
  h.getRange(1, 1, 100, encabezados.length).setNumberFormat('@'); // todo como texto
  h.getRange(1, 1, 1, encabezados.length).setValues([encabezados]);
  if (filas.length) h.getRange(2, 1, filas.length, encabezados.length).setValues(filas);
  h.setFrozenRows(1);
}

function leer_(nombre, columnas) {
  var h = hoja_(nombre);
  var ultima = h.getLastRow();
  if (ultima < 2) return [];
  return h.getRange(2, 1, ultima - 1, columnas.length).getValues().map(function (v, i) {
    var o = { fila: i + 2 };
    columnas.forEach(function (c, j) { o[c] = texto_(v[j]); });
    return o;
  });
}

/** Si alguien escribe una fecha a mano, Sheets la convierte: aquí se normaliza. */
function texto_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  }
  return String(v === null || v === undefined ? '' : v).trim();
}

function integrantes_() {
  return leer_('Integrantes', COLS).filter(function (g) { return g.nombre; }).map(function (g) {
    if (!g.cadena) g.cadena = '1'; // filas de la versión anterior
    return g;
  });
}

function deCadena_(gente, id) {
  return gente.filter(function (g) { return g.cadena === id; });
}

function fechas_() {
  return leer_('Fechas', ['cupo', 'fecha']).filter(function (f) { return f.fecha; });
}

function cadenas_() {
  var lista = leer_('Cadenas', COLS_CADENA).filter(function (c) { return c.id; });
  if (!lista.length) throw new Error('La hoja "Cadenas" está vacía.');
  return lista;
}

function cadena_(id) {
  var c = buscar_(cadenas_(), 'id', String(id));
  if (!c) throw new Error('Cadena no encontrada.');
  return c;
}

function guardarCadena_(c) {
  var rango = hoja_('Cadenas').getRange(c.fila, 1, 1, COLS_CADENA.length);
  rango.setNumberFormat('@');
  rango.setValues([COLS_CADENA.map(function (k) { return c[k] || ''; })]);
}

function guardar_(m) {
  var rango = hoja_('Integrantes').getRange(m.fila, 1, 1, COLS.length);
  rango.setNumberFormat('@');
  rango.setValues([COLS.map(function (c) { return m[c] || ''; })]);
}

function miembro_(token) {
  var m = token && buscar_(integrantes_(), 'token', token);
  if (!m) throw new Error('Integrante no encontrado.');
  return m;
}

function buscar_(lista, campo, valor) {
  for (var i = 0; i < lista.length; i++) if (lista[i][campo] === valor) return lista[i];
  return null;
}

function limpiar_(s, largo) {
  // Quita caracteres iniciales que la hoja interpretaría como fórmula.
  return String(s || '').replace(/^[\s=+\-@]+/, '').trim().slice(0, largo || 40);
}

function nuevoToken_() {
  return Utilities.getUuid().replace(/-/g, '');
}

function ahora_() {
  return Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd HH:mm');
}
