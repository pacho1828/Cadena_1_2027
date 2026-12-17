// Pega aquí la URL de tu aplicación web de Apps Script (termina en /exec).
const API_URL = "https://script.google.com/macros/s/AKfycbz-aw9NGytg2LmR_14ED5MZpUYUx1nuGCrYbvWDImwzPhoXIUUyvtJS2rZBuqozPSOyeQ/exec";
                

async function api(datos) {
  if (!API_URL.startsWith("https://")) {
    throw new Error("Falta configurar la URL en config.js (ver README).");
  }
  // Se envía como texto plano (sin cabeceras) para que Apps Script lo acepte sin bloqueo CORS.
  const res = await fetch(API_URL, { method: "POST", body: JSON.stringify(datos) });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error);
  return json.data;
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
  "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function fechaLarga(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return `${DIAS[new Date(a, m - 1, d).getDay()]} ${d} de ${MESES[m - 1]} de ${a}`;
}

function fechaCorta(iso) {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MESES[m - 1].slice(0, 3)}`;
}

function el(etiqueta, texto, clase) {
  const n = document.createElement(etiqueta);
  if (texto !== undefined) n.textContent = texto;
  if (clase) n.className = clase;
  return n;
}
