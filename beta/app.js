// BETA: conectada EXCLUSIVAMENTE al proyecto de pruebas (fuerza-y-ritmo-pruebas). No debe apuntar nunca al de producción.
const SUPA = "https://qqyedigitphvitejquxo.supabase.co";
const CLAVE = "sb_publishable_RFPOOdGh5vEkjk3IW6WqHA_FLGgffFi";   // clave pública; los datos los protegen las reglas de las tablas
// Barrera de arranque: esta beta solo funciona contra el proyecto de pruebas, desde la ruta /beta/ y con la clave publishable de ese proyecto.
// Si alguien copia aquí archivos de la versión oficial (o al revés), la aplicación se detiene antes de hacer ninguna petición.
(() => {
  const URL_PRUEBAS = "https://qqyedigitphvitejquxo.supabase.co", CLAVE_PRUEBAS_INICIO = "sb_publishable_RFPOOd";
  const mal = SUPA !== URL_PRUEBAS || !CLAVE.startsWith(CLAVE_PRUEBAS_INICIO) || !location.pathname.includes("/beta/");
  if (!mal) return;
  document.addEventListener("DOMContentLoaded", () => {
    document.body.innerHTML = '<main style="font:16px/1.4 -apple-system,system-ui,sans-serif;padding:24px;max-width:34em;margin:auto"><h1>Beta detenida</h1><p>La configuración de esta beta no coincide con el entorno de pruebas, así que no se ha iniciado para no tocar datos reales. No se ha enviado ninguna petición.</p></main>';
  });
  throw new Error("Beta detenida: configuración distinta del proyecto de pruebas");
})();

const DIAS = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];
const NOMBRES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const PISTAS = ["Ej.: Pierna — sentadilla 5×5, peso muerto 3×5", "Ej.: Correr 8 km suave", "Ej.: Torso — press banca 4×8",
                "Ej.: Descanso activo, movilidad 20 min", "Ej.: Series 6×400 m", "Ej.: Tirada larga 15 km", "Ej.: Descanso"];
// Fuerza: kg × reps. Carrera y natación: metros y tiempo, con el ritmo por km o por 100 m
const TIPOS = {
  fuerza: { nombre: "Fuerza" },
  carrera: { nombre: "Carrera", porMetros: 1000, sufijo: "/km" },
  natacion: { nombre: "Natación", porMetros: 100, sufijo: "/100 m" },
  movilidad: { nombre: "Movilidad" }
};
// Ejercicios habituales que se proponen al buscar; al elegirlos se crean con su tipo
const SUGERIDOS = [
  ["Crol", "natacion"], ["Espalda", "natacion"], ["Braza", "natacion"], ["Mariposa", "natacion"], ["Estilos", "natacion"],
  ["Crol técnica", "natacion"], ["Patada crol con tabla", "natacion"], ["Patada espalda", "natacion"], ["Patada braza", "natacion"],
  ["Crol con pull buoy", "natacion"], ["Crol con palas", "natacion"], ["Remada (sculling)", "natacion"], ["Calentamiento natación", "natacion"], ["Vuelta a la calma natación", "natacion"],
  ["Series", "carrera"], ["Rodaje", "carrera"], ["Fartlek", "carrera"], ["Cuestas", "carrera"], ["Tirada larga", "carrera"], ["Trote de recuperación", "carrera"], ["Calentamiento carrera", "carrera"],
  ["Press banca", "fuerza"], ["Sentadilla", "fuerza"], ["Peso muerto", "fuerza"], ["Press militar", "fuerza"], ["Dominadas", "fuerza"], ["Remo con barra", "fuerza"], ["Hip thrust", "fuerza"], ["Zancadas", "fuerza"],
  ["Movilidad de cadera 90/90", "movilidad"], ["Gato-camello", "movilidad"], ["Rotaciones torácicas", "movilidad"], ["Estiramiento de isquios", "movilidad"],
  ["Estiramiento de cuádriceps", "movilidad"], ["Estiramiento de gemelo", "movilidad"], ["Movilidad de tobillo", "movilidad"], ["Movilidad de hombro con pica", "movilidad"],
  ["Paloma (pigeon)", "movilidad"], ["Foam roller", "movilidad"]
];
const $ = id => document.getElementById(id);

// ---------- Almacenamiento local (funciona sin conexión) ----------
// La beta (carpeta /beta/ en la misma web) comparte el navegador con la principal: guarda todo con su propio prefijo.
// «beta2:» sustituye a «beta:» (que apuntaba a producción): las sesiones, cambios pendientes y datos antiguos de «beta:» NO se leen ni se borran.
const BETA = location.pathname.includes("/beta/"), PREFIJO = BETA ? "beta2:" : "";
const VERSION_VISIBLE = "26";   // la versión que se ve en la app (fija); la interna es VERSION_APP
// La sesión es común a las pestañas de esta versión; los datos locales pertenecen
// a una cuenta concreta durante toda la vida de la página. Cambiar de cuenta recarga.
let errorAlmacenamiento = false;
const leerGeneral = k => { try { return JSON.parse(localStorage.getItem(PREFIJO + k)); } catch { return null; } };
const cuentaLocal = leerGeneral("sesion-v1")?.user_id || null;
const duenoAnterior = leerGeneral("entrenos-dueno");
const claveCuenta = k => PREFIJO + "cuenta:" + cuentaLocal + ":" + k;
const leer = k => {
  if (k === "sesion-v1" || k === "entrenos-dueno") return leerGeneral(k);
  if (!cuentaLocal) return null;
  try {
    const propia = localStorage.getItem(claveCuenta(k));
    if (propia !== null) return JSON.parse(propia);
    // Compatibilidad sin borrar la copia antigua: únicamente su dueño puede leerla.
    if (duenoAnterior === cuentaLocal) return leerGeneral(k);
  } catch { errorAlmacenamiento = true; }
  return null;
};
const escribir = (k, v) => {
  const global = k === "sesion-v1" || k === "entrenos-dueno";
  if (!global && !cuentaLocal) return false;
  try {
    // null se conserva en claves de cuenta para no resucitar un valor antiguo.
    if (global && v === null) localStorage.removeItem(PREFIJO + k);
    else localStorage.setItem(global ? PREFIJO + k : claveCuenta(k), JSON.stringify(v));
  } catch {
    errorAlmacenamiento = true;
    if (k === "sesion-v1") throw new Error("No se puede guardar la sesión en este dispositivo. Revisa el espacio disponible.");
    return false;
  }
  if (!global && CLAVES_EXTRA.has(k)) marcarExtra();
  return true;
};
// Datos de cada día que no son series (ejercicios añadidos aún sin series, entrenos y partes vacíos, su descripción,
// su letra y su posición): se guardan en el día (tabla entrenos, columna extra) para verlos igual en todos los dispositivos
const CLAVES_EXTRA = new Set(["orden-grupos-v1", "orden-partes-v1", "pos-partes-v1","bloques-vacios-v1", "bloques-v1", "sesiones-v1", "espera-grupo-v1", "partes-v1", "espera-parte-v1", "espera-nota-v1", "espera-letra-v1", "espera-antes-v1", "nombres-hist-v1"]);
if (BETA) { document.documentElement.classList.add("beta"); document.title = "Fuerza y Ritmo β"; document.querySelector('meta[name="apple-mobile-web-app-title"]').content = "Fuerza y Ritmo β"; }

// Cada tabla se sincroniza por cuenta; los cambios locales en conflicto se conservan.
// El orden importa al subir: primero ejercicios y plantillas, después las series que los usan.
const TABLAS = {
  ejercicios: { clave: "id", conflicto: "id", campos: ["id", "user_id", "nombre", "tipo", "video_url", "notas", "rm", "compartido", "zonas", "medidas", "regiones", "tecnica", "borrado", "actualizado"] },
  personales: { clave: "ejercicio_id", conflicto: "user_id,ejercicio_id", campos: ["ejercicio_id", "rm", "medida", "lado", "ref_reps", "actualizado"] },   // v345: ref_reps (MEJ-RM-001), opcional
  ciclos: { clave: "id", conflicto: "id", campos: ["id", "ejercicio_id", "numero", "rm_inicio", "peso_inicial", "incremento", "reps_reset", "importadas", "cerrado", "borrado", "actualizado"] },
  plantillas: { clave: "id", conflicto: "id", campos: ["id", "nombre", "items", "borrado", "actualizado"] },
  mesociclos: { clave: "id", conflicto: "id", campos: ["id", "nombre", "inicio", "semanas", "dias", "progresion", "descarga", "notas", "borrado", "actualizado"] },
  series: { clave: "id", conflicto: "id", campos: ["id", "fecha", "ejercicio_id", "orden", "peso", "reps", "distancia", "tiempo", "descanso", "hecha", "grupo", "meso_id", "bloque_id", "ronda", "rec_dist", "pct", "pct_ref", "ciclo_id", "calentamiento", "desnivel_pos", "desnivel_neg", "ritmo_ajustado", "fc_media", "fc_max", "cadencia", "fc_pico", "fc_hist", "seccion", "por_lado", "nota", "letra_nueva", "max_tiempo", "max_reps", "copia", "rango_min", "rango_max", "borrado", "actualizado"] },
  entrenos: { clave: "fecha", conflicto: "user_id,fecha", campos: ["fecha", "html", "texto", "rpe", "sensacion", "extra", "actualizado"] },
  molestias: { clave: "id", conflicto: "id", campos: ["id", "zona", "descripcion", "inicio", "estado", "borrado", "actualizado"] },
  listas: { clave: "id", conflicto: "id", campos: ["id", "nombre", "items", "siguiente", "orden", "borrado", "actualizado"], opcional: true },   // v344: «orden» (MEJ-LISTAS-005), opcional: ver COLUMNAS_OPCIONALES
  carreras: { clave: "id", conflicto: "id", campos: ["id", "nombre", "fecha", "lugar", "distancia", "tiempo", "chip", "pos_general", "total_general", "categoria", "pos_categoria", "total_categoria", "desnivel_pos", "fc_media", "notas", "enlace", "previsto", "borrado", "actualizado"] }
};
const DEFECTOS = { pct_ref: "", ref_reps: 0, medida: "", lado: false, extra: {}, seccion: "", por_lado: false, nota: "", letra_nueva: false, max_tiempo: false, max_reps: false, rango_min: 0, rango_max: 0, fecha: null, lugar: "", categoria: "", enlace: "", fc_hist: [], tipo: "fuerza", hecha: true, grupo: "", meso_id: "", bloque_id: "", ciclo_id: "", importadas: [], cerrado: false, compartido: false, medidas: [], regiones: [], tecnica: false, items: [], dias: {}, descarga: {}, zonas: [], calentamiento: false, inicio: null, zona: "", descripcion: "", estado: "activa", nombre: "", video_url: "", notas: "", html: "", texto: "", sensacion: "", borrado: false };
let sesion = leer("sesion-v1");                 // {access_token, refresh_token, expires_at, user_id, email}
let perfil = leer("perfil-v1");                 // {aprobado, es_admin, email}
let usuarios = perfil?.es_admin && perfil?.aprobado ? (leer("usuarios-v1") || []) : [];        // solo para el administrador (se guarda para no verla vacía al abrir)
// Única regla de cliente para todo lo de «Usuarios» (ajustes, contadores, avisos): administrador APROBADO.
// No depende de edita_catalogo. Es solo presentación: la autorización real la siguen dando las políticas RLS del servidor.
function esAdminAprobado() { return !!perfil && perfil.aprobado === true && perfil.es_admin === true; }
// Muestra u oculta la sección «Usuarios» (hidden + inert) y, si no procede, borra su contenido y su contador del DOM.
// Solo toca el DOM: se puede llamar desde cualquier render, navegación, cambio de perfil o cierre de sesión.
function actualizarVisibilidadUsuarios() {
  const sec = document.getElementById("bloqueUsuarios");
  if (!sec) return;
  const permitido = esAdminAprobado();
  sec.inert = !permitido;
  if (!permitido) {
    sec.hidden = true;
    const lista = document.getElementById("listaUsuarios"), n = sec.querySelector(".sec-n");
    if (lista) lista.textContent = "";
    if (n) n.textContent = "";
  }
  // INC-AJUSTES-002 (v248): el panel administrativo de Sugerencias sigue la misma regla. El ENVÍO de sugerencias (#sugPie, #sugAyuda, #dlgSug) es otra función y no depende de esto.
  const sug = document.getElementById("bloqueSug");
  if (sug) {
    sug.inert = !permitido;
    if (!permitido) {
      sug.hidden = true;
      const l = document.getElementById("listaSug"), c = sug.querySelector(".sec-n");
      if (l) l.textContent = "";
      if (c) c.textContent = "";
      try { sugerencias = []; } catch { /* aún no inicializada: no hay nada que vaciar */ }
    }
  }
}
let db = leer("datos-v2") || { entrenos: leer("entrenos-v1") || {} };
Object.keys(TABLAS).forEach(t => { db[t] = Object.assign(Object.create(null), db[t] || {}); });
let cursores = leer("cursores-v4") || {};       // v4: primera lectura completa con paginación, sin borrar la copia local
let enEspera = leer("bloques-v1") || {};
// Entrenos del día aún sin series (fecha -> nombres) y en qué entreno va cada ejercicio añadido sin series (fecha|id -> nombre)
let gruposPlegados = {};   // los grupos y partes empiezan plegados en cada apertura
let carrerasPlegadas = leer("carrera-plegado-v1") || {};
let sesionesVacias = leer("sesiones-v1") || {}, esperaGrupo = leer("espera-grupo-v1") || {};
// Partes de cada entreno aún sin series (fecha|entreno -> nombres) y la parte de cada ejercicio añadido sin series (fecha|id -> parte)
let partesVacias = leer("partes-v1") || {}, esperaParte = leer("espera-parte-v1") || {};
// Bloques vacíos (aún sin ejercicios): «fecha|id» → { g: entreno, p: parte, r: rondas }. Se suben con el día como lo demás
let bloquesVacios = leer("bloques-vacios-v1") || {};
const guardarVacios = () => escribir("bloques-vacios-v1", bloquesVacios);
// Orden EXPLÍCITO (v249, FASE_03 §3.1): nombres de los entrenos de cada día (fecha -> [nombre…]) y de las partes de cada entreno (fecha|entreno -> [nombre…]),
// tal como los dejó el usuario. Sin él, el orden sale de las series y un entreno o parte VACÍO (sin series) siempre acababa al final.
// Se sube con el día dentro de entrenos.extra (claves «og» y «op»). Los datos anteriores sin estas claves siguen mostrándose como siempre.
let ordenGrupos = leer("orden-grupos-v1") || {}, ordenPartes = leer("orden-partes-v1") || {};
// v250: posición de las partes SIN series (vacías, o solo con ejercicios sin series o bloques vacíos) respecto a los demás elementos del
// entreno: «fecha|entreno» -> { parte: clave del elemento delante del cual queda ("" = al final) }. Sin ella, esas partes se pintan al
// final como siempre. Se sube con el día en entrenos.extra (clave «pp»).
let posPartes = leer("pos-partes-v1") || {};
// Calcula esas posiciones a partir de una secuencia mixta del entreno: [{ t: "p", nombre }] o [{ t: "e", clave, dentro, conSeries }]
function calcPosPartes(tokens) {
  const conPos = new Set(tokens.filter(x => x.t === "e" && x.conSeries && x.dentro).map(x => x.dentro)), pos = {};
  tokens.forEach((x, i) => {
    if (x.t !== "p" || !x.nombre || conPos.has(x.nombre) || Object.hasOwn(pos, x.nombre)) return;
    const sig = tokens.slice(i + 1).find(y => y.t === "e" && (!y.dentro || conPos.has(y.dentro)));
    pos[x.nombre] = sig ? sig.clave : "";
  });
  return pos;
}
// Guarda las posiciones de un entreno; devuelve si han cambiado
function ponerPosPartes(k, pos) {
  const nuevo = pos && Object.keys(pos).length ? pos : null;
  if (JSON.stringify(posPartes[k] || null) === JSON.stringify(nuevo)) return false;
  if (nuevo) posPartes[k] = nuevo; else delete posPartes[k];
  return true;
}
// Partes de un entreno ya construidas (con nombre o tramos de sueltos): las partes sin series que tienen posición guardada se sacan,
// el orden explícito (op) se aplica a las demás y después se insertan delante de su elemento (o al final). Sin posición: como antes.
function colocarPartes(partes, op, pv, sinPos) {
  const conAncla = p => { const a = pv[p.nombre]; return a === "" || partes.some(x => x !== p && !(x.nombre && sinPos(x) && Object.hasOwn(pv, x.nombre)) && x.ids.includes(a)); };
  const fuera = partes.filter(p => p.nombre && sinPos(p) && pv && Object.hasOwn(pv, p.nombre) && conAncla(p));
  if (!fuera.length) return aplicarOrdenExplicito(partes, op, p => p.nombre);
  const resto = [];
  partes.forEach(p => {
    if (fuera.includes(p)) return;
    const u = resto[resto.length - 1];
    if (!p.nombre && u && !u.nombre) resto[resto.length - 1] = { nombre: "", ids: u.ids.concat(p.ids) };   // dos tramos de sueltos seguidos: uno solo
    else resto.push(p);
  });
  const r = aplicarOrdenExplicito(resto, op, p => p.nombre);
  aplicarOrdenExplicito(fuera, op, p => p.nombre).forEach(p => {
    const a = pv[p.nombre], i = a ? r.findIndex(x => x.ids.includes(a)) : -1;
    if (i < 0) { r.push(p); return; }
    const x = r[i], j = x.ids.indexOf(a);
    if (!x.nombre && j > 0) r.splice(i, 1, { nombre: "", ids: x.ids.slice(0, j) }, p, { nombre: "", ids: x.ids.slice(j) });
    else r.splice(i, 0, p);
  });
  return r;
}
// Coloca los elementos de «actual» que constan en «lista»: ocupan, en el orden de la lista, los huecos que ya ocupaban elementos conocidos;
// los que no constan (nuevos, de plantillas, etc.) no se mueven. Nombres duplicados: vale la primera posición.
function aplicarOrdenExplicito(actual, lista, nombre) {
  if (!Array.isArray(lista) || lista.length < 2) return actual;
  const pos = new Map(); lista.forEach((n, i) => { if (!pos.has(n)) pos.set(n, i); });
  const huecos = [], conocidos = [];
  actual.forEach((x, i) => { if (pos.has(nombre(x))) { huecos.push(i); conocidos.push(x); } });
  conocidos.sort((a, b) => pos.get(nombre(a)) - pos.get(nombre(b)));
  const r = actual.slice(); huecos.forEach((h, k) => { r[h] = conocidos[k]; });
  return r;
}
const guardarSesiones = () => { escribir("orden-grupos-v1", ordenGrupos); escribir("orden-partes-v1", ordenPartes); escribir("pos-partes-v1", posPartes);escribir("sesiones-v1", sesionesVacias); escribir("espera-grupo-v1", esperaGrupo); escribir("partes-v1", partesVacias); escribir("espera-parte-v1", esperaParte); };
// Nombres de las partes de un entreno: las que tienen series y las creadas vacías
const nombresPartes = (fecha, grupo) => [...new Set(seriesDelDia(fecha).filter(s => (s.grupo || "") === grupo).map(s => s.seccion || "").concat(partesVacias[fecha + "|" + grupo] || []))];        // fecha -> ejercicios añadidos que aún no tienen series
let porta = leer("portapapeles-v1");            // lo último copiado: {nombre, html, items}
const guardarLocal = () => { escribir("datos-v2", db); escribir("cursores-v4", cursores); };
const guardarEspera = () => escribir("bloques-v1", enEspera);

const estado = $("estado");
const setEstado = (t, err) => { estado.textContent = errorAlmacenamiento ? "No se ha podido guardar todo en este dispositivo. Exporta una copia desde Ajustes antes de cerrarlo." : t; estado.classList.toggle("error", !!err || errorAlmacenamiento); };

// ---------- Fechas, números y tiempos ----------
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const deIso = s => { const p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const lunesDe = d => { const l = new Date(d.getFullYear(), d.getMonth(), d.getDate()); l.setDate(l.getDate() - (l.getDay() + 6) % 7); return l; };
const sumarDias = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
const fmt = d => d.getDate() + " " + MESES[d.getMonth()];
const fechaCorta = s => { const d = deIso(s); return fmt(d) + (d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : ""); };
const n0 = v => +v || 0;
const num = n => (+n).toLocaleString("es-ES", { maximumFractionDigits: 2 });
const fmtTiempo = seg => {
  const s = Math.round(n0(seg)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
};
// Unidad de distancia (Plan → Ajustes): automática (km desde 3 km), siempre metros o siempre km
let UNIDAD = (leer("ajustes-v1") || {}).unidad || "auto";
const enKm = () => UNIDAD === "km";
const fmtDist = m => UNIDAD === "km" || (UNIDAD !== "m" && n0(m) >= 3000) ? num(Math.round(n0(m) / 10) / 100) + " km" : num(n0(m)) + " m";
// Leer una distancia escrita: «5 km», «400 m» o solo el número en la unidad elegida
function leerDist(txt) {
  const t = norm(String(txt || "")).replace(",", "."), n = parseFloat(t);
  if (!(n > 0)) return 0;
  if (/km/.test(t)) return Math.round(n * 1000);
  if (/m\b|metro/.test(t)) return Math.round(n);
  return Math.round(enKm() ? n * 1000 : n);
}
const distCampo = m => n0(m) > 0 ? (enKm() ? num(n0(m) / 1000) : String(n0(m))) : "";   // valor para rellenar un campo
const UD = () => enKm() ? "km" : "metros";
const fmtSegs = seg => n0(seg) > 0 && n0(seg) < 60 ? n0(seg) + " s" : fmtDuracion(seg);
const fmtDuracion = seg => n0(seg) % 60 === 0 && n0(seg) < 3600 ? n0(seg) / 60 + " min" : fmtTiempo(seg);
// "3:40", "3,40", "3'40" o "1:02:30"; un número solo son minutos
function leerTiempo(txt) {
  const t = (txt || "").trim();
  if (!t) return 0;
  const partes = t.split(/[:.,'´’"”]+/).filter(Boolean).map(Number);
  if (partes.some(isNaN)) return NaN;
  if (partes.length === 1) return Math.round(partes[0] * 60);
  return partes.reduce((acc, p) => acc * 60 + p, 0);
}
// Movilidad: un número solo son segundos («45»), «2 min» son minutos y «1:30» minutos y segundos
function leerSegs(txt) {
  const t = (txt || "").trim().toLowerCase();
  if (!t) return 0;
  let m = t.match(/^(\d+(?:[.,]\d+)?)\s*(s|seg|segundos?)?$/);
  if (m) return Math.round(parseFloat(m[1].replace(",", ".")));
  m = t.match(/^(\d+(?:[.,]\d+)?)\s*(m|min|minutos?)$/);
  if (m) return Math.round(parseFloat(m[1].replace(",", ".")) * 60);
  return leerTiempo(t);
}
// Descanso: "1:30" o "2,00"; un número solo hasta 15 son minutos y más son segundos
function leerDescanso(txt) {
  const t = (txt || "").trim();
  if (!t) return 0;
  if (/[:.,'´’"”]/.test(t)) return leerTiempo(t);
  const n = Number(t);
  if (isNaN(n)) return NaN;
  return Math.round(n <= 15 ? n * 60 : n);
}
// Recuperación: tiempo, distancia, o ambas (p. ej. «300 m · 1:30» de una carrera importada)
function leerRecuperacion(txt) {
  const t = (txt || "").trim();
  const partes = t.split(/\s*(?:·|\+)\s*/).filter(Boolean);
  if (partes.length === 2) {
    let distancia = null, tiempo = null;
    for (const parte of partes) {
      const md = parte.match(/^(\d+(?:[.,]\d+)?)\s*m(?:etros?)?$/i);
      if (md && distancia === null) distancia = parseFloat(md[1].replace(",", "."));
      else if (!md && tiempo === null) tiempo = leerDescanso(parte);
      else return null;
    }
    return distancia > 0 && tiempo > 0 && !isNaN(tiempo) ? { descanso: tiempo, rec_dist: distancia } : null;
  }
  const m = t.match(/^(\d+(?:[.,]\d+)?)\s*m(?:etros?)?$/i);
  if (m) return { descanso: 0, rec_dist: parseFloat(m[1].replace(",", ".")) };
  const d = leerDescanso(t);
  return isNaN(d) ? null : { descanso: d, rec_dist: 0 };
}
const norm = t => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const compacto = t => norm(t).replace(/\s+/g, "");   // para buscar «300m» y encontrar «Series 300 m»
const nuevoId = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
// v348: Semana se muestra SIEMPRE con un solo día y una tira de días. La lista de días plegables («semana completa») sigue en el código, sin interfaz, tras este ajuste interno.
const SEMANA_COMPLETA = false;
let desplazamiento = 0;   // semanas respecto a la actual
// Día abierto a pantalla completa: se recuerda si se abrió hoy (al día siguiente la app vuelve a la semana)
let diaAbierto = (g => g && g.abierto === iso(new Date()) ? g.id : null)(leer("dia-abierto-v1"));
if (diaAbierto) desplazamiento = Math.round((lunesDe(deIso(diaAbierto)) - lunesDe(new Date())) / 6048e5);
const lunesVista = () => sumarDias(lunesDe(new Date()), desplazamiento * 7);

// ---------- Texto del día: solo saltos de línea y negrita ----------
function limpiar(html) {
  const tpl = document.createElement("template");
  tpl.innerHTML = String(html || "");
  const salida = document.createElement("div");
  (function copiar(origen, destino) {
    origen.childNodes.forEach(n => {
      if (n.nodeType === 3) { destino.appendChild(document.createTextNode(n.nodeValue)); return; }
      if (n.nodeType !== 1) return;
      const tag = n.tagName;
      if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "SVG", "MATH"].includes(tag)) return;
      const peso = n.style && n.style.fontWeight;
      let nuevo = null;
      if (tag === "BR") { destino.appendChild(document.createElement("br")); return; }
      if (tag === "B" || tag === "STRONG" || peso === "bold" || +peso >= 600) nuevo = document.createElement("b");
      else if (tag === "DIV" || tag === "P") nuevo = document.createElement("div");
      if (nuevo) { copiar(n, nuevo); destino.appendChild(nuevo); } else copiar(n, destino);
    });
  })(tpl.content, salida);
  return salida.innerHTML;
}
const aTexto = html => { const t = document.createElement("div"); t.innerHTML = limpiar(String(html || "")).replace(/<br>/g, "\n").replace(/<div>/g, "\n"); return t.textContent.replace(/^\n/, ""); };
const marcarVacio = ed => ed.classList.toggle("vacio", ed.textContent.trim() === "");

// ---------- Datos derivados: ejercicios, series y récords ----------
const vivos = tabla => Object.values(db[tabla]).filter(x => !x.borrado);
// Catálogo común: lo editan el administrador y quien él autorice; los ejercicios privados, su dueño
const puedeEditarCatalogo = () => !!(perfil && perfil.aprobado && (perfil.es_admin || perfil.edita_catalogo));
const editable = e => !!e && (!e.compartido || puedeEditarCatalogo());
// Quitar algo del catálogo común (borrarlo o dejar de compartirlo) solo puede hacerlo el administrador
const puedeQuitarDelCatalogo = e => !!e && (!e.compartido || !!(perfil && perfil.es_admin));
// Crear ejercicios (privados o compartidos) es una capacidad del CATÁLOGO: solo el administrador y quien tenga edita_catalogo.
// Todos los usuarios aprobados pueden usar los ejercicios existentes y editar los valores de sus series (metros, tiempos, pesos…).
const puedeCrearEjercicios = () => puedeEditarCatalogo();
// v266 (beta derivada de la oficial v265): catálogo ÚNICO (el proyecto de pruebas solo admite ejercicios comunes creados por quien edita el catálogo). La oficial permite además ejercicios personales (P2); aquí todo ejercicio nuevo es común.
const creaComun = () => true;
class FaltaEjercicio extends Error {
  constructor(nombre) {
    super("«" + nombre + "» no está en el catálogo y tu cuenta no puede crear ejercicios. Elige uno existente o pide al administrador que lo añada.");
    this.name = "FaltaEjercicio"; this.ejercicio = nombre;
  }
}
// Comprueba, ANTES de escribir nada, que existen todos los ejercicios necesarios (los autorizados pueden crearlos).
function exigirEjercicios(lista) {
  if (puedeCrearEjercicios()) return;
  const falta = lista.find(([n, t]) => !vivos("ejercicios").some(e => compacto(e.nombre) === compacto(n)));
  if (falta) { setEstado("«" + falta[0] + "» no está en el catálogo y tu cuenta no puede crear ejercicios. No se ha guardado nada.", true); throw new FaltaEjercicio(falta[0]); }
}
// Variantes por formato de origen: se llaman antes de escribir cualquier plantilla o serie, para no dejar importaciones a medias.
const ejerciciosDeItemsCompartidos = plantillas => plantillas.flatMap(p => p.items.flatMap(it => it.bloque ? it.tramos.map(t => [t.ejercicio, t.tipo]) : [[it.ejercicio, it.tipo]]));
const exigirImportados = items => exigirEjercicios(items.flatMap(it => it.bloque ? it.tramos : [it]).filter(e => !catalogoElegidoIA.get(e)).map(e => [e.ejercicio, e.tipo]));
function aplicarPermisosCatalogo() { const b = $("nuevoEj"); if (b) b.hidden = !puedeCrearEjercicios(); }
const ejercicioVivo = id => { const e = db.ejercicios[id]; return e && !e.borrado ? e : null; };
const tipoDe = id => { const e = db.ejercicios[id]; return e && TIPOS[e.tipo] ? e.tipo : "fuerza"; };
const esDistancia = tipo => tipo === "carrera" || tipo === "natacion";
// v262 (MEJ-MEDIDA-001, adenda 6): magnitudes que admite la FICHA (qué campos ofrece el formulario al programar y registrar). Son
// adicionales al tipo, que no cambia. Lista vacía = las de siempre según el tipo: los ejercicios antiguos se comportan exactamente igual
// y no se les atribuye ninguna capacidad que no conste. Carrera y natación siguen con distancia y tiempo (no se configuran aquí).
// Es distinto de la «medida de progreso» (personales.medida), que sigue decidiendo los récords de los ejercicios sin medidas propias.
const MAGNITUDES = { reps: "Repeticiones", tiempo: "Tiempo", carga: "Carga (kg)", distancia: "Distancia" };
const MAGNITUDES_TIPO = { fuerza: ["reps", "tiempo", "carga", "distancia"], movilidad: ["reps", "tiempo"] };
const MEDIDAS_BASE = { fuerza: ["reps", "tiempo", "carga"], movilidad: ["reps", "tiempo"] };
const medidasPropias = id => { const e = db.ejercicios[id], ok = MAGNITUDES_TIPO[tipoDe(id)] || []; return e && Array.isArray(e.medidas) ? ok.filter(m => e.medidas.includes(m)) : []; };
const medidasDe = id => { const p = medidasPropias(id); return p.length ? p : (MEDIDAS_BASE[tipoDe(id)] || []).slice(); };
const admite = (id, m) => medidasDe(id).includes(m);
// v371: un ejercicio de fuerza o movilidad cuya ficha admite tiempo pero NO repeticiones se mide solo por tiempo: no se ofrece escribir repeticiones (los datos ya guardados no se ocultan: ver las llamadas)
const soloTiempo = id => { const t = tipoDe(id), p = medidasPropias(id); return (t === "fuerza" || t === "movilidad") && p.includes("tiempo") && !p.includes("reps"); };
// INC-KG-001: las medidas efectivas de la ficha deciden si una serie nueva admite carga.
// La medida de progreso no decide los campos; carga/%/ciclo guardados siguen accesibles al editar.
const sinCarga = id => tipoDe(id) === "fuerza" && !admite(id, "carga");
const cargaGuardada = s => !!s && (n0(s.peso) > 0 || (n0(s.pct) > 0 && s.pct_ref !== "reps") || !!s.ciclo_id);   // v345: un % del máximo de repeticiones no es una carga
// Fuerza con distancia (granjero: carga + distancia, con el tiempo opcional): el récord se compara solo con la misma carga y distancia
const conDistFuerza = s => n0(s.distancia) > 0 && !esDistancia(tipoDe(s.ejercicio_id));
// ---------- v263: clasificación de ejercicios (Región y Técnica) ----------
// «Región» (Torso, Pierna, Cuerpo completo, Otros; vacío = «Sin clasificar») y «Técnica» las asigna el usuario EXPRESAMENTE en la ficha: nunca se
// infieren del nombre (los ejercicios existentes quedan sin clasificar). «Técnica» es una etiqueta o finalidad, no un tipo de medición: no cambia
// cómo se guardan las series, las medidas, los récords ni las estadísticas (ningún otro código lee estos campos). La región solo se asigna en
// ejercicios de fuerza. Un compuesto puede ser Torso + Pierna; «Cuerpo completo» y «Otros» son alternativas excluyentes. Necesita P8 en el servidor.
const REGIONES = { torso: "Torso", pierna: "Pierna", cuerpo_completo: "Cuerpo completo", otros: "Otros" };
const regionesDe = id => { const e = db.ejercicios[id]; return e && Array.isArray(e.regiones) ? Object.keys(REGIONES).filter(r => e.regiones.includes(r)) : []; };
const esTecnica = id => !!(db.ejercicios[id] || {}).tecnica;
function alternarRegion(actuales, r) {
  if (r === "cuerpo_completo" || r === "otros") return actuales.includes(r) ? [] : [r];
  const base = actuales.filter(x => x === "torso" || x === "pierna");
  return ["torso", "pierna"].filter(x => x === r ? !base.includes(r) : base.includes(x));
}
const filtroPorDefecto = () => ({ region: "", tecnica: false });
const leerFiltroClasif = clave => { const f = leer(clave); return f && typeof f === "object" ? { region: ["torso", "pierna", "cuerpo_completo", "otros", "sin"].includes(f.region) ? f.region : "", tecnica: !!f.tecnica } : filtroPorDefecto(); };
let filtroCat = leerFiltroClasif("filtro-clasif-cat-v1"), filtroSel = leerFiltroClasif("filtro-clasif-sel-v1");
// Sin soporte del servidor (P8) los filtros están ocultos y NO se aplican (no esconderían ejercicios sin que se vea por qué)
function coincideClasif(e, f) {
  if (!clasifOk() || (!f.region && !f.tecnica)) return true;
  const rg = regionesDe(e.id), okRegion = !f.region || (f.region === "sin" ? tipoDe(e.id) === "fuerza" && !rg.length : rg.includes(f.region));
  return okRegion && (!f.tecnica || esTecnica(e.id));
}
function pintarFiltroClasif(cont, est, clave, alCambiar) {
  cont.textContent = "";
  const chip = (texto, pulsado, alPulsar) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip chip-op clasif"; b.textContent = texto;
    b.setAttribute("aria-pressed", String(pulsado));
    b.addEventListener("click", () => { alPulsar(); escribir(clave, est); pintarFiltroClasif(cont, est, clave, alCambiar); alCambiar(); });
    cont.appendChild(b);
  };
  [["torso", "Torso"], ["pierna", "Pierna"], ["cuerpo_completo", "Cuerpo completo"], ["otros", "Otros"], ["sin", "Sin clasificar"]]
    .forEach(([k, t]) => chip(t, est.region === k, () => { est.region = est.region === k ? "" : k; }));
  chip("Técnica", est.tecnica, () => { est.tecnica = !est.tecnica; });
}
function aplicarClasificacionUI() {
  const ok = clasifOk();
  $("filtroClasif").hidden = !ok; $("selClasif").hidden = !ok;
  if (ok) { pintarFiltroClasif($("filtroClasif"), filtroCat, "filtro-clasif-cat-v1", () => pintarCatalogo()); pintarFiltroClasif($("selClasif"), filtroSel, "filtro-clasif-sel-v1", () => pintarSelector()); }
  try {
    pintarCatalogo();
    if ($("selector").open) pintarSelector();
    if ($("detalle").open) { const e = ejercicioVivo(detalleId); if (e) pintarClasificacionDetalle(e); }
    if (borradorEj && $("dlgNuevoEj").open) pintarNuevoEj();
  } catch { /* la app aún no ha terminado de arrancar */ }
}
// Etiquetas de una ficha (Técnica y región), solo con soporte del servidor
function etiquetasClasif(id) {
  if (!clasifOk()) return [];
  const t = [];
  if (esTecnica(id)) t.push(["Técnica", "tecnica"]);
  const rg = regionesDe(id);
  if (rg.length) t.push([rg.map(r => REGIONES[r]).join(" + "), "region"]);
  return t;
}
// Series que se comparan por CONDICIÓN y no con el criterio de siempre: las de fuerza con distancia y todas las de un ejercicio con
// medidas propias (nuevo en v262: no hay historial anterior que cambie). Las demás siguen exactamente igual que antes.
const porCondicion = s => conDistFuerza(s) || (tipoDe(s.ejercicio_id) === "fuerza" && medidasPropias(s.ejercicio_id).length > 0);
// Condición de récord (adenda 6 de MEJ-MEDIDA-001): misma carga guardada, mismo «por lado» y, si hay distancia, la misma distancia.
// Con distancia fija, menos tiempo es mejor (sin tiempo apuntado no se compara); por tiempo, más tiempo; por repeticiones, más reps.
// No hay ganador entre condiciones distintas (24 kg · 30 m no se compara con 32 kg · 20 m ni con 24 kg · 40 s).
function condicionSerie(s) {
  const kg = n0(s.peso), lado = s.por_lado ? 1 : 0, base = (kg > 0 ? num(kg) + " kg" : "sin carga") + (lado ? " · por lado" : "");
  if (n0(s.distancia) > 0) return n0(s.tiempo) > 0 ? { clave: "d|" + kg + "|" + n0(s.distancia) + "|" + lado, v: n0(s.tiempo), menor: true, cond: base + " · " + fmtDist(s.distancia), valor: fmtSegs(s.tiempo) } : null;
  if (n0(s.tiempo) > 0 && !(n0(s.reps) > 0)) return { clave: "t|" + kg + "|" + lado, v: n0(s.tiempo), menor: false, cond: base + " · por tiempo", valor: fmtSegs(s.tiempo) };
  if (n0(s.reps) > 0) return { clave: "r|" + kg + "|" + lado, v: n0(s.reps), menor: false, cond: base + " · repeticiones", valor: n0(s.reps) + " reps" };
  return null;
}
function mejoresPorCondicion(lista) {
  const cat = {};
  lista.filter(s => hecha(s) && !s.calentamiento).forEach(s => {
    const c = condicionSerie(s);
    if (!c) return;
    const m = cat[c.clave];
    if (!m || (c.menor ? c.v < m.v : c.v > m.v)) cat[c.clave] = { ...c, s };
  });
  return Object.values(cat).sort((a, b) => a.clave.localeCompare(b.clave, "es", { numeric: true }));
}
// 1RM estimado: solo con series de peso que no se comparan por condición (un paseo de 24 kg no es un 1RM de 24 kg)
const cuentaRm = s => hecha(s) && !s.calentamiento && Number.isFinite(n0(s.peso)) && n0(s.peso) > 0
  && Number.isInteger(n0(s.reps)) && n0(s.reps) > 0 && !porCondicion(s);
function adivinarTipo(nombre) {
  const n = norm(nombre);
  if (/(movilidad|estiramiento|estirar|stretch|yoga|foam|rulo|apertura de cadera|gato.?camello|rotaciones? de|circunduccion|pigeon|paloma|cobra|90.?90|world.?s greatest)/.test(n)) return "movilidad";
  if (/(^|\s)(nad|natac|crol|braza|mariposa|piscina|estilos|patada|pull ?buoy)/.test(n)) return "natacion";   // al principio de palabra: «inclinado» no es natación
  if (/(carrera|correr|rodaje|tirada|sprint|series de|fartlek|cuesta|trote|running|\d+ ?m\b|\d+ ?km\b)/.test(n) || /^\d+$/.test(n)) return "carrera";
  return "fuerza";
}
const hecha = s => s.hecha !== false;
// Serie «al máximo» sin apuntar todavía (máx reps o máx tiempo): al hacerla hay que escribir lo que salió
const esMaxSinDato = s => !s.ciclo_id && !(n0(s.reps) > 0) && !(n0(s.tiempo) > 0) && !(n0(s.distancia) > 0);
// Ventana de repeticiones («10-12», «20-25»; en el móvil también «10,12»): se planifica así y al hacerla se apuntan las que salieron
function leerRango(txt) {
  const m = String(txt || "").trim().match(/^(\d{1,3})\s*(?:-|–|—|a|\/|,|\.|\s)\s*(\d{1,3})\s*(?:reps?)?$/i);
  if (!m) return null;
  const a = +m[1], b = +m[2];
  return a > 0 && b > a ? { min: a, max: b } : null;
}
const esRango = s => n0(s.rango_max) > n0(s.rango_min) && n0(s.rango_min) > 0;
const rangoTxt = s => n0(s.rango_min) + "-" + n0(s.rango_max);
// Series que piden un dato al marcarlas: «máx» sin registrar o ventana de reps pendiente
const pideDato = s => esMaxSinDato(s) || (esRango(s) && !s.hecha);   // las series planificadas tienen hecha = false
const rm = s => n0(s.reps) <= 1 ? n0(s.peso) : n0(s.peso) * (1 + n0(s.reps) / 30);    // 1RM estimado (Epley)
const redondear = kg => Math.round(kg / 2.5) * 2.5;
// 1RM de referencia: el que pongas en la ficha o, si no, el mejor estimado de tus series
// El 1RM es personal: los ejercicios del catálogo común son de todos, pero cada uno tiene el suyo
// Cómo se mide el progreso de un ejercicio de fuerza: por el peso (1RM), por las repeticiones máximas (dominadas, fondos…)
// o por el tiempo máximo (plancha, false grip…). Automático por el nombre y lo que apuntas; se puede cambiar en la ficha
const MEDIDAS = { peso: "Peso (1RM)", reps: "Repeticiones máximas", tiempo: "Tiempo (isométrico)" };
function medidaAuto(id) {
  const n = norm(nombreEj(id));
  if (/lastrad|con peso|con disco|con mancuerna|con kettle|con chaleco|\+\s?\d+\s?kg/.test(n)) return "peso";
  if (/plancha|plank|hollow|l.?sit|lever|false grip|colgad|dead ?hang|isometr|wall ?sit|sentadilla en pared|aguant|superman hold|arch hold|bandera|handstand|pino/.test(n)) return "tiempo";
  if (/dominad|chin.?up|pull.?up|fondos|dips|flexion|push.?up|muscle.?up|burpee|pistol|nordic|australian|remo invertido|toes to bar|elevaciones de piernas|abdominal|crunch/.test(n)) return "reps";
  const h = seriesDe(id).filter(x => !x.calentamiento);
  if (h.length >= 3 && h.filter(x => n0(x.peso) > 0).length < h.length / 3) return h.filter(x => n0(x.tiempo) > 0 && !(n0(x.reps) > 0)).length > h.length / 2 ? "tiempo" : "reps";
  return "peso";
}
// «Por lado» se elige una vez en la ficha (zancadas, plancha lateral…) y se aplica solo a todas sus series
const ladoDe = id => !!(db.personales[id] || {}).lado;
const medidaDe = id => MEDIDAS[(db.personales[id] || {}).medida] ? db.personales[id].medida : medidaAuto(id);
const rmPersonal = id => n0((db.personales[id] || {}).rm) || (db.ejercicios[id] && !db.ejercicios[id].compartido ? n0(db.ejercicios[id].rm) : 0);
function rmReferencia(id) {
  if (rmPersonal(id) > 0) return rmPersonal(id);
  const p = seriesDe(id).filter(cuentaRm);   // v262: sin las series por condición
  return p.length ? Math.round(Math.max.apply(null, p.map(rm))) : 0;
}
// v251: los kg de un % del RM salen SOLO del 1RM introducido en la ficha; sin él la serie guarda el % y no se inventa un peso con el estimado
const kgDePct = (id, pct) => { const r = rmPersonal(id); return r ? redondear(r * n0(pct) / 100) : 0; };
// v338 (MEJ-RM-001, solo cliente): el objetivo en % y la sugerencia se MUESTRAN, no se guardan ni se vuelcan en el peso realmente hecho.
// Referencia: 1) el 1RM guardado a mano; 2) si no hay, el 1RM estimado con tus registros (siempre etiquetado «estimado»); 3) ninguna. No se guarda ninguna.
function referenciaPct(id) {
  const m = rmPersonal(id);
  if (m > 0) return { v: m, est: false };
  const e = rmReferencia(id);
  return e > 0 ? { v: e, est: true } : null;
}
function textoPct(id, pct) {   // { obj, sug, kg }: redondeo de siempre (2,5 kg)
  const p = n0(pct), r = referenciaPct(id);
  if (!r) return { obj: "Objetivo " + num(p) + " % · falta el 1RM de este ejercicio", sug: "", kg: 0 };
  const kg = redondear(r.v * p / 100), lastre = medidaDe(id) === "reps";   // v345: en los medidos por repeticiones, el 1RM es el del LASTRE
  return { obj: "Objetivo " + num(p) + " % del " + (lastre ? (r.est ? "1RM de lastre estimado" : "1RM de lastre") : (r.est ? "1RM estimado" : "1RM")) + " (" + num(r.v) + " kg)", sug: "Sugerido " + num(kg) + " kg", kg };
}
function textoPctForm(id, v) {   // texto bajo el campo de % de los formularios de Semana
  if (!(v > 0)) { const r = referenciaPct(id); return !r ? "Sin 1RM en la ficha: se guarda el %, sin kg" : r.est ? "1RM estimado: " + num(r.v) + " kg" : "1RM de referencia: " + num(r.v) + " kg"; }
  const t = textoPct(id, v);
  return t.sug ? t.obj + " · " + t.sug : t.obj;
}
// v345 (MEJ-RM-001, 2.ª referencia): en los ejercicios medidos por «Repeticiones máximas» una serie puede llevar su % referido al MÁXIMO DE REPETICIONES
// (series.pct_ref = "reps") o, como siempre, al 1RM de lastre (pct_ref = ""). pct_ref viaja SIEMPRE con pct; un % de repeticiones nunca se convierte en kg.
const esPctReps = s => !!s && s.pct_ref === "reps" && n0(s.pct) > 0;
const pctRefDe = v => v && v.pct_ref === "reps" && n0(v.pct) > 0 ? "reps" : "";   // normaliza al copiar: sin % no hay referencia
const refRepsPersonal = id => Math.max(0, Math.round(n0((db.personales[id] || {}).ref_reps)));
// Máximo de repeticiones ESTIMADO con tus registros (nunca se guarda): series de fuerza hechas, no de calentamiento, sin lastre (peso 0) ni Bilbo,
// con repeticiones enteras > 0, sin «máx tiempo» ni tiempo como medida principal y que no sean por condición (distancia o medidas propias de la ficha).
const cuentaRepsMax = s => hecha(s) && !s.calentamiento && !s.ciclo_id && !(n0(s.peso) > 0) && Number.isInteger(n0(s.reps)) && n0(s.reps) > 0 && !s.max_tiempo && !porCondicion(s);
function repsMaxEstimadas(id) { const p = seriesDe(id).filter(cuentaRepsMax); return p.length ? Math.max.apply(null, p.map(x => n0(x.reps))) : 0; }
function referenciaReps(id) {
  const m = refRepsPersonal(id);
  if (m > 0) return { v: m, est: false };
  const e = repsMaxEstimadas(id);
  return e > 0 ? { v: e, est: true } : null;
}
function textoPctReps(id, pct) {   // { obj, sug, reps }: repeticiones al entero más cercano
  const p = n0(pct), r = referenciaReps(id);
  if (!r) return { obj: "Objetivo " + num(p) + " % · falta el máximo de repeticiones de este ejercicio", sug: "", reps: 0, campo: "reps" };
  const reps = Math.round(r.v * p / 100);
  return { obj: "Objetivo " + num(p) + " % del máximo de repeticiones" + (r.est ? " estimado" : "") + " (" + r.v + ")", sug: reps > 0 ? "Sugerido " + reps + " reps" : "", reps, campo: "reps" };
}
function textoPctRepsForm(id, v) {
  if (!(v > 0)) { const r = referenciaReps(id); return !r ? "Sin máximo de repeticiones en la ficha ni registros: se guarda el %" : r.est ? "Máximo de repeticiones estimado: " + r.v : "Máximo de repeticiones de referencia: " + r.v; }
  const t = textoPctReps(id, v);
  return t.sug ? t.obj + " · " + t.sug : t.obj;
}
// Serie de fuerza con objetivo en % (de un ejercicio que se mide por peso o, v345, por repeticiones máximas): lo hecho se escribe a mano, no se rellena con la sugerencia
const objetivoPctSerie = s => tipoDe(s.ejercicio_id) === "fuerza" && n0(s.pct) > 0 && !s.ciclo_id
  ? (esPctReps(s) ? textoPctReps(s.ejercicio_id, s.pct) : ["peso", "reps"].includes(medidaDe(s.ejercicio_id)) ? { ...textoPct(s.ejercicio_id, s.pct), campo: "kg" } : null) : null;
// Opciones del botón de unidad en fuerza: en los medidos por repeticiones, «kg» · «% reps» · «% lastre»; en el resto, «kg» · «%» como siempre
const modosPct = id => medidaDe(id) === "reps" ? (sinCarga(id) ? ["", "reps"] : ["", "reps", "1rm"]) : ["", "1rm"];   // v351: sin carga en la ficha no se ofrece «% lastre» (guardaba pct 0)
const etiquetaModoPct = (id, m, sinKg) => m === "reps" ? "% reps" : m === "1rm" ? (medidaDe(id) === "reps" ? "% lastre" : "%") : sinKg ? "reps" : "kg";
const marcadorModoPct = (id, m) => m === "reps" ? "% reps" : m === "1rm" ? (medidaDe(id) === "reps" ? "% lastre" : "% 1RM") : "";
const distDeNombre = nombre => { const m = norm(nombre).match(/(\d+(?:[.,]\d+)?)\s*(km|m)\b/); return m ? parseFloat(m[1].replace(",", ".")) * (m[2] === "km" ? 1000 : 1) : 0; };
const ritmoSeg = (s, tipo) => n0(s.tiempo) / (n0(s.distancia) / TIPOS[tipo].porMetros);
const ritmo = (s, tipo) => fmtTiempo(ritmoSeg(s, tipo)) + TIPOS[tipo].sufijo;
const conMarca = s => n0(s.tiempo) > 0 && n0(s.distancia) > 0;
// ---------- Desnivel de las carreras importadas: ritmo ajustado por pendiente (coste energético de Minetti et al., 2002) ----------
const costeMinetti = i => { const g = Math.max(-0.45, Math.min(0.45, i)); return 155.4 * g ** 5 - 30.4 * g ** 4 - 43.3 * g ** 3 + 46.3 * g ** 2 + 19.5 * g + 3.6; };
const factorPendiente = i => costeMinetti(i) / 3.6;   // cuánto «cuesta» un metro con esa pendiente frente a uno en llano
// Sin perfil punto a punto (CSV): la subida y la bajada de la vuelta, repartidas con la misma pendiente
function factorVuelta(d, sube, baja) {
  if (!(d > 0) || !(sube + baja > 0)) return 1;
  const g = (sube + baja) / d;
  return sube / (sube + baja) * factorPendiente(g) + baja / (sube + baja) * factorPendiente(-g);
}
// Con perfil (GPX/TCX): altitud suavizada con media móvil de 5 puntos (quita el ruido del GPS o del barómetro) y tramos de al menos 20 m
function perfilDesnivel(puntos) {
  const p = puntos.filter(x => isFinite(x.ele) && isFinite(x.d));
  if (p.length < 3) return null;
  const el = p.map((x, i) => { const v = p.slice(Math.max(0, i - 2), i + 3); return v.reduce((a, y) => a + y.ele, 0) / v.length; });
  let sube = 0, baja = 0, eq = 0, i0 = 0;
  for (let i = 1; i < p.length; i++) {
    const dd = p[i].d - p[i0].d;
    if (dd < 20 && i < p.length - 1) continue;
    if (dd > 0) { const dh = el[i] - el[i0]; if (dh > 0) sube += dh; else baja -= dh; eq += dd * factorPendiente(dh / dd); }
    i0 = i;
  }
  const total = p[p.length - 1].d - p[0].d;
  return total > 0 ? { subida: sube, bajada: baja, factor: eq / total } : null;
}
// Tiempo «en llano» de una serie importada con altitud (si no tiene, el real): es el que usan la forma, las marcas y los objetivos
const tiempoLlano = s => n0(s.ritmo_ajustado) > 0 && n0(s.distancia) > 0 ? n0(s.ritmo_ajustado) * n0(s.distancia) / 1000 : n0(s.tiempo);
const conDesnivel = s => n0(s.distancia) > 0 && (n0(s.desnivel_pos) + n0(s.desnivel_neg)) / n0(s.distancia) > 0.04;   // pendiente media > 4 %
const fueraDeMarcas = s => conDesnivel(s) && ajustes().desnivelMarcas !== "contar";
// ---------- Pulsaciones (archivos FIT y TCX) ----------
// Pico mantenido (media de 10 s) e histograma (segundos en cada tramo de 5 ppm desde 70) de un tramo de puntos {t, fc};
// se descartan valores imposibles, saltos bruscos (artefactos del pulsómetro) y, para el pico, los 3 primeros minutos
function analizarPulso(puntos, t0) {
  const p = puntos.filter(x => x.fc >= 50 && x.fc <= 225 && isFinite(x.t)).sort((a, b) => a.t - b.t);
  const ok = p.filter((x, i) => i === 0 || Math.abs(x.fc - p[i - 1].fc) <= 25 * Math.max(1, x.t - p[i - 1].t));
  if (ok.length < 3) return null;
  const hist = new Array(32).fill(0);
  let pico = 0, j = 0, suma = 0;
  for (let i = 0; i < ok.length; i++) {
    const dt = i + 1 < ok.length ? Math.min(10, ok[i + 1].t - ok[i].t) : 1;
    hist[Math.max(0, Math.min(31, Math.floor((ok[i].fc - 70) / 5)))] += dt;
    suma += ok[i].fc;
    while (ok[i].t - ok[j].t > 10) { suma -= ok[j].fc; j++; }
    if (ok[i].t - t0 >= 180 && i - j >= 2) pico = Math.max(pico, suma / (i - j + 1));
  }
  return { fcPico: Math.round(pico), fcHist: hist.map(Math.round) };
}
const sumaHist = lista => lista.reduce((h, x) => { (x || []).forEach((v, k) => { h[k] = (h[k] || 0) + n0(v); }); return h; }, []);
// FC máxima: la puesta a mano; si no, el mayor pico mantenido de los últimos 6 meses (o la máxima registrada); si no, la edad (Tanaka)
function infoFcMax() {
  const a = ajustes();
  const ix = indiceSeries();
  if (ix.fcInfo === undefined) {
    const desde = iso(sumarDias(new Date(), -183)), mayor = campo => ix.vivas.reduce((m, s) => s.fecha >= desde && n0(s[campo]) > (m ? n0(m[campo]) : 0) ? s : m, null);
    const conPico = mayor("fc_pico"), mejor = conPico || mayor("fc_max");
    ix.fcInfo = mejor ? { valor: conPico ? n0(mejor.fc_pico) : n0(mejor.fc_max), fuente: (conPico ? "pico mantenido" : "máxima registrada") + " · " + nombreEj(mejor.ejercicio_id) + " del " + fechaCorta(mejor.fecha), fecha: mejor.fecha, medida: true } : null;
  }
  // Cómo se calcula (Plan → Ajustes): automática (tus archivos; si no hay, la edad), por la edad o puesta a mano
  const modo = a.fcModo || (n0(a.fcMax) > 0 ? "manual" : "auto"), porEdad = n0(a.edad) > 0 ? { valor: Math.round(208 - 0.7 * n0(a.edad)), fuente: "por tu edad (Tanaka: 208 − 0,7 × " + n0(a.edad) + ")" } : null;
  const superada = (lim) => ix.fcInfo && ix.fcInfo.valor > lim ? ix.fcInfo : null;
  if (modo === "manual" && n0(a.fcMax) > 0) return { valor: n0(a.fcMax), fuente: "puesta a mano", superada: superada(n0(a.fcMax)) };
  if (modo === "edad" && porEdad) return { ...porEdad, superada: superada(porEdad.valor) };
  if (ix.fcInfo) return ix.fcInfo;
  return porEdad ? { ...porEdad, fuente: porEdad.fuente + ", provisional hasta que importes un archivo con pulso" } : null;
}
// Lo que daría cada forma de calcularla, para compararlas en Ajustes
function opcionesFcMax() {
  const a = ajustes(), ix = indiceSeries();
  infoFcMax();
  return { auto: ix.fcInfo, edad: n0(a.edad) > 0 ? Math.round(208 - 0.7 * n0(a.edad)) : 0, manual: n0(a.fcMax) };
}
const fcMaxima = () => (infoFcMax() || {}).valor || 0;
// Zonas Z1–Z5: % de la FC máxima o, con FC en reposo, de la reserva (Karvonen)
const NOMBRES_ZONA = ["Z1 recuperación", "Z2 aeróbica", "Z3 tempo", "Z4 umbral", "Z5 máxima"];
function limitesZonas() {
  const max = fcMaxima(), rep = n0(ajustes().fcReposo);
  if (!max) return null;
  return [0.5, 0.6, 0.7, 0.8, 0.9].map(f => Math.round(rep > 0 && rep < max ? rep + f * (max - rep) : f * max));
}
function tiempoZonas(hist) {
  const lim = limitesZonas();
  if (!lim || !hist || !hist.some(v => n0(v) > 0)) return null;
  const z = [0, 0, 0, 0, 0];
  hist.forEach((seg, k) => { const fc = 72.5 + k * 5; let i = 0; lim.forEach((l, n) => { if (fc >= l) i = n; }); z[i] += n0(seg); });
  return z;
}
function barraZonas(z) {
  const total = z.reduce((a, b) => a + b, 0), caja = document.createElement("div");
  caja.className = "zonas-fc";
  const barra = document.createElement("div");
  barra.className = "zf-barra";
  z.forEach((seg, i) => { if (!seg) return; const b = document.createElement("span"); b.className = "zf-" + (i + 1); b.style.width = (seg / total * 100) + "%"; b.title = NOMBRES_ZONA[i] + ": " + fmtTiempo(seg); barra.appendChild(b); });
  const t = document.createElement("span");
  t.className = "zf-texto";
  t.textContent = z.map((seg, i) => seg >= 30 ? "Z" + (i + 1) + " " + fmtTiempo(Math.round(seg)) : "").filter(Boolean).join(" · ");
  caja.append(barra, t);
  return caja;
}
const textoPulso = s => [n0(s.fc_media) > 0 ? "♥ " + n0(s.fc_media) + (n0(s.fc_max) > 0 ? " (máx " + n0(s.fc_max) + ")" : "") + " ppm" : "", n0(s.cadencia) > 0 ? n0(s.cadencia) + " pasos/min" : ""].filter(Boolean).join(" · ");
const textoDesnivel = s => n0(s.desnivel_pos) + n0(s.desnivel_neg) > 0 ? "+" + Math.round(n0(s.desnivel_pos)) + " m / −" + Math.round(n0(s.desnivel_neg)) + " m" + (conDesnivel(s) ? " · con desnivel" : "") : "";
// Bilbo planificado: el peso sale del ciclo activo; %RM planificado: los kg salen del 1RM de referencia
const pesoMostrado = s => !hecha(s) && s.ciclo_id === "auto" ? pesoBilbo(s.ejercicio_id)
  : !hecha(s) && n0(s.pct) > 0 && !esPctReps(s) ? kgDePct(s.ejercicio_id, s.pct) : n0(s.peso);   // v251: sin 1RM en la ficha, sin kg · v345: un % de repeticiones nunca da kg
function serieTexto(s) {
  const tipo = tipoDe(s.ejercicio_id);
  if (esDistancia(tipo)) {
    // Por tiempo (sin metros): solo la duración, p. ej. «40 min»
    if (!(n0(s.distancia) > 0)) return n0(s.tiempo) > 0 ? fmtDuracion(s.tiempo) : "—";
    return fmtDist(s.distancia) + (n0(s.tiempo) > 0 ? " · " + fmtTiempo(s.tiempo) + " · " + ritmo(s, tipo) + (n0(s.ritmo_ajustado) > 0 ? " (aj. " + fmtTiempo(s.ritmo_ajustado) + "/km)" : "") : "");
  }
  if (tipo === "movilidad") {
    const partes = [n0(s.reps) > 0 ? n0(s.reps) + " reps" : "", n0(s.tiempo) > 0 ? fmtSegs(s.tiempo) : ""].filter(Boolean);
    return (partes.join(" · ") || "—") + (s.por_lado ? " por lado" : "");
  }
  const lado = s.por_lado ? " por lado" : "";
  const kg = pesoMostrado(s), reps = n0(s.reps) > 0 ? n0(s.reps) : "máx";
  // Como en una hoja: primero las repeticiones (o el tiempo) y el peso detrás, entre paréntesis: «10 reps (100 kg)»
  const peso = kg > 0 || n0(s.pct) > 0 ? " (" + (n0(s.pct) > 0 ? num(s.pct) + " %" + (kg > 0 ? " · " : "") : "") + (kg > 0 ? num(kg) + " kg" : "") + ")" : "";
  // Series «al máximo»: la marca se queda y, al registrarla, lo que salió va entre paréntesis: «máx reps (14 · 10 kg)»
  const kgTxt = kg > 0 ? " · " + num(kg) + " kg" : "";
  // v262: fuerza con distancia (pasos de granjero): «30 m · 45 s (24 kg)»; sin tiempo apuntado, «30 m (24 kg)»
  if (n0(s.distancia) > 0) return fmtDist(s.distancia) + [n0(s.tiempo) > 0 ? fmtSegs(s.tiempo) : "", n0(s.reps) > 0 ? n0(s.reps) + " reps" : ""].filter(Boolean).map(x => " · " + x).join("") + lado + peso;
  // v345: % del máximo de repeticiones: «90 % máx. reps» planificada; «9 reps (90 % máx. reps)» hecha
  if (esPctReps(s)) return (hecha(s) && n0(s.reps) > 0 ? n0(s.reps) + " reps" + lado + " (" + num(s.pct) + " % máx. reps" + kgTxt + ")" : num(s.pct) + " % máx. reps" + lado + (kg > 0 ? " (" + num(kg) + " kg)" : ""));
  if (s.max_tiempo) return "máx tiempo" + lado + (n0(s.tiempo) > 0 ? " (" + fmtSegs(s.tiempo) + kgTxt + ")" : peso);
  if (s.max_reps || (!s.ciclo_id && !(n0(s.reps) > 0) && !(n0(s.tiempo) > 0))) return "máx reps" + lado + (n0(s.reps) > 0 ? " (" + n0(s.reps) + kgTxt + ")" : peso);
  if (n0(s.tiempo) > 0 && !(n0(s.reps) > 0)) return fmtSegs(s.tiempo) + lado + peso;   // por tiempo: bici, plancha, isométricos…
  if (esRango(s)) return hecha(s) ? reps + " reps" + lado + peso.replace(/^ \(/, " (de " + rangoTxt(s) + " · ").replace(/^$/, " (de " + rangoTxt(s) + ")") : rangoTxt(s) + " reps" + lado + peso;
  return (s.ciclo_id ? "Bilbo · " : "") + (reps === "máx" ? "máx reps" : reps + " reps") + lado + peso;
}
const descTexto = s => n0(s.rec_dist) > 0 && n0(s.descanso) > 0 ? "rec. " + fmtDist(s.rec_dist) + " · " + fmtTiempo(s.descanso) : n0(s.rec_dist) > 0 ? "rec. " + fmtDist(s.rec_dist) : n0(s.descanso) > 0 ? "desc. " + fmtTiempo(s.descanso) : "";
const recTexto = s => n0(s.rec_dist) > 0 && n0(s.descanso) > 0 ? num(s.rec_dist) + " m · " + fmtTiempo(s.descanso) : n0(s.rec_dist) > 0 ? num(s.rec_dist) + " m" : n0(s.descanso) > 0 ? fmtTiempo(s.descanso) : "";
const ordenSerie = (a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.orden - b.orden;
// Índice de las series vivas, por día y por ejercicio: se rehace solo cuando cambian los datos (versionDatos).
// Quien lo usa recibe copias, así puede ordenar o filtrar sin estropear el índice.
let indice = { v: -1 };
function indiceSeries() {
  if (indice.v === versionDatos) return indice;
  const vivas = Object.values(db.series).filter(s => !s.borrado && ejercicioVivo(s.ejercicio_id)), porFecha = {}, porEj = {};
  vivas.forEach(s => {
    (porFecha[s.fecha] = porFecha[s.fecha] || []).push(s);
    if (hecha(s) && !s.calentamiento) (porEj[s.ejercicio_id] = porEj[s.ejercicio_id] || []).push(s);
  });
  Object.values(porFecha).forEach(l => l.sort((a, b) => a.orden - b.orden));
  Object.values(porEj).forEach(l => l.sort(ordenSerie));
  return (indice = { v: versionDatos, vivas, porFecha, porEj, prs: {} });
}
const seriesVivas = () => indiceSeries().vivas.slice();
const seriesDe = id => (indiceSeries().porEj[id] || []).slice();   // solo lo hecho (sin calentamiento) cuenta para récords
// Récords de un ejercicio, calculados una vez por versión de los datos
const prsEj = id => { const ix = indiceSeries(); return ix.prs[id] || (ix.prs[id] = prsDe(ix.porEj[id] || [], tipoDe(id), tipoDe(id) === "fuerza" ? medidaDe(id) : "")); };
// PR: más peso (o más reps sin peso) en fuerza; menos tiempo para la misma distancia en carrera y natación
function prsDe(lista, tipo, medida) {
  const prs = new Set();
  if (tipo === "movilidad") return prs;
  if (!esDistancia(tipo)) {   // v262: récords por condición (fuerza con distancia o con medidas propias); el resto, como siempre
    const mejor = {};
    lista.filter(s => porCondicion(s) && hecha(s) && !s.calentamiento).forEach(s => {
      const c = condicionSerie(s);
      if (!c) return;
      const m = mejor[c.clave];
      if (m !== undefined && (c.menor ? c.v < m : c.v > m)) prs.add(s.id);
      mejor[c.clave] = m === undefined ? c.v : c.menor ? Math.min(m, c.v) : Math.max(m, c.v);
    });
    lista = lista.filter(s => !porCondicion(s));
  }
  // Peso corporal: récord = más repeticiones (o más tiempo aguantado), sin mirar el lastre
  if (medida === "reps" || medida === "tiempo") {
    const campo = medida === "reps" ? "reps" : "tiempo";
    let max = null;
    lista.filter(s => hecha(s) && !s.calentamiento).forEach(s => { const v = n0(s[campo]); if (!(v > 0)) return; if (max !== null && v > max) prs.add(s.id); max = Math.max(max ?? 0, v); });
    return prs;
  }
  if (esDistancia(tipo)) {
    const mejor = {};
    lista.filter(s => conMarca(s) && !fueraDeMarcas(s)).forEach(s => {
      const d = n0(s.distancia), t = tiempoLlano(s);
      if (mejor[d] !== undefined && t < mejor[d]) prs.add(s.id);
      mejor[d] = Math.min(mejor[d] ?? Infinity, t);
    });
    return prs;
  }
  let maxP = null, maxR = null;
  lista.forEach(s => {
    if (n0(s.peso) > 0 && !cuentaRm(s)) return;   // Sin repeticiones realizadas válidas no hay récord de carga.
    if (n0(s.peso) > 0) { if (maxP !== null && n0(s.peso) > maxP) prs.add(s.id); maxP = Math.max(maxP ?? 0, n0(s.peso)); }
    else { if (maxR !== null && n0(s.reps) > maxR) prs.add(s.id); maxR = Math.max(maxR ?? 0, n0(s.reps)); }
  });
  return prs;
}
function ejerciciosOrdenados() {
  const ultimo = {};
  seriesVivas().forEach(s => { if (!ultimo[s.ejercicio_id] || s.fecha > ultimo[s.ejercicio_id]) ultimo[s.ejercicio_id] = s.fecha; });
  return vivos("ejercicios").sort((a, b) => (ultimo[b.id] || "").localeCompare(ultimo[a.id] || "") || a.nombre.localeCompare(b.nombre, "es"));
}
// Para elegir ejercicio: del más usado al menos (en cuántos días lo has hecho o planificado); a igualdad, el más reciente
function usoEjercicios() {
  const dias = {}, ultimo = {};
  seriesVivas().forEach(s => { (dias[s.ejercicio_id] = dias[s.ejercicio_id] || new Set()).add(s.fecha); if (!ultimo[s.ejercicio_id] || s.fecha > ultimo[s.ejercicio_id]) ultimo[s.ejercicio_id] = s.fecha; });
  const n = id => dias[id] ? dias[id].size : 0;
  return { n, lista: vivos("ejercicios").sort((a, b) => n(b.id) - n(a.id) || (ultimo[b.id] || "").localeCompare(ultimo[a.id] || "") || a.nombre.localeCompare(b.nombre, "es")) };
}
function porSesion(lista) {
  const ses = {};
  lista.forEach(s => (ses[s.fecha] = ses[s.fecha] || []).push(s));
  return Object.keys(ses).sort().map(f => ({ fecha: f, series: ses[f] }));
}
function estadisticas(id) {
  const tipo = tipoDe(id);
  let lista = seriesDe(id);
  if (!lista.length) return { tipo, lista, sesiones: [], resumen: "Sin series todavía", ultima: "" };
  const sesiones = porSesion(lista);
  const ult = sesiones[sesiones.length - 1];
  const st = { tipo, lista, sesiones, ultima: "Última vez: " + fechaCorta(ult.fecha) + " · " + ult.series.slice(0, 3).map(serieTexto).join(", ") + (ult.series.length > 3 ? "…" : "") };
  if (esDistancia(tipo)) {
    st.total = lista.reduce((a, s) => a + n0(s.distancia), 0);
    const marcadas = lista.filter(conMarca);
    if (marcadas.length) st.mejorRitmo = marcadas.reduce((m, s) => ritmoSeg(s, tipo) < ritmoSeg(m, tipo) ? s : m);
    const porDist = {};
    marcadas.forEach(s => { const d = n0(s.distancia); if (!porDist[d] || n0(s.tiempo) < n0(porDist[d].tiempo)) porDist[d] = s; });
    st.marcas = Object.keys(porDist).map(Number).sort((a, b) => a - b).map(d => porDist[d]);
    st.tiempoTotal = lista.reduce((a, s) => a + n0(s.tiempo), 0);
    st.resumen = (st.mejorRitmo ? "Mejor ritmo: " + ritmo(st.mejorRitmo, tipo) + " (" + fmtDist(st.mejorRitmo.distancia) + ") · " : "") + (st.total > 0 ? fmtDist(st.total) : fmtTiempo(st.tiempoTotal)) + " en total";
    return st;
  }
  if (tipo === "movilidad") {
    st.tiempoTotal = lista.reduce((a, s) => a + n0(s.tiempo) * (s.por_lado ? 2 : 1), 0);
    st.resumen = st.sesiones.length + (st.sesiones.length === 1 ? " sesión" : " sesiones") + (st.tiempoTotal > 0 ? " · " + fmtSegs(st.tiempoTotal) + " en total" : "");
    return st;
  }
  // v262: las series por condición tienen sus propios récords (st.condiciones); el resumen de siempre usa solo las demás
  st.condiciones = mejoresPorCondicion(lista.filter(porCondicion));
  st.normal = lista.filter(s => !porCondicion(s));
  if (!st.normal.length) {
    const c = st.condiciones[st.condiciones.length - 1];
    st.resumen = st.condiciones.length ? "Mejor marca: " + c.valor + " (" + c.cond + ")" + (st.condiciones.length > 1 ? " · " + st.condiciones.length + " condiciones" : "") : st.sesiones.length + (st.sesiones.length === 1 ? " sesión" : " sesiones");
    return st;
  }
  lista = st.normal;
  const med = tipo === "fuerza" && lista[0] ? medidaDe(lista[0].ejercicio_id) : "peso";
  if (med === "reps" || med === "tiempo") {
    const campo = med === "reps" ? "reps" : "tiempo", m = Math.max.apply(null, lista.map(x => n0(x[campo])).concat(0));
    st.medida = med;
    st.mejorReps = lista.reduce((a, x) => n0(x[campo]) > n0(a[campo]) ? x : a, lista[0]);
    st.resumen = m > 0 ? "Récord: " + (med === "reps" ? m + " reps" : fmtSegs(m)) : st.sesiones.length + (st.sesiones.length === 1 ? " sesión" : " sesiones");
    return st;
  }
  const pesadas = lista.filter(cuentaRm);
  if (pesadas.length) {
    st.mejor = pesadas.reduce((m, s) => n0(s.peso) > n0(m.peso) || (n0(s.peso) === n0(m.peso) && n0(s.reps) > n0(m.reps)) ? s : m);
    st.mejorRm = pesadas.reduce((m, s) => rm(s) > rm(m) ? s : m);
    st.resumen = "Récord: " + serieTexto(st.mejor) + " · 1RM est. " + num(Math.round(rm(st.mejorRm))) + " kg";
  } else {
    st.mejorReps = lista.reduce((m, s) => n0(s.reps) > n0(m.reps) ? s : m);
    st.resumen = "Récord: " + n0(st.mejorReps.reps) + " reps";
  }
  return st;
}

// ---------- Bilbo: una serie al fallo que sube de peso cada sesión hasta que las reps bajan al límite ----------
const cicloActivo = id => vivos("ciclos").filter(c => c.ejercicio_id === id && !c.cerrado).sort((a, b) => n0(b.numero) - n0(a.numero))[0] || null;
const rmBilbo = (peso, reps) => n0(peso) * n0(reps) * 0.03 + n0(peso);   // la fórmula de tu hoja de Bilbo
// Sesiones de un ciclo: las importadas de la hoja y las apuntadas en la app
function sesionesBilbo(c) {
  const imp = (c.importadas || []).map(x => ({ fecha: x.fecha || "", peso: n0(x.peso), reps: n0(x.reps) }));
  const reg = seriesVivas().filter(s => s.ciclo_id === c.id && hecha(s)).sort(ordenSerie).map(s => ({ fecha: s.fecha, peso: n0(s.peso), reps: n0(s.reps) }));
  return imp.concat(reg);
}
function pesoBilbo(id) {
  const c = cicloActivo(id);
  return c ? n0(c.peso_inicial) + n0(c.incremento) * sesionesBilbo(c).length : 0;
}

// ---------- Conexión con Supabase ----------
class SesionCaducada extends Error {}
class SesionCambiada extends Error {}
let generacionSesion = 0, renovacionSesion = null;
const peticionesSesion = new Set();
const contextoSesion = () => ({ usuario: sesion?.user_id, generacion: generacionSesion });
function comprobarSesion(ctx) {
  const guardada = leerGeneral("sesion-v1");
  if (!ctx.usuario || ctx.generacion !== generacionSesion || sesion?.user_id !== ctx.usuario || guardada?.user_id !== ctx.usuario) throw new SesionCambiada();
}
function invalidarPeticiones() {
  generacionSesion++;
  for (const c of peticionesSesion) c.abort();
  peticionesSesion.clear();
  renovacionSesion = null;
}
function guardarSesion(j) {
  if (!j?.user?.id || !j.access_token || !j.refresh_token) throw new Error("La respuesta de acceso no contiene una sesión válida.");
  const nueva = {
    access_token: j.access_token, refresh_token: j.refresh_token,
    expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600),
    user_id: j.user.id, email: j.user.email
  };
  escribir("sesion-v1", nueva);
  sesion = nueva;
}
async function peticionDeCuenta(url, opciones, ctx) {
  comprobarSesion(ctx);
  const controller = new AbortController();
  peticionesSesion.add(controller);
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const r = await fetch(url, { ...opciones, signal: controller.signal });
    // Termina de leer antes de liberar el control de cuenta y el tiempo límite.
    const contenido = await r.arrayBuffer();
    comprobarSesion(ctx);
    const respuesta = new Response(r.status === 204 || r.status === 205 || r.status === 304 ? null : contenido, { status: r.status, statusText: r.statusText, headers: r.headers });
    const proteger = res => {
      for (const metodo of ["json", "text"]) {
        const leerCuerpo = res[metodo].bind(res);
        res[metodo] = async () => { comprobarSesion(ctx); const valor = await leerCuerpo(); comprobarSesion(ctx); return valor; };
      }
      const clonar = res.clone.bind(res);
      res.clone = () => proteger(clonar());
      return res;
    };
    return proteger(respuesta);
  } catch (err) {
    comprobarSesion(ctx);
    throw err;
  } finally { clearTimeout(timer); peticionesSesion.delete(controller); }
}
async function refrescar(forzar = false) {
  const ctx = contextoSesion();
  comprobarSesion(ctx);
  if (renovacionSesion?.generacion === ctx.generacion) return renovacionSesion.promesa;
  const tokenInicial = sesion.access_token;
  const renovar = async () => {
    comprobarSesion(ctx);
    const guardada = leerGeneral("sesion-v1");
    if (!guardada?.refresh_token) throw new SesionCaducada();
    // Otra pestaña puede haber renovado mientras esperábamos el bloqueo.
    if (guardada.expires_at * 1000 > Date.now() + 60000 && (!forzar || guardada.access_token !== tokenInicial)) { sesion = guardada; return; }
    const r = await peticionDeCuenta(SUPA + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST", headers: { apikey: CLAVE, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: guardada.refresh_token })
    }, ctx);
    if (r.status === 400 || r.status === 401) {
      const reciente = leerGeneral("sesion-v1");
      if (reciente?.user_id === ctx.usuario && reciente.refresh_token !== guardada.refresh_token) { sesion = reciente; return; }
      throw new SesionCaducada();
    }
    if (!r.ok) throw new Error("refresh " + r.status);
    const j = await r.json();
    comprobarSesion(ctx);
    if (j.user?.id !== ctx.usuario) throw new SesionCambiada();
    guardarSesion(j);
  };
  const promesa = navigator.locks?.request
    ? navigator.locks.request("fyr-auth:" + PREFIJO + ctx.usuario, renovar)
    : renovar();
  const pendiente = { generacion: ctx.generacion, promesa };
  renovacionSesion = pendiente;
  try { await promesa; }
  finally { if (renovacionSesion === pendiente) renovacionSesion = null; }
}
async function api(ruta, opciones = {}, reintento = false) {
  const ctx = contextoSesion();
  comprobarSesion(ctx);
  if (sesion.expires_at * 1000 - 60000 < Date.now()) await refrescar();
  comprobarSesion(ctx);
  const r = await peticionDeCuenta(SUPA + ruta, {
    ...opciones,
    headers: { ...(opciones.headers || {}), apikey: CLAVE, Authorization: "Bearer " + sesion.access_token, "Content-Type": "application/json" }
  }, ctx);
  if (r.status === 401 && !reintento) { await refrescar(true); comprobarSesion(ctx); return api(ruta, opciones, true); }
  return r;
}
// Columnas OPCIONALES de ejercicios, que llegan con migraciones posteriores: «medidas» (P6, v262) y «regiones» y «tecnica» (P8, v263, clasificación).
// Si el servidor aún no las tiene (o se revierten), se detecta en la primera lectura o escritura y, en esta sesión, se sincroniza sin ellas: la
// app sigue funcionando como antes. Se vuelve a intentar en cada carga de la app. P6 y P8 son independientes (pueden estar una sí y otra no).
// v340: el mismo mecanismo vale para CUALQUIER tabla de TABLAS. COLUMNAS_OPCIONALES declara, por tabla, las columnas que pueden no existir aún en el
// servidor (hoy solo las tres de ejercicios; una versión futura que añada una columna a otra tabla la declara aquí) y faltanPorTabla guarda las que
// el servidor ha rechazado en esta carga. Se reinicia en cada carga de la app.
let columnaMedidas = true;
const COLUMNAS_OPCIONALES = { ejercicios: ["medidas", "regiones", "tecnica"], listas: ["orden"], personales: ["ref_reps"], series: ["pct_ref"] };   // v345: personales.ref_reps y series.pct_ref (MEJ-RM-001)   // v344: listas.orden (MEJ-LISTAS-005)
const faltanPorTabla = Object.fromEntries(Object.keys(TABLAS).map(t => [t, new Set()]));
const columnasFaltan = faltanPorTabla.ejercicios;
const camposDe = t => faltanPorTabla[t].size ? TABLAS[t].campos.filter(c => !faltanPorTabla[t].has(c)) : TABLAS[t].campos;
// v263: la clasificación (Región y Técnica) solo se muestra cuando el servidor la soporta. «soporte-p8» recuerda, en este dispositivo, que la
// última lectura de ejercicios con esas columnas funcionó (así se ve también sin conexión); se pone a false en cuanto el servidor las rechaza.
let soporteClasif = leerGeneral("soporte-p8") === true;
const clasifOk = () => soporteClasif && !columnasFaltan.has("regiones") && !columnasFaltan.has("tecnica");
function ponerSoporteClasif(v) {
  if (soporteClasif === v) return;
  soporteClasif = v;
  try { localStorage.setItem(PREFIJO + "soporte-p8", JSON.stringify(v)); } catch { /* sin almacenamiento: solo esta sesión */ }
  if (typeof aplicarClasificacionUI === "function") aplicarClasificacionUI();
}
async function faltaColumnaOpcional(r, tabla = "ejercicios") {
  if (r.ok || r.status !== 400) return false;
  const txt = await r.clone().text().catch(() => "");
  // En ejercicios basta con que el texto nombre la columna (como siempre); en el resto de tablas, además, debe ser un error de columna inexistente
  // («Could not find the 'x' column…», «column t.x does not exist»), para no confundirlo con otro 400 que mencione el nombre.
  if (tabla !== "ejercicios" && !/could not find|does not exist|PGRST204|42703/i.test(txt)) return false;
  const col = (COLUMNAS_OPCIONALES[tabla] || []).find(c => !faltanPorTabla[tabla].has(c) && new RegExp("\\b" + c + "\\b").test(txt));
  if (!col) return false;
  faltanPorTabla[tabla].add(col);
  if (tabla === "ejercicios") {
    if (col === "medidas") columnaMedidas = false;
    else ponerSoporteClasif(false);
  } else {
    // Recuerda, en esta cuenta y dispositivo, que el servidor no tenía la columna: cuando aparezca, los valores solo-locales se suben una vez
    const m = leer("cols-ausentes-v1") || {};
    if (!m[tabla + "." + col]) { m[tabla + "." + col] = true; escribir("cols-ausentes-v1", m); }
  }
  return true;
}
// Si una columna que faltaba ya existe en el servidor (la lectura con ella ha funcionado), marca como pendientes las filas locales con un valor
// distinto del por defecto, ANTES de mezclar (si no, el valor nulo del servidor lo borraría), para que se suban una vez. No se aplica a ejercicios.
function columnasQueVuelven(tabla) {
  if (tabla === "ejercicios") return;
  const m = leer("cols-ausentes-v1");
  if (!m) return;
  const vuelven = (COLUMNAS_OPCIONALES[tabla] || []).filter(c => m[tabla + "." + c] && !faltanPorTabla[tabla].has(c));
  if (!vuelven.length) return;
  Object.values(db[tabla]).forEach(v => {
    if (v.sucio || v.conflicto) return;
    if (vuelven.some(c => v[c] !== undefined && v[c] !== null && JSON.stringify(v[c]) !== JSON.stringify(c in DEFECTOS ? DEFECTOS[c] : 0))) v.sucio = true;
  });
  guardarLocal();
  vuelven.forEach(c => delete m[tabla + "." + c]);
  escribir("cols-ausentes-v1", m);
}
// Aislamiento adicional en el cliente; la autorización sigue siendo responsabilidad de RLS.
function filtroPropietario(tabla) {
  const uid = encodeURIComponent(sesion.user_id);
  return tabla === "ejercicios" ? "&and=(or(user_id.eq." + uid + ",compartido.eq.true))" : "&user_id=eq." + uid;
}
async function leerTablaCompleta(tabla, desde = "", reintentos = 0) {
  const campos = [...new Set([...camposDe(tabla), "user_id", "servidor_ts"])];
  const orden = "servidor_ts.asc," + TABLAS[tabla].clave + ".asc";
  const ruta = "/rest/v1/" + tabla + "?select=" + campos.join(",") + "&order=" + orden + filtroPropietario(tabla) + desde;
  const filas = [], tamano = 500;
  let siguiente = "", ultimaClave = "";
  const literal = v => '"' + String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  // Avanza por fecha de servidor + clave, sin saltarse filas cuando llegan cambios.
  // Una página corta tampoco implica final: puede haber un límite menor en Supabase.
  for (;;) {
    const r = await api(ruta + siguiente + "&limit=" + tamano);
    if (!r.ok && reintentos < 3 && await faltaColumnaOpcional(r, tabla)) return leerTablaCompleta(tabla, desde, reintentos + 1);   // servidor sin una columna opcional (ejercicios: P6/P8)
    if (!r.ok) return { respuesta: r, filas: [] };
    if (!siguiente) columnasQueVuelven(tabla);
    if (tabla === "ejercicios" && !columnasFaltan.has("regiones") && !columnasFaltan.has("tecnica")) ponerSoporteClasif(true);   // v263: el servidor devolvió las columnas de P8
    const pagina = await r.json();
    if (!Array.isArray(pagina)) throw new Error("Respuesta de sincronización no válida");
    if (!pagina.length) return { respuesta: r, filas };
    for (const f of pagina) {
      if (f.user_id !== sesion.user_id && !(tabla === "ejercicios" && f.compartido)) throw new Error("Datos ajenos rechazados");
    }
    filas.push(...pagina);
    const ultima = pagina[pagina.length - 1], campo = TABLAS[tabla].clave;
    const firma = JSON.stringify([ultima.servidor_ts, ultima[campo]]);
    if (!ultima.servidor_ts || ultima[campo] == null || firma === ultimaClave) throw new Error("La descarga no ha podido avanzar; se reintentará sin perder el progreso.");
    ultimaClave = firma;
    const ts = literal(ultima.servidor_ts), clave = literal(ultima[campo]);
    siguiente = "&or=" + encodeURIComponent("(servidor_ts.gt." + ts + ",and(servidor_ts.eq." + ts + "," + campo + ".gt." + clave + "))");
  }
}

// Perfil: las cuentas nuevas quedan pendientes hasta que el administrador las aprueba
let ultimaCargaPerfil = 0;
async function cargarPerfil() {
  const ctx = contextoSesion(), carga = ++ultimaCargaPerfil;
  const vigente = () => { comprobarSesion(ctx); return carga === ultimaCargaPerfil; };
  const campos = "user_id,email,aprobado,es_admin,edita_catalogo,creado,novedades_vistas,ultimo_acceso,ultimo_dispositivo,ultima_version";
  const r = await api("/rest/v1/perfiles?select=" + campos + "&user_id=eq." + encodeURIComponent(ctx.usuario) + "&limit=1");
  if (!r.ok) throw new Error("perfil " + r.status);
  const lista = await r.json(), mio = Array.isArray(lista) && lista.find(p => p.user_id === ctx.usuario);
  if (!vigente()) return perfil;
  perfil = mio ? { aprobado: mio.aprobado, es_admin: mio.es_admin, edita_catalogo: mio.edita_catalogo, email: mio.email, novedades_vistas: mio.novedades_vistas || "" } : { aprobado: false, es_admin: false, edita_catalogo: false, email: sesion.email };
  const nuevosUsuarios = [];
  actualizarVisibilidadUsuarios();   // oculta y vacía «Usuarios» en cuanto cambia el perfil; se muestra solo si es admin aprobado
  if (esAdminAprobado()) {
    let ultimo = "";
    for (;;) {
      const rr = await api("/rest/v1/perfiles?select=" + campos + "&order=user_id.asc&limit=500" + (ultimo ? "&user_id=gt." + encodeURIComponent(ultimo) : ""));
      if (!rr.ok) throw new Error("No se pudo cargar la lista de usuarios (" + rr.status + ").");
      const pagina = await rr.json();
      if (!vigente()) return perfil;
      if (!Array.isArray(pagina)) throw new Error("Lista de usuarios no válida");
      if (!pagina.length) break;
      const siguiente = pagina[pagina.length - 1].user_id;
      if (!siguiente || siguiente === ultimo) throw new Error("La lista de usuarios no pudo avanzar.");
      nuevosUsuarios.push(...pagina); ultimo = siguiente;
    }
  }
  if (!vigente()) return perfil;
  usuarios = nuevosUsuarios;
  escribir("usuarios-v1", usuarios);
  escribir("perfil-v1", perfil);
  aplicarPermisosCatalogo();
  if (esAdminAprobado() && !$("vistaPlan").hidden) pintarPlan(); else actualizarVisibilidadUsuarios();
  avisoUsuarios();
  pintarAvisoNovedades();
  return perfil;
}

// Guarda una edición en el dispositivo y la deja pendiente de subir
let timerSync, versionDatos = 0;
function persistir() {
  guardarLocal();
  setEstado("Guardado en el dispositivo");
  clearTimeout(timerSync);
  timerSync = setTimeout(sincronizar, 1000);
}
// Historial para deshacer y rehacer (Ctrl/Cmd+Z, Ctrl/Cmd+Mayús+Z o Ctrl+Y): cada acción del usuario es un paso con
// cómo estaban antes las filas que tocó. Solo cuenta lo que pasa justo después de tocar o teclear (no la sincronización)
let historial = [], rehechos = [], pasoHist = null, sinHistorial = false, ultimoGesto = 0;
["pointerdown", "keydown", "input", "change", "submit"].forEach(t => addEventListener(t, () => { ultimoGesto = Date.now(); }, true));
function claveDatoValida(clave) {
  return typeof clave === "string" && clave.length > 0 && !["__proto__", "constructor", "prototype"].includes(clave);
}
// Anota «cómo estaba antes» algo en el paso actual del historial (lo reutiliza también el orden explícito de entrenos y partes, tabla «@orden»)
function registrarAntes(t, k, antes) {
  if (sinHistorial || Date.now() - ultimoGesto >= 3000) return;
  if (!pasoHist) { pasoHist = []; historial.push(pasoHist); if (historial.length > 80) historial.shift(); rehechos = []; setTimeout(() => { pasoHist = null; }, 0); }
  if (!pasoHist.some(x => x.t === t && x.k === k)) pasoHist.push({ t, k, antes });
}
// Orden explícito dentro del historial: clave «g|fecha» (entrenos del día) o «p|fecha|entreno» (partes; y la lista antigua de partes vacías)
function estadoOrden(k) {
  const tipo = k[0], clave = k.slice(2), mapa = tipo === "g" ? ordenGrupos : ordenPartes;
  return { lista: Object.hasOwn(mapa, clave) ? mapa[clave].slice() : null, vacias: tipo === "p" ? (partesVacias[clave] ? partesVacias[clave].slice() : null) : undefined,
    pos: tipo === "p" ? (posPartes[clave] ? { ...posPartes[clave] } : null) : undefined };   // v250: también la posición de las partes sin series
}
function ponerEstadoOrden(k, e) {
  const tipo = k[0], clave = k.slice(2), mapa = tipo === "g" ? ordenGrupos : ordenPartes;
  if (e.lista) mapa[clave] = e.lista.slice(); else delete mapa[clave];
  if (tipo === "p") { if (e.vacias) partesVacias[clave] = e.vacias.slice(); else delete partesVacias[clave]; }
  if (tipo === "p" && e.pos !== undefined) { if (e.pos) posPartes[clave] = { ...e.pos }; else delete posPartes[clave]; }
}
// Traslado de entreno o día (moverADia) dentro del historial: clave «origen|destino» y estado local de ambos días antes del traslado
// (ejercicios sin series, entrenos y partes vacíos, descripciones, letras, posiciones y órdenes explícitos)
function mapasDia() { return { esperaGrupo, esperaParte, esperaNota, esperaLetra, esperaAntes, partesVacias, ordenPartes, posPartes }; }
const copiaJson = x => JSON.parse(JSON.stringify(x));
function estadoDias(k) {
  const r = {};
  k.split("|").forEach(f => {
    const pre = f + "|", e = { enEspera: enEspera[f] ? copiaJson(enEspera[f]) : null, sesiones: sesionesVacias[f] ? copiaJson(sesionesVacias[f]) : null, og: ordenGrupos[f] ? copiaJson(ordenGrupos[f]) : null, mapas: {} };
    Object.entries(mapasDia()).forEach(([n, m]) => { e.mapas[n] = {}; Object.keys(m).filter(x => x.startsWith(pre)).forEach(x => { e.mapas[n][x] = copiaJson(m[x]); }); });
    r[f] = e;
  });
  return r;
}
// Estado de ambos días más la fecha actual de las series trasladadas (lo que cambia moverADia)
function instantaneaDia(k, ids) {
  return { dias: estadoDias(k), series: Object.fromEntries(ids.filter(id => db.series[id]).map(id => [id, db.series[id].fecha])) };
}
// Valor resultante de revertir un cambio (de → a) sobre el valor ACTUAL c: sin cambios posteriores se revierte; lo cambiado después se respeta.
// En listas solo se quitan los elementos que añadió el traslado y se devuelven los que quitó (conservando lo añadido o borrado después).
function fusionarValor(c, de, a) {
  const J = JSON.stringify;
  if (J(c) === J(de)) return a;
  if (J(c) === J(a)) return c;
  if ((c == null || Array.isArray(c)) && (de == null || Array.isArray(de)) && (a == null || Array.isArray(a))) {
    const C = c || [], D = de || [], A = a || [];
    const anadidos = D.filter(x => !A.includes(x)), quitados = A.filter(x => !D.includes(x));
    const base = C.filter(x => !anadidos.includes(x));
    const r = A.filter(x => base.includes(x) || quitados.includes(x)).concat(base.filter(x => !A.includes(x)));
    return r.length ? r : undefined;
  }
  return c;
}
// Deshace SOLO el traslado: devuelve la fecha a las series que siguen en el destino y revierte en los metadatos lo que cambió el traslado.
// No restaura instantáneas completas: los cambios hechos después en esos días (pesos, otras series, metadatos) se conservan.
// x.despues = estado justo después del traslado; x.antes = estado justo antes
function aplicarDeltaDia(x) {
  const de = x.despues, a = x.antes;
  if (!de || !a) return;
  Object.keys(de.series).forEach(id => {
    const r = db.series[id];
    if (r && r.fecha === de.series[id] && a.series[id] !== undefined && a.series[id] !== r.fecha) cambiar("series", { ...r, fecha: a.series[id] }, true);
  });
  const poner = (obj, clave, v) => { if (v === undefined || v === null) delete obj[clave]; else obj[clave] = copiaJson(v); };
  x.k.split("|").forEach(f => {
    const D = de.dias[f] || {}, A = a.dias[f] || {}, pre = f + "|";
    poner(enEspera, f, fusionarValor(enEspera[f], D.enEspera ?? undefined, A.enEspera ?? undefined));
    poner(sesionesVacias, f, fusionarValor(sesionesVacias[f], D.sesiones ?? undefined, A.sesiones ?? undefined));
    poner(ordenGrupos, f, fusionarValor(ordenGrupos[f], D.og ?? undefined, A.og ?? undefined));
    Object.entries(mapasDia()).forEach(([n, m]) => {
      const dm = (D.mapas || {})[n] || {}, am = (A.mapas || {})[n] || {};
      new Set([...Object.keys(m).filter(c => c.startsWith(pre)), ...Object.keys(dm), ...Object.keys(am)]).forEach(c => poner(m, c, fusionarValor(m[c], dm[c], am[c])));
    });
  });
  guardarEspera(); guardarSesiones(); escribir("espera-nota-v1", esperaNota); escribir("espera-letra-v1", esperaLetra); escribir("espera-antes-v1", esperaAntes);
}
function cambiar(tabla, fila, enLote) {
  if (!Object.prototype.hasOwnProperty.call(TABLAS, tabla) || !claveDatoValida(fila?.[TABLAS[tabla].clave])) throw new Error("El registro no tiene un identificador válido.");
  if (!sinHistorial && Date.now() - ultimoGesto < 3000) {
    const k = fila[TABLAS[tabla].clave], antes = db[tabla][k];
    registrarAntes(tabla, k, antes ? { ...antes } : null);
  }
  fila.actualizado = new Date().toISOString();
  fila.sucio = true;
  versionDatos++;
  db[tabla][fila[TABLAS[tabla].clave]] = fila;
  if (!enLote) persistir();
}
// Aplica un paso del historial y devuelve el paso contrario (para rehacer o volver a deshacer)
function aplicarPaso(paso) {
  const contrario = paso.map(x => x.t === "@orden" ? { t: x.t, k: x.k, antes: estadoOrden(x.k) } : x.t === "@dia" ? { t: x.t, k: x.k, antes: instantaneaDia(x.k, Object.keys(x.antes.series)) } : ({ t: x.t, k: x.k, antes: db[x.t][x.k] ? { ...db[x.t][x.k] } : null }));
  sinHistorial = true;
  let conOrden = false;
  paso.slice().reverse().forEach(x => {
    if (x.t === "@orden") { ponerEstadoOrden(x.k, x.antes); conOrden = true; return; }
    if (x.t === "@dia") { aplicarDeltaDia(x); return; }
    const actual = db[x.t][x.k];
    if (x.antes) { const c = { ...x.antes }; delete c.sucio; cambiar(x.t, c, true); }
    else if (actual) cambiar(x.t, { ...actual, borrado: true }, true);
  });
  sinHistorial = false;
  contrario.forEach(c => { if (c.t === "@dia") c.despues = instantaneaDia(c.k, Object.keys(c.antes.series)); });   // para rehacer: el traslado se vuelve a aplicar como delta
  if (conOrden) guardarSesiones();
  persistir();
  pintarTodo();
  if (ent) pintarEntreno();
  return contrario;
}
function deshacerPaso(rehacer) {
  const de = rehacer ? rehechos : historial, a = rehacer ? historial : rehechos;
  const paso = de.pop();
  if (!paso) { avisoDeshacer(rehacer ? "Nada que rehacer" : "Nada que deshacer", null); return; }
  a.push(aplicarPaso(paso));
  const mac = /Mac|iP/.test(navigator.platform);
  avisoDeshacer(rehacer ? "↷ Rehecho" + (rehechos.length ? " · quedan " + rehechos.length + " por rehacer" : "") + " · " + (mac ? "⌘Z" : "Ctrl+Z") + " para deshacer"
    : "↶ Deshecho" + (historial.length ? " · " + historial.length + " más por deshacer" : "") + " · " + (mac ? "⌘⇧Z" : "Ctrl+Y") + " para rehacer", null);
}
addEventListener("keydown", e => {
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k !== "z" && k !== "y") return;
  // Escribiendo en un campo, el deshacer es el del propio texto
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  if ($("login") && !$("login").hidden) return;
  e.preventDefault();
  deshacerPaso(k === "y" || e.shiftKey);
});
function mezclar(tabla, f) {
  const k = f[TABLAS[tabla].clave];
  if (!claveDatoValida(k) || !Number.isFinite(Date.parse(f.actualizado))) throw new Error("El servidor devolvió un registro no válido en " + tabla);
  const local = db[tabla][k];
  const tr = Date.parse(f.actualizado), tl = local ? Date.parse(local.actualizado) : 0;
  // Misma marca y sin cambios locales: solo se copia si el servidor trae algún campo distinto (p. ej. una columna nueva)
  const igual = () => camposDe(tabla).every(c => c === "actualizado" || JSON.stringify(local[c] ?? null) === JSON.stringify(f[c] ?? null));
  if (local?.sucio) {
    if (tr > tl) {
      // Conservar ambas versiones para resolver el conflicto; no sobrescribir una edición pendiente.
      local.conflicto = f;
      guardarLocal();
      mostrarConflictos();
      throw new Error("Hay cambios de otro dispositivo. Pulsa «Revisar cambios pendientes» para elegir qué conservar.");
    }
    return false;
  }
  if (local && tr === tl && igual()) return false;
  const fila = {};
  camposDe(tabla).forEach(c => { fila[c] = f[c]; });
  if (local) faltanPorTabla[tabla].forEach(c => { if (local[c] !== undefined) fila[c] = local[c]; });   // columna que el servidor no tiene (ejercicios sin P6/P8, etc.): se conserva en local
  fila.actualizado = new Date(tr).toISOString();
  fila.sucio = false;
  db[tabla][k] = fila;
  versionDatos++;
  if (tabla === "entrenos") aplicarExtra(k, fila.extra || {});
  return true;
}
// ---- Extra de cada día: construirlo desde lo guardado en el dispositivo y aplicarlo cuando llega del servidor ----
const PROPIEDADES_EXTRA = new Set(["e", "s", "g", "p", "pa", "n", "l", "a", "bv", "og", "op", "pp", "hn"]);   // v349: «rs» (resumen manual de v348) ya no se usa: queda como propiedad desconocida y se conserva (v249)
function extraDe(f) {
  const pre = f + "|";
  const sub = o => { const r = {}; Object.keys(o || {}).filter(k => k.startsWith(pre)).sort().forEach(k => { r[k.slice(pre.length)] = o[k]; }); return r; };
  const e = { e: enEspera[f] || [], s: sesionesVacias[f] || [], g: sub(esperaGrupo), p: sub(partesVacias), pa: sub(esperaParte), n: sub(esperaNota), l: sub(esperaLetra), a: sub(esperaAntes), bv: sub(bloquesVacios), og: ordenGrupos[f] || [], op: sub(ordenPartes), hn: sub(nombresHist), pp: sub(posPartes) };
  Object.keys(e).forEach(k => { if (Array.isArray(e[k]) ? !e[k].length : !Object.keys(e[k]).length) delete e[k]; });
  // v249: lo que esta versión no conoce (p. ej. propiedades de una versión posterior) se conserva tal cual al volver a serializar el día;
  // las propiedades CONOCIDAS se reconstruyen siempre desde el estado local, así que borrarlas a propósito sigue funcionando
  const previo = (db.entrenos[f] || {}).extra;
  if (previo && typeof previo === "object" && !Array.isArray(previo)) Object.keys(previo).forEach(k => { if (!PROPIEDADES_EXTRA.has(k) && !(k in e)) e[k] = previo[k]; });
  return e;
}
let aplicandoExtra = false, timerExtra = null;
function aplicarExtra(f, e) {
  aplicandoExtra = true;
  const pre = f + "|";
  const poner = (o, datos) => { Object.keys(o).forEach(k => { if (k.startsWith(pre)) delete o[k]; }); Object.keys(datos || {}).forEach(k => { o[pre + k] = datos[k]; }); };
  if ((e.e || []).length) enEspera[f] = e.e.slice(); else delete enEspera[f];
  if ((e.s || []).length) sesionesVacias[f] = e.s.slice(); else delete sesionesVacias[f];
  poner(esperaGrupo, e.g); poner(partesVacias, e.p); poner(esperaParte, e.pa); poner(esperaNota, e.n); poner(esperaLetra, e.l); poner(esperaAntes, e.a); poner(bloquesVacios, e.bv);
  if ((e.og || []).length) ordenGrupos[f] = e.og.slice(); else delete ordenGrupos[f];
  poner(ordenPartes, e.op);
  poner(posPartes, e.pp);   // v250
  // v273: «hn» (nombre del entreno de las completadas conservadas por «Vaciar día») se FUSIONA con lo local en vez de reemplazarlo: si el servidor trae un extra sin
  // «hn» (p. ej. lo reescribió una versión que no lo conocía con datos antiguos), no se pierde el nombre guardado aquí y volcarExtra() lo vuelve a subir. Una entrada
  // sobrante es inofensiva: el nombre que vale es el `grupo` de la serie si lo tiene, y «Vaciar día» limpia las del día.
  Object.entries(e.hn || {}).forEach(([k, n]) => { if (typeof n === "string" && n) nombresHist[pre + k] = n; });
  guardarVacios();
  escribir("bloques-v1", enEspera); guardarSesiones(); escribir("espera-nota-v1", esperaNota); escribir("espera-letra-v1", esperaLetra); escribir("espera-antes-v1", esperaAntes); escribir("nombres-hist-v1", nombresHist);
  aplicandoExtra = false;
}
// Tras cambiar algo local, se compara cada día con lo guardado y se marca para subir lo que cambie
function marcarExtra() {
  if (aplicandoExtra) return;
  try { esperaAntes; esperaNota; esperaLetra; nombresHist; } catch { return; }   // aún cargando la app
  clearTimeout(timerExtra);
  timerExtra = setTimeout(volcarExtra, 400);
}
function volcarExtra() {
    clearTimeout(timerExtra);
    if (!sesion || sesion.user_id !== cuentaLocal) return;
    const fechas = new Set([...Object.keys(enEspera), ...Object.keys(sesionesVacias), ...Object.keys(ordenGrupos)]);
    [ordenPartes, posPartes, esperaGrupo, partesVacias, esperaParte, esperaNota, esperaLetra, esperaAntes, bloquesVacios, nombresHist].forEach(o => Object.keys(o || {}).forEach(k => fechas.add(k.split("|")[0])));
    Object.values(db.entrenos).forEach(x => { if (x.extra && Object.keys(x.extra).length) fechas.add(x.fecha); });
    let hay = false;
    // Guardado interno y automático: no es un paso que deshacer (si no, Ctrl+Z se «gastaba» en él y se perdía el rehacer)
    const sinH = sinHistorial; sinHistorial = true;
    fechas.forEach(f => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return;
      const e = extraDe(f), actual = (db.entrenos[f] || {}).extra || {};
      if (JSON.stringify(e) === JSON.stringify(actual)) return;
      const previo = db.entrenos[f] || { fecha: f, html: "", texto: "", rpe: 0, sensacion: "" };
      cambiar("entrenos", { ...previo, fecha: f, extra: e }, true);
      hay = true;
    });
    sinHistorial = sinH;
    if (hay) persistir();
}
// Sin permiso de catálogo, los ejercicios locales pendientes (p. ej. creados antes de esta restricción) se conservan en el dispositivo pero no se suben: el servidor los rechazaría y bloquearía el resto de la sincronización.
// Un ejercicio privado heredado que no existe en la nube queda «retenido»: se conserva en el dispositivo, no se sube (el servidor ya no admite ejercicios privados nuevos) y no cuenta como pendiente.
const retenidoEj = v => !!v.retenido && !v.compartido;
const subibleEj = v => !retenidoEj(v) && (puedeEditarCatalogo() || (!v.compartido && (!v.user_id || v.user_id === sesion.user_id)));
const hayPendientes = () => Object.keys(TABLAS).some(t => Object.values(db[t]).some(v => v.sucio && !(t === "ejercicios" && !subibleEj(v))));

// Fechas pendientes: no adivinar el día ni sustituir un entrenamiento por el día actual.
function fechaSerieValida(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [a, m, d] = v.split("-").map(Number);
  if (a < 1000 || a > 9999 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const fecha = new Date(a, m - 1, d);
  return fecha.getFullYear() === a && fecha.getMonth() === m - 1 && fecha.getDate() === d;
}
function marcaSerieValida(v) {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(v)
    && fechaSerieValida(v.slice(0,10)) && Number.isFinite(Date.parse(v));
}
function seriesConFechaIncorrecta() {
  return Object.values(db.series).filter(s => s.sucio && (!fechaSerieValida(s.fecha) || !marcaSerieValida(s.actualizado)));
}
function mostrarFechasPendientes() {
  const pendientes = seriesConFechaIncorrecta();
  let boton = $("revisarFechasSeries");
  if (!boton && pendientes.length) {
    boton = document.createElement("button"); boton.id = "revisarFechasSeries"; boton.type = "button"; boton.className = "enlace";
    estado.after(boton); boton.addEventListener("click", abrirFechasPendientes);
  }
  if (boton) { boton.hidden = !pendientes.length; boton.textContent = "Revisar fechas pendientes (" + pendientes.length + ")"; }
  return pendientes.length;
}
function botonDescartarFechas(cuerpo, dlg, ctx) {
  const caja = document.createElement("div"), boton = document.createElement("button");
  boton.type = "button"; boton.className = "peligro";
  boton.textContent = "Descartar todas las series pendientes con fecha incorrecta (" + seriesConFechaIncorrecta().length + ")";
  const confirmacion = document.createElement("div"); caja.append(boton, confirmacion); cuerpo.appendChild(caja);
  boton.onclick = () => {
    const filas = seriesConFechaIncorrecta().map(s => ({ id: s.id, original: JSON.stringify(s) }));
    if (!filas.length) { dlg.close(); mostrarFechasPendientes(); return; }
    confirmacion.textContent = "";
    const texto = document.createElement("p");
    texto.textContent = "Se descartarán los cambios pendientes de " + filas.length + " series con fechas incorrectas, incluidas las que no se ven en esta página. Las series nuevas aún no guardadas en la nube se quitarán del dispositivo. Si alguna ya existía en la nube, se recuperará esa versión. No se borrarán otros entrenamientos. Se conservará una copia recuperable antes de continuar.";
    const si = document.createElement("button"), no = document.createElement("button"), estadoDescarte = document.createElement("p");
    si.type = no.type = "button"; si.className = "peligro"; no.className = "nav-btn";
    si.textContent = "Sí, descartar " + (filas.length === 1 ? "esta serie" : "estas " + filas.length + " series"); no.textContent = "Cancelar";
    estadoDescarte.setAttribute("role", "status");
    no.onclick = () => { confirmacion.textContent = ""; boton.disabled = false; };
    confirmacion.append(texto, si, no, estadoDescarte); boton.disabled = true;
    si.onclick = async () => {
      si.disabled = no.disabled = true;
      estadoDescarte.textContent = "Recuperando la versión guardada y conservando una copia…";
      try {
        comprobarSesion(ctx);
        if (sincronizando) throw new Error("Espera a que termine la sincronización y vuelve a intentarlo.");
        const remotas = new Map();
        // Solo lecturas de la cuenta activa. Nunca borrar filas de Supabase para limpiar un error local.
        for (let i = 0; i < filas.length; i += 40) {
          const ids = filas.slice(i, i + 40).map(f => f.id);
          if (ids.some(id => !/^[0-9a-f-]{36}$/i.test(id))) throw new Error("Hay un identificador no reconocido. Conserva la copia y solicita revisión.");
          let ultimo = "";
          for (;;) {
            const ruta = "/rest/v1/series?select=*&user_id=eq." + encodeURIComponent(ctx.usuario)
              + "&id=in.(" + ids.join(",") + ")&order=id.asc&limit=40" + (ultimo ? "&id=gt." + encodeURIComponent(ultimo) : "");
            const respuesta = await api(ruta); comprobarSesion(ctx);
            if (!respuesta.ok) throw new Error("No se pudo consultar la copia de la nube. No se ha descartado nada.");
            const pagina = await respuesta.json();
            if (!Array.isArray(pagina)) throw new Error("Respuesta inesperada. No se ha descartado nada.");
            if (!pagina.length) break;
            for (const r of pagina) {
              if (r.user_id !== ctx.usuario || !ids.includes(r.id) || !fechaSerieValida(r.fecha) || !marcaSerieValida(r.actualizado)) throw new Error("No se pudo recuperar una copia válida. No se ha descartado nada.");
              remotas.set(r.id, r);
            }
            const siguiente = pagina[pagina.length - 1].id;
            if (siguiente === ultimo) throw new Error("No se pudo completar la lectura. No se ha descartado nada.");
            ultimo = siguiente;
          }
        }
        comprobarSesion(ctx);
        if (sincronizando || filas.some(f => JSON.stringify(db.series[f.id]) !== f.original)) throw new Error("Los datos han cambiado durante la revisión. Cierra y abre de nuevo esta ventana.");
        const copia = { creado: new Date().toISOString(), accion: "descartar-pendientes-fecha", series: filas.map(f => ({ original: JSON.parse(f.original), nube: remotas.get(f.id) || null })) };
        if (!escribir("fechas-series-copias-v1", [...(leer("fechas-series-copias-v1") || []), copia])) throw new Error("No hay espacio para guardar la copia. No se ha descartado nada.");
        const series = Object.assign(Object.create(null), db.series);
        filas.forEach(f => {
          const remota = remotas.get(f.id);
          if (!remota) delete series[f.id];
          else {
            const fila = {}; TABLAS.series.campos.forEach(c => { fila[c] = remota[c]; });
            fila.sucio = false; series[f.id] = fila;
          }
        });
        const siguienteDb = { ...db, series };
        if (!escribir("datos-v2", siguienteDb)) throw new Error("No se pudo guardar el resultado en este dispositivo. Se conserva la copia de seguridad.");
        db = siguienteDb; versionDatos++;
        dlg.close(); mostrarFechasPendientes(); pintarTodo();
        setEstado("Descartados los cambios de " + plural(filas.length, "serie", "series") + ". Copia conservada en la exportación de Ajustes.");
        sincronizar();
      } catch (e) {
        estadoDescarte.textContent = e instanceof SesionCambiada ? "La cuenta ha cambiado. Cierra esta ventana." : (e.message || "No se ha podido completar el descarte.");
        si.disabled = no.disabled = false;
      }
    };
  };
}

function abrirFechasPendientes() {
  if (!sesion || sesion.user_id !== cuentaLocal) return;
  const pendientes = seriesConFechaIncorrecta().slice(0, 20);
  if (!pendientes.length) { mostrarFechasPendientes(); return; }
  const ctx = contextoSesion(), dlg = document.createElement("dialog"); dlg.setAttribute("aria-label", "Corregir fechas de series");
  const cab = document.createElement("div"); cab.className = "d-cab";
  const titulo = document.createElement("h3"); titulo.className = "d-tit"; titulo.textContent = "Revisar fechas";
  const cerrar = document.createElement("button"); cerrar.type = "button"; cerrar.className = "cerrar"; cerrar.textContent = "✕"; cerrar.setAttribute("aria-label", "Cerrar"); cerrar.onclick = () => dlg.close(); cab.append(titulo, cerrar);
  const cuerpo = document.createElement("div"); cuerpo.className = "d-cuerpo";
  const info = document.createElement("p"); info.textContent = "Estas series siguen guardadas en el dispositivo. Elige el día correcto para cada fecha inválida. Se conservará una copia antes de corregir. Si hay más de 20, podrás revisar las siguientes después."; cuerpo.appendChild(info);
  botonDescartarFechas(cuerpo, dlg, ctx);
  const entradas = pendientes.map(s => {
    const bloque = document.createElement("fieldset"), leyenda = document.createElement("legend");
    leyenda.textContent = (nombreEj(s.ejercicio_id) || "Ejercicio") + (s.grupo ? " · " + s.grupo : "") + (s.borrado ? " · eliminado pendiente de sincronizar" : ""); bloque.appendChild(leyenda);
    const detalle = document.createElement("p"); detalle.textContent = "Serie: " + (s.reps || 0) + " rep. · " + (s.peso || 0) + " kg · " + (s.distancia || 0) + " m"; bloque.appendChild(detalle);
    const lab = document.createElement("label"); lab.className = "campo"; lab.textContent = "Fecha del entreno";
    const fecha = document.createElement("input"); fecha.type = "date"; fecha.required = true; fecha.min = "1000-01-01"; fecha.max = "9999-12-31";
    fecha.value = fechaSerieValida(s.fecha) ? s.fecha : ""; fecha.disabled = fechaSerieValida(s.fecha);
    lab.appendChild(fecha); bloque.appendChild(lab);
    if (!marcaSerieValida(s.actualizado)) {
      const aviso = document.createElement("p"); aviso.textContent = "La marca de última edición no es válida. Al confirmar se registrará esta corrección como una nueva edición, conservando la fecha del entrenamiento."; bloque.appendChild(aviso);
    }
    cuerpo.appendChild(bloque);
    return { id: s.id, original: JSON.stringify(s), fecha };
  });
  const aviso = document.createElement("p"); aviso.className = "aviso"; aviso.setAttribute("role", "status"); cuerpo.appendChild(aviso);
  const guardar = document.createElement("button"); guardar.type = "button"; guardar.className = "anadir"; guardar.textContent = "Guardar correcciones y sincronizar";
  guardar.onclick = () => {
    try { comprobarSesion(ctx); } catch { aviso.textContent = "La cuenta ha cambiado. Cierra esta ventana."; return; }
    if (sincronizando) { aviso.textContent = "Espera a que termine la sincronización y vuelve a pulsar."; return; }
    for (const e of entradas) {
      if (!fechaSerieValida(e.fecha.value)) { e.fecha.reportValidity(); aviso.textContent = "Selecciona una fecha válida para cada serie."; return; }
      const actual = db.series[e.id];
      if (!actual || JSON.stringify(actual) !== e.original || actual.conflicto) { aviso.textContent = "Una serie ha cambiado o tiene un conflicto. Cierra y abre de nuevo la revisión; resuelve primero los conflictos pendientes."; return; }
    }
    const copia = { creado: new Date().toISOString(), series: entradas.map(e => ({ original: JSON.parse(e.original), fechaElegida: e.fecha.value })) };
    const copias = leer("fechas-series-copias-v1") || [];
    if (!escribir("fechas-series-copias-v1", [...copias, copia])) { aviso.textContent = "No hay espacio para conservar la copia. Exporta tus datos desde Ajustes antes de corregir."; return; }
    entradas.forEach(e => cambiar("series", { ...db.series[e.id], fecha: e.fecha.value }, true));
    // Guardar antes de intentar la red; nunca marcar como sincronizadas sin respuesta correcta.
    guardarLocal(); dlg.close(); mostrarFechasPendientes(); pintarTodo(); sincronizar();
  };
  cuerpo.appendChild(guardar); dlg.append(cab, cuerpo); document.body.appendChild(dlg);
  dlg.addEventListener("close", () => dlg.remove(), { once: true }); dlg.showModal();
}

// El error de guardado debe explicar la causa sin mostrar filas, tokens ni datos personales.
// Ejercicios: operaciones diferenciadas, sin upsert (la RLS evalúa también la política INSERT en ON CONFLICT y rechazaría a un
// editor que modifique un compartido ajeno). 1) UPDATE por id SIN user_id (el propietario original no se toca);
// 2) solo si no existía, INSERT de un ejercicio de la propia cuenta. Un fallo en un ejercicio no bloquea los demás ni el resto de tablas:
// esa fila sigue pendiente (sucio) y se reintenta en la siguiente sincronización.
async function subirEjercicios(filas) {
  const fallos = [];
  for (const f of filas) {
    try {
      const { id, user_id, ...cambios } = f;
      const patch = () => api("/rest/v1/ejercicios?id=eq." + encodeURIComponent(id), { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(cambios) });
      let u = await patch();
      for (let k = 0; k < 3 && !u.ok && await faltaColumnaOpcional(u); k++) { columnasFaltan.forEach(c => { delete cambios[c]; delete f[c]; }); u = await patch(); }   // servidor sin P6 o sin P8
      if (!u.ok) throw await errorGuardado("ejercicios", u);
      const actualizadas = await u.json().catch(() => null);
      if (!Array.isArray(actualizadas)) throw new Error("Respuesta no válida al actualizar un ejercicio.");
      if (!actualizadas.length) {
        if (!f.compartido) {
          // Privado heredado que no existe en la nube: no se crea (catálogo único), se conserva en local y deja de contar como pendiente.
          const v = db.ejercicios[id]; if (v) v.retenido = true;
          continue;
        }
        if (user_id !== sesion.user_id || !puedeCrearEjercicios()) throw new Error("Tu cuenta no puede modificar este ejercicio.");
        const alta = () => api("/rest/v1/ejercicios", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(f) });
        let i = await alta();
        for (let k = 0; k < 3 && !i.ok && await faltaColumnaOpcional(i); k++) { columnasFaltan.forEach(c => { delete f[c]; }); i = await alta(); }   // servidor sin P6 o sin P8
        if (!i.ok) throw await errorGuardado("ejercicios", i);
      }
      const v = db.ejercicios[id];
      if (v && v.actualizado === f.actualizado) v.sucio = false;
    } catch (e) {
      if (e instanceof SesionCaducada || e instanceof SesionCambiada) throw e;
      fallos.push({ id: f.id, nombre: f.nombre, mensaje: e.message || "Error al guardar" });
    }
  }
  return fallos;
}
let fallosEjercicios = [];
async function errorGuardado(tabla, respuesta) {
  const e = await respuesta.clone().json().catch(() => ({}));
  const codigo = /^[A-Z0-9]{5,12}$/.test(e.code || "") ? e.code : "";
  const mensaje = String(e.message || "");
  let causa = "";
  if (codigo === "22P02") {
    const tipo = (mensaje.match(/(?:type|syntax for)\s+(integer|bigint|smallint|numeric|boolean|uuid|json|date|timestamp)/i) || [])[1];
    causa = "Hay un valor con formato no válido" + (tipo ? " para " + tipo : "") + ".";
  } else if (codigo === "23503") causa = "Una serie hace referencia a un ejercicio u otro registro que no está disponible en la nube.";
  else if (codigo === "23502") {
    const campo = (mensaje.match(/column "([a-z_]+)"/i) || [])[1];
    causa = "Falta un dato obligatorio" + (TABLAS[tabla].campos.includes(campo) ? ": " + campo : "") + ".";
  } else if (codigo === "23514") causa = "Un valor no cumple las condiciones de la base de datos.";
  else if (codigo === "22003") causa = "Un valor numérico supera el límite de la base de datos.";
  else if (codigo === "22007" || codigo === "22008") {
    const tipo = (mensaje.match(/type (date|timestamp with time zone|timestamp without time zone|timestamp|time)/i) || [])[1];
    causa = "El servidor rechaza un formato de fecha u hora" + (tipo ? " (" + tipo + ")" : "") + ".";
    if (tabla === "series" && !seriesConFechaIncorrecta().length) causa += " Las fechas de las series tienen formato válido en la app; falta revisar la causa en el servidor.";
  }
  else if (codigo === "PGRST204" || codigo === "42703") {
    const campo = TABLAS[tabla].campos.find(c => mensaje.includes("'" + c + "'") || mensaje.includes('"' + c + '"') || mensaje.includes(tabla + "." + c));
    causa = "La base de datos no reconoce un campo de esta versión" + (campo ? ": " + campo : "") + ".";
  } else if (codigo === "42501") causa = "La cuenta no tiene permiso para guardar este registro.";
  return new Error("No se pudo guardar " + tabla + " (" + respuesta.status + (codigo ? " · " + codigo : "") + "). " + (causa ? causa + " " : "") + "Los cambios siguen pendientes. Conserva este aviso para resolver la causa.");
}

// Conversión local y conservadora: solo se aceptan líneas que el lector ya entiende.
// Lo ambiguo permanece en el editor; nunca se inventan ejercicios ni se descartan líneas.
// Formato de documento: «2) Press banca:» y viñetas «Cal:», «Método Bilbo:»…
// Solo convertir cuando todas las líneas pertenecen a esta estructura.
function leerRutinaNumerada(texto, nombre) {
  const lineas = String(texto || "").replace(/\r/g, "").replace(/\*\*/g, "").split("\n");
  const ejercicios = []; let actual = null, linea = null;
  for (const raw of lineas) {
    const l = raw.trim(); if (!l) continue;
    const cab = l.match(/^\d+[.)]\s+(.+?):\s*$/);
    if (cab) {
      if (cab[1].length > 80) return null;
      actual = { nombre: cab[1].trim(), lineas: [] }; ejercicios.push(actual); linea = null; continue;
    }
    if (!actual) return null;
    const vineta = l.match(/^[•●▪*–-]\s+(.+)$/);
    if (vineta) { linea = { texto: vineta[1] }; actual.lineas.push(linea); }
    else if (linea) linea.texto += " " + l; // Saltos de línea introducidos por el PDF.
    else return null;
  }
  if (!ejercicios.length) return null;
  const items = [];
  for (const ej of ejercicios) {
    if (!ej.lineas.length) return null;
    const tipo = adivinarTipo(ej.nombre);
    // Este patrón describe series de fuerza; otros deportes siguen con su lector habitual.
    if (tipo !== "fuerza") return null;
    for (const l of ej.lineas) {
      const m = l.texto.match(/^([^:]+):\s*(.+)$/);
      if (!m || l.texto.length > 300) return null;
      const etiqueta = m[1], cuerpo = m[2], series = [];
      const cal = /^(cal\.?|calentamiento)\b/i.test(etiqueta), bilbo = /\bbilbo\b/i.test(etiqueta);
      if (!cal && !bilbo && !/^(resistencia|series?|principal|aproximaci[oó]n)\b/i.test(etiqueta)) return null;
      const pctEtiqueta = etiqueta.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:1\s*)?RM\b/i);
      for (const tramo of cuerpo.split(/\s*\+\s*/)) {
        const q = tramo.match(/^(\d+)\s*[x×]\s*(m[aá]x(?:imas?)?|\d+(?:\s*[-–]\s*\d+)?)\s*(?:repeticiones|reps?|rep\.)?\b\s*(.*)$/i);
        if (!q || !(+q[1] >= 1 && +q[1] <= 50)) return null;
        const resto = q[3], pct = resto.match(/\(\s*(\d+(?:[.,]\d+)?)\s*%\s*(?:1\s*)?RM\s*\)/i) || pctEtiqueta;
        const peso = resto.match(/\(\s*(\d+(?:[.,]\d+)?)\s*kg\s*\)/i);
        if (pct && peso) return null; // Carga ambigua: no elegir entre kilos y porcentaje.
        // No esconder otra prescripción incrustada sin separador.
        if (/\d+\s*[x×]\s*\d/i.test(resto)) return null;
        const valor = leerValor(q[2].replace(/\s/g, "").replace(/–/g, "-") + (pct ? " @" + pct[1] + "%" : "") + (peso ? " @" + peso[1] + "kg" : ""), "fuerza");
        if (valor.error) return null;
        // Las indicaciones originales (recámara, técnica, D/4′…) quedan intactas
        // para revisión, sin asignar descansos ambiguos a todas las series.
        for (let i = 0; i < +q[1]; i++) series.push({ ...valor, calentamiento: cal, bilbo, nota: l.texto });
      }
      const seccion = cal ? "Calentamiento" : bilbo ? "Método Bilbo"
        : /^resistencia/i.test(etiqueta) ? "Resistencia"
        : /^aproximaci[oó]n/i.test(etiqueta) ? "Aproximación" : "Parte principal";
      items.push({ ejercicio: ej.nombre, tipo: "fuerza", seccion, series });
    }
  }
  const titulo = String(nombre || "Entrenamiento importado").replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").slice(0,60);
  return { nombre: titulo, nota: "Las indicaciones originales se conservan en las notas de las series. Puedes revisar y editar los descansos aquí antes de guardar.", semanas: 0, bloques: [{ sesiones: [{ nombre: titulo, dias: [], items }] }], multi: false, conDias: false };
}

function prepararTextoImportado(texto, nombre) {
  const limpio = String(texto || "").replace(/\r/g, "").replace(/\*\*|__/g, "");
  if (/^\s*RUTINA\s*:/im.test(limpio)) return limpio;
  const lineas = limpio.split("\n"), salida = ["RUTINA: " + (nombre || "Entrenamiento importado").replace(/\.[^.]+$/, "").slice(0, 60)];
  let sesion = false, ejercicios = 0;
  for (const original of lineas) {
    const l = original.trim();
    if (!l || /^```/.test(l) || /^[-=]{3,}$/.test(l)) continue;
    const sinMarca = l.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "");
    const ej = leerEjercicio(sinMarca, true);
    if (!ej.error) {
      if (!sesion) { salida.push("## Sesión"); sesion = true; }
      salida.push("- " + sinMarca); ejercicios++; continue;
    }
    if (/^(?:#{1,3}\s*)?SEMANA\s+\d+\s*:?$/i.test(l)) { salida.push(l.replace(/^#+\s*/, "").replace(/:$/, "")); sesion = false; continue; }
    if (/^SEMANAS\s*:|^NOTA\s*:/i.test(l)) { salida.push(l); continue; }
    const encabezado = l.replace(/^#{1,6}\s*/, "").replace(/:$/, "");
    if (/^(cal(?:entamiento)?\.?|parte principal|vuelta a la calma|enfriamiento|movilidad|m[eé]todo bilbo|bilbo|resistencia|aproximaci[oó]n)$/i.test(encabezado)) {
      if (!sesion) { salida.push("## Entrenamiento"); sesion = true; }
      salida.push("### " + (/^cal/i.test(encabezado) ? "Calentamiento" : encabezado)); continue;
    }
    if (/^#{1,3}\s+/.test(l) || /^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i.test(encabezado)) {
      const dia = encabezado.match(/^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b\s*[-:–]?\s*(.*)$/i);
      salida.push("## " + (dia ? (dia[2] || dia[1]) + " @ " + dia[1] : encabezado)); sesion = true; continue;
    }
    // Una introducción o tabla libre requiere revisión humana, no una conversión parcial.
    return limpio;
  }
  return ejercicios ? salida.join("\n") : limpio;
}

function validarEdicionIA() {
  $("iaMensaje").textContent = "";
  try { comprobarSesion(contextoIA); }
  catch { avisoImportacionIA("La sesión ha cambiado. Vuelve a importar desde tu cuenta."); return false; }
  if (!validarCamposBorradorIA()) return false;
  if (!rutinaIA?.nombre.trim() || sesionesImportadas().some(({s}) => !s.nombre.trim() || s.items.some(it => (it.bloque ? it.tramos : [it]).some(t => !t.ejercicio.trim())))) {
    avisoImportacionIA("Completa los nombres del entreno y sus ejercicios antes de guardar."); return false;
  }
  if (sesionesImportadas().some(({s}) => !s.items.length || (s.partesBorrador || []).some(p => !s.items.some(it => it.seccion === p)))) {
    avisoImportacionIA("Añade un ejercicio a las partes vacías o quítalas antes de guardar."); return false;
  }
  if (sesionesImportadas().some(({s}) => s.items.some(it => (it.bloque ? it.tramos : [it]).some(e => e.series.some(v => v.rango_min && v.rango_max && v.rango_min > v.rango_max))))) {
    avisoImportacionIA("Las repeticiones mínimas no pueden superar las máximas."); return false;
  }
  if (sesionesImportadas().some(({s}) => s.items.some(it => (it.bloque ? it.tramos : [it]).some(e => {
    const id=catalogoElegidoIA.get(e); return id && !vivos("ejercicios").some(x=>x.id===id && x.tipo===e.tipo);
  })))) { avisoImportacionIA("Un ejercicio elegido ya no está disponible. Vuelve a elegirlo en el catálogo."); return false; }
  if (!puedeCrearEjercicios()) {
    // Sin permiso de catálogo: cada ejercicio importado debe vincularse a uno que ya exista. No se crea ni se sustituye en silencio.
    let faltante = null;
    sesionesImportadas().forEach(({s}) => s.items.forEach(it => (it.bloque ? it.tramos : [it]).forEach(e => {
      if (faltante || catalogoElegidoIA.get(e)) return;
      if (!vivos("ejercicios").some(x => x.tipo === e.tipo && compacto(x.nombre) === compacto(e.ejercicio))) faltante = e.ejercicio;
    })));
    if (faltante) { avisoImportacionIA("«" + faltante + "» no está en el catálogo y tu cuenta no puede crear ejercicios. Elige uno de la lista en «Ejercicio guardado» o quita el ejercicio. No se ha guardado nada."); return false; }
  }
  sesionesImportadas().forEach(({s})=>partesImportacionIA(s));
  return true;
}
function sesionesImportadas() {
  return rutinaIA ? rutinaIA.bloques.flatMap((b, semana) => b.sesiones.map(s => ({ s, semana }))) : [];
}
function actualizarDestinoIA() {
  const sesiones = sesionesImportadas(), sel = $("iaDiaSesion"), anterior = sel.value;
  sel.textContent = "";
  sesiones.forEach(({ s, semana }, i) => {
    const op = document.createElement("option"); op.value = String(i);
    op.textContent = (rutinaIA.multi ? "Semana " + (semana + 1) + " · " : "") + s.nombre; sel.appendChild(op);
  });
  if ([...sel.options].some(op => op.value === anterior)) sel.value = anterior;
  $("iaDiaSesionL").hidden = sesiones.length < 2;
  $("iaDiaOp").hidden = !sesiones.length;

  $("iaMeso").hidden = !sesiones.length;
  $("iaAvisoDias").textContent = "Puedes renombrar las partes y editar ejercicios y series antes de guardar.";
  actualizarGuardadoIA(true);
}

let sincronizando = false, repetir = false;
async function sincronizar() {
  if (!sesion) return;
  if (sincronizando) { repetir = true; return; }
  sincronizando = true;
  try {
    await cargarPerfil();
    if (!perfil.aprobado) { mostrarPendiente(); return; }
    if ($("app").hidden) mostrarApp();
    do {
      repetir = false;
      let cambio = false;
      // Bajar solo lo que ha cambiado en el servidor (con 5 s de margen)
      for (const t of Object.keys(TABLAS)) {
        const desde = cursores[t] ? "&servidor_ts=gte." + encodeURIComponent(new Date(Date.parse(cursores[t]) - 5000).toISOString()) : "";
        let lectura = await leerTablaCompleta(t, desde), r = lectura.respuesta;
        if (!r.ok) throw new Error("No se pudo leer " + t + " (" + r.status + "). Los cambios siguen pendientes.");
        for (const f of lectura.filas) {
          if (mezclar(t, f)) cambio = true;
          if (!cursores[t] || Date.parse(f.servidor_ts) > Date.parse(cursores[t])) cursores[t] = f.servidor_ts;
        }
      }
      guardarLocal();
      if (cambio) pintarTodo();
      // Subir lo pendiente
      fallosEjercicios = [];
      for (const t of Object.keys(TABLAS)) {
        const pend = Object.values(db[t]).filter(v => v.sucio && !(t === "ejercicios" && !subibleEj(v)));
        if (!pend.length) continue;
        if (pend.some(v => v.conflicto)) { mostrarConflictos(); throw new Error("Revisa los cambios pendientes antes de sincronizar."); }
        if (t === "series" && mostrarFechasPendientes()) {
          throw new Error("Hay series con una fecha o marca de edición incorrecta. Pulsa Revisar fechas pendientes para corregirlas; los datos se conservan.");
        }
        const filas = pend.map(v => { const f = {}; camposDe(t).forEach(c => { f[c] = v[c] ?? (c in DEFECTOS ? DEFECTOS[c] : 0); }); f.user_id = t === "ejercicios" ? (v.user_id || sesion.user_id) : sesion.user_id; return f; });   // los ejercicios del catálogo conservan a su dueño
        if (t === "ejercicios") { fallosEjercicios = await subirEjercicios(filas); guardarLocal(); continue; }
        const subir = () => api("/rest/v1/" + t + "?on_conflict=" + TABLAS[t].conflicto, {
          method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(filas)
        });
        let w = await subir();
        for (let k = 0; k < 3 && !w.ok && await faltaColumnaOpcional(w, t); k++) { faltanPorTabla[t].forEach(c => filas.forEach(f => { delete f[c]; })); w = await subir(); }   // servidor sin una columna opcional: se sube sin ella
        if (!w.ok) throw await errorGuardado(t, w);
        filas.forEach(f => { const v = db[t][f[TABLAS[t].clave]]; if (v && v.actualizado === f.actualizado) v.sucio = false; });
        guardarLocal();
      }
    } while (repetir);
    const sugerenciasEnviadas = await enviarSugerencias();
    if (fallosEjercicios.length) setEstado("No se pudo sincronizar el ejercicio «" + fallosEjercicios[0].nombre + "»" + (fallosEjercicios.length > 1 ? " y " + (fallosEjercicios.length - 1) + " más" : "") + ": " + fallosEjercicios[0].mensaje + " El resto de cambios sí se ha sincronizado y este seguirá pendiente.", true);
    else setEstado(hayPendientes() || !sugerenciasEnviadas ? "Hay cambios pendientes de sincronizar" : "Sincronizado", hayPendientes() || !sugerenciasEnviadas);
    mostrarConflictos();
  } catch (e) {
    if (e instanceof SesionCaducada) cerrarSesion("Tu sesión ha caducado. Vuelve a entrar; lo que escribiste sigue guardado en este dispositivo.");
    else if (e instanceof SesionCambiada) return;
    else { guardarLocal(); setEstado(navigator.onLine === false ? "Sin conexión · los cambios siguen guardados en el dispositivo" : (e.message || "No se pudo sincronizar. Los cambios siguen pendientes."), true); }
  } finally {
    sincronizando = false;
  }
}

function mostrarConflictos() {
  const conflictos = Object.keys(TABLAS).flatMap(t => Object.values(db[t]).filter(f => f.conflicto).map(f => ({ t, f })));
  let boton = $("revisarConflictos");
  if (!boton && conflictos.length) {
    boton = document.createElement("button"); boton.id = "revisarConflictos"; boton.type = "button"; boton.className = "enlace";
    boton.textContent = "Revisar cambios pendientes"; estado.after(boton);
  }
  if (!boton) return;
  boton.hidden = !conflictos.length;
  boton.onclick = () => {
    const { t, f } = conflictos[0], k = f[TABLAS[t].clave], remoto = f.conflicto;
    const versionElegida = f.actualizado;
    const elegir = usarLocal => {
      if (db[t][k] !== f || f.actualizado !== versionElegida || f.conflicto !== remoto) {
        mostrarConflictos(); setEstado("El registro ha cambiado. Abre de nuevo la revisión antes de elegir.", true); return;
      }
      const copiaLocal = { ...f }; delete copiaLocal.conflicto;
      const copias = leer("conflictos-copia-v1") || [];
      copias.push({ tabla: t, clave: k, fecha: new Date().toISOString(), local: copiaLocal, nube: remoto });
      if (!escribir("conflictos-copia-v1", copias)) { setEstado("Exporta una copia antes de resolver el conflicto: falta espacio local.", true); return; }
      if (usarLocal) {
        cambiar(t, copiaLocal, true);
        db[t][k].actualizado = new Date(Math.max(Date.now(), Date.parse(remoto.actualizado) + 1)).toISOString();
      } else {
        db[t][k].sucio = false;
        delete db[t][k].conflicto;
        mezclar(t, remoto);
      }
      guardarLocal(); mostrarConflictos(); pintarTodo(); sincronizar();
    };
    abrirMenu("Cambios de dos dispositivos", (f.nombre || f.fecha || "Registro") + ": hay dos versiones. Se guardará una copia de ambas, incluida al exportar tus datos.", [
      { texto: "Conservar mis cambios de este dispositivo", accion: () => elegir(true) },
      { texto: "Usar la versión de la nube", accion: () => elegir(false) },
      { texto: "Decidir más tarde", accion: () => {} }
    ]);
  };
}

// ---------- Ventanas pequeñas: menú de opciones y pedir un nombre ----------
// Confirmación antes de borrar: ventana con «Cancelar» y «Eliminar» (Esc o tocar fuera = cancelar)
// ---------- Vista previa desplegable de ejercicios (compartidos, mesociclos, plantillas) ----------
// items en formato compartido ({ejercicio, tipo, series}) o propio ({ejercicio_id, series}); con las partes como subtítulos
function listaItems(items) {
  const comp = items.map(it => it.ejercicio || (it.tramos && it.tramos[0] && it.tramos[0].ejercicio) ? it : paraCompartir([it])[0]);
  const ul = document.createElement("ul");
  ul.className = "vp-lista";
  const linea = it => { const li = document.createElement("li"); li.textContent = textoItemRutina(it); return li; };
  for (let i = 0; i < comp.length;) {
    const parte = comp[i].seccion || "";
    if (!parte) { ul.appendChild(linea(comp[i++])); continue; }
    const itemsParte = [];
    while (i < comp.length && (comp[i].seccion || "") === parte) itemsParte.push(comp[i++]);
    const li = document.createElement("li"); li.className = "rutina-parte-acordeon";
    const d = document.createElement("details"); d.className = "rutina-parte-det"; d.open = true;
    const s = document.createElement("summary");
    const n = contarSeries(itemsParte);
    s.textContent = parte + " · " + n + (n === 1 ? " serie" : " series");
    const dentro = document.createElement("ul");
    itemsParte.forEach(it => dentro.appendChild(linea(it)));
    d.append(s, dentro); li.appendChild(d); ul.appendChild(li);
  }
  if (!comp.length) { const li = document.createElement("li"); li.textContent = "Sin ejercicios"; ul.appendChild(li); }
  return ul;
}
function desplegableItems(titulo, items, abierto) {
  const d = document.createElement("details");
  d.className = "vp-det";
  d.open = !!abierto;
  const s = document.createElement("summary");
  s.textContent = titulo + " · " + contarSeries(items) + (contarSeries(items) === 1 ? " serie" : " series");
  d.append(s, listaItems(items));
  return d;
}
// Mesociclo compartido: cada día (o cada semana y día, si cambia cada semana) con sus plantillas desplegables
function vistaMesoCompartido(x) {
  const caja = document.createElement("div"), mm = x.mesociclo, dias = mm.dias || {};
  const dia = (d, etiqueta) => (d || []).forEach(i => { const p = x.plantillas[i]; if (p) caja.appendChild(desplegableItems(etiqueta + " · " + p.nombre, p.items)); });
  const semanas = Object.keys(dias).filter(k => /^s\d+$/.test(k)).sort((a, b) => +a.slice(1) - +b.slice(1));
  if (semanas.length) semanas.forEach(k => { const h = document.createElement("p"); h.className = "bc-t"; h.textContent = "Semana " + k.slice(1); caja.appendChild(h); NOMBRES.forEach((n, i) => dia(dias[k][i], n)); });
  else NOMBRES.forEach((n, i) => dia(dias[i], n));
  if (!caja.children.length) x.plantillas.forEach(p => caja.appendChild(desplegableItems(p.nombre, p.items)));
  return caja;
}
function confirmar(titulo, texto, si) {
  return new Promise(res => {
    const d = $("dlgConfirmar");
    $("confTit").textContent = titulo;
    $("confTxt").textContent = texto || "";
    $("confTxt").hidden = !texto;
    $("confSi").textContent = si || "Eliminar";
    let hecho = false;
    const fin = v => { if (hecho) return; hecho = true; if (d.open) d.close(); res(v); };
    $("confSi").onclick = () => fin(true);
    $("confNo").onclick = () => fin(false);
    d.onclose = () => fin(false);
    d.onclick = e => { if (e.target === d) fin(false); };
    d.showModal();
    $("confNo").focus();
  });
}
// Aviso importante (INC-UI-006): ventana modal centrada con título, explicación y «Aceptar». Solo informa: no cambia de pantalla ni modifica datos.
// Si ya hay uno abierto se sustituye (no se acumulan). Para confirmaciones menores se sigue usando setEstado.
function avisoImportante(titulo, texto) {
  const d = $("dlgAviso");
  if (!d) { setEstado(texto || titulo, true); return Promise.resolve(); }
  return new Promise(res => {
    $("avTit").textContent = titulo;
    $("avTxt").textContent = texto || "";
    $("avTxt").hidden = !texto;
    let hecho = false;
    const fin = (cerrar = true) => { if (hecho) return; hecho = true; if (cerrar && d.open) d.close(); res(); };
    if (d._fin) d._fin(false);       // sustituye al aviso anterior sin cerrar la ventana (evita un «close» diferido que cerraría el nuevo)
    d._fin = fin;
    $("avOk").onclick = () => fin();
    d.onclose = () => fin();
    d.onclick = e => { if (e.target === d) fin(); };
    if (!d.open) d.showModal();
    $("avOk").focus({ preventScroll: true });
  });
}
// Texto de la confirmación a partir del antiguo «Pulsa otra vez: …»
const textoConfirmar = t => { const m = String(t || "").match(/^Pulsa otra vez:\s*(.+)$/i); return m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) + "." : "No se puede deshacer."; };
function abrirMenu(titulo, detalle, opciones, extra) {
  $("menuTit").textContent = titulo;
  $("menuDet").textContent = detalle || "";
  $("menuDet").hidden = !detalle;
  // Contenido desplegable opcional (vista previa de ejercicios) entre el texto y las opciones
  $("menuExtra").textContent = "";
  $("menuExtra").hidden = !extra;
  if (extra) $("menuExtra").appendChild(extra);
  const cont = $("menuOpciones");
  cont.textContent = "";
  // v367 (MEJ-UI-020 L10): { grupo: "Título" } pinta un encabezado de grupo (h4, no pulsable ni enfocable; se omite si no le sigue ninguna acción)
  const lista = opciones.filter(Boolean);
  lista.forEach((o, k) => {
    if (o.grupo) {
      if (!lista[k + 1] || lista[k + 1].grupo) return;
      const t = document.createElement("h4");
      t.className = "menu-grupo"; t.textContent = o.grupo;
      cont.appendChild(t);
      return;
    }
    const b = document.createElement("button");
    b.type = "button";
    b.className = "opcion" + (o.peligro ? " peligro-op" : "");
    b.textContent = o.texto;
    b.addEventListener("click", () => {
      if (o.peligro) {
        $("menu").close();
        confirmar("¿" + o.texto.replace(/…$/, "") + "?", textoConfirmar(o.confirmar), "Eliminar").then(ok => { if (ok) o.accion(); });
        return;
      }
      if (!o.mantener) $("menu").close();
      ultimoTocado = null;   // mover, borrar, pegar…: que la pantalla no salte para «sujetar» el ejercicio
      o.accion();
    });
    cont.appendChild(b);
  });
  if (!$("menu").open) $("menu").showModal();
}
// Texto largo (descripción): devuelve el texto ("" = quitarlo) o null si se cancela
function pedirTexto(titulo, valor, ayuda) {
  return new Promise(resolver => {
    const d = $("dlgTexto");
    $("txtTit").textContent = titulo;
    $("txtAyuda").textContent = ayuda || "";
    $("txtInput").value = valor || "";
    d.returnValue = "";
    d.onclose = () => resolver(d.returnValue === "ok" ? $("txtInput").value.trim().slice(0, 300) : d.returnValue === "quitar" ? "" : null);
    d.showModal();
    $("txtInput").focus();
  });
}
const AYUDA_NOTA = "Por ejemplo «Tempo 3-2-1-2», «Banda roja», «EEP 2 (en reserva)», «Pausa 2 s abajo» o cómo hacerlo. Se ve debajo del ejercicio y en el modo entreno.";
// Pone la misma descripción a todas las series de un ejercicio (o de un tramo de un bloque) en ese día
// Ejercicios aún sin series: su descripción espera aquí (en este dispositivo) hasta que se apunte la primera serie
let esperaNota = leer("espera-nota-v1") || {};
const borradores = {};   // editores de Semana sin confirmar: solo memoria, nunca series ni sincronización
// «Hecho»/Enter en un campo cierra el teclado o avanza según su handler; nunca confirma.
// Enter/Espacio sobre el botón Guardar siguen enviando el formulario de forma accesible.
function confirmarSemanaConBoton(form) {
  form.addEventListener("keydown", ev => {
    if (ev.key === "Enter" && ev.target.matches("input") && !ev.defaultPrevented) {
      ev.preventDefault(); ev.target.blur();
    }
  });
}
let esperaLetra = leer("espera-letra-v1") || {};
// Marca que un ejercicio o bloque empieza una letra nueva (C1…) o sigue la anterior (B3…)
// v342: SOLO tras esta acción (empezar letra nueva / seguir con la anterior) los grupos de letra del ejercicio afectado se pintan desplegados y quedan
// guardados como abiertos: la numeración cambia, con ella la clave del grupo, y de otro modo el grupo con el que se trabaja saldría plegado.
let abrirLetrasDe = null;
function ponerLetraNueva(dia, grupo, clave, espera, v) {
  if (espera) { if (v) esperaLetra[dia.id + "|" + clave] = 1; else delete esperaLetra[dia.id + "|" + clave]; escribir("espera-letra-v1", esperaLetra); }
  else { seriesDeItem(dia.id, grupo, clave).forEach(x => cambiar("series", { ...x, letra_nueva: v }, true)); persistir(); }
  abrirLetrasDe = { dia: dia.id, clave, previa: !!v };
  try { pintarDia(dia); } finally { abrirLetrasDe = null; }
}
async function editarNota(dia, seriesItem, titulo, claveEspera) {
  const actual = (seriesItem.find(x => x.nota) || {}).nota || (!seriesItem.length && claveEspera ? esperaNota[dia.id + "|" + claveEspera] || "" : "");
  const t = await pedirTexto(titulo, actual, AYUDA_NOTA);
  if (t === null || t === actual) return;
  if (!seriesItem.length && claveEspera) {
    if (t) esperaNota[dia.id + "|" + claveEspera] = t; else delete esperaNota[dia.id + "|" + claveEspera];
    escribir("espera-nota-v1", esperaNota);
  } else {
    seriesItem.forEach(x => cambiar("series", { ...x, nota: t }, true));
    persistir();
  }
  pintarDia(dia);
}
const notaDe = lista => (lista.find(x => x.nota) || {}).nota || "";
function lineaNota(texto, alTocar) {
  const n = document.createElement("button");
  n.type = "button"; n.className = "ej-nota"; n.textContent = texto;
  n.setAttribute("aria-label", "Descripción: " + texto + ". Toca para editarla");
  n.addEventListener("click", ev => { ev.stopPropagation(); alTocar(); });
  return n;
}
// Enter en un campo de una ventana guarda (su botón principal, marcado con data-enter); si la ventana no tiene, el campo
// se confirma (como al salir de él). Antes, en las ventanas de nombre, Enter pulsaba «Cancelar» y se perdía lo escrito
["rpeGuardar", "molGuardar", "claveGuardar", "mmGuardar", "carGuardar", "mesoGuardar"].forEach(id => { if ($(id)) $(id).dataset.enter = ""; });
document.addEventListener("click", e => { const b = e.target.closest("[data-cerrar]"); if (b) { const d = b.closest("dialog"); if (d) d.close(b.dataset.cerrar); } });
document.addEventListener("keydown", e => {
  if (e.key !== "Enter" || e.shiftKey || e.defaultPrevented || e.isComposing) return;
  const t = e.target;
  if (!t || t.tagName !== "INPUT" || /^(checkbox|radio|button|submit|file|range|color)$/.test(t.type)) return;
  const d = t.closest("dialog[open]");
  if (!d) return;
  const b = [...d.querySelectorAll("[data-enter]")].find(x => !x.disabled && x.offsetParent !== null);
  e.preventDefault();
  if (b) b.click(); else t.blur();
});
// Fondo quieto mientras haya una ventana abierta (se mira cada vez que se abre o se cierra una)
(() => {
  const mirar = () => document.documentElement.classList.toggle("con-ventana", !!document.querySelector("dialog[open]"));
  const obs = new MutationObserver(mirar);
  document.querySelectorAll("dialog").forEach(d => { obs.observe(d, { attributes: true, attributeFilter: ["open"] }); d.addEventListener("close", mirar); });
  // Las ventanas que se crean después (por si acaso) también
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.tagName === "DIALOG") { obs.observe(n, { attributes: true, attributeFilter: ["open"] }); n.addEventListener("close", mirar); } }))).observe(document.body, { childList: true });
})();
function pedirNombre(titulo, valor, ayuda) {
  return new Promise(resolver => {
    const d = $("dlgNombre");
    $("nomTit").textContent = titulo;
    $("nomAyuda").textContent = ayuda || "";
    $("nomInput").value = valor || "";
    d.returnValue = "";
    d.onclose = () => resolver(d.returnValue === "ok" ? $("nomInput").value.trim() || null : null);
    d.showModal();
    $("nomInput").select();
  });
}

// Modo efímero de reordenación: un solo día o una sola lista, sin guardarlo ni sincronizarlo.
let zonaReordenar = null, arrastreOrden = null, actualizandoOrden = false;
// v344 (MEJ-LISTAS-005): el asa que mueve una lista ENTERA (clase asa-listas, dentro de la cabecera de la lista) pertenece a la zona «listas» (el conjunto), no a la zona de esa lista
const raizOrden = el => el?.closest?.(el.classList?.contains("asa-listas") ? '[data-zona-orden="listas"]' : "[data-zona-orden]") || null;
// MEJ-BLQ-001 (2.17): una ventana marcada con data-orden-libre (la de «Editar superserie») reordena siempre, sin el modo «Reordenar» del día, y es ella la que se desplaza
const libreOrden = el => el?.closest?.("[data-orden-libre]") || null;
const puedeReordenar = el => !!libreOrden(el) || (!!zonaReordenar && raizOrden(el)?.dataset.zonaOrden === zonaReordenar);
const zonaOrdenPlegada = zona => zona.classList.contains(zona.classList.contains("dia") ? "plegado" : "cerrada");
function terminarModoOrden() {
  zonaReordenar = null;
  if (arrastreOrden) arrastreOrden.cancelar();
  actualizarModoOrden();
}
function instalarControlOrden(zona, cabecera, nombre) {
  zona.dataset.zonaOrden = zona.dataset.zonaOrden || "";
  zona.dataset.nombreOrden = nombre;
  const barra = document.createElement("div"); barra.className = "orden-barra"; barra.hidden = true;
  const estado = document.createElement("span"); estado.className = "orden-estado";
  estado.textContent = "Reordenando"; estado.hidden = true; estado.setAttribute("role", "status");
  const control = document.createElement("button"); control.type = "button";
  control.className = "nav-btn modo-orden"; control.textContent = "Reordenar"; control.setAttribute("aria-pressed", "false");
  control.addEventListener("click", () => {
    if (puedeReordenar(zona)) terminarModoOrden();
    else { terminarModoOrden(); zonaReordenar = zona.dataset.zonaOrden; actualizarModoOrden(); }
  });
  barra.append(control, estado); cabecera.appendChild(barra);
}
function actualizarModoOrden() {
  if (actualizandoOrden) return;
  actualizandoOrden = true;
  try {
    const zonas = [...document.querySelectorAll("[data-zona-orden]")];
    const actual = zonas.find(z => z.dataset.zonaOrden === zonaReordenar && !z.closest("[hidden]"));
    if (zonaReordenar && (!actual || zonaOrdenPlegada(actual) || !actual.querySelector(".asa") || document.querySelector("dialog[open]"))) terminarModoOrden();
    else if (arrastreOrden && !arrastreOrden.asa.isConnected) arrastreOrden.cancelar();
    zonas.forEach(z => {
      const activo = puedeReordenar(z), barra = z.querySelector(":scope > .dia-cab > .orden-barra, :scope > .lista-cab > .orden-barra, :scope > .listas-cab > .orden-barra");
      if (z.classList.contains("reordenando") !== activo) z.classList.toggle("reordenando", activo);
      if (barra) {
        const oculta = zonaOrdenPlegada(z) || !z.querySelector(".asa"), control = barra.querySelector(".modo-orden"), estado = barra.querySelector(".orden-estado");
        if (barra.hidden !== oculta) barra.hidden = oculta;
        if (estado.hidden === activo) estado.hidden = !activo;
        const texto = activo ? "Hecho" : "Reordenar";
        if (control.textContent !== texto) control.textContent = texto;
        const pressed = String(activo), etiqueta = (activo ? "Terminar de reordenar " : "Reordenar ") + z.dataset.nombreOrden;
        if (control.getAttribute("aria-pressed") !== pressed) control.setAttribute("aria-pressed", pressed);
        if (control.getAttribute("aria-label") !== etiqueta) control.setAttribute("aria-label", etiqueta);
      }
      z.querySelectorAll(".asa").forEach(asa => {
        if (asa.classList.contains("asa-listas") && z.dataset.zonaOrden !== "listas") return;   // v344: el asa de una lista entera la gobierna la zona «listas», no la zona de esa lista
        if (asa.tabIndex !== (activo ? 0 : -1)) asa.tabIndex = activo ? 0 : -1;
        if (asa.getAttribute("aria-disabled") !== String(!activo)) asa.setAttribute("aria-disabled", String(!activo));
      });
    });
  } finally { actualizandoOrden = false; }
}
// Mantener la zona en los repintados, pero cancelar un arrastre cuyo nodo haya sido sustituido.
let ordenPendiente = false;
new MutationObserver(() => {
  if (ordenPendiente) return;
  ordenPendiente = true; queueMicrotask(() => { ordenPendiente = false; actualizarModoOrden(); });
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "open"] });
document.addEventListener("pointerdown", e => {
  const zona = raizOrden(e.target);
  if (zonaReordenar && zona && zona.dataset.zonaOrden !== zonaReordenar) terminarModoOrden();
}, true);
window.addEventListener("blur", terminarModoOrden);
document.addEventListener("visibilitychange", () => { if (document.hidden) terminarModoOrden(); });

// ---------- MEJ-UI-021 (v334): una sola fila fija bajo la cabecera del día con el desplegable más profundo que sigue abierto y se ha desplazado fuera de la vista ----------
// Los encabezados de entreno y parte no son sticky (en móvil «solo el día queda fijo» y en escritorio nunca lo fueron), así que esta fila la gestiona JS: efímera, sin datos,
// sin tocar el scroll (solo lee posiciones). Muestra «Entreno › Parte», con «Plegar» (misma acción que pulsar su título) y, al tocar el nombre, vuelve a ese encabezado.
// Al plegarlo pasa a mostrar el del padre; al salir del contenedor desaparece. Se oculta con Reordenar, arrastre, ventanas, zoom con pellizco o mientras se escribe.
const ctxFijo = (() => {
  const barra = document.createElement("div"), ruta = document.createElement("button"), plegar = document.createElement("button"), sonda = document.createElement("div");
  barra.id = "ctxFijo"; barra.className = "ctx-fijo"; barra.hidden = true; barra.setAttribute("role", "group"); barra.setAttribute("aria-label", "Desplegable abierto");
  ruta.type = "button"; ruta.className = "ctx-ruta"; plegar.type = "button"; plegar.className = "ctx-plegar"; plegar.textContent = "Plegar ▴";
  sonda.className = "ctx-sonda"; sonda.setAttribute("aria-hidden", "true");
  barra.append(ruta, plegar); document.body.append(barra, sonda);
  let cab = null, pendiente = false;   // cab: encabezado representado
  const nombre = (el, sel) => { const x = el && el.querySelector(sel); return x ? x.textContent.trim() : ""; };
  const ocultar = () => { if (!barra.hidden) barra.hidden = true; cab = null; };
  function actualizar() {
    pendiente = false;
    const vista = $("vistaSemana");
    const foco = document.activeElement;
    if (!vista || vista.offsetParent === null || document.querySelector("dialog[open]") || zonaReordenar || arrastreActivo || vista.querySelector(".reordenando") ||
        (window.visualViewport && visualViewport.scale > 1.02) || (foco && foco !== document.body && vista.contains(foco) && foco.matches("input, textarea, [contenteditable]"))) return ocultar();
    const tope = sonda.getBoundingClientRect().top;
    const dia = [...vista.querySelectorAll(".dia:not(.plegado)")].find(d => { const r = d.getBoundingClientRect(); return r.top <= tope + 1 && r.bottom > tope + 60; });
    if (!dia) return ocultar();
    const dr = dia.getBoundingClientRect(), dcab = dia.querySelector(":scope > .dia-cab"), cr0 = dcab && dcab.getBoundingClientRect();
    const cs0 = dcab && getComputedStyle(dcab), pegada = cs0 && cs0.position === "sticky" ? parseFloat(cs0.top) || 0 : null;
    const L = pegada !== null && Math.abs(cr0.top - pegada) <= 2 ? cr0.bottom : tope;   // debajo de la cabecera del día si está fijada (en escritorio su «top» propio)
    let mejor = null, prof = -1;
    dia.querySelectorAll(".grupo:not(.g-plegado) > .grupo-cab, .parte-caja:not(.p-plegada) > .parte-cab").forEach(h => {
      const r = h.getBoundingClientRect(), c = h.parentElement.getBoundingClientRect();
      if (!(r.height > 0) || r.bottom > L + 2 || c.bottom <= L + 46) return;   // solo los que se han ido por arriba y cuyo contenedor sigue bajo la fila
      let d = 0; for (let e = h; e && e !== dia; e = e.parentElement) d++;
      if (d >= prof) { prof = d; mejor = h; }
    });
    if (!mejor) return ocultar();
    cab = mejor;
    const esParte = mejor.classList.contains("parte-cab"), grupo = mejor.closest(".grupo");
    const g = nombre(grupo && grupo.querySelector(":scope > .grupo-cab"), ".gn-txt") || nombre(grupo && grupo.querySelector(":scope > .grupo-cab"), ".g-nombre"), p = esParte ? nombre(mejor, ".p-nombre") : "";
    const texto = [g, p].filter(Boolean).join(" › ") || "Desplegable abierto";
    if (ruta.textContent !== texto) { ruta.textContent = texto; ruta.title = texto; ruta.setAttribute("aria-label", "Ir al encabezado: " + texto); plegar.setAttribute("aria-label", "Plegar " + (p || g)); }
    barra.style.left = dr.left + "px"; barra.style.width = dr.width + "px"; barra.style.top = L + "px";
    if (barra.hidden) barra.hidden = false;
  }
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } };
  plegar.addEventListener("click", () => { const t = cab && cab.querySelector(".p-toggle, .g-toggle"); if (t) { t.click(); pedir(); setTimeout(pedir, 120); } });
  ruta.addEventListener("click", () => { if (!cab) return; const L = barra.getBoundingClientRect().bottom; window.scrollTo({ top: window.scrollY + cab.getBoundingClientRect().top - L - 2, behavior: "auto" }); pedir(); });
  addEventListener("scroll", pedir, { passive: true }); addEventListener("resize", pedir);
  if (window.visualViewport) visualViewport.addEventListener("resize", pedir);
  document.addEventListener("click", () => setTimeout(pedir, 60), true);
  document.addEventListener("focusin", pedir); document.addEventListener("focusout", () => setTimeout(pedir, 0));
  new MutationObserver(pedir).observe($("vistaSemana"), { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  return { pedir };
})();

// ---------- Semana ----------
const dias = DIAS.map((_, i) => {
  const col = document.createElement("section");
  col.className = "dia";
  // Cabecera ligera: el nombre abre el día solo; la negrita aparece solo mientras se escribe
  // El título despliega o pliega el día; ⤢ lo abre solo, a pantalla completa
  col.innerHTML = '<div class="dia-cab"><button type="button" class="dia-abrir" aria-expanded="true"><span class="flecha-dia" aria-hidden="true">▸</span><span class="dia-nombre"></span><span class="dia-fecha"></span></button>' +
                  '<span class="anillo" hidden></span>' +
                  '<button type="button" class="negrita" aria-pressed="false" title="Negrita (⌘B)">N</button>' +
                  '<button type="button" class="dia-max" title="Abrir el día a pantalla completa">⤢</button>' +
                  '<button type="button" class="menu-btn" aria-label="Opciones del día">⋯</button></div>' +
                  '<button type="button" class="dia-resumen"></button>' +
                  '<div class="dia-cuerpo"><div class="dia-cuerpo-in">' +
                  '<div class="editor vacio" role="textbox" aria-multiline="true" contenteditable="true"></div>' +
                  '<div class="bloques"></div><div class="add-fila"><button type="button" class="add-ej">+ Ejercicio</button><button type="button" class="add-ej add-bloque">+ Superserie</button><button type="button" class="add-ej add-entreno">+ Entreno</button><button type="button" class="add-ej add-parte-btn">+ Parte</button></div>' +
                  '<button type="button" class="primario empezar" hidden>▶ Empezar entreno</button>' +
                  '<button type="button" class="rpe-dia" hidden></button></div></div>';
  col.querySelector(".dia-nombre").textContent = NOMBRES[i];
  col.querySelector(".dia-max").setAttribute("aria-label", "Abrir el " + NOMBRES[i] + " a pantalla completa");
  const ed = col.querySelector(".editor");
  const btn = col.querySelector(".negrita");
  ed.id = "e-" + DIAS[i];
  ed.dataset.pista = PISTAS[i];
  ed.setAttribute("aria-label", "Entreno del " + NOMBRES[i]);
  btn.setAttribute("aria-label", "Negrita en " + NOMBRES[i]);
  $("semana").appendChild(col);
  const dia = { i, col, ed, btn, fechaEl: col.querySelector(".dia-fecha"), bloquesEl: col.querySelector(".bloques"), rpeEl: col.querySelector(".rpe-dia"),
                anillo: col.querySelector(".anillo"), resumenEl: col.querySelector(".dia-resumen"), empezarEl: col.querySelector(".empezar"), id: "" };
  dia.rpeEl.addEventListener("click", () => abrirRpe(dia));
  col.querySelector(".dia-abrir").addEventListener("click", () => plegarDia(dia));
  dia.resumenEl.addEventListener("click", () => plegarDia(dia));
  col.querySelector(".dia-max").addEventListener("click", () => abrirDia(dia.id));
  instalarControlOrden(col, col.querySelector(".dia-cab"), NOMBRES[i]);
  dia.empezarEl.addEventListener("click", () => empezarEntreno(dia));
  ed.addEventListener("focus", () => col.classList.add("escribiendo"));
  ed.addEventListener("blur", () => col.classList.remove("escribiendo"));
  // v253: el «+ Ejercicio» general del día añade un ejercicio SUELTO (sin entreno, grupo ""), aunque el día ya tenga entrenos;
  // para meterlo en un entreno está el «+ Ejercicio» de dentro de ese entreno (o se arrastra/mueve después)
  col.querySelector(".add-ej").addEventListener("click", () => abrirSelector(dia, null, ""));
  col.querySelector(".add-bloque").addEventListener("click", () => enQueEntreno(dia, "Añadir superserie", g => abrirBloque(dia, g)));
  col.querySelector(".add-entreno").addEventListener("click", () => elegirNuevoEntreno(dia));
  col.querySelector(".add-parte-btn").addEventListener("click", () => enQueEntreno(dia, "Nueva parte", g => nuevaParte(dia, g)));
  col.querySelector(".menu-btn").addEventListener("click", () => menuDia(dia));
  plegarAdd(col.querySelector(".dia-cuerpo-in > .add-fila"), true);
  return dia;
});

// Resumen derivado en la pista de la descripción: nunca forma parte del HTML editable ni de la nota guardada.
function pintarResumenDescripcion(dia) {
  const series = seriesDelDia(dia.id);
  const lineas = [...dia.bloquesEl.querySelectorAll(":scope > .grupo")].map(caja => {
    const grupo = caja.dataset.grupo || "", del = series.filter(s => (s.grupo || "") === grupo);
    // Las copias/partes son tarjetas independientes; en superseries contar los tramos, no repetirlos por ronda.
    const ejercicios = [...caja.querySelectorAll(".bloque[data-clave]")].reduce((n, tarjeta) => {
      const clave = tarjeta.dataset.clave;
      if (clave.startsWith("v:")) return n;
      if (clave.startsWith("b:")) return n + (itemsDe(del.filter(s => s.bloque_id === clave.slice(2)))[0]?.tramos?.length || 0);
      return n + 1;
    }, 0);
    return (grupo || "Ejercicios sueltos") + " · " + ejercicios + (ejercicios === 1 ? " ejercicio" : " ejercicios") + " · " + del.length + (del.length === 1 ? " serie" : " series");
  });
  const pista = lineas.join("\n") || PISTAS[dia.i];
  if (dia.ed.dataset.pista !== pista) dia.ed.dataset.pista = pista;
}

// Pone en cada día su texto guardado (sin tocar el que se está escribiendo)
function rellenar() {
  dias.forEach(({ id, ed }) => {
    if (document.activeElement === ed) return;
    const nuevo = limpiar(db.entrenos[id]?.html || "");
    if (limpiar(ed.innerHTML) !== nuevo) ed.innerHTML = nuevo;
    marcarVacio(ed);
  });
  actualizarTextosTira();   // v350: tras sincronizar (rellenar se llama al aplicar lo de otro dispositivo)
}

function mesoDe(fechaIso) {
  return vivos("mesociclos").find(m => m.inicio && fechaIso >= m.inicio && fechaIso < iso(sumarDias(deIso(m.inicio), n0(m.semanas) * 7)));
}
// Aviso de la semana del mesociclo en curso
function pintarBanda() {
  const lunes = lunesVista(), m = mesoDe(iso(lunes));
  $("mesoBanda").hidden = !m;
  if (m) {
    const semana = Math.floor((lunes - lunesDe(deIso(m.inicio))) / (7 * 864e5)) + 1;
    $("mesoBanda").textContent = "Mesociclo «" + m.nombre + "» · semana " + semana + " de " + n0(m.semanas) + (esDescarga(m, semana - 1) ? " · Descarga" : "");
  }
}
// v348: en el modo de un solo día siempre hay un día elegido de la semana vista: el que ya estuviera, hoy (semana actual), el primero con series o el lunes
function asegurarDiaElegido() {
  if (SEMANA_COMPLETA) return;
  const lunes = lunesVista(), ids = Array.from({ length: 7 }, (_, i) => iso(sumarDias(lunes, i)));
  if (diaAbierto && ids.includes(diaAbierto)) return;
  diaAbierto = desplazamiento === 0 ? iso(new Date()) : ids.find(id => seriesDelDia(id).length) || ids[0];
  escribir("dia-abierto-v1", { id: diaAbierto, abierto: iso(new Date()) });
}
// v350: texto de la tira. Primera línea no vacía de la caja del día (sin formato); se corta a ~100 caracteres solo para title/aria-label (la elipsis visible la hace el CSS según el ancho real)
function primeraLineaDia(id) {
  const e = db.entrenos[id]; if (!e || e.borrado) return "";
  const t = e.html != null && e.html !== "" ? aTexto(e.html) : String(e.texto || "");
  const l = t.split("\n").map(x => x.replace(/\s+/g, " ").trim()).find(x => x) || "";
  return l;
}
function ponerTextoTira(b, txt) {
  const corto = txt.length > 100 ? txt.slice(0, 100) + "…" : txt;
  if (txt) b.title = corto; else b.removeAttribute("title");
  b.setAttribute("aria-label", (b.dataset.base || "") + (txt ? ". " + corto : ""));
}
// Actualiza SOLO el texto de la tira (sin rehacer botones, sin tocar el foco de la caja): al escribir/borrar y tras sincronizar
function actualizarTextosTira() {
  const t = $("tiraDias"); if (!t || SEMANA_COMPLETA) return;
  let alguno = false;
  t.querySelectorAll(".td-btn").forEach(b => {
    const txt = primeraLineaDia(b.dataset.id), r = b.querySelector(".td-rs");
    if (r && r.textContent !== txt) { r.textContent = txt; ponerTextoTira(b, txt); }
    if (txt) alguno = true;
  });
  t.classList.toggle("con-resumen", alguno);
}
const INICIALES_DIA = ["L", "M", "X", "J", "V", "S", "D"];
// Tira de días: estado del punto con las series VIVAS del día (seriesDelDia, sin borradas; incluye calentamientos): verde = tiene series y TODAS hechas; gris = tiene series y alguna pendiente (previsto); nada = sin series
function pintarTira() {
  const t = $("tiraDias"); if (!t) return;
  t.hidden = SEMANA_COMPLETA;
  if (SEMANA_COMPLETA) return;
  const lunes = lunesVista(), hoyIso = iso(new Date());
  // v350: el texto bajo cada día es la PRIMERA LÍNEA NO VACÍA de lo que el usuario escribe en la caja de texto del día (entrenos[id].html/texto); caja vacía → nada (el aviso gris automático no cuenta; sin nombres de entrenos)
  const dd = Array.from({ length: 7 }, (_, i) => { const f = sumarDias(lunes, i), id = iso(f), ser = seriesDelDia(id); return { i, f, id, rs: primeraLineaDia(id), n: ser.length, hechas: ser.filter(hecha).length }; });
  t.classList.toggle("con-resumen", dd.some(d => d.rs));
  t.textContent = "";
  dd.forEach(d => {
    const estado = !d.n ? "sin series" : d.hechas === d.n ? "hecho" : "previsto";
    const b = document.createElement("button"); b.type = "button"; b.className = "td-btn" + (d.id === hoyIso ? " hoy" : "") + (d.id === diaAbierto ? " sel" : "") + (d.n ? (d.hechas === d.n ? " td-hecho" : " td-prev") : "");
    b.dataset.id = d.id;
    const ini = document.createElement("span"); ini.className = "td-ini"; ini.textContent = INICIALES_DIA[d.i];
    const num = document.createElement("span"); num.className = "td-num"; num.textContent = d.f.getDate();
    const pt = document.createElement("span"); pt.className = "td-punto"; pt.setAttribute("aria-hidden", "true");
    b.append(ini, num, pt);
    const r = document.createElement("span"); r.className = "td-rs"; r.textContent = d.rs; b.appendChild(r);   // siempre existe (el CSS lo oculta si ningún día tiene texto): así se actualiza en vivo sin rehacer la tira
    b.dataset.base = NOMBRES[d.i] + " " + d.f.getDate() + (d.id === hoyIso ? ", hoy" : "") + ", " + estado;
    ponerTextoTira(b, d.rs);
    if (d.id === hoyIso) b.setAttribute("aria-current", "date");
    b.setAttribute("aria-pressed", String(d.id === diaAbierto));
    b.addEventListener("click", () => abrirDia(d.id));
    t.appendChild(b);
  });
}
function pintarSemana() {
  asegurarDiaElegido();
  const lunes = lunesVista();
  if (zonaReordenar?.startsWith("dia:") && !Array.from({ length: 7 }, (_, i) => "dia:" + iso(sumarDias(lunes, i))).includes(zonaReordenar)) terminarModoOrden();
  const hoyIso = iso(new Date());
  $("rango").textContent = fmt(lunes) + " – " + fmt(sumarDias(lunes, 6));
  const n = desplazamiento, rel = $("relativa");
  rel.textContent = n === 0 ? "Esta semana" : n === -1 ? "Semana pasada" : n === 1 ? "Próxima semana"
                  : n < 0 ? "Hace " + -n + " semanas" : "Dentro de " + n + " semanas";
  rel.classList.toggle("actual", n === 0);
  // «Hoy»: en otra semana, o en esta si hoy está plegado; en la vista de un día, si no es hoy
  $("hoyBtn").hidden = SEMANA_COMPLETA ? n === 0 && desplegado(hoyIso) : diaAbierto === hoyIso;   // v348: en el modo de un solo día, «Hoy» solo si no estás en hoy
  $("diaHoy").hidden = !diaAbierto;
  if (diaAbierto === hoyIso) $("diaHoy").setAttribute("aria-current", "date");
  else $("diaHoy").removeAttribute("aria-current");
  pintarBanda();
  // Cada día se despliega o se pliega (por defecto, solo hoy desplegado); con un día abierto, solo ese día
  $("vistaSemana").classList.toggle("solo-dia", !!diaAbierto);
  $("diaNav").hidden = !SEMANA_COMPLETA || !diaAbierto;   // v348: sin «‹ Semana» ni día anterior/siguiente (la tira y las flechas de semana los sustituyen)
  $("navSemana").hidden = SEMANA_COMPLETA && !!diaAbierto;
  if (diaAbierto) $("diaNavTit").textContent = NOMBRES[(deIso(diaAbierto).getDay() + 6) % 7] + " " + fmt(deIso(diaAbierto));
  dias.forEach(d => {
    const f = sumarDias(lunes, d.i);
    d.id = iso(f);
    d.col.dataset.zonaOrden = "dia:" + d.id;
    d.col.dataset.nombreOrden = NOMBRES[d.i] + " " + fmt(f);
    d.fechaEl.textContent = fmt(f);
    d.col.classList.toggle("hoy", d.id === hoyIso);
    d.col.hidden = !!diaAbierto && d.id !== diaAbierto;
    ponerPlegado(d, !diaAbierto && !desplegado(d.id));
    if (document.activeElement !== d.ed) d.ed.innerHTML = "";
  });
  rellenar();
  pintarBloques(true);
  pintarTira();
  pintarResumen();
}

function editado(dia) {
  const html = limpiar(dia.ed.innerHTML);
  marcarVacio(dia.ed);
  cambiar("entrenos", { ...db.entrenos[dia.id], fecha: dia.id, html, texto: aTexto(html) });
  actualizarTextosTira();   // v350
}

dias.forEach(dia => {
  const { ed, btn } = dia;
  ed.addEventListener("input", () => editado(dia));
  ed.addEventListener("blur", () => rellenar());
  ed.addEventListener("paste", e => {   // pegar siempre como texto sin formato
    e.preventDefault();
    document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain"));
  });
  btn.addEventListener("pointerdown", e => e.preventDefault());   // que el botón no quite el foco
  btn.addEventListener("mousedown", e => e.preventDefault());
  btn.addEventListener("click", () => {
    if (document.activeElement !== ed) {
      ed.focus();
      const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    document.execCommand("bold");
    btn.setAttribute("aria-pressed", document.queryCommandState("bold") ? "true" : "false");
    editado(dia);
  });
});
document.addEventListener("selectionchange", () => {
  dias.forEach(({ ed, btn }) => {
    btn.setAttribute("aria-pressed", document.activeElement === ed && document.queryCommandState("bold") ? "true" : "false");
  });
});

// ---------- Copiar, pegar y plantillas ----------
const seriesDelDia = fecha => (indiceSeries().porFecha[fecha] || []).slice();
// Convierte series en una lista de ejercicios con sus series (para copiar o guardar como plantilla)
// Los bloques se guardan como tramos con una serie por ronda: { bloque: true, tramos: [{ ejercicio_id, series: [ronda 1, ronda 2…] }] }
const valores = (s, conOrigen) => ({ ...(conOrigen ? { _h: hecha(s) } : {}), peso: n0(s.peso), reps: s.ciclo_id ? 0 : n0(s.reps), distancia: n0(s.distancia), tiempo: n0(s.tiempo), descanso: n0(s.descanso), rec_dist: n0(s.rec_dist), pct: n0(s.pct), ...(pctRefDe(s) ? { pct_ref: "reps" } : {}), bilbo: !!s.ciclo_id, calentamiento: !!s.calentamiento, por_lado: !!s.por_lado, nota: s.nota || "", letra_nueva: !!s.letra_nueva, max_tiempo: !!s.max_tiempo, max_reps: !!s.max_reps, rango_min: n0(s.rango_min), rango_max: n0(s.rango_max) });
function itemsDe(series, conOrigen) {   // conOrigen: añade _h (hecha o planificada) a cada serie; solo para compartir, donde se elimina antes de enviar
  const items = [], bloques = {};
  series.forEach(s => {
    if (s.bloque_id) {
      if (!bloques[s.bloque_id]) { bloques[s.bloque_id] = { bloque: true, grupo: s.grupo || "", seccion: s.seccion || "", lista: [] }; items.push(bloques[s.bloque_id]); }
      bloques[s.bloque_id].lista.push(s);
      return;
    }
    const cp = n0(s.copia) > 1 ? n0(s.copia) : 0;
    let it = items.find(x => !x.bloque && x.ejercicio_id === s.ejercicio_id && x.grupo === (s.grupo || "") && x.seccion === (s.seccion || "") && n0(x.copia) === cp);
    if (!it) { it = { ejercicio_id: s.ejercicio_id, grupo: s.grupo || "", seccion: s.seccion || "", series: [] }; if (cp) it.copia = cp; items.push(it); }
    it.series.push(valores(s, conOrigen));
  });
  items.filter(it => it.bloque).forEach(it => {
    const rondas = [...new Set(it.lista.map(s => n0(s.ronda)))].sort((a, b) => a - b);
    const porRonda = rondas.map(r => it.lista.filter(s => n0(s.ronda) === r).sort((a, b) => a.orden - b.orden));
    it.tramos = porRonda[0].map((s0, k) => ({ ejercicio_id: s0.ejercicio_id, series: porRonda.map(rs => valores(rs[k] || rs[rs.length - 1], conOrigen)) }));
    delete it.lista;
  });
  return items;
}
// Pega ejercicios y bloques como series planificadas; el grupo es el nombre de la sesión (p. ej. «Pierna»)
function pegarItems(fecha, items, grupo, mesoId, masKg, ordenInicial) {
  let orden = ordenInicial ?? Date.now();
  const nueva = (ejercicio_id, v, extra) => cambiar("series", Object.assign({
    id: nuevoId(), fecha, ejercicio_id, orden: orden++,
    peso: n0(v.peso) > 0 ? Math.max(0, n0(v.peso) + n0(masKg)) : 0, reps: n0(v.reps), distancia: n0(v.distancia), tiempo: n0(v.tiempo),
    descanso: n0(v.descanso), rec_dist: n0(v.rec_dist), pct: n0(v.pct), pct_ref: pctRefDe(v), ciclo_id: v.bilbo ? "auto" : "", calentamiento: !!v.calentamiento, por_lado: !!v.por_lado, nota: v.nota || "", letra_nueva: !!v.letra_nueva, max_tiempo: !!v.max_tiempo, max_reps: !!v.max_reps, rango_min: n0(v.rango_min), rango_max: n0(v.rango_max), hecha: false, meso_id: mesoId || "", bloque_id: "", ronda: 0, borrado: false
  }, extra), true);
  items.forEach(it => {
    const g = grupo !== undefined ? grupo : (it.grupo || "");
    if (it.bloque) {
      // Alterna los tramos ronda a ronda: R1 (A, B), R2 (A, B)…
      const tramos = (it.tramos || []).filter(t => ejercicioVivo(t.ejercicio_id));
      if (!tramos.length) return;
      const bloque_id = nuevoId(), rondas = Math.max.apply(null, tramos.map(t => t.series.length));
      for (let r = 0; r < rondas; r++) tramos.forEach(t => nueva(t.ejercicio_id, t.series[r] || t.series[t.series.length - 1], { grupo: g, seccion: it.seccion || "", bloque_id, ronda: r + 1 }));
      return;
    }
    if (!ejercicioVivo(it.ejercicio_id)) return;
    it.series.forEach(v => nueva(it.ejercicio_id, v, { grupo: g, seccion: it.seccion || "", copia: n0(it.copia) }));
  });
}
const contarSeries = items => items.reduce((a, it) => a + (it.bloque ? (it.tramos || []).reduce((b, t) => b + t.series.length, 0) : it.series.length), 0);
const plural = (n, a, b) => n + " " + (n === 1 ? a : b);   // v356: «1 serie», «2 series»
const resumenItems = items => {
  const n = contarSeries(items);
  return items.length + (items.length === 1 ? " ejercicio · " : " ejercicios · ") + n + (n === 1 ? " serie" : " series");
};
const nombreEj = id => (db.ejercicios[id] || {}).nombre || "";
const nombresItems = items => items.map(it => it.bloque
  ? "(" + (it.tramos || []).map(t => nombreEj(t.ejercicio_id)).join(" + ") + ") ×" + Math.max.apply(null, (it.tramos || []).map(t => t.series.length).concat(1))
  : nombreEj(it.ejercicio_id)).filter(Boolean).join(", ");
function copiar(nombre, html, series, ambito) {
  porta = { nombre, html: html || "", items: itemsDe(series), ambito: ambito || "dia" };
  escribir("portapapeles-v1", porta);
  const n = contarSeries(porta.items);
  avisoDeshacer("📋 Copiado: " + nombre + (n ? " (" + n + (n === 1 ? " serie" : " series") + ")" : "") + ". " + (["ejercicio", "bloque", "parte"].includes(porta.ambito) ? "Pégalo con «+ Añadir» → «📋 Pegar»" : "Pégalo en el día que quieras: ⋯ del día → «📋 Pegar»"), null);   // v377: el aviso dice dónde pegar según lo copiado
}
const hayItemsCopiados = () => !!(porta && ((porta.items || []).length || porta.html));
// v369 (MEJ-SEM-006): «Quitar lo copiado» vacía solo el portapapeles de la app (porta + su clave); no toca series ni otros datos. Deshacer restaura exactamente lo anterior (memoria y almacenamiento).
function quitarCopiado() {
  if (!hayItemsCopiados()) return;
  const anterior = porta;
  porta = null;
  escribir("portapapeles-v1", null);
  avisoDeshacer("Copia quitada", [["fn", () => { porta = anterior; escribir("portapapeles-v1", anterior); }]]);
}
// Pega y deja deshacerlo: todo lo nuevo se puede quitar de golpe
let sufijoPegado = "";   // v281: aviso de entrenos pegados con sufijo (lo rellena pegarDiaEntero; lo muestra pegarConDeshacer)
function pegarConDeshacer(dia, hacer) {
  const antes = new Set(Object.keys(db.series));
  sufijoPegado = "";
  hacer();
  persistir();
  rellenar();
  pintarDia(dia);
  const nuevas = Object.values(db.series).filter(x => !antes.has(x.id) && !x.borrado);
  if (!nuevas.length) { avisoDeshacer("No se ha pegado nada (¿el ejercicio copiado se ha borrado?)", null); return; }
  // Si ese ejercicio ya estaba en el mismo entreno y parte, sus series se suman a él (no sale otra tarjeta)
  const yaEstaba = nuevas.some(x => !x.bloque_id && seriesDelDia(x.fecha).some(y => !nuevas.includes(y) && y.ejercicio_id === x.ejercicio_id && !y.bloque_id && (y.grupo || "") === (x.grupo || "") && (y.seccion || "") === (x.seccion || "")));
  avisoDeshacer("Pegado: " + porta.nombre + " (" + nuevas.length + (nuevas.length === 1 ? " serie" : " series") + ")" + (yaEstaba ? " · añadidas al mismo ejercicio, que ya estaba aquí" : "") + sufijoPegado, nuevas.map(x => ["series", { ...x, borrado: true }]));
}
function pegar(dia) {
  if (!hayItemsCopiados()) return;
  pegarConDeshacer(dia, () => pegarDiaEntero(dia));
}
// MEJ-SEM-007 (v377): copiar una parte, una superserie o un ejercicio (con todas sus series) y pegarlos desde «+ Añadir ▾». La copia es independiente (IDs nuevos, fecha del destino,
// todo pendiente: nada se pega como hecho). Reutiliza el pegado de siempre (pegarItems/pegarConDeshacer: Deshacer quita lo pegado). Nombres: una parte con nombre ya usado en ese
// entreno se pega con el siguiente «Nombre (n)» libre (mismo criterio que las listas); ejercicios y superseries no necesitan nombre. El portapapeles conserva su formato.
const ambitoElemento = () => hayItemsCopiados() && ["ejercicio", "bloque", "parte"].includes(porta.ambito) ? porta.ambito : "";
function pegarElemento(dia, grupo, parte) {
  const amb = ambitoElemento();
  if (!amb || (amb === "parte" && !grupo)) return;   // una parte solo se pega dentro de un entreno
  let nombrePegada = "";
  pegarConDeshacer(dia, () => {
    let items = porta.items;
    if (amb === "parte") {
      nombrePegada = nombreLibreEn(porta.nombre, nombresPartes(dia.id, grupo));
      items = items.map(it => ({ ...it, seccion: nombrePegada }));
    } else items = items.map(it => ({ ...it, seccion: parte || "" }));
    pegarItems(dia.id, items, grupo || "");
  });
  if (amb === "parte" && nombrePegada && nombrePegada !== porta.nombre) avisoDeshacer("Parte pegada como «" + nombrePegada + "» (ya había una parte «" + porta.nombre + "» en este entreno)", null);
}
// Opciones de pegado para los menús «+ Añadir»: solo las que valen para ese nivel
function opcionesPegar(dia, grupo, parte) {
  if (!hayItemsCopiados()) return [];
  const amb = ambitoElemento(), t = "📋 Pegar «" + porta.nombre + "»";
  if (!amb) return parte !== undefined || grupo ? [] : [{ texto: t + " en este día", accion: () => pegar(dia) }];   // día/entreno copiados: al día (como en ⋯ del día)
  if (amb === "parte") return grupo && parte === undefined ? [{ texto: t + " en este entreno", accion: () => pegarElemento(dia, grupo, "") }] : [];
  return [{ texto: t + (parte ? " en esta parte" : grupo ? " en este entreno" : " (suelto en el día)"), accion: () => pegarElemento(dia, grupo || "", parte || "") }];
}
function pegarDiaEntero(dia) {
  if (["ejercicio", "bloque", "parte"].includes(porta.ambito)) {
    const g0 = (estructuraDia(dia.id)[0] || {}).nombre || "";
    pegarItems(dia.id, porta.ambito === "parte" ? porta.items : porta.items.map(it => ({ ...it, seccion: "" })), g0);
    return;
  }
  if (porta.html) {
    const antes = db.entrenos[dia.id]?.html || "";
    const html = antes ? antes + "<br>" + porta.html : porta.html;
    cambiar("entrenos", { ...db.entrenos[dia.id], fecha: dia.id, html, texto: aTexto(html) }, true);
  }
  // v281: pegar un entreno o un día entero CREA entrenos nuevos: si en el día ya hay uno con el mismo nombre se pega aparte, con sufijo («Nombre (1)»…), sin mezclar
  const mapa = {}, reservados = [];
  porta.items.forEach(it => { const g = it.grupo || ""; if (g && !(g in mapa)) { mapa[g] = nombreEntrenoLibre(dia.id, g, reservados); reservados.push(mapa[g]); } });
  pegarItems(dia.id, porta.items.map(it => it.grupo && mapa[it.grupo] !== it.grupo ? { ...it, grupo: mapa[it.grupo] } : it));
  const cambios = Object.keys(mapa).filter(g => mapa[g] !== g);
  if (cambios.length) sufijoPegado = " · entrenos pegados con sufijo por nombre repetido: " + cambios.map(g => "«" + mapa[g] + "»").join(", ");
}
async function guardarPlantilla(nombreSugerido, series) {
  const nombre = await pedirNombre("Guardar como plantilla", nombreSugerido, "Si ya tienes una plantilla con este nombre, se reemplaza.");
  if (!nombre) return;
  const items = itemsDe(series).map(it => it.bloque ? { bloque: true, seccion: it.seccion || "", tramos: it.tramos } : { ejercicio_id: it.ejercicio_id, seccion: it.seccion || "", series: it.series });
  const existe = vivos("plantillas").find(p => norm(p.nombre) === norm(nombre));
  cambiar("plantillas", { id: existe ? existe.id : nuevoId(), nombre, items, borrado: false });
  setEstado("Plantilla «" + nombre + "» guardada");
}
// ---------- v273: calentamientos guardados ----------
// Modelo (sin columnas ni migraciones): un calentamiento guardado es una PLANTILLA normal (misma tabla y mismo formato de items) cuyos ejercicios son todos sueltos
// y cuyas series llevan TODAS la marca `calentamiento`. Al guardarlo se fuerza esa marca y la parte «Calentamiento»; así se distingue de una plantilla normal sin
// ningún campo nuevo y las versiones anteriores lo tratan como una plantilla más (con las series ya marcadas). Se aplica como COPIA: series nuevas (otros id) al
// principio del entreno, con la marca de calentamiento (fuera de récords y estadísticas); editarlas no toca la plantilla y borrar la plantilla no toca las copias.
const esPlantillaCalentamiento = p => {   // v333: también con superseries (items {bloque, tramos}); una plantilla normal con superseries (series sin marca) no cuenta
  const it = (p && p.items) || [], marcadas = ss => Array.isArray(ss) && ss.length > 0 && ss.every(v => !!v.calentamiento);
  return it.length > 0 && it.every(x => x.bloque ? Array.isArray(x.tramos) && x.tramos.length > 0 && x.tramos.every(t => marcadas(t.series)) : marcadas(x.series));
};
// v274: «Guardar calentamiento…» está en el menú ⋯ de cada PARTE cuyo nombre contiene «calentamiento» (o «warm-up»): guarda solo lo de esa parte; si hay varias, cada una por separado
async function guardarCalentamientoParte(dia, grupo, parte) {
  const todas = seriesDelDia(dia.id).filter(s => (s.grupo || "") === grupo && (s.seccion || "") === parte).sort((a, b) => a.orden - b.orden);
  if (!todas.length) { avisoImportante("No se puede guardar", "Esta parte no tiene ejercicios con series que guardar."); return; }
  const nombre = await pedirNombre("Guardar calentamiento", parte + (grupo ? " · " + grupo : ""), "Se guarda una copia ordenada de esta parte (también sus superseries) con sus ejercicios, repeticiones, tiempo, distancia, peso, descansos y notas. Si ya tienes un calentamiento guardado con este nombre, se reemplaza.");
  if (!nombre) return;
  const existe = vivos("plantillas").find(p => norm(p.nombre) === norm(nombre));
  if (existe && !esPlantillaCalentamiento(existe)) { setEstado("Ya hay una plantilla normal con ese nombre; elige otro para el calentamiento", true); return; }
  // v333: las superseries se guardan como items {bloque: true, tramos} (mismo formato que las plantillas normales), en el orden de la parte; todas las series con la marca de calentamiento
  const marca = v => ({ ...v, calentamiento: true });
  const items = itemsDe(todas).map(it => it.bloque
    ? { bloque: true, seccion: "Calentamiento", tramos: it.tramos.map(t => ({ ejercicio_id: t.ejercicio_id, series: t.series.map(marca) })) }
    : { ejercicio_id: it.ejercicio_id, seccion: "Calentamiento", series: it.series.map(marca) });
  cambiar("plantillas", { id: existe ? existe.id : nuevoId(), nombre, items, borrado: false });
  setEstado("Calentamiento «" + nombre + "» guardado (" + plural(contarSeries(items), "serie", "series") + ")");
}
function elegirCalentamientoGuardado(dia, grupo) {
  const ps = vivos("plantillas").filter(esPlantillaCalentamiento).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  if (!ps.length) { abrirMenu("Calentamientos guardados", "Aún no tienes ninguno. Guárdalo desde ⋯ de una parte «Calentamiento» → «Guardar calentamiento…».", [{ texto: "Cerrar", accion: () => {} }]); return; }
  abrirMenu("Añadir calentamiento guardado", "Se añade una COPIA al principio de «" + (grupo || "Entreno 1") + "»; la plantilla guardada no cambia.", ps.map(p => ({ texto: p.nombre + " · " + resumenItems(p.items), accion: () => aplicarCalentamiento(dia, grupo, p) })));
}
function aplicarCalentamiento(dia, grupo, p) {
  const f = dia.id, delGrupo = seriesDelDia(f).filter(s => (s.grupo || "") === grupo);
  const parte = nombresPartes(f, grupo).find(esNombreCalentamiento) || "Calentamiento";
  // v333: también las superseries (copia con id nuevos de series y de bloque; mismas rondas, orden y descansos)
  const items = (p.items || []).map(it => it.bloque ? { ...it, tramos: (it.tramos || []).filter(t => ejercicioVivo(t.ejercicio_id) && (t.series || []).length) } : it)
    .filter(it => it.bloque ? it.tramos.length : ejercicioVivo(it.ejercicio_id));
  const rondasDe = it => Math.max.apply(null, it.tramos.map(t => t.series.length));
  const n = items.reduce((s, it) => s + (it.bloque ? rondasDe(it) * it.tramos.length : it.series.length), 0);
  if (!n) { setEstado("El calentamiento guardado ya no tiene ejercicios disponibles", true); return; }
  const base = (delGrupo.length ? Math.min(...delGrupo.map(s => n0(s.orden))) : Date.now()) - n - 1;   // todas antes de lo que ya hay en el entreno
  const creadas = []; let k = 0;
  const nueva = (ejercicio_id, v, extra) => {
    const fila = Object.assign({ id: nuevoId(), fecha: f, ejercicio_id, orden: base + k++, peso: n0(v.peso), reps: n0(v.reps), distancia: n0(v.distancia), tiempo: n0(v.tiempo),
      descanso: n0(v.descanso), rec_dist: n0(v.rec_dist), pct: n0(v.pct), pct_ref: pctRefDe(v), ciclo_id: v.bilbo ? "auto" : "", calentamiento: true, por_lado: !!v.por_lado, nota: v.nota || "", letra_nueva: false,
      max_tiempo: !!v.max_tiempo, max_reps: !!v.max_reps, rango_min: n0(v.rango_min), rango_max: n0(v.rango_max), hecha: false, meso_id: "", grupo, seccion: parte, bloque_id: "", ronda: 0, copia: 0, borrado: false }, extra);
    creadas.push(fila); cambiar("series", fila, true);
  };
  items.forEach(it => {
    if (it.bloque) {
      const bloque_id = nuevoId(), rondas = rondasDe(it);
      for (let r = 0; r < rondas; r++) it.tramos.forEach(t => nueva(t.ejercicio_id, t.series[r] || t.series[t.series.length - 1], { bloque_id, ronda: r + 1 }));
      return;
    }
    const usadas = delGrupo.concat(creadas).filter(s => s.ejercicio_id === it.ejercicio_id && !s.bloque_id && (s.seccion || "") === parte).map(s => n0(s.copia) > 1 ? n0(s.copia) : 1);
    const copia = usadas.length ? Math.max(...usadas) + 1 : 0;   // si ya hay ese ejercicio en el calentamiento, otra tarjeta (no se mezclan)
    it.series.forEach(v => nueva(it.ejercicio_id, v, { copia }));
  });
  const kp = f + "|" + grupo;
  if (ordenPartes[kp] && !ordenPartes[kp].includes(parte)) ordenPartes[kp] = [parte, ...ordenPartes[kp]];   // la parte nueva va la primera
  guardarSesiones(); persistir(); pintarDia(dia);
  avisoDeshacer("Calentamiento «" + p.nombre + "» añadido (" + creadas.length + (creadas.length === 1 ? " serie" : " series") + ")", creadas.map(x => ["series", { ...x, borrado: true }]));
}
// ---------- v274: pestaña Ejercicios › Calentamientos (ver, editar, renombrar y eliminar los calentamientos guardados) ----------
// Misma fuente que Entrenos › Plantillas (db.plantillas): no hay duplicados; aquí solo se muestran las que son calentamiento (esPlantillaCalentamiento). Editar o eliminar una
// plantilla NO toca las copias ya añadidas a los entrenos (son series propias con otros id).
let ejVista = "ejercicios", ce = null;
function mostrarEjVista(v) {
  ejVista = v;
  $("ejSel").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ejv === v)));
  $("ejPanelEj").hidden = v !== "ejercicios"; $("ejPanelCal").hidden = v !== "calentamientos";
  if (v === "calentamientos") pintarCalentamientos();
}
$("ejSel").addEventListener("click", ev => { const b = ev.target.closest("button[data-ejv]"); if (b) mostrarEjVista(b.dataset.ejv); });
$("filtroCal").addEventListener("input", () => pintarCalentamientos());
function pintarCalentamientos() {
  const lp = $("listaCalent"), q = norm($("filtroCal").value.trim());
  lp.textContent = "";
  const todas = vivos("plantillas").filter(esPlantillaCalentamiento).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const ps = q ? todas.filter(p => norm(p.nombre).includes(q) || norm(nombresItems(p.items || [])).includes(q)) : todas;
  if (!ps.length) { const v = document.createElement("p"); v.className = "vacio-lista"; v.textContent = todas.length ? "Ningún calentamiento tiene «" + $("filtroCal").value.trim() + "» en su nombre ni en sus ejercicios." : "Aún no tienes calentamientos guardados. Guárdalos desde ⋯ de una parte «Calentamiento» → «Guardar calentamiento…»."; lp.appendChild(v); return; }
  ps.forEach(p => lp.appendChild(tarjeta(p.nombre, [resumenItems(p.items || []), nombresItems(p.items || [])], () => abrirCalentamiento(p.id))));
}
const CAL_CAMPOS = { fuerza: ["reps", "peso", "tiempo"], movilidad: ["reps", "tiempo"], carrera: ["distancia", "tiempo"], natacion: ["distancia", "tiempo"] };
function abrirCalentamiento(id) {
  const p = db.plantillas[id];
  if (!p || p.borrado || !esPlantillaCalentamiento(p)) return;
  ce = { id, items: copiaJson(p.items || []) };
  pintarCalentamientoDlg();
  $("dlgCalent").showModal();
}
// MEJ-LISTAS-007 (v377): «Editar entreno…» desde el menú de una entrada de lista. Reutiliza este mismo editor (dlgCalent) en modo «entrada»: conserva las partes de cada
// ejercicio (campo «Parte»), no fuerza la marca de calentamiento, permite subir/bajar/quitar ejercicios y superseries y editar los valores de las series. Las superseries se ven y
// se mueven o quitan, pero sus valores no se editan aquí. GUARDAR crea SIEMPRE una copia propia de la plantilla (la original está también en Plantillas y puede estar en otras
// entradas o listas) y solo re-enlaza ESTA posición (como «Cambiar nombre»): otras listas, entradas y plantillas quedan intactas; ubicación, orden y «siguiente» se conservan.
// Cancelar no cambia nada; Deshacer restaura la entrada y retira la copia. Si la estructura de la lista cambia con el editor abierto, se rechaza el guardado.
function abrirEditarEntradaLista(listaId, i) {   // v381: enlazada o propia; se edita la copia de ESTA entrada (nunca la plantilla)
  const l = db.listas[listaId], x = l && !l.borrado ? (l.items || [])[i] : undefined, p = entradaDe(x);
  if (!p) return;
  ce = { id: p.id, nombre: p.nombre, items: copiaJson(p.items || []), entrada: { listaId, i, estructura: JSON.stringify(l.items || []), original: JSON.stringify(x) } };
  pintarCalentamientoDlg();
  $("dlgCalent").showModal();
}
function pintarCalentamientoDlg() {
  const p = ce.entrada ? { id: ce.id, nombre: ce.nombre } : db.plantillas[ce.id], cuerpo = $("calCuerpo");   // v381: en una entrada el nombre va en ce (puede ser propia)
  const modoE = !!ce.entrada;   // v377 (MEJ-LISTAS-007)
  $("calTit").textContent = modoE ? "Editar entreno: " + p.nombre : p.nombre;
  cuerpo.textContent = "";
  const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt !== undefined) x.textContent = txt; return x; };
  const boton = (txt, cls, fn, aria) => { const b = el("button", cls, txt); b.type = "button"; if (aria) b.setAttribute("aria-label", aria); b.addEventListener("click", fn); return b; };
  const fila0 = el("div", "cal-acciones");
  fila0.append(boton("Cambiar nombre…", "nav-btn", async () => {
    const n = await pedirNombre("Nombre del calentamiento", p.nombre, "Solo cambia el nombre de la plantilla guardada; las copias ya añadidas a tus entrenos no cambian.");
    if (!n || n === p.nombre) return;
    const otra = vivos("plantillas").find(x => x.id !== p.id && norm(x.nombre) === norm(n));
    if (otra) { setEstado("Ya hay una plantilla con ese nombre; elige otro", true); return; }
    cambiar("plantillas", { ...db.plantillas[ce.id], nombre: n }); pintarCalentamientoDlg(); pintarCalentamientos();
  }), boton("Eliminar…", "nav-btn peligro-op", async () => {
    const ok = await confirmar("¿Eliminar este calentamiento?", "Se elimina «" + p.nombre + "» de tus plantillas (también de Entrenos › Plantillas). Las copias que ya añadiste a tus entrenos no cambian ni se borran.", "Eliminar");
    if (!ok) return;
    const antes = { ...db.plantillas[ce.id] };
    cambiar("plantillas", { ...antes, borrado: true }); $("dlgCalent").close(); pintarCalentamientos(); pintarPlan();
    avisoDeshacer("Calentamiento «" + p.nombre + "» eliminado (las copias en tus entrenos siguen)", [["plantillas", antes]]);
  }));
  if (!modoE) cuerpo.appendChild(fila0);
  cuerpo.appendChild(el("p", "eb-nota", modoE ? "Edita partes, ejercicios y valores y pulsa «Guardar cambios». Se guarda solo en esta entrada de la lista (no crea ninguna plantilla): tus plantillas, las demás entradas y las demás listas no cambian. Las superseries se pueden subir, bajar o quitar, pero sus valores no se editan aquí."
    : "Edita ejercicios y valores y pulsa «Guardar cambios». Las copias ya añadidas a tus entrenos no cambian. Todas las series se guardan como calentamiento (fuera de récords y estadísticas)."));
  const campoParte = (it, i, nom) => {   // v377: nombre de la parte de este ejercicio/superserie (vacío = sin parte)
    const lab = el("label", "cal-campo cal-ancho cal-parte"), inp = document.createElement("input");
    inp.className = "c-parte"; inp.value = it.seccion || ""; inp.placeholder = "sin parte"; inp.autocomplete = "off"; inp.maxLength = 40; inp.dataset.i = i; inp.dataset.c = "c-parte"; inp.setAttribute("aria-label", "Parte de " + nom);
    lab.append(el("span", "cal-et", "Parte"), inp); return lab;
  };
  const lista = el("div", "cal-items");
  ce.items.forEach((it, i) => {
    if (it.bloque) {   // v333: las superseries se ven (solo lectura): se editan en la copia del día o volviendo a guardar el calentamiento
      const cajaB = el("section", "cal-item cal-bloque"), cabB = el("div", "cal-item-cab"), rondasB = Math.max.apply(null, (it.tramos || []).map(t => t.series.length).concat(1));
      cabB.appendChild(el("strong", "cal-item-n", "Superserie ×" + rondasB + " · " + (it.tramos || []).map(t => nombreEj(t.ejercicio_id) || "Ejercicio eliminado").join(" + ")));
      const bsB = el("span", "cal-item-bs");
      const subirB = boton("↑", "nav-btn eb-paso", () => { leerCalentamientoCampos(); [ce.items[i - 1], ce.items[i]] = [ce.items[i], ce.items[i - 1]]; pintarCalentamientoDlg(); }, "Subir la superserie"); subirB.disabled = i === 0;
      const bajarB = boton("↓", "nav-btn eb-paso", () => { leerCalentamientoCampos(); [ce.items[i + 1], ce.items[i]] = [ce.items[i], ce.items[i + 1]]; pintarCalentamientoDlg(); }, "Bajar la superserie"); bajarB.disabled = i === ce.items.length - 1;
      bsB.append(subirB, bajarB);
      if (modoE) { const quitarB = boton("Quitar", "nav-btn", () => { leerCalentamientoCampos(); ce.items.splice(i, 1); pintarCalentamientoDlg(); }, "Quitar la superserie"); quitarB.disabled = ce.items.length <= 1; bsB.appendChild(quitarB); }
      cabB.appendChild(bsB); cajaB.appendChild(cabB);
      if (modoE) cajaB.appendChild(campoParte(it, i, "la superserie"));
      (it.tramos || []).forEach(t => cajaB.appendChild(el("p", "eb-nota", nombreEj(t.ejercicio_id) + ": " + t.series.map(v => (n0(v.reps) > 0 ? n0(v.reps) + " reps" : v.max_reps ? "máx" : "") + (n0(v.peso) > 0 ? " · " + num(v.peso) + " kg" : "") + (n0(v.tiempo) > 0 ? " · " + fmtTiempo(v.tiempo) : "") + (n0(v.distancia) > 0 ? " · " + fmtDist(v.distancia) : "")).join(" | "))));
      cajaB.appendChild(el("p", "eb-nota", modoE ? "Los valores de la superserie no se editan aquí. Puedes cambiar su parte, subirla, bajarla o quitarla." : "Las superseries no se editan aquí: edítalas en la copia del día o vuelve a guardar el calentamiento. Aquí puedes subirla o bajarla, renombrar, eliminar y aplicar el calentamiento."));
      lista.appendChild(cajaB); return;
    }
    const tipo = tipoDe(it.ejercicio_id), campos = CAL_CAMPOS[tipo] || ["reps", "tiempo"];
    const caja = el("section", "cal-item");
    const cab = el("div", "cal-item-cab");
    cab.appendChild(el("strong", "cal-item-n", nombreEj(it.ejercicio_id) || "Ejercicio eliminado"));
    const bs = el("span", "cal-item-bs");
    const subir = boton("↑", "nav-btn eb-paso", () => { leerCalentamientoCampos(); [ce.items[i - 1], ce.items[i]] = [ce.items[i], ce.items[i - 1]]; pintarCalentamientoDlg(); }, "Subir " + nombreEj(it.ejercicio_id)); subir.disabled = i === 0;
    const bajar = boton("↓", "nav-btn eb-paso", () => { leerCalentamientoCampos(); [ce.items[i + 1], ce.items[i]] = [ce.items[i], ce.items[i + 1]]; pintarCalentamientoDlg(); }, "Bajar " + nombreEj(it.ejercicio_id)); bajar.disabled = i === ce.items.length - 1;
    const quitar = boton("Quitar", "nav-btn", () => { leerCalentamientoCampos(); ce.items.splice(i, 1); pintarCalentamientoDlg(); }, "Quitar " + nombreEj(it.ejercicio_id) + " del calentamiento"); quitar.disabled = ce.items.length <= 1;
    bs.append(subir, bajar, quitar); cab.appendChild(bs); caja.appendChild(cab);
    if (modoE) caja.appendChild(campoParte(it, i, nombreEj(it.ejercicio_id)));
    it.series.forEach((v, j) => {
      // v275: cada valor lleva su etiqueta visible (no solo un placeholder) y los campos van en una cuadrícula adaptable dentro de la tarjeta
      const fila = el("div", "cal-fila"), cabF = el("div", "cal-fila-cab"), grid = el("div", "cal-campos");
      cabF.appendChild(el("span", "cal-n", "Serie " + (j + 1)));
      const campo = (cls, etiqueta, ph, val, aria, ancho) => {
        const lab = el("label", "cal-campo" + (ancho ? " cal-ancho" : "")), inp = document.createElement("input");
        inp.className = cls; inp.placeholder = ph; inp.value = val; inp.autocomplete = "off"; inp.setAttribute("aria-label", aria + " de la serie " + (j + 1) + " de " + nombreEj(it.ejercicio_id)); inp.dataset.i = i; inp.dataset.j = j; inp.dataset.c = cls;
        lab.append(el("span", "cal-et", etiqueta), inp); grid.appendChild(lab); return inp;
      };
      const porDist = tipo === "carrera" || tipo === "natacion";
      const tiempoTxt = t => n0(t) > 0 ? (porDist ? fmtTiempo(t) : (n0(t) < 60 ? String(n0(t)) : fmtTiempo(t))) : "";
      if (campos.includes("reps")) campo("c-reps", "Reps", v.max_reps ? "máx" : "", n0(v.reps) > 0 ? String(n0(v.reps)) : "", "Repeticiones");
      if (campos.includes("distancia")) campo("c-dist", "Distancia (" + (enKm() ? "km" : "m") + ")", "", distCampo(v.distancia), "Distancia");
      if (campos.includes("peso")) campo("c-peso", "kg", "", n0(v.peso) > 0 ? num(v.peso) : "", "Peso en kg");
      if (campos.includes("tiempo")) campo("c-tiempo", porDist ? "Tiempo (m:ss)" : "Tiempo (s)", porDist ? "3:40" : "45", tiempoTxt(v.tiempo), "Tiempo");
      campo("c-desc", "Descanso (s)", "90 o 1:30", recTexto(v), "Descanso");
      campo("c-nota", "Nota", "", v.nota || "", "Nota", true);
      const q = boton("✕", "nav-btn cal-quitar", () => { leerCalentamientoCampos(); it.series.splice(j, 1); pintarCalentamientoDlg(); }, "Quitar la serie " + (j + 1) + " de " + nombreEj(it.ejercicio_id)); q.disabled = it.series.length <= 1;
      cabF.appendChild(q); fila.append(cabF, grid); caja.appendChild(fila);
    });
    caja.appendChild(boton("+ Serie", "add-ej", () => { leerCalentamientoCampos(); it.series.push({ ...copiaJson(it.series[it.series.length - 1]) }); pintarCalentamientoDlg(); }));
    lista.appendChild(caja);
  });
  cuerpo.appendChild(lista);
  cuerpo.appendChild(boton("+ Añadir ejercicio", "add-ej", () => { leerCalentamientoCampos(); abrirSelector(null, id => { if (!ce) return; const t = tipoDe(id), cal = !ce.entrada; ce.items.push({ ejercicio_id: id, seccion: cal ? "Calentamiento" : "", series: [t === "carrera" || t === "natacion" ? { tiempo: 300, ...(cal ? { calentamiento: true } : {}) } : { reps: 10, ...(cal ? { calentamiento: true } : {}) }] }); pintarCalentamientoDlg(); }, "", ""); }));
  cuerpo.appendChild(el("p", "aviso eb-err", ""));
  const bt = el("div", "d-botones");
  bt.append(boton("Cancelar", "nav-btn", () => $("dlgCalent").close()), boton("Guardar cambios", "anadir", () => guardarCalentamientoEditado()));
  cuerpo.appendChild(bt);
}
// Vuelca lo escrito en los campos al borrador (antes de repintar) y devuelve el primer error de formato, o ""
function leerCalentamientoCampos() {
  let err = "";
  $("calCuerpo").querySelectorAll("input[data-c]").forEach(inp => {
    if (inp.dataset.c === "c-parte") { const ip = ce.items[+inp.dataset.i]; if (ip) ip.seccion = inp.value.trim().slice(0, 40); return; }   // v377 (MEJ-LISTAS-007)
    const it = ce.items[+inp.dataset.i], v = it && it.series[+inp.dataset.j]; if (!v) return;
    const c = inp.dataset.c, t = inp.value.trim(), tipo = tipoDe(it.ejercicio_id), nom = nombreEj(it.ejercicio_id) + " serie " + (+inp.dataset.j + 1);
    if (c === "c-reps") { if (/^\s*(m[aá]x|amrap|fallo)/i.test(t)) { v.reps = 0; v.max_reps = true; } else if (!t) { v.reps = 0; } else if (/^\d+$/.test(t) && +t > 0 && +t <= 999) { v.reps = +t; v.max_reps = false; } else if (!err) err = nom + ": repeticiones no válidas"; }
    else if (c === "c-dist") { v.distancia = leerDist(t); if (t && !(v.distancia > 0) && !err) err = nom + ": distancia no válida"; }
    else if (c === "c-peso") { const x = parseFloat(t.replace(",", ".")); if (!t) v.peso = 0; else if (x >= 0) v.peso = x; else if (!err) err = nom + ": peso no válido"; }
    else if (c === "c-tiempo") { const x = (tipo === "carrera" || tipo === "natacion") ? leerTiempo(t) : leerSegs(t); if (!t) v.tiempo = 0; else if (!isNaN(x) && x >= 0) v.tiempo = x; else if (!err) err = nom + ": tiempo no válido"; }
    else if (c === "c-desc") { const r = leerRecuperacion(t); if (!t || /^\s*0\s*$/.test(t)) { v.descanso = 0; v.rec_dist = 0; } else if (r) { v.descanso = r.descanso; v.rec_dist = r.rec_dist; } else if (!err) err = nom + ": descanso no válido (prueba 30, 1,30 o 300 m)"; }
    else if (c === "c-nota") v.nota = t.slice(0, 300);
  });
  return err;
}
function guardarEntradaEditada() {   // v377 (MEJ-LISTAS-007); v381: escribe una entrada PROPIA en su sitio (sin crear plantilla; la original no cambia)
  const err = leerCalentamientoCampos(), msg = document.querySelector("#calCuerpo .eb-err"), e = ce.entrada;
  const fresca = db.listas[e.listaId], x = fresca && !fresca.borrado ? (fresca.items || [])[e.i] : undefined;
  if (!fresca || fresca.borrado || JSON.stringify(fresca.items || []) !== e.estructura || JSON.stringify(x) !== e.original || !entradaDe(x)) {
    msg.textContent = "La lista o la entrada ha cambiado mientras editabas. No se ha guardado nada; ciérralo y vuelve a abrir «Editar entreno…»."; return;
  }
  let falta = "";
  ce.items.filter(it => !it.bloque).forEach(it => it.series.forEach((v, j) => { if (!falta && !(n0(v.reps) > 0 || v.max_reps || n0(v.tiempo) > 0 || n0(v.distancia) > 0)) falta = nombreEj(it.ejercicio_id) + " serie " + (j + 1) + ": pon repeticiones, tiempo o distancia"; }));
  if (!ce.items.length) falta = "El entreno no puede quedar vacío";
  if (err || falta) { msg.textContent = err || falta; return; }
  const antes = [["listas", { ...fresca, items: copiaJson(fresca.items || []) }]];
  const its = (fresca.items || []).slice(), nombre = ce.nombre;
  its[e.i] = esEntradaPropia(x) ? { ...x, items: copiaJson(ce.items) } : nuevaEntradaPropia(nombre, ce.items);
  guardarLista(fresca, { items: its });
  $("dlgCalent").close();
  avisoDeshacer("«" + nombre + "» editado en la lista «" + fresca.nombre + "»" + (esEntradaPropia(x) ? "" : " (tu plantilla no cambia)"), antes);
}
function guardarCalentamientoEditado() {
  if (ce && ce.entrada) { guardarEntradaEditada(); return; }
  const err = leerCalentamientoCampos(), msg = document.querySelector("#calCuerpo .eb-err");
  const p = db.plantillas[ce.id];
  if (!p || p.borrado) { $("dlgCalent").close(); setEstado("Este calentamiento ya no existe", true); return; }
  let falta = "";
  ce.items.filter(it => !it.bloque).forEach(it => it.series.forEach((v, j) => { if (!falta && !(n0(v.reps) > 0 || v.max_reps || n0(v.tiempo) > 0 || n0(v.distancia) > 0)) falta = nombreEj(it.ejercicio_id) + " serie " + (j + 1) + ": pon repeticiones, tiempo o distancia"; }));
  if (err || falta) { msg.textContent = err || falta; return; }
  const items = ce.items.map(it => it.bloque ? { ...it, seccion: "Calentamiento", tramos: it.tramos.map(t => ({ ...t, series: t.series.map(v => ({ ...v, calentamiento: true })) })) } : ({ ...it, seccion: "Calentamiento", series: it.series.map(v => ({ ...v, calentamiento: true })) }));
  const antes = { ...p };
  cambiar("plantillas", { ...p, items });
  $("dlgCalent").close(); pintarCalentamientos(); pintarPlan();
  avisoDeshacer("Calentamiento «" + p.nombre + "» actualizado · las copias ya añadidas no cambian", [["plantillas", antes]]);
}
$("dlgCalent").addEventListener("close", () => { ce = null; });
// v281: nombres de entreno que ya tiene un día (con series, vacíos, con partes o bloques vacíos o con ejercicios en espera). El sin entreno («») no cuenta
function nombresEntrenoDia(fecha) {
  const s = new Set(seriesDelDia(fecha).map(x => x.grupo || ""));
  (sesionesVacias[fecha] || []).forEach(g => s.add(g));
  Object.keys(partesVacias).forEach(k => { if (k.startsWith(fecha + "|")) s.add(k.slice(fecha.length + 1)); });
  Object.keys(bloquesVacios).forEach(k => { if (k.startsWith(fecha + "|")) s.add((bloquesVacios[k] || {}).g || ""); });
  (enEspera[fecha] || []).forEach(id => s.add(esperaGrupo[fecha + "|" + id] || ""));
  s.delete("");
  return [...s];
}
// v281: al CREAR un entreno nuevo en un día con un nombre que ya existe (mismo criterio de nombres que las partes: norm()), se crea aparte con sufijo: «Entreno (1)»,
// «Entreno (2)»… (el primero libre). No se rechaza ni se mezcla con el existente. «reservados»: nombres ya elegidos en esta misma operación
function nombreEntrenoLibre(fecha, nombre, reservados) {
  if (!nombre) return nombre;
  return nombreLibreEn(nombre, nombresEntrenoDia(fecha).concat(reservados || []));
}
// v285: primer «Nombre», «Nombre (1)», «Nombre (2)»… libre frente a «usados» (mismo criterio de nombres que el resto: norm(), sin mayúsculas ni acentos). Si el nombre ya lleva un
// sufijo «(n)» y choca, se parte de su base («Torso (1)» → «Torso (2)», no «Torso (1) (1)»). Si no choca, se devuelve tal cual
function nombreLibreEn(nombre, usados) {
  const u = (usados || []).map(norm);
  if (!nombre || !u.includes(norm(nombre))) return nombre;
  const base = nombre.replace(/\s*\(\d+\)\s*$/, "").trim() || nombre;
  let k = 1, n;
  do { n = base + " (" + k++ + ")"; } while (u.includes(norm(n)));
  return n;
}
const avisoNombreEntreno = (original, final) => original === final ? "" : "«" + original + "» se ha añadido como «" + final + "» porque ya había un entreno con ese nombre";
function aplicarPlantilla(dia, p) {
  const n = nombreEntrenoLibre(dia.id, p.nombre);
  pegarItems(dia.id, p.items, n);
  persistir();
  pintarDia(dia);
  if (n !== p.nombre) avisoDeshacer(avisoNombreEntreno(p.nombre, n), null);
}
function elegirPlantilla(titulo, alElegir) {
  const ps = vivos("plantillas").sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  abrirMenu(titulo, ps.length ? "" : "Aún no tienes plantillas. Monta un entrenamiento en un día y usa «Guardar ejercicios como plantilla».",
    ps.map(p => ({ texto: p.nombre + " · " + resumenItems(p.items || []) + (esPlantillaCalentamiento(p) ? " · calentamiento" : ""), accion: () => alElegir(p) })));
}
// ---------- v272: «Vaciar día» (quita entrenamientos, partes, bloques y lo pendiente; CONSERVA las series completadas) con confirmación y Deshacer completo ----------
// Decisión del usuario: las series completadas siguen ACTIVAS (mismos id, valores realizados, fecha y estado «hecha»; no se marcan borradas), así que siguen
// en el historial y en Marcas. Solo pierden su contenedor: pasan a ejercicios sueltos de ese día (grupo y parte vacíos, sin bloque ni ronda, `copia` 0 y sin
// «letra nueva»); conservan su `orden`, su nota y su calentamiento. Las series PENDIENTES se marcan borradas y se vacía la estructura local del día (entrenos y
// partes vacíos, ejercicios añadidos sin series, bloques vacíos, descripciones, letras, posiciones y órdenes). No toca otros días, plantillas, listas ni mesociclos,
// ni la nota/esfuerzo del día. Sin cambios de esquema: solo cambian columnas que ya existen. El Deshacer restaura series (todas las filas completas) y estructura.
const mapasEstructura = () => ({ esperaGrupo, esperaParte, esperaNota, esperaLetra, esperaAntes, partesVacias, ordenPartes, posPartes, bloquesVacios, esperaOrden, nombresHist });
function instantaneaEstructura(f) {
  const pre = f + "|", r = { enEspera: enEspera[f] ? copiaJson(enEspera[f]) : null, sesiones: sesionesVacias[f] ? copiaJson(sesionesVacias[f]) : null, og: ordenGrupos[f] ? copiaJson(ordenGrupos[f]) : null, mapas: {} };
  Object.entries(mapasEstructura()).forEach(([n, m]) => { r.mapas[n] = {}; Object.keys(m).filter(x => x.startsWith(pre)).forEach(x => { r.mapas[n][x] = copiaJson(m[x]); }); });
  return r;
}
function ponerEstructura(f, snap) {   // snap = null → vacía la estructura del día
  const pre = f + "|";
  const poner = (obj, k, v) => { if (v === null || v === undefined) delete obj[k]; else obj[k] = copiaJson(v); };
  poner(enEspera, f, snap && snap.enEspera); poner(sesionesVacias, f, snap && snap.sesiones); poner(ordenGrupos, f, snap && snap.og);
  Object.entries(mapasEstructura()).forEach(([n, m]) => {
    Object.keys(m).filter(x => x.startsWith(pre)).forEach(x => delete m[x]);
    if (snap) Object.entries(snap.mapas[n] || {}).forEach(([k, v]) => { m[k] = copiaJson(v); });
  });
  guardarEspera(); guardarSesiones(); guardarVacios(); guardarEsperaOrden();
  escribir("espera-nota-v1", esperaNota); escribir("espera-letra-v1", esperaLetra); escribir("espera-antes-v1", esperaAntes); escribir("nombres-hist-v1", nombresHist);
}
// Qué hace «Vaciar día» con lo que hay: recuentos para la confirmación
function resumenVaciarDia(dia) {
  const f = dia.id, series = seriesDelDia(f), pre = f + "|";
  const gs = gruposDelDia(f), nPartes = gs.reduce((a, g) => a + nombresPartes(f, g).filter(Boolean).length, 0);
  const nBloques = new Set(series.filter(x => x.bloque_id).map(x => x.bloque_id)).size + Object.keys(bloquesVacios).filter(k => k.startsWith(pre)).length;
  const hechas = series.filter(hecha), pend = series.filter(x => !hecha(x));
  return { gs: gs.length, nPartes, nBloques, hechas: hechas.length, pend: pend.length, sinSeries: (enEspera[f] || []).length };
}
function textoVaciarDia(dia) {
  const r = resumenVaciarDia(dia), pl = (n, a, b) => n + " " + (n === 1 ? a : b);
  return "se quitan " + pl(r.gs, "entreno", "entrenos") + ", " + pl(r.nPartes, "parte", "partes") + " y " + pl(r.nBloques, "bloque", "bloques") + " de este día. " +
    "Se CONSERVAN " + pl(r.hechas, "serie completada", "series completadas") + " como ejercicios sueltos del día (siguen en el historial y en Marcas, con sus valores, fecha y estado). " +
    "Se ELIMINAN " + pl(r.pend, "serie pendiente", "series pendientes") + (r.sinSeries ? " y " + pl(r.sinSeries, "ejercicio añadido sin series", "ejercicios añadidos sin series") : "") +
    ". No cambia ningún otro día, plantilla ni lista. Después podrás pulsar «Deshacer» (queda disponible unos 15 segundos; pasado ese tiempo, lo eliminado no se recupera y lo completado sigue en el historial)";
}
function vaciarDiaCompleto(dia) {
  const f = dia.id;
  const vivas = seriesDelDia(f);   // por si algo cambió mientras estaba la confirmación
  const hechas = vivas.filter(hecha), pend = vivas.filter(x => !hecha(x));
  const antesSeries = vivas.map(x => ["series", { ...x }]), antesEstructura = instantaneaEstructura(f);
  const nombres = {};   // nombre del entreno de cada completada: el suyo, o el ya archivado en un vaciado anterior
  hechas.forEach(x => { const n = nombreEntrenoHist(x); if (n) nombres[f + "|" + x.id] = n; });
  sinHistorial = true;   // el único Deshacer es el del aviso (restaura series Y estructura); Ctrl+Z no debe deshacer solo la mitad
  try {
    pend.forEach(x => cambiar("series", { ...x, borrado: true }, true));
    hechas.forEach(x => cambiar("series", { ...x, grupo: "", seccion: "", bloque_id: "", ronda: 0, copia: 0, letra_nueva: false }, true));   // solo el contenedor; el resto idéntico
  } finally { sinHistorial = false; }
  ponerEstructura(f, null);
  Object.entries(nombres).forEach(([k, n]) => { nombresHist[k] = n; });   // tras vaciar la estructura (que borra los nombres antiguos del día), se guardan los de las completadas que quedan
  escribir("nombres-hist-v1", nombresHist);
  persistir(); pintarDia(dia);
  avisoDeshacer("Día vaciado · " + hechas.length + (hechas.length === 1 ? " completada conservada" : " completadas conservadas") + " · " + pend.length + (pend.length === 1 ? " pendiente eliminada" : " pendientes eliminadas"), null);
  $("toastBtn").hidden = false;
  deshacerSug = () => {
    sinHistorial = true;
    try { antesSeries.forEach(([t, r]) => { const c = { ...r }; delete c.sucio; cambiar(t, c, true); }); ponerEstructura(f, antesEstructura); }
    finally { sinHistorial = false; }
    persistir(); pintarTodo();
  };
  clearTimeout(timerAviso); timerAviso = setTimeout(() => { $("toast").hidden = true; deshacerSug = null; }, 15000);
}
function menuDia(dia) {
  const series = seriesDelDia(dia.id), html = db.entrenos[dia.id]?.html || "";
  const titulo = NOMBRES[dia.i] + " " + fmt(deIso(dia.id));
  abrirMenu(titulo, "", [
    // v367 (MEJ-UI-020 L10): acciones agrupadas con títulos de grupo (no pulsables); lo que afecta al día, lo que afecta a un entreno y, al final, lo destructivo. Cada acción es la misma de antes.
    { grupo: "Día" },
    (series.length || aTexto(html).trim()) && { texto: "Copiar día", accion: () => copiar(titulo, html, series, "dia") },
    hayItemsCopiados() && { texto: "📋 Pegar «" + porta.nombre + "» en este día", accion: () => pegar(dia) },
    hayItemsCopiados() && { texto: "Quitar lo copiado", accion: () => quitarCopiado() },
    { texto: "Añadir plantilla…", accion: () => elegirPlantilla("Añadir plantilla al " + titulo, p => aplicarPlantilla(dia, p)) },
    // v263: sin «+ Bloque suelto (sin entreno)…» en este menú (los bloques se crean dentro de un entrenamiento: «＋ Añadir» › «+ Bloque»)
    series.filter(s => !s.bloque_id).length > 1 && { texto: "Seleccionar series para agrupar en superserie", accion: () => empezarSelSeries(dia) },
    series.length && { texto: "Guardar en una lista de entrenos…", accion: () => guardarEnLista(series[0].grupo || "Entrenamiento", series) },
    series.length && { texto: "Guardar ejercicios como plantilla…", accion: () => guardarPlantilla(series[0].grupo || "Entrenamiento", series) },
    series.length && { texto: "Compartir con un amigo…", accion: () => compartir(series[0].grupo || titulo, itemsDe(series, true)) },
    { grupo: "Entrenos" },
    gruposDelDia(dia.id).length > 0 && { texto: "Cambiar nombre de un entreno…", accion: () => {
      const gs = gruposDelDia(dia.id);
      if (gs.length === 1) cambiarNombreEntreno(dia,gs[0]);
      else abrirMenu("¿Qué entreno quieres renombrar?", "", gs.map(g => ({ texto:g || "Entreno 1",accion:()=>cambiarNombreEntreno(dia,g) })));
    } },
    (series.length || (enEspera[dia.id] || []).length) && { texto: "📅 Mover el entreno a otro día…", accion: () => elegirDiaDestino(lunesDe(deIso(dia.id)), "¿A qué día muevo el entreno del " + titulo.toLowerCase() + "?", f => moverADia(dia, null, f)) },
    { grupo: "Eliminar" },
    series.length && { texto: "Borrar todas las series del día (también las hechas)", peligro: true, confirmar: "Pulsa otra vez: se borran " + plural(series.length, "serie", "series"), accion: () => {
      series.forEach(s => cambiar("series", { ...s, borrado: true }, true)); delete enEspera[dia.id]; guardarEspera(); persistir(); pintarDia(dia);
    } },
    (series.length || gruposDelDia(dia.id).length || (enEspera[dia.id] || []).length || Object.keys(bloquesVacios).some(k => k.startsWith(dia.id + "|"))) && { texto: "Quitar entrenos y pendientes del día (conserva las hechas)", peligro: true, confirmar: "Pulsa otra vez: " + textoVaciarDia(dia), accion: () => vaciarDiaCompleto(dia) }
  ]);
}
// ---------- Partes de un entreno (opcionales): cabecera de color con su progreso y su menú ----------
// Secuencia visual compartida por el marcador y la persistencia de partes/ejercicios sueltos.
function elementoMixtoParte(el, dia, grupo) {
  const nombre = el.classList.contains("parte-caja") ? el.dataset.parte : "";
  const tarjetas = nombre ? [...el.querySelectorAll(".bloque[data-clave]")] : [el];
  return { nombre, items: tarjetas.map(x => ({ clave: x.dataset.clave, ids: seriesDeItem(dia.id, grupo, x.dataset.clave).map(s => s.id) })) };
}
function datosMixtosParte(secuencia) {
  const tokens = secuencia.flatMap(p => (p.nombre ? [{ t: "p", nombre: p.nombre }] : []).concat(p.items.map(e => ({ t: "e", clave: e.clave, dentro: p.nombre, conSeries: e.ids.length > 0 }))));
  return { nombres: secuencia.filter(p => p.nombre).map(p => p.nombre), pos: calcPosPartes(tokens), series: secuencia.flatMap(p => p.items.map(e => e.ids.map(id => db.series[id]).filter(Boolean))) };
}
function cabeceraParte(dia, grupo, p, color, nNombradas, partes, seriesItem) {
  const cab = document.createElement("div");
  cab.className = "parte-cab" + color;
  cab.dataset.parte = p.nombre;
  cab.innerHTML = '<button type="button" class="p-toggle"><span class="flecha-dia" aria-hidden="true">▸</span><span class="p-nombre"></span></button><span class="g-prog"></span><button type="button" class="menu-btn">⋯</button>';
  cab.querySelector(".p-nombre").textContent = p.nombre;
  // v262: tocar la flecha o el nombre solo pliega/despliega la parte; el nombre se cambia desde ⋯ → «Cambiar nombre» (evita renombrados accidentales)
  cab.querySelector(".p-toggle").title = p.nombre;
  const ss = p.ids.flatMap(seriesItem);
  cab.querySelector(".g-prog").textContent = ss.length ? ss.filter(hecha).length + "/" + ss.length : p.ids.length ? "" : "vacía";
  cab.querySelector(".menu-btn").setAttribute("aria-label", "Opciones de la parte " + p.nombre);
  cab.querySelector(".menu-btn").addEventListener("click", () => {
    // v263: sin «Subir parte» / «Bajar parte» en este menú; las partes se reordenan con el asa ≡ (cab.ordenarPartes, sin cambios)
    const plegada = !!(cab.parentElement && cab.parentElement.classList.contains("p-plegada"));   // desplegada, «＋ Añadir» ya está a la vista en la propia parte
    abrirMenu(p.nombre, ss.length ? ss.length + (ss.length === 1 ? " serie" : " series") : "Parte vacía", [
      // v262: el nombre de la parte vuelve a cambiarse aquí, con una acción deliberada (antes, v259, tocando su texto en la cabecera)
      { texto: "Cambiar nombre", accion: () => cambiarNombreParte(dia, grupo, p.nombre) },
      esNombreCalentamiento(p.nombre) && ss.length > 0 && { texto: "Guardar calentamiento…", accion: () => guardarCalentamientoParte(dia, grupo, p.nombre) },   // v274
      // v262: sin «+ Ejercicio en esta parte» en este menú; se añade con los botones visibles de la propia parte
      // v284: sin «Mover la parte a otro entreno…»; la parte se reordena y se traslada a otro entreno con el asa ≡ (un solo arrastre)
      plegada && { texto: "+ Superserie en esta parte", accion: () => abrirBloque(dia, grupo, p.nombre) },
      ss.length > 0 && { texto: "Copiar parte", accion: () => copiar(p.nombre, "", ss, "parte") },   // v377 (MEJ-SEM-007)
      { texto: "Quitar la parte (sus ejercicios quedan sin parte)", accion: () => {
        registrarAntes("@orden", "p|" + dia.id + "|" + grupo, estadoOrden("p|" + dia.id + "|" + grupo));
        ss.forEach(x => cambiar("series", { ...x, seccion: "" }, true));
        renombrarParteLocal(dia.id, grupo, p.nombre, "");
        persistir(); pintarDia(dia);
      } },
      ss.length && { texto: "Borrar la parte y sus ejercicios", peligro: true, confirmar: "Pulsa otra vez: se borran " + plural(ss.length, "serie", "series"), accion: () => {
        const kOrden = "p|" + dia.id + "|" + grupo, ordenAntes = estadoOrden(kOrden), diaAntes = instantaneaDia(dia.id, []);
        registrarAntes("@orden", kOrden, ordenAntes);
        const antes = ss.map(x => ["series", { ...x }]);
        ss.forEach(x => cambiar("series", { ...x, borrado: true }, true));
        renombrarParteLocal(dia.id, grupo, p.nombre, null);
        const diaDespues = instantaneaDia(dia.id, []);
        antes.push(["fn", () => { aplicarDeltaDia({ k: dia.id, antes: diaAntes, despues: diaDespues }); volcarExtra(); }]);
        persistir(); pintarDia(dia);
        avisoDeshacer("Parte «" + p.nombre + "» borrada", antes);
      } }
    ]);
  });
  // Aplica un orden de partes (nombres) de forma persistente: lo usa el asa de arrastre ≡ (v263: ya sin «Subir/Bajar parte» en el menú ⋯)
  cab.ordenarPartes = nombres => {
    const nuevo = aplicarOrdenExplicito(partes, nombres, x => x.nombre);
    const kp = dia.id + "|" + grupo, vacias = partesVacias[kp] || [];
    // v250: las partes sin series guardan delante de qué elemento quedan (también respecto a los ejercicios sueltos)
    const conS = id => !id.startsWith("v:") && seriesItem(id).length > 0;
    const pos = calcPosPartes(nuevo.flatMap(x => (x.nombre ? [{ t: "p", nombre: x.nombre }] : []).concat(x.ids.map(id => ({ t: "e", clave: id, dentro: x.nombre, conSeries: conS(id) })))));
    fijarOrden("p", kp, nombres, nuevo.flatMap(x => x.ids.map(id => seriesItem(id))), "Parte movida", vacias.length ? nombres.filter(n => vacias.includes(n)) : null, pos);
  };
  return cab;
}
// Guarda un orden explícito (tipo «g»: entrenos del día; «p»: partes de un entreno), alinea el «orden» de las series para el modo entreno y lo
// registra como UN paso del historial (Ctrl/Cmd+Z y Rehacer) junto con las series; el botón del aviso deshace ese mismo paso (sin duplicarlo)
function fijarOrden(tipo, clave, nombres, conjuntosSeries, texto, vaciasNuevas, posNueva) {
  const k = tipo + "|" + clave, mapa = tipo === "g" ? ordenGrupos : ordenPartes;
  ultimoGesto = Date.now();   // el usuario acaba de actuar (un arrastre largo supera los 3 s del historial automático)
  const previo = estadoOrden(k);
  registrarAntes("@orden", k, previo);
  const paso = pasoHist;
  const antesS = conjuntosSeries.flat().filter(Boolean).map(s => ["series", { ...s }]);
  mapa[clave] = nombres.slice();
  if (tipo === "p" && vaciasNuevas) partesVacias[clave] = vaciasNuevas;
  if (tipo === "p" && posNueva !== undefined) ponerPosPartes(clave, posNueva);   // v250
  guardarSesiones();
  reordenar(conjuntosSeries, "");   // puede no hacer nada si hay entrenos o partes vacíos: el orden ya consta en la lista explícita
  persistir();
  pintarBloques(true);
  avisoDeshacer(texto, null);
  $("toastBtn").hidden = false;
  deshacerSug = () => {
    if (paso && historial[historial.length - 1] === paso) { deshacerPaso(false); return; }   // mismo paso del historial: sin pasos duplicados
    sinHistorial = true;   // el paso ya no es el último: se restaura directamente, sin crear otro
    try { antesS.forEach(([t, f]) => { const c = { ...f }; delete c.sucio; cambiar(t, c, true); }); ponerEstadoOrden(k, previo); }
    finally { sinHistorial = false; }
    guardarSesiones(); persistir(); pintarTodo();
  };
}
// Renombra (n), deja sin parte ("") o quita (null) una parte en lo que solo vive en este dispositivo
function renombrarParteLocal(fecha, grupo, viejo, n) {
  const k = fecha + "|" + grupo, l = (partesVacias[k] || []).filter(x => x !== viejo);
  if (n) l.push(n);
  if (l.length) partesVacias[k] = [...new Set(l)]; else delete partesVacias[k];
  if (ordenPartes[k]) { const r = [...new Set(n ? ordenPartes[k].map(x => x === viejo ? n : x) : ordenPartes[k].filter(x => x !== viejo))]; if (r.length) ordenPartes[k] = r; else delete ordenPartes[k]; }
  if (posPartes[k] && Object.hasOwn(posPartes[k], viejo)) { const a = posPartes[k][viejo]; delete posPartes[k][viejo]; if (n) posPartes[k][n] = a; if (!Object.keys(posPartes[k]).length) delete posPartes[k]; }   // v250
  Object.keys(esperaParte).forEach(e => { if (e.startsWith(fecha + "|") && (esperaGrupo[e] || "") === grupo && esperaParte[e] === viejo) { if (n) esperaParte[e] = n; else delete esperaParte[e]; } });
  Object.entries(bloquesVacios).forEach(([e,b]) => { if (e.startsWith(fecha + "|") && (b.g || "") === grupo && b.p === viejo) b.p = n || ""; });
  guardarSesiones(); guardarVacios();
}
// Con varios entrenos en el día, los botones de abajo del día preguntan a cuál (antes iba siempre al primero)
function enQueEntreno(dia, titulo, hacer) {
  const gs = [...dia.bloquesEl.querySelectorAll(":scope > .grupo")].map(x => x.dataset.grupo || "");
  if (gs.length <= 1) { hacer(gs[0] || ""); return; }
  abrirMenu(titulo, "¿En qué entreno?", gs.map(x => ({ texto: x || (gs.some(Boolean) ? "Ejercicios sueltos" : "Entreno 1"), accion: () => hacer(x) })));   // v253: mismo nombre que su caja
}
// Pasar un ejercicio o bloque a otro entreno del mismo día, a la parte y el sitio donde se ha soltado
function moverEntreEntrenos(dia, origen, clave, espera, destino, destParte, orden) {
  const k = dia.id + "|" + clave;
  let ids = [], nuevaClave = clave;
  const antes = [];
  if (espera) {
    if (destino) esperaGrupo[k] = destino; else delete esperaGrupo[k];
    if (destParte) esperaParte[k] = destParte; else delete esperaParte[k];
    delete esperaAntes[k];
  } else {
    const mias = seriesDeItem(dia.id, origen, clave);
    ids = mias.map(sr => sr.id);
    const parteOrig = (mias[0] || {}).seccion || "";
    // La parte de la que sale no desaparece aunque se quede vacía
    if (parteOrig) { const kv = dia.id + "|" + origen; if (!(partesVacias[kv] || []).includes(parteOrig)) (partesVacias[kv] = partesVacias[kv] || []).push(parteOrig); }
    // El mismo ejercicio ya en esa parte del otro entreno: va como otra tarjeta (copia), sin juntarse
    let copia = 0;
    if (!clave.startsWith("b:") && mias.length) {
      const ej = mias[0].ejercicio_id, mia = n0(mias[0].copia) > 1 ? n0(mias[0].copia) : 1;
      const usadas = seriesDelDia(dia.id).filter(sr => !ids.includes(sr.id) && sr.ejercicio_id === ej && !sr.bloque_id && (sr.grupo || "") === destino && (sr.seccion || "") === destParte).map(sr => n0(sr.copia) > 1 ? n0(sr.copia) : 1);
      if (usadas.includes(mia)) copia = Math.max(...usadas) + 1;
    }
    mias.forEach(sr => { antes.push(["series", { ...sr }]); cambiar("series", { ...sr, grupo: destino, seccion: destParte, ...(copia ? { copia } : {}) }, true); });
    if (ids.length) nuevaClave = claveSerie(db.series[ids[0]]);
  }
  guardarSesiones();
  // El orden en el entreno de destino, tal como ha quedado al soltar
  orden.forEach((x, j) => {
    if (!x.espera || x.propio && !espera) return;
    const ck = x.propio ? clave : x.clave, sig = orden.slice(j + 1).find(y => !y.espera || (y.propio && !espera));
    if (sig) esperaAntes[dia.id + "|" + ck] = sig.propio ? nuevaClave : sig.clave; else delete esperaAntes[dia.id + "|" + ck];
    delete esperaOrden[dia.id + "|" + ck];   // v269: la posición puesta a mano manda
  });
  guardarEsperaOrden();
  escribir("espera-antes-v1", esperaAntes);
  const listas = orden.filter(x => x.propio ? !espera : !x.espera).map(x => x.propio ? ids.map(i => db.series[i]).filter(Boolean) : seriesDeItem(dia.id, destino, x.clave));
  sinHistorial = false;
  reordenar(listas, "");
  persistir();
  pintarDia(dia);
  avisoDeshacer("Movido al entreno «" + (destino || "Entreno 1") + "»", antes.length ? antes : null);
}
// Pasar una parte entera (con sus ejercicios, bloques y bloques vacíos) a otro entreno del día
// v270: el aviso y el marcador del arrastre de partes viven en index.html (#bannerDestino, #marcaInsercion). Si la página es de una versión anterior (HTML sin actualizar o en caché)
// no existen y el arrastre lanzaba un error en cada fotograma, de modo que NO se trasladaba nada (v269). Ahora se crean al vuelo con las mismas clases si faltan
function elementoDestino(id) {
  let el = $(id);
  if (el) return el;
  el = document.createElement("div");
  el.id = id; el.hidden = true;
  if (id === "bannerDestino") { el.className = "banner-destino"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); }
  else { el.className = "marca-insercion"; el.setAttribute("aria-hidden", "true"); }
  document.body.appendChild(el);
  return el;
}
// v279/v280: ¿el entreno destino ya tiene una parte con el mismo nombre? Mismo criterio que «Cambiar nombre»: norm() (sin mayúsculas ni acentos), contando partes con
// series, partes vacías y ejercicios en espera. Lo usan el traslado (menú y arrastre) y la indicación del destino mientras se arrastra
function parteDuplicadaEnEntreno(dia, destino, parte) {
  const nomDestino = nombresPartes(dia.id, destino).concat((enEspera[dia.id] || []).filter(id => (esperaGrupo[dia.id + "|" + id] || "") === destino).map(id => esperaParte[dia.id + "|" + id] || ""));
  return nomDestino.some(p => norm(p) === norm(parte));
}
function moverParteAEntreno(dia, origen, parte, destino, seriesParte, etiqueta, abrirDestino, nombresDestino, indice, secuenciaDestino) {
  // v279: NO se fusionan partes. Si el entreno destino ya tiene una parte con el mismo nombre se cancela sin tocar nada: ni series, ni estructura, ni orden, ni plegados
  if (parteDuplicadaEnEntreno(dia, destino, parte)) {
    const m = "Ese entreno ya tiene una parte con este nombre. Renómbrala o elige otro destino.";
    setEstado(m, true); avisoDeshacer(m, null);
    return false;
  }
  const idsParte = new Set(seriesParte.map(sr => sr.id));
  const antes = seriesParte.map(sr => ["series", { ...sr }]);
  // v281: «Deshacer» también devuelve el «orden» de las series del destino, que se realinea para el modo entreno
  seriesDelDia(dia.id).filter(x => (x.grupo || "") === destino && !idsParte.has(x.id)).forEach(x => antes.push(["series", { ...x }]));
  // v279: «Deshacer» también devuelve la estructura (partes vacías, esperas, bloques vacíos, orden y posición de partes), no solo las series
  const estr = JSON.stringify({ eg: esperaGrupo, bv: bloquesVacios, pv: partesVacias, op: ordenPartes, pp: posPartes, og: ordenGrupos, sv: sesionesVacias, gp: gruposPlegados });
  const ordenG0 = [...dia.bloquesEl.querySelectorAll(":scope > .grupo")].map(x => x.dataset.grupo || "");   // orden actual de los entrenos del día: no debe cambiar al sacar la parte del origen
  // v279: la parte pasa al FINAL de las partes del entreno destino y no cambia el orden de los entrenos: sus series se renumeran (misma secuencia relativa) detrás de las del destino
  const enDestino = seriesDelDia(dia.id).filter(x => !idsParte.has(x.id) && (x.grupo || "") === destino);
  const ordenBase = enDestino.length ? Math.max(...enDestino.map(x => n0(x.orden))) : null;
  const ordenNuevo = new Map(seriesParte.slice().sort((a, b) => n0(a.orden) - n0(b.orden)).map((sr, k) => [sr, ordenBase === null ? sr.orden : ordenBase + 1 + k]));
  antes.push(["fn", () => { const e = JSON.parse(estr); esperaGrupo = e.eg; bloquesVacios = e.bv; partesVacias = e.pv; ordenPartes = e.op; posPartes = e.pp; ordenGrupos = e.og; sesionesVacias = e.sv; gruposPlegados = e.gp; escribir("grupos-plegados-v1", gruposPlegados); guardarSesiones(); guardarVacios(); }]);
  seriesParte.forEach(sr => {
    let extra = {};
    if (!sr.bloque_id) {
      const mia = n0(sr.copia) > 1 ? n0(sr.copia) : 1;
      const usadas = seriesDelDia(dia.id).filter(x => !idsParte.has(x.id) && x.ejercicio_id === sr.ejercicio_id && !x.bloque_id && (x.grupo || "") === destino && (x.seccion || "") === parte).map(x => n0(x.copia) > 1 ? n0(x.copia) : 1);
      if (usadas.includes(mia)) extra = { copia: Math.max(...usadas) + 1 };
    }
    cambiar("series", { ...sr, grupo: destino, orden: ordenNuevo.get(sr), ...extra }, true);
  });
  Object.keys(esperaParte).forEach(k => { if (k.startsWith(dia.id + "|") && esperaParte[k] === parte && (esperaGrupo[k] || "") === origen) { if (destino) esperaGrupo[k] = destino; else delete esperaGrupo[k]; } });
  Object.keys(bloquesVacios).forEach(k => { if (k.startsWith(dia.id + "|") && (bloquesVacios[k].p || "") === parte && (bloquesVacios[k].g || "") === origen) bloquesVacios[k] = { ...bloquesVacios[k], g: destino }; });
  const ko = dia.id + "|" + origen, kd = dia.id + "|" + destino;
  if ((partesVacias[ko] || []).includes(parte)) { partesVacias[ko] = partesVacias[ko].filter(x => x !== parte); if (!partesVacias[ko].length) delete partesVacias[ko]; }
  if (!seriesParte.length && !(partesVacias[kd] || []).includes(parte)) (partesVacias[kd] = partesVacias[kd] || []).push(parte);
  if (ordenPartes[ko]) { const r = ordenPartes[ko].filter(x => x !== parte); if (r.length) ordenPartes[ko] = r; else delete ordenPartes[ko]; }   // v249: ya no pertenece al orden del entreno de origen
  if (posPartes[ko] && Object.hasOwn(posPartes[ko], parte)) { delete posPartes[ko][parte]; if (!Object.keys(posPartes[ko]).length) delete posPartes[ko]; }   // v250: ni su posición (en el destino va al final, como antes)
  // v280: si la parte era lo único del entreno de origen, el entreno NO desaparece: queda como entreno vacío (se puede borrar desde su ⋯)
  if (origen && !seriesDelDia(dia.id).some(x => (x.grupo || "") === origen && !idsParte.has(x.id)) && !(sesionesVacias[dia.id] || []).includes(origen)) (sesionesVacias[dia.id] = sesionesVacias[dia.id] || []).push(origen);
  if (ordenG0.length > 1) ordenGrupos[dia.id] = ordenG0;   // v279: el origen pierde sus series más antiguas y, sin esto, su entreno saltaba de sitio
  // v281: posición elegida en el mismo arrastre. nombresDestino = partes con nombre del destino en el orden en que se veían; indice = dónde entra. Al final (o sin posición)
  // queda como en v279 (detrás de todo). Al principio o en medio: orden explícito de partes del destino y «orden» de sus series realineado (los mismos huecos de «orden»
  // reasignados en el orden visual; las series sin parte no se tocan) para que el modo entreno siga el orden que ves
  if (secuenciaDestino) {
    const datos = datosMixtosParte(secuenciaDestino);
    ordenPartes[kd] = datos.nombres;
    ponerPosPartes(kd, datos.pos);
    reordenar(datos.series, "");
  } else {
    const cajaD = [...dia.bloquesEl.querySelectorAll(":scope > .grupo")].find(x => (x.dataset.grupo || "") === destino);
    const base = Array.isArray(nombresDestino) ? nombresDestino : cajaD ? [...cajaD.querySelectorAll(":scope > .parte-caja")].map(x => x.dataset.parte || "") : [];   // sin posición (menú): al final
    const nombres2 = base.filter(x => x !== parte); nombres2.splice(indice === undefined ? nombres2.length : Math.min(indice, nombres2.length), 0, parte);
    if (nombres2.length > 1) {
      ordenPartes[kd] = nombres2;
      const conj = nombres2.map(nm => seriesDelDia(dia.id).filter(x => (x.grupo || "") === destino && (x.seccion || "") === nm)).filter(c => c.length);
      const huecos = conj.flat().map(x => n0(x.orden)).sort((a, b) => a - b); let q = 0;
      conj.forEach(c => c.slice().sort((a, b) => n0(a.orden) - n0(b.orden)).forEach(x => { const o = huecos[q++]; if (n0(x.orden) !== o) cambiar("series", { ...x, orden: o }, true); }));
    }
  }
  if (abrirDestino) { gruposPlegados[dia.id + "|" + destino] = 0; escribir("grupos-plegados-v1", gruposPlegados); }   // el entreno destino se despliega para ver el resultado
  guardarSesiones(); guardarVacios(); persistir();
  pintarDia(dia);
  avisoDeshacer("Parte «" + parte + "» movida al entreno «" + (etiqueta || destino || "Entreno 1") + "»", antes);
  return true;
}
// «+ Parte»: Calentamiento, Parte principal, Vuelta a la calma… (o el nombre que quieras)
async function nuevaParte(dia, grupo) {
  const hay = nombresPartes(dia.id, grupo).filter(Boolean);
  const sug = ["Calentamiento", "Parte principal", "Vuelta a la calma"].find(x => !hay.includes(x)) || "Parte " + (hay.length + 1);
  const n = await pedirNombre("Nombre de la parte", sug, "Por ejemplo «Calentamiento», «Parte principal», «Fuerza», «Series» o «Vuelta a la calma». Cada parte tiene su color y sus botones para añadir.");
  if (!n) return;
  if (!hay.includes(n)) {
    const k = dia.id + "|" + grupo; partesVacias[k] = [...(partesVacias[k] || []), n]; guardarSesiones(); volcarExtra();
    // v355: la parte nueva (y el entreno que la contiene) quedan desplegados, listos para «＋ Añadir»; mismo mapa de plegado de siempre
    gruposPlegados[dia.id + "|" + grupo] = 0; gruposPlegados["p|" + dia.id + "|" + grupo + "|" + n] = 0; escribir("grupos-plegados-v1", gruposPlegados);
  }
  if (dia.col.classList.contains("plegado")) plegarDia(dia);
  pintarDia(dia);
}
// Cambia la parte de un ejercicio o bloque (sin repintar)
function ponerParte(dia, grupo, clave, espera, x) {
  const antes = espera ? esperaParte[dia.id + "|" + clave] || "" : (seriesDeItem(dia.id, grupo, clave)[0] || {}).seccion || "";
  // La parte que se queda sin nada no desaparece: queda vacía para poder volver a llenarla
  if (antes && antes !== x) { const k = dia.id + "|" + grupo; if (!(partesVacias[k] || []).includes(antes)) (partesVacias[k] = partesVacias[k] || []).push(antes); guardarSesiones(); }
  if (espera) { if (x) esperaParte[dia.id + "|" + clave] = x; else delete esperaParte[dia.id + "|" + clave]; guardarSesiones(); }
  else {
    // Si en esa parte ya está el mismo ejercicio, este pasa como otra tarjeta (copia) en vez de juntarse con él
    let copia;
    if (!clave.startsWith("b:")) {
      const ej = ejDeClave(clave), mias = seriesDeItem(dia.id, grupo, clave);
      const usadas = seriesDelDia(dia.id).filter(sr => !mias.includes(sr) && sr.ejercicio_id === ej && !sr.bloque_id && (sr.grupo || "") === grupo && (sr.seccion || "") === x).map(sr => n0(sr.copia) > 1 ? n0(sr.copia) : 1);
      const mia = mias.length && n0(mias[0].copia) > 1 ? n0(mias[0].copia) : 1;
      if (usadas.includes(mia)) copia = Math.max(...usadas) + 1;
    }
    seriesDeItem(dia.id, grupo, clave).forEach(sr => cambiar("series", { ...sr, seccion: x, ...(copia ? { copia } : {}) }, true)); persistir();
  }
}
// Pasar un ejercicio o bloque a otra parte del mismo entreno
function moverAParte(dia, grupo, clave, espera) {
  const actual = espera ? esperaParte[dia.id + "|" + clave] || "" : (seriesDeItem(dia.id, grupo, clave)[0] || {}).seccion || "";
  const destinos = nombresPartes(dia.id, grupo).concat(actual ? [""] : []).filter((x, i, a) => x !== actual && a.indexOf(x) === i);
  abrirMenu("¿A qué parte?", "", destinos.map(x => ({ texto: x || "Sin parte", accion: () => {
    ponerParte(dia, grupo, clave, espera, x);
    pintarDia(dia);
  } })));
}
// «+ Entreno»: otro entreno el mismo día (por ejemplo, si doblas), separado y con sus propios ejercicios
// «+ Entreno»: vacío, desde una plantilla o desde una lista; conserva la fecha del día elegido.
function elegirNuevoEntreno(dia) {
  const ls = listasOrdenadas().filter(l => entrenosDeLista(l).length);
  abrirMenu("+ Entreno en el " + NOMBRES[dia.i].toLowerCase(), "", [
    { texto: "Entreno vacío (le pones nombre)…", accion: () => nuevoEntreno(dia) },
    { texto: "Desde una plantilla…", accion: () => elegirPlantilla("Añadir plantilla al " + NOMBRES[dia.i].toLowerCase() + " " + fmt(deIso(dia.id)), p => aplicarPlantilla(dia, p)) },
    ...ls.map(l => ({ texto: "Desde la lista «" + l.nombre + "»…", accion: () => elegirDeLista(l, (p, k) => ponerEnDia(l, p, k, dia.id)) }))
  ]);
}
async function nuevoEntreno(dia) {
  const existentes = [...new Set(seriesDelDia(dia.id).map(s => s.grupo || "").concat(sesionesVacias[dia.id] || []))];
  const n = await pedirNombre("Nombre del nuevo entreno", existentes.length ? "Entreno " + (existentes.length + 1) : "Entreno 2", "Por ejemplo «Mañana», «Tarde», «Carrera» o «Gimnasio». Tendrá sus propios ejercicios y superseries.");
  if (!n) return;
  const nf = nombreEntrenoLibre(dia.id, n);   // v281: si ya hay un entreno con ese nombre, se crea otro aparte («Nombre (1)»…) en vez de reutilizar el existente
  (sesionesVacias[dia.id] = sesionesVacias[dia.id] || []).push(nf); guardarSesiones();
  volcarExtra();   // Proteger ya el entreno vacío frente a una lectura remota en curso.
  if (dia.col.classList.contains("plegado")) plegarDia(dia);
  pintarDia(dia);
  if (nf !== n) avisoDeshacer(avisoNombreEntreno(n, nf), null);
  const caja = dia.bloquesEl.querySelector('.grupo[data-grupo="' + CSS.escape(nf) + '"]');
  if (caja) caja.scrollIntoView({ block: "center", behavior: "smooth" });
}
// Pasar un entreno (o todo el día si grupo es null) a otro día: sus series, los ejercicios aún sin series y sus partes vacías
function moverADia(dia, grupo, f) {
  if (f === dia.id) return;
  // v249: el traslado es UN paso del historial con las series y todo el estado local de ambos días (también si solo hay elementos vacíos)
  ultimoGesto = Date.now();
  const claveDias = dia.id + "|" + f;
  const ss = seriesDelDia(dia.id).filter(x => grupo === null || (x.grupo || "") === grupo), idsSeries = ss.map(x => x.id);
  registrarAntes("@dia", claveDias, instantaneaDia(claveDias, idsSeries));
  const pasoDia = pasoHist, entradaDia = pasoDia && pasoDia.find(x => x.t === "@dia" && x.k === claveDias);
  // Las series se mueven sin paso propio: el traslado ya es una sola entrada del historial que solo revierte la fecha de esas series
  { const sinH = sinHistorial; sinHistorial = true; ss.forEach(x => cambiar("series", { ...x, fecha: f }, true)); sinHistorial = sinH; }
  const vale = g => grupo === null || g === grupo;
  // Lo que vive fuera de las series: ejercicios sin series, entrenos y partes vacías, descripciones, letras y posiciones
  (enEspera[dia.id] || []).filter(id => vale(esperaGrupo[dia.id + "|" + id] || "")).forEach(id => {
    (enEspera[f] = enEspera[f] || []).includes(id) || enEspera[f].push(id);
    ["esperaGrupo", "esperaParte", "esperaNota", "esperaLetra", "esperaAntes"].forEach(n => {
      const o = { esperaGrupo, esperaParte, esperaNota, esperaLetra, esperaAntes }[n], k = dia.id + "|" + id;
      if (o[k] !== undefined) { o[f + "|" + id] = o[k]; delete o[k]; }
    });
    quitarEspera(dia.id, id);
  });
  (sesionesVacias[dia.id] || []).filter(vale).forEach(n => { (sesionesVacias[f] = sesionesVacias[f] || []).includes(n) || sesionesVacias[f].push(n); });
  if (sesionesVacias[dia.id]) { sesionesVacias[dia.id] = sesionesVacias[dia.id].filter(n => !vale(n)); if (!sesionesVacias[dia.id].length) delete sesionesVacias[dia.id]; }
  Object.keys(partesVacias).filter(k => k.startsWith(dia.id + "|") && vale(k.slice(dia.id.length + 1))).forEach(k => {
    const nk = f + k.slice(dia.id.length); partesVacias[nk] = [...new Set((partesVacias[nk] || []).concat(partesVacias[k]))]; delete partesVacias[k];
  });
  // v249: el orden explícito viaja con lo movido, detrás de lo que ya hubiera en el destino (sin sobrescribirlo)
  {
    const og = ordenGrupos[dia.id] || [], movidos = grupo === null ? og.slice() : og.includes(grupo) ? [grupo] : [];
    if (movidos.length) {
      ordenGrupos[f] = [...new Set((ordenGrupos[f] || []).concat(movidos))];
      const resto = og.filter(n => !vale(n));
      if (resto.length) ordenGrupos[dia.id] = resto; else delete ordenGrupos[dia.id];
    }
    Object.keys(ordenPartes).filter(k => k.startsWith(dia.id + "|") && vale(k.slice(dia.id.length + 1))).forEach(k => {
      const nk = f + k.slice(dia.id.length); ordenPartes[nk] = [...new Set((ordenPartes[nk] || []).concat(ordenPartes[k]))]; delete ordenPartes[k];
    });
    // v250: y la posición de sus partes sin series (lo que ya hubiera en el destino para ese entreno se conserva)
    Object.keys(posPartes).filter(k => k.startsWith(dia.id + "|") && vale(k.slice(dia.id.length + 1))).forEach(k => {
      const nk = f + k.slice(dia.id.length); posPartes[nk] = { ...posPartes[k], ...(posPartes[nk] || {}) }; delete posPartes[k];
    });
  }
  guardarEspera(); guardarSesiones(); escribir("espera-nota-v1", esperaNota); escribir("espera-letra-v1", esperaLetra); escribir("espera-antes-v1", esperaAntes);
  persistir();
  irADia(f);
  avisoDeshacer((grupo === null ? "Entreno" : "«" + (grupo || "Entreno 1") + "»") + " movido al " + NOMBRES[(deIso(f).getDay() + 6) % 7].toLowerCase() + " " + fmt(deIso(f)), null);
  $("toastBtn").hidden = false;
  if (entradaDia) entradaDia.despues = instantaneaDia(claveDias, idsSeries);
  deshacerSug = () => {
    if (!entradaDia || !entradaDia.despues) return;
    if (historial[historial.length - 1] === pasoDia) { deshacerPaso(false); return; }   // sin cambios posteriores en el historial: el mismo paso, sin duplicarlo
    // Hay pasos posteriores: se revierte solo el traslado (delta) y se conservan esos cambios; la entrada ya no tiene sentido en el historial
    const sinH = sinHistorial; sinHistorial = true;
    try { aplicarDeltaDia(entradaDia); } finally { sinHistorial = sinH; }
    const i = pasoDia.indexOf(entradaDia); if (i >= 0) pasoDia.splice(i, 1);
    if (!pasoDia.length) { const h = historial.indexOf(pasoDia); if (h >= 0) historial.splice(h, 1); }
    persistir(); pintarTodo();
  };
}
// Juntar dos entrenos del mismo día en uno («Pecho + Pierna»): primero los del primero y detrás los del segundo.
// Partes con el mismo nombre se juntan; el mismo ejercicio en la misma parte queda como otra tarjeta (no se mezcla)
const esNombreCalentamiento = nombre => /calent|warm[\s-]*up/i.test(nombre || "");
function esSerieCalentamiento(s) {
  const nombre = nombreEj(s.ejercicio_id);
  return esNombreCalentamiento(s.seccion) || esNombreCalentamiento(nombre) ||
    (!!s.calentamiento && !/vuelta.*calma|cool[\s-]*down/i.test(nombre + " " + (s.seccion || "")));
}
function tieneCalentamiento(fecha, grupo) {
  return seriesDelDia(fecha).some(s => (s.grupo || "") === grupo && esSerieCalentamiento(s)) ||
    (partesVacias[fecha + "|" + grupo] || []).some(esNombreCalentamiento) ||
    (enEspera[fecha] || []).some(id => (esperaGrupo[fecha + "|" + id] || "") === grupo &&
      (esNombreCalentamiento(esperaParte[fecha + "|" + id]) || esNombreCalentamiento(nombreEj(ejDeClave(id))))) ||
    Object.entries(bloquesVacios).some(([k, b]) => k.startsWith(fecha + "|") && (b.g || "") === grupo && esNombreCalentamiento(b.p));
}
function fusionarEntrenos(dia, primero, segundo, nombre, separarCalentamientos) {
  nombre = (nombre || "").trim();
  if (!nombre || primero === segundo) return false;
  const fecha = dia.id, delDia = seriesDelDia(fecha), deUno = g => g === primero || g === segundo;
  const otros = new Set(delDia.map(s => s.grupo || "").concat(sesionesVacias[fecha] || []));
  Object.keys(partesVacias).filter(k => k.startsWith(fecha + "|")).forEach(k => otros.add(k.slice(fecha.length + 1)));
  (enEspera[fecha] || []).forEach(id => otros.add(esperaGrupo[fecha + "|" + id] || ""));
  Object.entries(bloquesVacios).filter(([k]) => k.startsWith(fecha + "|")).forEach(([, b]) => otros.add(b.g || ""));
  if (otros.has(nombre) && !deUno(nombre)) { avisoDeshacer("Ya hay otro entreno con ese nombre. Elige un nombre diferente."); return false; }
  const filas = [primero, segundo].flatMap(g => delDia.filter(s => (s.grupo || "") === g).sort((a, b) => n0(a.orden) - n0(b.orden)));
  const antes = filas.map(s => ["series", { ...s }]);
  const mapas = { partesVacias, esperaGrupo, esperaParte, esperaAntes, bloquesVacios, gruposPlegados, ordenPartes, posPartes };
  const copia = x => JSON.parse(JSON.stringify(x));
  const meta = Object.fromEntries(Object.entries(mapas).map(([n, m]) => [n, copia(Object.fromEntries(Object.entries(m).filter(([k]) => k.startsWith(fecha + "|"))))]));
  const sesionesAntes = copia(sesionesVacias[fecha] || []), ordenAntes = ordenGrupos[fecha] ? copia(ordenGrupos[fecha]) : null;
  const destinoParte = (g, sec, calentamiento = esNombreCalentamiento(sec)) => !calentamiento ? sec || "" :
    separarCalentamientos ? (sec || "Calentamiento") + " · " + (g || "Entreno 1") : "Calentamiento";
  const usadas = new Map(), copias = new Map(), bloques = new Map(), claves = new Map();
  const bloquesPrimero = new Set(filas.filter(s => (s.grupo || "") === primero && s.bloque_id).map(s => s.bloque_id));
  filas.forEach((s, orden) => {
    const g = s.grupo || "";
    const calentamiento = s.bloque_id ? esNombreCalentamiento(s.seccion) || filas.filter(x => (x.grupo || "") === g && x.bloque_id === s.bloque_id).every(esSerieCalentamiento) : esSerieCalentamiento(s);
    const sec = destinoParte(g, s.seccion || "", calentamiento);
    let extra = {};
    if (s.bloque_id) {
      const k = g + "\0" + s.bloque_id;
      if (!bloques.has(k)) bloques.set(k, g === segundo && bloquesPrimero.has(s.bloque_id) ? nuevoId() : s.bloque_id);
      extra.bloque_id = bloques.get(k);
    } else {
      const k = s.ejercicio_id + "\0" + sec, origen = g + "\0" + claveSerie(s);
      if (!usadas.has(k)) usadas.set(k, new Set());
      if (!copias.has(origen)) {
        let n = Math.max(1, n0(s.copia));
        while (usadas.get(k).has(n)) n++;
        usadas.get(k).add(n); copias.set(origen, n);
      }
      extra.copia = copias.get(origen);
    }
    const nueva = { ...s, ...extra, grupo: nombre, seccion: sec, orden: orden + 1 };
    claves.set(g + "\0" + claveSerie(s), claveSerie(nueva));
    cambiar("series", nueva, true);
  });
  // Reasignar la parte antes de cambiar el grupo de los ejercicios pendientes.
  (enEspera[fecha] || []).forEach(id => {
    const k = fecha + "|" + id, g = esperaGrupo[k] || "";
    if (!deUno(g)) return;
    const sec = esperaParte[k] || "";
    esperaParte[k] = destinoParte(g, sec, esNombreCalentamiento(sec) || esNombreCalentamiento(nombreEj(ejDeClave(id))));
    if (esperaAntes[k]) esperaAntes[k] = claves.get(g + "\0" + esperaAntes[k]) || esperaAntes[k];
    esperaGrupo[k] = nombre;
  });
  const partes = [...new Set([primero, segundo].flatMap(g => (partesVacias[fecha + "|" + g] || []).map(sec => destinoParte(g, sec))))];
  delete partesVacias[fecha + "|" + primero]; delete partesVacias[fecha + "|" + segundo];
  if (partes.length) partesVacias[fecha + "|" + nombre] = partes;
  sesionesVacias[fecha] = [...new Set((sesionesVacias[fecha] || []).filter(g => !deUno(g)).concat(nombre))];
  // v249: orden explícito: el entreno fusionado ocupa el sitio del primero que aparezca; sus partes siguen el orden de ambos entrenos
  {
    if (ordenGrupos[fecha]) ordenGrupos[fecha] = [...new Set(ordenGrupos[fecha].map(n => deUno(n) ? nombre : n))];
    const op = [primero, segundo].flatMap(g => (ordenPartes[fecha + "|" + g] || []).map(sec => destinoParte(g, sec)));
    delete ordenPartes[fecha + "|" + primero]; delete ordenPartes[fecha + "|" + segundo];
    if (op.length) ordenPartes[fecha + "|" + nombre] = [...new Set(op)];
    // v250: posiciones de partes sin series, con su nombre y su elemento ancla en el entreno fusionado; «al final» del primero pasa a
    // quedar delante del primer elemento del segundo (si lo tiene)
    const pp = {}, primeroDeSegundo = filas.find(s => (s.grupo || "") === segundo);
    [primero, segundo].forEach(g => Object.entries(posPartes[fecha + "|" + g] || {}).forEach(([sec, a]) => {
      const n = destinoParte(g, sec);
      if (Object.hasOwn(pp, n)) return;
      pp[n] = a ? claves.get(g + "\0" + a) || a : g === primero && primeroDeSegundo ? claves.get(segundo + "\0" + claveSerie(primeroDeSegundo)) || "" : "";
    }));
    delete posPartes[fecha + "|" + primero]; delete posPartes[fecha + "|" + segundo];
    if (Object.keys(pp).length) posPartes[fecha + "|" + nombre] = pp;
  }
  Object.entries(bloquesVacios).forEach(([k, b]) => {
    if (k.startsWith(fecha + "|") && deUno(b.g || "")) bloquesVacios[k] = { ...b, g: nombre, p: destinoParte(b.g || "", b.p || "") };
  });
  delete gruposPlegados[fecha + "|" + primero]; delete gruposPlegados[fecha + "|" + segundo];
  gruposPlegados[fecha + "|" + nombre] = 0;
  const guardar = () => { guardarEspera(); guardarSesiones(); guardarVacios(); escribir("espera-antes-v1", esperaAntes); escribir("grupos-plegados-v1", gruposPlegados); persistir(); };
  guardar(); pintarDia(dia);
  avisoDeshacer("Entrenos fusionados en «" + nombre + "» · Deshacer", antes);
  // Deshacer restaura también partes vacías y ejercicios pendientes de este día.
  deshacerSug = () => {
    antes.forEach(([t, s]) => cambiar(t, { ...s }, true));
    Object.entries(mapas).forEach(([n, m]) => {
      Object.keys(m).filter(k => k.startsWith(fecha + "|")).forEach(k => delete m[k]);
      Object.assign(m, copia(meta[n]));
    });
    if (sesionesAntes.length) sesionesVacias[fecha] = sesionesAntes; else delete sesionesVacias[fecha];
    if (ordenAntes) ordenGrupos[fecha] = ordenAntes; else delete ordenGrupos[fecha];
    guardar(); pintarDia(dia);
  };
  return true;
}
function gruposDelDia(fecha) {
  return [...new Set(seriesDelDia(fecha).map(s => s.grupo || "")
    .concat(sesionesVacias[fecha] || [])
    .concat((enEspera[fecha] || []).map(id => esperaGrupo[fecha + "|" + id] || ""))
    .concat(Object.entries(bloquesVacios).filter(([k]) => k.startsWith(fecha + "|")).map(([,b]) => b.g || "")))];
}
async function cambiarNombreEntreno(dia, grupo) {
  const fecha = dia.id, ctx = contextoSesion();
  const nombre = await pedirNombre("Nombre del entreno", grupo, "Solo cambia el nombre de este entrenamiento del día. Se conservan sus partes, series y progreso.");
  try { comprobarSesion(ctx); } catch { return; }
  if (!nombre || nombre === grupo) return;
  if (dia.id !== fecha) { setEstado("El entreno ha cambiado. Abre su menú de nuevo.", true); return; }
  renombrarEntreno(dia, grupo, nombre);
}
// v258: aplica el cambio de nombre (lo usan los diálogos de ⋯ del entreno y del día)
function renombrarEntreno(dia, grupo, nombre) {
  const fecha = dia.id;
  if (!nombre || nombre === grupo) return;
  if (!gruposDelDia(fecha).includes(grupo)) { setEstado("El entreno ha cambiado. Abre su menú de nuevo.", true); return; }
  if (gruposDelDia(fecha).some(g => g !== grupo && norm(g) === norm(nombre))) { setEstado("Ya hay un entreno con ese nombre en este día. Elige otro para mantenerlos separados.", true); return; }
  const partes = nombresPartes(fecha, grupo), viejo = fecha + "|" + grupo, nuevo = fecha + "|" + nombre;
  seriesDelDia(fecha).filter(s => (s.grupo || "") === grupo).forEach(s => cambiar("series", { ...s, grupo: nombre }, true));
  sesionesVacias[fecha] = (sesionesVacias[fecha] || []).map(g => g === grupo ? nombre : g);
  (enEspera[fecha] || []).forEach(id => { const k = fecha + "|" + id; if ((esperaGrupo[k] || "") === grupo) esperaGrupo[k] = nombre; });
  if (partesVacias[viejo]) { partesVacias[nuevo] = partesVacias[viejo]; delete partesVacias[viejo]; }
  if (ordenPartes[viejo]) { ordenPartes[nuevo] = ordenPartes[viejo]; delete ordenPartes[viejo]; }
  if (posPartes[viejo]) { posPartes[nuevo] = posPartes[viejo]; delete posPartes[viejo]; }   // v250
  if (ordenGrupos[fecha]) ordenGrupos[fecha] = ordenGrupos[fecha].map(g => g === grupo ? nombre : g);
  Object.entries(bloquesVacios).forEach(([k,b]) => { if (k.startsWith(fecha + "|") && (b.g || "") === grupo) b.g = nombre; });
  if (Object.hasOwn(gruposPlegados, viejo)) { gruposPlegados[nuevo] = gruposPlegados[viejo]; delete gruposPlegados[viejo]; }
  partes.forEach(p => {
    const a = "p|" + viejo + "|" + p, b = "p|" + nuevo + "|" + p;
    if (Object.hasOwn(gruposPlegados,a)) { gruposPlegados[b] = gruposPlegados[a]; delete gruposPlegados[a]; }
  });
  if (ent?.dia.id === fecha && ent.grupo === grupo) ent.grupo = nombre;
  guardarSesiones(); guardarVacios(); escribir("grupos-plegados-v1", gruposPlegados); persistir(); pintarDia(dia);
  setEstado("Entreno renombrado: " + nombre);
}
// v262: retirada la edición directa del nombre en la cabecera (editarNombreEnLinea, v258/v259): el nombre se cambia desde ⋯ → «Cambiar nombre»
async function cambiarNombreParte(dia, grupo, parte) {
  const fecha = dia.id, ctx = contextoSesion();
  const nombre = await pedirNombre("Nombre de la parte", parte, "Se conservarán todos los ejercicios y series de esta parte.");
  try { comprobarSesion(ctx); } catch { return; }
  if (!nombre || nombre === parte) return;
  if (dia.id !== fecha) { setEstado("El día ha cambiado. Abre la parte de nuevo.",true); return; }
  renombrarParte(dia, grupo, parte, nombre);
}
// v259: cambia el nombre de una parte conservando sus series, su orden, su plegado (también el de sus letras) y su posición respecto a
// los ejercicios sueltos. Lo usa cambiarNombreParte (⋯ de la parte → «Cambiar nombre»)
function renombrarParte(dia, grupo, parte, nombre) {
  const fecha = dia.id;
  nombre = (nombre || "").trim();
  if (!nombre || nombre === parte) return;
  const nombres = nombresPartes(fecha,grupo).concat((enEspera[fecha] || []).filter(id => (esperaGrupo[fecha+"|"+id] || "") === grupo).map(id => esperaParte[fecha+"|"+id] || ""));
  if (!nombres.includes(parte)) { setEstado("La parte ha cambiado. Abre su menú de nuevo.",true); return; }
  if (nombres.some(p => p !== parte && norm(p) === norm(nombre))) { setEstado("Ya existe esa parte en este entreno. Elige otro nombre.",true); return; }
  const k = fecha + "|" + grupo, eraVacia = (partesVacias[k] || []).includes(parte);
  seriesDelDia(fecha).filter(s => (s.grupo || "") === grupo && (s.seccion || "") === parte).forEach(s => cambiar("series",{ ...s,seccion:nombre },true));
  renombrarParteLocal(fecha,grupo,parte,nombre);
  // v259: una parte con series no pasa a la lista de partes vacías por cambiarle el nombre (renombrarParteLocal la añadía)
  if (!eraVacia && partesVacias[k]) { partesVacias[k] = partesVacias[k].filter(x => x !== nombre); if (!partesVacias[k].length) delete partesVacias[k]; }
  // v259: las anclas que apuntan a ejercicios de esta parte («ejercicio§parte») siguen apuntando a ellos con el nombre nuevo
  const cambiaClave = c => typeof c === "string" && c.endsWith("§" + parte) ? c.slice(0, -parte.length) + nombre : c;
  if (posPartes[k]) Object.keys(posPartes[k]).forEach(x => { posPartes[k][x] = cambiaClave(posPartes[k][x]); });
  Object.keys(esperaAntes).forEach(e => { if (e.startsWith(fecha + "|") && (esperaGrupo[e] || "") === grupo) esperaAntes[e] = cambiaClave(esperaAntes[e]); });
  escribir("espera-antes-v1", esperaAntes); guardarSesiones();
  const a = "p|"+fecha+"|"+grupo+"|"+parte, b = "p|"+fecha+"|"+grupo+"|"+nombre;
  if (Object.hasOwn(gruposPlegados,a)) { gruposPlegados[b]=gruposPlegados[a]; delete gruposPlegados[a]; }
  const la = "l|"+fecha+"|"+grupo+"|"+parte+"|";   // plegado de sus grupos de letras (A, B…)
  Object.keys(gruposPlegados).forEach(x => { if (x.startsWith(la)) { gruposPlegados["l|"+fecha+"|"+grupo+"|"+nombre+"|"+x.slice(la.length)] = gruposPlegados[x]; delete gruposPlegados[x]; } });
  escribir("grupos-plegados-v1",gruposPlegados); persistir(); pintarDia(dia);
  setEstado("Parte renombrada: " + nombre);
}

function menuGrupo(dia, grupo) {
  const series = seriesDelDia(dia.id).filter(s => (s.grupo || "") === grupo);
  const nGrupos = gruposDelDia(dia.id).length;   // v249: cuentan también los entrenos vacíos
  abrirMenu(grupo || "Entreno", resumenItems(itemsDe(series)), [
    // v262: el nombre vuelve a cambiarse desde este menú, con una acción deliberada (antes, v258/v259, tocando su texto en la cabecera).
    // «Ejercicios sueltos» (sin nombre, con otros entrenos con nombre en el día) no es un entreno: no se renombra
    (grupo || !gruposDelDia(dia.id).some(Boolean)) && { texto: "Cambiar nombre", accion: () => cambiarNombreEntreno(dia, grupo) },
    // v258: sin «▶ Iniciar solo este entrenamiento»: lo cubren la franja «▶ Empezar/Seguir este entrenamiento» (varios entrenos) y el
    // botón inferior del día (uno solo)
    { texto: "📅 Mover a otro día…", accion: () => elegirDiaDestino(lunesDe(deIso(dia.id)), "¿A qué día muevo «" + (grupo || "Entreno 1") + "»?", f => moverADia(dia, grupo, f)) },
    ...(() => { const otros = [...dia.bloquesEl.querySelectorAll(":scope > .grupo")].map(x => x.dataset.grupo || "").filter(x => x !== grupo);
      return otros.length ? [{ texto: "🔗 Fusionar con otro entreno del día…", accion: () => abrirMenu("¿Con qué entreno lo junto?", "«" + (grupo || "Entreno 1") + "» va primero y el otro detrás, en un solo entreno", otros.map(x => ({ texto: x || "Entreno 1", accion: async () => {
        const hayCal1 = tieneCalentamiento(dia.id, grupo);
        const hayCal2 = tieneCalentamiento(dia.id, x);
        const nombrar = async separar => {
          const n = await pedirNombre("Nombre del entreno fusionado", (grupo || "Entreno 1") + " + " + (x || "Entreno 1"), "Por ejemplo «Pecho + Pierna». Sus ejercicios, superseries y partes pasan a ser un solo entreno.");
          if (n) fusionarEntrenos(dia, grupo, x, n, separar);
        };
        if (hayCal1 && hayCal2) abrirMenu("¿Qué hacemos con los calentamientos?", "Puedes juntarlos en una sola sección o conservarlos separados dentro del entreno fusionado.", [
          { texto: "Unir los calentamientos", accion: () => nombrar(false) },
          { texto: "Mantenerlos separados", accion: () => nombrar(true) }
        ]);
        else nombrar(false);
      } }))) }] : []; })(),
    // v258: sin «Subir/Bajar sesión»: cada entreno lleva su asa ≡ en cuanto hay más de uno en el día (arrastre, o flechas ↑/↓ del
    // teclado con el asa enfocada). Si el día no se ve (no hay caja que arrastrar), se mantienen como alternativa
    nGrupos > 1 && !dia.bloquesEl.querySelector(":scope > .grupo .grupo-cab .asa") && { texto: "Subir sesión", accion: () => moverGrupo(dia.id, grupo, -1) },
    nGrupos > 1 && !dia.bloquesEl.querySelector(":scope > .grupo .grupo-cab .asa") && { texto: "Bajar sesión", accion: () => moverGrupo(dia.id, grupo, 1) },
    series.filter(s => !s.bloque_id).length > 1 && { texto: "Seleccionar series para agrupar en superserie", accion: () => empezarSelSeries(dia) },
    series.length && { texto: "Copiar entreno", accion: () => copiar(grupo || "Entreno 1", "", series, "entreno") },
    series.length && { texto: "Guardar en una lista de entrenos…", accion: () => guardarEnLista(grupo || "Entrenamiento", series) },
    { texto: "Añadir calentamiento guardado…", accion: () => elegirCalentamientoGuardado(dia, grupo) },   // v273
    { texto: "Guardar como plantilla…", accion: () => guardarPlantilla(grupo, series) },
    { texto: "Compartir con un amigo…", accion: () => compartir(grupo, itemsDe(series, true)) },
    { texto: "Quitar este entreno del día", peligro: true, confirmar: series.length ? "Pulsa otra vez: se borran " + plural(series.length, "serie", "series") : "Pulsa otra vez para quitarlo", accion: () => {
      registrarAntes("@dia", dia.id, instantaneaDia(dia.id, []));
      const entradaDia = pasoHist?.find(x => x.t === "@dia" && x.k === dia.id);
      series.forEach(s => cambiar("series", { ...s, borrado: true }, true));
      sesionesVacias[dia.id] = (sesionesVacias[dia.id] || []).filter(x => x !== grupo);
      if (!sesionesVacias[dia.id].length) delete sesionesVacias[dia.id];
      (enEspera[dia.id] || []).filter(id => (esperaGrupo[dia.id + "|" + id] || "") === grupo).forEach(id => { quitarEspera(dia.id, id); delete esperaGrupo[dia.id + "|" + id]; delete esperaParte[dia.id + "|" + id]; });
      // Sus partes vacías también (si no, el entreno seguía apareciendo vacío, «0/0»)
      delete partesVacias[dia.id + "|" + grupo];
      // v249: y su sitio en el orden explícito (los demás entrenos conservan el suyo)
      if (ordenGrupos[dia.id]) { const r = ordenGrupos[dia.id].filter(x => x !== grupo); if (r.length) ordenGrupos[dia.id] = r; else delete ordenGrupos[dia.id]; }
      delete ordenPartes[dia.id + "|" + grupo];
      delete posPartes[dia.id + "|" + grupo];   // v250
      guardarEspera(); guardarSesiones();
      if (entradaDia) entradaDia.despues = instantaneaDia(dia.id, []);
      persistir(); pintarDia(dia);
    } }
  ]);
}

// ---------- Compartir con amigos: un código (o enlace) que otro usuario añade a su calendario ----------
const URL_APP = "https://spider-test.github.io/fuerza-y-ritmo/" + (BETA ? "beta/" : "");
const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
// Los ejercicios viajan por nombre y tipo, porque cada usuario tiene los suyos.
// Las series conservan, solo al compartir desde un día, la marca _h (true = ya hecha, false = planificada): permite distinguir lo
// programado de lo realizado. La marca NUNCA se envía (filtrarCompartido la elimina) y no existe en plantillas ni mesociclos.
const paraCompartir = items => items.map(it => it.bloque
  ? { bloque: true, seccion: it.seccion || "", tramos: (it.tramos || []).map(t => ({ ejercicio: nombreEj(t.ejercicio_id), tipo: tipoDe(t.ejercicio_id), series: t.series })) }
  : { ejercicio: nombreEj(it.ejercicio_id), tipo: tipoDe(it.ejercicio_id), seccion: it.seccion || "", series: it.series });

// <<COMPARTIR-PURO (sin DOM ni red: se prueba aparte; no cambiar de sitio estas marcas)
// H3 · Qué viaja. Criterio (ver el informe de la corrección H1+H3+H4):
//  · Estructura (ejercicios, tipos, partes, nº de series, repeticiones, rangos, tiempos, distancias, descansos, indicadores): siempre.
//  · Carga en kg: solo si la serie estaba PLANIFICADA al compartir desde un día (_h === false). Las series ya hechas (_h === true) y las
//    de plantillas/mesociclos (sin _h: el modelo no distingue «kg programados» de «kg realizados») se excluyen salvo que se elija incluirlas.
//  · %RM y Bilbo son prescripciones relativas y viajan; los kg que llevan guardados salen del 1RM o del ciclo de quien comparte, así que se
//    quitan siempre (con % y kg juntos se podría deducir el 1RM).
//  · nota («Descripción»): texto libre; el modelo no permite saber si es una instrucción técnica o algo privado. Se excluye salvo que se elija.
//  · En series hechas, los resultados (repeticiones de «máx.», tiempo de «máx.», repeticiones dentro de un rango, tiempo de una distancia) se vacían.
//  · No viajan jamás: fecha, id, series hechas como historial, récords, 1RM, pulso, desnivel, ritmo, diario del día ni datos de la cuenta.
const OPCIONES_COMPARTIR = { notas: false, cargas: false };
const tipoCompartido = t => TIPOS[t] ? t : "fuerza";
const claveEjercicio = (nombre, tipo) => compacto(nombre) + "|" + tipoCompartido(tipo);
function nuevoEstCompartir() {
  return { series: 0, realizadas: 0, kgProgramados: 0, relativas: 0, kgPersonales: 0, kgRealizados: 0, kgSinVerificar: 0, resultadosOcultos: 0, notas: [], _notas: new Set(), _ejercicios: new Set() };
}
function filtrarSerieCompartida(v, tipo, op, est, donde) {
  const s = { ...v };
  delete s._h;
  const real = v._h === true, programada = v._h === false, kg = n0(v.peso);
  est.series++;
  if (real) est.realizadas++;
  if (v.bilbo || n0(v.pct) > 0) { est.relativas++; s.peso = 0; }
  else if (kg > 0) {
    if (programada) est.kgProgramados++;
    else if (op.cargas) est.kgPersonales++;
    else { s.peso = 0; if (real) est.kgRealizados++; else est.kgSinVerificar++; }
  }
  if (real && !op.cargas) {
    let oculto = false;
    if (v.max_reps && n0(s.reps)) { s.reps = 0; oculto = true; }
    if (v.max_tiempo && n0(s.tiempo)) { s.tiempo = 0; oculto = true; }
    if ((n0(v.rango_min) > 0 || n0(v.rango_max) > 0) && n0(s.reps)) { s.reps = 0; oculto = true; }
    if (n0(s.distancia) > 0 && n0(s.tiempo)) { s.tiempo = 0; oculto = true; }   // v262: también en fuerza con distancia (granjero): el tiempo de la distancia es un resultado
    if (oculto) est.resultadosOcultos++;
  }
  const nota = String(v.nota || "").trim();
  if (nota && !est._notas.has(donde + "\n" + nota)) { est._notas.add(donde + "\n" + nota); est.notas.push({ donde, texto: nota }); }
  s.nota = op.notas ? (v.nota || "") : "";
  return s;
}
function filtrarItemsCompartidos(items, op, est) {
  return (items || []).map(it => {
    if (it.bloque) {
      return { ...it, tramos: (it.tramos || []).map(t => { est._ejercicios.add(claveEjercicio(t.ejercicio, t.tipo)); return { ...t, series: (t.series || []).map(v => filtrarSerieCompartida(v, t.tipo, op, est, t.ejercicio)) }; }) };
    }
    est._ejercicios.add(claveEjercicio(it.ejercicio, it.tipo));
    return { ...it, series: (it.series || []).map(v => filtrarSerieCompartida(v, it.tipo, op, est, it.ejercicio)) };
  });
}
// items = lo que se compartiría tal cual ya en formato compartido (con _h si viene de un día). No modifica la entrada.
function filtrarCompartido(items, op) {
  const o = { ...OPCIONES_COMPARTIR, ...op }, est = nuevoEstCompartir(), x = items[0];
  let salida;
  if (x && x.paquete) salida = [{ ...x, plantillas: x.plantillas.map(p => ({ ...p, items: filtrarItemsCompartidos(p.items, o, est) })) }];
  else if (x && x.mesociclo) {
    const mm = { ...x.mesociclo }, nm = String(mm.notas || "").trim();
    if (nm) { est._notas.add("Notas del mesociclo\n" + nm); est.notas.push({ donde: "Notas del mesociclo", texto: nm }); }
    if (!o.notas) mm.notas = "";
    salida = [{ ...x, mesociclo: mm, plantillas: x.plantillas.map(p => ({ ...p, items: filtrarItemsCompartidos(p.items, o, est) })) }];
  } else salida = filtrarItemsCompartidos(items, o, est);
  est.ejercicios = est._ejercicios.size;
  delete est._notas; delete est._ejercicios;
  return { items: salida, est };
}
// H4 · Qué ejercicios existen ya en el catálogo (catalogo = [{id, nombre, tipo}]). Cada ejercicio distinto se analiza una sola vez.
//  existe = mismo nombre y mismo tipo · otro_tipo = mismo nombre pero otro tipo (hay que decidir) · falta = no hay ninguno con ese nombre
function analizarEjerciciosCompartidos(lista, catalogo) {
  const vistos = new Map();
  lista.forEach(([nombre, tipo]) => {
    const t = tipoCompartido(tipo), k = claveEjercicio(nombre, t);
    if (vistos.has(k)) return;
    const mismos = catalogo.filter(e => compacto(e.nombre) === compacto(nombre)), exacto = mismos.find(e => e.tipo === t);
    vistos.set(k, { clave: k, nombre: String(nombre || "").trim(), tipo: t, estado: exacto ? "existe" : mismos.length ? "otro_tipo" : "falta", id: exacto ? exacto.id : "", candidatos: mismos.filter(e => e.tipo !== t) });
  });
  return [...vistos.values()];
}
// Decisión de la importación a partir de las elecciones del usuario: {clave: {accion:"vincular", id} | {accion:"crear"} | null}.
// Nunca se crea nada sin elección explícita ni sin permiso de catálogo (la RLS de Supabase sigue siendo la autoridad real).
function planificarImportacion(analisis, elecciones, puedeCrear, idsCatalogo) {
  const mapa = new Map(), crear = [];
  for (const a of analisis) {
    if (a.estado === "existe") { mapa.set(a.clave, a.id); continue; }
    const e = elecciones[a.clave];
    if (!e) return { ok: false, mensaje: "Elige qué hacer con «" + a.nombre + "»." };
    if (e.accion === "crear") {
      if (!puedeCrear) return { ok: false, mensaje: "Tu cuenta no puede crear ejercicios: vincula «" + a.nombre + "» a uno existente." };
      crear.push(a);
    } else if (e.accion === "vincular" && idsCatalogo.has(e.id)) mapa.set(a.clave, e.id);
    else return { ok: false, mensaje: "Elige un ejercicio existente para «" + a.nombre + "»." };
  }
  return { ok: true, mapa, crear };
}
const idCompartido = (mapa, nombre, tipo) => {
  const id = mapa && mapa.get(claveEjercicio(nombre, tipo));
  if (!id) throw new Error("Ejercicio sin resolver: " + nombre);   // jamás se crea un ejercicio por su cuenta al importar
  return id;
};
const desdeCompartido = (items, mapa) => items.map(it => it.bloque
  ? { bloque: true, seccion: it.seccion || "", tramos: it.tramos.map(t => ({ ejercicio_id: idCompartido(mapa, t.ejercicio, t.tipo), series: t.series })) }
  : { ejercicio_id: idCompartido(mapa, it.ejercicio, it.tipo), seccion: it.seccion || "", series: it.series });
// COMPARTIR-PURO>>

// Solo lo usa la importación de carreras (Rodaje, Calentamiento…), ajena a compartir entre amigos: comportamiento sin cambios.
function idPorNombre(nombre, tipo) {
  const e = vivos("ejercicios").find(x => compacto(x.nombre) === compacto(nombre));
  return e ? e.id : crearEjercicio(nombre, tipo);
}
const catalogoActual = () => vivos("ejercicios").map(e => ({ id: e.id, nombre: e.nombre, tipo: tipoCompartido(e.tipo) }));
const itemsDeLista = c => c.items[0] && (c.items[0].paquete || c.items[0].mesociclo) ? c.items[0].plantillas : [{ items: c.items }];
// Ventana de importación: muestra qué ejercicios existen y cuáles no, y NO escribe nada hasta que el usuario confirma.
// Devuelve (Promise) un Map clave→id de ejercicio o null si se cancela. Solo crea ejercicios si el usuario puede y lo confirma.
function resolverEjerciciosCompartidos(lista) {
  return new Promise(resolver => {
    if (lista.some(([n]) => !String(n || "").trim())) { setEstado("El contenido compartido tiene ejercicios sin nombre. No se ha guardado nada.", true); resolver(null); return; }
    const cat = catalogoActual(), idsCatalogo = new Set(cat.map(e => e.id)), puedeCrear = puedeCrearEjercicios();
    const analisis = analizarEjerciciosCompartidos(lista, cat), pend = analisis.filter(a => a.estado !== "existe");
    if (!pend.length) { resolver(planificarImportacion(analisis, {}, puedeCrear, idsCatalogo).mapa); return; }   // todos existen: solo se vinculan
    const elec = {}, selects = {};
    pend.forEach(a => { elec[a.clave] = a.estado === "otro_tipo" ? { accion: "vincular", id: a.candidatos[0].id } : puedeCrear ? { accion: "crear" } : null; });
    const caja = document.createElement("div");
    const aviso = document.createElement("p"); aviso.className = "menu-det nota"; aviso.setAttribute("role", "alert");
    const refrescar = () => {
      const n = pend.filter(a => elec[a.clave] && elec[a.clave].accion === "crear").length;
      const b = $("menuOpciones").firstElementChild;
      if (b) b.textContent = n ? "Crear " + n + (n === 1 ? " ejercicio" : " ejercicios") + " en el catálogo común y continuar" : "Continuar";
    };
    pend.forEach(a => {
      const fila = document.createElement("div"); fila.className = "comp-fila";
      const t = document.createElement("p"); t.className = "comp-et";
      t.textContent = "«" + a.nombre + "» · " + TIPOS[a.tipo].nombre + " · " + (a.estado === "otro_tipo" ? "existe con otro tipo" : "no está en el catálogo");
      const sel = document.createElement("select"); sel.setAttribute("aria-label", "¿Qué hago con " + a.nombre + "?");
      const opcion = (v, txt, padre) => { const o = document.createElement("option"); o.value = v; o.textContent = txt; (padre || sel).appendChild(o); return o; };
      if (puedeCrear) opcion("crear", "Crear «" + a.nombre + "» en el catálogo común");
      else { const o = opcion("", "Elige un ejercicio existente…"); o.disabled = true; }
      const grupo = (titulo, lista2) => { if (!lista2.length) return; const g = document.createElement("optgroup"); g.label = titulo; lista2.forEach(e => opcion("id:" + e.id, e.nombre + (e.tipo !== a.tipo ? " (" + TIPOS[e.tipo].nombre + ")" : ""), g)); sel.appendChild(g); };
      const cand = new Set(a.candidatos.map(e => e.id)), orden = (x, y) => x.nombre.localeCompare(y.nombre, "es");
      grupo("Mismo nombre, otro tipo", a.candidatos);
      grupo("Vincular a un ejercicio de tipo " + TIPOS[a.tipo].nombre, cat.filter(e => e.tipo === a.tipo && !cand.has(e.id)).sort(orden));
      grupo("Vincular a un ejercicio de otro tipo", cat.filter(e => e.tipo !== a.tipo && !cand.has(e.id)).sort(orden));
      sel.value = elec[a.clave] ? (elec[a.clave].accion === "crear" ? "crear" : "id:" + elec[a.clave].id) : "";
      sel.addEventListener("change", () => { elec[a.clave] = sel.value === "crear" ? { accion: "crear" } : sel.value ? { accion: "vincular", id: sel.value.slice(3) } : null; aviso.textContent = ""; refrescar(); });
      selects[a.clave] = sel; fila.append(t, sel); caja.appendChild(fila);
    });
    caja.appendChild(aviso);
    let hecho = false;
    // El «close» del menú anterior (el que acaba de lanzar esta acción) llega después de abrir este: se ignora mientras el menú siga abierto
    const alCerrar = () => { if ($("menu").open) return; $("menu").removeEventListener("close", alCerrar); if (!hecho) { hecho = true; resolver(null); } };
    $("menu").addEventListener("close", alCerrar);
    abrirMenu("Ejercicios de este entreno",
      (pend.length === 1 ? "1 ejercicio no coincide" : pend.length + " ejercicios no coinciden") + " con tu catálogo. " +
      (puedeCrear ? "Puedes crearlos en el catálogo común (lo verán todos los usuarios aprobados) o vincularlos a otros que ya existan. No se crea nada hasta que pulses el botón." : "Tu cuenta no puede crear ejercicios: vincula cada uno a uno existente o cancela. No se añade nada hasta entonces."),
      [{ texto: "Continuar", mantener: true, accion: () => {
        const plan = planificarImportacion(analisis, elec, puedeCrear, idsCatalogo);
        if (!plan.ok) { aviso.textContent = plan.mensaje; return; }
        hecho = true; $("menu").close();
        try {
          const mapa = plan.mapa;
          plan.crear.forEach(a => mapa.set(a.clave, crearEjercicio(a.nombre, a.tipo)));   // crearEjercicio evita duplicados y comprueba el permiso
          resolver(mapa);
        } catch (e) { setEstado("No se ha podido completar la importación. Revisa los ejercicios e inténtalo de nuevo.", true); resolver(null); }
      } }, { texto: "Cancelar (no se añade nada)", accion: () => { if (!hecho) { hecho = true; resolver(null); } } }], caja);   // explícito: no depende del evento «close»
    refrescar();
  });
}
// Resumen de lo que ya existe y lo que no, para la vista previa de lo que se recibe (no escribe nada)
function resumenCatalogoCompartido(c) {
  const an = analizarEjerciciosCompartidos(ejerciciosDeItemsCompartidos(itemsDeLista(c)), catalogoActual()), faltan = an.filter(a => a.estado !== "existe");
  const caja = document.createElement("div"); caja.className = "comp-resumen";
  const p = document.createElement("p"); p.className = "menu-det"; p.style.padding = "0 0 4px";
  p.textContent = "Ejercicios: " + (an.length - faltan.length) + " ya están en tu catálogo" + (faltan.length ? " · " + faltan.length + " no encontrados" : "") + ".";
  caja.appendChild(p);
  if (faltan.length) {
    const ul = document.createElement("ul"); ul.className = "vp-lista";
    faltan.forEach(a => { const li = document.createElement("li"); li.textContent = a.nombre + " (" + TIPOS[a.tipo].nombre + (a.estado === "otro_tipo" ? ", existe con otro tipo" : "") + ")"; ul.appendChild(li); });
    const q = document.createElement("p"); q.className = "menu-det nota"; q.style.padding = "0 0 4px";
    q.textContent = puedeCrearEjercicios() ? "Al añadirlo podrás crearlos en el catálogo común o vincularlos a otros existentes; antes te lo pregunto." : "Tu cuenta no puede crear ejercicios: al añadirlo tendrás que vincularlos a otros existentes.";
    caja.append(ul, q);
  }
  return caja;
}
function copiarTexto(t, que) {
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => avisoDeshacer("📋 " + (que || "Copiado") + ": " + t, null), () => avisoDeshacer((que || "Copia esto") + ": " + t, null));
}
const DIAS_CADUCIDAD = [[7, "7 días"], [30, "30 días (recomendado)"], [90, "90 días"], [180, "180 días"]];
const fechaLarga = d => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
function mensajeErrorCompartir(texto, codigo) {
  if (/compartido_limite_diario/.test(texto)) return "Has creado demasiados códigos en 24 horas (máximo 30). Revoca los que ya no uses en «Mis enlaces compartidos» o inténtalo más tarde.";
  if (/compartido_limite_activos/.test(texto)) return "Tienes demasiados enlaces activos (máximo 100). Revoca alguno en «Mis enlaces compartidos».";
  if (/compartido_contenido_invalido/.test(texto)) return "El contenido es demasiado grande o no es válido (máximo 1 MB y 5000 elementos). Comparte menos cosas a la vez.";
  if (/compartido_nombre_largo/.test(texto)) return "El nombre es demasiado largo (máximo 200 caracteres).";
  if (/compartido_caducidad_invalida/.test(texto)) return "La caducidad elegida no es válida. Revisa la fecha y la hora de tu dispositivo.";
  if (codigo === "PGRST204" || /caduca/.test(texto)) return "El servidor aún no admite caducidad de enlaces (falta aplicar la migración de seguridad de la beta). No se ha creado ningún código.";
  if (/42501|row-level security|permission/.test(texto + " " + codigo)) return "Tu cuenta no tiene permiso para compartir.";
  return "No se ha podido compartir. Inténtalo de nuevo.";
}
// El código se guarda con caducidad (la comprueba el servidor al abrirlo). Fallo = no se crea nada y se explica por qué.
async function crearCodigoCompartido(nombre, items, dias) {
  const cuerpo = JSON.stringify(items);
  if (cuerpo.length > 850000) return { ok: false, mensaje: mensajeErrorCompartir("compartido_contenido_invalido", "") };
  const caduca = new Date(Date.now() + dias * 86400000).toISOString();
  for (let intento = 0; intento < 3; intento++) {
    const codigo = nuevoCodigo();
    let r;
    try {
      r = await api("/rest/v1/compartidos", { method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ codigo, user_id: sesion.user_id, autor: "", nombre, caduca, items }) });
    } catch { return { ok: false, mensaje: "No se ha podido compartir. Necesitas conexión." }; }
    if (r.ok) return { ok: true, codigo, caduca };
    const e = await r.json().catch(() => ({})), texto = [e.message, e.details, e.hint].filter(Boolean).join(" ");
    if (e.code === "23505") continue;   // código repetido (casi imposible): se genera otro
    return { ok: false, mensaje: mensajeErrorCompartir(texto, e.code || "") };
  }
  return { ok: false, mensaje: "No se ha podido generar un código libre. Inténtalo de nuevo." };
}
function mostrarCodigoCompartido(nombre, codigo, caduca) {
  const enlace = URL_APP + "#c=" + codigo;
  const caja = document.createElement("div");
  caja.className = "codigo-comp";
  caja.innerHTML = '<span class="cc-et">Código</span><span class="cc-cod"></span><button type="button" class="anadir">Copiar código</button>';
  caja.querySelector(".cc-cod").textContent = codigo;
  caja.querySelector("button").addEventListener("click", () => copiarTexto(codigo, "Código copiado"));
  abrirMenu("Compartir «" + nombre + "»", "Tu amigo puede abrir el enlace o pegar el código en Entrenos → Crear o importar → Añadir algo compartido (también en otra cuenta tuya). Caduca el " + fechaLarga(caduca) + "; puedes revocarlo antes en Entrenos → Crear o importar → Añadir algo compartido → «Mis enlaces compartidos».", [
    { texto: "Copiar enlace", mantener: true, accion: () => copiarTexto(enlace, "Enlace copiado") },
    navigator.share && { texto: "Enviar…", mantener: true, accion: () => navigator.share({ title: nombre, text: "Entrenamiento «" + nombre + "» para Fuerza y Ritmo. Código: " + codigo, url: enlace }).catch(() => {}) },
    { texto: "Ver mis enlaces compartidos", accion: () => abrirMisCompartidos() }
  ], caja);
}
// H3 · Antes de generar nada se ve exactamente qué recibirá el destinatario y se decide qué más incluir
function compartir(nombre, items, crudo) {
  const bruto = crudo ? items : paraCompartir(items);
  const base = filtrarCompartido(bruto, { notas: false, cargas: false }).est;
  const sel = { notas: false, cargas: false, dias: 30, nombre: nombre || "Entrenamiento" };
  const caja = document.createElement("div");
  caja.className = "comp-previa";
  const fila = (etiqueta, control) => { const l = document.createElement("label"); l.className = "comp-campo"; const s = document.createElement("span"); s.textContent = etiqueta; l.append(s, control); return l; };
  const inpNombre = document.createElement("input"); inpNombre.type = "text"; inpNombre.maxLength = 120; inpNombre.value = sel.nombre;
  inpNombre.addEventListener("input", () => { sel.nombre = inpNombre.value; });
  const selDias = document.createElement("select");
  DIAS_CADUCIDAD.forEach(([d, t]) => { const o = document.createElement("option"); o.value = d; o.textContent = t; selDias.appendChild(o); });
  selDias.value = "30";
  selDias.addEventListener("change", () => { sel.dias = +selDias.value; });
  caja.append(fila("Nombre que verá tu amigo", inpNombre), fila("El código caduca a los", selDias));
  const casilla = (clave, texto, detalle) => {
    const l = document.createElement("label"); l.className = "comp-check";
    const c = document.createElement("input"); c.type = "checkbox"; c.checked = false;
    c.addEventListener("change", () => { sel[clave] = c.checked; pintar(); });
    const s = document.createElement("span"); s.textContent = texto;
    const d = document.createElement("small"); d.textContent = detalle;
    const t = document.createElement("span"); t.className = "comp-check-t"; t.append(s, d);
    l.append(c, t); return l;
  };
  const kgFuera = base.kgRealizados + base.kgSinVerificar;
  if (kgFuera + base.resultadosOcultos > 0) caja.appendChild(casilla("cargas", "Incluir mis cargas en kg y marcas reales",
    "Solo si quieres que tu amigo vea " + (kgFuera ? kgFuera + (kgFuera === 1 ? " carga" : " cargas") + " en kg" : "") + (kgFuera && base.resultadosOcultos ? " y " : "") + (base.resultadosOcultos ? base.resultadosOcultos + (base.resultadosOcultos === 1 ? " resultado" : " resultados") + " de series hechas" : "") + ". Por defecto no se envían."));
  if (base.notas.length) caja.appendChild(casilla("notas", "Incluir las " + base.notas.length + (base.notas.length === 1 ? " nota libre" : " notas libres"),
    "No puedo saber si son instrucciones técnicas o algo personal, así que no se envían salvo que lo marques. Léelas abajo."));
  const resultado = document.createElement("div");
  caja.appendChild(resultado);
  const linea = (ul, texto) => { const li = document.createElement("li"); li.textContent = texto; ul.appendChild(li); };
  function pintar() {
    const { items: salida, est } = filtrarCompartido(bruto, sel);
    resultado.textContent = "";
    const h = document.createElement("p"); h.className = "bc-t"; h.textContent = "Esto es lo que recibirá tu amigo"; resultado.appendChild(h);
    if (base.kgSinVerificar) {   // plantillas y mesociclos: el modelo no dice si un kg era programado o ya realizado
      const av = document.createElement("p"); av.className = "comp-aviso"; av.setAttribute("role", "note");
      av.textContent = sel.cargas
        ? "Atención: se envían " + base.kgSinVerificar + (base.kgSinVerificar === 1 ? " carga" : " cargas") + " en kg de plantillas o mesociclos sin poder confirmar si eran programadas o ya realizadas."
        : "Atención: se omiten " + base.kgSinVerificar + (base.kgSinVerificar === 1 ? " carga" : " cargas") + " en kg de plantillas o mesociclos porque no se puede determinar si eran programadas o ya realizadas. Tu amigo recibirá los ejercicios sin esos kg. Para enviarlas, marca «Incluir mis cargas en kg y marcas reales».";
      resultado.appendChild(av);
    }
    const ul = document.createElement("ul"); ul.className = "vp-lista";
    linea(ul, "Estructura: " + est.ejercicios + (est.ejercicios === 1 ? " ejercicio" : " ejercicios") + " · " + est.series + (est.series === 1 ? " serie" : " series") + " (nombres, partes, repeticiones, tiempos, distancias y descansos).");
    if (est.kgProgramados) linea(ul, "Cargas programadas: " + est.kgProgramados + (est.kgProgramados === 1 ? " serie con kg" : " series con kg") + " planificados.");
    if (est.relativas) linea(ul, "Series con % del 1RM o Bilbo: " + est.relativas + ". Viaja el %; los kg los calcula cada persona con su propio 1RM o ciclo.");
    if (est.kgPersonales) linea(ul, "Has elegido incluir " + est.kgPersonales + (est.kgPersonales === 1 ? " carga real" : " cargas reales") + " en kg.");
    if (est.kgRealizados) linea(ul, "No se envían " + est.kgRealizados + (est.kgRealizados === 1 ? " carga" : " cargas") + " en kg de series que ya hiciste.");
    if (est.kgSinVerificar) linea(ul, "No se envían " + est.kgSinVerificar + (est.kgSinVerificar === 1 ? " carga" : " cargas") + " en kg de plantillas o mesociclos: no consta si eran programadas o ya realizadas.");
    if (!sel.cargas && est.resultadosOcultos) linea(ul, "Se vacían los resultados de " + est.resultadosOcultos + (est.resultadosOcultos === 1 ? " serie hecha" : " series hechas") + " (repeticiones o tiempos conseguidos).");
    linea(ul, "Nunca se envía: historial de entrenos, récords, 1RM, pulso, desnivel, ritmo, el diario del día ni datos de tu cuenta.");
    resultado.appendChild(ul);
    if (est.notas.length) {
      const hn = document.createElement("p"); hn.className = "bc-t"; hn.textContent = sel.notas ? "Notas que se enviarán" : "Notas que NO se enviarán"; resultado.appendChild(hn);
      const un = document.createElement("ul"); un.className = "vp-lista";
      est.notas.forEach(n => linea(un, n.donde + ": «" + n.texto + "»"));
      resultado.appendChild(un);
    }
    const x = salida[0];
    resultado.appendChild(x && x.mesociclo ? vistaMesoCompartido(x)
      : x && x.paquete ? (() => { const d = document.createElement("div"); x.plantillas.forEach(p => d.appendChild(desplegableItems(p.nombre, p.items))); return d; })()
      : desplegableItems("Ejercicios", salida, false));
  }
  pintar();
  const aviso = document.createElement("p"); aviso.className = "menu-det nota"; aviso.setAttribute("role", "alert"); aviso.style.padding = "4px 0 0";
  caja.appendChild(aviso);
  let enviando = false;
  abrirMenu("Compartir «" + (nombre || "Entrenamiento") + "»", "Revisa qué se envía antes de crear el código. Tus datos originales no se modifican.", [
    { texto: "Crear código y enlace", mantener: true, accion: async () => {
      if (enviando) return;
      enviando = true; aviso.textContent = "Creando…";
      const { items: salida } = filtrarCompartido(bruto, sel), nom = (sel.nombre || "").trim().slice(0, 120) || "Entrenamiento";
      const res = await crearCodigoCompartido(nom, salida, sel.dias);
      enviando = false;
      if (!res.ok) { aviso.textContent = res.mensaje; return; }
      mostrarCodigoCompartido(nom, res.codigo, res.caduca);
    } },
    { texto: "Cancelar", accion: () => {} }
  ], caja);
}
// H1 · Consultar y revocar los enlaces propios (sin sección nueva: se abre desde Entrenos → Crear o importar → Añadir algo compartido)
const etiquetaEnlace = f => (f.nombre || "Sin nombre") + " · " + (f.estado === "revocado" ? "revocado" : f.estado === "caducado" ? "caducado" : f.caduca ? "activo hasta " + fechaLarga(f.caduca) : "activo, sin caducidad (anterior)");
async function abrirMisCompartidos(verRevocados = false) {
  let filas;
  try {
    const r = await api("/rest/v1/rpc/mis_compartidos", { method: "POST", body: "{}" });
    if (!r.ok) throw new Error();
    filas = await r.json();
    if (!Array.isArray(filas)) throw new Error();
  } catch { setEstado("No se han podido cargar tus enlaces. Necesitas conexión y que la beta tenga aplicada la migración de seguridad.", true); return; }
  const orden = { activo: 0, caducado: 1, revocado: 2 };
  filas.sort((a, b) => (orden[a.estado] - orden[b.estado]) || (new Date(b.creado) - new Date(a.creado)));
  // v263: «Quitar de la lista» solo se ofrece si el servidor lo admite (migración P7: mis_compartidos devuelve la columna «retirable»)
  const revocados = filas.filter(f => f.estado === "revocado");
  const retirables = revocados.filter(f => f.retirable === true);
  const visibles = verRevocados ? revocados : filas.filter(f => f.estado !== "revocado");
  const volver = () => abrirMisCompartidos(verRevocados);
  const opciones = visibles.map(f => ({ texto: etiquetaEnlace(f), accion: () => detalleEnlace(f, volver) }));
  if (verRevocados) {
    if (retirables.length) opciones.push({ texto: "Quitar de la lista los enlaces revocados (" + retirables.length + ")…", accion: () => retirarEnlacesRevocados(null, retirables.length, volver) });
    opciones.push({ texto: "Volver a la lista principal", accion: () => abrirMisCompartidos() });
  } else {
    if (revocados.length) opciones.push({ texto: "Ver revocados (" + revocados.length + ")", accion: () => abrirMisCompartidos(true) });
    if (!opciones.length) opciones.push({ texto: "Cerrar", accion: () => {} });
  }
  abrirMenu(verRevocados ? "Enlaces revocados" : "Mis enlaces compartidos",
    verRevocados ? (revocados.length ? "Estos enlaces siguen revocados. Quitarlos de la lista no afecta a los entrenamientos ni a las copias guardadas." : "No hay enlaces revocados en la lista.")
      : filas.length ? "Toca un enlace activo o caducado para ver sus detalles. Los revocados están agrupados aparte." : "Todavía no has compartido nada.", opciones);
}
// v263: quita de «Mis enlaces compartidos» enlaces YA revocados (uno, si se da el código; o todos). El servidor solo marca el registro como
// retirado (no borra filas): el enlace sigue revocado y su código no se puede reutilizar; el entrenamiento original y lo que otros ya
// importaron no se tocan. Solo actúa sobre enlaces revocados y propios (lo impone la función del servidor, no este cliente).
async function retirarEnlacesRevocados(codigo, cuantos, volver = () => abrirMisCompartidos()) {
  const uno = codigo !== null;
  if (!await confirmar(uno ? "¿Quitar este enlace de la lista?" : "¿Quitar de la lista " + cuantos + (cuantos === 1 ? " enlace revocado?" : " enlaces revocados?"),
      "Solo desaparece de esta lista. El enlace seguirá revocado (nadie podrá abrirlo), y no se borra ningún entrenamiento ni lo que otras personas ya hayan guardado en su cuenta. Los enlaces activos y caducados no se tocan.", "Quitar de la lista")) return;
  let n = -1;
  try {
    const r = await api("/rest/v1/rpc/retirar_compartidos_revocados", { method: "POST", body: JSON.stringify(uno ? { p_codigo: codigo } : {}) });
    if (r.ok) { const v = await r.json(); n = Number.isInteger(v) ? v : -1; }
  } catch { setEstado("Necesitas conexión para quitar enlaces de la lista.", true); return; }
  setEstado(n > 0 ? (n === 1 ? "Enlace quitado de la lista" : n + " enlaces quitados de la lista") : n === 0 ? "No había nada que quitar (ya estaba fuera de la lista o no es revocado)." : "No se ha podido quitar de la lista. Inténtalo de nuevo.", n < 0);
  volver();
}
function detalleEnlace(f, volver = () => abrirMisCompartidos()) {
  const enlace = URL_APP + "#c=" + f.codigo, activo = f.estado === "activo";
  abrirMenu("«" + (f.nombre || "Sin nombre") + "»", "Código " + f.codigo + " · " + (f.tipo === "mesociclo" ? "mesociclo" : f.tipo === "paquete" ? "varias plantillas" : "entreno") + " · creado el " + fechaLarga(f.creado) + " · " +
    (f.estado === "revocado" ? "revocado el " + fechaLarga(f.revocado) : f.estado === "caducado" ? "caducó el " + fechaLarga(f.caduca) : f.caduca ? "caduca el " + fechaLarga(f.caduca) : "sin caducidad (creado antes de que existiera la caducidad)"), [
    activo && { texto: "Copiar código", mantener: true, accion: () => copiarTexto(f.codigo, "Código copiado") },
    activo && { texto: "Copiar enlace", mantener: true, accion: () => copiarTexto(enlace, "Enlace copiado") },
    f.estado !== "revocado" && { texto: "Revocar este enlace…", accion: async () => {
      if (!await confirmar("¿Revocar «" + (f.nombre || "Sin nombre") + "»?", "Quien tenga este código ya no podrá abrirlo. No se puede deshacer.", "Revocar")) return;
      let ok = false;
      try { const r = await api("/rest/v1/rpc/revocar_compartido", { method: "POST", body: JSON.stringify({ p_codigo: f.codigo }) }); ok = r.ok && (await r.json()) === true; } catch { setEstado("Necesitas conexión para revocar.", true); return; }
      setEstado(ok ? "Enlace revocado" : "No se ha podido revocar (ya estaba revocado o no es tuyo).", !ok);
      abrirMisCompartidos();
    } },
    f.estado === "revocado" && f.retirable === true && { texto: "Quitar de la lista…", accion: () => retirarEnlacesRevocados(f.codigo, 1, volver) },
    { texto: "Volver a la lista", accion: volver }
  ]);
}
function compartidoValido(c) {
  const objeto = x => x && typeof x === "object" && !Array.isArray(x);
  const texto = x => x == null || typeof x === "string";
  let total = 0;
  const serie = x => objeto(x) && texto(x.nota) && ++total <= 20000;
  const ejercicio = x => objeto(x) && typeof x.ejercicio === "string" && texto(x.tipo) && Array.isArray(x.series) && x.series.every(serie);
  const items = xs => Array.isArray(xs) && xs.length <= 5000 && xs.every(x => objeto(x) && texto(x.seccion) && (x.bloque ? Array.isArray(x.tramos) && x.tramos.length <= 5000 && x.tramos.every(ejercicio) : ejercicio(x)));
  const plantillas = ps => Array.isArray(ps) && ps.length <= 5000 && ps.every(p => objeto(p) && typeof p.nombre === "string" && items(p.items));
  if (!objeto(c) || typeof c.nombre !== "string" || !Array.isArray(c.items) || c.items.length > 5000) return false;
  const x = c.items[0];
  if (x?.paquete || x?.mesociclo) {
    if (c.items.length !== 1 || !plantillas(x.plantillas)) return false;
    if (x.mesociclo) {
      const m = x.mesociclo;
      if (!objeto(m) || !objeto(m.dias) || !texto(m.notas)) return false;
      const dia = ids => Array.isArray(ids) && ids.length <= 5000 && ids.every(i => Number.isInteger(i) && i >= 0 && i < x.plantillas.length);
      const semana = d => objeto(d) && Object.keys(d).filter(k => /^\d$/.test(k)).every(k => dia(d[k]));
      if (!semana(m.dias) || !Object.keys(m.dias).filter(k => /^s\d+$/.test(k)).every(k => semana(m.dias[k]))) return false;
    }
    return true;
  }
  return items(c.items);
}

const MENSAJES_ESTADO_COMPARTIDO = {
  caducado: "Este código ha caducado. Pide a tu amigo que lo comparta de nuevo.",
  revocado: "El autor ha revocado este enlace. Pídele que vuelva a compartir el entreno.",
  no_encontrado: "No hay nada compartido con ese código.",
  formato_invalido: "Ese código no es válido: son 8 letras y números.",
  demasiados_intentos: "Demasiados intentos fallidos seguidos. Espera unos minutos antes de volver a probar.",
  no_autorizado: "Tu cuenta aún no puede abrir contenido compartido."
};
const TITULOS_ESTADO_COMPARTIDO = {
  caducado: "Enlace caducado", revocado: "Enlace revocado", no_encontrado: "Código no encontrado",
  formato_invalido: "Código no válido", demasiados_intentos: "Demasiados intentos", no_autorizado: "Cuenta sin acceso"
};
// Importar: primero solo se VE (con el estado de sus ejercicios). Al añadir, se analizan los ejercicios, se pide confirmación si falta alguno
// y solo entonces se escribe algo. Todo lo que se guarda es una copia tuya; el contenido original no se modifica.
async function abrirCompartido(texto) {
  const m = (texto || "").toUpperCase().match(/([A-Z2-9]{8})\s*$/);
  if (!m) { avisoImportante(TITULOS_ESTADO_COMPARTIDO.formato_invalido, MENSAJES_ESTADO_COMPARTIDO.formato_invalido); return; }
  let c = null;
  try {
    const r = await api("/rest/v1/rpc/ver_compartido", { method: "POST", body: JSON.stringify({ p_codigo: m[1] }) });
    if (r.ok) c = await r.json();
  } catch { setEstado("Necesitas conexión para abrir algo compartido.", true); return; }
  // Servidor con la migración H1: {estado, ...}. Servidor anterior: el contenido directo (sin «estado») o null.
  if (c && c.estado && c.estado !== "ok") { avisoImportante(TITULOS_ESTADO_COMPARTIDO[c.estado] || "No se ha podido abrir", MENSAJES_ESTADO_COMPARTIDO[c.estado] || "No se ha podido abrir lo compartido."); return; }
  if (!c) { avisoImportante(TITULOS_ESTADO_COMPARTIDO.no_encontrado, "No hay nada compartido con el código " + m[1] + "."); return; }
  if (!compartidoValido(c)) { avisoImportante("Contenido no válido", "El contenido compartido no tiene un formato válido."); return; }
  const de = "Compartido por " + (c.autor || "un amigo");
  const conResumen = vista => { const d = document.createElement("div"); d.append(resumenCatalogoCompartido(c), vista); return d; };
  const listaEj = itemsDeLista(c);
  // Varias plantillas juntas: vista previa y guardarlas (o añadirlas a un día)
  if (c.items[0] && c.items[0].paquete) {
    const x = c.items[0], lunesP = lunesDe(new Date());
    const vista = document.createElement("div");
    x.plantillas.forEach(p => vista.appendChild(desplegableItems(p.nombre, p.items)));
    abrirMenu("«" + c.nombre + "»", de + ". Solo lo estás viendo: toca cada plantilla para ver sus ejercicios. No se añade nada hasta que tú quieras.",
      [{ texto: "+ Añadir a mi rutina…", accion: () => abrirMenu("¿Cómo lo añado?", "«" + c.nombre + "»", [
        { texto: "Guardar en mis plantillas", accion: () => guardarPaqueteCompartido(c) },
        { texto: "Ponerlas en un día…", accion: () => elegirDiaDestino(lunesP, "¿En qué día pongo «" + c.nombre + "»?", async f => {
          const mapa = await resolverEjerciciosCompartidos(ejerciciosDeItemsCompartidos(listaEj)); if (!mapa) return;
          const renom = []; x.plantillas.forEach(p => { const nf = nombreEntrenoLibre(f, p.nombre); pegarItems(f, desdeCompartido(p.items, mapa), nf); if (nf !== p.nombre) renom.push("«" + nf + "»"); }); persistir(); irADia(f, "«" + c.nombre + "» añadido" + (renom.length ? " · con sufijo por nombre repetido: " + renom.join(", ") : ""));
        }) }
      ]) }, { texto: "Solo mirar (cerrar)", accion: () => {} }], conResumen(vista));
    return;
  }
  // Un mesociclo entero: vista previa y guardarlo con sus plantillas
  if (c.items[0] && c.items[0].mesociclo) {
    const x = c.items[0], mm = x.mesociclo;
    abrirMenu("Mesociclo «" + c.nombre + "»", de + " · " + n0(mm.semanas) + " semanas" + (n0(mm.progresion) ? " · +" + num(mm.progresion) + " kg/semana" : "") +
      ". Solo lo estás viendo: toca cada día para ver sus ejercicios. Si lo añades, se guarda en tus plantillas y mesociclos y después eliges cuándo empieza.",
      [{ texto: "+ Añadir a mis mesociclos", accion: () => guardarMesoCompartido(c) }, { texto: "Solo mirar (cerrar)", accion: () => {} }], conResumen(vistaMesoCompartido(x)));
    return;
  }
  // Un entrenamiento: primero solo se ve; «Añadir a mi rutina» deja elegir día o guardarlo como plantilla
  const lunes = lunesDe(new Date());
  abrirMenu("«" + c.nombre + "»", de + " · " + plural(contarSeries(c.items), "serie", "series") + ". Solo lo estás viendo: no se añade nada hasta que tú quieras.",
    [{ texto: "+ Añadir a mi rutina…", accion: () => abrirMenu("¿Cómo lo añado?", "«" + c.nombre + "»", [
      { texto: "Ponerlo en un día…", accion: () => elegirDiaDestino(lunes, "¿En qué día pongo «" + c.nombre + "»?", async f => {
        const mapa = await resolverEjerciciosCompartidos(ejerciciosDeItemsCompartidos(listaEj)); if (!mapa) return;
        const nf = nombreEntrenoLibre(f, c.nombre); pegarItems(f, desdeCompartido(c.items, mapa), nf); persistir(); irADia(f, "«" + nf + "» añadido" + (nf !== c.nombre ? " (ya había un entreno «" + c.nombre + "»)" : ""));
      }) },
      { texto: "Guardar como plantilla", accion: async () => {
        const mapa = await resolverEjerciciosCompartidos(ejerciciosDeItemsCompartidos(listaEj)); if (!mapa) return;
        cambiar("plantillas", { id: nuevoId(), nombre: c.nombre, items: desdeCompartido(c.items, mapa), borrado: false }); pintarPlan(); setEstado("Plantilla «" + c.nombre + "» guardada");
      } }
    ]) }, { texto: "Solo mirar (cerrar)", accion: () => {} }], conResumen(desplegableItems("Ejercicios", c.items, true)));
}
// Elegir un día de una semana (con ‹ y › para cambiar de semana)
function elegirDiaDestino(lunes, titulo, alElegir) {
  const hoyIso = iso(new Date());
  abrirMenu(titulo, "Semana del " + fmt(lunes) + " al " + fmt(sumarDias(lunes, 6)), [
    { texto: "‹ Semana anterior", accion: () => elegirDiaDestino(sumarDias(lunes, -7), titulo, alElegir) },
    ...NOMBRES.map((n, i) => { const f = iso(sumarDias(lunes, i)); return { texto: n + " " + fmt(sumarDias(lunes, i)) + (f === hoyIso ? " · hoy" : ""), accion: () => alElegir(f) }; }),
    { texto: "Semana siguiente ›", accion: () => elegirDiaDestino(sumarDias(lunes, 7), titulo, alElegir) }
  ]);
}
// Lleva la semana al día donde se ha añadido algo
function irADia(f, aviso) {
  if (zonaReordenar && zonaReordenar !== "dia:" + f) terminarModoOrden();
  desplazamiento = Math.round((lunesDe(deIso(f)) - lunesDe(new Date())) / 6048e5);
  if (!SEMANA_COMPLETA) { diaAbierto = f; escribir("dia-abierto-v1", { id: f, abierto: iso(new Date()) }); }   // v348: el día elegido es el que se ha tocado
  verPestana("semana");
  pintarSemana();
  if (aviso) setEstado(aviso);
}

// ---------- Ejercicios de cada día ----------
let repintarLuego = false;
const escribiendoSerie = () => document.activeElement && document.activeElement.closest && document.activeElement.closest(".bloques");
let arrastreActivo = false;   // mientras se arrastra con ≡, la sincronización no repinta el día
function pintarBloques(forzar) {
  if (arrastreActivo || (!forzar && escribiendoSerie())) { repintarLuego = true; return; }
  repintarLuego = false;
  dias.forEach(pintarDia);   // v256: sin barra verde de progreso semanal (el resumen semanal y cada día siguen mostrando su progreso)
  pintarTira();   // v348: los puntos de la tira siguen al estado de las series
}
// Último ejercicio o bloque tocado (para mantenerlo quieto en pantalla al repintar)
let ultimoTocado = null;
document.addEventListener("pointerdown", ev => { const b = ev.target.closest && ev.target.closest(".bloque[data-clave]"); const d = b && b.closest(".dia"); if (b && d) ultimoTocado = { clave: b.dataset.clave, dia: d.dataset.fecha || [...document.querySelectorAll(".dia")].indexOf(d) }; }, true);
function anclaVista() {
  if (!ultimoTocado || $("vistaSemana").hidden) return null;
  const el = buscarTocado();
  if (!el || !el.querySelector("form.nueva-serie:not([hidden])")) return null;
  const top = el.getBoundingClientRect().top;
  return top > -200 && top < innerHeight ? { top } : null;
}
function buscarTocado() {
  const ds = [...document.querySelectorAll(".dia")];
  const d = typeof ultimoTocado.dia === "number" ? ds[ultimoTocado.dia] : ds.find(x => x.dataset.fecha === ultimoTocado.dia);
  return d ? d.querySelector('.bloque[data-clave="' + CSS.escape(ultimoTocado.clave) + '"]') : null;
}
function recolocar(ancla) {
  const el = buscarTocado();
  if (!el) return;
  const dif = el.getBoundingClientRect().top - ancla.top;
  if (Math.abs(dif) > 2) scrollBy(0, dif);
}
$("semana").addEventListener("focusout", () => setTimeout(() => { if (repintarLuego && !escribiendoSerie()) pintarBloques(); }, 0));

function quitarEspera(fecha, id) {
  if (esperaOrden[fecha + "|" + id] !== undefined) { delete esperaOrden[fecha + "|" + id]; guardarEsperaOrden(); }   // v269
  if (!enEspera[fecha]) return;
  enEspera[fecha] = enEspera[fecha].filter(x => x !== id);
  if (!enEspera[fecha].length) delete enEspera[fecha];
  guardarEspera();
}

// Agrupa los ejercicios del día por sesión («Pierna», «Pecho»…); los sueltos van sin título
// Que la pantalla no salte al repintar un día: el ejercicio que estabas tocando se queda donde estaba
function pintarDia(dia) {
  const ancla = anclaVista();
  pintarDiaSinAncla(dia);
  if (ancla) recolocar(ancla);
  programarTira();   // v349: los nombres de los entrenos de la tarjeta (y los puntos) siguen a lo que se pinta
}
let tiraPend = false;
function programarTira() { if (tiraPend) return; tiraPend = true; queueMicrotask(() => { tiraPend = false; pintarTira(); }); }
// «＋ Añadir»: los botones de añadir (ejercicio, bloque, parte, entreno) se pliegan en uno solo y se despliegan al
// tocarlo; se vuelven a plegar al elegir o al tocar fuera. Donde aún no hay nada salen ya desplegados
function plegarAdd(fila, abierta) {
  if (!fila) return;
  if (!fila.querySelector(":scope > .add-toggle")) {
    const t = document.createElement("button");
    t.type = "button"; t.className = "add-toggle"; t.textContent = "＋ Añadir";
    t.addEventListener("click", e => { e.stopPropagation(); ponerAdd(fila, true); const b = fila.querySelector(".add-ej"); if (b) b.focus({ preventScroll: true }); });
    fila.prepend(t);
    fila.addEventListener("click", e => { if (e.target.closest(".add-ej") && !fila.dataset.fija) setTimeout(() => ponerAdd(fila, false), 0); });
  }
  fila.dataset.fija = abierta ? "1" : "";
  ponerAdd(fila, !!abierta);
}
// v375 (MEJ-UI-020 L6): botón único «+ Añadir ▾» (día, parte; el del entreno ya era así) con un menú con las opciones válidas de ese nivel. Pulsa los botones de siempre
// (ocultos por CSS), así cada acción conserva exactamente su destino. Idempotente (el de día no se recrea al repintar).
function unificarAdd(fila, titulo, extra) {
  if (!fila || fila.querySelector(":scope > .add-unico")) return;
  fila.classList.add("add-u");
  const u = document.createElement("button");
  u.type = "button"; u.className = "add-unico"; u.textContent = "+ Añadir";
  u.setAttribute("aria-haspopup", "dialog"); u.setAttribute("aria-label", titulo + ": elegir qué añadir");
  u.addEventListener("click", e => {
    e.stopPropagation();
    abrirMenu(titulo, "", [...fila.querySelectorAll(":scope > .add-ej")].filter(x => !x.hidden).map(x => ({ texto: x.textContent.trim(), accion: () => x.click() })).concat(extra ? extra() : []));   // v377: + «Pegar…» según lo copiado
  });
  fila.prepend(u);
}
function ponerAdd(fila, abierta) {
  fila.classList.toggle("plegada", !abierta);
  const t = fila.querySelector(":scope > .add-toggle");
  if (t) { t.setAttribute("aria-expanded", String(abierta)); t.hidden = abierta; }
}
document.addEventListener("pointerdown", e => {
  document.querySelectorAll(".add-fila:not(.plegada)").forEach(f => { if (!f.dataset.fija && f.querySelector(":scope > .add-toggle") && !f.contains(e.target)) ponerAdd(f, false); });
}, true);
// v250: cuando una parte con posición guardada recibe sus primeras series (por cualquier vía: ejercicio, bloque, plantilla, otro
// dispositivo…), sus series se colocan delante del elemento ancla (o al final) y la posición deja de hacer falta: desde entonces la dan
// las series, como en cualquier otra parte. Es idempotente: si ya están en su sitio no cambia nada.
function asentarPosPartes(fecha) {
  const pre = fecha + "|";
  Object.keys(posPartes).filter(k => k.startsWith(pre)).forEach(kp => {
    const grupo = kp.slice(pre.length), pv = posPartes[kp] || {};
    const delG = seriesDelDia(fecha).filter(s => (s.grupo || "") === grupo);
    const listas = Object.keys(pv).filter(p => delG.some(s => (s.seccion || "") === p));
    if (!listas.length) return;
    registrarAntes("@orden", "p|" + kp, estadoOrden("p|" + kp));
    listas.forEach(parte => {
      const deP = delG.filter(s => (s.seccion || "") === parte).sort((a, b) => n0(a.orden) - n0(b.orden)), otras = delG.filter(s => (s.seccion || "") !== parte);
      const a = pv[parte], deA = a ? otras.filter(s => a.startsWith("b:") ? s.bloque_id === a.slice(2) : claveSerie(s) === a) : [];
      let desde, hasta;
      if (deA.length) {
        hasta = Math.min(...deA.map(s => n0(s.orden)));
        const previas = otras.filter(s => n0(s.orden) < hasta).map(s => n0(s.orden));
        desde = previas.length ? Math.max(...previas) : hasta - deP.length - 1;
      } else if (a === "") {
        desde = otras.length ? Math.max(...otras.map(s => n0(s.orden))) : n0(deP[0].orden) - 1;
        hasta = desde + deP.length + 1;
      }
      if (desde !== undefined && !deP.every(s => n0(s.orden) > desde && n0(s.orden) < hasta))
        deP.forEach((s, i) => cambiar("series", { ...s, orden: desde + (hasta - desde) * (i + 1) / (deP.length + 1) }, true));
      delete pv[parte];
    });
    if (!Object.keys(pv).length) delete posPartes[kp];
    guardarSesiones();
    persistir();
  });
}
function pintarDiaSinAncla(dia) {
  asentarPosPartes(dia.id);   // v250
  const cont = dia.bloquesEl;
  cont.textContent = "";
  const delDia = seriesDelDia(dia.id);
  const grupos = [];
  const grupo = nombre => grupos.find(g => g.nombre === nombre) || grupos[grupos.push({ nombre, ids: [] }) - 1];
  // Cada elemento de una sesión es un ejercicio suelto o un bloque ("b:" + id), en el orden en que aparecen
  const ordenMinDia = {};   // v269: «orden» más bajo de las series de cada elemento
  delDia.forEach(s => { const g = grupo(s.grupo || ""), k = claveSerie(s); if (!g.ids.includes(k)) g.ids.push(k); ordenMinDia[k] = Math.min(ordenMinDia[k] ?? Infinity, n0(s.orden)); });
  // Entrenos creados con «+ Entreno» que aún no tienen series
  (sesionesVacias[dia.id] || []).forEach(n => grupo(n));
  // …y los entrenos que solo tienen partes vacías (p. ej. «Calentamiento» recién creado en un día sin nada)
  Object.keys(partesVacias).forEach(k => { if (k.startsWith(dia.id + "|")) grupo(k.slice(dia.id.length + 1)); });
  // Los ejercicios aún sin series van a su entreno, donde se dejaron (antes de otro elemento) o, si no, al final
  (enEspera[dia.id] || []).forEach(id => {
    const gn = esperaGrupo[dia.id + "|" + id] || "";
    if (!ejercicioVivo(ejDeClave(id)) || grupos.some(g => g.nombre === gn && g.ids.includes(id))) return;
    const g = grupo(gn), antes = esperaAntes[dia.id + "|" + id];
    let i = antes ? g.ids.indexOf(antes) : -1;
    // v269: sin posición puesta a mano, queda delante del primer elemento con series que se creó después de añadirlo (orden de añadido)
    if (i < 0 && !antes && esperaOrden[dia.id + "|" + id] !== undefined) {
      const t = n0(esperaOrden[dia.id + "|" + id]);
      i = g.ids.findIndex(k2 => ordenMinDia[k2] !== undefined && ordenMinDia[k2] > t);
    }
    if (i >= 0) g.ids.splice(i, 0, id); else g.ids.push(id);
  });
  const diaVacio = !grupos.length && !Object.keys(bloquesVacios).some(k => k.startsWith(dia.id + "|"));
  Object.keys(bloquesVacios).forEach(k => {
    if (!k.startsWith(dia.id + "|")) return;
    const bv = bloquesVacios[k], g = grupo(bv.g || "");
    g.ids.push("v:" + k.slice(dia.id.length + 1));
  });
  // Cada sesión va en su propio contenedor para poder moverla entera
  { const og = aplicarOrdenExplicito(grupos, ordenGrupos[dia.id], g => g.nombre); grupos.splice(0, grupos.length, ...og); }   // v249: orden explícito (también para entrenos vacíos)
  const conAsa = grupos.length > 1;   // v258: también con un entreno y «Ejercicios sueltos» (antes solo con dos o más entrenos con nombre)
  const varios = grupos.length > 1;   // varios entrenos el mismo día: cada uno en su caja, con su cabecera y sus botones
  dia.col.classList.toggle("varios-entrenos", varios);
  // v253: si el día tiene algún entreno con nombre, lo que no tiene entreno (grupo "") se presenta como «Ejercicios sueltos»
  // y el «+ Ejercicio» general del día lo dice («+ Ejercicio suelto»): no se mete en ningún entreno
  const hayNombrados = grupos.some(x => x.nombre);
  { const fila = dia.col.querySelector(".dia-cuerpo-in > .add-fila");
    const b = fila && fila.querySelector(":scope > .add-ej:not(.add-bloque):not(.add-entreno):not(.add-parte-btn)");
    if (b) { b.textContent = hayNombrados ? "+ Ejercicio suelto" : "+ Ejercicio"; b.setAttribute("aria-label", hayNombrados ? "Añadir un ejercicio suelto al día, sin meterlo en ningún entreno" : "Añadir un ejercicio al día"); }
    // v254: con entrenos con nombre, «+ Bloque» y «+ Parte» están en el «+ Añadir» de cada entreno: el día solo muestra, siempre a la
    // vista y sin otro «＋ Añadir» plegable, «+ Ejercicio suelto» y «+ Entreno» (el bloque suelto queda en el menú ⋯ del día).
    // Sin entrenos con nombre, como antes: los cuatro botones, plegados en «＋ Añadir» si el día ya tiene algo
    if (fila) {
      fila.querySelectorAll(":scope > .add-bloque, :scope > .add-parte-btn").forEach(x => { x.hidden = hayNombrados; });
      fila.classList.toggle("add-dia-general", hayNombrados);
      plegarAdd(fila, hayNombrados || diaVacio);
      unificarAdd(fila, "Añadir al día", () => opcionesPegar(dia));   // v375; v377: + Pegar
    } }
  grupos.forEach(g => {
    const caja = document.createElement("div");
    caja.className = "grupo";
    caja.dataset.grupo = g.nombre;
    { // También el entrenamiento sin nombre tiene cabecera y menú para renombrarlo.
      const cab = document.createElement("div");
      cab.className = "grupo-cab";
      cab.innerHTML = true   // cualquier entreno con cabecera se puede plegar (también si es el único del día)
        ? '<button type="button" class="g-nombre g-toggle"><span class="flecha-dia" aria-hidden="true">▸</span><span class="gn-txt"></span><span class="g-res"></span></button><span class="g-prog"></span><button type="button" class="menu-btn">⋯</button>'
        : '<span class="g-nombre"><span class="gn-txt"></span></span><span class="g-prog"></span><button type="button" class="menu-btn">⋯</button>';
      cab.querySelector(".gn-txt").textContent = g.nombre || (hayNombrados ? "Ejercicios sueltos" : "Entreno 1");
      if (g.nombre) cab.querySelector(".g-toggle").title = g.nombre;   // v254: en el móvil el nombre se limita a dos líneas
      if (!g.nombre && hayNombrados) caja.classList.add("grupo-sueltos");   // v253
      const deG = delDia.filter(s => (s.grupo || "") === g.nombre);
      {   // plegar o desplegar el entreno tocando su nombre
        // Varios entrenos en el día: cada uno se pliega o despliega tocando su nombre (se recuerda en este dispositivo)
        const clavePl = dia.id + "|" + g.nombre, tg = cab.querySelector(".g-toggle");
        const nombres = [...new Set(g.ids.map(id => id.startsWith("b:") || id.startsWith("v:") ? "Superserie" : nombreEj(ejDeClave(id))).filter(Boolean))];
        cab.querySelector(".g-res").textContent = nombres.slice(0, 3).join(", ") + (nombres.length > 3 ? "…" : "");
        const ponerPl = pl => { caja.classList.toggle("g-plegado", pl); tg.setAttribute("aria-expanded", String(!pl)); };
        ponerPl(gruposPlegados[clavePl] !== 0);
        tg.addEventListener("click", () => {
          const pl = !caja.classList.contains("g-plegado");
          gruposPlegados[clavePl] = pl ? 1 : 0;
          escribir("grupos-plegados-v1", gruposPlegados);
          ponerPl(pl);
        });
      }
      cab.querySelector(".g-prog").textContent = deG.filter(hecha).length + "/" + deG.length;
      cab.querySelector(".menu-btn").setAttribute("aria-label", "Opciones del entreno " + (g.nombre || "1"));
      cab.querySelector(".menu-btn").addEventListener("click", () => menuGrupo(dia, g.nombre));
      // v262: tocar la flecha o el nombre solo pliega/despliega; el nombre se cambia desde ⋯ → «Cambiar nombre» (sustituye la edición
      // al tocar el texto de v258, que provocaba renombrados accidentales)
      if (conAsa) cab.appendChild(asaArrastre(caja, () => [...cont.querySelectorAll(":scope > .grupo")], n => fijarOrden("g", dia.id, n.map(x => x.dataset.grupo || ""), n.map(x => seriesDeGrupo(dia.id, x.dataset.grupo || "")), "Sesión movida"), "el entreno " + (g.nombre || (hayNombrados ? "Ejercicios sueltos" : "Entreno 1"))));
      caja.appendChild(cab);
    }
    const filasGrupo = delDia.filter(s => (s.grupo || "") === g.nombre);
    const iniciar = document.createElement("button");
    iniciar.type = "button"; iniciar.className = "grupo-iniciar";
    const completado = filasGrupo.length > 0 && filasGrupo.every(hecha);
    iniciar.textContent = !filasGrupo.length ? "Añade series para empezar este entreno" : completado ?
      "✓ Completado · Ver entreno" : (filasGrupo.some(hecha) ? "▶ Seguir" : "▶ Empezar") + " este entreno";
    iniciar.disabled = !filasGrupo.length;
    iniciar.setAttribute("aria-label", (completado ? "Ver entreno completado: " : "Iniciar solo ") + (g.nombre || "Entreno 1"));
    iniciar.addEventListener("click", () => empezarEntreno(dia, g.nombre));
    // v252: con un solo entreno en el día, el botón inferior del día («Empezar/Seguir entreno (x/y)») ya inicia este mismo entreno:
    // la franja de arriba sobra. Se mantiene si hay varios entrenos (para elegir uno) o si aún no tiene series (aviso, sin botón inferior)
    // v257: sin series no hay nada que empezar: en vez del botón desactivado (que se veía como una tarjeta verde grande), una nota
    // compacta y secundaria bajo el encabezado. Con series, la franja de siempre (sin cambios)
    if (!filasGrupo.length) {
      const nota = document.createElement("p");
      nota.className = "grupo-aviso-vacio";
      nota.textContent = "Añade series para empezar este entreno";
      caja.appendChild(nota);
    } else if (varios) caja.appendChild(iniciar);
    // Partes opcionales del entreno (Calentamiento, Parte principal…): si no hay ninguna, todo va seguido como siempre
    const seriesItem = id => id.startsWith("b:") ? delDia.filter(s => s.bloque_id === id.slice(2)) : delDia.filter(s => claveSerie(s) === id && (s.grupo || "") === g.nombre);
    const parteDe = id => { if (id.startsWith("v:")) return (bloquesVacios[dia.id + "|" + id.slice(2)] || {}).p || ""; const ss = seriesItem(id); return ss.length ? ss[0].seccion || "" : esperaParte[dia.id + "|" + id] || ""; };
    // Cada parte con nombre va junta donde aparece su primer ejercicio; los sueltos (sin parte) se quedan en su sitio:
    // arriba, entre partes o debajo de la última
    const partes = [], parteDeNombre = n => partes.find(p => p.nombre && p.nombre === n) || partes[partes.push({ nombre: n, ids: [] }) - 1];
    g.ids.forEach(id => {
      const n = parteDe(id), u = partes[partes.length - 1];
      if (n) parteDeNombre(n).ids.push(id);
      else if (u && !u.nombre) u.ids.push(id);
      else partes.push({ nombre: "", ids: [id] });
    });
    (partesVacias[dia.id + "|" + g.nombre] || []).forEach(n => parteDeNombre(n));
    // v249: orden explícito de partes (también vacías); v250: las partes sin series con posición guardada van delante de su elemento
    { const sinPos = p => !p.ids.some(id => !id.startsWith("v:") && seriesItem(id).length);
      const po = colocarPartes(partes, ordenPartes[dia.id + "|" + g.nombre], posPartes[dia.id + "|" + g.nombre] || {}, sinPos); partes.splice(0, partes.length, ...po); }
    const conNombre = partes.filter(p => p.nombre);
    // Letras como en las hojas de entrenamiento: cada parte empieza una letra nueva (A, B…) y dentro de ella
    // un ejercicio o bloque puede empezar otra (C1, C2… para una superserie aparte); la numeración sigue la letra
    let letraN = -1, numN = 0;
    const letraNuevaDe = id => { const ss = seriesItem(id); return ss.length ? ss.some(x => x.letra_nueva) : !!esperaLetra[dia.id + "|" + id]; };
    partes.forEach(p => {
      const color = p.nombre ? " parte-c" + (conNombre.indexOf(p) % 5) : "";
      // Cada parte con nombre es una caja de su color, desplegable, con sus ejercicios dentro
      let dest = caja;
      if (p.nombre) {
        dest = document.createElement("div");
        dest.className = "parte-caja" + color;
        dest.dataset.parte = p.nombre;
        const cabP = cabeceraParte(dia, g.nombre, p, color, conNombre.length, partes, seriesItem);
        dest.appendChild(cabP);
        caja.appendChild(dest);
        // v249: asa para arrastrar la parte entera (con o sin ejercicios) dentro de su entreno; usa el orden persistente de cab.ordenarPartes
        // v280: la misma asa mueve la parte a OTRO entreno del día: TODA la tarjeta del entreno destino es zona de soltado (cabecera, cuerpo y pie; no «Ejercicios sueltos», que no es
        // un entreno). Responde casi al instante (120 ms), resalta la tarjeta y una indicación fija avisa de que la parte se añadirá al final de sus partes (o de que no se puede
        // porque ya tiene una con ese nombre). El asa se muestra aunque sea la única parte si existe otro entreno destino: se calcula con los datos del día, no con el DOM aún a medio pintar
        const hayDestinoParte = grupos.some(x => x.nombre && x.nombre !== g.nombre);
        let objetivo = null, indiceAnt = null, textoAnt = "", abiertas = [], zonaAct = null, tAbrir = 0, notaArriba = false, idxMarca = null, scrollMarca = null;   // v281: posición de inserción calculada en el último fotograma (la usa alSoltar); v282: entrenos plegados desplegados solo mientras se arrastra
        cabP.ordenarMixto = secuencia => {
          const datos = datosMixtosParte(secuencia), kp = dia.id + "|" + g.nombre;
          const vacias = partesVacias[kp] || [];
          fijarOrden("p", kp, datos.nombres, datos.series, "Parte movida", datos.nombres.filter(n => vacias.includes(n)), datos.pos);
        };
        const zonasEntreno = { espera: 120, layoutVivo: true,
          lista: () => [...dia.bloquesEl.querySelectorAll(":scope > .grupo")].filter(x => !x.classList.contains("grupo-sueltos")),
          alCambiar: z => {
            const b = elementoDestino("bannerDestino"), m = elementoDestino("marcaInsercion");
            document.querySelectorAll(".grupo.zona-invalida").forEach(x => x.classList.remove("zona-invalida"));
            indiceAnt = null; textoAnt = ""; notaArriba = false; b.style.top = ""; b.style.bottom = ""; idxMarca = null; scrollMarca = null;
            // v282: un entreno destino PLEGADO se despliega (solo en pantalla, sin tocar el estado guardado) si la parte se mantiene un instante encima, para elegir la posición en el mismo
            // arrastre. Al salir de él, al cancelar o al soltar (el traslado, si se hace, lo deja desplegado de forma persistente) vuelve a plegarse
            clearTimeout(tAbrir); zonaAct = z;
            abiertas.filter(x => x !== z).forEach(x => x.classList.add("g-plegado"));
            abiertas = abiertas.filter(x => x === z);
            if (z && z.classList.contains("g-plegado")) tAbrir = setTimeout(() => {
              if (zonaAct === z && z.classList.contains("g-plegado")) { z.classList.remove("g-plegado"); abiertas.push(z); if (zonasEntreno.repintar) zonasEntreno.repintar(); }
            }, 300);
            if (!z) { b.hidden = true; m.hidden = true; return; }   // «objetivo» se conserva: alSoltar se llama justo después
            const destino = z.dataset.grupo || "", etq = (z.querySelector(".gn-txt") || {}).textContent || destino, dup = destino !== g.nombre && parteDuplicadaEnEntreno(dia, destino, p.nombre);
            z.classList.toggle("zona-invalida", dup);
            b.classList.toggle("invalido", dup); m.classList.toggle("invalido", dup);
            if (dup) { b.textContent = "«" + etq + "» ya tiene una parte con el nombre «" + p.nombre + "»: no se puede mover aquí"; b.hidden = false; m.hidden = true; objetivo = null; }
          },
          // Cada fotograma: ¿antes o después de qué parte del destino? Por mitades de cada parte (con histéresis de 7 px para que no parpadee); por encima de la primera: al principio; por debajo
          // de la última: al final. Destino plegado o sin partes: al final. El marcador es un elemento fijo (no mueve nada de la página): solo cambia de sitio
          alMoverDentro: (z, y) => {
            if (z.classList.contains("zona-invalida")) return;
            const b = elementoDestino("bannerDestino"), m = elementoDestino("marcaInsercion");
            const destino = z.dataset.grupo || "", etq = (z.querySelector(".gn-txt") || {}).textContent || destino;
            const partes = [...z.querySelectorAll(":scope > .parte-caja, :scope > .bloque[data-clave]")].filter(x => x !== dest), rs = partes.map(x => x.getBoundingClientRect());
            const visibles = !z.classList.contains("g-plegado") && partes.length > 0 && rs.every(r => r.height > 0);
            const nombres = partes.map(x => x.dataset.parte || (x.querySelector(".ej-nombre, .br-tit") || {}).textContent || "Ejercicio suelto");
            let idx = nombres.length, marcaY = null, texto;
            if (!visibles) { texto = "Suelta aquí: «" + p.nombre + "» se añadirá al final de las partes de «" + etq + "»"; }
            else {
              idx = 0;
              rs.forEach((r, k) => { if (y >= r.top + r.height / 2 + (indiceAnt !== null && indiceAnt > k ? -7 : 7)) idx = k + 1; });
              const h = rs.findIndex(r => y >= r.top && y <= r.bottom);
              marcaY = idx === 0 ? rs[0].top - 4 : idx === rs.length ? rs[rs.length - 1].bottom + 4 : (rs[idx - 1].bottom + rs[idx].top) / 2;
              const dentro = h >= 0 ? (idx === h ? "antes de «" + nombres[h] + "»" : "después de «" + nombres[h] + "»") : idx === 0 ? "al principio, antes de «" + nombres[0] + "»" : idx === rs.length ? "al final, después de «" + nombres[nombres.length - 1] + "»" : "entre «" + nombres[idx - 1] + "» y «" + nombres[idx] + "»";
              texto = "Suelta aquí: «" + p.nombre + "» se insertará " + dentro + " (" + etq + ")";
            }
            const secuencia = partes.map(x => elementoMixtoParte(x, dia, destino));
            secuencia.splice(idx, 0, elementoMixtoParte(dest, dia, g.nombre));
            indiceAnt = idx; objetivo = { destino, etq, nombres, indice: idx, secuencia };
            if (texto !== textoAnt) { b.textContent = texto; textoAnt = texto; }
            // v282: la nota va abajo (sobre la barra de pestañas); si la posición de inserción o el dedo quedan en su zona, pasa ARRIBA (bajo la cabecera) y se queda ahí hasta cambiar de entreno,
            // para no tapar el marcador ni las partes del destino desplegado y sin saltar de un lado a otro
            if (!notaArriba && Math.max(marcaY === null ? 0 : marcaY, y) > innerHeight - 190) {
              notaArriba = true;
              let cab = 0; document.querySelectorAll(".cabecera").forEach(x => { const p = getComputedStyle(x).position, r = x.getBoundingClientRect(); if ((p === "sticky" || p === "fixed") && r.height && r.top < innerHeight / 2) cab = Math.max(cab, r.bottom); });
              b.style.top = Math.round(cab + 8) + "px"; b.style.bottom = "auto";
            }
            b.hidden = false;
            if (marcaY === null) { m.hidden = true; return; }
            const zr = z.getBoundingClientRect(), zf = z.offsetHeight > 0 ? zr.height / z.offsetHeight || 1 : 1;   // zoom del ordenador, como en asaArrastre
            // v283: el marcador se desliza (90 ms) al cambiar de posición con la vista quieta; con la vista desplazándose, o al aparecer, se coloca sin transición para no quedarse atrás
            const cambioIdx = idxMarca !== null && idxMarca !== idx && scrollMarca === scrollY && !m.hidden;
            m.style.transition = cambioIdx ? "top .09s ease-out, left .09s ease-out, width .09s ease-out" : "none";
            idxMarca = idx; scrollMarca = scrollY;
            m.style.top = Math.round((marcaY - 2) / zf) + "px"; m.style.left = Math.round((zr.left + 10) / zf) + "px"; m.style.width = Math.max(40, Math.round((zr.width - 20) / zf)) + "px"; m.hidden = false;
          },
          alSoltar: z => {
            const destino = z.dataset.grupo || "", etq = (z.querySelector(".gn-txt") || {}).textContent || destino;
            const o = objetivo && objetivo.destino === destino ? objetivo : null;
            if (destino === g.nombre) { if (o) cabP.ordenarMixto(o.secuencia); }
            else moverParteAEntreno(dia, g.nombre, p.nombre, destino, p.ids.flatMap(seriesItem), etq, true, o ? o.nombres : undefined, o ? o.indice : undefined, o ? o.secuencia : undefined);
            objetivo = null;
          } };
        if (conNombre.length > 1 || hayDestinoParte || partes.some(x => !x.nombre && x.ids.length)) cabP.appendChild(asaArrastre(dest, () => [...caja.querySelectorAll(":scope > .parte-caja")], n => cabP.ordenarPartes(n.map(x => x.dataset.parte || "")), "parte " + p.nombre, zonasEntreno));
        const claveP = "p|" + dia.id + "|" + g.nombre + "|" + p.nombre, tg = cabP.querySelector(".p-toggle");
        const ponerP = pl => { dest.classList.toggle("p-plegada", pl); tg.setAttribute("aria-expanded", String(!pl)); };
        ponerP(gruposPlegados[claveP] !== 0);
        tg.addEventListener("click", () => {
          const pl = !dest.classList.contains("p-plegada");
          gruposPlegados[claveP] = pl ? 1 : 0;
          escribir("grupos-plegados-v1", gruposPlegados);
          ponerP(pl);
        });
      }
      if (p.nombre) { letraN++; numN = 0; }
      const porLetra = [];   // [{ letra, els: [...] }] para agrupar B1, B2… en su desplegable
      p.ids.forEach((id, k) => {
        const el = id.startsWith("v:") ? tarjetaBloqueVacio(dia, id.slice(2)) : id.startsWith("b:") ? tarjetaBloque(dia, id.slice(2), seriesItem(id)) : bloque(dia, ejDeClave(id), seriesItem(id), g.nombre, p.nombre, copiaDeClave(id));
        if (!id.startsWith("v:")) el.dataset.clave = id;   // el vacío no se arrastra: se le arrastran ejercicios encima
        if (p.nombre) {
          const nueva = k > 0 && letraNuevaDe(id);
          if (nueva) { letraN++; numN = 0; }
          numN++;
          el.dataset.letraNueva = nueva ? "1" : "";
          el.dataset.puedeLetra = k > 0 ? "1" : "";
          const et = document.createElement("span");
          et.className = "etq-orden"; et.textContent = String.fromCharCode(65 + (letraN % 26)) + numN;
          const tit = el.querySelector(":scope > .bloque-cab .br-tit, :scope > .bloque-cab .ej-nombre");
          if (tit) {
            // En un bloque basta con «A3 ×2»
            if (tit.classList.contains("br-tit")) tit.textContent = tit.textContent.replace(/^×(\d+) rondas/, "×$1");
            tit.prepend(et);
          }
        }
        if (p.nombre) el.className += " en-parte" + color;
        el.dataset.parte = p.nombre;
        if (p.nombre) {
          const L = String.fromCharCode(65 + (letraN % 26));
          if (!porLetra.length || porLetra[porLetra.length - 1].letra !== L) porLetra.push({ letra: L, items: [] });
          porLetra[porLetra.length - 1].items.push({ el, id });
        }
        dest.appendChild(el);
      });
      // Con dos letras o más en la parte, cada letra (B1, B2… / C1, C2…) va en su propio desplegable
      if (porLetra.length > 1) porLetra.forEach(({ letra, items }, iL) => {
        const lc = document.createElement("div");
        lc.className = "letra-caja";
        lc.dataset.letra = letra;
        const ss = items.flatMap(x => seriesItem(x.id));
        const nombres = items.map(x => x.id.startsWith("b:") || x.id.startsWith("v:") ? "Superserie" : nombreEj(ejDeClave(x.id)));
        const cabL = document.createElement("button");
        cabL.type = "button"; cabL.className = "letra-cab";
        cabL.innerHTML = '<span class="flecha-dia" aria-hidden="true">▸</span><span class="etq-orden"></span><span class="l-nombres"></span><span class="g-prog"></span>';
        cabL.querySelector(".etq-orden").textContent = letra;
        cabL.querySelector(".l-nombres").textContent = nombres.join(" + ");
        cabL.setAttribute("aria-label", "Superserie " + letra + ": " + nombres.join(" + ") + (ss.length ? ". " + ss.filter(hecha).length + " de " + ss.length + " series completadas" : ""));
        cabL.querySelector(".g-prog").textContent = ss.length ? ss.filter(hecha).length + "/" + ss.length : "";
        items[0].el.before(lc);
        lc.appendChild(cabL);
        items.forEach(x => lc.appendChild(x.el));
        const claveL = "l|" + dia.id + "|" + g.nombre + "|" + p.nombre + "|" + letra;
        const ponerL = pl => { lc.classList.toggle("l-plegada", pl); cabL.setAttribute("aria-expanded", String(!pl)); };
        if (abrirLetrasDe && abrirLetrasDe.dia === dia.id && gruposPlegados[claveL] !== 0) {   // v342
          const idxL = porLetra.findIndex(l => l.items.some(x => x.id === abrirLetrasDe.clave));
          if (idxL >= 0 && (iL === idxL || (abrirLetrasDe.previa && iL === idxL - 1))) { gruposPlegados[claveL] = 0; escribir("grupos-plegados-v1", gruposPlegados); }
        }
        ponerL(gruposPlegados[claveL] !== 0);
        cabL.addEventListener("click", () => {
          const pl = !lc.classList.contains("l-plegada");
          gruposPlegados[claveL] = pl ? 1 : 0;
          escribir("grupos-plegados-v1", gruposPlegados);
          ponerL(pl);
        });
        // v359 (MEJ-SEM-005): asa ≡ para mover la LETRA entera dentro de su parte (solo con «Reordenar», como las demás asas).
        // Va dentro de la caja de la letra, fuera del botón de la cabecera (no se anidan botones) y sobre su lado derecho.
        // Una letra con una superserie vacía no se mueve: esas superseries siempre se pintan al final de la parte (no tienen orden guardado)
        if (items.some(x => x.id.startsWith("v:"))) lc.dataset.fija = "1";
        else if (porLetra.filter(l => !l.items.some(x => x.id.startsWith("v:"))).length > 1) {
          const asaL = asaArrastre(lc, () => [...dest.querySelectorAll(":scope > .letra-caja:not([data-fija])")], n => moverLetras(dest, n, p.nombre), "la letra " + letra + " con sus ejercicios");
          asaL.classList.add("asa-letra");
          lc.appendChild(asaL);
        }
      });
      if (p.nombre) {
        const add = document.createElement("div");
        add.className = "add-fila add-parte" + color;
        add.innerHTML = '<button type="button" class="add-ej">+ Ejercicio</button><button type="button" class="add-ej">+ Superserie</button>';
        add.children[0].setAttribute("aria-label", "Añadir un ejercicio a " + p.nombre);
        add.children[1].setAttribute("aria-label", "Añadir una superserie a " + p.nombre);
        add.children[0].addEventListener("click", () => abrirSelector(dia, null, g.nombre, p.nombre));
        add.children[1].addEventListener("click", () => abrirBloque(dia, g.nombre, p.nombre));
        plegarAdd(add, !p.ids.length);   // parte vacía: las opciones ya a la vista
        unificarAdd(add, "Añadir a «" + p.nombre + "»", () => opcionesPegar(dia, g.nombre, p.nombre));   // v375; v377: + Pegar
        dest.appendChild(add);
      }
    });
    // v250: destino para soltar al final del entreno, después de su última parte (aunque sea el único del día o esa parte esté plegada).
    // Ocupa siempre su sitio (no mueve nada al empezar a arrastrar) y solo se resalta durante el arrastre de un ejercicio o bloque
    if (conNombre.length) {
      const fin = document.createElement("div");
      fin.className = "fin-grupo";
      fin.setAttribute("aria-hidden", "true");
      fin.textContent = "Soltar aquí: al final, sin parte";
      caja.appendChild(fin);
    }
    // Ejercicios (también los que aún no tienen series) y bloques se mueven dentro de la sesión, en un único orden
    const movibles = () => [...caja.querySelectorAll(":scope > .bloque[data-clave], :scope > .parte-caja > .bloque[data-clave], :scope > .parte-caja > .letra-caja > .bloque[data-clave]")];
    const soltar = (n, movido, destParte, destGrupo) => {
      if (movido && destGrupo !== undefined && destGrupo !== g.nombre) {
        moverEntreEntrenos(dia, g.nombre, movido.dataset.clave, !!movido.dataset.espera, destGrupo, destParte || "", n.map(x => ({ clave: x.dataset.clave, espera: !!x.dataset.espera, propio: x === movido })));
        return;
      }
      // Las series de cada elemento se toman antes de cambiar de parte (su clave cambia) y se releen al final
      const idsDe = n.filter(x => !x.dataset.espera).map(x => seriesDeItem(dia.id, g.nombre, x.dataset.clave).map(sr => sr.id));
      // v250: con arrastre se recibe también la secuencia mixta (partes y elementos) para guardar dónde quedan las partes sin series.
      // Va en el mismo paso del historial que las series (Ctrl/Cmd+Z, Rehacer y botón del aviso)
      const kp = dia.id + "|" + g.nombre, idsMov = n.mixto && movido && !movido.dataset.espera ? seriesDeItem(dia.id, g.nombre, movido.dataset.clave).map(sr => sr.id) : [];
      let previoPos = null;
      if (n.mixto) { ultimoGesto = Date.now(); previoPos = estadoOrden("p|" + kp); registrarAntes("@orden", "p|" + kp, previoPos); }
      const pasoPos = n.mixto ? pasoHist : null, antesS = n.mixto ? idsDe.flat().filter(id => db.series[id]).map(id => ["series", { ...db.series[id] }]) : null;
      // Si al arrastrar queda entre los ejercicios de otra parte, pasa a esa parte (la del de encima o, si es el primero, la del de debajo)
      // Solo cambia de parte si queda rodeado por otra (entre dos ejercicios de ella); en un borde conserva la suya,
      // así un ejercicio suelto puede quedar debajo de la última parte
      if (movido && destParte !== undefined) {
        // Arrastre con hueco: la parte es la del sitio donde se ha soltado (o suelto, entre partes)
        if (destParte !== (movido.dataset.parte || "")) ponerParte(dia, g.nombre, movido.dataset.clave, !!movido.dataset.espera, destParte);
      } else if (movido && caja.querySelector(":scope > .parte-caja")) {
        const i = n.indexOf(movido), propia = movido.dataset.parte || "";
        const pa = n[i - 1] ? n[i - 1].dataset.parte || "" : null, pb = n[i + 1] ? n[i + 1].dataset.parte || "" : null;
        const dest = pa !== null && pb !== null && pa !== propia && pb !== propia ? pa : propia;
        if (dest !== propia) ponerParte(dia, g.nombre, movido.dataset.clave, !!movido.dataset.espera, dest);
      }
      // Los que aún no tienen series recuerdan delante de qué quedan; los demás reparten su «orden»
      n.forEach((x, k) => {
        if (!x.dataset.espera) return;
        const sig = n.slice(k + 1).find(y => !y.dataset.espera);
        if (sig) esperaAntes[dia.id + "|" + x.dataset.clave] = sig.dataset.clave; else delete esperaAntes[dia.id + "|" + x.dataset.clave];
        delete esperaOrden[dia.id + "|" + x.dataset.clave];   // v269: la posición puesta a mano manda
      });
      guardarEsperaOrden();
      escribir("espera-antes-v1", esperaAntes);
      // El orden entre los que aún no tienen series sale de su lista: se guarda tal como han quedado
      const ordenEsp = n.filter(x => x.dataset.espera).map(x => x.dataset.clave);
      if (ordenEsp.length > 1 && enEspera[dia.id]) { enEspera[dia.id] = ordenEsp.concat(enEspera[dia.id].filter(x => !ordenEsp.includes(x))); guardarEspera(); }
      let cambioPos = false;
      if (n.mixto) {
        // La clave del movido puede cambiar al pasar de parte: se toma de sus series ya actualizadas
        const claveMov = idsMov.length && db.series[idsMov[0]] ? claveSerie(db.series[idsMov[0]]) : null;
        cambioPos = ponerPosPartes(kp, calcPosPartes(n.mixto.map(x => x.t === "p" ? x : { t: "e", clave: x.el === movido && claveMov ? claveMov : x.el.dataset.clave, dentro: x.dentro, conSeries: !x.el.dataset.espera })));
        // El orden explícito de las partes se alinea con lo que se ve, para que no contradiga las posiciones guardadas
        const nombresP = n.mixto.filter(x => x.t === "p" && x.nombre).map(x => x.nombre);
        if (cambioPos && nombresP.length > 1) ordenPartes[kp] = nombresP;
        if (cambioPos) guardarSesiones();
      }
      reordenar(idsDe.map(l => l.map(i => db.series[i]).filter(Boolean)), "Ejercicio movido");
      pintarBloques(true);
      if (cambioPos) {
        persistir();
        avisoDeshacer("Ejercicio movido", null);
        $("toastBtn").hidden = false;
        deshacerSug = () => {
          if (pasoPos && historial[historial.length - 1] === pasoPos) { deshacerPaso(false); return; }   // mismo paso: sin duplicados
          sinHistorial = true;   // ya no es el último paso: se restaura directamente, sin crear otro
          try { antesS.forEach(([t, f]) => { const c = { ...f }; delete c.sucio; cambiar(t, c, true); }); if (previoPos) ponerEstadoOrden("p|" + kp, previoPos); }
          finally { sinHistorial = false; }
          guardarSesiones(); persistir(); pintarTodo();
        };
      }
    };
    const mover = (el, paso) => {
      const l = movibles(), i = l.indexOf(el), j = i + paso;
      if (i < 0 || j < 0 || j >= l.length) return;
      [l[i], l[j]] = [l[j], l[i]];
      soltar(l);
    };
    // v359 (MEJ-SEM-005): mover una LETRA entera (todos sus ejercicios y superseries, que van seguidos) a otra posición entre las letras de SU parte.
    // El orden se guarda como al mover ejercicios (series.orden y, para los que aún no tienen series, su sitio local); después se normalizan las marcas
    // de letra de la parte: el primer elemento de cada letra empieza letra y los demás siguen la suya (el primero de la parte no cambia: nunca abre letra).
    // El plegado sigue al CONTENIDO de cada letra (no a su nombre, que cambia con la posición). «Deshacer» restaura orden, marcas y plegado exactos.
    const moverLetras = (pc, n, parteNombre) => {
      const todas = [...pc.querySelectorAll(":scope > .letra-caja")], antes = todas.filter(c => !c.dataset.fija);
      if (n.length !== antes.length || n.every((c, i) => c === antes[i])) return;
      const itemsC = c => [...c.querySelectorAll(":scope > .bloque[data-clave]")];
      const l = movibles(), viejos = antes.flatMap(itemsC), i0 = l.indexOf(viejos[0]);
      if (i0 < 0 || viejos.some((x, k) => l[i0 + k] !== x)) return;   // solo si los ejercicios de la parte van seguidos (siempre lo están)
      const nl = l.slice(0, i0).concat(n.flatMap(itemsC), l.slice(i0 + viejos.length));
      // Estado previo para «Deshacer»: filas completas de las series de la parte, marcas locales del día, cola de espera y plegado de sus letras
      const pre = dia.id + "|", claveL = L => "l|" + dia.id + "|" + g.nombre + "|" + parteNombre + "|" + L;
      const idsP = [...pc.querySelectorAll(".bloque[data-clave]")].flatMap(x => x.dataset.espera ? [] : seriesDeItem(dia.id, g.nombre, x.dataset.clave).map(s => s.id));
      const filas = idsP.filter(id => db.series[id]).map(id => ["series", { ...db.series[id] }]);
      const mapas = { esperaLetra, esperaAntes, esperaOrden };
      const snapM = Object.fromEntries(Object.entries(mapas).map(([nm, m]) => [nm, Object.fromEntries(Object.keys(m).filter(x => x.startsWith(pre)).map(x => [x, copiaJson(m[x])]))]));
      const snapEsp = enEspera[dia.id] ? enEspera[dia.id].slice() : null;
      const clavesPl = todas.map(c => claveL(c.dataset.letra)), snapPl = Object.fromEntries(clavesPl.map(x => [x, gruposPlegados[x]]));
      ultimoGesto = Date.now();   // un solo paso de Ctrl/Cmd+Z para todo el movimiento
      registrarAntes("@dia", dia.id, instantaneaDia(dia.id, []));
      const entradaDia = pasoHist?.find(x => x.t === "@dia" && x.k === dia.id);
      // Plegado: cada letra conserva el suyo en su nueva posición (las letras movibles ocupan las mismas posiciones y nombres que antes)
      const nombres = antes.map(c => c.dataset.letra), valores = n.map(c => gruposPlegados[claveL(c.dataset.letra)]);
      nombres.forEach((L, j) => { if (valores[j] === undefined) delete gruposPlegados[claveL(L)]; else gruposPlegados[claveL(L)] = valores[j]; });
      escribir("grupos-plegados-v1", gruposPlegados);
      // Marcas de letra en el orden nuevo (las letras fijas, con superseries vacías, siguen al final)
      let k = 0;
      n.concat(todas.filter(c => c.dataset.fija)).forEach(c => [...c.querySelectorAll(":scope > .bloque")].forEach((el, j) => {
        const clave = el.dataset.clave, pos = k++;
        if (!clave || pos === 0) return;   // superserie vacía (siempre al final) o primer elemento de la parte: su marca no cambia
        const v = j === 0;
        if (el.dataset.espera) { if (v) esperaLetra[pre + clave] = 1; else delete esperaLetra[pre + clave]; }
        else seriesDeItem(dia.id, g.nombre, clave).forEach(s => { if (!!s.letra_nueva !== v) cambiar("series", { ...s, letra_nueva: v }, true); });
      }));
      escribir("espera-letra-v1", esperaLetra);
      soltar(nl);   // mismo guardado que al mover un ejercicio (orden de las series y sitio de los que aún no tienen series)
      if (entradaDia) entradaDia.despues = instantaneaDia(dia.id, []);
      volcarExtra(); persistir(); pintarBloques(true);
      const restaurar = () => {
        sinHistorial = true;
        try { filas.forEach(([t, f]) => { const c = { ...f }; delete c.sucio; cambiar(t, c, true); }); } finally { sinHistorial = false; }
        Object.entries(mapas).forEach(([nm, m]) => { Object.keys(m).filter(x => x.startsWith(pre)).forEach(x => delete m[x]); Object.assign(m, copiaJson(snapM[nm])); });
        if (snapEsp) enEspera[dia.id] = snapEsp.slice(); else delete enEspera[dia.id];
        clavesPl.forEach(x => { if (snapPl[x] === undefined) delete gruposPlegados[x]; else gruposPlegados[x] = snapPl[x]; });
        escribir("espera-letra-v1", esperaLetra); escribir("espera-antes-v1", esperaAntes); guardarEsperaOrden(); guardarEspera(); escribir("grupos-plegados-v1", gruposPlegados);
        volcarExtra(); persistir(); pintarTodo();
      };
      avisoDeshacer("Letra movida", null);
      $("toastBtn").hidden = false;
      deshacerSug = restaurar;
    };
    const otrasSesiones = [...new Set(grupos.map(x => x.nombre))].filter(x => x !== g.nombre);
    movibles().forEach(el => {
      const clave = el.dataset.clave, ej = ejDeClave(clave), nombre = clave.startsWith("b:") ? "Superserie" : nombreEj(ej), espera = !!el.dataset.espera;
      // Arrastrar encima de la cabecera de una parte lo mete en ella, al final
      const zonasParte = { lista: () => [...caja.querySelectorAll(":scope > .parte-caja > .parte-cab")].filter(z => z.dataset.parte !== (el.dataset.parte || ""))
          .concat(clave.startsWith("b:") ? [] : [...caja.querySelectorAll(".bloque-rep > .bloque-cab")]), alSoltar: z => {
        // Soltado encima del título de un bloque: el ejercicio entra en él (una serie suya por ronda)
        if (z.closest(".bloque-vacio")) {
          const sueltas = espera ? [] : seriesDeItem(dia.id, g.nombre, clave).slice().sort((a, b) => a.orden - b.orden);
          if (espera) quitarEspera(dia.id, clave);
          meterEnVacio(dia, z.closest(".bloque-vacio").dataset.vacio, ej, sueltas);
          return;
        }
        if (z.closest(".bloque-rep")) {
          const bs = seriesDelDia(dia.id).filter(s => s.bloque_id === z.closest(".bloque-rep").dataset.clave.slice(2));
          const sueltas = espera ? [] : seriesDeItem(dia.id, g.nombre, clave).slice().sort((a, b) => a.orden - b.orden);
          if (espera) quitarEspera(dia.id, clave);
          meterEnBloque(dia, bs, ej, sueltas);
          return;
        }
        const dest = z.dataset.parte, l = movibles().filter(x => x !== el);
        let k = -1; l.forEach((x, j) => { if ((x.dataset.parte || "") === dest) k = j; });
        // Parte sin elementos: v250, en el sitio donde se ve la parte (delante del primer elemento que la sigue), no al final
        if (k < 0) { const pc = z.closest(".parte-caja"), sig = pc ? l.findIndex(x => !pc.contains(x) && (pc.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING)) : -1; k = sig < 0 ? l.length - 1 : sig - 1; }
        l.splice(k + 1, 0, el);
        ponerParte(dia, g.nombre, clave, espera, dest);
        soltar(l);
        setEstado((clave.startsWith("b:") ? "Superserie" : nombre) + " movido a «" + dest + "»");
      } };
      if (movibles().length > 1 || zonasParte.lista().length || otrasSesiones.length) el.querySelector(".bloque-cab").appendChild(asaArrastreDia(el, caja, movibles, soltar, nombre, zonasParte));
      if (clave.startsWith("b:")) return;
      const m = document.createElement("button");
      m.type = "button"; m.className = "menu-btn"; m.textContent = "⋯";
      m.setAttribute("aria-label", "Opciones de " + nombre);
      m.addEventListener("click", () => abrirMenu(nombre, "", [
        el.dataset.puedeLetra && { texto: el.dataset.letraNueva ? "Seguir con la letra anterior" : "Empezar letra nueva aquí (" + String.fromCharCode(el.querySelector(".etq-orden").textContent.charCodeAt(0) + 1) + "1)", accion: () => ponerLetraNueva(dia, g.nombre, clave, espera, !el.dataset.letraNueva) },
        // Editar, la descripción (se toca), subir, bajar y cambiar de parte ya se hacen tocando o con el asa ≡
        !(espera ? esperaNota[dia.id + "|" + clave] : notaDe(seriesDeItem(dia.id, g.nombre, clave))) && { texto: "+ Descripción (tempo, banda, EEP…)", accion: () => editarNota(dia, espera ? [] : seriesDeItem(dia.id, g.nombre, clave), "Descripción de " + nombre, clave) },
        // A otro entreno del día no se puede arrastrar (cada entreno es su caja): esto sí se queda
        !espera && otrasSesiones.length && { texto: "Mover a otro entreno del día…", accion: () => abrirMenu("¿A qué entreno?", "", otrasSesiones.map(x => ({
          texto: x || "Sin sesión", accion: () => moverASesion(seriesDeItem(dia.id, g.nombre, clave), x) }))) },
        { texto: "Ver ficha del ejercicio", accion: () => abrirDetalle(ej, contextoCarga(dia.id, g.nombre, espera ? [] : seriesDeItem(dia.id, g.nombre, clave))) },
        !espera && seriesDeItem(dia.id, g.nombre, clave).length > 0 && { texto: "Copiar ejercicio", accion: () => copiar(nombre, "", seriesDeItem(dia.id, g.nombre, clave), "ejercicio") },   // v377 (MEJ-SEM-007)
        sinCarga(ej) && pendientesCarga(ej, contextoCarga(dia.id, g.nombre, espera ? [] : seriesDeItem(dia.id, g.nombre, clave))).length && { texto: "Quitar peso previsto en este entreno y día…", accion: () => ofrecerRetiradaCarga(ej, contextoCarga(dia.id, g.nombre, seriesDeItem(dia.id, g.nombre, clave))) },
        !espera && tipoDe(ej) === "carrera" && { texto: "Marcar como carrera (competición)…", accion: () => marcarComoCarrera(dia, seriesDeItem(dia.id, g.nombre, clave), g.nombre || nombre) },
        { texto: "Eliminar ejercicio" + (espera ? "" : " y sus series"), peligro: true, confirmar: espera ? "Pulsa otra vez para quitarlo" : "Pulsa otra vez: se borran " + plural(seriesDeItem(dia.id, g.nombre, clave).length, "serie", "series"), accion: () => {
          // Quita el ejercicio de esta sesión con todas sus series (hechas incluidas); se puede deshacer
          const del = espera ? [] : seriesDeItem(dia.id, g.nombre, clave);
          del.forEach(x => cambiar("series", { ...x, borrado: true }, true));
          quitarEspera(dia.id, clave);
          persistir();
          pintarDia(dia);
          avisoDeshacer(nombre + " eliminado" + (del.length ? " (" + plural(del.length, "serie", "series") + ")" : ""), del.length ? del.map(x => ["series", { ...x }]) : null);
        } }
      ]));
      const asa = el.querySelector(".bloque-cab .asa");
      if (asa) asa.before(m); else el.querySelector(".bloque-cab").appendChild(m);
    });
    const pie = pieTotal(delDia.filter(s => (s.grupo || "") === g.nombre));
    if (pie) caja.appendChild(pie);
    if (g.nombre) {   // v253: también con un solo entreno con nombre (el «+ Ejercicio» del día ya no entra en él)
      // v254: una sola acción compacta «+ Añadir» que pregunta qué añadir (ejercicio, bloque o parte) a ESTE entreno. Los «Ejercicios
      // sueltos» no la llevan: para ellos está el «+ Ejercicio suelto» del día
      const add = document.createElement("div");
      add.className = "add-fila add-grupo";
      add.innerHTML = '<button type="button" class="add-ej add-en-grupo">+ Añadir</button>';
      const b = add.firstElementChild;
      b.setAttribute("aria-label", "Añadir al entreno " + g.nombre + ": ejercicio, superserie o parte");
      b.setAttribute("aria-haspopup", "dialog");
      b.addEventListener("click", () => abrirMenu("Añadir a «" + g.nombre + "»", "", [
        { texto: "+ Ejercicio", accion: () => abrirSelector(dia, null, g.nombre) },
        { texto: "+ Superserie", accion: () => abrirBloque(dia, g.nombre) },
        { texto: "+ Parte", accion: () => nuevaParte(dia, g.nombre) },
        { texto: "+ Calentamiento guardado", accion: () => elegirCalentamientoGuardado(dia, g.nombre) },   // v273
        ...opcionesPegar(dia, g.nombre)   // v377 (MEJ-SEM-007)
      ]));
      caja.appendChild(add);
    }
    marcarTipoUniforme(caja, delDia, g.nombre);   // v366 (MEJ-UI-020 L5)
    cont.appendChild(caja);
  });
  // Si la carrera (o la natación) está repartida en varias sesiones, además el total del día de ese deporte
  const repetidos = ["carrera", "natacion"].filter(t => grupos.filter(g => delDia.some(s => (s.grupo || "") === g.nombre && tipoDe(s.ejercicio_id) === t)).length > 1);
  const pieDia = repetidos.length && pieTotal(delDia.filter(s => repetidos.includes(tipoDe(s.ejercicio_id))), true);
  if (pieDia) cont.appendChild(pieDia);
  pintarRpe(dia);
  pintarCabDia(dia);
  pintarResumenDescripcion(dia);
  if (selSeries) pintarSelSeries();
}

// v366 (MEJ-UI-020, L5-a): solo presentación. Si todos los ejercicios de un entreno (o del grupo de «Ejercicios sueltos») son del mismo tipo,
// su etiqueta (FUERZA, CARRERA…) no se muestra en las tarjetas de Semana; si mezcla tipos, se muestra en todas. No toca datos ni otras pantallas.
function marcarTipoUniforme(caja, delDia, nombreGrupo) {
  const tipos = new Set([...caja.querySelectorAll(".bloque[data-ej]:not(.bloque-rep)")].map(el => (el.className.match(/(?:^|\s)t-(\S+)/) || [])[1]));
  delDia.forEach(s => { if (s.bloque_id && (s.grupo || "") === nombreGrupo) tipos.add(tipoDe(s.ejercicio_id)); });
  tipos.delete(undefined);
  caja.classList.toggle("tipo-uniforme", tipos.size <= 1);
}

function etiquetaTipo(tipo) {
  const t = document.createElement("span");
  t.className = "tipo-tag t-" + tipo;
  t.textContent = TIPOS[tipo].nombre;
  return t;
}

// v343: etiqueta de SOLO LECTURA «↔ Por lado» (creador y «Editar superserie»): informa de lo que dice la ficha; no es un control (ni enfocable ni pulsable).
// Solo con «por lado» en la ficha y nunca en distancia (que no lleva «por lado»). Se vuelve a pintar al volver de la ficha.
function etiquetaLado(id) {
  if (!ladoDe(id) || esDistancia(tipoDe(id))) return null;
  const t = document.createElement("span");
  t.className = "lado-tag";
  t.textContent = "↔ Por lado";
  return t;
}

function bloque(dia, id, series, grupo, parte, copia) {
  const idK = copia > 1 ? id + "#" + copia : id;   // clave de esta tarjeta (el mismo ejercicio puede ir dos veces)
  const ej = db.ejercicios[id], tipo = tipoDe(id), dist = esDistancia(tipo), mov = tipo === "movilidad";
  const historia = seriesDe(id);
  const prs = prsEj(id);
  let editando = null;   // serie planificada que se está completando
  const b = document.createElement("div");
  b.className = "bloque t-" + tipo;
  b.dataset.ej = idK;
  b.dataset.clave = idK;
  if (!series.length) b.dataset.espera = "1";
  b.dataset.grupo = grupo;
  b.innerHTML = '<div class="bloque-cab"><button type="button" class="ej-nombre"></button><button type="button" class="quitar" aria-label="Quitar ejercicio">✕</button></div>' +
    '<ol class="series"></ol>' +
    '<form class="nueva-serie">' +
      '<div class="ns-fila ns-principal"><label class="veces-l veces-izq" title="Cuántas series iguales"><span class="paso paso-veces"><button type="button" class="menos" aria-label="Una serie menos" tabindex="-1">−</button><input class="veces" inputmode="numeric" pattern="[0-9]*" value="1" aria-label="Cuántas series iguales" autocomplete="off" enterkeyhint="next"><button type="button" class="mas" aria-label="Una serie más" tabindex="-1">+</button></span><span class="vz-et">series</span></label><span class="x-series">×</span>' + (dist
        ? '<button type="button" class="modo-dist" aria-label="Cambiar entre metros y tiempo">m</button>' + paso('<input class="in-a" inputmode="decimal" placeholder="' + UD() + '" aria-label="Distancia en ' + UD() + '" autocomplete="off" enterkeyhint="next">') +
          paso('<input class="in-b" inputmode="decimal" placeholder="tiempo 3,40" aria-label="Tiempo (minutos y segundos)" autocomplete="off" enterkeyhint="next">')
        : mov ? paso('<input class="in-a" inputmode="numeric" pattern="[0-9]*" placeholder="reps" aria-label="Repeticiones (opcional si pones tiempo)" autocomplete="off" enterkeyhint="next">') +
          '<span class="por">o</span>' + paso('<input class="in-b" inputmode="decimal" placeholder="tiempo 45 s" aria-label="Tiempo: 45 son segundos, 2 min o 1,30" autocomplete="off" enterkeyhint="next">')
        : paso('<input class="in-b" inputmode="numeric" placeholder="reps" aria-label="Repeticiones (o «máx»)" autocomplete="off" enterkeyhint="next">') +
          '<span class="kg-par">(</span>' + paso('<input class="in-a" inputmode="decimal" placeholder="peso" aria-label="Peso en kg" autocomplete="off" enterkeyhint="next">') + '<button type="button" class="modo" aria-label="Cambiar entre kg y % del 1RM">kg</button><span class="kg-par">)</span>') +
      '</div>' + (dist ? '<div class="ns-extra"><span class="calc"></span></div>' : mov ? '<div class="ns-extra"><label class="lado-op"><input type="checkbox" class="por-lado"> Por lado (izq. y der.)</label></div>' : '<div class="ns-extra"><span class="calc"></span><span class="ops-fuerza"><button type="button" class="medida-btn" aria-label="Cómo se mide la serie">Reps ▾</button><label class="lado-op"><input type="checkbox" class="por-lado"> Por lado</label></span><span class="seg-medida" role="group" aria-label="Cómo se mide la serie" hidden><button type="button" data-m="reps">Reps</button><button type="button" data-m="t">⏱ Tiempo</button><button type="button" data-m="maxr">Máx. reps</button><button type="button" data-m="maxt">Máx. tiempo</button><input type="checkbox" class="es-max" hidden><input type="checkbox" class="por-t" hidden></span><label class="bilbo-op" hidden><input type="checkbox" class="es-bilbo"> <span></span></label></div>') +
      '<div class="ns-fila ns-desc"><input class="in-c" inputmode="decimal" placeholder="⏱ descanso" title="Descanso tras la serie: 1,30 (minutos), 90 (segundos) o 300 m" aria-label="Descanso o recuperación después de la serie: 1,30, 90 o 300 m" autocomplete="off" enterkeyhint="done">' +
      '<button type="button" class="cancelar-form" aria-label="Cancelar: dejarlo como estaba">Cancelar</button><button class="anadir ok">OK</button></div>' +
      '<button type="button" class="enlace cambiar-ej-btn" hidden>⇄ Cambiar ejercicio</button><label class="cambiar-ej" hidden>Ejercicio <select class="otro-ej" aria-label="Cambiar el ejercicio (se mantienen las series)"></select></label>' +
      '<button type="button" class="enlace desmarcar" hidden>↺ Marcar como pendiente</button>' +
    '</form>';
  // Las carreras importadas representan calentamiento, series y vuelta a la calma como tarjetas
  // separadas. Se pliega cada tarjeta sin cambiar el comportamiento del botón que edita su nombre.
  if (tipo === "carrera") {
    const cab = b.querySelector(".bloque-cab");
    const plegar = document.createElement("button");
    const clave = [dia.id, grupo || "", parte || "", idK].join("|");
    const ponerPlegada = plegada => {
      b.classList.toggle("carrera-plegada", plegada);
      plegar.setAttribute("aria-expanded", String(!plegada));
      plegar.setAttribute("aria-label", (plegada ? "Desplegar " : "Plegar ") + (ej.nombre || "parte de carrera"));
    };
    plegar.type = "button";
    plegar.className = "bloque-toggle";
    plegar.innerHTML = '<span class="flecha-dia" aria-hidden="true">▸</span>';
    ponerPlegada(carrerasPlegadas[clave] === 1);
    plegar.addEventListener("click", ev => {
      ev.stopPropagation();
      const plegada = !b.classList.contains("carrera-plegada");
      carrerasPlegadas[clave] = plegada ? 1 : 0;
      escribir("carrera-plegado-v1", carrerasPlegadas);
      ponerPlegada(plegada);
    });
    cab.prepend(plegar);
  }
  const nom = b.querySelector(".ej-nombre");
  nom.textContent = (ej.nombre || "Sin nombre") + (copia > 1 && !parte ? " (" + copia + ")" : "");
  nom.appendChild(etiquetaTipo(tipo));
  if (ej.video_url) {
    // «▶ vídeo» despliega el vídeo debajo del nombre, sin salir del día
    const v = document.createElement("span");
    v.className = "ico ver-video"; v.textContent = "▶ vídeo";
    v.setAttribute("role", "button");
    v.setAttribute("aria-label", "Ver el vídeo de " + (ej.nombre || "este ejercicio"));
    v.addEventListener("click", ev => { ev.stopPropagation(); verVideo(ej); });
    nom.appendChild(v);
  }
  const dolor = molestiasDe(id);
  if (dolor.length) { const m = document.createElement("span"); m.className = "molestia-tag"; m.textContent = "⚠ " + dolor.map(x => x.zona).join(", "); m.title = dolor.map(x => x.zona + (x.descripcion ? ": " + x.descripcion : "")).join(" · "); nom.appendChild(m); }
  nom.setAttribute("aria-label", series.length ? "Editar " + (ej.nombre || "ejercicio") + ": valores, número de series o ejercicio" : "Ver " + (ej.nombre || "ejercicio") + ": vídeo, récords e historial");
  // Con series: abre la edición; Guardar/Cancelar la terminan. Sin series, abre su ficha.
  nom.addEventListener("click", () => !series.length ? abrirDetalle(id, contextoCarga(dia.id, grupo, series)) : formEl.hidden ? abrirGrupo() : setEstado("Guarda o cancela la edición para terminar"));
  const notaB = notaDe(series) || (!series.length ? esperaNota[dia.id + "|" + idK] || "" : "");
  const pedirNotaB = () => editarNota(dia, series, "Descripción de " + (ej.nombre || "el ejercicio"), id);
  if (notaB) b.querySelector(".bloque-cab").after(lineaNota(notaB, pedirNotaB));
  else {
    // «+ Descripción» a la vista dentro del formulario, para ponerla al crear el ejercicio
    const bn = document.createElement("button");
    bn.type = "button"; bn.className = "enlace mas-nota"; bn.textContent = "+ Descripción (tempo, banda, EEP…)";
    bn.addEventListener("click", ev => { ev.stopPropagation(); pedirNotaB(); });
    b.querySelector(".nueva-serie").appendChild(bn);
  }
  const quitar = b.querySelector(".quitar");
  if (series.length) quitar.remove();
  else quitar.addEventListener("click", () => { quitarEspera(dia.id, idK); pintarDia(dia); });
  // Con series apuntadas, el ejercicio queda limpio como un bloque: progreso en la cabecera y el formulario plegado
  // hasta pulsar «+ Serie» o tocar una serie para editarla
  const formEl = b.querySelector("form.nueva-serie");
  if (series.length) {
    const prog = document.createElement("span");
    prog.className = "g-prog";
    prog.textContent = series.filter(hecha).length + "/" + series.length;
    nom.after(prog);
    const efect = series.filter(x => !x.calentamiento), textos = new Set(efect.map(x => serieTexto({ ...x, hecha: false, tiempo: dist ? 0 : x.tiempo })));
    if (efect.length && textos.size === 1) {
      const r = document.createElement("span");
      r.className = "ej-resumen";
      // Fuerza: «3 × 10 (100 kg)», como se suele apuntar (series × repeticiones y el peso)
      const e0 = efect[0], kg0 = pesoMostrado(e0);
      r.textContent = tipo === "fuerza" && n0(e0.reps) > 0 && !(n0(e0.tiempo) > 0) && !e0.pct && !e0.ciclo_id
        ? efect.length + " × " + n0(e0.reps) + (kg0 > 0 ? " (" + num(kg0) + " kg)" : "") + (e0.por_lado ? " por lado" : "")
        : [...textos][0] + " · ×" + efect.length;
      prog.before(r);
    }
    formEl.hidden = true;
  }
  // El formulario tiene tres usos: «grupo» (×N series iguales y OK, también para editarlas todas), «una» (+ Serie suelta) y «editar» (una serie)
  let modoForm = "grupo";
  const cargaVisible = () => !sinCarga(id) || cargaGuardada(modoForm === "editar" ? editando : modoForm === "grupo" ? series.filter(x => !x.calentamiento)[0] : null);
  const vecesEl = b.querySelector(".veces"), cambiarEl = b.querySelector(".cambiar-ej"), otroEj = b.querySelector(".otro-ej");
  b.querySelector(".cambiar-ej-btn").addEventListener("click", ev => { ev.currentTarget.hidden = true; cambiarEl.hidden = false; otroEj.focus(); });
  const ponerModoForm = m => {
    modoForm = m;
    if (tipo === "fuerza") b.classList.toggle("sin-peso", !cargaVisible());
    b.querySelector(".veces-izq").hidden = m !== "grupo";
    if (m !== "grupo" && extrasEl) extrasEl.textContent = "";
    cambiarEl.hidden = true;
    const ce = b.querySelector(".cambiar-ej-btn"); if (ce) ce.hidden = !(m === "grupo" && series.length);
    if (m !== "editar") boton.textContent = m === "grupo" ? "OK" : "+ Añadir serie";
    boton.setAttribute("aria-label", m === "grupo" ? (series.length ? "OK: guardar los cambios en las series" : "OK: crear las series") : m === "una" ? "Añadir una serie suelta" : "Guardar la serie");
    if (m !== "editar") { editando = null; b.querySelector(".desmarcar").hidden = true; ol.querySelectorAll("li").forEach(x => x.classList.remove("editando")); }

  };
  const abrirForm = () => { formEl.hidden = false; const m = b.querySelector(".mas-serie"); if (m) m.hidden = true; };
  function abrirGrupo(enfocar = true) {
    abrirForm();
    ponerModoForm("grupo");
    const efect = series.filter(x => !x.calentamiento), ref = efect.find(x => !hecha(x)) || efect[efect.length - 1] || series[0];
    if (ref) rellenarCon(efect[0] || ref, true);
    vecesEl.value = efect.length || 1;
    pintarFilas(efect.map(x => ({ r: enTiempo() ? segTxt(x.tiempo) : esRango(x) && !hecha(x) ? rangoTxt(x) : (n0(x.reps) || ""), kg: n0(x.pct) > 0 && !x.ciclo_id ? num(x.pct) : (pesoMostrado(x) > 0 ? num(pesoMostrado(x)) : ""), hecha: hecha(x) })));
    otroEj.textContent = "";
    vivos("ejercicios").filter(e => tipoDe(e.id) === tipo).sort((x, y) => x.nombre.localeCompare(y.nombre, "es")).forEach(e => otroEj.add(new Option(e.nombre, e.id, e.id === id, e.id === id)));
    if (enfocar) fa.focus();
    tomarFoto(); guardarBor();
  }
  b.abrirEdicion = () => { if (formEl.hidden) abrirGrupo(); };
  // ---- Filas por serie (solo fuerza) ----
  let extrasEl = null;
  function pintarFilas(valores) {
    if (!extrasEl) return;
    const n = modoForm === "grupo" ? Math.min(50, Math.max(1, parseInt(vecesEl.value, 10) || 1)) : 1;
    const previas = [...extrasEl.children].map(row => ({ r: row.querySelector(".r-reps").value, kg: row.querySelector(".r-kg").value, auto: row.hasAttribute("data-auto"), hecha: row.dataset.hecha }));
    extrasEl.textContent = "";
    b.querySelector(".ns-principal").classList.toggle("con-num", n > 1);
    for (let k = 1; k < n; k++) {
      const p = valores ? valores[k] : previas[k - 1];
      const val = p || { r: fb.value, kg: fa.value, auto: true };
      const row = document.createElement("div");
      row.className = "fila-x";
      row.innerHTML = '<span class="fx-n"></span><input class="r-reps" autocomplete="off"><span class="fx-u"></span><input class="r-kg" inputmode="decimal" autocomplete="off"><span class="fx-u fx-kg"></span>';
      row.querySelector(".fx-n").textContent = k + 1;
      const ir = row.querySelector(".r-reps"), ik = row.querySelector(".r-kg");
      ir.value = val.r; ik.value = val.kg;
      ir.inputMode = "decimal";
      ir.placeholder = enMax() ? "máx" : enTiempo() ? "seg" : "reps"; ir.disabled = enMax();
      ik.placeholder = enPct ? "%" : "kg";
      const kgVisible = !sinCarga(id) || modoForm === "grupo" && cargaGuardada(series.filter(x => !x.calentamiento)[k]);
      ik.hidden = !kgVisible; row.querySelector(".fx-kg").hidden = !kgVisible;
      row.querySelector(".fx-u").textContent = enTiempo() ? "s" : "reps";
      row.querySelector(".fx-kg").textContent = enPct ? "%" : "kg";
      if (val.auto) row.setAttribute("data-auto", "");
      if (val.hecha) { row.dataset.hecha = "1"; ir.disabled = ik.disabled = true; row.title = "Serie hecha: se edita tocándola"; }
      [ir, ik].forEach(x => x.addEventListener("input", () => row.removeAttribute("data-auto")));
      extrasEl.appendChild(row);
    }
  }
  // Valores de la serie k (0 = la fila de arriba)
  function valoresFila(k, v) {
    if (!extrasEl || k <= 0) return v;
    const row = extrasEl.children[k - 1];
    if (!row) return v;
    const out = { ...v }, r = row.querySelector(".r-reps").value.trim(), kg = row.querySelector(".r-kg").value.trim();
    if (kg !== "" && !row.querySelector(".r-kg").hidden) { const x = parseFloat(kg.replace(",", ".")); if (x >= 0) { out.pct = enPct ? x : 0; out.pct_ref = enPct && modoPct === "reps" ? "reps" : ""; out.peso = modoPct === "reps" ? 0 : enPct ? kgDePct(id, x) : x; } }
    if (!enMax() && r !== "") {
      if (enTiempo()) { const t = leerSegs(r); if (t > 0) out.tiempo = t; }
      else if (leerRango(r)) { const g = leerRango(r); out.reps = g.min; out.rango_min = g.min; out.rango_max = g.max; }
      else { const n = parseInt(r, 10); if (n > 0) { out.reps = n; out.rango_min = 0; out.rango_max = 0; } }
    }
    return out;
  }
  // La edición solo se confirma con su botón. La foto distingue un cambio pendiente al abrir otra serie.
  let foto = null;
  const fdEl = () => b.querySelector(".in-d");
  const valoresForm = () => [fa.value, fb.value, fc.value, (fdEl() || {}).value || "", vecesEl.value, otroEj.value, modoPct, porTiempo, ...[...formEl.querySelectorAll("input[type=checkbox]")].map(x => x.checked), ...[...formEl.querySelectorAll(".filas-extra input")].map(x => x.value)].join("|");
  function tomarFoto() { foto = valoresForm(); }
  const otraEdicionPendiente = () => !formEl.hidden && foto !== null && valoresForm() !== foto;

  const fa = b.querySelector(".in-a"), fb = b.querySelector(".in-b"), fc = b.querySelector(".in-c"), boton = b.querySelector(".anadir");
  // Fuerza por tiempo (isométricos: plancha, sentadilla isométrica…): el segundo campo pasa a ser el tiempo
  const chkT = b.querySelector(".por-t");
  const enTiempo = () => !!(chkT && chkT.checked);
  const segTxt = t => n0(t) > 0 ? (n0(t) < 60 ? String(n0(t)) : fmtTiempo(t)) : "";
  const ponerPorT = t => {
    if (!chkT) return;
    chkT.checked = t;
    fb.placeholder = t ? "tiempo 45 s" : "reps";
    fb.inputMode = "decimal";   // con coma: «10,12» es una ventana de reps
    fb.setAttribute("aria-label", t ? "Tiempo: 45 son segundos, 2 min o 1,30" : "Repeticiones (o una ventana: 10-12)");
    const por = fb.closest(".ns-fila").querySelector(".por"); if (por) por.textContent = t ? "·" : "×";
    marcarMedida();
  };
  if (chkT) chkT.addEventListener("change", () => { fb.value = ""; ponerPorT(chkT.checked); ponerMax(enMax()); if (!enMax()) fb.focus(); });
  // Máximas repeticiones (AMRAP / al fallo): sin número; la serie queda como «máx»
  const chkMax = b.querySelector(".es-max");
  const enMax = () => !!(chkMax && chkMax.checked);
  const ponerMax = m => {
    if (!chkMax) return;
    chkMax.checked = m;
    if (m) fb.value = "";
    fb.disabled = m;
    fb.placeholder = m ? (enTiempo() ? "máx tiempo" : "máx") : enTiempo() ? "tiempo 45 s" : "reps";
    marcarMedida();
  };
  if (chkMax) chkMax.addEventListener("change", () => ponerMax(chkMax.checked));
  // Selector «Reps · Tiempo · Máx. reps · Máx. tiempo»: una sola elección en vez de dos casillas
  const segM = b.querySelector(".seg-medida");
  // v375 (MEJ-UI-020 L4): etiqueta visible sobre cada campo (data-et en su .paso; el texto lo pone el CSS). No cambia qué se guarda ni el foco
  let rotListo = false;
  function rotular() {
    if (!rotListo) return;
    const et = (el, t) => { const p = el && el.closest(".paso"); if (p) p.dataset.et = t; };
    if (dist) { et(fa, porTiempo ? "Tiempo" : "Distancia"); et(fb, porTiempo ? "Distancia (opc.)" : "Tiempo"); }
    else if (mov) { et(fa, "Reps"); et(fb, "Tiempo"); }
    else { et(fb, enMax() ? "Máx." : enTiempo() ? "Tiempo" : "Reps"); et(fa, modoPct === "reps" ? "% reps" : modoPct === "1rm" ? (medidaDe(id) === "reps" ? "% lastre" : "% 1RM") : "Kg"); et(fdEl(), "Distancia"); }
  }
  function marcarMedida() {   // declarada (no const) para poder llamarla desde ponerPorT antes de llegar aquí
    const seg = b.querySelector(".seg-medida"), cm = b.querySelector(".es-max"), ct = b.querySelector(".por-t");
    if (!seg) return;
    const t = !!(ct && ct.checked), mx = !!(cm && cm.checked);
    const m = mx ? (t ? "maxt" : "maxr") : t ? "t" : "reps";
    seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.m === m)));
    const mb = b.querySelector(".medida-btn");
    if (mb) mb.textContent = { reps: "Reps", t: "⏱ Tiempo", maxr: "Máx. reps", maxt: "Máx. tiempo" }[m] + " ▾";
    rotular();
  }
  // «Reps ▾»: elegir cómo se mide en un menú (más limpio que cuatro botones)
  const medidaBtn = b.querySelector(".medida-btn");
  // Una línea menos: en fuerza, el descanso y OK van junto a «Reps ▾ · Por lado»
  const opsF = b.querySelector(".ops-fuerza"), filaDesc = b.querySelector(".ns-desc");
  // Fuerza: series junto al nombre; fila «[reps] Reps ▾   [peso] kg»; abajo «Por lado · ⏱ descanso · OK»
  // v341: si la ficha manda «por lado», la casilla se ve marcada (y fija, porque lo que se guarda es siempre «por lado»); sin «por lado» en la ficha sigue oculta
  { const cl = b.querySelector(".por-lado"); if (cl) { if (ladoDe(id) && !series.length) cl.checked = true; const mando = ladoDe(id); cl.closest("label").hidden = !mando; if (mando) { cl.checked = true; cl.disabled = true; cl.title = "Marcado en la ficha del ejercicio"; } } }
  if (opsF && tipo === "fuerza" && sinCarga(id) && !series.some(cargaGuardada)) {
    b.classList.add("sin-peso");   // Medidas de la ficha; no se infiere carga por el nombre.
    if (medidaDe(id) === "tiempo" && !series.length) ponerPorT(true);
  }
  if (opsF && medidaBtn) {
    const fila = b.querySelector(".ns-principal");
    fila.querySelectorAll(".x-series, .kg-par").forEach(x => x.remove());
    fb.closest(".paso").after(medidaBtn);
    const vz = b.querySelector(".veces-izq");
    vz.classList.add("veces-cab");
    const cab = b.querySelector(".bloque-cab"), antesDe = cab.querySelector(".ej-resumen, .g-prog, .menu-btn, .quitar");
    if (antesDe) antesDe.before(vz); else cab.appendChild(vz);
    fila.classList.add("fila-fuerza");
    // Una fila por serie (pirámides, series distintas): la 1.ª es la de arriba; las demás la siguen hasta que las cambias
    extrasEl = document.createElement("div");
    extrasEl.className = "filas-extra";
    fila.after(extrasEl);
    vecesEl.addEventListener("input", () => pintarFilas(null));
    [fa, fb].forEach(x => x.addEventListener("input", () => extrasEl.querySelectorAll(".fila-x[data-auto]").forEach(row => {
      row.querySelector(".r-reps").value = fb.value; row.querySelector(".r-kg").value = fa.value;
    })));
  }
  // v262 (MEJ-MEDIDA-001): fuerza con distancia (pasos de granjero, trineo…): campo de metros delante de las reps/tiempo si la ficha
  // admite distancia o si alguna serie de esta tarjeta ya la tiene (nunca se ocultan datos guardados). Con medidas propias en la ficha,
  // se ocultan los campos que no admite (sin carga: sin kg; sin repeticiones: el campo pasa a tiempo; sin reps ni tiempo: solo distancia)
  const propiasF = medidasPropias(id);
  if (opsF && tipo === "fuerza" && (admite(id, "distancia") || series.some(conDistFuerza))) {
    const t = document.createElement("template");
    t.innerHTML = paso('<input class="in-d" inputmode="decimal" placeholder="distancia (' + (enKm() ? "km" : "m") + ')" aria-label="Distancia en ' + UD() + '" autocomplete="off" enterkeyhint="next">');
    fb.closest(".paso").before(t.content.firstElementChild);
    b.classList.add("con-dist");
  }
  if (opsF && propiasF.length) {
    if (!propiasF.includes("carga") && !series.some(cargaGuardada)) b.classList.add("sin-peso"); else b.classList.remove("sin-peso");   // la ficha manda sobre la medida de progreso
    if (!propiasF.includes("reps") && propiasF.includes("tiempo") && !series.some(x => n0(x.reps) > 0)) ponerPorT(true);   // v371: también con series ya hechas, si ninguna tiene repeticiones
    if (!propiasF.includes("reps") && !propiasF.includes("tiempo") && !series.some(x => n0(x.reps) > 0 || n0(x.tiempo) > 0)) { b.classList.add("solo-dist"); fb.closest(".paso").hidden = true; if (medidaBtn) medidaBtn.hidden = true; }
  }
  if (mov && propiasF.length) {
    const sinR = !propiasF.includes("reps") && !series.some(x => n0(x.reps) > 0), sinT = !propiasF.includes("tiempo") && !series.some(x => n0(x.tiempo) > 0);
    if (sinR) fa.closest(".paso").hidden = true;
    if (sinT) fb.closest(".paso").hidden = true;
    if (sinR || sinT) { const o = b.querySelector(".ns-principal .por"); if (o) o.hidden = true; }
  }
  if (opsF && filaDesc) {
    filaDesc.classList.add("desc-en-ops"); opsF.appendChild(filaDesc);
    // Descanso con su icono delante y un ejemplo corto que se lee entero
    const ic = document.createElement("span"); ic.className = "desc-ic"; ic.textContent = "Descanso"; ic.setAttribute("aria-hidden", "true");   // v375: etiqueta clara (antes «⏱» y «desc.»)
    { const w = document.createElement("label"); w.className = "desc-c"; fc.before(w); w.append(ic, fc); }   // la etiqueta va ENCIMA del campo (no en línea: empujaba «Guardar» a otra fila)
    fc.placeholder = "1:30";
  }
  if (medidaBtn) medidaBtn.addEventListener("click", () => menuMedida(id, m => b.querySelector('.seg-medida [data-m="' + m + '"]').click(), series.some(x => n0(x.reps) > 0)));
  marcarMedida();
  if (segM) segM.addEventListener("click", ev => {
    const x = ev.target.closest("button[data-m]");
    if (!x) return;
    const m = x.dataset.m, t = m === "t" || m === "maxt", mx = m === "maxr" || m === "maxt";
    if (t !== enTiempo()) fb.value = "";
    ponerPorT(t); ponerMax(mx);
    if (!mx) fb.focus();
    guardarBor();
  });
  const modo = b.querySelector(".modo"), calc = b.querySelector(".calc"), opBilbo = b.querySelector(".bilbo-op"), chkBilbo = b.querySelector(".es-bilbo");
  let enPct = false, modoPct = "";   // v345: modoPct = "" (kg) · "1rm" (% del 1RM / de lastre) · "reps" (% del máximo de repeticiones)
  // Carrera y natación: por metros (con tiempo opcional) o por tiempo (con metros opcionales)
  const modoDist = b.querySelector(".modo-dist");
  let porTiempo = false;
  rotListo = true; rotular();   // v375: ya existen modoPct y porTiempo (antes daba «Cannot access porTiempo before initialization» en carrera)
  const ponerPorTiempo = t => {
    porTiempo = t;
    if (!modoDist) return;
    modoDist.textContent = t ? "min" : "m";
    modoDist.classList.toggle("activo", t);
    fa.placeholder = t ? "tiempo 40" : UD();
    fa.inputMode = "decimal";
    fa.removeAttribute("pattern");
    fa.setAttribute("aria-label", t ? "Tiempo (minutos y segundos)" : "Distancia en " + UD());
    rotular();
    fb.placeholder = t ? UD() + " (opcional)" : "tiempo 3,40";
    fb.inputMode = "decimal";
    fb.setAttribute("aria-label", t ? "Distancia en " + UD() + " (opcional)" : "Tiempo (minutos y segundos)");
  };
  if (modoDist) modoDist.addEventListener("click", () => { const x = fa.value; ponerPorTiempo(!porTiempo); fa.value = fb.value; fb.value = x; fa.focus(); pintarObjetivo(); });
  // MEJ-RIT-001 (v335): «Ritmo/km» (min : seg) enlazado con el tiempo y la distancia en Semana (carrera, al crear y al editar). El dato guardado sigue siendo el tiempo y la
  // distancia: el ritmo es DERIVADO (s/km = tiempo × 1000 / metros) y nunca se guarda ni se calcula al abrir. Solo la edición explícita enlaza: tiempo → ritmo; ritmo → tiempo
  // (se escribe en su campo); distancia → el tiempo se conserva y el ritmo se actualiza. Sin distancia, la fila no se muestra. Guarda contra reentrada para no hacer bucles.
  let enlazando = false;
  const ritmoEl = tipo === "carrera" ? (() => {
    const fila = document.createElement("div");
    fila.className = "ns-ritmo"; fila.hidden = true;
    fila.innerHTML = '<span class="ns-ritmo-et">Ritmo/km</span><span class="ns-ritmo-c"><input class="in-rm" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" placeholder="0" aria-label="Ritmo: minutos por kilómetro"><span class="ns-ritmo-dp" aria-hidden="true">:</span><input class="in-rs" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" placeholder="00" aria-label="Ritmo: segundos"></span><span class="ns-ritmo-u">min/km</span>';
    b.querySelector(".ns-principal").after(fila);
    return { fila, mm: fila.querySelector(".in-rm"), ss: fila.querySelector(".in-rs") };
  })() : null;
  const campoDist = () => porTiempo ? fb : fa, campoCrono = () => porTiempo ? fa : fb;
  function sincRitmo() {   // ritmo mostrado = derivado de lo escrito/guardado (solo escribe en las casillas del ritmo)
    if (!ritmoEl || enlazando) return;
    const d = leerDist(campoDist().value), t = leerTiempo(campoCrono().value);
    ritmoEl.fila.hidden = !(d > 0);
    const r = d > 0 && t > 0 && isFinite(t) ? Math.round(t * 1000 / d) : 0, ok = r > 0 && Math.floor(r / 60) <= 99;
    ritmoEl.mm.value = ok ? String(Math.floor(r / 60)) : ""; ritmoEl.ss.value = ok ? String(r % 60).padStart(2, "0") : "";
  }
  if (ritmoEl) {
    const { mm, ss } = ritmoEl;
    const aTiempo = () => {   // ritmo editado → tiempo = ritmo × distancia / 1000 (solo con distancia y ritmo válidos)
      const d = leerDist(campoDist().value), r = (parseInt(mm.value, 10) || 0) * 60 + (parseInt(ss.value, 10) || 0);
      if (!(d > 0) || !(r > 0)) return;
      const t = Math.round(r * d / 1000);
      if (!(t > 0)) return;
      const campo = campoCrono();
      enlazando = true;
      try { campo.value = fmtTiempo(t); campo.dispatchEvent(new Event("input", { bubbles: true })); } finally { enlazando = false; }
    };
    mm.addEventListener("input", () => { mm.value = mm.value.replace(/\D/g, "").slice(0, 2); if (mm.value.length === 2) ss.focus(); aTiempo(); });
    ss.addEventListener("input", () => { ss.value = normalizarRitmoSeg(ss.value); aTiempo(); });
    ss.addEventListener("blur", () => { if (ss.value.length === 1) ss.value = "0" + ss.value; });
    mm.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); ss.focus(); } });
    ss.addEventListener("keydown", e => {
      if (e.isComposing) return;
      if (e.key === "Enter") { e.preventDefault(); fc.focus(); }
      else if (e.key === "Backspace" && ss.value === "") { e.preventDefault(); mm.focus(); mm.setSelectionRange(mm.value.length, mm.value.length); }
    });
    [mm, ss].forEach(x => x.addEventListener("paste", e => {
      e.preventDefault();
      const t = ((e.clipboardData && e.clipboardData.getData("text")) || "").trim(); let x2;
      if ((x2 = t.match(/^(\d{1,2}):([0-5]\d)$/))) { mm.value = x2[1]; ss.value = x2[2]; }
      else if (/^\d{3,4}$/.test(t) && Number(t.slice(-2)) <= 59) { mm.value = t.slice(0, -2); ss.value = t.slice(-2); }
      else { setEstado("No se pudo pegar ese ritmo. Usa minutos y segundos como 4:30 o 430, con segundos de 00 a 59.", true); return; }
      aTiempo();
    }));
  }
  if (dist) { [fa, fb, fc].forEach(x => x.addEventListener("input", pintarObjetivo)); b.querySelector(".veces").addEventListener("input", pintarObjetivo); }
  // − y +: kg (o %) y reps en fuerza; metros y segundos en carrera y natación
  b.querySelectorAll(".paso:not(.paso-veces)").forEach(p => {
    const inp = p.querySelector("input");
    p.querySelectorAll("button").forEach(x => x.addEventListener("click", () => {
      const clase = inp.classList.contains("in-d") ? "dm" : mov ? (inp === fa ? "reps" : "s") : !dist && inp === fb && enTiempo() ? "s" : inp === fa ? (dist ? (porTiempo ? "t" : "m") : (enPct ? "pct" : "kg")) : (dist ? (porTiempo ? "m" : "t") : "reps");
      ajustarCampo(inp, clase, x.classList.contains("mas") ? 1 : -1);
      pintarCalc();
    }));
  });
  // v260 (MEJ-SEM-002): − y + del número de series iguales que se crearán (1–50). Solo cambian ese número: reps, carga, tiempo,
  // distancia y descanso no se tocan. Al editar series ya guardadas, − no baja del número de series guardadas (bajar de ahí y pulsar OK
  // las borraría; escribirlo a mano sigue funcionando como antes). El evento «input» repinta las filas por serie y el objetivo, como al escribir
  { const pv = b.querySelector(".paso-veces");
    if (pv) pv.querySelectorAll("button").forEach(x => x.addEventListener("click", e => {
      e.preventDefault();
      const guardadas = modoForm === "grupo" ? series.filter(s => !s.calentamiento).length : 0;
      const minimo = Math.max(1, guardadas), actual = Math.min(50, Math.max(1, parseInt(vecesEl.value, 10) || 1));
      const nuevo = Math.min(50, Math.max(minimo, actual + (x.classList.contains("mas") ? 1 : -1)));
      if (nuevo === parseInt(vecesEl.value, 10)) return;
      vecesEl.value = String(nuevo);
      vecesEl.dispatchEvent(new Event("input", { bubbles: true }));
    })); }
  // Objetivo orientativo mientras planificas: cuenta cuántas series añades y su recuperación
  function pintarObjetivo() {
    sincRitmo();   // v335: el ritmo se deriva siempre de lo que hay en tiempo y distancia
    if (!calc) return;
    if (tipo !== "carrera") { calc.textContent = ""; return; }
    const m = leerDist((porTiempo ? fb : fa).value);
    const rec = leerRecuperacion(fc.value) || { descanso: 0, rec_dist: 0 };
    const veces = parseInt(b.querySelector(".veces").value, 10) || 1;
    const nuevas = Array.from({ length: veces }, (_, k) => ({ id: "nueva-" + k, fecha: dia.id, orden: Date.now() + k, ejercicio_id: id, distancia: m, tiempo: 0, hecha: false, descanso: rec.descanso, rec_dist: rec.rec_dist }));
    const o = objetivoSerie(nuevas[0], nuevas);
    calc.textContent = o ? "Orientativo: " + textoObjetivo(o) : "";
  }
  const pintarCalc = () => {
    if (!calc) return;
    if (dist) { pintarObjetivo(); return; }
    if (!enPct) { const d = usaBarra(id) ? textoDiscos(parseFloat((fa.value || "").replace(",", "."))) : ""; calc.textContent = d ? d[0].toUpperCase() + d.slice(1) : ""; return; }
    const vPct = parseFloat((fa.value || "").replace(",", "."));
    if (modoPct === "reps") {   // v345: objetivo en repeticiones; la sugerencia va de marcador en el campo de reps y no se guarda sola
      calc.textContent = textoPctRepsForm(id, vPct);
      const tr = vPct > 0 ? textoPctReps(id, vPct) : null;
      fb.placeholder = tr && tr.reps > 0 ? String(tr.reps) : "reps (opcional)";
      return;
    }
    calc.textContent = textoPctForm(id, vPct);   // v338: objetivo · sugerido
  };
  // v345: el botón de unidad elige entre las opciones de modosPct (en los medidos por repeticiones: «kg», «% reps», «% lastre»). Acepta los booleanos de antes.
  const ponerModo = m => {
    const antes = modoPct;
    modoPct = m === true ? "1rm" : m === false || !m ? "" : m;
    enPct = !!modoPct;
    if (antes === "reps" && modoPct !== "reps" && !enTiempo() && !enMax()) fb.placeholder = "reps";
    if (!modo) return;
    const reps = medidaDe(id) === "reps";
    b.classList.toggle("pct-reps", modoPct === "reps");   // con el % de repeticiones el campo del % se ve aunque la ficha no admita carga
    b.classList.toggle("modo-reps", reps && tipo === "fuerza");
    modo.textContent = etiquetaModoPct(id, modoPct, b.classList.contains("sin-peso"));
    modo.classList.toggle("activo", enPct);
    modo.setAttribute("aria-label", reps ? "Unidad: kg, % del máximo de repeticiones o % del 1RM de lastre" : "Cambiar entre kg y % del 1RM");
    fa.placeholder = enPct ? marcadorModoPct(id, modoPct) : "peso";
    fa.setAttribute("aria-label", modoPct === "reps" ? "Porcentaje del máximo de repeticiones" : modoPct === "1rm" ? (reps ? "Porcentaje del 1RM de lastre" : "Porcentaje del 1RM") : "Peso en kg");
    rotular();
    pintarCalc();
  };
  // La recuperación solo se copia de una serie de este mismo día: cada entrenamiento la ajusta
  let fbTocado = false;   // v351: ¿ha escrito el usuario en el campo de reps? (lo rellenado automáticamente con la última serie no cuenta)
  fb.addEventListener("input", () => { fbTocado = true; });
  const rellenarCon = (s, conRec) => {
    fbTocado = false;
    if (tipo === "fuerza") b.classList.toggle("sin-peso", !cargaVisible());
    if (dist) {
      const t = !(n0(s.distancia) > 0) && n0(s.tiempo) > 0, m = distCampo(s.distancia), ti = n0(s.tiempo) > 0 ? fmtTiempo(s.tiempo) : "";
      ponerPorTiempo(t);
      fa.value = t ? ti : m;
      fb.value = t ? m : ti;
    }
    else if (mov) { fa.value = n0(s.reps) || ""; fb.value = n0(s.tiempo) > 0 ? (n0(s.tiempo) < 60 ? String(n0(s.tiempo)) : fmtTiempo(s.tiempo)) : ""; b.querySelector(".por-lado").checked = (modoForm === "editar" && !!s.por_lado) || ladoDe(id); }   // v271: una serie nueva toma «por lado» de la ficha, no de la anterior
    else {
      const t = ((n0(s.tiempo) > 0 || !!s.max_tiempo) && !(n0(s.reps) > 0)) || (!(n0(s.reps) > 0) && !admite(id, "reps") && admite(id, "tiempo"));
      ponerPorT(t);
      if (fdEl()) fdEl().value = distCampo(s.distancia);   // v262
      if (n0(s.pct) > 0 && !s.ciclo_id) { ponerModo(esPctReps(s) ? "reps" : "1rm"); fa.value = num(s.pct); }
      else { ponerModo(""); const kg = pesoMostrado(s); fa.value = kg > 0 ? num(kg) : ""; }
      fb.value = t ? segTxt(s.tiempo) : n0(s.reps) || "";
      if (!t && esPctReps(s) && modoForm !== "editar") fb.value = "";   // v351: una serie nueva que copia la última «% reps» no hereda sus reps
      if (!t && esRango(s) && !hecha(s)) { fb.value = modoForm === "editar" ? "" : rangoTxt(s); if (modoForm === "editar") setTimeout(() => { fb.placeholder = rangoTxt(s) + ": ¿cuántas?"; }, 0); }
      if (b.querySelector(".por-lado")) b.querySelector(".por-lado").checked = (modoForm === "editar" && !!s.por_lado) || ladoDe(id);   // v271
      const esMax = !(n0(s.reps) > 0) && !(n0(s.tiempo) > 0) && !(n0(s.distancia) > 0) && !s.ciclo_id;
      // Completar una serie «máx» pendiente: se apunta lo que salió (reps o segundos)
      if (esMax && modoForm === "editar") { ponerMax(false); fb.placeholder = t ? "¿cuántos segundos?" : "¿cuántas reps?"; }
      else ponerMax(esMax);
    }
    fc.value = conRec ? recTexto(s) : "";
    pintarCalc();
  };
  if (modo) {
    const aplicarModo = sig => {   // v375: la elección del menú (antes, la siguiente del ciclo)
      if (sig === modoPct) return;
      const v = parseFloat((fa.value || "").replace(",", ".")), ref = rmPersonal(id);
      if (sig === "1rm" && modoPct === "") { ponerModo("1rm"); fa.value = v > 0 && ref ? num(Math.round(v / ref * 100)) : ""; }
      else if (sig === "" && modoPct === "1rm") { const kg = v > 0 ? kgDePct(id, v) : 0; ponerModo(""); fa.value = kg ? num(kg) : ""; }
      else { ponerModo(sig); fa.value = ""; if (sig === "reps" && !fbTocado && !enTiempo() && !enMax() && !(modoForm === "editar" && editando && hecha(editando))) fb.value = ""; }   // v351: «% reps» no vuelca las reps de la última serie
      pintarCalc();
    };
    modo.addEventListener("click", () => menuUnidad(id, modoPct, b.classList.contains("sin-peso"), aplicarModo));
    fa.addEventListener("input", pintarCalc);
    ponerModo(modoPct);   // v345: etiqueta inicial según el ejercicio (en los medidos por repeticiones sin carga: «reps») y botón visible
  }
  // Bilbo: si el ejercicio tiene un ciclo activo, se puede marcar la serie como Bilbo con el peso que toca
  const ciclo = dist ? null : cicloActivo(id);
  if (ciclo && opBilbo) {
    const ses = sesionesBilbo(ciclo), u = ses[ses.length - 1];
    opBilbo.hidden = false;
    opBilbo.querySelector("span").textContent = "Serie Bilbo · sesión " + (ses.length + 1) + " · " + num(pesoBilbo(id)) + " kg";
    chkBilbo.addEventListener("change", () => {
      if (chkBilbo.checked) { ponerModo(""); fa.value = num(pesoBilbo(id)); fb.value = ""; fb.placeholder = "reps máx"; fb.focus(); }
      else fb.placeholder = "reps";
    });
    if (u && u.reps > 0 && u.reps <= n0(ciclo.reps_reset)) {
      const a = document.createElement("p");
      a.className = "aviso-bilbo";
      a.textContent = "Bilbo: la última sesión fue de " + u.reps + " repeticiones. Toca resetear el ciclo (en la ficha del ejercicio).";
      b.querySelector(".series").before(a);
    }
  }
  const terminar = () => pintarBloques(true);

  const ol = b.querySelector(".series");
  function abrirSerie(s, li, enfocar = true) {
    abrirForm(); ponerModoForm("editar"); editando = s;
    rellenarCon(s, true);
    if (chkBilbo) chkBilbo.checked = !!s.ciclo_id;
    if (s.ciclo_id === "auto") { fb.value = ""; fb.placeholder = "reps máx"; }
    boton.textContent = "✓ Guardar";   // v356: antes «✓ Guardar N» (N era el nº de serie y no se entendía); más largo desbordaba la tarjeta a 320–390 px
    b.querySelector(".desmarcar").hidden = !hecha(s);
    b.querySelector(".desmarcar").onclick = () => { delete borradores[claveBor]; desmarcar(s); };
    ol.querySelectorAll("li").forEach(x => x.classList.remove("editando")); li.classList.add("editando");
    tomarFoto(); if (enfocar) fa.focus();
  }
  let numero = 0;
  series.forEach(s => {
    if (!s.calentamiento) numero++;
    const nSerie = numero;   // el número de esta serie (numero sigue creciendo en el bucle)
    const etqSerie = s.calentamiento ? "calentamiento " + series.slice(0, series.indexOf(s) + 1).filter(x => x.calentamiento).length : "serie " + numero;   // v356: texto de las etiquetas accesibles
    const li = document.createElement("li");
    const planificada = !hecha(s);
    li.className = (planificada ? "plan" : "") + (s.calentamiento ? " calent" : "");
    li.innerHTML = '<span class="n"></span><button type="button" class="sv"><span class="sv-p"></span></button><button type="button" class="borrar">✕</button>';
    const marca = li.querySelector(".n");
    if (planificada) {
      // Círculo para marcarla como hecha tal cual estaba planificada
      const c = document.createElement("button");
      c.type = "button"; c.className = "marcar"; c.textContent = "";
      c.setAttribute("aria-label", (s.calentamiento ? "Marcar como hecho el " : "Marcar como hecha la ") + etqSerie);
      c.addEventListener("click", () => {
        if (s.ciclo_id === "auto" || (tipo === "fuerza" && pideDato(s))) { li.querySelector(".sv").click(); return; }   // en Bilbo y en «máx» hay que apuntar lo que salió
        marcarHecha(s, { ...s, hecha: true, peso: pesoMostrado(s) });
      });
      marca.replaceWith(c);
    } else marca.replaceWith(botonHecha(s, s.calentamiento ? "C" : String(numero), s.calentamiento ? "serie de calentamiento" : "serie " + numero));
    li.querySelector(".sv-p").textContent = (s.calentamiento ? "Calent. · " : "") + serieTexto(s);
    if (descTexto(s)) { const d = document.createElement("span"); d.className = "desc"; d.textContent = descTexto(s); li.querySelector(".sv").appendChild(d); }
    if (dist && textoPulso(s)) { const d = document.createElement("span"); d.className = "desnivel"; d.textContent = textoPulso(s); li.querySelector(".sv").appendChild(d); }
    if (dist && textoDesnivel(s)) { const d = document.createElement("span"); d.className = "desnivel" + (conDesnivel(s) ? " fuerte" : ""); d.textContent = textoDesnivel(s); li.querySelector(".sv").appendChild(d); }
    if (!dist && usaBarra(id) && textoDiscos(pesoMostrado(s))) { const d = document.createElement("span"); d.className = "discos"; d.textContent = textoDiscos(pesoMostrado(s)); li.querySelector(".sv").appendChild(d); }
    if (planificada && tipo === "carrera") { const o = objetivoSerie(s); if (o) { const ob = document.createElement("span"); ob.className = "objetivo"; ob.textContent = textoObjetivo(o); li.querySelector(".sv").appendChild(ob); } }
    // v262: serie de distancia con líneas de detalle (descanso, pulso, desnivel, objetivo): en el móvil se presenta como ficha (solo CSS;
    // mismos datos y mismas acciones de editar, borrar y reordenar)
    if (dist && li.querySelector(".sv").children.length > 1) li.classList.add("fila-dist");
    li.querySelector(".sv").setAttribute("aria-label", (planificada ? "Completar" : "Editar") + " " + etqSerie + ": " + serieTexto(s));
    li.querySelector(".sv").addEventListener("click", () => {
      if (otraEdicionPendiente() && editando?.id !== s.id) { setEstado("Guarda o cancela la edición antes de abrir otra serie"); return; }
      if (!formEl.hidden && editando?.id === s.id) return;
      abrirSerie(s, li); guardarBor();
    });
    li.querySelector(".borrar").setAttribute("aria-label", "Borrar " + etqSerie);
    if (prs.has(s.id)) { const p = document.createElement("span"); p.className = "pr"; p.textContent = "PR"; p.title = "Récord personal"; li.querySelector(".sv").after(p); }
    li.querySelector(".borrar").addEventListener("click", () => borrarSerie(s));
    li.dataset.sid = s.id;
    mantenerPulsado(li, () => { if (!selSeries) empezarSelSeries(dia, s.id); });   // mantener pulsada una serie: elegir varias para agruparlas
    if (series.length > 1) li.appendChild(asaArrastre(li, () => [...ol.querySelectorAll(":scope > li[data-sid]")], n => reordenar(n.map(x => [db.series[x.dataset.sid]]), "Serie movida"), "Serie " + (s.calentamiento ? "de calentamiento" : numero)));
    ol.appendChild(li);
  });

  if (series.length) {
    const mas = document.createElement("button");
    mas.type = "button";
    mas.className = "enlace mas-serie";
    mas.textContent = "+ Serie";
    mas.setAttribute("aria-label", "Añadir otra serie de " + (ej.nombre || "este ejercicio"));
    mas.addEventListener("click", () => { if (otraEdicionPendiente()) { setEstado("Guarda o cancela la edición antes de añadir otra serie"); return; } abrirForm(); ponerModoForm("una"); tomarFoto(); guardarBor(); fa.focus(); });
    ol.after(mas);
  }
  // Calentamiento pendiente: Bilbo en cualquier fecha; resto de fuerza conserva sus condiciones.
  const pasosCalent = sugerenciaCalent(dia.id, id, series);
  if (pasosCalent) {
    const cal = document.createElement("div");
    cal.className = "calent-sug";
    cal.innerHTML = '<span class="cs-t"></span><span class="cs-b"><button type="button" class="nav-btn cs-no">No</button><button type="button" class="anadir cs-si">Añadir</button></span>';
    cal.querySelector(".cs-t").textContent = textoCalent(pasosCalent);
    cal.querySelector(".cs-si").disabled = !pasosCalent.length;
    cal.querySelector(".cs-si").addEventListener("click", () => aceptarCalent(dia.id, id, grupo, series, pasosCalent));
    cal.querySelector(".cs-no").addEventListener("click", () => { rechazarCalent(dia.id, id, series); pintarDia(dia); });
    ol.after(cal);
  }
  // Rellena con la primera serie pendiente, o con la última hecha de este ejercicio
  const pendiente = series.find(s => !hecha(s)), ultDelDia = series[series.length - 1];
  const ult = pendiente || ultDelDia || historia[historia.length - 1];
  if (ult) rellenarCon(ult, ult === pendiente || ult === ultDelDia);
  else if (dist && distDeNombre(ej.nombre)) { fa.value = distCampo(distDeNombre(ej.nombre)); sincRitmo(); }   // v336: con la distancia por defecto la fila «Ritmo/km» ya se muestra (vacía)
  if (chkBilbo && pendiente && pendiente.ciclo_id) { chkBilbo.checked = true; fb.value = ""; fb.placeholder = "reps máx"; }
  // Borrador: lo escrito sin pulsar OK no se pierde aunque el día se vuelva a pintar (al añadir o mover otro ejercicio)
  const claveBor = dia.id + "|" + (grupo || "") + "|" + idK + "|" + (parte || "");
  const guardarBor = () => {
    if (formEl.hidden) return;
    borradores[claveBor] = { a: fa.value, b: fb.value, c: fc.value, d: (fdEl() || {}).value || "", v: vecesEl.value, modo: modoForm, sid: editando?.id, foto,
      t: enTiempo(), max: enMax(), pct: modoPct, porTiempo, checks: [...formEl.querySelectorAll("input[type=checkbox]")].map(x => x.checked),
      filas: extrasEl ? [...extrasEl.children].map(row => ({ r: row.querySelector(".r-reps").value, kg: row.querySelector(".r-kg").value, auto: row.hasAttribute("data-auto"), hecha: !!row.dataset.hecha })) : [],
      otro: otroEj.value, cambiar: !cambiarEl.hidden };
  };
  const bor = borradores[claveBor];
  if (bor && (bor.modo !== "editar" || series.some(x => x.id === bor.sid))) {
    if (bor.modo === "editar") {
      const s = series.find(x => x.id === bor.sid); abrirSerie(s, ol.querySelector('li[data-sid="' + CSS.escape(s.id) + '"]'), false);
    } else if (bor.modo === "grupo") abrirGrupo(false);
    else { abrirForm(); ponerModoForm("una"); }
    ponerPorT(!!bor.t); ponerMax(!!bor.max); ponerModo(typeof bor.pct === "string" ? bor.pct : !!bor.pct); ponerPorTiempo(!!bor.porTiempo);
    fa.value = bor.a; fb.value = bor.b; fc.value = bor.c; vecesEl.value = bor.v;
    if (fdEl()) fdEl().value = bor.d;
    [...formEl.querySelectorAll("input[type=checkbox]")].forEach((x, k) => { x.checked = bor.checks[k]; });
    if (bor.modo === "grupo" && extrasEl) pintarFilas([{ r: fb.value, kg: fa.value }, ...bor.filas]);
    otroEj.value = bor.otro; cambiarEl.hidden = !bor.cambiar;
    if (bor.cambiar) b.querySelector(".cambiar-ej-btn").hidden = true;
    marcarMedida(); pintarCalc(); foto = bor.foto; borradores[claveBor] = bor; b.classList.add("con-borrador");
  } else if (bor) delete borradores[claveBor]; // la serie eliminada no se recrea desde un borrador
  if (!series.length && foto === null) tomarFoto();
  // Cancelar, como en otras apps: un ejercicio recién añadido (sin series) se quita; uno que ya existía se queda
  // tal cual estaba, sin aplicar cambios, y sale del modo edición
  b.querySelector(".cancelar-form").addEventListener("click", () => {
    foto = null;
    delete borradores[dia.id + "|" + (grupo || "") + "|" + idK + "|" + (parte || "")];
    if (!series.length) { quitarEspera(dia.id, idK); avisoDeshacer((ej.nombre || "Ejercicio") + " quitado", null); }
    pintarBloques(true);
  });
  // Delegación: incluye filas extra y cambios por botones/menús, sin escribir en db.
  ["input", "change", "click"].forEach(tipo => b.addEventListener(tipo, () => { if (b.isConnected) guardarBor(); }));
  confirmarSemanaConBoton(formEl);
  [fa, fb, fc].forEach((inp, k, todos) => {
    inp.addEventListener("focus", () => inp.select());
    if (k < 2) inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); todos[k + 1].focus(); } });
  });
  // Lee los campos; null (y el foco en el campo que falla) si algo no vale
  const leerValores = () => {
    const rec = leerRecuperacion(fc.value);
    if (!rec) { fc.focus(); return null; }
    const v = { peso: 0, reps: 0, pct: 0, pct_ref: "", ciclo_id: "", por_lado: false, max_tiempo: false, distancia: 0, tiempo: 0, descanso: rec.descanso, rec_dist: rec.rec_dist };
    if (dist) {
      const metros = porTiempo ? fb : fa, crono = porTiempo ? fa : fb;
      v.distancia = leerDist(metros.value);
      v.tiempo = leerTiempo(crono.value);
      if (isNaN(v.tiempo)) { crono.focus(); return null; }
      if (!(v.distancia > 0) && !(v.tiempo > 0)) { fa.focus(); return null; }
    } else if (mov) {
      v.reps = parseInt(fa.value, 10) || 0;
      v.tiempo = leerSegs(fb.value);
      if (isNaN(v.tiempo)) { fb.focus(); return null; }
      if (!(v.reps > 0) && !(v.tiempo > 0)) { fa.focus(); return null; }
      v.por_lado = b.querySelector(".por-lado").checked || ladoDe(id);
    } else {
      const x = parseFloat((fa.value.trim() || "0").replace(",", "."));
      v.pct = enPct ? x : 0;
      v.pct_ref = enPct && modoPct === "reps" ? "reps" : "";   // v345: la referencia viaja siempre con el %
      v.peso = modoPct === "reps" ? 0 : enPct ? kgDePct(id, x) : x;   // un % de repeticiones nunca calcula kg
      if (modoPct === "reps" && !cargaVisible()) { const e0 = modoForm === "editar" && editando ? editando : null; v.peso = e0 ? n0(e0.peso) : 0; }
      else if (!cargaVisible()) { const e0 = modoForm === "editar" && editando ? editando : null; v.peso = e0 ? n0(e0.peso) : 0; v.pct = e0 ? n0(e0.pct) : 0; v.pct_ref = e0 ? pctRefDe(e0) : ""; }   // v271: el kg oculto no se guarda
      v.ciclo_id = chkBilbo && chkBilbo.checked && ciclo ? ciclo.id : "";
      v.por_lado = !!(b.querySelector(".por-lado") || {}).checked || ladoDe(id);
      v.rango_min = 0; v.rango_max = 0;
      if (!(x >= 0) || (enPct && !(x > 0))) { fa.focus(); return null; }   // v251: en % sin 1RM se guarda el % (sin kg)
      // v262: distancia en fuerza. Con metros, las reps o el tiempo son opcionales (el tiempo se apunta al hacerla, si se mide)
      const fd = fdEl();
      if (fd) { v.distancia = leerDist(fd.value); if (fd.value.trim() && !(v.distancia > 0)) { fd.focus(); return null; } }
      const soloDist = v.distancia > 0 && !fb.value.trim() && !enMax();
      if (b.classList.contains("solo-dist") && !(v.distancia > 0)) { fd.focus(); return null; }
      if (soloDist) { v.reps = 0; v.tiempo = 0; v.ciclo_id = ""; }
      else if (enTiempo()) {
        v.reps = 0; v.ciclo_id = "";
        if (enMax() || /^\s*m[aá]x/i.test(fb.value)) { v.tiempo = 0; v.max_tiempo = true; }   // aguantar el máximo
        else { v.tiempo = leerSegs(fb.value); if (!(v.tiempo > 0)) { fb.focus(); return null; } }
      } else if (enMax() || /^\s*(m[aá]x|amrap|fallo)/i.test(fb.value)) {
        v.reps = 0; v.max_reps = true;   // máximas repeticiones
      } else if (chkBilbo && chkBilbo.checked && !fb.value.trim()) {
        v.reps = 0;   // Bilbo: se planifica «reps máx» y al hacerla se apuntan las que salieron
      } else if (leerRango(fb.value)) {
        const g = leerRango(fb.value);
        v.reps = g.min; v.rango_min = g.min; v.rango_max = g.max;   // ventana: queda pendiente hasta apuntar las que salieron
      } else if (modoPct === "reps" && !fb.value.trim()) {
        v.reps = 0;   // v345: % del máximo de repeticiones planificado: las reps se apuntan al hacerla (la sugerencia no se guarda)
      } else {
        v.reps = parseInt(fb.value, 10);
        if (!(v.reps > 0)) { fb.focus(); return null; }
      }
    }
    return v;
  };
  // Días pasados: se apunta como hecho; hoy y días futuros: quedan pendientes para marcarlas una a una
  const nuevaHecha = dia.id < iso(new Date());
  // v352: serie PREVISTA en «% reps» con el campo de reps vacío y con máximo de repeticiones (manual o estimado): se guardan las reps sugeridas (foto del momento; no se recalcula nunca).
  const sugReps = v => (!v || dist || mov || v.pct_ref !== "reps" || !(n0(v.pct) > 0) || n0(v.reps) > 0 || v.max_reps || v.max_tiempo || v.ciclo_id || fb.value.trim()) ? 0 : (textoPctReps(id, v.pct).reps || 0);
  let sugUsada = 0;
  const conSug = (f, v) => { const n = f.hecha ? 0 : sugReps(v); if (n > 0) { sugUsada = n; return { ...f, reps: n }; } return f; };
  const avisoSug = () => { const n = sugUsada; sugUsada = 0; if (n > 0) setTimeout(() => avisoDeshacer("Repeticiones previstas: " + n + " (sugeridas)", null, false, true), 0); };   // aviso discreto (arriba, sin Deshacer, ~3,5 s); el estado de abajo lo pisan los guardados siguientes
  b.querySelector("form").addEventListener("submit", e => {
    e.preventDefault();
    if (!e.submitter?.matches(".anadir")) return;
    const v = leerValores();
    if (!v) return;
    delete borradores[dia.id + "|" + (grupo || "") + "|" + idK + "|" + (parte || "")];
    if (modoForm === "editar" && editando) {
      // Una serie concreta: se completa (o corrige) con lo escrito; hoy o antes queda hecha
      const fila = { ...editando, ...v, hecha: dia.id <= iso(new Date()) && !(n0(v.rango_max) > 0) };
      // Ventana pendiente: al apuntar las que salieron se conserva la ventana («11 reps de 10-12»)
      if (esRango(editando) && !(n0(v.rango_max) > 0) && n0(v.reps) > 0) { fila.rango_min = editando.rango_min; fila.rango_max = editando.rango_max; }
      // Si era «al máximo», sigue siéndolo aunque ahora tenga lo que salió
      if (editando.max_tiempo && n0(fila.tiempo) > 0) fila.max_tiempo = true;
      if ((editando.max_reps || esMaxSinDato(editando) && !editando.max_tiempo) && n0(fila.reps) > 0) fila.max_reps = true;
      const filaS = conSug(fila, v);
      cambiar("series", filaS);
      terminar(filaS);
      avisoSug();
      if (fila.hecha) avisarSiPR(fila);
      return;
    }
    // La descripción puesta antes de la primera serie pasa a las series (y deja de esperar en este dispositivo)
    const notaNueva = notaDe(series) || esperaNota[dia.id + "|" + idK] || "";
    const letraNueva = series.length ? series.some(x => x.letra_nueva) : !!esperaLetra[dia.id + "|" + idK];
    if (esperaLetra[dia.id + "|" + idK]) { delete esperaLetra[dia.id + "|" + idK]; escribir("espera-letra-v1", esperaLetra); }
    if (esperaNota[dia.id + "|" + idK]) { delete esperaNota[dia.id + "|" + idK]; escribir("espera-nota-v1", esperaNota); }
    const nueva = (k, vk) => ({ id: nuevoId(), fecha: dia.id, ejercicio_id: id, orden: (!series.length && esperaOrden[dia.id + "|" + idK] || Date.now()) + k, grupo, seccion: parte || "", meso_id: "", bloque_id: "", ronda: 0, copia: copia > 1 ? copia : 0, borrado: false, calentamiento: false, nota: notaNueva, letra_nueva: letraNueva, ...(vk || v), ...(sinCarga(id) ? { peso: 0, ...(pctRefDe(vk || v) ? {} : { pct: 0, pct_ref: "" }) } : {}), hecha: nuevaHecha && !(pctRefDe(vk || v) && !(n0((vk || v).reps) > 0)) });   // v345: el % de repeticiones no es carga; sin reps apuntadas queda pendiente
    if (modoForm === "una" || !series.length) {
      const n = modoForm === "una" ? 1 : Math.min(50, Math.max(1, parseInt(vecesEl.value, 10) || 1));
      if (!series.length) {
        // Delante del ejercicio que tenga detrás (el «orden» de la primera serie lo coloca colocarPrimeraSerie)
        for (let k = 0; k < n; k++) cambiar("series", conSug(nueva(k, valoresFila(k, v)), v), true);
      } else {
        const ultimo = Math.max(...series.map(x => n0(x.orden)));
        cambiar("series", conSug({ ...nueva(0), orden: ultimo + 0.5 }, v), true);
      }
      colocarPrimeraSerie(dia.id, idK, grupo, !series.length);
      persistir();
      quitarEspera(dia.id, idK);
      terminar();
      avisoSug();
      return;
    }
    // Editar el ejercicio entero: valores de las pendientes, número de series y, si se pide, otro ejercicio
    const efect = series.filter(x => !x.calentamiento), pend = efect.filter(x => !hecha(x)), hechas = efect.filter(hecha);
    const objetivo = Math.min(50, Math.max(1, parseInt(vecesEl.value, 10) || 1)), destino = otroEj.value || id;
    const aplicar = borrarHechas => {
      const deshacer = series.map(x => ["series", { ...x }]);
      const nuevas = [];
      pend.forEach(x => cambiar("series", { ...x, ...valoresFila(efect.indexOf(x), v), ...(sugReps(v) > 0 ? (sugUsada = sugReps(v), { reps: sugReps(v) }) : {}), ...(sinCarga(id) && !cargaGuardada(x) ? (pctRefDe(v) ? { peso: x.peso } : { peso: x.peso, pct: esPctReps(x) ? v.pct : x.pct, pct_ref: esPctReps(x) ? pctRefDe(v) : pctRefDe(x) }) : {}), hecha: false }, true));   // v345: el % de repeticiones viaja con su referencia   // v271: sin carga, cada pendiente conserva su peso
      if (objetivo > efect.length) {
        const ultimo = Math.max(...series.map(x => n0(x.orden)));
        for (let k = 0; k < objetivo - efect.length; k++) { const f = conSug({ ...nueva(k, valoresFila(efect.length + k, v)), orden: ultimo + (k + 1) / 100, hecha: false }, v); nuevas.push(f); cambiar("series", f, true); }
      } else if (objetivo < efect.length) {
        let sobran = efect.length - objetivo;
        const quitar = pend.slice().reverse().concat(borrarHechas ? hechas.slice().reverse() : []);
        quitar.forEach(x => { if (sobran > 0) { cambiar("series", { ...db.series[x.id], borrado: true }, true); sobran--; } });
      }
      // Otro ejercicio (p. ej. sentadilla → prensa): todas las series de esta tarjeta, hechas incluidas, pasan a él
      if (destino !== id) {
        series.concat(nuevas).forEach(x => { const f = db.series[x.id]; if (f && !f.borrado) cambiar("series", { ...f, ejercicio_id: destino, copia: 0 }, true); });
        quitarEspera(dia.id, destino);
      }
      persistir();
      terminar();
      const sugN = sugUsada; sugUsada = 0;
      avisoDeshacer((destino !== id ? "Cambiado a " + nombreEj(destino) : "Series actualizadas · " + nombreEj(id)) + (sugN > 0 ? " · reps previstas " + sugN + " (sugeridas)" : ""),
        deshacer.concat(nuevas.map(f => ["series", { ...f, borrado: true }])));
    };
    const faltan = efect.length - objetivo - pend.length;
    if (faltan > 0) abrirMenu("¿Quitar también series hechas?", "Para dejar ×" + objetivo + " hay que borrar " + faltan + (faltan === 1 ? " serie hecha" : " series hechas") + ".", [
      { texto: "Borrar " + faltan + (faltan === 1 ? " hecha" : " hechas"), peligro: true, confirmar: "Pulsa otra vez para borrarlas", accion: () => aplicar(true) },
      { texto: "Dejar las hechas (solo quitar pendientes)", accion: () => aplicar(false) }
    ]);
    else aplicar(false);
  });
  return b;
}

// ---------- Bloques: tramos repetidos ×N, mostrados ronda a ronda ----------
// ---------- Agrupar series sueltas en un bloque ×N (y desagrupar) ----------
// El menor patrón que se repite entero (A,B,A,B,A,B → 2); si no se repite, todas en una ronda
function periodoRepetido(claves) {
  for (let p = 1; p <= claves.length / 2; p++) if (claves.length % p === 0 && claves.every((c, i) => c === claves[i % p])) return p;
  return claves.length;
}
let selSeries = null;   // { dia, ids: Set } mientras se eligen series del día para agruparlas
function empezarSelSeries(dia, primera) {
  selSeries = { dia, ids: new Set(primera ? [primera] : []) };
  pintarSelSeries();
  setEstado("Toca las series que quieras agrupar");
}
function salirSelSeries() { selSeries = null; pintarSelSeries(); }
function pintarSelSeries() {
  document.body.classList.toggle("sel-series", !!selSeries);
  document.querySelectorAll(".series li[data-sid]").forEach(li => li.classList.toggle("sel", !!selSeries && selSeries.ids.has(li.dataset.sid)));
  $("selSerBarra").hidden = !selSeries;
  if (!selSeries) return;
  $("selSerN").textContent = selSeries.ids.size + (selSeries.ids.size === 1 ? " serie" : " series");
  $("selSerAgrupar").disabled = selSeries.ids.size < 2;
}
// En modo selección, tocar una serie la marca o desmarca (y no abre su formulario)
document.addEventListener("click", e => {
  if (!selSeries) return;
  const li = e.target.closest(".series li[data-sid]");
  if (!li) return;
  e.preventDefault(); e.stopPropagation();
  if (pulsacionLarga) { pulsacionLarga = false; return; }   // el toque que sigue a mantener pulsado
  const s = db.series[li.dataset.sid];
  if (!s || s.bloque_id || s.fecha !== selSeries.dia.id) return;
  if (selSeries.ids.has(s.id)) selSeries.ids.delete(s.id); else selSeries.ids.add(s.id);
  pintarSelSeries();
}, true);
function agruparSeleccion() {
  const dia = selSeries.dia, elegidas = [...selSeries.ids].map(id => db.series[id]).filter(s => s && !s.borrado && !s.bloque_id);
  if (elegidas.length < 2) return;
  const enDia = elegidas.slice().sort((a, b) => a.orden - b.orden);
  const opcion = (lista, rondas) => {
    const p = rondas ? periodoRepetido(lista.map(s => s.ejercicio_id)) : lista.length, n = lista.length / p;
    const nombres = lista.slice(0, p).map(s => nombreEj(s.ejercicio_id));
    return { lista, p, n, texto: "Superserie ×" + n + " · " + (p > 3 ? nombres.slice(0, 2).join(" + ") + "… (" + p + " tramos)" : nombres.join(" + ")) };
  };
  const aplicar = o => {
    const bloque = nuevoId(), grupo = o.lista[0].grupo || "", huecos = o.lista.map(s => n0(s.orden)).sort((a, b) => a - b);
    const deshacer = o.lista.map(s => ["series", { ...s }]);
    o.lista.forEach((s, i) => cambiar("series", { ...s, bloque_id: bloque, ronda: Math.floor(i / o.p) + 1, grupo, orden: huecos[i] }, true));
    persistir();
    salirSelSeries();
    pintarDia(dia);
    avisoDeshacer("Agrupadas en " + o.texto, deshacer);
  };
  const conPatron = opcion(enDia, true), unaRonda = opcion(enDia, false), orden = opcion(elegidas, true);
  const otroOrden = elegidas.some((s, i) => s !== enDia[i]);
  abrirMenu("Agrupar " + elegidas.length + " series", "Se conservan sus valores, lo hecho y lo pendiente. Elige cómo:", [
    conPatron.n > 1 && { texto: conPatron.texto, accion: () => aplicar(conPatron) },
    { texto: "Superserie ×1 con las " + elegidas.length + " en una ronda", accion: () => aplicar(unaRonda) },
    otroOrden && { texto: "En el orden en que las tocaste · " + orden.texto, accion: () => aplicar(orden) }
  ]);
}
function desagruparBloque(dia, series) {
  const deshacer = series.map(s => ["series", { ...s }]);
  series.forEach(s => cambiar("series", { ...s, bloque_id: "", ronda: 0 }, true));
  persistir();
  pintarDia(dia);
  avisoDeshacer("Superserie desagrupada en series sueltas", deshacer);
}
// Mete un ejercicio en un bloque: una serie suya en cada ronda, al final de la ronda. Si viene de fuera
// (arrastrado), sus series pasan a las rondas (la 1.ª a la R1…) y desaparecen como ejercicio suelto
// v261 (FASE_03, mover un ejercicio entre bloques): las series que vienen de fuera SE MUEVEN (misma serie, mismo id: conservan valores, estado
// de completado, rangos, «máx», nota, etc.); antes se creaban copias con solo parte de los datos y se borraban las originales. Y si el ejercicio
// tiene MÁS series que rondas el bloque, las que sobran se quedan sueltas donde estaban (antes se borraban sin avisar). El calentamiento no
// entra en las rondas (no es una serie de trabajo) y se queda suelto. Si faltan series para alguna ronda, se completa con una serie planificada
// (copia de la última) como siempre.
function meterEnBloque(dia, seriesBloque, ejercicioId, sueltas) {
  const b0 = seriesBloque[0], rondas = [...new Set(seriesBloque.map(s => n0(s.ronda)))].sort((a, b) => a - b);
  const venidas = (sueltas || []).filter(x => !x.calentamiento).slice().sort((a, b) => a.orden - b.orden);
  const hist = seriesDe(ejercicioId), ult = hist[hist.length - 1];
  const base = venidas.length ? null : ult ? valores(ult) : { reps: tipoDe(ejercicioId) === "fuerza" || tipoDe(ejercicioId) === "movilidad" ? 10 : 0 };
  const antes = [], nuevas = [];
  let orden = Date.now(), movidas = 0;
  rondas.forEach((r, k) => {
    const comun = { grupo: b0.grupo || "", seccion: b0.seccion || "", bloque_id: b0.bloque_id, ronda: r, orden: orden++, letra_nueva: !!b0.letra_nueva, copia: 0 };
    if (venidas[k]) {   // se mueve la propia serie
      antes.push(["series", { ...venidas[k] }]);
      cambiar("series", { ...venidas[k], ...comun }, true);
      movidas++;
      return;
    }
    const v = venidas.length ? venidas[venidas.length - 1] : base;   // faltan series para esta ronda: planificada, con los valores de la última
    const fila = { id: nuevoId(), fecha: dia.id, ejercicio_id: ejercicioId, meso_id: b0.meso_id || "", peso: sinCarga(ejercicioId) ? 0 : n0(v.peso), reps: n0(v.reps), distancia: n0(v.distancia), tiempo: n0(v.tiempo), pct: sinCarga(ejercicioId) && !pctRefDe(v) ? 0 : n0(v.pct), pct_ref: sinCarga(ejercicioId) && !pctRefDe(v) ? "" : pctRefDe(v), por_lado: esDistancia(tipoDe(ejercicioId)) ? !!v.por_lado : ladoDe(ejercicioId),   // v342: «por lado» de la ficha
      descanso: n0(v.descanso), rec_dist: n0(v.rec_dist), max_reps: !!v.max_reps, max_tiempo: !!v.max_tiempo, rango_min: n0(v.rango_min), rango_max: n0(v.rango_max),
      ciclo_id: "", calentamiento: false, nota: v.nota || "", hecha: false, borrado: false, ...comun };
    nuevas.push(fila);
    cambiar("series", fila, true);
  });
  const sobran = venidas.length - movidas;
  persistir();
  pintarDia(dia);
  avisoDeshacer(nombreEj(ejercicioId) + " añadido a la superserie (" + rondas.length + " rondas)" + (sobran > 0 ? " · " + sobran + (sobran === 1 ? " serie sigue suelta" : " series siguen sueltas") + " (no entran en las rondas)" : ""),
    antes.concat(nuevas.map(f => ["series", { ...f, borrado: true }])));
}
// Bloque vacío: una caja «×N rondas» donde arrastrar (o añadir) ejercicios; con el primero pasa a ser un bloque normal
function meterEnVacio(dia, vid, ejercicioId, sueltas) {
  const bv = bloquesVacios[dia.id + "|" + vid];
  if (!bv) return;
  const rondas = Array.from({ length: Math.max(1, n0(bv.r)) }, (_, k) => ({ ronda: k + 1, grupo: bv.g || "", seccion: bv.p || "", meso_id: "", bloque_id: vid, letra_nueva: false }));
  delete bloquesVacios[dia.id + "|" + vid];
  guardarVacios();
  meterEnBloque(dia, rondas, ejercicioId, sueltas);
}
// ---------- v270 (MEJ-BLQ-001): editor unificado del bloque ----------
// Un solo panel («⋯ → Editar bloque…») para añadir/quitar rondas, ajustar los descansos y añadir/quitar ejercicios. Todo se prepara en un borrador y solo se
// aplica al pulsar «Guardar cambios» (Cancelar, ✕ o Esc no cambian nada) y con UN solo «Deshacer» que restaura series, valores, orden y completado.
// Modelo (sin cambios de esquema): una serie de un bloque lleva bloque_id + ronda + orden; el descanso va en la serie (descanso / rec_dist).
//  · Añadir ronda: copia de la última ronda (sin hacer), al final. · Quitar rondas: borra las series de las últimas rondas (marca «borrado», recuperable con
//    Deshacer); el panel las lista, avisa de las hechas y exige confirmación explícita.
//  · Quitar un ejercicio: sus series NO se borran; pasan a sueltas en el mismo entreno y parte (mismos id, valores, orden y completado; sin ronda).
//  · Añadir un ejercicio: una serie suya en cada ronda, al final de la ronda y en el orden en que se eligieron. NO se mueve ningún ejercicio entre bloques.
let ebE = null;
// Valores del borrador: no se escribe ninguna serie hasta confirmar el panel.
function ebCamposValores(id, filas) {
  const dist = esDistancia(tipoDe(id)), medidas = new Set(dist ? ["distancia", "tiempo"] : medidasDe(id));
  // v373: un ejercicio de fuerza sin medidas propias en la ficha y que no se mide por tiempo no muestra «Tiempo (s)» si ninguna serie tiene tiempo guardado (los datos guardados siempre se muestran)
  if (tipoDe(id) === "fuerza" && !medidasPropias(id).length && medidaDe(id) !== "tiempo") medidas.delete("tiempo");
  return ["peso", "reps", "tiempo", "distancia"].filter(k => medidas.has(k === "peso" ? "carga" : k) || filas.some(s => n0(s[k]) > 0 || k === "peso" && n0(s.pct) > 0 || k === "reps" && (s.max_reps || esRango(s)) || k === "tiempo" && s.max_tiempo));
}
function ebTextoValor(s, k, id) {
  if (k === "peso") return n0(s.pct) > 0 ? num(n0(s.pct)) + (esPctReps(s) ? "% reps" : "%") : num(n0(s.peso));   // v345: «90% reps» = % del máximo de repeticiones
  if (k === "reps") return s.max_reps ? "máx" : esRango(s) ? rangoTxt(s) : String(n0(s.reps));
  if (k === "tiempo") return s.max_tiempo ? "máx" : esDistancia(tipoDe(id)) ? fmtTiempo(n0(s.tiempo)) : String(n0(s.tiempo));
  return String(n0(s.distancia));
}
function ebBorradorValores(id, filas) {
  const campos = ebCamposValores(id, filas), ini = {};
  campos.forEach(k => { const v = [...new Set(filas.map(s => ebTextoValor(s, k, id)))]; ini[k] = v.length === 1 ? v[0] : ""; });
  return { campos, ini, texto: { ...ini }, filas, k: claseEj(id) };
}
// v342: el nombre de cada ejercicio del editor abre su ficha (sobre el editor, que conserva el borrador)
function ebNombreBoton(id) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "eb-ej-n tr-nombre"; b.textContent = nombreEj(id);
  b.setAttribute("aria-label", "Ver la ficha de " + nombreEj(id));
  b.addEventListener("click", () => abrirFichaDesde("editor", id));
  const lt = etiquetaLado(id);   // v343: «↔ Por lado» informativo, a continuación del nombre
  if (!lt) return b;
  const w = document.createElement("span"); w.className = "eb-ej-nl"; w.append(b, lt);
  return w;
}
// Al volver de la ficha: refresca las series de la base (la ficha puede haber cambiado «por lado» de las pendientes), reconstruye solo las tarjetas
// cuyo ejercicio cambió de medida o de clase conservando el texto compatible, y quita del borrador lo que se haya eliminado. Nada más del borrador cambia.
function ebTrasFicha() {
  const e = ebE; if (!e) return;
  const fresco = seriesDelDia(e.dia.id).filter(x => x.bloque_id === e.bloqueId).sort((a, b) => n0(a.ronda) - n0(b.ronda) || a.orden - b.orden);
  e.base = fresco;
  const reconstruir = (id, d, filas, nuevo) => {
    const nd = ebBorradorValores(id, filas);
    if (d.k === nd.k) nd.campos.forEach(k => { if (d.campos.includes(k) && (nuevo || d.texto[k] !== d.ini[k])) nd.texto[k] = d.texto[k]; });   // misma clase: se conserva lo escrito en los campos que siguen existiendo
    return nd;
  };
  const quitados = [];
  e.ejs.slice().forEach(id => {
    if (!ejercicioVivo(id) || !fresco.some(x => x.ejercicio_id === id)) {
      quitados.push(id); e.ejs.splice(e.ejs.indexOf(id), 1); e.orden = e.orden.filter(it => it !== id); e.quitar.delete(id); delete e.edicion[id]; return;
    }
    const todas = fresco.filter(x => x.ejercicio_id === id), pend = todas.filter(x => !hecha(x) && !x.calentamiento), d = e.edicion[id];
    const nd = reconstruir(id, d, pend.length ? pend : todas, false); nd.filas = pend;
    e.edicion[id] = nd;
  });
  e.nuevos.slice().forEach(n => {
    if (!ejercicioVivo(n.id)) { quitados.push(n.id); e.nuevos.splice(e.nuevos.indexOf(n), 1); e.orden = e.orden.filter(it => it !== n); return; }
    if (n.edicion.k !== claseEj(n.id)) { const f = ebNuevoEjercicio(n.id); n.edicion = f.edicion; return; }
    const nd = reconstruir(n.id, n.edicion, [n.edicion.base], true); nd.base = n.edicion.base; n.edicion = nd;
  });
  if (!e.ejs.length) { $("dlgEditBloque").close(); setEstado("La superserie se ha quedado sin ejercicios al eliminar uno en su ficha. Ábrela de nuevo."); return; }
  e.conf = false;
  pintarEditorBloque();
  if (quitados.length) setEstado("«" + quitados.map(id => db.ejercicios[id] ? db.ejercicios[id].nombre : "Ejercicio").join("», «") + "» ya no existe: se ha quitado del borrador.");
}
function ebLeerCampo(k, texto, id) {
  const t = texto.trim().toLowerCase(), numero = /^\d+(?:[.,]\d+)?$/;
  if (k === "peso") {
    const pr = /%\s*reps$/.test(t) && medidaDe(id) === "reps", t2 = pr ? t.replace(/\s*reps$/, "") : t;   // v345: «90% reps» solo en los medidos por repeticiones
    const pct = t2.endsWith("%"), v = pct ? t2.slice(0, -1).trim() : t2.replace(/\s*kg$/, "").trim();
    if (!numero.test(v)) return null;
    const n = Number(v.replace(",", "."));
    return Number.isFinite(n) && n >= 0 && (!pct || n > 0) ? { peso: pct ? 0 : n, pct: pct ? n : 0, pct_ref: pct && pr ? "reps" : "" } : null;
  }
  if (k === "reps") {
    if (/^m[aá]x(?:imas?)?$/.test(t)) return { reps: 0, max_reps: true, rango_min: 0, rango_max: 0 };
    const r = t.match(/^(\d+)\s*[-–]\s*(\d+)$/);
    if (r) return +r[1] > 0 && +r[2] >= +r[1] && +r[2] <= 999 ? { reps: +r[1], max_reps: false, rango_min: +r[1], rango_max: +r[2] } : null;
    return /^\d+$/.test(t) && +t <= 999 ? { reps: +t, max_reps: false, rango_min: 0, rango_max: 0 } : null;
  }
  if (k === "tiempo") {
    if (/^m[aá]x(?:imo)?$/.test(t)) return { tiempo: 0, max_tiempo: true };
    const n = esDistancia(tipoDe(id)) ? leerTiempo(t) : leerSegs(t);
    return t && Number.isFinite(n) && n >= 0 ? { tiempo: n, max_tiempo: false } : null;
  }
  const m = t.match(/^(\d+(?:[.,]\d+)?)\s*(km|m)?$/);
  const n = m && Math.round(Number(m[1].replace(",", ".")) * (m[2] === "km" ? 1000 : 1));
  return m && Number.isFinite(n) ? { distancia: n } : null;
}
function ebParcheValores(id, d, nuevo) {
  const v = {};
  for (const k of d.campos) {
    const t = d.texto[k].trim();
    if (!nuevo && (!t || t === d.ini[k])) continue;   // vacío/varios: conservar los valores de cada ronda
    const p = ebLeerCampo(k, t || "0", id);
    if (!p) return { error: nombreEj(id) + ": revisa " + ({ peso: "la carga (kg o %)", reps: "las repeticiones (0–999, rango o máx)", tiempo: "el tiempo", distancia: "la distancia en metros" })[k] };
    Object.assign(v, p);
  }
  const filas = nuevo ? [d.base] : d.filas;
  if (nuevo || Object.keys(v).length) {
    for (const s of filas) {
      const f = { ...s, ...v }, soloCarga = d.campos.every(k => k === "peso");
      if (!(n0(f.reps) > 0 || n0(f.tiempo) > 0 || n0(f.distancia) > 0 || f.max_reps || f.max_tiempo || n0(f.rango_max) > 0 || soloCarga && (n0(f.peso) > 0 || n0(f.pct) > 0) || esPctReps(f))) return { error: nombreEj(id) + ": indica repeticiones, tiempo o distancia." };
    }
  }
  return { valores: v };
}
function ebCamposDibujo(cont, id, d, nuevo) {
  const grid = document.createElement("div"); grid.className = "eb-valores";
  d.campos.forEach(k => {
    const label = document.createElement("label"), input = document.createElement("input"); label.className = "eb-valor";
    const titulo = ({ peso: "Carga (kg o %)", reps: "Reps", tiempo: esDistancia(tipoDe(id)) ? "Tiempo (m:ss)" : "Tiempo (s)", distancia: "Distancia (m)" })[k];
    label.append(titulo); input.value = d.texto[k]; input.inputMode = "text"; input.autocomplete = "off"; input.disabled = !nuevo && !d.filas.length; input.dataset.campo = k;
    input.setAttribute("aria-label", titulo + " de " + nombreEj(id)); input.placeholder = nuevo ? "0" : "Varios · sin cambios";
    input.addEventListener("input", () => { d.texto[k] = input.value; ebValidar(); }); label.appendChild(input); grid.appendChild(label);
  });
  cont.appendChild(grid);
}
const ebValoresCambiados = () => ebE.ejs.filter(id => !ebE.quitar.has(id)).map(id => ({ id, ...ebParcheValores(id, ebE.edicion[id], false) })).filter(p => p.error || Object.keys(p.valores).length);

// MEJ-BLQ-001 (2.17): orden de los ejercicios (los existentes por id, los añadidos por su objeto); los nuevos entran al final
const ebNombreItem = it => nombreEj(typeof it === "string" ? it : it.id);
const ebOrdenActual = () => ebE.orden.filter(it => typeof it !== "string" || !ebE.quitar.has(it));
const ebOrdenInicial = () => [...ebE.ejs.filter(id => !ebE.quitar.has(id)), ...ebE.nuevos];
const ebOrdenCambiado = () => { const x = ebOrdenActual(), y = ebOrdenInicial(); return x.length === y.length && x.some((it, i) => it !== y[i]); };
function ebAnadirNuevo(id) { const n = ebNuevoEjercicio(id); ebE.nuevos.push(n); ebE.orden.push(n); return n; }
function ebNuevoEjercicio(id) {
  const hist = seriesDe(id), ult = hist[hist.length - 1];
  const v = ult ? valores(ult) : { reps: admite(id, "reps") ? 10 : 0 };
  const base = { ...v, peso: sinCarga(id) ? 0 : n0(v.peso), pct: sinCarga(id) && !pctRefDe(v) ? 0 : n0(v.pct), pct_ref: sinCarga(id) && !pctRefDe(v) ? "" : pctRefDe(v) };   // v345
  const edicion = ebBorradorValores(id, [base]); edicion.base = base;
  return { id, edicion };
}

function abrirEditorBloque(dia, bloqueId) {
  const base = seriesDelDia(dia.id).filter(x => x.bloque_id === bloqueId).sort((a, b) => n0(a.ronda) - n0(b.ronda) || a.orden - b.orden);
  if (!base.length) return;
  const rondas = [...new Set(base.map(x => n0(x.ronda)))].sort((a, b) => a - b);
  const ejs = [];
  base.filter(x => n0(x.ronda) === rondas[0]).forEach(x => { if (!ejs.includes(x.ejercicio_id)) ejs.push(x.ejercicio_id); });
  const grupos = lista => {   // series de cada tipo de descanso: entre ejercicios, entre rondas y al terminar
    const por = [...new Set(lista.map(x => n0(x.ronda)))].sort((a, b) => a - b).map(r => lista.filter(x => n0(x.ronda) === r).sort((a, b) => a.orden - b.orden));
    return { ej: por.flatMap(l => l.slice(0, -1)), ron: por.slice(0, -1).map(l => l[l.length - 1]), fin: por.length ? [por[por.length - 1][por[por.length - 1].length - 1]] : [] };
  };
  const actual = l => { const t = l.map(recTexto); return t.length && t.every(x => x === t[0]) ? t[0] : ""; };
  const g0 = grupos(base), mixto = l => new Set(l.map(recTexto)).size > 1;
  ebE = { dia, bloqueId, base, rondas, ejs, orden: ejs.slice(), n: rondas.length, quitar: new Set(), nuevos: [], conf: false, grupos, actual, mixto: { ej: mixto(g0.ej), ron: mixto(g0.ron), fin: mixto(g0.fin) },
    ini: { ej: actual(g0.ej), ron: actual(g0.ron), fin: actual(g0.fin) }, desc: { ej: actual(g0.ej), ron: actual(g0.ron), fin: actual(g0.fin) } };
  ebE.edicion = {};
  ejs.forEach(id => {
    const todas = base.filter(x => x.ejercicio_id === id), pendientes = todas.filter(x => !hecha(x) && !x.calentamiento);
    const d = ebBorradorValores(id, pendientes.length ? pendientes : todas); d.filas = pendientes; ebE.edicion[id] = d;
  });
  pintarEditorBloque();
  $("dlgEditBloque").showModal();
}
// Qué series se borrarían al bajar de rondas (las de los ejercicios que se quedan en el bloque)
function ebAfectadas() {
  const e = ebE, fuera = e.rondas.slice(e.n);
  return e.base.filter(x => fuera.includes(n0(x.ronda)) && !e.quitar.has(x.ejercicio_id));
}
function ebDescanso(txt) {   // → {descanso, rec_dist} | null si no se entiende
  const t = (txt || "").trim();
  if (!t || /^\s*0\s*$/.test(t)) return { descanso: 0, rec_dist: 0 };
  return leerRecuperacion(t);
}
function pintarEditorBloque() {
  const e = ebE, cuerpo = $("ebCuerpo"), desp = $("dlgEditBloque").scrollTop;
  const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt !== undefined) x.textContent = txt; return x; };
  const boton = (txt, cls, fn, aria) => { const b = el("button", cls, txt); b.type = "button"; if (aria) b.setAttribute("aria-label", aria); b.addEventListener("click", fn); return b; };
  cuerpo.textContent = "";
  const R = e.rondas.length;
  // Rondas
  const sr = el("section", "eb-sec");
  sr.appendChild(el("h4", "eb-h", "Rondas"));
  const fr = el("div", "eb-rondas");
  const menos = boton("−", "nav-btn eb-paso", () => { e.n = Math.max(1, e.n - 1); e.conf = false; pintarEditorBloque(); }, "Quitar la última ronda");
  menos.disabled = e.n <= 1;
  const mas = boton("+", "nav-btn eb-paso", () => { e.n = Math.min(50, e.n + 1); e.conf = false; pintarEditorBloque(); }, "Añadir una ronda");
  mas.disabled = e.n >= 50;
  fr.append(menos, el("output", "eb-n", "×" + e.n), mas);
  sr.appendChild(fr);
  if (e.n > R) sr.appendChild(el("p", "eb-nota", (e.n - R === 1 ? "Se añadirá 1 ronda" : "Se añadirán " + (e.n - R) + " rondas") + " al final, copia de la última y sin marcar como hechas. Las rondas actuales no cambian."));
  if (e.n < R) {
    const af = ebAfectadas(), hechas = af.filter(hecha).length;
    const caja = el("div", "eb-aviso eb-peligro");
    caja.appendChild(el("p", "eb-t", "Se borrarán " + af.length + (af.length === 1 ? " serie" : " series") + " de la" + (R - e.n === 1 ? " última ronda" : "s últimas " + (R - e.n) + " rondas") + (hechas ? " · " + hechas + " ya " + (hechas === 1 ? "hecha" : "hechas") : "") + ":"));
    const ul = el("ul", "eb-lista");
    e.rondas.slice(e.n).forEach(r => {
      const l = af.filter(x => n0(x.ronda) === r);
      if (l.length) ul.appendChild(el("li", "", "Ronda " + r + ": " + l.map(x => nombreEj(x.ejercicio_id) + " " + serieTexto(x) + (hecha(x) ? " ✓" : "")).join(" · ")));
    });
    caja.appendChild(ul);
    const lab = el("label", "eb-conf"), ck = document.createElement("input");
    ck.type = "checkbox"; ck.checked = e.conf;
    ck.addEventListener("change", () => { e.conf = ck.checked; pintarEditorBloque(); });
    lab.append(ck, el("span", "", "Entiendo que se borran estas series (Deshacer las recupera enteras durante unos segundos)"));
    caja.appendChild(lab);
    sr.appendChild(caja);
  }
  cuerpo.appendChild(sr);
  // Ejercicios
  const se = el("section", "eb-sec");
  se.appendChild(el("h4", "eb-h", "Ejercicios"));
  const quedan = e.ejs.filter(x => !e.quitar.has(x)).length + e.nuevos.length;
  const ul = el("ul", "eb-ejs"), itemDe = new Map();
  const filaExistente = id => {
    const li = el("li", "eb-ej"), fuera = e.quitar.has(id), n = e.base.filter(x => x.ejercicio_id === id).length;
    const t = el("div", "eb-ej-t");
    t.appendChild(ebNombreBoton(id));
    t.appendChild(el("span", "eb-ej-d", fuera ? "Se quedará suelto en este entreno con sus " + n + " series, tal como están" : n + (n === 1 ? " serie" : " series")));
    li.appendChild(t);
    if (!fuera) {
      const d = e.edicion[id]; ebCamposDibujo(t, id, d, false);
      t.appendChild(el("span", "eb-ej-d", d.filas.length ? "Cambia las " + d.filas.length + (d.filas.length === 1 ? " serie pendiente" : " series pendientes") + " (las hechas no). Vacío = no cambiar · 0 = quitar el valor." : "Sin series pendientes. Las hechas no se modifican."));
    }
    const b = fuera ? boton("Mantener", "nav-btn eb-bt", () => { e.quitar.delete(id); e.conf = false; pintarEditorBloque(); }) : boton("Quitar de la superserie", "nav-btn eb-bt", () => { e.quitar.add(id); e.conf = false; pintarEditorBloque(); }, "Quitar " + nombreEj(id) + " de la superserie (queda suelto)");
    if (!fuera && quedan <= 1) { b.disabled = true; b.title = "Una superserie necesita al menos un ejercicio: usa «Desagrupar» en el menú de la superserie"; }
    li.appendChild(b);
    if (fuera) li.classList.add("eb-quitado");
    return li;
  };
  const filaNueva = nuevo => {
    const id = nuevo.id;
    const li = el("li", "eb-ej eb-nuevo"), t = el("div", "eb-ej-t");
    t.appendChild(ebNombreBoton(id));
    t.appendChild(el("span", "eb-ej-d", "Nuevo · una serie en cada una de las " + e.n + " rondas"));
    ebCamposDibujo(t, id, nuevo.edicion, true);
    li.appendChild(t);
    li.appendChild(boton("Quitar", "nav-btn eb-bt", () => { e.nuevos.splice(e.nuevos.indexOf(nuevo), 1); e.orden.splice(e.orden.indexOf(nuevo), 1); pintarEditorBloque(); }, "No añadir " + nombreEj(id)));
    return li;
  };
  e.orden.forEach(it => { const li = typeof it === "string" ? filaExistente(it) : filaNueva(it); itemDe.set(li, it); ul.appendChild(li); });
  if (e.orden.length > 1) ul.querySelectorAll(":scope > li").forEach(li => {
    const nombre = ebNombreItem(itemDe.get(li));
    const asa = asaArrastre(li, () => [...ul.querySelectorAll(":scope > li")], (n, movido) => {
      const it = itemDe.get(movido || (document.activeElement && document.activeElement.closest && document.activeElement.closest("#ebCuerpo .eb-ejs > li")));
      e.orden = n.map(x => itemDe.get(x)); e.foco = it; e.conf = false; pintarEditorBloque();
    }, nombre);
    asa.setAttribute("aria-label", "Mover " + nombre + " (arrastra, o usa las flechas arriba y abajo)");
    li.insertBefore(asa, li.firstChild);
  });
  se.appendChild(ul);
  if (ebOrdenCambiado()) {
    const ini = ebOrdenInicial(), act = ebOrdenActual(), ult = act[act.length - 1];
    se.appendChild(el("p", "eb-nota", "Nuevo orden de los ejercicios: se aplicará a todas las rondas al guardar."));
    if (ult !== ini[ini.length - 1]) se.appendChild(el("p", "eb-nota eb-aviso-orden", "«" + ebNombreItem(ult) + "» pasa a ser el último: su descanso pasa a ser el descanso entre rondas, y el del que era último pasa a ser descanso entre ejercicios."));
  }
  if (e.quitar.size) se.appendChild(el("p", "eb-nota", "Un ejercicio quitado no se borra: queda suelto en el mismo entreno con todas sus series, valores y lo que ya hiciste."));
  se.appendChild(boton("+ Añadir un ejercicio", "add-ej", () => abrirSelector(e.dia, id => { if (ebE === e) { ebAnadirNuevo(id); e.conf = false; pintarEditorBloque(); } }, e.base[0].grupo || "", e.base[0].seccion || "")));
  cuerpo.appendChild(se);
  // Descansos (se guardan en la serie de antes del descanso)
  const sd = el("section", "eb-sec");
  sd.appendChild(el("h4", "eb-h", "Descansos"));
  const campo = (k, rotulo, visible) => {
    if (!visible) return;
    const lab = el("label", "campo"), inp = document.createElement("input");
    inp.value = e.desc[k]; inp.placeholder = e.mixto[k] ? "varios valores · escribe uno para igualarlos" : "1,30 · 90 · 300 m"; inp.autocomplete = "off"; inp.setAttribute("enterkeyhint", "done");
    inp.addEventListener("input", () => { e.desc[k] = inp.value; ebValidar(); });
    lab.append(rotulo, inp); sd.appendChild(lab);
  };
  campo("ej", "Descanso entre ejercicios (dentro de cada ronda)", quedan > 1);
  campo("ron", "Descanso entre rondas", e.n > 1);
  campo("fin", "Descanso al terminar la superserie", true);
  sd.appendChild(el("p", "eb-nota", "Formato: «1,30» = 1 min 30 s, «90» = 90 s, «300 m» = metros trotando, o ambos («300 m · 1:30»). Vacío o «0» lo quita; sin tocar, no cambia."));
  cuerpo.appendChild(sd);
  cuerpo.appendChild(el("p", "aviso eb-err", ""));
  const bt = el("div", "d-botones");
  bt.append(boton("Cancelar", "nav-btn", () => $("dlgEditBloque").close()), boton("Guardar cambios", "anadir eb-guardar", () => guardarEditorBloque()));
  cuerpo.appendChild(bt);
  ebValidar();
  $("dlgEditBloque").scrollTop = desp;
  if (e.foco) { const li = [...cuerpo.querySelectorAll(".eb-ejs > li")].find(x => itemDe.get(x) === e.foco); e.foco = null; if (li) li.querySelector(".asa")?.focus(); }
}
function ebCambios() {
  const e = ebE;
  return { rondas: e.n !== e.rondas.length, orden: ebOrdenCambiado(), ejs: e.quitar.size > 0 || e.nuevos.length > 0, desc: ["ej", "ron", "fin"].some(k => e.desc[k].trim() !== e.ini[k]), valores: ebValoresCambiados().length > 0 };
}
function ebValidar() {
  const e = ebE, c = ebCambios(), err = document.querySelector("#ebCuerpo .eb-err"), g = document.querySelector("#ebCuerpo .eb-guardar");
  if (!g) return;
  let msg = "";
  ["ej", "ron", "fin"].forEach(k => { if (!msg && e.desc[k].trim() !== e.ini[k] && !ebDescanso(e.desc[k])) msg = "No entiendo «" + e.desc[k].trim() + "»: prueba 1,30, 90 o 300 m"; });
  ebValoresCambiados().forEach(p => { if (!msg && p.error) msg = p.error; });
  e.nuevos.forEach(n => { const p = ebParcheValores(n.id, n.edicion, true); if (!msg && p.error) msg = p.error; });
  if (!msg && e.n < e.rondas.length && !e.conf) msg = "Marca la casilla para confirmar que se borran esas series.";
  err.textContent = msg;
  g.disabled = !(c.rondas || c.orden || c.ejs || c.desc || c.valores) || !!msg;
}
function guardarEditorBloque() {
  ebValidar(); if (document.querySelector("#ebCuerpo .eb-guardar").disabled) return;
  const e = ebE, dia = e.dia;
  // El bloque debe seguir tal como estaba al abrir el panel (p. ej. por una sincronización): si no, no se aplica nada
  const fresco = seriesDelDia(dia.id).filter(x => x.bloque_id === e.bloqueId);
  const igual = fresco.length === e.base.length && e.base.every(x => { const f = db.series[x.id]; return f && !f.borrado && f.bloque_id === e.bloqueId && JSON.stringify(f) === JSON.stringify(x); });
  if (!igual) { $("dlgEditBloque").close(); setEstado("La superserie ha cambiado mientras la editabas. Ábrela de nuevo."); return; }
  const b0 = e.base[0], orig = new Map(e.base.map(x => [x.id, { ...x }])), trab = new Map(e.base.map(x => [x.id, { ...x }]));
  const vivas = () => [...trab.values()].filter(x => x.bloque_id === e.bloqueId && !x.borrado);
  const rondasAct = () => [...new Set(vivas().map(x => n0(x.ronda)))].sort((a, b) => a - b);
  let orden = Date.now(), nSueltas = 0, nBorradas = 0, nNuevas = 0;
  const rangoNuevo = new Map();   // id de serie creada → ejercicio añadido (objeto) al que pertenece, para ordenarla
  // 1) ejercicios que se quitan: pasan a sueltos en el mismo entreno y parte, con todas sus series
  e.ejs.filter(id => e.quitar.has(id)).forEach(id => {
    const usadas = seriesDelDia(dia.id).filter(x => x.ejercicio_id === id && !x.bloque_id && (x.grupo || "") === (b0.grupo || "") && (x.seccion || "") === (b0.seccion || "")).map(x => n0(x.copia) > 1 ? n0(x.copia) : 1);
    const copia = usadas.length ? Math.max(...usadas) + 1 : 0;   // si ya hay uno suelto igual en esa parte, otra tarjeta (no se mezclan)
    [...trab.values()].filter(x => x.ejercicio_id === id && x.bloque_id === e.bloqueId).forEach(x => { x.bloque_id = ""; x.ronda = 0; x.letra_nueva = false; x.copia = copia; nSueltas++; });
  });
  // 2) rondas que se quitan
  const act = rondasAct();
  if (e.n < act.length) { const fuera = act.slice(e.n); vivas().filter(x => fuera.includes(n0(x.ronda))).forEach(x => { x.borrado = true; nBorradas++; }); }
  // Valores escritos: únicamente sobre las series pendientes que permanecen.
  let nValores = 0;
  const cambiosValores = ebValoresCambiados();
  cambiosValores.forEach(p => vivas().filter(x => x.ejercicio_id === p.id && !hecha(x) && !x.calentamiento).forEach(x => { Object.assign(x, p.valores); nValores++; }));
  // Nuevos ejercicios: todos sus valores se preparan antes de crear sus series.
  e.nuevos.forEach(nuevo => {
    const id = nuevo.id, v = { ...nuevo.edicion.base, ...ebParcheValores(id, nuevo.edicion, true).valores };
    rondasAct().forEach(r => {
      const f = { id: nuevoId(), fecha: dia.id, ejercicio_id: id, meso_id: b0.meso_id || "", peso: n0(v.peso), reps: n0(v.reps), distancia: n0(v.distancia), tiempo: n0(v.tiempo), pct: n0(v.pct), pct_ref: pctRefDe(v), por_lado: esDistancia(tipoDe(id)) ? !!v.por_lado : ladoDe(id),   // v342: «por lado» lo manda la ficha, con su valor actual al guardar
        descanso: n0(v.descanso), rec_dist: n0(v.rec_dist), max_reps: !!v.max_reps, max_tiempo: !!v.max_tiempo, rango_min: n0(v.rango_min), rango_max: n0(v.rango_max),
        ciclo_id: "", calentamiento: false, nota: v.nota || "", hecha: false, borrado: false, grupo: b0.grupo || "", seccion: b0.seccion || "", bloque_id: e.bloqueId, ronda: r, orden: orden++, letra_nueva: !!b0.letra_nueva, copia: 0 };
      trab.set(f.id, f); rangoNuevo.set(f.id, nuevo); nNuevas++;
    });
  });
  // 4) rondas que se añaden: copia de la última (con lo añadido en el paso 3), al final y sin hacer
  const act2 = rondasAct();
  if (e.n > e.rondas.length) {
    const ultima = vivas().filter(x => n0(x.ronda) === act2[act2.length - 1]).sort((a, b) => a.orden - b.orden);
    for (let k = 1; k <= e.n - e.rondas.length; k++) ultima.forEach(x => { const f = { ...x, id: nuevoId(), orden: orden++, ronda: act2[act2.length - 1] + k, hecha: false }; delete f.sucio; if (rangoNuevo.has(x.id)) rangoNuevo.set(f.id, rangoNuevo.get(x.id)); const p = cambiosValores.find(p => p.id === f.ejercicio_id); if (p) Object.assign(f, p.valores); trab.set(f.id, f); nNuevas++; });
  }
  // 4b) orden de los ejercicios (2.17): solo si ha cambiado. En cada ronda, las series (también las hechas) se recolocan en los mismos huecos de «orden»
  // que ya ocupaban; así no cambia ningún dato de ninguna serie (id, valores, notas, hecha, descanso) y el descanso viaja con su ejercicio
  if (ebOrdenCambiado()) {
    const pos = x => e.orden.indexOf(rangoNuevo.has(x.id) ? rangoNuevo.get(x.id) : x.ejercicio_id);
    rondasAct().forEach(r => {
      const lista = vivas().filter(x => n0(x.ronda) === r).sort((p, q) => p.orden - q.orden), huecos = lista.map(x => x.orden);
      lista.slice().sort((p, q) => pos(p) - pos(q)).forEach((x, i) => { x.orden = huecos[i]; });
    });
  }
  // 5) descansos: solo los campos que se han tocado, sobre la estructura final
  const gf = e.grupos(vivas());
  [["ej", gf.ej], ["ron", gf.ron], ["fin", gf.fin]].forEach(([k, lista]) => {
    if (e.desc[k].trim() === e.ini[k]) return;
    const rec = ebDescanso(e.desc[k]);
    if (rec) lista.forEach(x => { x.descanso = rec.descanso; x.rec_dist = rec.rec_dist; });
  });
  // 6) aplicar y preparar el Deshacer único (lo que ya existía vuelve como estaba; lo creado se marca borrado)
  const antes = [], creadas = [];
  trab.forEach((f, id) => {
    const o = orig.get(id);
    if (!o) { cambiar("series", f, true); creadas.push(["series", { ...f, borrado: true }]); }
    else if (JSON.stringify(o) !== JSON.stringify(f)) { antes.push(["series", o]); cambiar("series", f, true); }
  });
  persistir();
  $("dlgEditBloque").close();
  pintarDia(dia);
  const partes = [];
  if (e.n > e.rondas.length) partes.push("+" + (e.n - e.rondas.length) + (e.n - e.rondas.length === 1 ? " ronda" : " rondas"));
  if (nBorradas) partes.push(nBorradas + (nBorradas === 1 ? " serie borrada" : " series borradas") + " (" + (e.rondas.length - e.n) + (e.rondas.length - e.n === 1 ? " ronda" : " rondas") + ")");
  if (e.quitar.size) partes.push(e.quitar.size + (e.quitar.size === 1 ? " ejercicio suelto" : " ejercicios sueltos"));
  if (e.nuevos.length) partes.push(e.nuevos.length + (e.nuevos.length === 1 ? " ejercicio añadido" : " ejercicios añadidos"));
  if (ebOrdenCambiado()) partes.push("orden de ejercicios");
  if (ebCambios().desc) partes.push("descansos");
  if (nValores) partes.push("valores en " + nValores + (nValores === 1 ? " serie pendiente" : " series pendientes"));
  ebE = null;
  avisoDeshacer("Superserie editada" + (partes.length ? " · " + partes.join(" · ") : ""), antes.concat(creadas));
}
$("dlgEditBloque").addEventListener("close", () => { ebE = null; });
function tarjetaBloqueVacio(dia, vid) {
  const k = dia.id + "|" + vid, bv = bloquesVacios[k];
  const c = document.createElement("div");
  c.className = "bloque bloque-rep bloque-vacio";
  c.dataset.vacio = vid;
  c.innerHTML = '<div class="bloque-cab"><span class="br-tit"></span><span class="g-prog">vacío</span><button type="button" class="menu-btn" aria-label="Opciones de la superserie vacía">⋯</button></div>' +
    '<p class="bv-txt">Arrastra aquí ejercicios del entreno con ≡ (quédate un momento encima del título) o añádelos.</p><button type="button" class="add-ej bv-add">+ Añadir ejercicio a la superserie</button>';
  c.querySelector(".br-tit").textContent = "×" + n0(bv.r) + " rondas";
  c.querySelector(".bv-add").addEventListener("click", () => abrirSelector(dia, id => meterEnVacio(dia, vid, id, null), bv.g || "", bv.p || ""));
  const rondas = n => { bloquesVacios[k] = { ...bv, r: Math.max(1, Math.min(50, n)) }; guardarVacios(); pintarDia(dia); };
  c.querySelector(".menu-btn").addEventListener("click", () => abrirMenu("Superserie vacía ×" + n0(bv.r), "", [
    { texto: "Añadir una ronda", accion: () => rondas(n0(bv.r) + 1) },
    n0(bv.r) > 1 && { texto: "Quitar una ronda", accion: () => rondas(n0(bv.r) - 1) },
    { texto: "Quitar superserie vacía", peligro: true, accion: () => { delete bloquesVacios[k]; guardarVacios(); pintarDia(dia); } }
  ]));
  return c;
}
function tarjetaBloque(dia, bloqueId, series) {
  const rondas = [...new Set(series.map(s => n0(s.ronda)))].sort((a, b) => a - b);
  const primera = series.filter(s => n0(s.ronda) === rondas[0]).sort((a, b) => a.orden - b.orden);
  const variosTramos = primera.length > 1;
  let editando = null;
  const c = document.createElement("div");
  c.className = "bloque bloque-rep";
  c.dataset.clave = "b:" + bloqueId;
  c.innerHTML = '<div class="bloque-cab"><span class="br-tit"></span><span class="g-prog"></span><button type="button" class="menu-btn">⋯</button></div>' +
    '<div class="rondas"></div>' +
    '<form class="nueva-serie br-form" hidden><span class="br-que"></span>' +
      '<div class="ns-fila"><input class="in-a" autocomplete="off" enterkeyhint="next"><button type="button" class="modo br-modo" hidden aria-label="Cambiar entre kg y % del 1RM">kg</button><span class="por"></span><input class="in-b" autocomplete="off" enterkeyhint="next"><button type="button" class="medida-btn br-medida" hidden>Reps ▾</button></div>' +
      '<p class="calc br-calc" hidden></p>' +
      '<div class="ns-fila"><input class="in-c" inputmode="decimal" placeholder="⏱ descanso después: 1,30 o 300 m" aria-label="Descanso o recuperación después de esta serie (tiempo o metros)" autocomplete="off" enterkeyhint="done">' +
      '<button type="button" class="cancelar-form">Cancelar</button><button class="anadir">✓ Guardar</button></div>' +
      '<label class="br-todas" hidden><input type="checkbox"> <span></span></label>' +
      '<button type="button" class="enlace desmarcar" hidden>↺ Marcar como pendiente</button></form>';
  // El título solo dice «Bloque ×N»; los ejercicios salen en cada ronda (los de nombre con distancia, como «Series 1000 m», van en el título)
  // v373 (MEJ-UI-020 L9): los nombres de los ejercicios van en el propio encabezado (se acortan con «…» si no caben; nombre completo en title y aria-label)
  const nombresSS = [...new Set(primera.map(s => nombreEj(s.ejercicio_id)))];
  c.querySelector(".br-tit").textContent = "×" + rondas.length + " rondas";
  { const ej = document.createElement("span"); ej.className = "br-ej"; ej.textContent = nombresSS.join(" + "); ej.title = nombresSS.join(" + ") + " · ×" + rondas.length + " rondas"; ej.setAttribute("aria-label", ej.title); c.querySelector(".br-tit").after(ej); }
  c.querySelector(".g-prog").textContent = series.filter(hecha).length + "/" + series.length;
  // Descripción: si todos los ejercicios tienen la misma, bajo el título; si no, cada una junto a su ejercicio en la R1
  const notasT = primera.map(s0 => notaDe(series.filter(x => x.ejercicio_id === s0.ejercicio_id)));
  const notaComun = notasT.every(n => n === notasT[0]) ? notasT[0] : "";
  if (notaComun) c.querySelector(".bloque-cab").after(lineaNota(notaComun, () => editarNota(dia, series, "Descripción de la superserie")));
  const menu = c.querySelector(".menu-btn");
  menu.setAttribute("aria-label", "Opciones de la superserie");
  menu.addEventListener("click", () => {
    abrirMenu("Superserie ×" + rondas.length, primera.map(s => nombreEj(s.ejercicio_id)).join(" + "), [
      { texto: "Editar superserie…", accion: () => abrirEditorBloque(dia, bloqueId) },   // v270 (MEJ-BLQ-001): rondas, descansos y ejercicios en un solo panel
      c.dataset.puedeLetra && { texto: c.dataset.letraNueva ? "Seguir con la letra anterior" : "Empezar letra nueva aquí (" + String.fromCharCode(c.querySelector(".etq-orden").textContent.charCodeAt(0) + 1) + "1)", accion: () => ponerLetraNueva(dia, series[0].grupo || "", "b:" + bloqueId, false, !c.dataset.letraNueva) },
      (variosTramos || !notaDe(series)) && { texto: variosTramos ? "Descripción (de la superserie o de un ejercicio)…" : "+ Descripción (tempo, banda, EEP…)", accion: () => !variosTramos ? editarNota(dia, series, "Descripción de la superserie")
        : abrirMenu("¿Descripción de qué?", "", [{ texto: "De toda la superserie", accion: () => editarNota(dia, series, "Descripción de la superserie") }]
          .concat(primera.map(s0 => ({ texto: nombreEj(s0.ejercicio_id), accion: () => editarNota(dia, series.filter(x => x.ejercicio_id === s0.ejercicio_id), "Descripción de " + nombreEj(s0.ejercicio_id)) })))) },
      { texto: "Copiar superserie", accion: () => copiar("Superserie ×" + rondas.length, "", series, "bloque") },   // v377 (MEJ-SEM-007)
      { texto: "Desagrupar (series sueltas)", accion: () => desagruparBloque(dia, series) },
      { texto: "Compartir con un amigo…", accion: () => compartir("Superserie ×" + rondas.length + " · " + primera.map(s => nombreEj(s.ejercicio_id)).join(" + "), itemsDe(series, true)) },
      { texto: "Quitar superserie", peligro: true, confirmar: "Pulsa otra vez: se borran " + plural(series.length, "serie", "series"), accion: () => {
        series.forEach(s => cambiar("series", { ...s, borrado: true }, true)); persistir(); pintarDia(dia);
      } }
    ]);
  });

  const form = c.querySelector("form"), fa = c.querySelector(".in-a"), fb = c.querySelector(".in-b"), fc = c.querySelector(".in-c");
  const brModo = c.querySelector(".br-modo"), brCalc = c.querySelector(".br-calc"), brTodas = c.querySelector(".br-todas");
  let brPct = false, brM = "reps";
  const brMedida = c.querySelector(".br-medida");
  const ponerBrM = (m, completar) => {
    brM = m;
    const t = m === "t" || m === "maxt", mx = m === "maxr" || m === "maxt";
    form.dataset.isoT = t ? "1" : "";
    brMedida.textContent = NOMBRE_MEDIDA[m] + " ▾";
    fb.inputMode = "decimal";
    fb.placeholder = mx ? (completar ? (t ? "¿cuántos seg?" : "¿cuántas?") : "máx") : t ? "seg" : "reps";
    fb.setAttribute("aria-label", mx ? (t ? "Segundos que aguantaste (opcional)" : "Repeticiones que salieron (opcional)") : t ? "Tiempo: 45 son segundos" : "Repeticiones");
    c.querySelector(".por").textContent = t ? "·" : "×";
  };
  brMedida.addEventListener("click", () => menuMedida(editando.ejercicio_id, m => {
    const antesT = form.dataset.isoT === "1";
    ponerBrM(m, true);
    if (antesT !== (form.dataset.isoT === "1")) fb.value = "";
    fb.focus(); guardarBor();
  }, n0(editando.reps) > 0));   // v371: una serie con repeticiones guardadas sigue ofreciéndolas
  let fbTocadoR = false;   // v351: ¿ha escrito el usuario en el campo de reps de la ronda?
  fb.addEventListener("input", () => { fbTocadoR = true; });
  let brRef = "";   // v345: "reps" = % del máximo de repeticiones (solo con brPct)
  const pintarBrCalc = () => {
    if (!editando || !brPct) { brCalc.hidden = true; return; }
    brCalc.hidden = false;
    const vb = parseFloat((fa.value || "").replace(",", "."));
    if (brRef === "reps") { brCalc.textContent = textoPctRepsForm(editando.ejercicio_id, vb); const tr = vb > 0 ? textoPctReps(editando.ejercicio_id, vb) : null; if (form.dataset.isoT !== "1") fb.placeholder = tr && tr.reps > 0 ? String(tr.reps) : "reps (opcional)"; return; }
    brCalc.textContent = textoPctForm(editando.ejercicio_id, vb);   // v338
  };
  const ponerBrModo = pct => {   // acepta true/false (como antes) o "", "1rm", "reps"
    const m = pct === true ? "1rm" : !pct ? "" : pct, id = editando ? editando.ejercicio_id : null, reps = id && medidaDe(id) === "reps";
    brPct = !!m; brRef = m === "reps" ? "reps" : "";
    brModo.textContent = id ? etiquetaModoPct(id, m, false) : m ? "%" : "kg";
    brModo.classList.toggle("activo", brPct);
    fa.placeholder = brPct ? (id ? marcadorModoPct(id, m) : "% 1RM") : "kg";
    fa.setAttribute("aria-label", m === "reps" ? "Porcentaje del máximo de repeticiones" : brPct ? (reps ? "Porcentaje del 1RM de lastre" : "Porcentaje del 1RM") : "Peso en kg");
    pintarBrCalc();
  };
  const aplicarBrModo = sig => {   // v375
    const id = editando.ejercicio_id, v = parseFloat((fa.value || "").replace(",", ".")), ref = rmPersonal(id);
    const actual = !brPct ? "" : brRef === "reps" ? "reps" : "1rm";
    if (sig === actual) return;
    if (sig === "1rm" && actual === "") { ponerBrModo("1rm"); fa.value = v > 0 && ref ? num(Math.round(v / ref * 100)) : ""; }
    else if (sig === "" && actual === "1rm") { const kg = v > 0 ? kgDePct(id, v) : 0; ponerBrModo(""); fa.value = kg ? num(kg) : ""; }
    else { ponerBrModo(sig); fa.value = ""; if (sig === "reps" && !fbTocadoR && form.dataset.isoT !== "1" && !hecha(editando)) fb.value = ""; }   // v351: «% reps» no vuelca las reps de la ronda
    fa.focus();
  };
  brModo.addEventListener("click", () => { const id = editando.ejercicio_id; menuUnidad(id, !brPct ? "" : brRef === "reps" ? "reps" : "1rm", false, aplicarBrModo); });
  fa.addEventListener("input", () => { if (/%\s*$/.test(fa.value) && !brPct && !brModo.hidden) { fa.value = fa.value.replace(/\s*%\s*$/, ""); ponerBrModo("1rm"); } pintarBrCalc(); });
  const prs = {};
  primera.forEach(s => { if (!prs[s.ejercicio_id]) prs[s.ejercicio_id] = prsEj(s.ejercicio_id); });
  const claveBor = dia.id + "|ronda|" + bloqueId;
  const valoresR = () => [fa.value, fb.value, fc.value, brPct, brRef, brTodas.querySelector("input").checked, brM].join("|");
  let fotoR = null;
  const guardarBor = () => {
    if (form.hidden || !editando) return;
    borradores[claveBor] = { sid: editando.id, a: fa.value, b: fb.value, c: fc.value, pct: !brPct ? "" : brRef === "reps" ? "reps" : "1rm", m: brM, todas: brTodas.querySelector("input").checked, foto: fotoR };
  };
  const editar = (s, li, enfocar = true) => {
    if (enfocar && !form.hidden && editando?.id === s.id) return;
    if (enfocar && !form.hidden && fotoR !== null && valoresR() !== fotoR) { setEstado("Guarda o cancela la edición antes de abrir otra ronda"); return; }
    c.querySelector(".desmarcar").hidden = !hecha(s);
    c.querySelector(".desmarcar").onclick = () => desmarcar(s);
    editando = s; fbTocadoR = false;
    const dist = esDistancia(tipoDe(s.ejercicio_id));
    c.querySelector(".br-que").textContent = "R" + n0(s.ronda) + " · " + nombreEj(s.ejercicio_id);
    const mov = tipoDe(s.ejercicio_id) === "movilidad";
    fa.placeholder = dist ? UD() : mov ? "reps" : "kg"; fa.inputMode = mov ? "numeric" : "decimal"; fa.setAttribute("aria-label", dist ? "Distancia en " + UD() : mov ? "Repeticiones" : "Peso en kg");
    fb.placeholder = dist ? "tiempo 3,40" : mov ? "tiempo 45 s" : "reps o máx"; fb.inputMode = dist || mov ? "decimal" : "text"; fb.setAttribute("aria-label", dist ? "Tiempo (minutos y segundos)" : mov ? "Tiempo: 45 son segundos" : "Repeticiones (o «máx»)");
    c.querySelector(".por").textContent = dist ? "" : mov ? "o" : "×";
    const isoT = !dist && !mov && (n0(s.tiempo) > 0 || !!s.max_tiempo || (medidaDe(s.ejercicio_id) === "tiempo" || soloTiempo(s.ejercicio_id)) && !s.max_reps) && !(n0(s.reps) > 0);
    form.dataset.isoT = isoT ? "1" : "";
    if (isoT) { fb.placeholder = "tiempo 45 s"; fb.inputMode = "decimal"; fb.setAttribute("aria-label", "Tiempo: 45 son segundos"); c.querySelector(".por").textContent = "·"; }
    const maxSin = !dist && !mov && esMaxSinDato(s);
    brMedida.hidden = dist || mov;
    if (!dist && !mov) ponerBrM(s.max_tiempo || maxSin && isoT ? "maxt" : s.max_reps || maxSin ? "maxr" : isoT ? "t" : "reps", true);
    if (mov) { fa.value = n0(s.reps) || ""; fb.value = (n0(s.tiempo) > 0 ? (n0(s.tiempo) < 60 ? String(n0(s.tiempo)) : fmtTiempo(s.tiempo)) : ""); }
    else if (dist) { fa.value = distCampo(s.distancia); fb.value = n0(s.tiempo) > 0 ? fmtTiempo(s.tiempo) : ""; }
    else { fa.value = pesoMostrado(s) > 0 ? num(pesoMostrado(s)) : ""; if (n0(s.pct) > 0 && !s.ciclo_id) fa.value = num(s.pct); fb.value = isoT ? (n0(s.tiempo) > 0 ? (n0(s.tiempo) < 60 ? String(n0(s.tiempo)) : fmtTiempo(s.tiempo)) : "") : n0(s.reps) || ""; if (!isoT && esRango(s) && !hecha(s)) { fb.value = ""; fb.placeholder = rangoTxt(s) + ": ¿cuántas?"; } }
    fc.value = recTexto(s);
    const fuerza = !dist && !mov;
    form.classList.toggle("br-fuerza", fuerza);
    brModo.hidden = !fuerza || !["peso", "reps"].includes(medidaDe(s.ejercicio_id)) && !(n0(s.peso) > 0) && !(n0(s.pct) > 0);   // v345: también en los medidos por repeticiones
    if (fuerza) ponerBrModo(n0(s.pct) > 0 && !s.ciclo_id ? (esPctReps(s) ? "reps" : "1rm") : ""); else { brPct = false; brRef = ""; brCalc.hidden = true; }
    if (fuerza && medidaDe(s.ejercicio_id) !== "peso" && !fa.value) fa.placeholder = "kg (opcional)";
    // Igual en las demás rondas pendientes de este ejercicio
    const otras = series.filter(x => x.ejercicio_id === s.ejercicio_id && x.id !== s.id && !hecha(x));
    brTodas.hidden = !otras.length;
    brTodas.querySelector("input").checked = false;
    brTodas.querySelector("span").textContent = "Igual en las otras " + otras.length + (otras.length === 1 ? " ronda pendiente" : " rondas pendientes");
    c.querySelectorAll("li").forEach(x => x.classList.remove("editando"));
    li.classList.add("editando");
    form.hidden = false;
    if (enfocar) (dist && n0(s.distancia) > 0 || !dist && !mov ? fb : fa).focus();
    fotoR = valoresR(); if (enfocar) guardarBor();
  };
  confirmarSemanaConBoton(form);
  ["input", "change", "click"].forEach(tipo => c.addEventListener(tipo, () => { if (c.isConnected) guardarBor(); }));
  form.querySelector(".cancelar-form").addEventListener("click", () => { delete borradores[claveBor]; pintarBloques(true); });
  const terminar = () => pintarBloques(true);

  const cont = c.querySelector(".rondas");
  rondas.forEach(r => {
    const fila = document.createElement("div");
    fila.className = "ronda";
    fila.innerHTML = '<span class="r-lab"></span><ol class="series"></ol>';
    fila.querySelector(".r-lab").textContent = "R" + r;
    const ol = fila.querySelector("ol");
    series.filter(s => n0(s.ronda) === r).sort((a, b) => a.orden - b.orden).forEach(s => {
      const li = document.createElement("li");
      li.className = hecha(s) ? "" : "plan";
      li.innerHTML = '<span class="n">✓</span><button type="button" class="sv"><span class="sv-p"></span></button>';
      if (!hecha(s)) {
        const m = document.createElement("button");
        m.type = "button"; m.className = "marcar";
        m.setAttribute("aria-label", "Marcar como hecho: ronda " + r + ", " + nombreEj(s.ejercicio_id));
        m.addEventListener("click", () => tipoDe(s.ejercicio_id) === "fuerza" && pideDato(s) ? editar(s, li) : marcarHecha(s, { ...s, hecha: true, peso: pesoMostrado(s) }));
        li.querySelector(".n").replaceWith(m);
      } else li.querySelector(".n").replaceWith(botonHecha(s, "✓", "ronda " + r + ", " + nombreEj(s.ejercicio_id)));
      // El nombre del tramo solo si aporta algo: «Series 1000 m · 1000 m» se queda en «1000 m»
      const nomTramo = !distDeNombre(nombreEj(s.ejercicio_id)) ? nombreEj(s.ejercicio_id) + " · " : "";
      li.querySelector(".sv-p").textContent = (nomTramo + serieTexto(s)).replace(/(\d) (reps?|kg|s|min|m|km)\b/g, "$1\u00a0$2").replace(/ \(/g, "\u00a0(");   // v373: sin saltos de línea entre cifra y unidad («10 reps (50 kg)»); solo cambia el espacio, no el valor
      if (descTexto(s)) { const d = document.createElement("span"); d.className = "desc"; d.textContent = descTexto(s); li.querySelector(".sv").appendChild(d); }
      if (!hecha(s) && tipoDe(s.ejercicio_id) === "carrera") { const o = objetivoSerie(s); if (o) { const ob = document.createElement("span"); ob.className = "objetivo"; ob.textContent = textoObjetivo(o); li.querySelector(".sv").appendChild(ob); } }
      if (esDistancia(tipoDe(s.ejercicio_id)) && li.querySelector(".sv").children.length > 1) li.classList.add("fila-dist-bloque");
      li.dataset.rondaSerie = s.id;
      li.querySelector(".sv").setAttribute("aria-label", "Apuntar ronda " + r + ", " + nombreEj(s.ejercicio_id) + ": " + serieTexto(s));
      li.querySelector(".sv").addEventListener("click", () => editar(s, li));
      const notaT = !notaComun && r === rondas[0] ? notasT[primera.findIndex(x => x.ejercicio_id === s.ejercicio_id)] : "";
      if (notaT) { const d = document.createElement("span"); d.className = "nota-tramo"; d.textContent = notaT; li.querySelector(".sv").appendChild(d); }
      const ejV = db.ejercicios[s.ejercicio_id];
      if (r === rondas[0] && ejV && ejV.video_url) {
        const v = document.createElement("button");
        v.type = "button"; v.className = "br-video"; v.textContent = "▶";
        v.title = "Ver el vídeo"; v.setAttribute("aria-label", "Ver el vídeo de " + (ejV.nombre || "este ejercicio"));
        v.addEventListener("click", ev => { ev.stopPropagation(); verVideo(ejV); });
        li.appendChild(v);
      }
      // ⋯ de cada ejercicio del bloque (en la primera ronda): su ficha, su descripción o quitarlo del bloque
      if (ejV) {   // v373: en todas las rondas (antes solo en R1); mismo menú y misma acción sobre todo el ejercicio
        const mb = document.createElement("button");
        mb.type = "button"; mb.className = "menu-btn br-menu"; mb.textContent = "⋯";
        mb.setAttribute("aria-label", "Opciones de " + (ejV.nombre || "este ejercicio"));
        mb.addEventListener("click", ev => {
          ev.stopPropagation();
          const delEj = series.filter(x => x.ejercicio_id === s.ejercicio_id);
          abrirMenu(ejV.nombre || "Ejercicio", "En esta superserie · " + delEj.length + (delEj.length === 1 ? " serie" : " series"), [
            { texto: "Ver ficha del ejercicio", accion: () => abrirDetalle(s.ejercicio_id, contextoCarga(dia.id, s.grupo, delEj)) },
            sinCarga(s.ejercicio_id) && pendientesCarga(s.ejercicio_id, contextoCarga(dia.id, s.grupo, delEj)).length && { texto: "Quitar peso previsto en este entreno y día…", accion: () => ofrecerRetiradaCarga(s.ejercicio_id, contextoCarga(dia.id, s.grupo, delEj)) },
            { texto: notaDe(delEj) ? "Editar la descripción…" : "+ Descripción (tempo, banda, EEP…)", accion: () => editarNota(dia, delEj, "Descripción de " + (ejV.nombre || "el ejercicio")) },
            variosTramos && { texto: "Quitar de la superserie", peligro: true, confirmar: "Pulsa otra vez: se borran sus " + plural(delEj.length, "serie", "series") + " de todas las rondas", accion: () => {
              const antes = delEj.map(x => ["series", { ...x }]);
              delEj.forEach(x => cambiar("series", { ...x, borrado: true }, true));
              persistir(); pintarDia(dia);
              avisoDeshacer((ejV.nombre || "Ejercicio") + " quitado de la superserie", antes);
            } }
          ]);
        });
        li.appendChild(mb);
      }
      if (prs[s.ejercicio_id] && prs[s.ejercicio_id].has(s.id)) { const p = document.createElement("span"); p.className = "pr"; p.textContent = "PR"; li.appendChild(p); }
      ol.appendChild(li);
    });
    cont.appendChild(fila);
  });

  [fa, fb].forEach((inp, k) => inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); (form.classList.contains("br-fuerza") ? (k ? fa : fc) : (k ? fc : fb)).focus(); } }));
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!e.submitter?.matches(".anadir") || !editando) return;
    const rec = leerRecuperacion(fc.value);
    if (!rec) { fc.focus(); return; }
    let sugRonda = 0;
    const fila = { ...editando, descanso: rec.descanso, rec_dist: rec.rec_dist, hecha: dia.id <= iso(new Date()) };
    if (esDistancia(tipoDe(fila.ejercicio_id))) {
      fila.distancia = leerDist(fa.value);
      fila.tiempo = leerTiempo(fb.value);
      if (isNaN(fila.tiempo)) { fb.focus(); return; }
      if (!(fila.distancia > 0) && !(fila.tiempo > 0)) { fa.focus(); return; }
    } else if (tipoDe(fila.ejercicio_id) === "movilidad") {
      fila.reps = parseInt(fa.value, 10) || 0;
      fila.tiempo = leerSegs(fb.value);
      if (isNaN(fila.tiempo)) { fb.focus(); return; }
      if (!(fila.reps > 0) && !(fila.tiempo > 0)) { fa.focus(); return; }
    } else {
      const x = parseFloat((fa.value.trim().replace(/%\s*$/, "") || "0").replace(",", "."));
      if (!(x >= 0)) { fa.focus(); return; }
      fila.pct = brPct ? x : 0;
      fila.pct_ref = brPct && brRef === "reps" ? "reps" : "";   // v345: la referencia viaja con el %
      fila.peso = brRef === "reps" && brPct ? 0 : brPct ? kgDePct(fila.ejercicio_id, x) : x;
      if (brPct && !(x > 0)) { fa.focus(); return; }   // v251: en % sin 1RM se guarda el % (sin kg)
      if (fila.ciclo_id && !brPct) fila.ciclo_id = "";
      fila.max_tiempo = false; fila.max_reps = false;
      if (ladoDe(fila.ejercicio_id)) fila.por_lado = true;
      const escritoMax = /^\s*(m[aá]x|amrap|fallo)/i.test(fb.value), m = escritoMax && brM === "reps" ? "maxr" : escritoMax && brM === "t" ? "maxt" : brM;
      const txt = escritoMax ? "" : fb.value;
      if (m === "t" || m === "maxt") {
        fila.reps = 0; fila.tiempo = txt.trim() ? leerSegs(txt) : 0;
        if (m === "t" && !(fila.tiempo > 0)) { fb.focus(); return; }
        if (isNaN(fila.tiempo)) { fb.focus(); return; }
        if (m === "maxt") fila.max_tiempo = true;
      } else {
        const g = m === "reps" ? leerRango(txt) : null;
        fila.tiempo = 0; fila.reps = g ? g.min : txt.trim() ? parseInt(txt, 10) : 0;
        if (g) { fila.rango_min = g.min; fila.rango_max = g.max; fila.hecha = false; }   // escribir una ventana es planificar
        else if (m !== "reps") { fila.rango_min = 0; fila.rango_max = 0; }
        if (m === "reps" && !(fila.reps > 0) && fila.pct_ref === "reps") { fila.hecha = false; if (!txt.trim()) { const sg = textoPctReps(fila.ejercicio_id, fila.pct).reps || 0; if (sg > 0) { fila.reps = sg; sugRonda = sg; } } }   // v345: % de repeticiones sin reps apuntadas: planificada · v352: con máximo de repeticiones y el campo vacío se guardan las sugeridas (foto del momento)
        else if (m === "reps" && !(fila.reps > 0)) { fb.focus(); return; }
        if (isNaN(fila.reps)) { fb.focus(); return; }
        if (m === "maxr") fila.max_reps = true;
      }
    }
    if (!brTodas.hidden && brTodas.querySelector("input").checked) {
      const copia = { peso: fila.peso, pct: fila.pct, pct_ref: pctRefDe(fila), reps: fila.reps, tiempo: fila.tiempo, distancia: fila.distancia, max_tiempo: !!fila.max_tiempo, max_reps: !!fila.max_reps, rango_min: n0(fila.rango_min), rango_max: n0(fila.rango_max), por_lado: !!fila.por_lado, descanso: fila.descanso, rec_dist: fila.rec_dist, ciclo_id: fila.ciclo_id || "" };
      series.filter(x => x.ejercicio_id === fila.ejercicio_id && x.id !== fila.id && !hecha(x)).forEach(x => cambiar("series", { ...x, ...copia }, true));
    }
    delete borradores[claveBor];
    cambiar("series", fila);
    terminar(fila);
    if (sugRonda > 0) { const n = sugRonda; setTimeout(() => avisoDeshacer("Repeticiones previstas: " + n + " (sugeridas)", null, false, true), 0); }
    if (fila.hecha) avisarSiPR(fila);
  });
  const bor = borradores[claveBor], sBor = bor && series.find(x => x.id === bor.sid);
  if (sBor) {
    editar(sBor, c.querySelector('li[data-ronda-serie="' + CSS.escape(sBor.id) + '"]'), false);
    ponerBrM(bor.m, true); ponerBrModo(typeof bor.pct === "string" ? bor.pct : !!bor.pct);
    fa.value = bor.a; fb.value = bor.b; fc.value = bor.c;
    brTodas.querySelector("input").checked = bor.todas; fotoR = bor.foto; pintarBrCalc();
  } else if (bor) delete borradores[claveBor];
  return c;
}

// «Reps ▾» de los bloques: cómo se mide la serie (en los isométricos, según su ficha, solo por tiempo)
// v375 (MEJ-UI-020 L4): el botón de unidad abre un menú con nombre (en vez de ciclar). Solo ofrece los modos válidos de modosPct (sin «% lastre» en ejercicios sin carga)
function menuUnidad(id, actual, sinKg, alElegir) {
  const lastre = medidaDe(id) === "reps";
  const nombre = m => m === "reps" ? "% de las repeticiones máximas (% reps)" : m === "1rm" ? (lastre ? "% del 1RM de lastre (% lastre)" : "% del 1RM") : sinKg ? "Sin peso: solo repeticiones" : "Kilos (kg)";
  abrirMenu("¿En qué unidad va el valor?", "", modosPct(id).map(m => ({ texto: (m === actual ? "✓ " : "") + nombre(m), accion: () => alElegir(m) })));
}
const NOMBRE_MEDIDA = { reps: "Reps", t: "⏱ Tiempo", maxr: "Máx. reps", maxt: "Máx. tiempo" };
function menuMedida(ejId, alElegir, conReps = false) {
  const solo = soloTiempo(ejId) && !conReps;   // v371: la ficha no admite repeticiones; si la serie ya las tiene guardadas (conReps) se ofrece todo como antes
  const iso = (medidaDe(ejId) === "tiempo" && !medidasPropias(ejId).includes("reps")) || solo;   // v375: si la FICHA admite repeticiones (medidas propias), manda la ficha aunque el modo de progreso sea «Isométrico»
  abrirMenu("¿Cómo se mide la serie?", solo ? "Su ficha solo admite tiempo" : iso ? "Es isométrico (en su ficha): va por tiempo" : "", (iso ? [["t", "⏱ Tiempo"], ["maxt", "Máx. tiempo (aguantar)"]]
    : [["reps", "Repeticiones"], ["t", "⏱ Tiempo (isométrico)"], ["maxr", "Máx. repeticiones"], ["maxt", "Máx. tiempo (aguantar)"]]).map(([m, t]) => ({ texto: t, accion: () => alElegir(m) })));
}
// Ventana para crear un bloque: tramos (con sus valores y recuperación) y número de rondas
let diaBloque = null, tramos = [];
let grupoBloque = "";
let parteBloque = "";
// v373: rondas del creador con el mismo control −/+ del editor (1 a 50); el valor sigue en #blqRondas
function pintarRondasCrea() {
  const n = Math.max(1, Math.min(50, parseInt($("blqRondas").value, 10) || 1));
  $("blqRondas").value = String(n); $("blqRondasN").textContent = "×" + n;
  $("blqMenos").disabled = n <= 1; $("blqMas").disabled = n >= 50;
}
function abrirBloque(dia, grupoDestino, parteDestino) {
  diaBloque = dia;
  grupoBloque = grupoDestino || "";
  parteBloque = parteDestino || "";
  tramos = [];
  $("blqRondas").value = "4"; pintarRondasCrea();
  $("blqAviso").textContent = "";
  pintarTramos();
  $("dlgBloque").showModal();
}
function pintarTramos() {
  const cont = $("blqTramos");
  cont.textContent = "";
  if (!tramos.length) { const p = document.createElement("p"); p.className = "vacio-lista"; p.textContent = "Añade el primer ejercicio: por ejemplo «Series 1000 m», o «Press banca» y luego «Remo» para una superserie."; cont.appendChild(p); }
  tramos.forEach((t, k) => {
    const dist = esDistancia(tipoDe(t.ejercicio_id));
    const fila = document.createElement("div");
    fila.className = "tramo";
    fila.innerHTML = '<div class="tr-cab"><span class="tr-n"></span><button type="button" class="quitar">✕</button></div>' +
      '<div class="ns-fila"><input class="in-a" autocomplete="off"><span class="por"></span><input class="in-b" autocomplete="off"><button type="button" class="medida-btn tr-medida" hidden>Reps ▾</button><button type="button" class="modo tr-modo" hidden aria-label="Cambiar entre kg y % del 1RM">kg</button></div>' +
      '<p class="calc tr-calc" hidden></p>' +
      '<label class="tr-desc"><span class="tr-desc-t">Descanso después</span><input class="in-c" inputmode="decimal" autocomplete="off" placeholder="⏱ descanso después: 1,30 o 300 m" aria-label="Descanso después de este ejercicio (tiempo o metros); en el último, es el descanso entre rondas"></label>';
    fila.querySelector(".tr-desc-t").textContent = k === tramos.length - 1 ? "Descanso entre rondas" : "Descanso después";   // v373: etiqueta visible (antes solo el marcador, que desaparecía al escribir)
    // v341 (INC-BLQ): el nombre del tramo abre la ficha del ejercicio (sobre el creador; al cerrarla se vuelve aquí con los valores intactos)
    const nEl = fila.querySelector(".tr-n"), nBtn = document.createElement("button");
    nEl.append((k + 1) + ". ");
    nBtn.type = "button"; nBtn.className = "tr-nombre"; nBtn.textContent = nombreEj(t.ejercicio_id);
    nBtn.setAttribute("aria-label", "Ver la ficha de " + nombreEj(t.ejercicio_id));
    nBtn.addEventListener("click", () => abrirFichaDesde("creador", t.ejercicio_id));
    nEl.append(nBtn, etiquetaTipo(tipoDe(t.ejercicio_id)));
    { const lt = etiquetaLado(t.ejercicio_id); if (lt) nEl.append(lt); }   // v343
    t.k = claseEj(t.ejercicio_id);
    const [a, b, cc] = [".in-a", ".in-b", ".in-c"].map(x => fila.querySelector(x));
    const mov = tipoDe(t.ejercicio_id) === "movilidad";
    const fza = !dist && !mov, med = fza ? medidaDe(t.ejercicio_id) : "";
    a.placeholder = dist ? UD() : mov ? "reps" : med !== "peso" ? "kg (opcional)" : "kg"; a.inputMode = "decimal"; a.setAttribute("aria-label", dist ? "Distancia en " + UD() : mov ? "Repeticiones" : "Peso en kg");
    b.placeholder = dist ? "tiempo" : "tiempo 45 s"; b.inputMode = "decimal"; b.setAttribute("aria-label", dist ? "Tiempo (puedes dejar los metros vacíos)" : "Tiempo: 45 son segundos");
    if (mov && soloTiempo(t.ejercicio_id)) { a.hidden = true; t.a = ""; a.value = ""; fila.querySelector(".por").hidden = true; }   // v371: movilidad solo tiempo: sin campo de repeticiones
    const tmed = fila.querySelector(".tr-medida");
    const pintarM = () => {
      const tt = t.m === "t" || t.m === "maxt", mx = t.m === "maxr" || t.m === "maxt";
      tmed.textContent = NOMBRE_MEDIDA[t.m] + " ▾";
      b.disabled = mx; if (mx) b.value = "";
      b.placeholder = mx ? "máx" : tt ? "seg" : "reps"; b.inputMode = tt ? "decimal" : "numeric";
      b.setAttribute("aria-label", mx ? "Al máximo" : tt ? "Tiempo: 45 son segundos" : "Repeticiones");
      fila.querySelector(".por").textContent = tt ? "·" : "×";
    };
    fila.querySelector(".por").textContent = dist ? "" : mov ? "o" : "×";
    if (fza) {
      fila.classList.add("tr-fuerza");
      if (soloTiempo(t.ejercicio_id) && t.m && t.m !== "t" && t.m !== "maxt") t.b = "";   // v371: un tramo de un ejercicio solo tiempo no conserva repeticiones escritas
      if (!t.m || soloTiempo(t.ejercicio_id) && t.m !== "t" && t.m !== "maxt") t.m = med === "tiempo" || soloTiempo(t.ejercicio_id) ? "t" : /^\s*m[aá]x/i.test(String(t.b)) ? "maxr" : "reps";
      tmed.hidden = false;
      tmed.addEventListener("click", () => menuMedida(t.ejercicio_id, m => { const antes = t.m === "t" || t.m === "maxt"; t.m = m; if (antes !== (m === "t" || m === "maxt")) { t.b = ""; b.value = ""; } pintarM(); if (!b.disabled) b.focus(); }));
    }
    // kg o % del 1RM, como en los ejercicios
    const tm = fila.querySelector(".tr-modo"), tc = fila.querySelector(".tr-calc");
    // v345: t.p = false (kg) · true (% del 1RM / de lastre) · "reps" (% del máximo de repeticiones, solo en los medidos por repeticiones)
    const modoT = () => t.p === "reps" ? "reps" : t.p ? "1rm" : "";
    const pintarTc = () => {
      tm.textContent = etiquetaModoPct(t.ejercicio_id, modoT(), false); tm.classList.toggle("activo", !!t.p);
      if (fza) a.placeholder = t.p ? marcadorModoPct(t.ejercicio_id, modoT()) : med !== "peso" ? "kg (opcional)" : "kg";
      tc.hidden = !t.p;
      const vt = parseFloat(String(a.value).replace(",", "."));
      if (t.p === "reps") { tc.textContent = textoPctRepsForm(t.ejercicio_id, vt); const tr = vt > 0 ? textoPctReps(t.ejercicio_id, vt) : null; if (!b.disabled && t.m !== "t" && t.m !== "maxt") b.placeholder = tr && tr.reps > 0 ? String(tr.reps) : "reps (opcional)"; }
      else { tc.textContent = textoPctForm(t.ejercicio_id, vt); if (fza && !b.disabled && t.m !== "t" && t.m !== "maxt") b.placeholder = "reps"; }   // v338
    };
    tm.hidden = !fza || !["peso", "reps"].includes(med);
    tm.setAttribute("aria-label", med === "reps" ? "Unidad: kg, % del máximo de repeticiones o % del 1RM de lastre" : "Cambiar entre kg y % del 1RM");
    const aplicarTm = sig => {   // v375
      if (sig === modoT()) return;
      const v = parseFloat(String(a.value).replace(",", ".")), ref = rmPersonal(t.ejercicio_id);
      if (sig === "1rm" && !t.p) { t.p = true; a.value = v > 0 && ref ? num(Math.round(v / ref * 100)) : ""; }
      else if (sig === "" && t.p === true) { const kg = v > 0 ? kgDePct(t.ejercicio_id, v) : 0; t.p = false; a.value = kg ? num(kg) : ""; }
      else { t.p = sig === "reps" ? "reps" : sig === "1rm"; a.value = ""; if (sig === "reps" && !t.bTocado && !b.disabled && t.m !== "t" && t.m !== "maxt") { t.b = ""; b.value = ""; } }   // v351: «% reps» no vuelca las reps de la última serie
      t.a = a.value; pintarTc();
    };
    tm.addEventListener("click", () => menuUnidad(t.ejercicio_id, modoT(), false, aplicarTm));
    a.value = t.a; b.value = t.b; cc.value = t.c;
    if (fza) { pintarTc(); pintarM(); t.b = b.value; }
    a.addEventListener("input", () => { if (fza && /%\s*$/.test(a.value) && !tm.hidden) { a.value = a.value.replace(/\s*%\s*$/, ""); t.p = true; } t.a = a.value; if (fza) pintarTc(); });
    b.addEventListener("input", () => { t.b = b.value; t.bTocado = true; });
    cc.addEventListener("input", () => { t.c = cc.value; });
    const q = fila.querySelector(".quitar");
    q.setAttribute("aria-label", "Quitar el ejercicio " + (k + 1));
    q.addEventListener("click", () => { tramos.splice(k, 1); pintarTramos(); });
    cont.appendChild(fila);
  });
}
// v341: ficha del ejercicio abierta desde el creador de superseries. El creador (otro diálogo) sigue abierto debajo y conserva los tramos; al cerrarla
// se repintan los tramos para reflejar lo que haya cambiado (nombre, tipo/medida, «por lado»). Si el ejercicio cambia de clase (distancia / movilidad /
// fuerza), los valores escritos de ese tramo no significarían lo mismo y se vacían.
// Mecanismo común (creador de superseries y «Editar superserie»): la ficha se abre sobre el diálogo de origen, que sigue abierto debajo con su borrador;
// al cerrarla se vuelve a él y se refresca lo que la ficha haya cambiado.
let fichaDesde = null;   // "creador" | "editor" | null
const claseEj = id => esDistancia(tipoDe(id)) ? "d" : tipoDe(id) === "movilidad" ? "m" : "f";   // distancia / movilidad / fuerza: si cambia, los valores escritos ya no significan lo mismo
function abrirFichaDesde(origen, id) {
  if (!ejercicioVivo(id)) return;
  fichaDesde = origen;
  abrirDetalle(id);
}
function volverDeFicha() {
  if (!fichaDesde || $("detalle").open) return;
  const o = fichaDesde; fichaDesde = null;
  if (o === "creador" && $("dlgBloque").open) volverAlCreador();
  else if (o === "editor" && $("dlgEditBloque").open) ebTrasFicha();
}
function volverAlCreador() {
  tramos = tramos.filter(t => ejercicioVivo(t.ejercicio_id));
  tramos.forEach(t => {
    const k = claseEj(t.ejercicio_id);
    if (t.k && t.k !== k) { t.a = ""; t.b = ""; delete t.m; delete t.p; }
  });
  pintarTramos();
}
$("detalle").addEventListener("close", volverDeFicha);
// Red de seguridad: si por cualquier motivo el navegador no emitiera «close» al cerrar la ficha, el primer gesto sobre el diálogo de origen la sincroniza.
["pointerdown", "focusin"].forEach(ev => ["dlgBloque", "dlgEditBloque"].forEach(d => $(d).addEventListener(ev, volverDeFicha, true)));
$("blqAnadir").addEventListener("click", () => abrirSelector(diaBloque, id => {
  const h = seriesDe(id), u = h[h.length - 1];
  const dist = esDistancia(tipoDe(id)), mov = tipoDe(id) === "movilidad";
  tramos.push(mov ? { ejercicio_id: id, a: u ? String(n0(u.reps) || "") : "", b: u ? (n0(u.tiempo) > 0 ? (n0(u.tiempo) < 60 ? String(n0(u.tiempo)) : fmtTiempo(u.tiempo)) : "") : "", c: "" } : { ejercicio_id: id,
    a: u ? String(dist ? distCampo(u.distancia) : (n0(u.peso) > 0 ? num(u.peso) : "")) : (dist && distDeNombre(nombreEj(id)) ? distCampo(distDeNombre(nombreEj(id))) : ""),
    b: u ? (dist ? (n0(u.tiempo) > 0 ? fmtTiempo(u.tiempo) : "") : soloTiempo(id) ? (n0(u.tiempo) > 0 ? (n0(u.tiempo) < 60 ? String(n0(u.tiempo)) : fmtTiempo(u.tiempo)) : "") : String(n0(u.reps) || "")) : "",   // v371: solo tiempo: el campo es el tiempo de la última serie, nunca sus repeticiones
    c: "" });   // la recuperación no se arrastra de otros días
  pintarTramos();
}));
$("blqMenos").addEventListener("click", () => { $("blqRondas").value = String(parseInt($("blqRondas").value, 10) - 1); pintarRondasCrea(); });
$("blqMas").addEventListener("click", () => { $("blqRondas").value = String(parseInt($("blqRondas").value, 10) + 1); pintarRondasCrea(); });
$("blqVacio").addEventListener("click", () => {
  const rondas = parseInt($("blqRondas").value, 10);
  if (!(rondas >= 1 && rondas <= 50)) { $("blqAviso").textContent = "Las rondas deben estar entre 1 y 50."; return; }
  bloquesVacios[diaBloque.id + "|" + nuevoId()] = { g: grupoBloque, p: parteBloque, r: rondas };
  guardarVacios();
  $("dlgBloque").close();
  pintarDia(diaBloque);
  setEstado("Superserie vacía ×" + rondas + " creado: arrastra ejercicios encima con ≡");
});
$("blqCrear").addEventListener("click", () => {
  let sugCreador = 0;
  const rondas = parseInt($("blqRondas").value, 10), aviso = $("blqAviso");
  if (!tramos.length) { aviso.textContent = "Añade al menos un ejercicio."; return; }
  if (!(rondas >= 1 && rondas <= 50)) { aviso.textContent = "Las rondas deben estar entre 1 y 50."; return; }
  const lista = [];
  for (const [k, t] of tramos.entries()) {
    const rec = leerRecuperacion(t.c);
    if (!rec) { aviso.textContent = "Revisa la recuperación del ejercicio " + (k + 1) + " (por ejemplo 2,00 o 300 m)."; return; }
    const v = { peso: 0, reps: 0, distancia: 0, tiempo: 0, descanso: rec.descanso, rec_dist: rec.rec_dist };
    if (esDistancia(tipoDe(t.ejercicio_id))) {
      v.distancia = leerDist(t.a);
      v.tiempo = leerTiempo(t.b);
      if (isNaN(v.tiempo)) { aviso.textContent = "Revisa el tiempo del ejercicio " + (k + 1) + " (por ejemplo 3,40)."; return; }
      if (!(v.distancia > 0) && !(v.tiempo > 0)) { aviso.textContent = "Pon los metros o el tiempo del ejercicio " + (k + 1) + "."; return; }
    } else if (tipoDe(t.ejercicio_id) === "movilidad") {
      v.reps = parseInt(t.a, 10) || 0;
      v.tiempo = leerSegs(t.b);
      v.por_lado = ladoDe(t.ejercicio_id);   // v342
      if (isNaN(v.tiempo) || (!(v.reps > 0) && !(v.tiempo > 0))) { aviso.textContent = "Pon las repeticiones o el tiempo del ejercicio " + (k + 1) + "."; return; }
    } else {
      const conPct = t.p || /%\s*$/.test(String(t.a));
      v.peso = parseFloat((String(t.a).trim().replace(/\s*%\s*$/, "") || "0").replace(",", "."));
      if (conPct && v.peso > 0 && t.p === "reps") { v.pct = v.peso; v.pct_ref = "reps"; v.peso = 0; }   // v345: % del máximo de repeticiones: nunca kg
      else if (conPct && v.peso > 0) { v.pct = v.peso; v.peso = kgDePct(t.ejercicio_id, v.pct); }   // v251: sin 1RM en la ficha se guarda el % (sin kg)
      v.por_lado = ladoDe(t.ejercicio_id);   // v342: lo manda solo la ficha (valor actual al crear)
      if (!(v.peso >= 0)) { aviso.textContent = "Revisa el peso del ejercicio " + (k + 1) + "."; return; }
      const esMx = t.m === "maxr" || t.m === "maxt" || /^\s*(m[aá]x|amrap|fallo)/i.test(t.b);
      if (t.m === "t" || t.m === "maxt" || !t.m && medidaDe(t.ejercicio_id) === "tiempo") {
        if (esMx) v.max_tiempo = true;
        else { v.tiempo = leerSegs(t.b); if (!(v.tiempo > 0)) { aviso.textContent = "Pon los segundos del ejercicio " + (k + 1) + " (o «máx»)."; return; } }
      } else {
        const g = esMx ? null : leerRango(t.b);
        v.reps = esMx ? 0 : g ? g.min : parseInt(t.b, 10);
        if (g) { v.rango_min = g.min; v.rango_max = g.max; }
        if (esMx) v.max_reps = true;
        if (!(v.reps > 0) && !esMx && v.pct_ref === "reps") { v.reps = !g && !String(t.b).trim() ? (textoPctReps(t.ejercicio_id, v.pct).reps || 0) : 0; if (v.reps > 0) sugCreador = v.reps; }   // v345: % de repeticiones: las reps se apuntan al hacerla · v352: con máximo de repeticiones y el campo vacío se guardan las sugeridas (foto del momento)
        else if (!(v.reps > 0) && !esMx) { aviso.textContent = "Pon las repeticiones del ejercicio " + (k + 1) + " (o «máx»)."; return; }
      }
    }
    lista.push({ ejercicio_id: t.ejercicio_id, series: Array.from({ length: rondas }, () => ({ ...v })) });
  }
  pegarItems(diaBloque.id, [{ bloque: true, grupo: grupoBloque, seccion: parteBloque, tramos: lista }]);
  persistir();
  $("dlgBloque").close();
  pintarDia(diaBloque);
  if (sugCreador > 0) { const n = sugCreador; setTimeout(() => avisoDeshacer("Repeticiones previstas: " + n + " (sugeridas)", null, false, true), 0); }
});

// ---------- Elegir o crear ejercicio ----------
let diaSelector = null, alElegirSel = null;
// Tipo de entrenamiento elegido en el buscador ("" = todos): solo se ven y se crean ejercicios de ese tipo
let tipoSel = leer("tipo-sel-v1") || "";
function aplicarClasificacionSelector() {   // v263: filtros de clasificación del buscador (ocultos sin P8)
  $("selClasif").hidden = !clasifOk();
  if (clasifOk()) pintarFiltroClasif($("selClasif"), filtroSel, "filtro-clasif-sel-v1", () => pintarSelector());
}
function pintarFiltroTipo() {
  $("selTipo").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tipo === tipoSel)));
}
$("selTipo").addEventListener("click", ev => {
  const b = ev.target.closest("button[data-tipo]");
  if (!b) return;
  tipoSel = b.dataset.tipo;
  escribir("tipo-sel-v1", tipoSel);
  pintarFiltroTipo();
  pintarSelector();
  $("buscarEj").focus();
});
function crearEjercicio(nombre, tipo) {
  const nombreLimpio = nombre.trim(), tipoLimpio = TIPOS[tipo] ? tipo : "fuerza";
  const existente = vivos("ejercicios").find(e => e.tipo === tipoLimpio && compacto(e.nombre) === compacto(nombreLimpio));
  if (existente) return existente.id;
  // Guarda de lógica (además de la RLS del servidor): una cuenta sin permiso de catálogo no crea ejercicios por ninguna vía.
  if (!puedeCrearEjercicios()) { setEstado("Tu cuenta no puede crear ejercicios. Elige uno del catálogo o pide al administrador que lo añada.", true); throw new FaltaEjercicio(nombreLimpio); }
  const id = nuevoId();
  cambiar("ejercicios", { id, user_id: sesion.user_id, nombre: nombreLimpio, tipo: tipoLimpio, video_url: "", notas: "", compartido: true, borrado: false });
  // Catálogo único: todo ejercicio nuevo es COMÚN (lo verán todos los usuarios aprobados). Sus datos personales (series, marcas, 1RM…) siguen siendo privados.
  setEstado("«" + nombreLimpio + "» se ha añadido al catálogo común: lo verán todos los usuarios aprobados. Tus series y marcas siguen siendo solo tuyas.");
  return id;
}
let grupoSel = "";
let parteSel = "";
// Buscador móvil: seguir el área visible al aparecer el teclado, sin alterar el zoom de la barra.
const vistaSelector = (() => {
  const d = $("selector"), vv = window.visualViewport, movil = matchMedia("(max-width: 760px)");
  let origen = null, elegido = false, turno = 0, pendientes = [];
  const cancelar = () => { turno++; pendientes.forEach(clearTimeout); pendientes = []; };
  const ajustar = () => {
    const activo = movil.matches;
    d.classList.toggle("selector-visible", activo);
    if (activo) {
      d.style.setProperty("--selector-top", Math.max(0, vv?.offsetTop || 0) + "px");
      d.style.setProperty("--selector-alto", (vv?.height || innerHeight) + "px");
    } else {
      d.style.removeProperty("--selector-top"); d.style.removeProperty("--selector-alto");
    }
  };
  const alCambiar = () => { if (d.open) ajustar(); };
  vv?.addEventListener("resize", alCambiar, { passive: true });
  vv?.addEventListener("scroll", alCambiar, { passive: true });
  window.addEventListener("resize", alCambiar, { passive: true });
  // Una interacción nueva cancela cualquier restauración pendiente de un cierre anterior.
  ["touchstart", "pointerdown", "wheel", "keydown"].forEach(t => document.addEventListener(t, cancelar, { passive: true, capture: true }));
  d.addEventListener("close", () => {
    const volver = origen; origen = null;
    d.classList.remove("selector-visible");
    d.style.removeProperty("--selector-top"); d.style.removeProperty("--selector-alto");
    cancelar();
    // Elegir conserva el desplazamiento/foco propios de la inserción. Otros diálogos tampoco se desplazan.
    if (!volver || elegido || document.querySelector("dialog[open]")) return;
    const actual = turno;
    const restaurar = () => { if (turno === actual && !d.open && !document.querySelector("dialog[open]")) scrollTo(volver.x, volver.y); };
    restaurar();
    pendientes = [200, 700].map(ms => setTimeout(restaurar, ms));
  });
  return {
    abrir(dia) { cancelar(); elegido = false; origen = movil.matches && dia ? { x: scrollX, y: scrollY } : null; ajustar(); },
    elegir() { elegido = true; }
  };
})();

function abrirSelector(dia, alElegir, grupoDestino, parteDestino) {
  const textoBusqueda = puedeCrearEjercicios() ? "Buscar o crear ejercicio…" : "Buscar ejercicio del catálogo…";
  $("buscarEj").placeholder = textoBusqueda;
  $("buscarEj").setAttribute("aria-label", textoBusqueda);
  vistaSelector.abrir(dia);
  diaSelector = dia;
  alElegirSel = alElegir || null;
  grupoSel = grupoDestino || "";
  parteSel = parteDestino || "";
  // Si el día ya tiene ejercicios de un solo tipo, el buscador se abre en ese tipo
  const tiposDia = dia ? [...new Set(seriesDelDia(dia.id).map(s => s.ejercicio_id).concat((enEspera[dia.id] || []).map(ejDeClave)).map(tipoDe))] : [];
  if (tiposDia.length === 1) tipoSel = tiposDia[0];
  pintarFiltroTipo();
  aplicarClasificacionSelector();
  $("buscarEj").value = "";
  pintarSelector();
  $("selector").showModal();
  $("buscarEj").focus();
}
function elegir(id) {
  vistaSelector.elegir();
  const dia = diaSelector;
  $("selector").close();
  if (alElegirSel) { const f = alElegirSel; alElegirSel = null; f(id); return; }
  // El mismo ejercicio otra vez en la misma parte: otra tarjeta («Press banca (2)»), con sus propias series
  const enParte = seriesVivas().filter(s => s.fecha === dia.id && s.ejercicio_id === id && !s.bloque_id && (s.grupo || "") === grupoSel && (s.seccion || "") === parteSel).map(s => n0(s.copia) > 1 ? n0(s.copia) : 1)
    .concat((enEspera[dia.id] || []).filter(k => ejDeClave(k) === id).map(k => copiaDeClave(k) || 1));   // los que esperan (sin series) usan una clave por día
  const idK = enParte.length ? id + "#" + (Math.max(...enParte) + 1) : id;
  {
    id = idK;
    enEspera[dia.id] = (enEspera[dia.id] || []).filter(x => x !== id).concat(id); guardarEspera();
    esperaOrden[dia.id + "|" + id] = Math.max(Date.now(), ...Object.values(esperaOrden).map(v => n0(v) + 1)); guardarEsperaOrden();   // v269: siempre posterior a los anteriores
    if (grupoSel) esperaGrupo[dia.id + "|" + id] = grupoSel; else delete esperaGrupo[dia.id + "|" + id];
    if (parteSel) esperaParte[dia.id + "|" + id] = parteSel; else delete esperaParte[dia.id + "|" + id];
    // v250: en una parte sin series con posición guardada, el ejercicio nuevo queda en ese sitio (y su primera serie también)
    const ancla = parteSel ? (posPartes[dia.id + "|" + grupoSel] || {})[parteSel] : undefined;
    if (ancla) { esperaAntes[dia.id + "|" + id] = ancla; escribir("espera-antes-v1", esperaAntes); }
    guardarSesiones();
  }
  pintarDia(dia);
  const inp = dia.bloquesEl.querySelector('[data-ej="' + id + '"] .in-a');
  if (inp) { inp.scrollIntoView({ block: "center", behavior: "smooth" }); inp.focus(); }
}
function pintarSelector() {
  const q = $("buscarEj").value.trim(), lista = $("listaEj");
  lista.textContent = "";
  const uso = usoEjercicios();
  const ejs = uso.lista.filter(e => compacto(e.nombre).includes(compacto(q)) && (!tipoSel || tipoDe(e.id) === tipoSel) && coincideClasif(e, filtroSel));
  // «300», «300m» o «series 300 m» propone directamente «Series 300 m» de carrera
  const md = q.match(/^(?:series\s*(?:de\s*)?)?(\d+(?:[.,]\d+)?)\s*(m|km|metros)?$/i);
  const sugerencia = md ? "Series " + md[1] + " " + (md[2] && md[2].toLowerCase() === "km" ? "km" : "m") : "";
  if (puedeCrearEjercicios() && sugerencia && (!tipoSel || tipoSel === "carrera") && !vivos("ejercicios").some(e => compacto(e.nombre) === compacto(sugerencia))) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "opcion crear-dist";
    b.textContent = "+ Crear «" + sugerencia + "» (carrera) en el catálogo común";
    b.addEventListener("click", () => abrirNuevoEjercicio(sugerencia, "carrera"));   // v262: ficha en borrador antes de crear
    lista.appendChild(b);
  }
  if (puedeCrearEjercicios() && q && !ejs.some(e => compacto(e.nombre) === compacto(q)) && !SUGERIDOS.some(([n]) => compacto(n) === compacto(q))) {
    // Crear: el tipo que parece por el nombre va primero y resaltado
    const fila = document.createElement("div");
    fila.className = "crear-fila";
    const sugerido = tipoSel || adivinarTipo(q);
    const t = document.createElement("button");
    t.type = "button";
    t.className = "cf-t";
    t.textContent = "+ Crear «" + q + "» en el catálogo común (" + TIPOS[sugerido].nombre.toLowerCase() + ")" + (tipoSel ? "" : " · o elige el tipo:");
    t.addEventListener("click", () => abrirNuevoEjercicio(q, sugerido));
    fila.appendChild(t);
    (tipoSel ? [] : [sugerido].concat(Object.keys(TIPOS).filter(k => k !== sugerido))).forEach(k => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opcion-tipo t-" + k + (k === sugerido ? " sugerido" : "");
      b.textContent = TIPOS[k].nombre;
      b.addEventListener("click", () => abrirNuevoEjercicio(q, k));
      fila.appendChild(b);
    });
    lista.appendChild(fila);
  }
  ejs.forEach(e => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "opcion";
    b.textContent = e.nombre;
    b.appendChild(etiquetaTipo(tipoDe(e.id)));
    etiquetasClasif(e.id).forEach(([x, k]) => { const c = document.createElement("span"); c.className = "clasif-tag clasif-" + k; c.textContent = x; b.appendChild(c); });   // v263
    const veces = uso.n(e.id);
    if (veces) { const c = document.createElement("span"); c.className = "op-uso"; c.textContent = veces + (veces === 1 ? " vez" : " veces"); b.appendChild(c); }
    b.addEventListener("click", () => elegir(e.id));
    lista.appendChild(b);
  });
  const tengo = new Set(vivos("ejercicios").map(e => compacto(e.nombre)));
  const sug = SUGERIDOS.filter(([n, tipo]) => !tengo.has(compacto(n)) && compacto(n).includes(compacto(q)) && (!tipoSel || tipo === tipoSel) && !(clasifOk() && (filtroSel.region || filtroSel.tecnica)));   // v263: con filtro de clasificación, sin sugerencias (no tienen clasificación)
  if (puedeCrearEjercicios() && sug.length) {
    const h = document.createElement("p");
    h.className = "sug-tit";
    h.textContent = "Sugerencias";
    lista.appendChild(h);
    sug.forEach(([n, tipo]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opcion sugerida";
      b.textContent = n;
      b.appendChild(etiquetaTipo(tipo));
      b.addEventListener("click", () => abrirNuevoEjercicio(n, tipo));
      lista.appendChild(b);
    });
  }
  if (!lista.children.length) {
    const p = document.createElement("p");
    p.className = "vacio-lista";
    p.textContent = puedeCrearEjercicios() ? "Escribe el nombre del ejercicio (por ejemplo, Press banca, Series 1000 m o Crol) para crearlo." : (q ? "No hay ningún ejercicio con ese nombre en el catálogo. Si falta alguno, pídeselo al administrador." : "Todavía no hay ejercicios en el catálogo.");
    lista.appendChild(p);
  }
}
$("buscarEj").addEventListener("input", pintarSelector);
// ---------- v262 (INC-SEM-004): crear un ejercicio desde el buscador con su ficha en borrador ----------
// El buscador recuerda dónde se abrió (día, entreno, parte con su posición, o el tramo de un bloque). «+ Crear…» abre esta ficha SIN
// escribir nada; «Guardar y añadir» crea UNA sola ficha (personal o, si la cuenta edita el catálogo, común) y la añade UNA vez en ese
// mismo destino con elegir(), igual que un ejercicio existente. «Cancelar» (o Esc) vuelve al buscador con lo escrito y no crea nada.
// Un nombre que ya existe (mismo nombre, cualquier tipo) no se crea: se ofrece usar el existente o cambiar el nombre.
let borradorEj = null;
function abrirNuevoEjercicio(nombre, tipo) {
  if (!puedeCrearEjercicios()) { setEstado("Tu cuenta no puede crear ejercicios. Elige uno del catálogo o pide al administrador que lo añada.", true); return; }
  const t = TIPOS[tipo] ? tipo : "fuerza";
  borradorEj = { tipo: t, medidas: (MEDIDAS_BASE[t] || []).slice(), regiones: [], tecnica: false, destino: { dia: diaSelector, alElegir: alElegirSel, grupo: grupoSel, parte: parteSel }, hecho: false };
  $("neNombre").value = String(nombre || "").trim();
  $("neVideo").value = ""; $("neNotas").value = ""; $("neLado").checked = false;
  $("neComunL").hidden = true; $("neComun").checked = true;   // v266 beta: catálogo único, sin opción de ejercicio personal
  pintarNuevoEj();
  $("dlgNuevoEj").showModal();
  $("neNombre").focus();
}
const conflictosNombre = n => vivos("ejercicios").filter(e => compacto(e.nombre) === compacto(n));
function pintarNuevoEj() {
  const b = borradorEj;
  if (!b) return;
  const n = $("neNombre").value.trim(), posibles = MAGNITUDES_TIPO[b.tipo];
  $("neTipo").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.tipo === b.tipo)));
  $("neMagSec").hidden = !posibles || !columnaMedidas;
  const cont = $("neMag");
  cont.textContent = "";
  (posibles || []).forEach(m => {
    const x = document.createElement("button");
    x.type = "button"; x.className = "chip chip-op magnitud"; x.dataset.m = m; x.textContent = MAGNITUDES[m];
    x.setAttribute("aria-pressed", String(b.medidas.includes(m)));
    x.addEventListener("click", () => {
      if (b.medidas.includes(m) && b.medidas.length === 1) return;   // al menos una
      b.medidas = posibles.filter(y => y === m ? !b.medidas.includes(m) : b.medidas.includes(y));
      pintarNuevoEj();
    });
    cont.appendChild(x);
  });
  $("neLadoL").hidden = b.tipo !== "fuerza" && b.tipo !== "movilidad";
  // v263: clasificación opcional (solo con soporte del servidor): región en fuerza, Técnica en todos
  $("neClasifSec").hidden = !clasifOk();
  if (clasifOk()) {
    $("neRegionFila").hidden = b.tipo !== "fuerza";
    const cr = $("neRegion");
    cr.textContent = "";
    Object.entries(REGIONES).forEach(([k, t]) => {
      const x = document.createElement("button");
      x.type = "button"; x.className = "chip chip-op clasif"; x.textContent = t;
      x.setAttribute("aria-pressed", String(b.regiones.includes(k)));
      x.addEventListener("click", () => { b.regiones = alternarRegion(b.regiones, k); pintarNuevoEj(); });
      cr.appendChild(x);
    });
    $("neTecnica").setAttribute("aria-pressed", String(b.tecnica));
  }
  const c = n ? conflictosNombre(n) : [];
  $("neConflicto").hidden = !c.length;
  $("neConflicto").textContent = c.length ? "Ya existe «" + c[0].nombre + "»" + (c.length > 1 ? " (" + c.length + " fichas)" : "") + ". Para no duplicarlo, úsalo o cambia el nombre." : "";
  const usar = $("neUsar");
  usar.textContent = ""; usar.hidden = !c.length;
  c.forEach(e => {
    const x = document.createElement("button");
    x.type = "button"; x.className = "opcion";
    x.textContent = "Usar «" + e.nombre + "»";
    x.appendChild(etiquetaTipo(tipoDe(e.id)));
    const d = document.createElement("span"); d.className = "op-uso"; d.textContent = e.compartido ? "catálogo común" : "personal"; x.appendChild(d);
    x.addEventListener("click", () => usarDesdeBorrador(e.id));
    usar.appendChild(x);
  });
  const comun = creaComun() && $("neComun").checked, d = b.destino;
  const donde = d.alElegir ? "a la superserie que estás editando" : d.dia ? (d.grupo ? "a «" + d.grupo + "»" + (d.parte ? " › «" + d.parte + "»" : "") + " del " : "a los ejercicios del ") + NOMBRES[d.dia.i].toLowerCase() + " " + fmt(deIso(d.dia.id)) : "";
  $("neDonde").textContent = (comun ? "Se guardará en el catálogo común (lo verán todos los usuarios aprobados)" : "Se guardará como ejercicio personal (solo lo ves tú)") + (donde ? " y se añadirá " + donde : "") + ". Tus series y marcas son siempre solo tuyas.";
  $("neGuardar").disabled = !n || c.length > 0 || b.hecho;
}
function restaurarDestino(d) { diaSelector = d.dia; alElegirSel = d.alElegir; grupoSel = d.grupo; parteSel = d.parte; }
function cerrarNuevoEj() { borradorEj = null; if ($("dlgNuevoEj").open) $("dlgNuevoEj").close(); }
function usarDesdeBorrador(id) {
  const b = borradorEj;
  if (!b || b.hecho || !ejercicioVivo(id)) return;
  b.hecho = true;
  cerrarNuevoEj();
  restaurarDestino(b.destino);
  elegir(id);
}
function guardarNuevoEj() {
  const b = borradorEj;
  if (!b || b.hecho) return;   // un solo alta aunque se pulse dos veces
  const nombre = $("neNombre").value.trim();
  if (!nombre) { $("neNombre").focus(); return; }
  if (conflictosNombre(nombre).length) { pintarNuevoEj(); return; }
  if (!puedeCrearEjercicios()) { setEstado("Tu cuenta no puede crear ejercicios.", true); cerrarNuevoEj(); return; }
  b.hecho = true;
  const comun = creaComun() && $("neComun").checked, base = MEDIDAS_BASE[b.tipo] || [];
  const medidas = !MAGNITUDES_TIPO[b.tipo] || !columnaMedidas || (b.medidas.length === base.length && base.every(x => b.medidas.includes(x))) ? [] : b.medidas.slice();
  let video = $("neVideo").value.trim().replace(/\s+/g, " ");
  if (video && !/^https?:\/\//i.test(video)) video = "https://" + video;
  const id = nuevoId();
  const conClasif = clasifOk();   // v263: sin soporte del servidor no se guarda clasificación
  cambiar("ejercicios", { id, user_id: sesion.user_id, nombre, tipo: b.tipo, video_url: video, notas: $("neNotas").value.trim(), compartido: comun, medidas, zonas: [], rm: 0,
    regiones: conClasif && b.tipo === "fuerza" ? b.regiones.slice() : [], tecnica: conClasif && b.tecnica, borrado: false });
  if ($("neLado").checked && !$("neLadoL").hidden) cambiar("personales", { ejercicio_id: id, rm: 0, medida: "", lado: true });
  setEstado(comun ? "«" + nombre + "» se ha añadido al catálogo común: lo verán todos los usuarios aprobados. Tus series y marcas siguen siendo solo tuyas."
                  : "«" + nombre + "» se ha creado como ejercicio personal: solo lo ves tú.");
  cerrarNuevoEj();
  restaurarDestino(b.destino);
  elegir(id);
  persistir();
}
$("neNombre").addEventListener("input", pintarNuevoEj);
$("neNombre").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); if (!$("neGuardar").disabled) guardarNuevoEj(); } });
$("neComun").addEventListener("change", pintarNuevoEj);
$("neTipo").addEventListener("click", ev => {
  const x = ev.target.closest("button[data-tipo]");
  if (!x || !borradorEj) return;
  borradorEj.tipo = x.dataset.tipo; borradorEj.medidas = (MEDIDAS_BASE[x.dataset.tipo] || []).slice();
  pintarNuevoEj();
});
$("neTecnica").addEventListener("click", () => { if (!borradorEj) return; borradorEj.tecnica = !borradorEj.tecnica; pintarNuevoEj(); });
$("neGuardar").addEventListener("click", guardarNuevoEj);
$("neCancelar").addEventListener("click", () => { cerrarNuevoEj(); if ($("selector").open) $("buscarEj").focus(); });
$("dlgNuevoEj").addEventListener("cancel", () => { borradorEj = null; });   // Esc: igual que Cancelar
$("buscarEj").addEventListener("keydown", e => {
  if (e.key === "Enter") { e.preventDefault(); const primera = $("listaEj").querySelector(".opcion-tipo, .opcion"); if (primera) primera.click(); }
});

// ---------- Catálogo de ejercicios ----------
function pintarCatalogo() {
  aplicarPermisosCatalogo();
  { const ok = clasifOk(); $("filtroClasif").hidden = !ok; if (ok && !$("filtroClasif").children.length) pintarFiltroClasif($("filtroClasif"), filtroCat, "filtro-clasif-cat-v1", () => pintarCatalogo()); }   // v263
  const cont = $("catalogo"), q = $("filtroEj").value.trim();
  cont.textContent = "";
  const ejs = ejerciciosOrdenados().filter(e => compacto(e.nombre).includes(compacto(q)) && coincideClasif(e, filtroCat));
  if (!ejs.length) {
    const p = document.createElement("p");
    p.className = "vacio-lista";
    const filtrado = clasifOk() && (filtroCat.region || filtroCat.tecnica);
    p.textContent = filtrado ? "Ningún ejercicio coincide con esa clasificación" + (q ? " y ese nombre" : "") + ". Quita un filtro, o asígnala desde la ficha de cada ejercicio (los existentes empiezan sin clasificar)."
                      : !puedeCrearEjercicios() ? (q ? "No hay ningún ejercicio con ese nombre en el catálogo." : "Todavía no hay ejercicios en el catálogo.")
                      : q ? "No hay ningún ejercicio con ese nombre. Pulsa «+ Nuevo» para crearlo."
                      : "Aún no tienes ejercicios. Añádelos desde un día con «+ Ejercicio» o pulsa «+ Nuevo».";
    cont.appendChild(p);
    return;
  }
  // Agrupado por tipo en secciones desplegables; al buscar se abren las que tienen resultados y se ocultan las vacías
  Object.keys(TIPOS).forEach(tipo => {
    const deTipo = ejs.filter(e => tipoDe(e.id) === tipo);
    if (!deTipo.length) return;
    const abierta = q ? true : catAbiertas[tipo] === true;
    const sec = document.createElement("section");
    sec.className = "cat-sec t-" + tipo + (abierta ? "" : " cerrada");
    sec.innerHTML = '<button type="button" class="sec-toggle"><span class="flecha-dia" aria-hidden="true">▸</span><h3></h3><span class="sec-n"></span></button><div class="sec-cuerpo"><div class="sec-cuerpo-in"><div class="cat-grid"></div></div></div>';
    sec.querySelector("h3").textContent = TIPOS[tipo].nombre;
    sec.querySelector(".sec-n").textContent = "· " + deTipo.length;
    const boton = sec.querySelector(".sec-toggle"), cuerpo = sec.querySelector(".sec-cuerpo");
    boton.setAttribute("aria-expanded", String(abierta));
    cuerpo.inert = !abierta;
    boton.addEventListener("click", () => {
      const abrir = sec.classList.contains("cerrada");
      sec.classList.toggle("cerrada", !abrir);
      boton.setAttribute("aria-expanded", String(abrir));
      cuerpo.inert = !abrir;
      if (!q) { catAbiertas[tipo] = abrir; escribir("catalogo-abiertas-v1", catAbiertas); }
      if (abrir) verAlAbrir(sec);
    });
    const grid = sec.querySelector(".cat-grid");
    deTipo.forEach(e => grid.appendChild(tarjetaEjercicio(e)));
    cont.appendChild(sec);
  });
}
let catAbiertas = {}; // tipos de ejercicios empiezan plegados en cada apertura

// ---------- Listas de entrenamientos: cada lista ordena entrenamientos guardados (plantillas) para elegir y poner en un día ----------
// items: en orden, id de entrenamiento (string) o separador de semana/bloque ({ sep: id, titulo }). Un entrenamiento puede repetirse
// en varias semanas. «siguiente» es la posición (contando solo entrenamientos) del que toca después, para rotar A, B, C…
let listasAbiertas = {}; // listas, semanas y bloques empiezan plegados en cada apertura
const esSep = x => !!(x && typeof x === "object" && x.sep);
// Mesociclo (o fase) de una lista: agrupa todo lo que va debajo (semanas o bloques y entrenamientos) hasta el siguiente
const esGrupoL = x => !!(x && typeof x === "object" && x.grupo);
// MEJ-LISTAS-002, fase 1 (v380): una entrada de lista puede ser (a) ENLAZADA: el id (texto) de una plantilla, como siempre, o (b) PROPIA: un objeto
// { e: id, nombre, items } con su contenido dentro de listas.items (jsonb, sin cambios de Supabase). Esta versión LEE las dos y no escribe todavía la (b).
// entradaDe devuelve un objeto con la forma de una plantilla ({ id, nombre, items }); el id de una propia lleva el prefijo «e:» (nunca choca con un uuid de plantilla).
const esEntradaPropia = x => !!(x && typeof x === "object" && !x.sep && !x.grupo && typeof x.e === "string" && x.e && Array.isArray(x.items));
function entradaDe(x) {
  if (typeof x === "string") { const p = db.plantillas[x]; return p && !p.borrado ? p : null; }
  return esEntradaPropia(x) ? { id: "e:" + x.e, nombre: String(x.nombre || "Entreno"), items: x.items, propia: true } : null;
}
const entrenosDeLista = l => (l.items || []).map(entradaDe).filter(Boolean);
// v381 (MEJ-LISTAS-002, fase 2): todo lo que la app AÑADE o CAMBIA en una lista se escribe como entrada PROPIA (copia del contenido, sin crear plantilla
// ni enlace nuevo). Las enlazadas existentes siguen igual hasta que el usuario las edite, las renombre o las haga independientes. «Plantillas» no cambia.
const nuevaEntradaPropia = (nombre, items) => ({ e: nuevoId(), nombre: String(nombre || "Entreno"), items: copiaJson(items || []) });
const itemsParaEntrada = series => itemsDe(series).map(it => it.bloque ? { bloque: true, seccion: it.seccion || "", tramos: it.tramos } : { ejercicio_id: it.ejercicio_id, seccion: it.seccion || "", series: it.series });
// Entrenamientos con su posición (k) y la semana/bloque a la que pertenecen
function recorrerLista(l) {
  const out = []; let sep = null, k = 0;
  (l.items || []).forEach((x, i) => {
    if (esGrupoL(x)) { sep = null; return; }
    if (esSep(x)) { sep = x; return; }
    const p = entradaDe(x);   // v380: enlazada o propia
    if (p) out.push({ p, k: k++, i, sep });
  });
  return out;
}
function guardarLista(l, cambios) { cambiar("listas", { ...l, ...cambios }); pintarListas(); }
// v344 (MEJ-LISTAS-005): ÚNICA función de orden de las listas (pantalla Listas, selectores, menús): por «orden» y, a igualdad, alfabético (es). Con todas a 0 sale alfabético, como siempre.
const listasOrdenadas = () => vivos("listas").sort((a, b) => (n0(a.orden) - n0(b.orden)) || a.nombre.localeCompare(b.nombre, "es") || (a.id < b.id ? -1 : 1));
const PASO_ORDEN_LISTAS = 1024;
// Suelta una lista entera en su sitio. Primera vez (todas a 0) o hueco agotado: se numeran todas; si no, solo cambia la lista movida (valor entre sus vecinas).
function soltarListas(secs) {
  const ids = secs.map(x => x.dataset.listaId), filas = ids.map(id => db.listas[id]);
  if (filas.some(f => !f || f.borrado)) { pintarListas(); return; }
  const viejo = listasOrdenadas().map(l => l.id);
  if (ids.length !== viejo.length || ids.join() === viejo.join()) return;
  const sin = (a, id) => a.filter(x => x !== id).join();
  const mov = ids.find((id, i) => id !== viejo[i] && sin(ids, id) === sin(viejo, id));
  if (!mov) { pintarListas(); return; }
  const k = ids.indexOf(mov), prev = filas[k - 1], sig = filas[k + 1];
  const cambios = new Map();   // id → orden nuevo
  const renumerar = () => ids.forEach((id, i) => { if (n0(db.listas[id].orden) !== (i + 1) * PASO_ORDEN_LISTAS) cambios.set(id, (i + 1) * PASO_ORDEN_LISTAS); });
  const po = prev ? n0(prev.orden) : null, qo = sig ? n0(sig.orden) : null;
  if (filas.every(f => n0(f.orden) === 0)) renumerar();
  else if (po === null) cambios.set(mov, qo - PASO_ORDEN_LISTAS);
  else if (qo === null) cambios.set(mov, po + PASO_ORDEN_LISTAS);
  else { const m = (po + qo) / 2; if (po < qo && m > po && m < qo) cambios.set(mov, m); else renumerar(); }
  if (!cambios.size) { pintarListas(); return; }
  const antes = [...cambios.keys()].map(id => ["listas", { ...db.listas[id], items: copiaJson(db.listas[id].items || []) }]);
  cambios.forEach((o, id) => cambiar("listas", { ...db.listas[id], orden: o }, true));
  persistir(); pintarListas();
  avisoDeshacer("Lista «" + db.listas[mov].nombre + "» movida", antes);
}
async function nuevaLista(alCrear) {
  const n = await pedirNombre("Nueva lista de entrenos", "", "Por ejemplo «Fuerza 3 días», «Torso / Pierna», «Pretemporada» o «Carrera».");
  if (!n) return;
  // v344: una lista nueva va al FINAL (orden mayor que todas las vivas; con todas a 0, la primera explícita)
  const l = { id: nuevoId(), nombre: n, items: [], siguiente: 0, orden: Math.max(0, ...vivos("listas").map(x => n0(x.orden))) + PASO_ORDEN_LISTAS, borrado: false };
  listasAbiertas[l.id] = true; escribir("listas-abiertas-v1", listasAbiertas);
  cambiar("listas", l);
  pintarListas();
  if (alCrear) alCrear(db.listas[l.id]);
}
function elegirLista(titulo, alElegir) {
  const ls = listasOrdenadas();
  abrirMenu(titulo, "", ls.map(l => ({ texto: l.nombre + " · " + plural(entrenosDeLista(l).length, "entreno", "entrenos"), accion: () => alElegir(l) }))
    .concat([{ texto: "+ Nueva lista…", accion: () => nuevaLista(alElegir) }]));
}
// Elegir un entrenamiento de una lista (con su semana o bloque delante); el siguiente va marcado
function elegirDeLista(l, alElegir) {
  const rec = recorrerLista(l), sig = rec.length ? n0(l.siguiente) % rec.length : -1;
  abrirMenu("«" + l.nombre + "»", rec.length ? "El marcado con ▶ es el que toca" : "Lista vacía", rec.map(x => ({
    texto: (x.k === sig ? "▶ " : "") + (x.sep ? x.sep.titulo + " · " : "") + x.p.nombre + " · " + resumenItems(x.p.items || []), accion: () => alElegir(x.p, x.k) })));
}
// Inserta en la lista (al final o detrás de una posición de items)
// MEJ-LISTAS-004: los homónimos conservan el nombre. v381 (MEJ-LISTAS-002): lo que se añade es una entrada propia (copia), nunca un enlace nuevo.
function anadirPlantillaALista(l, p, tras) {   // v381: siempre como entrada PROPIA (copia del contenido): no enlaza ni crea plantilla; conserva el nombre (MEJ-LISTAS-004)
  const fresca = db.listas[l.id];
  if (!fresca || fresca.borrado || !p) return;
  const antes = [["listas", { ...fresca, items: copiaJson(fresca.items || []) }]];
  insertarEnLista(fresca, nuevaEntradaPropia(p.nombre, p.items), tras);
  avisoDeshacer("«" + p.nombre + "» añadido a «" + fresca.nombre + "» como copia (tu plantilla no cambia)", antes);
}
function insertarEnLista(l, valor, tras) {
  const fresca = db.listas[l.id], items = (fresca.items || []).slice();
  if (tras === undefined || tras < 0) items.push(valor); else items.splice(tras + 1, 0, valor);
  guardarLista(fresca, { items });
}
// MEJ-LISTAS-003 (v337): ubicaciones donde guardar en una lista organizada. Cada bloque/semana (sep) es una ubicación (termina en el siguiente
// sep o mesociclo) y cada mesociclo sin bloques propios también (termina en el siguiente mesociclo). «tras» es la posición de items detrás de la que se inserta.
function ubicacionesLista(l) {
  const items = l.items || [], out = []; let gr = null;
  items.forEach((x, i) => {
    if (esGrupoL(x)) {
      gr = x.titulo || "";
      let fin = items.length; for (let k = i + 1; k < items.length; k++) if (esGrupoL(items[k])) { fin = k; break; }
      if (!items.slice(i + 1, fin).some(esSep)) out.push({ titulo: x.titulo || "Mesociclo", gr: null, tras: fin - 1 });
    } else if (esSep(x)) {
      let fin = items.length; for (let k = i + 1; k < items.length; k++) if (esSep(items[k]) || esGrupoL(items[k])) { fin = k; break; }
      out.push({ titulo: x.titulo || "Bloque", gr, tras: fin - 1 });
    }
  });
  const base = out.map(o => "Al final de «" + o.titulo + "»" + (o.gr ? " · " + o.gr : ""));
  return out.map((o, n) => ({ ...o, texto: base[n] + (base.filter(t => t === base[n]).length > 1 ? " (n.º " + (base.slice(0, n + 1).filter(t => t === base[n]).length) + ")" : "") }));
}
function guardarEnLista(nombreSugerido, series) {
  elegirLista("¿En qué lista lo guardo?", l => {
    const fresca = db.listas[l.id] || l, sitios = ubicacionesLista(fresca);
    if (sitios.length < 2) { guardarEnListaEn(l, null, nombreSugerido, series); return; }   // lista plana o una sola ubicación: al final, sin preguntar
    const estructura = JSON.stringify(fresca.items || []);
    abrirMenu("¿Dónde lo guardo en «" + fresca.nombre + "»?", "Se añade al final del sitio que elijas", sitios.map(s => ({ texto: s.texto, accion: () => guardarEnListaEn(l, { tras: s.tras, estructura }, nombreSugerido, series) }))
      .concat([{ texto: "Al final de la lista", accion: () => guardarEnListaEn(l, { tras: undefined, estructura }, nombreSugerido, series) }]));
  });
}
// MEJ-SEM-007 (v377), Listas ↔ Semana. «Copiar entreno» en una entrada de lista deja en el portapapeles (formato de siempre, ámbito «entreno») sus ejercicios; en Semana se pega con el pegado normal
// (entreno nuevo, con sufijo si el nombre ya existe). «Pegar» en el menú de una lista añade el entreno copiado desde Semana como entrada NUEVA e independiente (v381: entrada propia, ya no copia en Plantillas), con
// la regla de ubicación de MEJ-LISTAS-003 y sin renombrar (MEJ-LISTAS-004). Partes, superseries y ejercicios sueltos no se pegan como entrada de lista.
const ambitoEntrenoCopiado = () => !!(porta && porta.ambito === "entreno" && (porta.items || []).length);
function copiarEntradaLista(p) {
  porta = { nombre: p.nombre, html: "", items: copiaJson(p.items || []).map(it => ({ ...it, grupo: p.nombre })), ambito: "entreno" };
  escribir("portapapeles-v1", porta);
  avisoDeshacer("📋 Copiado: " + p.nombre + " (" + plural(contarSeries(porta.items), "serie", "series") + "). Pégalo en un día: ⋯ del día → «📋 Pegar»", null);
}
function pegarEnLista(l) {
  if (!ambitoEntrenoCopiado()) return;
  const fresca = db.listas[l.id] || l, sitios = ubicacionesLista(fresca);
  if (sitios.length < 2) { pegarEnListaEn(l, null); return; }
  const estructura = JSON.stringify(fresca.items || []);
  abrirMenu("¿Dónde pego «" + porta.nombre + "» en «" + fresca.nombre + "»?", "Se añade al final del sitio que elijas", sitios.map(s => ({ texto: s.texto, accion: () => pegarEnListaEn(l, { tras: s.tras, estructura }) }))
    .concat([{ texto: "Al final de la lista", accion: () => pegarEnListaEn(l, { tras: undefined, estructura }) }]));
}
async function pegarEnListaEn(l, ubi) {
  if (!ambitoEntrenoCopiado()) return;
  const copiado = porta, nombre = await pedirNombre("Nombre del entreno", copiado.nombre, "Se añade como una entrada nueva de esta lista (no se guarda en tus plantillas). Puede tener el mismo nombre que otras entradas.");
  if (!nombre) return;
  const fresca = db.listas[l.id];
  if (!fresca || fresca.borrado) { setEstado("La lista ya no está disponible. No se ha pegado el entreno."); return; }
  if (ubi && JSON.stringify(fresca.items || []) !== ubi.estructura) { setEstado("La lista ha cambiado mientras escribías. No se ha pegado el entreno; vuelve a intentarlo."); return; }
  const items = copiaJson(copiado.items).map(it => it.bloque ? { bloque: true, seccion: it.seccion || "", tramos: it.tramos } : { ejercicio_id: it.ejercicio_id, seccion: it.seccion || "", series: it.series });
  const antes = [["listas", { ...fresca, items: copiaJson(fresca.items || []) }]];
  insertarEnLista(fresca, nuevaEntradaPropia(nombre, items), ubi ? ubi.tras : undefined);   // v381: entrada propia, sin plantilla
  avisoDeshacer("«" + nombre + "» pegado en la lista «" + fresca.nombre + "» como entrada nueva", antes);
}
async function guardarEnListaEn(l, ubi, nombreSugerido, series) {
  const nombre = await pedirNombre("Nombre del entreno", nombreSugerido, "Se guarda como una entrada nueva de esta lista (no se guarda en tus plantillas). Puede tener el mismo nombre que otras entradas; no se reemplaza nada.");
  if (!nombre) return;
  const fresca = db.listas[l.id];
  if (!fresca || fresca.borrado) { setEstado("La lista ya no está disponible. No se ha guardado el entreno."); return; }
  if (ubi && JSON.stringify(fresca.items || []) !== ubi.estructura) { setEstado("La lista ha cambiado mientras escribías. No se ha guardado el entreno; vuelve a intentarlo."); return; }
  const antes = [["listas", { ...fresca, items: copiaJson(fresca.items || []) }]];
  insertarEnLista(fresca, nuevaEntradaPropia(nombre, itemsParaEntrada(series)), ubi ? ubi.tras : undefined);   // v381: entrada propia, sin plantilla
  avisoDeshacer("«" + nombre + "» guardado en la lista «" + fresca.nombre + "»", antes);
}
// Renombrar una posición no modifica la plantilla original ni las demás referencias a su ID.
// v381: solo cambia ESTA entrada: una propia cambia de nombre en su sitio; una enlazada pasa a propia con el nombre nuevo (sin crear plantilla).
async function renombrarEntradaLista(listaId, i) {
  const inicial = db.listas[listaId], x0 = inicial && !inicial.borrado ? (inicial.items || [])[i] : undefined, p = entradaDe(x0);
  if (!p) return;
  const estructura = JSON.stringify(inicial.items || []);
  const nombre = await pedirNombre("Nombre del entreno en esta lista", p.nombre, "Solo cambia esta entrada de esta lista. Tus plantillas y las demás entradas y listas conservan su nombre y contenido.");
  if (!nombre) return;
  const fresca = db.listas[listaId], x = fresca && !fresca.borrado ? (fresca.items || [])[i] : undefined, actual = entradaDe(x);
  if (!fresca || fresca.borrado || JSON.stringify(fresca.items || []) !== estructura || !actual) {
    setEstado("La entrada ha cambiado mientras escribías. Abre de nuevo su menú; no se ha renombrado nada."); return;
  }
  if (nombre === actual.nombre) return;
  const antes = [["listas", { ...fresca, items: copiaJson(fresca.items || []) }]];
  const items = (fresca.items || []).slice(); items[i] = esEntradaPropia(x) ? { ...x, nombre } : nuevaEntradaPropia(nombre, actual.items);
  guardarLista(fresca, { items });
  avisoDeshacer("Entrada renombrada como «" + nombre + "»", antes);
}
// Pone el entrenamiento k de la lista en un día; el siguiente pasa a ser el de después
function ponerEnDia(l, p, k, f) {
  const nf = nombreEntrenoLibre(f, p.nombre);   // v281
  pegarItems(f, p.items, nf);
  const n = recorrerLista(db.listas[l.id]).length;
  cambiar("listas", { ...db.listas[l.id], siguiente: n ? (k + 1) % n : 0 });
  persistir();
  irADia(f, "«" + nf + "» puesto el " + NOMBRES[(deIso(f).getDay() + 6) % 7].toLowerCase() + " " + fmt(deIso(f)) + (nf !== p.nombre ? " (ya había un entreno «" + p.nombre + "»)" : ""));
}
const ponerEntrenoDeLista = (l, p, k) => elegirDiaDestino(lunesDe(new Date()), "¿En qué día pongo «" + p.nombre + "»?", f => ponerEnDia(l, p, k, f));
function pintarListas() {
  const cont = $("listasCont");
  if (!cont) return;
  cont.textContent = "";
  const ls = listasOrdenadas();
  if (ls.length > 1) {   // v344: «Reordenar» para el conjunto de listas (zona «listas»); con el modo activo las listas se ven plegadas y se arrastran enteras
    cont.dataset.zonaOrden = "listas";
    const cabL = document.createElement("div"); cabL.className = "listas-cab"; cont.appendChild(cabL);
    instalarControlOrden(cont, cabL, "las listas");
  } else { delete cont.dataset.zonaOrden; cont.classList.remove("reordenando"); }
  if (!ls.length) {
    cont.innerHTML = '<p class="vacio-lista">Aquí guardas tus entrenamientos en listas (por ejemplo «Fuerza 3 días» con Torso, Pierna y Full body), los ordenas por semanas o bloques y, cuando quieras, pones uno en un día. Crea una con «+ Nueva lista», o guarda un día desde su ⋯ → «Guardar en una lista…».</p>';
    return;
  }
  ls.forEach(l => {
    const rec = recorrerLista(l), abierta = listasAbiertas[l.id] === true;
    const sig = rec.length ? n0(l.siguiente) % rec.length : -1;
    const nSem = (l.items || []).filter(esSep).length;
    const sec = document.createElement("section");
    sec.className = "cat-sec lista-sec" + (abierta ? "" : " cerrada");
    sec.dataset.zonaOrden = "lista:" + l.id; sec.dataset.listaId = l.id;
    sec.innerHTML = '<div class="lista-cab"><button type="button" class="sec-toggle"><span class="flecha-dia" aria-hidden="true">▸</span><h3></h3><span class="sec-n"></span></button><button type="button" class="menu-btn">⋯</button></div><div class="sec-cuerpo"><div class="sec-cuerpo-in"><div class="lista-ents"></div><div class="add-fila"><button type="button" class="add-ej">+ Entreno</button><button type="button" class="add-ej">+ Bloque (semana, fase…)</button><button type="button" class="add-ej add-meso">+ Mesociclo</button></div></div></div>';
    instalarControlOrden(sec, sec.querySelector(".lista-cab"), l.nombre);
    if (ls.length > 1) {   // v344: asa de la lista entera (solo activa con «Reordenar» de las listas)
      const asaL = asaArrastre(sec, () => [...cont.querySelectorAll(":scope > .lista-sec")], soltarListas, l.nombre);
      asaL.classList.add("asa-listas"); asaL.setAttribute("aria-label", "Mover la lista " + l.nombre + " (con «Reordenar» de las listas: arrastra, o usa las flechas arriba y abajo)");
      sec.querySelector(".lista-cab").insertBefore(asaL, sec.querySelector(".lista-cab > .menu-btn"));
    }
    sec.querySelector("h3").textContent = l.nombre;
    const nGr = (l.items || []).filter(esGrupoL).length;
    sec.querySelector(".sec-n").textContent = "· " + rec.length + (nGr ? " · " + nGr + (nGr === 1 ? " mesociclo" : " mesociclos") : "") + (nSem ? " · " + nSem + (nSem === 1 ? " bloque" : " bloques") : "");
    const boton = sec.querySelector(".sec-toggle"), cuerpo = sec.querySelector(".sec-cuerpo");
    boton.setAttribute("aria-expanded", String(abierta)); cuerpo.inert = !abierta;
    boton.addEventListener("click", () => {
      const abrir = sec.classList.contains("cerrada");
      if (!abrir && puedeReordenar(sec)) terminarModoOrden();
      sec.classList.toggle("cerrada", !abrir); boton.setAttribute("aria-expanded", String(abrir)); cuerpo.inert = !abrir;
      listasAbiertas[l.id] = abrir; escribir("listas-abiertas-v1", listasAbiertas);
      actualizarModoOrden();
    });
    const anadir = tras => elegirPlantilla("Añadir a «" + l.nombre + "»", p => anadirPlantillaALista(l, p, tras));
    const nuevaSemana = async tras => {
      const n = await pedirNombre("Nombre del bloque", "Semana " + (nSem + 1), "Por ejemplo «Semana 1», «Semana 4 · descarga», «Bloque de fuerza» o «Pretemporada». Dentro pondrás sus entrenamientos.");
      if (n) insertarEnLista(l, { sep: nuevoId(), titulo: n }, tras);
    };
    // Mesociclo: sin ninguno aún, agrupa todo lo que ya hay; si ya hay, empieza uno nuevo al final (o donde se pida)
    const nuevoGrupo = async tras => {
      const its = db.listas[l.id].items || [], nG = its.filter(esGrupoL).length;
      const n = await pedirNombre("Nombre del mesociclo", "Mesociclo " + (nG + 1), "Agrupa semanas o bloques: «Mesociclo 1», «Fase de base», «Pretemporada»… Lo que quede debajo va dentro, hasta el siguiente mesociclo.");
      if (!n) return;
      const pos = tras !== undefined ? tras : (nG ? its.length - 1 : -1);
      const fresca = db.listas[l.id], its2 = (fresca.items || []).slice();
      its2.splice(pos + 1, 0, { grupo: nuevoId(), titulo: n });
      listasAbiertas[l.id] = true; escribir("listas-abiertas-v1", listasAbiertas);
      guardarLista(fresca, { items: its2 });
    };
    const [bEnt, bSem] = sec.querySelectorAll(":scope > .sec-cuerpo .add-fila > .add-ej");
    bEnt.addEventListener("click", () => anadir());
    bSem.addEventListener("click", () => nuevaSemana());
    sec.querySelector(":scope > .sec-cuerpo .add-meso").addEventListener("click", () => nuevoGrupo());
    const menu = sec.querySelector(".lista-cab .menu-btn");
    menu.setAttribute("aria-label", "Opciones de la lista " + l.nombre);
    menu.addEventListener("click", () => abrirMenu(l.nombre, rec.length + (rec.length === 1 ? " entreno" : " entrenos"), [
      { texto: "+ Añadir entreno…", accion: () => anadir() },
      ambitoEntrenoCopiado() && { texto: "📋 Pegar «" + porta.nombre + "» en esta lista", accion: () => pegarEnLista(l) },   // v377 (MEJ-SEM-007)
      { texto: "+ Añadir bloque (semana, fase…)…", accion: () => nuevaSemana() },
      { texto: (l.items || []).some(esGrupoL) ? "+ Añadir mesociclo…" : "Agrupar en un mesociclo…", accion: () => nuevoGrupo() },
      rec.length && { texto: "Poner el siguiente («" + rec[sig].p.nombre + "») en un día…", accion: () => ponerEntrenoDeLista(l, rec[sig].p, rec[sig].k) },
      { texto: "Cambiar nombre…", accion: async () => { const n = await pedirNombre("Nombre de la lista", l.nombre); if (n) guardarLista(db.listas[l.id], { nombre: n }); } },
      { texto: "Eliminar lista", peligro: true, confirmar: "Los entrenos siguen en tus plantillas", accion: () => {
        const antes = [["listas", { ...l }]];
        cambiar("listas", { ...l, borrado: true }); pintarListas();
        avisoDeshacer("Lista «" + l.nombre + "» eliminada", antes);
      } }
    ]));
    const caja = sec.querySelector(".lista-ents");
    if (!(l.items || []).length) caja.innerHTML = '<p class="vacio-lista">Lista vacía. Añade entrenamientos con «+ Entrenamiento» (o guarda un día desde su ⋯) y, si quieres, sepáralos en semanas o bloques con «+ Semana o bloque».</p>';
    // Todo (entrenamientos y separadores) se ordena junto con el asa ≡: lo que quede debajo de una semana pasa a ella
    // Entrenamientos: se ordenan junto a las cabeceras de bloque (así se pueden meter en otro bloque); solo los visibles
    const hermanos = () => [...caja.querySelectorAll(".lista-ent, .lista-sep, .lista-gcab")].filter(x => x.offsetParent);
    const soltar = n => {
      const fresca = db.listas[l.id], items = fresca.items || [], actual = recorrerLista(fresca)[sig];
      // Lo que no se ve (bloques plegados o entrenos borrados) sigue pegado a su bloque; el resto, al final
      const enN = new Set(n.map(y => +y.dataset.i)), usados = new Set(enN), nuevo = [];
      n.forEach(y => {
        const i0 = +y.dataset.i;
        nuevo.push(items[i0]);
        // Lo plegado va con su cabecera: un bloque, hasta el siguiente bloque o mesociclo; un mesociclo, hasta el siguiente mesociclo
        if (esSep(items[i0])) for (let j = i0 + 1; j < items.length && !esSep(items[j]) && !esGrupoL(items[j]); j++) { if (!enN.has(j)) { nuevo.push(items[j]); usados.add(j); } }
        if (esGrupoL(items[i0])) for (let j = i0 + 1; j < items.length && !esGrupoL(items[j]); j++) { if (!enN.has(j)) { nuevo.push(items[j]); usados.add(j); } }
      });
      const todo = nuevo.concat(items.filter((x, i) => !usados.has(i)));
      // El «siguiente» sigue siendo el mismo entrenamiento tras moverlo
      const pos = actual ? n.findIndex(y => +y.dataset.i === actual.i) : -1;
      const nuevoSig = pos < 0 ? 0 : nuevo.slice(0, pos).filter(y => !!entradaDe(y)).length;   // v380
      guardarLista(fresca, { items: todo, siguiente: Math.max(0, nuevoSig) });
    };
    const finSeccion = i => { const its = l.items || []; let j = i; while (j + 1 < its.length && !esSep(its[j + 1]) && !esGrupoL(its[j + 1])) j++; return j; };
    const finGrupo = i => { const its = l.items || []; let j = i; while (j + 1 < its.length && !esGrupoL(its[j + 1])) j++; return j; };
    // Bloques (o mesociclos) enteros: se mueven con su asa ≡ y todo lo que llevan dentro va con ellos. Cada uno ocupa
    // el sitio de otro: así un bloque puede pasar a otro mesociclo y los mesociclos no se deshacen
    const reordenarTramos = (n, esTramo, fin) => {
      const fresca = db.listas[l.id], its = fresca.items || [];
      const segs = n.map(b => { const i0 = +b.dataset.i; return its.slice(i0, fin(i0) + 1); });
      const todo = []; let k2 = 0;
      for (let j = 0; j < its.length;) { if (esTramo(its[j])) { todo.push(...(segs[k2++] || [])); j = fin(j) + 1; } else { todo.push(its[j]); j++; } }
      return todo;
    };
    const soltarBloques = (n, grupos) => {
      const fresca = db.listas[l.id];
      const todo = grupos ? reordenarTramos(n, esGrupoL, finGrupo) : reordenarTramos(n, esSep, finSeccion);
      const actual = recorrerLista(fresca)[sig], idAct = actual ? actual.p.id : null;
      guardarLista(fresca, { items: todo, siguiente: 0 });
      if (idAct) { const nuevoK = recorrerLista(db.listas[l.id]).find(x => x.p.id === idAct); if (nuevoK) guardarLista(db.listas[l.id], { siguiente: nuevoK.k }); }
    };
    let k = 0, destino = caja, cajaG = caja;
    (l.items || []).forEach((x, i) => {
      if (esGrupoL(x)) {
        const g = document.createElement("div");
        g.className = "lista-grupo";
        g.dataset.i = i;
        const claveG = "g|" + x.grupo, plegado = listasAbiertas[claveG] !== true;
        g.classList.toggle("lg-plegado", plegado);
        const its = l.items || [], fin = finGrupo(i);
        const nB = its.slice(i + 1, fin + 1).filter(esSep).length, nE = its.slice(i + 1, fin + 1).filter(y => !!entradaDe(y)).length;   // v380
        const cab = document.createElement("div");
        cab.className = "lista-gcab";
        cab.dataset.i = i;
        cab.innerHTML = '<button type="button" class="lg-toggle"><span class="flecha-dia" aria-hidden="true">▸</span><span class="lg-tit"></span><span class="ls-n"></span></button><button type="button" class="menu-btn">⋯</button>';
        cab.querySelector(".lg-tit").textContent = x.titulo;
        cab.querySelector(".ls-n").textContent = (nB ? nB + (nB === 1 ? " semana/bloque · " : " semanas/bloques · ") : "") + nE + (nE === 1 ? " entreno" : " entrenos");
        const tg = cab.querySelector(".lg-toggle");
        tg.setAttribute("aria-expanded", String(!plegado));
        tg.addEventListener("click", () => {
          const pl = !g.classList.contains("lg-plegado");
          g.classList.toggle("lg-plegado", pl); tg.setAttribute("aria-expanded", String(!pl));
          listasAbiertas[claveG] = !pl; escribir("listas-abiertas-v1", listasAbiertas);
        });
        cab.querySelector(".menu-btn").setAttribute("aria-label", "Opciones de " + x.titulo);
        cab.querySelector(".menu-btn").addEventListener("click", () => abrirMenu(x.titulo, cab.querySelector(".ls-n").textContent, [
          { texto: "+ Semana o bloque en este mesociclo…", accion: () => nuevaSemana(finGrupo(i)) },
          { texto: "+ Entreno en este mesociclo…", accion: () => anadir(finGrupo(i)) },
          { texto: "Cambiar nombre…", accion: async () => {
            const n = await pedirNombre("Nombre del mesociclo", x.titulo);
            if (!n) return;
            guardarLista(db.listas[l.id], { items: (db.listas[l.id].items || []).map(y => esGrupoL(y) && y.grupo === x.grupo ? { ...y, titulo: n } : y) });
          } },
          { texto: "Duplicar (copia con sus semanas y entrenos)", accion: async () => {
            const n = await pedirNombre("Nombre de la copia", /\d+/.test(x.titulo) ? x.titulo.replace(/\d+/, d => String(+d + 1)) : x.titulo + " (copia)");
            if (!n) return;
            const its2 = (db.listas[l.id].items || []).slice(), f2 = finGrupo(i);
            const copia = its2.slice(i + 1, f2 + 1).map(y => esSep(y) ? { ...y, sep: nuevoId() } : y);
            its2.splice(f2 + 1, 0, { grupo: nuevoId(), titulo: n }, ...copia);
            guardarLista(db.listas[l.id], { items: its2 });
          } },
          { texto: "Quitar el mesociclo (sus semanas y entrenos se quedan)", accion: () => {
            const fresca = db.listas[l.id], antes = [["listas", { ...fresca }]];
            guardarLista(fresca, { items: (fresca.items || []).filter(y => !(esGrupoL(y) && y.grupo === x.grupo)) });
            avisoDeshacer("Agrupación «" + x.titulo + "» quitada", antes);
          } }
        ]));
        cab.appendChild(asaArrastre(g, () => [...caja.querySelectorAll(":scope > .lista-grupo")], n => soltarBloques(n, true), x.titulo));
        const cuerpoG = document.createElement("div");
        cuerpoG.className = "lg-cuerpo";
        g.append(cab, cuerpoG);
        caja.appendChild(g);
        destino = cajaG = cuerpoG;
        return;
      }
      if (esSep(x)) {
        const fs = document.createElement("div");
        fs.className = "lista-sep";
        fs.dataset.i = i;
        fs.innerHTML = '<span class="ls-tit"></span><span class="ls-n"></span><button type="button" class="menu-btn">⋯</button>';
        fs.querySelector(".ls-tit").textContent = x.titulo;
        const ents = (() => { let c = 0, j = i + 1; const its = l.items || []; while (j < its.length && !esSep(its[j])) { if (entradaDe(its[j])) c++; j++;   /* v380 */ } return c; })();
        fs.querySelector(".ls-n").textContent = ents + (ents === 1 ? " entreno" : " entrenos");
        fs.querySelector(".menu-btn").addEventListener("click", () => abrirMenu(x.titulo, "", [
          { texto: "+ Añadir entreno aquí…", accion: () => anadir(finSeccion(i)) },
          { texto: "Empezar un mesociclo aquí (agrupa desde esta semana)…", accion: () => nuevoGrupo(i - 1) },
          { texto: "Duplicar (copia con los mismos entrenos)", accion: async () => {
            const n = await pedirNombre("Nombre de la copia", x.titulo.replace(/\d+/, d => String(+d + 1)) === x.titulo ? x.titulo + " (copia)" : x.titulo.replace(/\d+/, d => String(+d + 1)));
            if (!n) return;
            const its = (db.listas[l.id].items || []).slice(), fin = finSeccion(i);
            its.splice(fin + 1, 0, { sep: nuevoId(), titulo: n }, ...its.slice(i + 1, fin + 1));
            guardarLista(db.listas[l.id], { items: its });
          } },
          { texto: "Cambiar nombre…", accion: async () => {
            const n = await pedirNombre("Nombre de la semana o bloque", x.titulo);
            if (!n) return;
            const its = (db.listas[l.id].items || []).map(y => esSep(y) && y.sep === x.sep ? { ...y, titulo: n } : y);
            guardarLista(db.listas[l.id], { items: its });
          } },
          { texto: "Quitar el bloque (sus entrenos se quedan en la lista)", accion: () => {
            const fresca = db.listas[l.id], antes = [["listas", { ...fresca }]];
            guardarLista(fresca, { items: (fresca.items || []).filter(y => !(esSep(y) && y.sep === x.sep)) });
            avisoDeshacer("«" + x.titulo + "» quitada", antes);
          } }
        ]));
        // Caja del bloque: cabecera (toca para plegar) y sus entrenamientos dentro
        const caj = document.createElement("div");
        caj.className = "lista-bloque";
        caj.dataset.i = i;
        const claveB = "b|" + x.sep, plegado = listasAbiertas[claveB] !== true;
        caj.classList.toggle("lb-plegado", plegado);
        const tit = fs.querySelector(".ls-tit");
        const tg = document.createElement("button");
        tg.type = "button"; tg.className = "ls-toggle";
        tg.innerHTML = '<span class="flecha-dia" aria-hidden="true">▸</span>';
        tg.setAttribute("aria-expanded", String(!plegado));
        tit.before(tg); tg.appendChild(tit); tg.appendChild(fs.querySelector(".ls-n"));
        tg.addEventListener("click", () => {
          const pl = !caj.classList.contains("lb-plegado");
          caj.classList.toggle("lb-plegado", pl); tg.setAttribute("aria-expanded", String(!pl));
          listasAbiertas[claveB] = !pl; escribir("listas-abiertas-v1", listasAbiertas);
        });
        fs.appendChild(asaArrastre(caj, () => [...caja.querySelectorAll(".lista-bloque")].filter(y => y.offsetParent), n => soltarBloques(n, false), x.titulo));
        const cuerpoB = document.createElement("div");
        cuerpoB.className = "lb-cuerpo";
        const add = document.createElement("div");
        add.className = "add-fila lb-add";
        add.innerHTML = '<button type="button" class="add-ej">+ Entreno en este bloque</button>';
        add.firstChild.addEventListener("click", () => anadir(finSeccion(i)));
        caj.append(fs, cuerpoB, add);
        cajaG.appendChild(caj);
        destino = cuerpoB;
        return;
      }
      const p = entradaDe(x);   // v380: enlazada o propia
      if (!p) return;
      const kk = k++;
      const fila = document.createElement("div");
      fila.className = "lista-ent" + (kk === sig ? " es-siguiente" : "");
      fila.dataset.i = i;
      fila.innerHTML = '<div class="le-cab"><span class="le-n"></span><button type="button" class="le-nombre"><span class="le-tit"></span><span class="le-res"></span></button><button type="button" class="anadir le-dia">+ Día</button><button type="button" class="menu-btn">⋯</button></div><div class="le-prev" hidden></div>';
      fila.querySelector(".le-n").textContent = kk + 1;
      fila.querySelector(".le-tit").textContent = p.nombre;
      if (kk === sig && rec.length > 1) { const b = document.createElement("span"); b.className = "le-sig"; b.textContent = "siguiente"; fila.querySelector(".le-tit").appendChild(b); }
      fila.querySelector(".le-res").textContent = resumenItems(p.items || []);
      const prev = fila.querySelector(".le-prev");
      fila.querySelector(".le-nombre").addEventListener("click", () => {
        if (!prev.childNodes.length) prev.appendChild(listaItems(p.items || []));
        prev.hidden = !prev.hidden;
      });
      fila.querySelector(".le-dia").setAttribute("aria-label", "Poner «" + p.nombre + "» en un día");
      fila.querySelector(".le-dia").addEventListener("click", () => ponerEntrenoDeLista(l, p, kk));
      const m = fila.querySelector(".le-cab .menu-btn");
      m.setAttribute("aria-label", "Opciones de " + p.nombre);
      m.addEventListener("click", () => abrirMenu(p.nombre, resumenItems(p.items || []), [
        { texto: "Poner en un día…", accion: () => ponerEntrenoDeLista(l, p, kk) },
        kk !== sig && { texto: "Marcar como el siguiente", accion: () => guardarLista(db.listas[l.id], { siguiente: kk }) },
        // v380/v381 (MEJ-LISTAS-002): una entrada PROPIA (contenido dentro de la lista) ofrece lo mismo que una enlazada salvo «Hacer independiente» (ya lo es);
        // editar, renombrar, repetir y añadir a otra lista escriben siempre entradas propias, sin crear plantillas.
        { texto: "Editar entreno…", accion: () => abrirEditarEntradaLista(l.id, i) },   // v377 (MEJ-LISTAS-007); v381: también propias (se edita en la lista)
        { texto: "Copiar entreno", accion: () => copiarEntradaLista(p) },   // v377 (MEJ-SEM-007): se pega en Semana con el pegado normal
        { texto: "Cambiar nombre…", accion: () => renombrarEntradaLista(l.id, i) },   // v381: también propias
        { texto: "Repetir debajo", accion: () => { const fresca = db.listas[l.id], antes = [["listas", { ...fresca, items: copiaJson(fresca.items || []) }]]; insertarEnLista(fresca, nuevaEntradaPropia(p.nombre, p.items), i); avisoDeshacer("«" + p.nombre + "» repetido debajo como copia", antes); } },   // v381: copia propia (antes repetía el enlace)
        // v381: una entrada ENLAZADA se puede hacer independiente: pasa a ser propia (copia del contenido dentro de la lista, mismo nombre) sin crear plantilla
        !p.propia && { texto: "Hacer esta entrada independiente", accion: () => {
          const fresca = db.listas[l.id];
          if (!fresca || fresca.borrado || (fresca.items || [])[i] !== x || !entradaDe(x)) { setEstado("La entrada ha cambiado. Abre de nuevo su menú; no se ha cambiado nada."); return; }
          const antes = [["listas", { ...fresca, items: copiaJson(fresca.items || []) }]];
          const its = (fresca.items || []).slice(); its[i] = nuevaEntradaPropia(p.nombre, p.items);
          guardarLista(fresca, { items: its });
          avisoDeshacer("Entrada independiente: «" + p.nombre + "» (tu plantilla no cambia)", antes);
        } },
        { texto: "Añadir también a otra lista…", accion: () => elegirLista("¿A qué lista?", l2 => anadirPlantillaALista(l2, p)) },   // v381: copia propia, también de propias
        { texto: "Quitar de la lista", accion: () => {
          const fresca = db.listas[l.id], antes = [["listas", { ...fresca }]];
          const its = (fresca.items || []).slice(); its.splice(i, 1);
          guardarLista(fresca, { items: its, siguiente: kk < sig ? Math.max(0, sig - 1) : sig });
          avisoDeshacer("«" + p.nombre + "» quitado de la lista" + (p.propia ? "" : " (sigue en tus plantillas)"), antes);
        } }
      ]));
      if ((l.items || []).length > 1) fila.querySelector(".le-cab").appendChild(asaArrastre(fila, hermanos, soltar, p.nombre));
      destino.appendChild(fila);
    });
    cont.appendChild(sec);
  });
}
$("nuevaLista").addEventListener("click", () => nuevaLista());
function tarjetaEjercicio(e) {
  const st = estadisticas(e.id);
  const t = document.createElement("button");
  t.type = "button";
  t.className = "tarjeta";
  t.innerHTML = '<span class="t-nombre"></span><span class="t-mejor"></span><span class="t-ultima"></span>';
  const nombre = t.querySelector(".t-nombre");
  nombre.textContent = e.nombre || "Sin nombre";
  nombre.appendChild(etiquetaTipo(st.tipo));
  if (e.video_url) { const v = document.createElement("span"); v.className = "ico"; v.textContent = "▶ vídeo"; nombre.appendChild(v); }
  etiquetasClasif(e.id).forEach(([x, k]) => { const c = document.createElement("span"); c.className = "clasif-tag clasif-" + k; c.textContent = x; nombre.appendChild(c); });   // v263
  t.querySelector(".t-mejor").textContent = st.resumen;
  t.querySelector(".t-ultima").textContent = st.ultima;
  if (!st.ultima) t.querySelector(".t-ultima").remove();
  t.addEventListener("click", () => abrirDetalle(e.id));
  return t;
}
$("filtroEj").addEventListener("input", pintarCatalogo);
$("nuevoEj").addEventListener("click", () => {
  if (!puedeCrearEjercicios()) { setEstado("Tu cuenta no puede crear ejercicios.", true); return; }
  const nombre = $("filtroEj").value.trim() || "Nuevo ejercicio";
  const id = crearEjercicio(nombre, adivinarTipo(nombre));
  pintarCatalogo();
  abrirDetalle(id);
  $("detNombre").select();
});

// ---------- Ficha del ejercicio: tipo, vídeo, récords, progreso e historial ----------
let detalleId = null;
// Tramo del vídeo: el inicio que trae el enlace de YouTube (?t=90, ?t=1m30s, &start=) y el final (&end=), o un tramo
// escrito detrás del enlace con un espacio: «https://youtu.be/xxxx 1:30-2:15» (desde 1:30 hasta 2:15)
function tramoYoutube(u) {
  const seg = t => { t = String(t || "").trim(); if (!t) return 0; if (/^\d+$/.test(t)) return +t; const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/); if (m && (m[1] || m[2] || m[3])) return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); const p = t.split(":").map(Number); return p.some(isNaN) ? 0 : p.reduce((a, x) => a * 60 + x, 0); };
  let inicio = 0, fin = 0;
  const partes = String(u || "").trim().split(/\s+/), extra = partes.slice(1).join(" ");
  try { const x = new URL(partes[0]); inicio = seg(x.searchParams.get("t") || x.searchParams.get("start")); fin = seg(x.searchParams.get("end")); } catch {}
  const m = extra.match(/^(\d[\d:]*)\s*(?:-|a|hasta)\s*(\d[\d:]*)$/) || extra.match(/^(\d[\d:]*)$/);
  if (m) { inicio = seg(m[1]); if (m[2]) fin = seg(m[2]); }
  return { inicio, fin: fin > inicio ? fin : 0 };
}
function idYoutube(u) {
  u = String(u || "").trim().split(/\s+/)[0];
  try {
    const x = new URL(u);
    if (/(^|\.)youtu\.be$/.test(x.hostname)) return x.pathname.slice(1).split("/")[0] || null;
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(x.hostname)) {
      if (x.searchParams.get("v")) return x.searchParams.get("v");
      const m = x.pathname.match(/\/(shorts|embed|live)\/([\w-]+)/);
      if (m) return m[2];
    }
  } catch {}
  return null;
}
function pintarVideo(e) {
  const cont = $("detEmbed");
  cont.textContent = "";
  ponerVideo(cont, e);
  $("detBuscar").href = "https://www.youtube.com/results?search_query=" + encodeURIComponent((e.nombre || "") + " técnica");
}
// El vídeo del ejercicio: la miniatura de YouTube abre el visor; otros enlaces (Instagram…) se abren aparte
function ponerVideo(cont, e) {
  const yt = idYoutube(e.video_url);
  if (yt) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "video-mini" + (esShort(e.video_url) ? " vertical" : "");
    b.setAttribute("aria-label", "Ver el vídeo de " + (e.nombre || "este ejercicio"));
    b.innerHTML = '<img alt="" loading="lazy"><span aria-hidden="true">▶</span>';
    b.querySelector("img").src = "https://i.ytimg.com/vi/" + encodeURIComponent(yt) + "/hqdefault.jpg";
    b.addEventListener("click", ev => { ev.stopPropagation(); verVideo(e); });
    cont.appendChild(b);
    const a = document.createElement("a");
    a.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(yt) + (tramoYoutube(e.video_url).inicio ? "&t=" + tramoYoutube(e.video_url).inicio + "s" : ""); a.target = "_blank"; a.rel = "noopener"; a.className = "enlace";
    a.textContent = "Abrir en YouTube";
    cont.appendChild(a);
  } else if (/^https?:\/\//i.test(e.video_url)) {
    const a = document.createElement("a");
    a.href = e.video_url; a.target = "_blank"; a.rel = "noopener"; a.className = "abrir-video";
    a.textContent = "▶ Abrir vídeo";
    cont.appendChild(a);
  }
}
const esShort = u => /\/shorts\//i.test(u || "");
// Visor de vídeo: ventana centrada fuera del <body> (no le afecta la ampliación del ordenador, que descuadraba
// algunos vídeos); los Shorts se ven en vertical y completos
// Vacía el reproductor también antes del cierre para liberar su audio.
function liberarVideo(d) {
  const marco = d && d.querySelector(".vv-marco");
  if (!marco) return;
  marco.querySelectorAll("iframe").forEach(f => { f.src = "about:blank"; f.remove(); });
  marco.textContent = "";
}
function verVideo(e) {
  const yt = idYoutube(e.video_url);
  if (!yt) { const u0 = String(e.video_url || "").trim().split(/\s+/)[0]; if (/^https?:\/\//i.test(u0)) window.open(u0, "_blank", "noopener"); return; }
  let d = document.getElementById("visorVideo");
  if (!d) {
    d = document.createElement("dialog");
    d.id = "visorVideo";
    d.innerHTML = '<div class="vv-caja"><div class="vv-cab"><span class="vv-tit"></span><button type="button" class="vv-cerrar" aria-label="Cerrar el vídeo">✕</button></div><div class="vv-marco"></div><a class="vv-yt" target="_blank" rel="noopener">Abrir en YouTube</a></div>';
    document.documentElement.appendChild(d);
    const cerrar = () => { liberarVideo(d); if (d.open) d.close(); };
    d.querySelector(".vv-cerrar").addEventListener("click", cerrar);
    d.addEventListener("click", ev => { if (ev.target === d) cerrar(); });
    d.addEventListener("cancel", () => liberarVideo(d));
    d.addEventListener("close", () => liberarVideo(d));
  }
  d.classList.toggle("vertical", esShort(e.video_url));
  d.querySelector(".vv-tit").textContent = e.nombre || "Vídeo";
  d.querySelector(".vv-yt").href = "https://www.youtube.com/watch?v=" + encodeURIComponent(yt) + (tramoYoutube(e.video_url).inicio ? "&t=" + tramoYoutube(e.video_url).inicio + "s" : "");
  const f = document.createElement("iframe");
  const tr = tramoYoutube(e.video_url);
  f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(yt) + "?playsinline=1&rel=0&autoplay=1" + (tr.inicio ? "&start=" + tr.inicio : "") + (tr.fin ? "&end=" + tr.fin : "");
  f.title = "Vídeo: " + (e.nombre || "");
  f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  f.referrerPolicy = "strict-origin-when-cross-origin";   // YouTube necesita saber desde qué web se reproduce
  const marco = d.querySelector(".vv-marco");
  liberarVideo(d);
  marco.appendChild(f);
  if (!d.open) d.showModal();
}
function recuadro(etiqueta, valor, sub, oro) {
  const d = document.createElement("div");
  d.className = "rec" + (oro ? " oro" : "");
  d.innerHTML = '<span class="r-et"></span><span class="r-val"></span><span class="r-sub"></span>';
  d.querySelector(".r-et").textContent = etiqueta;
  d.querySelector(".r-val").textContent = valor;
  d.querySelector(".r-sub").textContent = sub || "";
  return d;
}
function grafica(puntos, etiqueta) {
  if (puntos.length < 2) return '<p class="vacio-lista">La gráfica aparece cuando tengas dos sesiones o más.</p>';
  const W = 320, H = 130, pl = 6, pr = 6, pt = 18, pb = 22;
  const vals = puntos.map(p => p.v);
  let min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  if (max === min) { min -= 1; max += 1; }
  const x = i => pl + i * (W - pl - pr) / (puntos.length - 1);
  const y = v => pt + (1 - (v - min) / (max - min)) * (H - pt - pb);
  const linea = puntos.map((p, i) => x(i).toFixed(1) + "," + y(p.v).toFixed(1)).join(" ");
  const area = "M" + x(0).toFixed(1) + "," + (H - pb) + " L" + linea.split(" ").join(" L") + " L" + x(puntos.length - 1).toFixed(1) + "," + (H - pb) + " Z";
  let svg = '<svg viewBox="0 0 ' + W + " " + H + '" class="graf" role="img" aria-label="Progreso por sesión">';
  svg += '<line class="g-rejilla" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(max) + '" y2="' + y(max) + '"/>';
  svg += '<line class="g-rejilla" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '"/>';
  svg += '<path class="g-area" d="' + area + '"/><polyline class="g-linea" points="' + linea + '"/>';
  puntos.forEach((p, i) => { svg += '<circle class="' + (i === puntos.length - 1 ? "g-fin" : "g-punto") + '" cx="' + x(i).toFixed(1) + '" cy="' + y(p.v).toFixed(1) + '" r="' + (i === puntos.length - 1 ? 4.5 : 3) + '"/>'; });
  svg += '<text class="gn-txt" x="' + pl + '" y="' + (y(max) - 5) + '">' + etiqueta(Math.max.apply(null, vals)) + "</text>";
  svg += '<text class="gn-txt" x="' + pl + '" y="' + (H - 6) + '">' + fechaCorta(puntos[0].f) + "</text>";
  svg += '<text class="gn-txt" x="' + (W - pr) + '" y="' + (H - 6) + '" text-anchor="end">' + fechaCorta(puntos[puntos.length - 1].f) + "</text>";
  return svg + "</svg>";
}
function refrescarDetalle() {
  const e = ejercicioVivo(detalleId);
  if (!e) { if ($("detalle").open) $("detalle").close(); return; }
  pintarAvisoCargaContextual();
  const st = estadisticas(e.id), tipo = st.tipo;
  $("detTipo").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tipo === tipo)));
  const medida = tipo === "fuerza" ? medidaDe(e.id) : "";
  $("detMedidaSec").hidden = tipo !== "fuerza" && tipo !== "movilidad";
  $("detMedida").hidden = tipo !== "fuerza"; $("detMedidaInfo").hidden = tipo !== "fuerza";
  $("detLado").checked = ladoDe(e.id);
  pintarLadoAplicar(e.id);   // v271
  if (tipo === "fuerza") {
    $("detMedida").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.m === medida)));
    const puesta = MEDIDAS[(db.personales[e.id] || {}).medida];
    $("detMedidaInfo").textContent = puesta ? "Elegido por ti." : "Automático (por el nombre y lo que apuntas): " + MEDIDAS[medida].toLowerCase() + ". Toca otra opción si no encaja.";
  }
  // v262: con medidas propias, las marcas van por condición; sin repeticiones no hay 1RM ni Bilbo que calcular
  const propiasD = tipo === "fuerza" ? medidasPropias(e.id) : [];
  if (propiasD.length) $("detMedidaInfo").textContent = "Con las medidas elegidas arriba, las marcas se comparan por condición: misma carga y, si hay distancia, la misma distancia (menos tiempo es mejor); por tiempo o por repeticiones, más es mejor.";
  const fuerza = tipo === "fuerza" && medida === "peso" && !(propiasD.length && !propiasD.includes("reps"));
  // v345 (MEJ-RM-001): en los medidos por «Repeticiones máximas» la sección muestra dos referencias: 1RM de lastre (kg) y Máx. repeticiones
  const conRefReps = tipo === "fuerza" && medida === "reps" && !(propiasD.length && !propiasD.includes("reps"));
  $("detRmSec").hidden = !fuerza && !conRefReps;
  $("detBilboSec").hidden = !fuerza;
  $("detRmTit").textContent = conRefReps ? "Referencias" : "1RM de referencia";
  $("detRmEtq").hidden = !conRefReps; $("detRefRepsBloque").hidden = !conRefReps; $("detBarra").closest("label").hidden = conRefReps;
  $("detRm").setAttribute("aria-label", conRefReps ? "1RM de lastre en kg" : "1RM de referencia en kg");
  if (conRefReps) {
    if (document.activeElement !== $("detRm")) $("detRm").value = rmPersonal(e.id) > 0 ? num(rmPersonal(e.id)) : "";
    const pl = st.lista.filter(cuentaRm), er = repsMaxEstimadas(e.id);
    $("detRmEst").textContent = pl.length ? "Lastre estimado con tus series: " + num(Math.round(Math.max.apply(null, pl.map(rm)))) + " kg (estimado)" : "Para las series en % de lastre.";
    if (document.activeElement !== $("detRefReps")) $("detRefReps").value = refRepsPersonal(e.id) > 0 ? String(refRepsPersonal(e.id)) : "";
    $("detRefRepsEst").textContent = er > 0 ? "Estimado con tus series sin lastre: " + er + " reps (estimado)" : "Para las series en % de repeticiones.";
  }
  if (fuerza) {
    if (document.activeElement !== $("detRm")) $("detRm").value = rmPersonal(e.id) > 0 ? num(rmPersonal(e.id)) : "";
    const p = st.lista.filter(cuentaRm);
    $("detRmEst").textContent = p.length ? "Estimado con tus series: " + num(Math.round(Math.max.apply(null, p.map(rm)))) + " kg" + (rmPersonal(e.id) > 0 ? "" : " (orientativo: las series en % solo calculan kg con el 1RM que pongas aquí)")
                                         : "Ponlo para que las series en % del RM calculen los kg.";
    pintarBilbo(e);
  }
  const rec = $("detRecords"), marcas = $("detMarcas");
  rec.textContent = ""; marcas.textContent = "";
  let puntos = [], etiqueta = v => num(v);
  if (!st.lista.length) {
    rec.innerHTML = '<p class="vacio-lista">Aún no hay series hechas. Añádelas desde un día de la semana con «+ Ejercicio».</p>';
    $("detGraficaTit").textContent = "Progreso";
  } else if (esDistancia(tipo)) {
    if (st.mejorRitmo) rec.appendChild(recuadro("Mejor ritmo", ritmo(st.mejorRitmo, tipo), fmtDist(st.mejorRitmo.distancia) + " en " + fmtTiempo(st.mejorRitmo.tiempo) + " · " + fechaCorta(st.mejorRitmo.fecha), true));
    rec.appendChild(recuadro("Distancia total", fmtDist(st.total), plural(st.sesiones.length, "sesión", "sesiones") + " · " + plural(st.lista.length, "serie", "series")));
    if (st.tiempoTotal > 0) rec.appendChild(recuadro("Tiempo total", fmtTiempo(st.tiempoTotal), ""));
    (st.marcas || []).forEach(s => {
      const li = document.createElement("li");
      li.innerHTML = '<span class="m-d"></span><span class="m-t"></span><span class="m-f"></span>';
      li.querySelector(".m-d").textContent = fmtDist(s.distancia);
      li.querySelector(".m-t").textContent = fmtTiempo(s.tiempo) + " · " + ritmo(s, tipo);
      li.querySelector(".m-f").textContent = fechaCorta(s.fecha);
      marcas.appendChild(li);
    });
    const km = tipo === "carrera";
    $("detGraficaTit").textContent = "Progreso · distancia por sesión";
    puntos = st.sesiones.slice(-12).map(s => ({ f: s.fecha, v: s.series.reduce((a, x) => a + n0(x.distancia), 0) / (km ? 1000 : 1) }));
    etiqueta = v => km ? num(Math.round(v * 100) / 100) + " km" : num(Math.round(v)) + " m";
  } else if (tipo === "movilidad") {
    const segs = x => n0(x.tiempo) * (x.por_lado ? 2 : 1);
    rec.appendChild(recuadro("Sesiones", String(st.sesiones.length), plural(st.lista.length, "serie", "series"), true));
    if (st.tiempoTotal > 0) rec.appendChild(recuadro("Tiempo total", fmtSegs(st.tiempoTotal), "contando los dos lados"));
    $("detGraficaTit").textContent = "Progreso · minutos por sesión";
    puntos = st.sesiones.slice(-12).map(s => ({ f: s.fecha, v: Math.round(s.series.reduce((m, x) => m + segs(x), 0) / 6) / 10 }));
    etiqueta = v => num(v) + " min";
  } else if (st.normal && !st.normal.length) {
    // v262: solo series por condición (p. ej. pasos de granjero): una marca por condición, sin ganador entre condiciones distintas
    rec.appendChild(recuadro("Sesiones", String(st.sesiones.length), plural(st.lista.length, "serie", "series"), true));
    if (!st.condiciones.length) rec.appendChild(recuadro("Marcas", "—", "Se comparan con la misma carga y distancia (con su tiempo) o la misma carga por tiempo o repeticiones"));
    $("detGraficaTit").textContent = "Progreso · series por sesión";
    puntos = st.sesiones.slice(-12).map(s => ({ f: s.fecha, v: s.series.length }));
    etiqueta = v => num(v) + " series";
  } else if (medida === "reps" || medida === "tiempo") {
    // Peso corporal: el récord son las repeticiones (o el tiempo) máximas de una serie
    const campo = medida === "reps" ? "reps" : "tiempo", fmtV = v => medida === "reps" ? v + " reps" : fmtSegs(v);
    const val = (st.normal || st.lista).filter(x => n0(x[campo]) > 0 && !x.calentamiento);
    const mejor = val.reduce((m, x) => !m || n0(x[campo]) > n0(m[campo]) ? x : m, null);
    if (mejor) rec.appendChild(recuadro(medida === "reps" ? "Máximo de repeticiones" : "Tiempo máximo", fmtV(n0(mejor[campo])), (n0(mejor.peso) > 0 ? "con " + num(mejor.peso) + " kg · " : "") + fechaCorta(mejor.fecha), true));
    rec.appendChild(recuadro("Sesiones", String(st.sesiones.length), plural(st.lista.length, "serie", "series")));
    $("detGraficaTit").textContent = "Progreso · " + (medida === "reps" ? "repeticiones máximas" : "tiempo máximo") + " por sesión";
    puntos = st.sesiones.slice(-12).map(x => ({ f: x.fecha, v: Math.max.apply(null, x.series.filter(y => !porCondicion(y)).map(y => n0(y[campo])).concat(0)) }));
    etiqueta = v => medida === "reps" ? num(v) + " reps" : fmtSegs(Math.round(v));
  } else if (st.mejor) {
    rec.appendChild(recuadro("Peso máximo", num(st.mejor.peso) + " kg", "× " + n0(st.mejor.reps) + " · " + fechaCorta(st.mejor.fecha), true));
    rec.appendChild(recuadro("1RM estimado", num(Math.round(rm(st.mejorRm))) + " kg", serieTexto(st.mejorRm) + " · " + fechaCorta(st.mejorRm.fecha)));
    rec.appendChild(recuadro("Sesiones", String(st.sesiones.length), plural(st.lista.length, "serie", "series")));
    $("detGraficaTit").textContent = "Progreso · 1RM estimado";
    puntos = st.sesiones.slice(-12).map(s => ({ f: s.fecha, v: Math.max.apply(null, s.series.filter(cuentaRm).map(rm).concat(0)) }));
    etiqueta = v => num(Math.round(v * 10) / 10) + " kg";
  } else {
    rec.appendChild(recuadro("Más repeticiones", n0(st.mejorReps.reps) + " reps", fechaCorta(st.mejorReps.fecha), true));
    rec.appendChild(recuadro("Sesiones", String(st.sesiones.length), plural(st.lista.length, "serie", "series")));
    $("detGraficaTit").textContent = "Progreso · repeticiones";
    puntos = st.sesiones.slice(-12).map(s => ({ f: s.fecha, v: Math.max.apply(null, s.series.map(x => n0(x.reps))) }));
    etiqueta = v => num(v) + " reps";
  }
  // v262: marcas por condición (fuerza con distancia o con medidas propias), una por condición y sin compararlas entre sí
  if (tipo === "fuerza" && (st.condiciones || []).length) st.condiciones.forEach(c => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="m-d"></span><span class="m-t"></span><span class="m-f"></span>';
    li.querySelector(".m-d").textContent = c.cond;
    li.querySelector(".m-t").textContent = c.valor;
    li.querySelector(".m-f").textContent = fechaCorta(c.s.fecha);
    marcas.appendChild(li);
  });
  $("detGrafica").innerHTML = st.lista.length ? grafica(puntos, etiqueta) : "";
  const hist = $("detHistorial"), prs = prsDe(st.lista, tipo, tipo === "fuerza" ? medidaDe(e.id) : "");
  hist.textContent = "";
  st.sesiones.slice().reverse().forEach(s => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="h-f"></span><span class="h-s"></span>';
    li.querySelector(".h-f").textContent = fechaCorta(s.fecha) + (n0((db.entrenos[s.fecha] || {}).rpe) ? " · RPE " + db.entrenos[s.fecha].rpe : "");
    if ((db.entrenos[s.fecha] || {}).sensacion) li.title = db.entrenos[s.fecha].sensacion;
    s.series.sort((a, b) => a.orden - b.orden).forEach(x => {
      const sp = document.createElement("span");
      sp.textContent = serieTexto(x) + (prs.has(x.id) ? " · PR" : "");
      if (prs.has(x.id)) sp.className = "es-pr";
      if (descTexto(x)) { const d = document.createElement("span"); d.className = "desc"; d.textContent = " · " + descTexto(x); sp.appendChild(d); }
      li.querySelector(".h-s").appendChild(sp);
    });
    hist.appendChild(li);
  });
}
// Bilbo en la ficha: ciclo activo con su tabla, aviso de reseteo y ciclos anteriores
let bilboReset = false;
function pintarBilbo(e) {
  const cont = $("detBilbo"), c = cicloActivo(e.id);
  cont.textContent = "";
  const anteriores = vivos("ciclos").filter(x => x.ejercicio_id === e.id && x.cerrado).sort((a, b) => n0(b.numero) - n0(a.numero));
  if (!c || bilboReset) {
    const ref = c ? Math.round(Math.max.apply(null, sesionesBilbo(c).map(x => rmBilbo(x.peso, x.reps)).concat(n0(c.rm_inicio)))) : rmReferencia(e.id);
    const f = document.createElement("div");
    f.className = "bilbo-form";
    f.innerHTML = '<p class="vacio-lista"></p>' +
      '<div class="fila"><label class="campo">1RM para este ciclo (kg) <input class="b-rm" inputmode="decimal"></label>' +
      '<label class="campo">Sube cada sesión (kg) <input class="b-inc" inputmode="decimal"></label>' +
      '<label class="campo">Resetear al bajar a (reps) <input class="b-reset" inputmode="numeric"></label></div>' +
      '<p class="b-calc menu-det"></p>' +
      '<div class="d-botones"><button type="button" class="nav-btn b-cancelar">Cancelar</button><button type="button" class="anadir b-ok"></button></div>';
    f.querySelector("p").textContent = c
      ? "Nuevo ciclo: se cierra el ciclo " + c.numero + " y vuelves a empezar con el 50 % del 1RM. Te propongo el mejor 1RM estimado de este ciclo."
      : "Bilbo: una serie al fallo con el 50 % de tu 1RM, subiendo de peso cada sesión. Cuando las repeticiones bajen al límite, reseteas con tu nuevo 1RM.";
    const [irm, iinc, ires] = [".b-rm", ".b-inc", ".b-reset"].map(x => f.querySelector(x));
    irm.value = ref ? num(ref) : "";
    iinc.value = num(c ? c.incremento : 2.5);
    ires.value = c ? c.reps_reset : 15;
    const calcular = () => { const v = parseFloat(irm.value.replace(",", ".")); f.querySelector(".b-calc").textContent = v > 0 ? "Empezarás con " + num(redondear(v / 2)) + " kg." : ""; };
    irm.addEventListener("input", calcular);
    calcular();
    f.querySelector(".b-cancelar").hidden = !c;
    f.querySelector(".b-cancelar").addEventListener("click", () => { bilboReset = false; pintarBilbo(e); });
    f.querySelector(".b-ok").textContent = c ? "Resetear y empezar el ciclo " + (n0(c.numero) + 1) : "Empezar Bilbo";
    f.querySelector(".b-ok").addEventListener("click", () => {
      if (fichaEntreno && c) return;
      const v = parseFloat(irm.value.replace(",", ".")), inc = parseFloat(iinc.value.replace(",", ".")), lim = parseInt(ires.value, 10);
      if (!(v > 0)) { irm.focus(); return; }
      if (!(inc > 0)) { iinc.focus(); return; }
      if (!(lim > 0)) { ires.focus(); return; }
      if (c) cambiar("ciclos", { ...c, cerrado: true }, true);
      const numero = c ? n0(c.numero) + 1 : (anteriores.length ? n0(anteriores[0].numero) + 1 : 1);
      cambiar("ciclos", { id: nuevoId(), ejercicio_id: e.id, numero, rm_inicio: v, peso_inicial: redondear(v / 2), incremento: inc, reps_reset: lim, importadas: [], cerrado: false, borrado: false }, true);
      persistir();
      bilboReset = false;
      refrescarDetalle();
    });
    cont.appendChild(f);
  } else {
    const ses = sesionesBilbo(c), u = ses[ses.length - 1];
    const cab = document.createElement("div");
    cab.className = "bilbo-cab";
    cab.innerHTML = '<span class="bc-t"></span><span class="bc-s"></span>';
    cab.querySelector(".bc-t").textContent = "Ciclo " + c.numero + " · próxima sesión " + (ses.length + 1) + ": " + num(pesoBilbo(e.id)) + " kg × máx";
    cab.querySelector(".bc-s").textContent = "Empezó en " + num(c.peso_inicial) + " kg (1RM " + num(c.rm_inicio) + ") · +" + num(c.incremento) + " kg por sesión · resetear al bajar a " + c.reps_reset + " reps";
    cont.appendChild(cab);
    if (u && u.reps > 0 && u.reps <= n0(c.reps_reset)) {
      const a = document.createElement("p");
      a.className = "aviso-bilbo";
      a.textContent = "La última sesión fue de " + u.reps + " repeticiones: es momento de resetear.";
      cont.appendChild(a);
    }
    cont.appendChild(tablaBilbo(ses));
    const b = document.createElement("button");
    b.type = "button";
    b.className = "nav-btn";
    b.textContent = "Resetear Bilbo (nuevo ciclo)";
    b.hidden = !!fichaEntreno;
    b.addEventListener("click", () => { if (fichaEntreno) return; bilboReset = true; pintarBilbo(e); });
    cont.appendChild(b);
  }
  anteriores.forEach(x => {
    const ses = sesionesBilbo(x);
    const d = document.createElement("details");
    d.className = "bilbo-ant";
    d.innerHTML = "<summary></summary>";
    const mt = ses.length ? Math.max.apply(null, ses.map(s => s.peso * s.reps)) : 0;
    const mr = ses.length ? Math.max.apply(null, ses.map(s => rmBilbo(s.peso, s.reps))) : 0;
    d.querySelector("summary").textContent = "Ciclo " + x.numero + " · " + ses.length + " sesiones · récord trabajo " + num(mt) + " · récord 1RM " + num(Math.round(mr * 10) / 10) + " kg";
    d.appendChild(tablaBilbo(ses));
    cont.appendChild(d);
  });
}
function tablaBilbo(ses) {
  const caja = document.createElement("div");
  caja.className = "tabla-scroll";
  if (!ses.length) {
    const p = document.createElement("p");
    p.className = "vacio-lista";
    p.textContent = "Aún no hay sesiones. En un día de la semana, añade este ejercicio y marca «Serie Bilbo».";
    caja.appendChild(p);
    return caja;
  }
  const t = document.createElement("table");
  t.className = "tabla-bilbo";
  t.innerHTML = "<thead><tr><th>#</th><th>Fecha</th><th>Kg</th><th>Reps</th><th>Trabajo</th><th>1RM</th></tr></thead><tbody></tbody><tfoot><tr><td colspan=\"3\">Acumulado</td><td></td><td></td><td></td></tr></tfoot>";
  const mt = Math.max.apply(null, ses.map(s => s.peso * s.reps)), mr = Math.max.apply(null, ses.map(s => rmBilbo(s.peso, s.reps)));
  ses.forEach((s, i) => {
    const tr = document.createElement("tr"), trabajo = s.peso * s.reps, erm = rmBilbo(s.peso, s.reps);
    [i + 1, s.fecha ? fechaCorta(s.fecha) : "—", num(s.peso), s.reps, num(trabajo), num(Math.round(erm * 10) / 10)].forEach((v, k) => {
      const td = document.createElement("td");
      td.textContent = v;
      if ((k === 4 && trabajo === mt) || (k === 5 && erm === mr)) td.className = "es-pr";
      tr.appendChild(td);
    });
    t.querySelector("tbody").appendChild(tr);
  });
  const pie = t.querySelectorAll("tfoot td");
  pie[1].textContent = ses.reduce((a, s) => a + s.reps, 0);
  pie[2].textContent = num(ses.reduce((a, s) => a + s.peso * s.reps, 0));
  caja.appendChild(t);
  return caja;
}
// ---------- v271: «Se hace por lado» también en las series HECHAS ----------
// Al cambiar la casilla, las pendientes se actualizan como siempre y, si hay hechas que no coinciden, se pide confirmación (con cuántas son) antes de
// tocarlas. Si la ficha ya estaba como se quiere pero quedan series con otro valor, un botón en la ficha lo aplica. Solo cambia «por_lado»: reps, peso,
// tiempo, fecha, orden, completado y el resto de datos no se tocan. Las series nuevas siguen tomándolo de la ficha. Con Deshacer.
const seriesLadoDistinto = id => { const v = ladoDe(id); return Object.values(db.series).filter(x => x.ejercicio_id === id && !x.borrado && !!x.por_lado !== v); };
function pintarLadoAplicar(id) {
  const dif = id ? seriesLadoDistinto(id) : [], caja = $("detLadoAviso");
  caja.hidden = !dif.length;
  if (!dif.length) return;
  const h = dif.filter(hecha).length, v = ladoDe(id);
  $("detLadoTxt").textContent = dif.length + (dif.length === 1 ? " serie de este ejercicio no coincide" : " series de este ejercicio no coinciden") + " con la ficha (" + (v ? "«por lado»" : "sin «por lado»") + ")" + (h ? " · " + h + (h === 1 ? " hecha" : " hechas") : "") + ".";
  $("detLadoAplicar").textContent = v ? "Marcar «por lado» en esas series" : "Quitar «por lado» de esas series";
}
async function aplicarLadoFicha(id) {
  if (fichaEntreno) return;
  let dif = seriesLadoDistinto(id);
  if (!dif.length) return;
  const v = ladoDe(id), hechas = dif.filter(hecha);
  if (hechas.length) {
    const ok = await confirmar("¿Actualizar " + hechas.length + (hechas.length === 1 ? " serie hecha" : " series hechas") + "?",
      "Se " + (v ? "marcará «por lado» en " : "quitará la marca «por lado» de ") + (dif.length === 1 ? "1 serie" : dif.length + " series") + " de «" + nombreEj(id) + "» (" + hechas.length + (hechas.length === 1 ? " hecha" : " hechas") + ", " + (dif.length - hechas.length) + " pendientes) para que coincidan con la ficha. Solo cambia la marca «por lado»: repeticiones, peso, tiempo, fecha, orden y estado de completado se conservan.", "Actualizar");
    if (!ok) return;
    dif = seriesLadoDistinto(id);   // por si algo cambió mientras estaba abierta la confirmación
  }
  const antes = dif.map(x => ["series", { ...x }]);
  dif.forEach(x => cambiar("series", { ...x, por_lado: v }, true));
  persistir(); pintarBloques(true);
  avisoDeshacer("«Por lado» " + (v ? "marcado" : "quitado") + " en " + dif.length + (dif.length === 1 ? " serie" : " series") + " de " + nombreEj(id), antes);
}
$("detLado").addEventListener("change", async () => {
  if (!detalleId) return;
  const id = detalleId, nuevo = $("detLado").checked;
  const p = db.personales[id] || { ejercicio_id: id, rm: 0 };
  cambiar("personales", { ...p, ejercicio_id: id, rm: n0(p.rm), lado: nuevo });
  if (fichaEntreno) { pintarLadoAplicar(id); return; }   // Guardar preferencia, nunca propagar a series desde esta ruta.
  // Las series pendientes pasan a «por lado» (o dejan de serlo) sin preguntar, como siempre; las hechas, solo si se confirma
  Object.values(db.series).filter(x => x.ejercicio_id === id && !x.borrado && !hecha(x) && !!x.por_lado !== nuevo).forEach(x => cambiar("series", { ...x, por_lado: nuevo }, true));
  persistir(); pintarBloques(true);
  pintarLadoAplicar(id);
  await aplicarLadoFicha(id);
  if (detalleId === id) pintarLadoAplicar(id);
});
$("detLadoAplicar").addEventListener("click", async () => {
  if (fichaEntreno) return;
  if (!detalleId) return;
  const id = detalleId;
  await aplicarLadoFicha(id);
  if (detalleId === id) pintarLadoAplicar(id);
});
$("detMedida").addEventListener("click", ev => {
  const x = ev.target.closest("button[data-m]");
  if (!x || !detalleId) return;
  const p = db.personales[detalleId] || { ejercicio_id: detalleId, rm: 0 };
  // Tocar la que ya sale automática la deja fija; así no cambia aunque cambien las series
  cambiar("personales", { ...p, ejercicio_id: detalleId, rm: n0(p.rm), medida: x.dataset.m });
  indiceSeries().prs[detalleId] = null;
  refrescarDetalle(); pintarBloques(true);
});
$("detRefReps").addEventListener("change", () => {   // v345: máximo de repeticiones de referencia (entero ≥ 0; vacío o 0 = sin referencia, se usa la estimada)
  const v = Math.round(parseFloat(($("detRefReps").value || "0").replace(",", ".")));
  const p = db.personales[detalleId] || { ejercicio_id: detalleId, rm: 0 };
  cambiar("personales", { ...p, ejercicio_id: detalleId, rm: n0(p.rm), ref_reps: v > 0 ? v : 0 });
  refrescarDetalle();
});
$("detRm").addEventListener("change", () => {
  const v = parseFloat(($("detRm").value || "0").replace(",", "."));
  cambiar("personales", { ...(db.personales[detalleId] || {}), ejercicio_id: detalleId, rm: v > 0 ? v : 0 });
  refrescarDetalle();
});

// INC-KG-001: contexto explícito de una ocurrencia; nunca se toma de la semana visitada.
const contextoCarga = (fecha, grupo, filas) => ({ fecha, grupo: grupo || "", ids: filas.map(s => s.id) });
let detalleContextoCarga = null;
function pendientesCarga(id, contexto) {
  if (!contexto || !fechaSerieValida(contexto.fecha) || !Array.isArray(contexto.ids)) return [];
  return [...new Set(contexto.ids)].map(k => db.series[k]).filter(s => s && !s.borrado && !hecha(s) && s.ejercicio_id === id && s.fecha === contexto.fecha && (s.grupo || "") === contexto.grupo && cargaGuardada(s));
}
// Acceso persistente mientras esta ocurrencia conserva carga prevista sin admitir Carga.
function pintarAvisoCargaContextual() {
  let aviso = $("detAvisoCargaContextual");
  if (!aviso) {
    aviso = document.createElement("div"); aviso.id = "detAvisoCargaContextual";
    const texto = document.createElement("p"); texto.id = "detContextoCargaTexto";
    const revisar = document.createElement("button"); revisar.type = "button"; revisar.id = "detRevisarCarga";
    revisar.className = "nav-btn"; revisar.style.minHeight = "44px"; revisar.style.whiteSpace = "normal";
    revisar.textContent = "Revisar pesos previstos…";
    revisar.addEventListener("click", () => ofrecerRetiradaCarga(detalleId, detalleContextoCarga));
    aviso.append(texto, revisar); $("detMagNota").after(aviso);
  }
  const contexto = detalleContextoCarga;
  const filas = contexto && !admite(detalleId, "carga") ? pendientesCarga(detalleId, contexto) : [];
  aviso.hidden = !filas.length;
  const texto = filas.length ? "La ficha no admite Carga, pero esta ocurrencia conserva peso previsto. Entrenamiento: «" + (contexto.grupo || "Ejercicios sueltos") + "». Fecha: " + fechaLargaPlant(contexto.fecha) + ". " + filas.length + (filas.length === 1 ? " serie pendiente con carga." : " series pendientes con carga.") + " No se retira nada automáticamente." : "";
  if ($("detContextoCargaTexto").textContent !== texto) $("detContextoCargaTexto").textContent = texto;
}

function ofrecerRetiradaCarga(id, contexto) {
  if (admite(id, "carga")) return;
  const filas = pendientesCarga(id, contexto);
  if (!filas.length) return;
  const antes = filas.map(s => ({ ...s }));
  const sello = s => JSON.stringify([s.id, s.fecha, s.grupo || "", s.ejercicio_id, !!s.borrado, hecha(s), s.peso || 0, s.pct || 0, s.pct_ref || "", s.ciclo_id || "", s.seccion || "", s.bloque_id || "", s.copia || 0]);
  abrirMenu("Peso previsto de este entreno", "La ficha ya no incluye Carga. Cambiarla no elimina valores guardados. Entrenamiento: «" + (contexto.grupo || "Ejercicios sueltos") + "». Fecha: " + fechaLargaPlant(contexto.fecha) + ". " + filas.length + (filas.length === 1 ? " serie pendiente afectada." : " series pendientes afectadas.") + " Se quitarán kg, % y la referencia al ciclo solo de estas pendientes; el historial de ciclos, las completadas y otras copias/días se conservan. Al confirmar volverás al entrenamiento y podrás Deshacer.", [
    { texto: "Quitar el peso previsto solo en este entreno y día", accion: () => {
      const actuales = pendientesCarga(id, contexto);
      if (admite(id, "carga") || actuales.length !== antes.length || actuales.some((s, i) => sello(s) !== sello(antes[i]))) { setEstado("Las series cambiaron. Reabre la acción para revisar el contexto y el recuento."); return; }
      const deshacer = actuales.map(s => ["series", { ...s }]);
      actuales.forEach(s => cambiar("series", { ...s, peso: 0, pct: 0, pct_ref: "", ciclo_id: "" }, true));
      persistir();
      if ($("detalle").open) $("detalle").close();
      pintarTodo();
      avisoDeshacer("Peso previsto retirado de " + actuales.length + (actuales.length === 1 ? " serie" : " series"), deshacer);
    } },
    { texto: "Conservar los pesos previstos", accion: () => {} },
    { texto: "Cancelar", accion: () => {} }
  ]);
}

// v370 (MEJ-UI-020 L8): «Datos del catálogo» al final de la ficha, plegada, con una línea de resumen. Solo presentación: no cambia permisos, guardas ni lo que se guarda.
// Sin permiso de edición, al abrirla se ve como datos (no como botones activos); los controles ya estaban desactivados por las guardas de siempre.
const MAG_RESUMEN = { reps: "reps", tiempo: "tiempo", carga: "peso", distancia: "distancia" };
function pintarResumenCatalogo() {
  const e = ejercicioVivo(detalleId);
  if (!e) return;
  const tipo = tipoDe(e.id), partes = [TIPOS[tipo].nombre];
  if (MAGNITUDES_TIPO[tipo]) { const m = medidasDe(e.id).map(x => MAG_RESUMEN[x] || x); if (m.length) partes.push(m.length > 1 ? m.slice(0, -1).join(", ") + " y " + m[m.length - 1] : m[0]); }
  if (clasifOk() && tipo === "fuerza") { const r = regionesDe(e.id).map(x => REGIONES[x]).filter(Boolean); if (r.length) partes.push(r.join(" y ")); }
  if (clasifOk() && esTecnica(e.id)) partes.push("técnica");
  $("detCatResumen").textContent = partes.join(" · ");
  $("detCatalogo").classList.toggle("solo-lectura", !editable(e));
}
function abrirDetalle(id, contexto = null) {
  const e = ejercicioVivo(id);
  if (!e) return;
  detalleId = id;
  detalleContextoCarga = contexto ? { fecha: contexto.fecha, grupo: contexto.grupo || "", ids: [...contexto.ids] } : null;
  bilboReset = false;
  $("detNombre").value = e.nombre;
  $("detVideo").value = e.video_url;
  $("detNotas").value = e.notas || "";
  $("detBorrar").classList.remove("confirmar");
  $("detBorrar").textContent = "Eliminar ejercicio";
  // Los del catálogo común solo los editan el administrador y quien él autorice
  const puede = editable(e), propio = !e.user_id || e.user_id === sesion.user_id;
  ["detNombre", "detVideo", "detNotas"].forEach(x => { $(x).disabled = !puede; });
  $("detTipo").querySelectorAll("button").forEach(b => { b.disabled = !puede; });
  $("detBorrar").hidden = !puede || !puedeQuitarDelCatalogo(e);
  $("detAvisoComun").hidden = puede;
  $("detCompSec").hidden = true;   // catálogo único: ya no se comparte/descompartir ejercicio a ejercicio
  $("detComp").checked = !!e.compartido;
  $("detComp").disabled = !puedeQuitarDelCatalogo(e);
  pintarVideo(e);
  refrescarDetalle();
  pintarZonasDetalle(e);
  pintarMagnitudesDetalle(e);
  pintarClasificacionDetalle(e);
  $("detCatalogo").open = false;   // v370: siempre plegada al abrir (el estado no se guarda)
  pintarResumenCatalogo();
  if (!$("detalle").open) $("detalle").showModal();
  $("detalle").scrollTop = 0;
}
const editarEjercicio = cambios => { const e = ejercicioVivo(detalleId); if (!editable(e)) return; const { compartido, ...resto } = cambios; cambiar("ejercicios", { ...e, ...resto }); };   // «compartido» no se modifica desde el cliente
$("detComp").addEventListener("change", () => {
  if (!$("detComp").checked && !puedeQuitarDelCatalogo(ejercicioVivo(detalleId))) { $("detComp").checked = true; return; }
  editarEjercicio({ compartido: $("detComp").checked }); pintarTodo();
});
$("detTipo").addEventListener("click", ev => {
  const b = ev.target.closest("button[data-tipo]");
  if (!b) return;
  editarEjercicio({ tipo: b.dataset.tipo });
  refrescarDetalle();
  pintarMagnitudesDetalle(db.ejercicios[detalleId]);
  pintarClasificacionDetalle(db.ejercicios[detalleId]);
  pintarResumenCatalogo();
});
// v263: clasificación de la ficha (Región solo en fuerza; Técnica en todos los tipos). Solo quien puede editar la ficha la cambia; no toca series,
// medidas, récords ni estadísticas. Oculta si el servidor no soporta P8.
function pintarClasificacionDetalle(e) {
  $("detClasifSec").hidden = !clasifOk();
  if (!clasifOk() || !e) return;
  const puede = editable(e), tipo = tipoDe(e.id);
  $("detRegionFila").hidden = tipo !== "fuerza";
  const cont = $("detRegion");
  cont.textContent = "";
  const act = regionesDe(e.id);
  Object.entries(REGIONES).forEach(([k, t]) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip chip-op clasif"; b.textContent = t;
    b.setAttribute("aria-pressed", String(act.includes(k)));
    b.disabled = !puede;
    b.addEventListener("click", () => {
      editarEjercicio({ regiones: alternarRegion(regionesDe(e.id), k) });
      pintarClasificacionDetalle(db.ejercicios[e.id]); pintarCatalogo();
    });
    cont.appendChild(b);
  });
  $("detTecnica").setAttribute("aria-pressed", String(esTecnica(e.id)));
  $("detTecnica").disabled = !puede;
  pintarResumenCatalogo();
  $("detClasifNota").textContent = (tipo === "fuerza" && !act.length ? "Sin clasificar: los ejercicios no se clasifican solos, elige la región. " : "") +
    "«Técnica» es solo una etiqueta: no cambia cómo se miden ni se comparan tus series." + (puede ? "" : " Las ajusta quien edita el catálogo común.");
}
$("detTecnica").addEventListener("click", () => {
  const e = ejercicioVivo(detalleId);
  if (!e || !editable(e) || !clasifOk()) return;
  editarEjercicio({ tecnica: !esTecnica(e.id) });
  pintarClasificacionDetalle(db.ejercicios[e.id]); pintarCatalogo();
});
// v262 (MEJ-MEDIDA-001): magnitudes compatibles de la ficha (fuerza: repeticiones, tiempo, carga y distancia; movilidad: repeticiones y
// tiempo). Siempre queda al menos una. Elegir exactamente las de siempre guarda la lista vacía («según el tipo»). Solo quien puede editar
// la ficha (dueño de un personal o quien edita el catálogo común) las cambia; el servidor lo impone con las mismas políticas de la ficha.
// Cambiarlas no toca ninguna serie guardada: los datos que ya tengan se siguen mostrando aunque la ficha deje de ofrecer ese campo.
function pintarMagnitudesDetalle(e) {
  pintarAvisoCargaContextual();
  const tipo = tipoDe(e.id), posibles = MAGNITUDES_TIPO[tipo];
  $("detMagSec").hidden = !posibles;
  const cont = $("detMag");
  cont.textContent = "";
  if (!posibles) return;
  const puede = editable(e) && columnaMedidas, actuales = medidasDe(e.id), propias = medidasPropias(e.id).length > 0;
  posibles.forEach(m => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip chip-op magnitud";
    b.dataset.m = m;
    b.textContent = MAGNITUDES[m];
    b.setAttribute("aria-pressed", String(actuales.includes(m)));
    b.disabled = !puede;
    b.addEventListener("click", () => {
      const ahora = medidasDe(e.id), quitar = ahora.includes(m);
      if (quitar && ahora.length === 1) { $("detMagNota").textContent = "Tiene que quedar al menos una magnitud."; return; }
      const nuevas = posibles.filter(x => x === m ? !quitar : ahora.includes(x));
      const base = MEDIDAS_BASE[tipo];
      editarEjercicio({ medidas: nuevas.length === base.length && base.every(x => nuevas.includes(x)) ? [] : nuevas });
      pintarMagnitudesDetalle(db.ejercicios[e.id]);
      pintarBloques(true);
      if (m === "carga" && quitar) ofrecerRetiradaCarga(e.id, detalleContextoCarga);
    });
    cont.appendChild(b);
  });
  pintarResumenCatalogo();
  $("detMagNota").textContent = (propias ? "Elegidas para esta ficha. " : "Las de siempre para " + TIPOS[tipo].nombre.toLowerCase() + ". ") +
    (!columnaMedidas ? "Para cambiarlas hace falta actualizar el servidor (migración P6); de momento se usan las de siempre." :
     !editable(e) ? "Las ajusta quien edita el catálogo común." :
     "Al programar y registrar solo se piden estos campos. Cambiar la ficha no elimina valores guardados. Para quitar peso previsto de una ocurrencia concreta, usa su menú en el entrenamiento y día; desde el catálogo no se deduce un destino.");
}
$("detNombre").addEventListener("change", () => {
  const n = $("detNombre").value.trim();
  if (!n) { $("detNombre").value = db.ejercicios[detalleId].nombre; return; }
  editarEjercicio({ nombre: n });
  pintarVideo(db.ejercicios[detalleId]);
});
$("detVideo").addEventListener("change", () => {
  let u = $("detVideo").value.trim().replace(/\s+/g, " ");
  if (u && !/^https?:\/\//i.test(u)) u = "https://" + u;
  $("detVideo").value = u;
  editarEjercicio({ video_url: u });
  pintarVideo(db.ejercicios[detalleId]);
});
$("detNotas").addEventListener("change", () => editarEjercicio({ notas: $("detNotas").value }));
$("detBorrar").addEventListener("click", () => {
  if (fichaEntreno) return;
  if (!puedeQuitarDelCatalogo(ejercicioVivo(detalleId))) return;
  confirmar("¿Eliminar este ejercicio?", "Se borra con todas sus series.").then(ok => { if (!ok) return;
    editarEjercicio({ borrado: true });
    $("detalle").close();
  });
});
// v271: «Ver ficha» desde el modo entreno: la misma ficha, solo para consultar (todo desactivado) y sin repintar el entreno al cerrarla,
// para que sigan la serie, lo escrito en los campos y el progreso tal como estaban.
let fichaLectura = null;
let fichaEntreno = null;
function abrirFichaEntreno(id) {
  if (!ent || !ejercicioVivo(id)) return;
  const e = ejercicioVivo(id);
  fichaEntreno = { entrenamiento: ent, serie: serieEnt().id, medidas: JSON.stringify([e.tipo, e.medidas, ladoDe(id)]) };
  abrirDetalle(id);
  $("detalle").classList.add("ficha-entreno");
}

function abrirFichaSoloLectura(id) {
  if (!ejercicioVivo(id)) return;
  abrirDetalle(id);
  const dlg = $("detalle");
  fichaLectura = [];
  dlg.querySelectorAll("input, textarea, select, button").forEach(x => { if (x.classList.contains("cerrar") || x.closest("#detEmbed") || x.disabled) return; x.disabled = true; fichaLectura.push(x); });
  dlg.classList.add("ficha-lectura");
  $("detAvisoLectura").hidden = false;
}
$("detalle").addEventListener("close", () => {
  detalleContextoCarga = null;
  $("detEmbed").textContent = "";
  if (fichaEntreno) {
    const anterior = fichaEntreno; fichaEntreno = null;
    $("detalle").classList.remove("ficha-entreno");
    if (ent === anterior.entrenamiento && serieEnt()?.id === anterior.serie) {
      const s = serieEnt(), e = ejercicioVivo(s.ejercicio_id);
      if (e) {
        nombreConEtiqueta($("enEj"), s, nombreEj(e.id)); $("enEj").appendChild(etiquetaTipo(tipoDe(e.id)));
        $("enVideo").hidden = !idYoutube(e.video_url);
        $("enVideo").setAttribute("aria-label", "Ver el vídeo de " + nombreEj(e.id));
        pintarDescEntreno();   // v377 (MEJ-ENT-016): refleja la descripción editada en la ficha
        if (anterior.medidas !== JSON.stringify([e.tipo, e.medidas, ladoDe(e.id)])) $("enAviso").textContent = "Se conservan tus valores en curso y sus medidas. La nueva configuración se aplicará al cambiar de serie.";
      }
    }
    return;   // No repintar la serie ni sustituir sus valores sin confirmar.
  }
   // para que el vídeo deje de sonar
  if (fichaLectura) {
    fichaLectura.forEach(x => { x.disabled = false; });
    fichaLectura = null;
    $("detalle").classList.remove("ficha-lectura");
    $("detAvisoLectura").hidden = true;
    return;   // consulta: no se ha cambiado nada, no se repinta
  }
  pintarTodo();
});

// ---------- Rendimiento: marcas, forma (VDOT de Daniels), predicciones y ritmos objetivo ----------
// Son estimaciones orientativas calculadas con las series hechas.
const DIST_MARCAS = [100, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000, 1500, 2000, 3000, 5000, 10000, 21097, 42195];
// Marcas con décimas cuando las hay (100 m en 13,2 s; o una marca sacada de una serie más larga): sin redondear
const fmtMarca = seg => {
  const t = n0(seg);
  if (t >= 3600 || Math.abs(t - Math.round(t)) < 0.05) return fmtTiempo(t);
  const d = Math.round(t * 10) / 10, m = Math.floor(d / 60), x = d - m * 60;
  return m + ":" + (x < 10 ? "0" : "") + x.toFixed(1).replace(".", ",");
};
const DIST_NADO = [50, 100, 200, 400, 800, 1500];
const nombreDist = d => ({ 250: "250 m", 1000: "1 km", 2000: "2 km", 21097: "Media maratón", 42195: "Maratón" })[d] || fmtDist(d);
const vo2 = v => -4.6 + 0.182258 * v + 0.000104 * v * v;                                   // v en m/min
// t en min; por debajo de 5 min la fórmula de Daniels deja de ser fiable, así que se toma 5 como mínimo
const fraccion = t => { t = Math.max(t, 5); return 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); };
const vdotDe = (m, seg) => vo2(m / (seg / 60)) / fraccion(seg / 60);
const velDeVo2 = o => (-0.182258 + Math.sqrt(0.182258 * 0.182258 + 4 * 0.000104 * (4.6 + o))) / (2 * 0.000104);
const ritmoZona = (vdot, fr) => 1000 / velDeVo2(vdot * fr) * 60;                           // segundos por km
const ZONAS = [["Suave (rodaje)", 0.70], ["Maratón", 0.80], ["Umbral", 0.88], ["Series 1000 m (intervalos)", 0.975], ["Series 200–400 m (ritmo)", 1.05]];
const esRecuperacion = id => /trote|recuper|suave|rodaje|calent|calma/.test(norm(nombreEj(id)));
// Sumatorio de distancia de carrera y natación: lo hecho (series, recuperaciones en metros, calentamiento y vuelta a la calma) y lo planificado
const esCalentamiento = s => !!s.calentamiento || /calent|calma/.test(norm(nombreEj(s.ejercicio_id)));
function totalesDistancia(series) {
  const r = {};
  series.forEach(s => {
    const t = tipoDe(s.ejercicio_id);
    if (t !== "carrera" && t !== "natacion") return;
    const x = r[t] = r[t] || { hecho: 0, plan: 0, tiempo: 0, efectivo: 0, rec: 0, calent: 0, pendientes: 0 };
    const d = n0(s.distancia), rec = n0(s.rec_dist);
    x.plan += d + rec;
    if (!hecha(s)) { x.pendientes++; return; }
    x.hecho += d + rec; x.rec += rec;
    x.tiempo += n0(s.tiempo) + (rec > 0 ? n0(s.descanso) : 0);   // la recuperación en movimiento también es tiempo corriendo
    if (esCalentamiento(s)) x.calent += d; else x.efectivo += d;
  });
  return r;
}
const miles = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const fmtTotal = (t, m) => t === "carrera" ? (m / 1000).toFixed(2).replace(".", ",") + " km" : miles(m) + " m";
// «Total carrera: 7,30 km · 32:10 · series 4,20 km · rec. 1,20 km» (con lo pendiente aparte); null si no hay carrera ni natación
function lineasTotal(series) {
  const tot = totalesDistancia(series);
  return Object.keys(tot).filter(t => tot[t].plan > 0 || tot[t].tiempo > 0).map(t => {
    const x = tot[t], f = m => fmtTotal(t, m), nombre = t === "carrera" ? "carrera" : "natación";
    const partes = [x.efectivo && (x.rec || x.calent) ? "series " + f(x.efectivo) : "", x.rec ? "rec. " + f(x.rec) : "", x.calent ? "calent. y calma " + f(x.calent) : ""].filter(Boolean);
    const principal = !x.hecho && x.pendientes ? "Planificado " + nombre + ": " + f(x.plan)
      : "Total " + nombre + ": " + (x.pendientes && x.plan > x.hecho ? "hecho " + f(x.hecho) + " de " + f(x.plan) + " planificados" : f(x.hecho));
    return { tipo: t, texto: principal, detalle: [x.tiempo ? fmtTiempo(x.tiempo) : ""].concat(x.hecho ? partes : []).filter(Boolean).join(" · "), corto: f(x.hecho || x.plan) };
  });
}
function pieTotal(series, deDia) {
  const ls = lineasTotal(series);
  if (!ls.length) return null;
  const pie = document.createElement("div");
  pie.className = "total-dist" + (deDia ? " del-dia" : "");
  ls.forEach(l => {
    const p = document.createElement("p");
    p.className = "t-" + l.tipo;
    p.innerHTML = "<b></b><span></span>";
    p.firstChild.textContent = (deDia ? l.texto.replace(/^Total /, "Total del día · ") : l.texto);
    p.lastChild.textContent = l.detalle ? " · " + l.detalle : "";
    pie.appendChild(p);
  });
  // Pulsaciones de la sesión: media ponderada por tiempo y máxima
  const conFc = series.filter(s => hecha(s) && n0(s.fc_media) > 0 && n0(s.tiempo) > 0);
  if (conFc.length) {
    const t = conFc.reduce((x, s) => x + n0(s.tiempo), 0), p = document.createElement("p");
    p.className = "t-fc";
    p.textContent = "♥ media " + Math.round(conFc.reduce((x, s) => x + n0(s.fc_media) * n0(s.tiempo), 0) / t) + " · máx " + Math.max(...conFc.map(s => n0(s.fc_max) || n0(s.fc_media))) + " ppm";
    pie.appendChild(p);
  }
  const z = tiempoZonas(sumaHist(series.map(s => s.fc_hist)));
  if (z) pie.appendChild(barraZonas(z));
  return pie;
}
const esTrote = id => /trote|recuper/.test(norm(nombreEj(id)));   // los trotes entre series cuentan como recuperación
function tiempoPrevisto(vdot, m) {
  let lo = m / 600 * 60, hi = m / 50 * 60;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (vdotDe(m, mid) > vdot) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
// La recuperación en metros se supone trotando a ~60 % de la velocidad de la serie
// Recuperar trotando (o en metros) descansa menos que parado: su tiempo cuenta al 60 % como descanso
const segRec = (s, v) => n0(s.rec_dist) > 0 ? (n0(s.descanso) > 0 ? n0(s.descanso) : n0(s.rec_dist) / (v * 0.6) * 60) * 0.6 : n0(s.descanso);
// Duración equivalente del trabajo: sin recuperar cuenta todo seguido; con mucha recuperación, casi como cada serie suelta
function duracionEquivalente(total, segRep, recMedia) {
  const rr = segRep ? recMedia / segRep : 0;
  return segRep + (total - segRep) / (1 + 2 * rr);
}
// Una sesión de carrera es todo lo corrido ese día: las series de trabajo y los trotes entre ellas
function sesionCarrera(fecha, extra) {
  const todas = seriesVivas().filter(s => s.fecha === fecha && tipoDe(s.ejercicio_id) === "carrera" && !s.calentamiento).concat(extra || []);
  return { trabajo: todas.filter(s => !esRecuperacion(s.ejercicio_id) && n0(s.distancia) > 0).sort((x, y) => x.orden - y.orden), trotes: todas.filter(s => esTrote(s.ejercicio_id)) };
}
// Recuperación media entre series de trabajo: la apuntada en cada serie más el tiempo de los trotes
function recuperacionMedia(ses, v) {
  const n = ses.trabajo.length;
  if (n < 2) return 0;
  const enSeries = ses.trabajo.slice(0, -1).reduce((x, s) => x + segRec(s, v), 0);
  const trotes = ses.trotes.reduce((x, s) => x + (n0(s.tiempo) > 0 ? n0(s.tiempo) : n0(s.distancia) / (v * 0.6) * 60) * 0.6, 0);
  return (enSeries + trotes) / (n - 1);
}
// VDOT de la sesión entera: todas las series, volumen, recuperaciones y si el ritmo se mantuvo o cayó
function vdotSesion(ses) {
  const reps = ses.trabajo.filter(s => hecha(s) && n0(s.tiempo) > 0);
  if (!reps.length) return null;
  const metros = reps.reduce((x, s) => x + n0(s.distancia), 0), seg = reps.reduce((x, s) => x + tiempoLlano(s), 0);
  if (reps.length === 1 && metros < 3000) return null;   // una serie corta suelta no dice nada de la forma
  const v = metros / (seg / 60), recMedia = recuperacionMedia({ trabajo: reps, trotes: ses.trotes.filter(hecha) }, v);
  // Con todo el entrenamiento: nº de series, volumen y descanso (tipo y duración) dan la duración equivalente de esfuerzo
  let vdot = vo2(v) / fraccion(duracionEquivalente(seg, seg / reps.length, recMedia) / 60), caida = 0, deriva = 0, conFc = false;
  const activa = reps.some(s => n0(s.rec_dist) > 0) || ses.trotes.some(hecha);
  const factores = [reps.length + (reps.length === 1 ? " serie de " : " series, ") + fmtDist(metros) + " en " + fmtTiempo(seg) + (reps.length > 1 && recMedia ? " · descanso efectivo " + fmtTiempo(recMedia) + " por serie" + (activa ? " (la recuperación trotando cuenta al 60 %)" : " (parado)") : "")];
  if (reps.some(s => n0(s.ritmo_ajustado) > 0)) factores.push("ritmo ajustado por desnivel");
  const r = s => tiempoLlano(s) / n0(s.distancia), k = Math.max(1, Math.floor(reps.length / 3)), media = (l, f) => l.reduce((x, s) => x + f(s), 0) / l.length;
  if (reps.length >= 3) caida = media(reps.slice(-k), r) / media(reps.slice(0, k), r) - 1;
  // Pulsaciones: qué % de tu FC máxima alcanzaste (si no fue cerca del máximo, no fuiste a tope) y cuánto subió de una serie a otra
  const fcMax = fcMaxima(), conPulso = reps.filter(s => n0(s.fc_pico) > 0 || n0(s.fc_media) > 0), fcDe = s => reps.length === 1 ? n0(s.fc_media) || n0(s.fc_pico) : n0(s.fc_pico) || n0(s.fc_media);   // continua: la media; series: el pico de cada una
  if (fcMax > 0 && conPulso.length) {
    const pct = media(conPulso, fcDe) / fcMax;
    factores.push("FC al " + Math.round(pct * 100) + " % de tu máxima (" + fcMax + ")");
    if (conPulso.length >= 3) {
      const kk = Math.max(1, Math.floor(conPulso.length / 3)), coste = s => (n0(s.fc_media) || fcDe(s)) * r(s);   // pulsaciones por ritmo
      deriva = media(conPulso.slice(-kk), coste) / media(conPulso.slice(0, kk), coste) - 1;
      factores.push("deriva cardiaca " + (deriva >= 0 ? "+" : "−") + Math.abs(Math.round(deriva * 100)) + " %");
    }
    // %VO2máx ≈ (%FCmáx − 37) / 64 (Londeree); en series cortas (< 2 min) la FC no llega a reflejar el esfuerzo
    if (pct < 0.97 && (reps.length === 1 || seg / reps.length >= 120)) {
      const frac = Math.max(0.55, Math.min(1, (pct * 100 - 37) / 64)), vFc = Math.min(vo2(v) / frac, vdot * (reps.length === 1 ? 1.35 : 1.12));
      if (vFc > vdot) { vdot = vFc; conFc = true; factores.push("no fue a tope: se extrapola tu ritmo máximo"); }
    }
  }
  // Si el ritmo cayó o el pulso se disparó al final, estuviste cerca del límite; si no, aún tenías margen (hasta +3 %)
  if (reps.length >= 3) {
    const fatiga = Math.max(0, caida, deriva / 2);
    vdot *= 1 + Math.max(0, 0.03 - fatiga);
    factores.push(caida > 0.02 ? "el ritmo cayó al final" : "ritmo mantenido");
  }
  return { vdot, reps: reps.length, metros, seg, recMedia, caida, deriva, conFc, factores };
}
// ---------- Mis carreras (competiciones): marcas oficiales que pesan más en la forma ----------
const tiempoCarrera = c => n0(c.chip) || n0(c.tiempo);   // el de chip es el que corriste tú; si no, el oficial
const esMarcaManual = c => c.categoria === "__marca";
const marcasManuales = () => vivos("carreras").filter(c => esMarcaManual(c) && n0(c.distancia) > 0 && n0(c.tiempo) > 0);
const carrerasHechas = () => vivos("carreras").filter(c => !esMarcaManual(c) && c.fecha && c.fecha <= iso(new Date()) && tiempoCarrera(c) > 0 && n0(c.distancia) > 0);
const carrerasProximas = () => vivos("carreras").filter(c => !esMarcaManual(c) && c.fecha && c.fecha > iso(new Date())).sort((a, b) => a.fecha.localeCompare(b.fecha));
// Forma: media ponderada de las mejores sesiones de las últimas 12 semanas; lo reciente pesa más (vida media 6 semanas)
function calcularForma() {
  const hoy = new Date();
  const fechas = [...new Set(seriesVivas().filter(s => hecha(s) && tipoDe(s.ejercicio_id) === "carrera").map(s => s.fecha))];
  const lista = fechas.map(fecha => {
    const r = vdotSesion(sesionCarrera(fecha)), dias = Math.max(0, (hoy - deIso(fecha)) / 864e5);
    if (!r || r.vdot < 20 || r.vdot > 90 || dias > 84) return null;
    const peso = Math.pow(0.5, dias / 42);
    return { ...r, fecha, peso, puntos: r.vdot - 3 * (1 - peso) };
  }).filter(Boolean).concat(carrerasHechas().map(c => {
    // Una carrera oficial es un esfuerzo máximo real: su VDOT es directo y pesa un 50 % más
    const dias = Math.max(0, (hoy - deIso(c.fecha)) / 864e5), vdot = vdotDe(n0(c.distancia), tiempoCarrera(c));
    if (dias > 84 || vdot < 20 || vdot > 90) return null;
    const peso = Math.pow(0.5, dias / 42) * 1.5;
    return { vdot, fecha: c.fecha, peso, puntos: vdot - 3 * (1 - Math.min(1, peso)), reps: 1, metros: n0(c.distancia), seg: tiempoCarrera(c), recMedia: 0, caida: 0, carrera: c.nombre, factores: ["carrera oficial «" + c.nombre + "»: " + nombreDist(n0(c.distancia)) + " en " + fmtTiempo(tiempoCarrera(c)) + " (marca real, pesa un 50 % más)"] };
  }).filter(Boolean)).sort((x, y) => y.puntos - x.puntos).filter((s, i, todas) => s.puntos >= todas[0].puntos - 3).slice(0, 3);   // un día suave no rebaja la forma
  if (!lista.length) return null;
  const pesos = lista.reduce((x, s) => x + s.peso, 0);
  return { ...lista[0], vdot: lista.reduce((x, s) => x + s.puntos * s.peso, 0) / pesos, sesiones: lista.length };
}
function calcularCarga() {
  const lunes = lunesDe(new Date());
  const km = desde => seriesVivas().filter(s => hecha(s) && tipoDe(s.ejercicio_id) === "carrera" && s.fecha >= iso(desde) && s.fecha < iso(sumarDias(desde, 7))).reduce((x, s) => x + n0(s.distancia), 0) / 1000;
  const actual = km(lunes), media = [1, 2, 3, 4].map(i => km(sumarDias(lunes, -7 * i))).reduce((x, y) => x + y, 0) / 4;
  return { actual, media, ajuste: media > 0 && actual / media > 1.3 ? 0.02 : 0 };
}
let memoRend = { v: -1 };
function rendimiento() {
  if (memoRend.v !== versionDatos) memoRend = { v: versionDatos, forma: calcularForma(), carga: calcularCarga() };
  return memoRend;
}
// Velocidad objetivo de una serie dentro del trabajo entero de su sesión (~97 % del esfuerzo máximo)
function velObjetivo(s, ses, f) {
  const metros = ses.trabajo.reduce((x, y) => x + n0(y.distancia), 0);
  let lo = 100, hi = 600;
  for (let i = 0; i < 40; i++) {
    const v = (lo + hi) / 2;
    const est = vo2(v) / fraccion(duracionEquivalente(metros / v * 60, n0(s.distancia) / v * 60, recuperacionMedia(ses, v)) / 60);
    if (est > f.vdot * 0.97) hi = v; else lo = v;
  }
  return (lo + hi) / 2;
}
// Objetivo de una serie de carrera: siempre con todas las series y trotes del día, nunca con la serie suelta
function objetivoSerie(s, extra) {
  if (tipoDe(s.ejercicio_id) !== "carrera") return null;
  const { forma: f, carga } = rendimiento();
  if (!f) return null;
  const ses = sesionCarrera(s.fecha, extra);
  // Si los últimos días el esfuerzo (RPE) fue alto, el objetivo se suaviza un poco
  const fatiga = ajusteRpe(s.fecha), aj = carga.ajuste + fatiga;
  const suave = { ritmo: ritmoZona(f.vdot, 0.70) * (1 + aj), suave: true, fatiga: fatiga > 0 };
  if (!(n0(s.distancia) > 0) || esRecuperacion(s.ejercicio_id) || (ses.trabajo.length === 1 && n0(s.distancia) >= 3000)) return suave;
  const tiempoObj = x => n0(x.distancia) / velObjetivo(x, ses, f) * 60 * (1 + aj);
  let tiempo = tiempoObj(s), ajustado = false;
  // Durante la sesión: cuánto se desvían las series hechas de su objetivo (las últimas pesan más); se corrige la mitad
  const hechas = ses.trabajo.filter(x => hecha(x) && n0(x.tiempo) > 0 && x.id !== s.id);
  if (hechas.length && !hecha(s)) {
    let suma = 0, pesos = 0;
    hechas.forEach((x, i) => { suma += (i + 1) * tiempoLlano(x) / tiempoObj(x); pesos += i + 1; });
    const corr = Math.max(-0.03, Math.min(0.05, 0.5 * (suma / pesos - 1)));
    tiempo *= 1 + corr;
    ajustado = Math.abs(corr) > 0.005;
  }
  return { tiempo, ritmo: tiempo / n0(s.distancia) * 1000, ajustado, fatiga: fatiga > 0 };
}
const textoObjetivo = o => !o ? "" : (o.suave ? "obj. suave ~" + fmtTiempo(o.ritmo) + "/km"
  : "obj. " + fmtTiempo(o.tiempo) + " · " + fmtTiempo(o.ritmo) + "/km" + (o.ajustado ? " · ajustado a cómo vas" : "")) + (o.fatiga ? " · más suave por tu esfuerzo" : "");
// Mejores marcas por distancia: exactas o, dentro de una serie algo más larga, a su ritmo medio
function marcasDe(tipo) {
  const lista = seriesVivas().filter(s => hecha(s) && !s.calentamiento && tipoDe(s.ejercicio_id) === tipo && n0(s.distancia) > 0 && n0(s.tiempo) > 0 && !fueraDeMarcas(s))
    .concat(tipo === "carrera" ? carrerasHechas().map(c => ({ fecha: c.fecha, distancia: n0(c.distancia), tiempo: tiempoCarrera(c), carrera: true })) : [])
    .concat(tipo === "carrera" ? marcasManuales().map(c => ({ fecha: c.fecha, distancia: n0(c.distancia), tiempo: n0(c.tiempo), manual: true })) : []);   // las carreras oficiales son marcas reales
  return (tipo === "natacion" ? DIST_NADO : DIST_MARCAS).map(d => {
    let mejor = null;
    const evol = {};
    lista.filter(s => n0(s.distancia) >= d && n0(s.distancia) <= d * 3).forEach(s => {
      const exacta = n0(s.distancia) === d, t = exacta ? tiempoLlano(s) : tiempoLlano(s) * d / n0(s.distancia);
      if (!mejor || t < mejor.t) mejor = { t, fecha: s.fecha, exacta };
      if (!evol[s.fecha] || t < evol[s.fecha]) evol[s.fecha] = t;
    });
    return mejor ? { d, ...mejor, evol: Object.keys(evol).sort().map(f => ({ f, v: evol[f] })) } : null;
  }).filter(Boolean);
}
// Cada apartado de Marcas se pliega tocando su título (se recuerda en este dispositivo)
function seccionMarcas(titulo) {
  const s = document.createElement("section");
  const k = "s:" + titulo;
  s.className = "plan-sec ms-plegable" + (marcasAbiertas[k] === true ? "" : " plegada");
  const h = document.createElement("h3");
  h.className = "ms-tit";
  h.innerHTML = '<span class="flecha-dia" aria-hidden="true">▸</span><span></span>';
  h.lastChild.textContent = titulo;
  h.tabIndex = 0; h.setAttribute("role", "button");
  h.setAttribute("aria-expanded", String(marcasAbiertas[k] === true));
  const alternar = () => { const pl = !s.classList.contains("plegada"); s.classList.toggle("plegada", pl); h.setAttribute("aria-expanded", String(!pl)); marcasAbiertas[k] = !pl; escribir("marcas-abiertas-v1", marcasAbiertas); };
  h.addEventListener("click", alternar);
  h.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alternar(); } });
  s.appendChild(h);
  return s;
}
function nota(texto) {
  const p = document.createElement("p");
  p.className = "menu-det nota";
  p.textContent = texto;
  return p;
}
function tablaSimple(cabecera, filas) {
  const caja = document.createElement("div");
  caja.className = "tabla-scroll";
  const t = document.createElement("table");
  t.className = "tabla-bilbo tabla-marcas";
  const cab = document.createElement("tr");
  cabecera.forEach(c => { const th = document.createElement("th"); th.textContent = c; cab.appendChild(th); });
  t.appendChild(document.createElement("thead")).appendChild(cab);
  const tb = t.appendChild(document.createElement("tbody"));
  filas.forEach(f => {
    const tr = document.createElement("tr");
    f.celdas.forEach(c => { const td = document.createElement("td"); td.textContent = c; tr.appendChild(td); });
    if (f.alPulsar) { tr.className = "fila-pulsable" + (f.activa ? " activa" : ""); tr.tabIndex = 0; tr.addEventListener("click", f.alPulsar); }
    tb.appendChild(tr);
  });
  caja.appendChild(t);
  return caja;
}
let distGrafica = "";
// Marcas en tres apartados desplegables (como el catálogo): Fuerza por zonas del cuerpo, Carrera y Piscina
let marcasAbiertas = {}; // apartados de Marcas empiezan plegados en cada apertura
function apartadoMarcas(cont, clave, titulo, n) {
  const abierta = marcasAbiertas[clave] === true;
  const sec = document.createElement("section");
  sec.className = "cat-sec marcas-sec t-" + clave + (abierta ? "" : " cerrada");
  sec.innerHTML = '<button type="button" class="sec-toggle"><span class="flecha-dia" aria-hidden="true">▸</span><h3></h3><span class="sec-n"></span></button><div class="sec-cuerpo"><div class="sec-cuerpo-in"></div></div>';
  sec.querySelector("h3").textContent = titulo;
  sec.querySelector(".sec-n").textContent = n ? "· " + n : "";
  const boton = sec.querySelector(".sec-toggle"), cuerpo = sec.querySelector(".sec-cuerpo");
  boton.setAttribute("aria-expanded", String(abierta));
  cuerpo.inert = !abierta;
  boton.addEventListener("click", () => {
    const abrir = sec.classList.contains("cerrada");
    sec.classList.toggle("cerrada", !abrir);
    boton.setAttribute("aria-expanded", String(abrir));
    cuerpo.inert = !abrir;
    marcasAbiertas[clave] = abrir;
    escribir("marcas-abiertas-v1", marcasAbiertas);
    if (abrir) verAlAbrir(sec);
  });
  cont.appendChild(sec);
  return sec.querySelector(".sec-cuerpo-in");
}
// Zona del cuerpo de un ejercicio de fuerza: por su nombre (brazos, core) o por las zonas que trabaja
const ZONAS_REGION = [["Pierna", ["Cadera", "Glúteo", "Isquios", "Rodilla", "Gemelo", "Tobillo", "Pie"]], ["Torso", ["Pecho", "Espalda alta", "Hombro", "Cuello"]], ["Brazos", ["Codo", "Muñeca"]], ["Core", ["Lumbar"]]];
function regionEjercicio(id) {
  const n = norm(nombreEj(id));
  if (/curl(?! femoral)|triceps|biceps|antebrazo/.test(n)) return "Brazos";
  if (/plancha|abdominal|crunch|core|rueda|pallof|lumbar/.test(n)) return "Core";
  const z = (db.ejercicios[id] || {}).zonas && db.ejercicios[id].zonas.length ? db.ejercicios[id].zonas : zonasPorNombre(id);
  const cuenta = ZONAS_REGION.map(([r, zs]) => [r, z.filter(x => zs.includes(x)).length]);
  if (cuenta[0][1] > cuenta[1][1]) return "Pierna";
  const mejor = cuenta.find(([, c]) => c > 0);
  return mejor ? mejor[0] : "Otros";
}
// Pulsaciones: FC máxima en grande (y de dónde sale), en reposo, zonas, tiempo en cada zona y evolución del pico por actividad
function marcasPulso(raiz) {
  const info = infoFcMax(), a = ajustes(), modo = a.fcModo || (n0(a.fcMax) > 0 ? "manual" : "auto");
  const caja = apartadoMarcas(raiz, "pulso", "Pulsaciones", info ? info.valor + " ppm" : "");
  const rec = document.createElement("div");
  rec.className = "records";
  rec.appendChild(recuadro("FC máxima", info ? info.valor + " ppm" : "—", info ? (info.medida ? "medida: " : "") + info.fuente : "importa un FIT o TCX con pulso, o pon tu edad", true));
  rec.appendChild(recuadro("FC en reposo", n0(a.fcReposo) ? n0(a.fcReposo) + " ppm" : "—", n0(a.fcReposo) ? "zonas por reserva (Karvonen)" : "opcional: afina las zonas"));
  caja.appendChild(rec);
  if (info && info.superada) caja.appendChild(nota("Ojo: has llegado a " + info.superada.valor + " ppm (" + info.superada.fuente + "), más que la FC máxima que usas."));
  const bot = document.createElement("div");
  bot.className = "botonera";
  const editar = document.createElement("button");
  editar.type = "button"; editar.className = "nav-btn"; editar.textContent = "Editar";
  editar.addEventListener("click", () => editarPulso());
  bot.appendChild(editar);
  if (info && info.fecha) {
    const ir = document.createElement("button");
    ir.type = "button"; ir.className = "nav-btn"; ir.textContent = "Ver la actividad del " + fechaCorta(info.fecha);
    ir.addEventListener("click", () => { verPestana("semana"); abrirDia(info.fecha); });
    bot.appendChild(ir);
  }
  caja.appendChild(bot);
  caja.appendChild(nota("Cómo se calcula: " + ({ auto: "automática, con el pico mantenido (10 s) de tus archivos FIT y TCX de los últimos 6 meses", edad: "por tu edad (208 − 0,7 × edad)", manual: "la has puesto a mano" })[modo] + "."));
  const lim = limitesZonas();
  if (lim) {
    const s = seccionMarcas("Zonas");
    s.appendChild(tablaSimple(["Zona", "Pulsaciones"], NOMBRES_ZONA.map((n, i) => ({ celdas: [n, lim[i] + (i < 4 ? "–" + (lim[i + 1] - 1) : "+") + " ppm"] }))));
    const desde = iso(sumarDias(new Date(), -28)), z = tiempoZonas(sumaHist(seriesVivas().filter(x => x.fecha >= desde && hecha(x)).map(x => x.fc_hist)));
    if (z) { s.appendChild(nota("Tiempo en cada zona en las últimas 4 semanas:")); s.appendChild(barraZonas(z)); }
    caja.appendChild(s);
  }
  // Evolución: el pico mantenido (o, si no lo hay, la máxima) de cada día con pulso
  const porDia = {};
  seriesVivas().forEach(x => { const v = n0(x.fc_pico) || n0(x.fc_max); if (v > 0) porDia[x.fecha] = Math.max(porDia[x.fecha] || 0, v); });
  const evol = Object.keys(porDia).sort().map(f => ({ f, v: porDia[f] }));
  if (evol.length) {
    const s = seccionMarcas("Pico de FC por actividad");
    const g = document.createElement("div");
    g.innerHTML = grafica(evol, v => v + " ppm");
    s.appendChild(g);
    caja.appendChild(s);
  }
}
// Editar desde Marcas: cómo se calcula la FC máxima, la edad y la FC en reposo (los mismos ajustes que en Plan)
function editarPulso() {
  const a = ajustes(), o = opcionesFcMax();
  const guardar = cambios => { const x = leer("ajustes-v1") || {}; Object.entries(cambios).forEach(([k, v]) => { if (v == null) delete x[k]; else x[k] = v; }); escribir("ajustes-v1", x); versionDatos++; pintarInfoFc(); pintarMarcas(); setEstado("Ajuste guardado en este dispositivo"); };
  const numero = async (titulo, actual, lo, hi) => { const v = parseInt(await pedirNombre(titulo, actual ? String(actual) : "", "Entre " + lo + " y " + hi + ". Déjalo vacío para quitarlo."), 10); return v >= lo && v <= hi ? v : null; };
  abrirMenu("Pulsaciones", "FC máxima que se usa ahora: " + (fcMaxima() || "—") + " ppm", [
    { texto: "Automática" + (o.auto ? " · " + o.auto.valor + " ppm (" + o.auto.fuente + ")" : " · sin archivos con pulso"), accion: () => guardar({ fcModo: "auto" }) },
    { texto: "Por tu edad" + (o.edad ? " · " + o.edad + " ppm" : " · pon tu edad"), accion: async () => { const e = n0(a.edad) || await numero("Tu edad", "", 10, 99); if (e) guardar({ fcModo: "edad", edad: e }); } },
    { texto: "A mano" + (o.manual ? " · " + o.manual + " ppm" : "…"), accion: async () => { const v = await numero("FC máxima (ppm)", o.manual || (o.auto && o.auto.valor), 120, 230); if (v) guardar({ fcModo: "manual", fcMax: v }); } },
    { texto: "Edad: " + (n0(a.edad) || "—") + "…", accion: async () => guardar({ edad: await numero("Tu edad", n0(a.edad), 10, 99) }) },
    { texto: "FC en reposo: " + (n0(a.fcReposo) ? n0(a.fcReposo) + " ppm" : "—") + "…", accion: async () => guardar({ fcReposo: await numero("FC en reposo (ppm)", n0(a.fcReposo), 30, 100) }) }
  ]);
}
// Mis carreras: próximas (objetivo y cuenta atrás) y hechas por distancia, con la mejor (PB), su evolución y previsto frente a real
const DIST_CARRERA = [[250, "250 m"], [2000, "2 km"], [5000, "5 km"], [10000, "10 km"], [21097, "Media maratón (21,1 km)"], [42195, "Maratón (42,2 km)"]];
let distCarreraGraf = 0;
let marcaEdit = null;
function abrirMarcaManual(c) {
  marcaEdit = c ? { ...c } : null;
  const t = c ? n0(c.tiempo) : 0;
  $("mmDist").value = c ? (n0(c.distancia) >= 1000 ? num(n0(c.distancia) / 1000) + " km" : n0(c.distancia) + " m") : "";
  $("mmMin").value = c ? Math.floor(t / 60) : "";
  $("mmSeg").value = c ? num(Math.round((t - Math.floor(t / 60) * 60) * 10) / 10) : "";
  $("mmFecha").value = c ? c.fecha : iso(new Date());
  $("mmNota").value = c ? c.notas || "" : "";
  $("mmAviso").textContent = "";
  $("mmBorrar").hidden = !c;
  $("dlgMarca").showModal();
  if (!c) $("mmDist").focus();
}
// «2 km», «2k», «100 m», «21,1 km», «400»: sin unidad, menos de 50 son km
function leerDistMarca(txt) {
  const m = String(txt || "").trim().toLowerCase().replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*(km|k|m|metros)?$/);
  if (!m) return 0;
  const v = parseFloat(m[1]);
  return Math.round(m[2] === "km" || m[2] === "k" || (!m[2] && v < 50) ? v * 1000 : v);
}
$("mmGuardar").addEventListener("click", () => {
  const d = leerDistMarca($("mmDist").value), mi = parseInt($("mmMin").value || "0", 10), se = parseFloat(($("mmSeg").value || "0").replace(",", "."));
  const t = (mi || 0) * 60 + (se || 0), aviso = x => { $("mmAviso").textContent = x; };
  if (!(d > 0)) { aviso("Pon la distancia: 2 km, 100 m, 400…"); $("mmDist").focus(); return; }
  if (isNaN(mi) || isNaN(se) || se >= 60 || !(t > 0)) { aviso("Pon el tiempo: minutos y segundos (los segundos pueden llevar décimas: 13,2)."); $("mmMin").focus(); return; }
  if (!$("mmFecha").value) { aviso("Pon la fecha."); return; }
  const base = marcaEdit || { id: nuevoId(), lugar: "", chip: 0, pos_general: 0, total_general: 0, pos_categoria: 0, total_categoria: 0, desnivel_pos: 0, fc_media: 0, enlace: "", previsto: 0, borrado: false };
  cambiar("carreras", { ...base, nombre: "Marca " + nombreDist(d), categoria: "__marca", fecha: $("mmFecha").value, distancia: d, tiempo: Math.round(t * 10) / 10, notas: $("mmNota").value.trim().slice(0, 200) });
  $("dlgMarca").close();
  pintarMarcas();
  setEstado("Marca guardada: " + nombreDist(d) + " en " + fmtMarca(t));
});
$("mmBorrar").addEventListener("click", () => {
  if (!marcaEdit) return;
  const antes = { ...db.carreras[marcaEdit.id] };
  cambiar("carreras", { ...antes, borrado: true });
  $("dlgMarca").close();
  pintarMarcas();
  avisoDeshacer("Marca borrada", [["carreras", antes]]);
});
function seccionCarreras() {
  const s = seccionMarcas("Mis carreras");
  const cab = s.querySelector("h3");
  const nueva = document.createElement("button");
  nueva.type = "button"; nueva.className = "nav-btn"; nueva.textContent = "+ Carrera";
  nueva.addEventListener("click", () => abrirCarrera());
  const fila = document.createElement("div");
  fila.className = "sec-cab";
  cab.before(fila);
  fila.append(cab, nueva);
  const prox = carrerasProximas(), hechas = carrerasHechas();
  if (!prox.length && !hechas.length) { s.appendChild(nota("Apunta tus carreras (populares o competiciones) con su tiempo y tu posición, o las próximas como objetivo. También desde una carrera importada: ⋯ del ejercicio → «Marcar como carrera». Cuentan como tus marcas reales y pesan más en tu forma.")); return s; }
  const f = rendimiento().forma;
  prox.forEach(c => {
    const dias = Math.round((deIso(c.fecha) - deIso(iso(new Date()))) / 864e5);
    const t = tarjeta("🎯 " + c.nombre, [nombreDist(n0(c.distancia)) + " · " + fechaCorta(c.fecha) + " · faltan " + dias + (dias === 1 ? " día" : " días") + (c.lugar ? " · " + c.lugar : ""),
      [n0(c.tiempo) ? "objetivo " + fmtTiempo(n0(c.tiempo)) : "", f ? "previsto ahora " + fmtTiempo(tiempoPrevisto(f.vdot, n0(c.distancia))) : ""].filter(Boolean).join(" · ")], () => abrirCarrera(c.id));
    t.classList.add("carrera-prox");
    s.appendChild(t);
  });
  // Hechas, por distancia (las «otras» juntas), cada año de más reciente a más antigua
  const grupos = {};
  hechas.forEach(c => { const d = DIST_CARRERA.find(([m]) => Math.abs(n0(c.distancia) - m) <= m * 0.02); (grupos[d ? d[1] : "Otras distancias"] = grupos[d ? d[1] : "Otras distancias"] || []).push(c); });
  Object.keys(grupos).forEach(nom => {
    const lista = grupos[nom].sort((a, b) => b.fecha.localeCompare(a.fecha)), otras = nom === "Otras distancias";
    const pb = otras ? null : lista.reduce((m, c) => !m || tiempoCarrera(c) < tiempoCarrera(m) ? c : m, null);
    const h = document.createElement("p");
    h.className = "bc-t"; h.textContent = nom + " · " + lista.length;
    s.appendChild(h);
    s.appendChild(tablaSimple(["Fecha", "Carrera", "Tiempo", "Ritmo", "Puesto", "Previsto"], lista.map(c => ({
      celdas: [fechaCorta(c.fecha), (c === pb ? "★ " : "") + c.nombre + (otras ? " (" + fmtDist(n0(c.distancia)) + ")" : ""), fmtTiempo(tiempoCarrera(c)), fmtTiempo(tiempoCarrera(c) / n0(c.distancia) * 1000) + "/km",
        n0(c.pos_general) ? n0(c.pos_general) + (n0(c.total_general) ? "/" + n0(c.total_general) : "") + (n0(c.pos_categoria) ? " · " + (c.categoria || "cat.") + " " + n0(c.pos_categoria) + (n0(c.total_categoria) ? "/" + n0(c.total_categoria) : "") : "") : "—",
        n0(c.previsto) ? fmtTiempo(n0(c.previsto)) + " (" + (tiempoCarrera(c) <= n0(c.previsto) ? "−" : "+") + fmtTiempo(Math.abs(tiempoCarrera(c) - n0(c.previsto))) + ")" : "—"],
      activa: c === pb, alPulsar: () => abrirCarrera(c.id)
    }))));
    if (!otras && lista.length >= 2 && (!distCarreraGraf || distCarreraGraf === nom)) {
      distCarreraGraf = nom;
      const g = document.createElement("div");
      g.innerHTML = grafica(lista.slice().reverse().map(c => ({ f: c.fecha, v: tiempoCarrera(c) })), v => fmtTiempo(v));
      s.appendChild(g);
    }
  });
  distCarreraGraf = 0;
  s.appendChild(nota("★ tu mejor marca (PB) en cada distancia. «Previsto»: lo que la app predecía antes de la carrera, y cuánto mejoraste (−) o te quedaste (+). Toca una carrera para editarla."));
  return s;
}
let carEdit = null;
function abrirCarrera(id, base) {
  const c = id ? db.carreras[id] : null;
  carEdit = c ? { ...c } : { id: nuevoId(), nombre: "", fecha: iso(new Date()), lugar: "", distancia: 10000, tiempo: 0, chip: 0, pos_general: 0, total_general: 0, categoria: "", pos_categoria: 0, total_categoria: 0, desnivel_pos: 0, fc_media: 0, notas: "", enlace: "", previsto: 0, borrado: false, nueva: true, ...(base || {}) };
  const e = carEdit, dist = DIST_CARRERA.find(([m]) => m === n0(e.distancia));
  $("carNombre").value = e.nombre; $("carFecha").value = e.fecha || ""; $("carLugar").value = e.lugar || "";
  $("carDist").value = dist ? String(dist[0]) : "otra"; $("carOtra").value = dist ? "" : num(n0(e.distancia) / 1000);
  $("carTiempo").value = n0(e.tiempo) ? fmtTiempo(n0(e.tiempo)) : ""; $("carChip").value = n0(e.chip) ? fmtTiempo(n0(e.chip)) : "";
  $("carPos").value = n0(e.pos_general) || ""; $("carTotal").value = n0(e.total_general) || "";
  $("carCat").value = e.categoria || ""; $("carPosCat").value = n0(e.pos_categoria) || ""; $("carTotalCat").value = n0(e.total_categoria) || "";
  $("carDesnivel").value = n0(e.desnivel_pos) || ""; $("carFc").value = n0(e.fc_media) || "";
  $("carEnlace").value = e.enlace || ""; $("carNotas").value = e.notas || "";
  $("carBorrar").hidden = !!e.nueva; $("carBorrar").classList.remove("confirmar"); $("carBorrar").textContent = "Eliminar";
  $("carAviso").textContent = "";
  pintarCamposCarrera();
  $("dlgCarrera").showModal();
}
function pintarCamposCarrera() {
  const futura = $("carFecha").value > iso(new Date());
  $("carOtraL").hidden = $("carDist").value !== "otra";
  $("carTiempoL").firstChild.textContent = futura ? "Tiempo objetivo " : "Tiempo oficial ";
  $("carResultado").hidden = futura;
  $("carIA").hidden = !futura;
}
["carFecha", "carDist"].forEach(id => $(id).addEventListener("change", pintarCamposCarrera));
function leerCarrera() {
  const e = carEdit, dist = $("carDist").value === "otra" ? parseFloat($("carOtra").value.replace(",", ".")) * 1000 : +$("carDist").value;
  const t = leerTiempo($("carTiempo").value), chip = leerTiempo($("carChip").value), entero = id => parseInt($(id).value, 10) || 0;
  if (!$("carNombre").value.trim()) { $("carAviso").textContent = "Pon el nombre de la carrera."; $("carNombre").focus(); return null; }
  if (!$("carFecha").value) { $("carAviso").textContent = "Pon la fecha."; $("carFecha").focus(); return null; }
  if (!(dist > 0)) { $("carAviso").textContent = "Elige la distancia."; $("carOtra").focus(); return null; }
  if (isNaN(t) || isNaN(chip)) { $("carAviso").textContent = "Escribe los tiempos como 41:30 o 1:45:20."; return null; }
  const c = { ...e, nombre: $("carNombre").value.trim().slice(0, 80), fecha: $("carFecha").value, lugar: $("carLugar").value.trim().slice(0, 80), distancia: Math.round(dist), tiempo: t || 0, chip: chip || 0,
    pos_general: entero("carPos"), total_general: entero("carTotal"), categoria: $("carCat").value.trim().slice(0, 40), pos_categoria: entero("carPosCat"), total_categoria: entero("carTotalCat"),
    desnivel_pos: entero("carDesnivel"), fc_media: entero("carFc"), enlace: $("carEnlace").value.trim().slice(0, 300), notas: $("carNotas").value.trim().slice(0, 1000) };
  // La predicción «antes de la carrera»: se guarda (y se actualiza) mientras la carrera es futura o del mismo día
  const f = rendimiento().forma;
  if (f && c.fecha >= iso(new Date()) && (!n0(e.previsto) || c.fecha > iso(new Date()))) c.previsto = Math.round(tiempoPrevisto(f.vdot, c.distancia));
  delete c.nueva;
  return c;
}
$("carGuardar").addEventListener("click", () => {
  const c = leerCarrera();
  if (!c) return;
  cambiar("carreras", c);
  $("dlgCarrera").close();
  pintarMarcas();
  setEstado("Carrera «" + c.nombre + "» guardada");
});
$("carBorrar").addEventListener("click", async () => {
  if (!await confirmar("¿Eliminar esta carrera?", "Podrás deshacerlo justo después.")) return;
  const antes = { ...db.carreras[carEdit.id] };
  cambiar("carreras", { ...antes, borrado: true });
  $("dlgCarrera").close();
  pintarMarcas();
  avisoDeshacer("Carrera eliminada", [["carreras", antes]]);
});
// Próxima carrera → Crear con IA con la distancia, la fecha y el objetivo ya puestos
$("carIA").addEventListener("click", () => {
  const c = leerCarrera();
  if (!c) return;
  cambiar("carreras", c);
  $("dlgCarrera").close();
  abrirIA("prompt");
  $("iaModo").value = "plan";
  const obj = Object.entries(CARRERA_IA).sort((a, b) => Math.abs(a[1] - c.distancia) - Math.abs(b[1] - c.distancia))[0][0];
  $("iaObjetivo").value = obj;
  $("iaFechaCarrera").value = c.fecha;
  $("iaMarca").value = n0(c.tiempo) ? fmtTiempo(n0(c.tiempo)) : "";
  $("iaMeta").value = c.nombre + (c.lugar ? " (" + c.lugar + ")" : "") + (Math.abs(CARRERA_IA[obj] - c.distancia) > 100 ? ", " + fmtDist(c.distancia) : "");
  pintarCamposIA();
});
// Desde el día: una actividad de carrera se convierte en carrera oficial con su distancia, tiempo, FC y desnivel
function marcarComoCarrera(dia, series, nombre) {
  const hechas = series.filter(s => hecha(s) && n0(s.distancia) > 0);
  const d = hechas.reduce((x, s) => x + n0(s.distancia) + n0(s.rec_dist), 0), t = hechas.reduce((x, s) => x + n0(s.tiempo) + (n0(s.rec_dist) > 0 ? n0(s.descanso) : 0), 0);
  const conFc = hechas.filter(s => n0(s.fc_media) > 0 && n0(s.tiempo) > 0), tf = conFc.reduce((x, s) => x + n0(s.tiempo), 0);
  abrirCarrera(null, { nombre, fecha: dia.id, distancia: Math.round(d), tiempo: Math.round(t), desnivel_pos: Math.round(hechas.reduce((x, s) => x + n0(s.desnivel_pos), 0)), fc_media: tf ? Math.round(conFc.reduce((x, s) => x + n0(s.fc_media) * n0(s.tiempo), 0) / tf) : 0 });
}
function marcasFuerza(cont) {
  const ejs = vivos("ejercicios").filter(e => tipoDe(e.id) === "fuerza" && seriesDe(e.id).length);
  const caja = apartadoMarcas(cont, "fuerza", "Fuerza", ejs.length);
  if (!ejs.length) { caja.appendChild(nota("Cuando apuntes series de fuerza, aquí verás tu récord y tu 1RM estimado de cada ejercicio, separados por pierna, torso, brazos y core.")); return; }
  ["Pierna", "Torso", "Brazos", "Core", "Otros"].forEach(region => {
    const deRegion = ejs.filter(e => regionEjercicio(e.id) === region).map(e => ({ e, st: estadisticas(e.id) }))
      .sort((a, b) => (b.st.mejorRm ? rm(b.st.mejorRm) : 0) - (a.st.mejorRm ? rm(a.st.mejorRm) : 0) || a.e.nombre.localeCompare(b.e.nombre, "es"));
    if (!deRegion.length) return;
    const s = seccionMarcas(region);
    s.appendChild(tablaSimple(["Ejercicio", "Récord", "1RM est.", "Fecha"], deRegion.map(({ e, st }) => {
      const m = st.mejor || st.mejorReps;
      const sinPeso = m && !st.mejor ? (st.medida === "tiempo" ? fmtSegs(n0(m.tiempo)) : n0(m.reps) + (n0(m.reps) === 1 ? " rep" : " reps")) + (n0(m.peso) > 0 ? " · " + num(m.peso) + " kg" : "") + (m.por_lado ? " por lado" : "") : "";
      const c = !m && (st.condiciones || []).length ? st.condiciones[st.condiciones.length - 1] : null;   // v262: solo marcas por condición
      return { celdas: [e.nombre, m ? (st.mejor ? serieTexto(m) : sinPeso) : c ? c.valor + " (" + c.cond + ")" + (st.condiciones.length > 1 ? " · +" + (st.condiciones.length - 1) : "") : "—", st.mejorRm ? num(Math.round(rm(st.mejorRm))) + " kg" : "—", m ? fechaCorta(m.fecha) : c ? fechaCorta(c.s.fecha) : ""], alPulsar: () => abrirDetalle(e.id) };
    })));
    caja.appendChild(s);
  });
  caja.appendChild(nota("Toca un ejercicio para ver su gráfica e historial. La zona sale de las que trabaja el ejercicio (en su ficha)."));
}
// ---------- Registro de Bilbo (como la hoja de cálculo): un apartado en Marcas y una ventana por ejercicio ----------
function marcasBilbo(cont) {
  const ejs = [...new Set(vivos("ciclos").map(c => c.ejercicio_id))].filter(id => ejercicioVivo(id));
  if (!ejs.length) return;
  const caja = apartadoMarcas(cont, "bilbo", "Bilbo", ejs.length);
  const s = seccionMarcas("Tus ciclos");
  s.appendChild(tablaSimple(["Ejercicio", "Ciclo", "Próxima", "Récord 1RM"], ejs.map(id => {
    const cs = vivos("ciclos").filter(c => c.ejercicio_id === id), act = cicloActivo(id);
    const todas = cs.flatMap(sesionesBilbo), mr = todas.length ? Math.max(...todas.map(x => rmBilbo(x.peso, x.reps))) : 0;
    return { celdas: [nombreEj(id), act ? "Ciclo " + act.numero + " · " + sesionesBilbo(act).length + " ses." : cs.length + (cs.length === 1 ? " ciclo" : " ciclos"),
      act ? num(pesoBilbo(id)) + " kg × máx" : "—", mr ? num(Math.round(mr * 10) / 10) + " kg" : "—"], alPulsar: () => abrirRegistroBilbo(id) };
  })));
  caja.appendChild(s);
  caja.appendChild(nota("Toca un ejercicio para ver su registro completo: cada ciclo con sus sesiones, el trabajo, el 1RM estimado, los acumulados y los récords."));
}
function abrirRegistroBilbo(id) {
  $("bregTit").textContent = "Bilbo · " + nombreEj(id);
  const cuerpo = $("bregCuerpo");
  cuerpo.textContent = "";
  const ciclos = vivos("ciclos").filter(c => c.ejercicio_id === id).sort((a, b) => n0(a.numero) - n0(b.numero));
  const act = cicloActivo(id);
  if (act) {
    const p = document.createElement("p");
    p.className = "breg-res";
    p.textContent = "Ciclo " + act.numero + " en curso · próxima sesión: " + num(pesoBilbo(id)) + " kg × máx · empezó con 1RM " + num(act.rm_inicio) + " kg (" + num(act.peso_inicial) + " kg) · +" + num(act.incremento) + " kg por sesión · resetear al bajar a " + act.reps_reset + " reps";
    cuerpo.appendChild(p);
  }
  // Récord de 1RM de cada ciclo, para ver la progresión de un vistazo
  const porCiclo = ciclos.map(c => { const ss = sesionesBilbo(c); return { c, ss, mr: ss.length ? Math.max(...ss.map(x => rmBilbo(x.peso, x.reps))) : 0 }; });
  const graf = document.createElement("div");
  graf.className = "breg-graf";
  const evol = porCiclo.flatMap(x => x.ss.filter(y => y.fecha).map(y => ({ v: Math.round(rmBilbo(y.peso, y.reps) * 10) / 10, f: y.fecha })));
  if (evol.length >= 2) { const t = document.createElement("p"); t.className = "bc-t"; t.textContent = "1RM estimado por sesión"; graf.appendChild(t); const g = document.createElement("div"); g.innerHTML = grafica(evol, v => num(v) + " kg"); graf.appendChild(g); cuerpo.appendChild(graf); }
  const fila = document.createElement("div");
  fila.className = "breg-ciclos";
  porCiclo.forEach(({ c, ss, mr }) => {
    const col = document.createElement("section");
    col.className = "breg-ciclo" + (c === act ? " activo" : "");
    const h = document.createElement("h4");
    h.textContent = "Ciclo " + c.numero + (c === act ? " · en curso" : "");
    const sub = document.createElement("p");
    sub.className = "menu-det";
    sub.textContent = "1RM inicio " + num(c.rm_inicio) + " kg · +" + num(c.incremento) + " kg";
    col.append(h, sub);
    const t = document.createElement("table");
    t.className = "tabla-bilbo";
    t.innerHTML = "<thead><tr><th>Día</th><th>Fecha</th><th>Peso</th><th>Reps</th><th>Trabajo</th><th>1RM</th></tr></thead><tbody></tbody><tfoot></tfoot>";
    const tb = t.querySelector("tbody"), mt = ss.length ? Math.max(...ss.map(x => x.peso * x.reps)) : 0;
    const celdas = (vals, clases) => { const tr = document.createElement("tr"); vals.forEach((v, k) => { const td = document.createElement("td"); td.textContent = v; if (clases && clases[k]) td.className = clases[k]; tr.appendChild(td); }); return tr; };
    ss.forEach((x, i) => {
      const tr = x.peso * x.reps, e1 = rmBilbo(x.peso, x.reps);
      tb.appendChild(celdas([i + 1, x.fecha ? fechaCorta(x.fecha) : "—", num(x.peso), x.reps, num(tr), num(Math.round(e1 * 10) / 10)], [0, 0, 0, 0, tr === mt ? "es-pr" : "", e1 === mr ? "es-pr" : ""]));
    });
    // Como en la hoja: las próximas sesiones del ciclo en curso, con el peso que toca
    if (c === act) for (let k = 0; k < 4; k++) { const trp = celdas([ss.length + k + 1, "", num(n0(c.peso_inicial) + n0(c.incremento) * (ss.length + k)), "", "", ""]); trp.className = "breg-futura"; tb.appendChild(trp); }
    const reps = ss.reduce((a, x) => a + x.reps, 0), trabajo = ss.reduce((a, x) => a + x.peso * x.reps, 0);
    const tf = t.querySelector("tfoot");
    const pieFila = (et, vals) => { const tr = celdas([et].concat(vals)); tr.firstChild.colSpan = 3; return tr; };
    tf.appendChild(pieFila("Acumulado", [reps, num(trabajo), ""]));
    tf.appendChild(pieFila("Récords", ["", mt ? num(mt) : "—", mr ? num(Math.round(mr * 10) / 10) : "—"]));
    const sc = document.createElement("div");
    sc.className = "tabla-scroll";
    sc.appendChild(t);
    col.appendChild(sc);
    if (!ss.length) col.appendChild(nota("Aún sin sesiones."));
    fila.appendChild(col);
  });
  cuerpo.appendChild(fila);
  const pie = document.createElement("p");
  pie.className = "menu-det";
  pie.textContent = "Trabajo = peso × repeticiones. 1RM estimado = peso × reps × 0,03 + peso (la fórmula de tu hoja). Resaltados, los récords de cada ciclo; en gris, las próximas sesiones con el peso que toca.";
  cuerpo.appendChild(pie);
  const b = document.createElement("button");
  b.type = "button"; b.className = "nav-btn"; b.textContent = "Ver la ficha del ejercicio";
  b.addEventListener("click", () => { $("dlgBilboReg").close(); abrirDetalle(id); });
  cuerpo.appendChild(b);
  if (!$("dlgBilboReg").open) $("dlgBilboReg").showModal();
  const ult = fila.lastElementChild;
  if (ult) setTimeout(() => { fila.scrollLeft = fila.scrollWidth; }, 0);   // el ciclo más reciente a la vista
}
// MEJ-RIT-002: calculadora efímera, sin acceso de escritura al modelo ni preferencias.
function limpiarResultadoRitmos() {
  $("crResultado").textContent = "—"; $("crAviso").textContent = "Introduce los dos valores y pulsa Calcular.";
}
function configurarCalculadoraRitmos() {
  const op = $("crOperacion").value;
  $("crDistanciaCampo").hidden = op === "distancia";
  $("crTiempoCampo").hidden = op === "tiempo";
  $("crRitmoCampo").hidden = op === "ritmo";
  $("crResultadoEtiqueta").textContent = op === "ritmo" ? "Ritmo calculado (min/km)" : op === "tiempo" ? "Tiempo total calculado" : "Distancia calculada";
  ["crDistancia", "crTiempoH", "crTiempoMin", "crTiempoSeg", "crRitmoMin", "crRitmoSeg"].forEach(id => { $(id).value = ""; });
  limpiarResultadoRitmos();
}
function abrirCalculadoraRitmos() {
  $("crFormulario").reset(); configurarCalculadoraRitmos(); $("dlgRitmos").showModal(); $("crOperacion").focus();
}
$("crOperacion").addEventListener("change", configurarCalculadoraRitmos);
["crDistancia", "crTiempoH", "crTiempoMin", "crTiempoSeg", "crRitmoMin", "crRitmoSeg"].forEach(id => $(id).addEventListener("input", limpiarResultadoRitmos));
// Ritmo: dos casillas numéricas (min y seg); solo dígitos, segundos nunca > 59, sin horas ni decimales
function normalizarRitmoSeg(txt) {
  let d = txt.replace(/\D/g, "");
  if (d && d[0] > "5") d = "0" + d[0];
  return d.slice(0, 2);
}
$("crRitmoMin").addEventListener("input", () => {
  const m = $("crRitmoMin");
  m.value = m.value.replace(/\D/g, "").slice(0, 2);
  if (m.value.length === 2) $("crRitmoSeg").focus();
});
$("crRitmoSeg").addEventListener("input", () => { const s = $("crRitmoSeg"); s.value = normalizarRitmoSeg(s.value); });
$("crRitmoSeg").addEventListener("blur", () => { const s = $("crRitmoSeg"); if (s.value.length === 1) s.value = "0" + s.value; });
$("crRitmoMin").addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); $("crRitmoSeg").focus(); } });
$("crRitmoSeg").addEventListener("keydown", e => {
  if (e.key === "Backspace" && !e.isComposing && $("crRitmoSeg").value === "") { e.preventDefault(); const m = $("crRitmoMin"); m.focus(); m.setSelectionRange(m.value.length, m.value.length); }
});
["crRitmoMin", "crRitmoSeg"].forEach(id => $(id).addEventListener("paste", e => {
  e.preventDefault();
  const t = ((e.clipboardData && e.clipboardData.getData("text")) || "").trim(), m = $("crRitmoMin"), s = $("crRitmoSeg");
  let x;
  if ((x = t.match(/^(\d{1,2}):([0-5]\d)$/))) { m.value = x[1]; s.value = x[2]; }
  else if (/^\d{3,4}$/.test(t) && Number(t.slice(-2)) <= 59) { m.value = t.slice(0, -2); s.value = t.slice(-2); }
  else if (/^\d{1,2}$/.test(t)) {
    if (id === "crRitmoMin") m.value = t;
    else if (t.length === 2 && Number(t) > 59) { limpiarResultadoRitmos(); $("crAviso").textContent = "Segundos de 00 a 59."; return; }
    else s.value = normalizarRitmoSeg(t);
  }
  else { limpiarResultadoRitmos(); $("crAviso").textContent = "No se pudo pegar ese ritmo. Pega minutos y segundos como 4:30 o 430, con segundos de 00 a 59."; return; }
  limpiarResultadoRitmos();
}));
// Tiempo total: tres casillas numéricas (h, min y seg); min y seg de 00 a 59, sin decimales
const cajasTiempo = ["crTiempoH", "crTiempoMin", "crTiempoSeg"];
cajasTiempo.forEach((id, i) => {
  const el = $(id), ant = cajasTiempo[i - 1], sig = cajasTiempo[i + 1];
  el.addEventListener("input", () => {
    el.value = i === 0 ? el.value.replace(/\D/g, "").slice(0, 2) : normalizarRitmoSeg(el.value);
    if (sig && el.value.length === 2) $(sig).focus();
  });
  if (i > 0) el.addEventListener("blur", () => { if (el.value.length === 1) el.value = "0" + el.value; });
  el.addEventListener("keydown", e => {
    if (e.isComposing) return;
    if (e.key === "Enter" && sig) { e.preventDefault(); $(sig).focus(); }
    else if (e.key === "Backspace" && ant && el.value === "") { e.preventDefault(); const p = $(ant); p.focus(); p.setSelectionRange(p.value.length, p.value.length); }
  });
  el.addEventListener("paste", e => {
    e.preventDefault();
    const t = ((e.clipboardData && e.clipboardData.getData("text")) || "").trim(), c = cajasTiempo.map(k => $(k));
    let x, v;
    if ((x = t.match(/^(\d{1,2}):([0-5]\d):([0-5]\d)$/))) v = [x[1], x[2], x[3]];
    else if ((x = t.match(/^([0-5]?\d):([0-5]\d)$/))) v = ["", x[1], x[2]];
    else if (/^\d{3,6}$/.test(t) && Number(t.slice(-2)) <= 59 && (t.length < 4 || Number(t.slice(-4, -2)) <= 59)) v = [t.slice(0, -4), t.length > 2 ? t.slice(-4, -2) : "", t.slice(-2)];
    else if (/^\d{1,2}$/.test(t) && (i === 0 || t.length === 1 || Number(t) <= 59)) { v = c.map(k => k.value); v[i] = i === 0 ? t : normalizarRitmoSeg(t); }
    else { limpiarResultadoRitmos(); $("crAviso").textContent = "No se pudo pegar ese tiempo. Usa horas, minutos y segundos como 1:02:30, con minutos y segundos de 00 a 59."; return; }
    c.forEach((k, j) => { k.value = v[j]; });
    limpiarResultadoRitmos();
  });
});
$("crUnidad").addEventListener("change", limpiarResultadoRitmos);
$("dlgRitmos").addEventListener("close", () => { $("crFormulario").reset(); configurarCalculadoraRitmos(); });
$("crFormulario").addEventListener("submit", ev => {
  ev.preventDefault(); limpiarResultadoRitmos();
  const op = $("crOperacion").value, n = $("crDistancia").value.trim();
  const d = /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(n) ? Number(n.replace(",", ".")) * ($("crUnidad").value === "km" ? 1000 : 1) : NaN;
  const t = Number($("crTiempoH").value || 0) * 3600 + Number($("crTiempoMin").value || 0) * 60 + Number($("crTiempoSeg").value || 0), p = Number($("crRitmoMin").value || 0) * 60 + Number($("crRitmoSeg").value || 0);
  const valido = v => Number.isFinite(v) && v > 0 && v <= Number.MAX_SAFE_INTEGER;
  const error = (texto, id) => { $("crAviso").textContent = texto; $(id).focus(); };
  if (op !== "distancia" && !valido(d)) { error("Distancia: introduce un número positivo, sin escribir la unidad; elígela en m o km.", "crDistancia"); return; }
  if (op !== "tiempo" && !valido(t)) { error("Tiempo total no válido. Escribe horas, minutos y segundos, con minutos y segundos de 00 a 59; 0:00:00 no vale.", "crTiempoH"); return; }
  if (op !== "ritmo" && !valido(p)) { error("Ritmo no válido. Escribe solo minutos y segundos por km, con segundos de 00 a 59; 0:00 no vale.", "crRitmoMin"); return; }
  const valor = op === "ritmo" ? 1000 * t / d : op === "tiempo" ? p * d / 1000 : 1000 * t / p;
  if (!valido(valor)) { $("crAviso").textContent = "Los valores están fuera del rango calculable. Revisa las entradas."; return; }
  const nf = (v, digitos) => v.toLocaleString("es-ES", { maximumFractionDigits: digitos });
  $("crResultado").textContent = op === "distancia"
    ? valor < 0.001 ? "<0,001 m" : nf(valor / 1000, 6) + " km · " + nf(valor, 3) + " m"
    : (valor < 0.5 ? "<0:01" : fmtTiempo(valor)) + (op === "ritmo" ? " min/km" : "");
  $("crAviso").textContent = op === "distancia" ? "Distancia redondeada al milímetro. Resultado informativo, no se guarda ni se aplica." : "Presentación redondeada al segundo. Resultado informativo, no se guarda ni se aplica.";
});

function pintarMarcas() {
  const raiz = $("marcasCont");
  raiz.textContent = "";
  marcasPulso(raiz);
  marcasFuerza(raiz);
  marcasBilbo(raiz);
  const cont = apartadoMarcas(raiz, "carrera", "Carrera");
  const calculadora = document.createElement("button");
  calculadora.type = "button"; calculadora.id = "calculadoraRitmosAbrir"; calculadora.className = "nav-btn";
  calculadora.textContent = "Calculadora de ritmos";
  calculadora.addEventListener("click", abrirCalculadoraRitmos); cont.appendChild(calculadora);
  const { forma: f, carga } = rendimiento();
  const s1 = seccionMarcas("Forma en carrera");
  if (!f) s1.appendChild(nota("Apunta series o rodajes de carrera con metros y tiempo para estimar tu forma, tus marcas previstas y tus ritmos."));
  else {
    const caja = document.createElement("div");
    caja.className = "records";
    caja.appendChild(recuadro("VDOT estimado", num(Math.round(f.vdot * 10) / 10), "con " + f.sesiones + (f.sesiones === 1 ? " sesión reciente" : " sesiones recientes"), true));
    caja.appendChild(recuadro("Carga de la semana", num(Math.round(carga.actual * 10) / 10) + " km", "media de 4 semanas: " + num(Math.round(carga.media * 10) / 10) + " km" + (carga.ajuste ? " · objetivos un 2 % más suaves" : "")));
    s1.appendChild(caja);
    s1.appendChild(nota("Se calcula con cada entrenamiento completo (todas sus series, volumen, recuperaciones y cómo evolucionó el ritmo), nunca con una serie suelta, y combina tus mejores sesiones recientes; lo reciente pesa más. La principal, el " + fechaCorta(f.fecha) + ": " +
      f.reps + (f.reps === 1 ? " serie, " : " series, ") + fmtDist(f.metros) + " en " + fmtTiempo(f.seg) + (f.recMedia ? ", recuperación media " + fmtTiempo(f.recMedia) : "") + (f.reps >= 3 ? (f.caida > 0.02 ? ", el ritmo cayó al final" : ", ritmo mantenido") : "") + "."));
    if (f.factores) { const pq = nota("Por qué: " + f.factores.join(" · ") + "."); pq.classList.add("por-que"); s1.appendChild(pq); }
    const marcas = marcasDe("carrera");
    const ref = marcas.filter(m => m.d >= 1000).sort((x, y) => vdotDe(y.d, y.t) - vdotDe(x.d, x.t))[0];
    const s2 = seccionMarcas("Marcas previstas");
    // Predicción según tu forma (VDOT) y por Riegel desde tu mejor marca, con su ritmo; al lado, tu marca real si la tienes
    s2.appendChild(tablaSimple(["Distancia", "Según VDOT", "Ritmo", ref ? "Riegel (desde " + nombreDist(ref.d) + ")" : "Riegel", "Real"],
      [250, 1000, 2000, 5000, 10000, 21097, 42195].map(d => {
        const t = tiempoPrevisto(f.vdot, d), real = marcas.find(m => m.d === d);
        return { celdas: [nombreDist(d), fmtTiempo(t), fmtTiempo(t / d * 1000) + "/km", ref ? fmtTiempo(ref.t * Math.pow(d / ref.d, 1.06)) : "—", real ? fmtMarca(real.t) + (real.exacta ? "" : " *") : "—"] };
      })));
    s2.appendChild(nota("«Real»: tu mejor marca en esa distancia (* sacada de una serie algo más larga, a su ritmo medio). La predicción de 250 m es muy orientativa: VDOT y Riegel son menos fiables en distancias cortas de velocidad; un tiempo medido en pista es más representativo."));
    const s3 = seccionMarcas("Ritmos de entrenamiento");
    s3.appendChild(tablaSimple(["Zona", "Por km", "Por 400 m"], ZONAS.map(([n, fr]) => { const r = ritmoZona(f.vdot, fr) * (1 + carga.ajuste); return { celdas: [n, fmtTiempo(r), fmtTiempo(r * 0.4)] }; })));
    s3.appendChild(nota("Cada serie de carrera planificada muestra su objetivo calculado con todo el entrenamiento de ese día (series, superseries, volumen y recuperaciones) y se ajusta según cómo te van saliendo."));
    cont.append(s1, seccionCarreras(), s2, s3);
  }
  if (!f) cont.append(s1, seccionCarreras());

  const piscina = apartadoMarcas(raiz, "natacion", "Piscina", marcasDe("natacion").length);
  if (!marcasDe("natacion").length) piscina.appendChild(nota("Cuando apuntes series de natación con metros y tiempo, aquí verás tus mejores marcas en 50, 100, 200, 400, 800 y 1500 m y su evolución."));
  [["carrera", "Mejores marcas de carrera", 1000, "/km", cont], ["natacion", "Mejores marcas en piscina", 100, "/100 m", piscina]].forEach(([tipo, titulo, por, suf, destino]) => {
    const marcas = marcasDe(tipo);
    if (!marcas.length && tipo !== "carrera") return;
    const s = seccionMarcas(titulo);
    if (tipo === "carrera") {
      const b = document.createElement("button");
      b.type = "button"; b.className = "nav-btn"; b.textContent = "+ Marca";
      b.title = "Añadir una marca sin que sea una carrera (un 2 km, un 100 m…)";
      b.addEventListener("click", () => abrirMarcaManual());
      const fila = document.createElement("div");
      fila.className = "sec-cab";
      s.querySelector("h3").before(fila);
      fila.append(s.querySelector("h3"), b);
      const mm = marcasManuales().sort((a, b2) => b2.fecha.localeCompare(a.fecha));
      if (!marcas.length) { s.appendChild(nota("Apunta series con metros y tiempo, tus carreras o una marca suelta con «+ Marca» (un 2 km, un 100 m…) y aquí verás tus mejores marcas.")); destino.appendChild(s); return; }
      if (mm.length) setTimeout(() => {
        const t = document.createElement("p"); t.className = "bc-t"; t.textContent = "Marcas añadidas a mano";
        s.appendChild(t);
        s.appendChild(tablaSimple(["Distancia", "Tiempo", "Fecha", "Nota"], mm.map(c => ({ celdas: [nombreDist(n0(c.distancia)), fmtMarca(n0(c.tiempo)), fechaCorta(c.fecha), c.notas || "—"], alPulsar: () => abrirMarcaManual(c) }))));
      }, 0);
    }
    const sel = marcas.find(m => tipo + m.d === distGrafica) || marcas.slice().sort((x, y) => y.evol.length - x.evol.length)[0];
    s.appendChild(tablaSimple(["Distancia", "Tiempo", "Ritmo", "Fecha"], marcas.map(m => ({
      celdas: [nombreDist(m.d) + (m.exacta ? "" : " *"), fmtMarca(m.t), fmtTiempo(m.t / m.d * por) + suf, fechaCorta(m.fecha)],
      activa: m === sel, alPulsar: () => { distGrafica = tipo + m.d; pintarMarcas(); }
    }))));
    if (marcas.some(m => !m.exacta)) s.appendChild(nota("* Sacada de una serie algo más larga, a su ritmo medio."));
    const tit = document.createElement("p");
    tit.className = "bc-t";
    tit.textContent = "Evolución · " + nombreDist(sel.d);
    const g = document.createElement("div");
    g.innerHTML = grafica(sel.evol, v => fmtMarca(v));
    s.append(tit, g, nota("Toca otra distancia para ver su evolución. En esta gráfica, más abajo es más rápido."));
    destino.appendChild(s);
  });
}

// ---------- Plan: plantillas, mesociclos y usuarios ----------
function tarjeta(titulo, lineas, alPulsar) {
  const t = document.createElement("button");
  t.type = "button";
  t.className = "tarjeta";
  t.innerHTML = '<span class="t-nombre"></span>';
  t.querySelector(".t-nombre").textContent = titulo;
  lineas.filter(Boolean).forEach((l, i) => { const s = document.createElement("span"); s.className = i ? "t-ultima" : "t-mejor"; s.textContent = l; t.appendChild(s); });
  t.addEventListener("click", alPulsar);
  return t;
}
function rangoMeso(m) {
  const ini = deIso(m.inicio), fin = sumarDias(ini, n0(m.semanas) * 7 - 1);
  return fmt(ini) + " – " + fechaCorta(iso(fin)) + " · " + n0(m.semanas) + (n0(m.semanas) === 1 ? " semana" : " semanas");
}
function resumenDiasMeso(m) {
  const d = m.dias || {};
  if (semanasPropias(m)) return "Plan distinto cada semana (" + semanasPropias(m) + " semanas preparadas)";
  return NOMBRES.map((n, i) => (d[i] || []).length ? n.slice(0, 3) + ": " + d[i].map(pid => (db.plantillas[pid] || {}).nombre || "?").join(" + ") : "").filter(Boolean).join(" · ") || "Sin plantillas asignadas";
}
function pintarPlan() {
  pintarInfoFc();   // la FC máxima cambia al importar o sincronizar: se recalcula cada vez que se abre Plan
  const lp = $("listaPlantillas");
  lp.textContent = "";
  const todas = vivos("plantillas").sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  // Buscador: por nombre o por los ejercicios que contiene, sin tildes ni mayúsculas
  const q = norm($("buscarPlantilla").value);
  const ps = q ? todas.filter(p => norm(p.nombre).includes(q) || norm(nombresItems(p.items || [])).includes(q)) : todas;
  contadorSec("plantillas", q ? ps.length + " de " + todas.length : todas.length);
  if (!todas.length) lp.innerHTML = '<p class="vacio-lista">Monta un entrenamiento en un día de la semana (por ejemplo, Pierna) y en su menú ⋯ elige «Guardar ejercicios como plantilla».</p>';
  else if (!ps.length) { const v = document.createElement("p"); v.className = "vacio-lista"; v.textContent = "Ninguna plantilla tiene «" + $("buscarPlantilla").value.trim() + "» en su nombre ni en sus ejercicios."; lp.appendChild(v); }
  ps.forEach(p => {
    const t = tarjeta(p.nombre, [resumenItems(p.items || []) + (esPlantillaCalentamiento(p) ? " · calentamiento" : ""), nombresItems(p.items || [])], () => { if (pulsacionLarga) { pulsacionLarga = false; return; } if (selPlant) marcarPlant(p.id); else menuPlantilla(p); });
    if (selPlant) { t.classList.add("seleccionable"); t.setAttribute("aria-pressed", String(selPlant.has(p.id))); }
    mantenerPulsado(t, () => { if (!selPlant) { selPlant = new Set(); } selPlant.add(p.id); pintarPlan(); });
    lp.appendChild(t);
  });
  pintarSeleccion(ps);

  if (selPlant && selMeso) selMeso = null;   // v263: solo una selección a la vez
  const lm = $("listaMesos");
  lm.textContent = "";
  const hoy = iso(new Date());
  const ms = vivos("mesociclos").sort((a, b) => (b.inicio || "").localeCompare(a.inicio || ""));
  contadorSec("mesociclos", ms.length);
  contadorSec("rutinas", RUTINAS_TIPO.length);
  { const pend = esAdminAprobado() ? usuarios.filter(u => !u.aprobado).length : 0; contadorSec("usuarios", !esAdminAprobado() ? "" : pend ? pend + " pendientes" : usuarios.length); }
  if (!ms.length) lm.innerHTML = '<p class="vacio-lista">Un mesociclo reparte tus plantillas por los días de la semana durante varias semanas, con progresión de peso si quieres.</p>';
  ms.forEach(m => {
    const actual = m.inicio && hoy >= m.inicio && hoy < iso(sumarDias(deIso(m.inicio), n0(m.semanas) * 7));
    const semana = actual ? Math.floor((lunesDe(new Date()) - lunesDe(deIso(m.inicio))) / (7 * 864e5)) + 1 : 0;
    lm.appendChild(tarjeta(m.nombre, [rangoMeso(m) + (actual ? " · ahora en la semana " + semana : "") + (actual && esDescarga(m, semana - 1) ? " (descarga)" : ""),
      resumenDiasMeso(m) + (n0(m.progresion) ? " · +" + num(m.progresion) + " kg/semana" : "") + (textoDescarga(m) ? " · " + textoDescarga(m) : "")],
      () => { if (pulsacionLarga) { pulsacionLarga = false; return; } if (selMeso) marcarMeso(m.id); else abrirMeso(m.id); }));
    const t = lm.lastElementChild;
    if (selMeso) { t.classList.add("seleccionable"); t.setAttribute("aria-pressed", String(selMeso.has(m.id))); }
    mantenerPulsado(t, () => { if (!selMeso) { selMeso = new Set(); selPlant = null; } selMeso.add(m.id); pintarPlan(); });
  });
  pintarSeleccionMesos(ms);

  pintarSugerencias();
  pintarMolestias();
  actualizarVisibilidadUsuarios();   // la visibilidad de «Usuarios» se decide solo ahí (y la repite aplicarGrupoPlan al final)
  if (esAdminAprobado()) {
    const lu = $("listaUsuarios");
    lu.textContent = "";
    if (!usuarios.length) lu.innerHTML = '<p class="vacio-lista">Cargando usuarios… (necesitas conexión)</p>';
    const semana = Date.now() - 7 * 864e5;
    usuarios.slice().sort((a, b) => (b.ultimo_acceso || "").localeCompare(a.ultimo_acceso || "")).forEach(u => {
      const fila = document.createElement("div");
      fila.className = "usuario";
      fila.innerHTML = '<span class="u-info"><span class="u-email"></span><span class="u-fecha"></span></span><span class="u-estado"></span>';
      fila.querySelector(".u-email").textContent = u.email || "(sin email)";
      fila.querySelector(".u-fecha").textContent = "Registrado el " + fechaCorta(iso(new Date(u.creado))) + (u.es_admin ? " · administrador" : "");
      // Solo datos de acceso: cuándo usó la app y desde dónde (nunca qué entrena)
      const acc = document.createElement("span");
      acc.className = "u-acceso";
      // Última conexión (cuándo abrió o usó la app) y, aparte y más pequeño, cuándo metió la contraseña por última vez
      const verU = u.ultima_version || "", nInterna = +((verU.match(/\(v(\d+)\)/) || verU.match(/^v(\d+)$/) || [])[1] || 0);
      const vieja = nInterna && nInterna < +VERSION_APP.split(" ")[0].slice(1) - 5;
      acc.innerHTML = '<b class="u-con"></b><span class="u-disp"></span><span class="u-vieja" hidden></span><span class="u-login"></span>';
      acc.querySelector(".u-con").textContent = "Última conexión: " + fechaHora(u.ultimo_acceso);
      acc.querySelector(".u-disp").textContent = (u.ultimo_dispositivo ? " · " + u.ultimo_dispositivo : "") + (verU ? " · " + verU : "");
      if (vieja) { const v = acc.querySelector(".u-vieja"); v.hidden = false; v.textContent = "⚠ Versión antigua (reiniciar el navegador o cerrar y abrir la aplicación)"; }
      acc.querySelector(".u-login").textContent = "Entró con su contraseña por última vez: " + fechaHora(iniciosSesion[u.user_id]);
      fila.querySelector(".u-info").appendChild(acc);
      if (u.ultimo_acceso && Date.parse(u.ultimo_acceso) > semana) { const b = document.createElement("span"); b.className = "u-activo"; b.textContent = "activo esta semana"; fila.querySelector(".u-email").appendChild(b); }
      const est = fila.querySelector(".u-estado");
      if (u.user_id === sesion.user_id) est.textContent = "Tú";
      else {
        const b = document.createElement("button");
        b.type = "button";
        b.className = u.aprobado ? "nav-btn" : "anadir";
        b.textContent = u.aprobado ? "Quitar acceso" : "Aprobar";
        b.addEventListener("click", () => cambiarPerfil(u.user_id, { aprobado: !u.aprobado }, !u.aprobado ? "Usuario aprobado" : "Acceso retirado"));
        if (!u.aprobado) { const p = document.createElement("span"); p.className = "pr"; p.textContent = "PENDIENTE"; est.appendChild(p); }
        est.appendChild(b);
        if (u.aprobado) {
          const l = document.createElement("label");
          l.className = "permiso";
          l.innerHTML = '<input type="checkbox"> Puede editar el catálogo común';
          const c = l.querySelector("input");
          c.checked = !!u.edita_catalogo;
          c.addEventListener("change", () => cambiarPerfil(u.user_id, { edita_catalogo: c.checked }, c.checked ? "Ahora puede editar el catálogo" : "Ya no puede editar el catálogo"));
          fila.appendChild(l);
        }
      }
      lu.appendChild(fila);
    });
  }
  aplicarGrupoPlan();
}
// Los selectores generales parten del calendario real; no mutan la semana navegada ni dias[].id.
const fechasGenerales = () => Array.from({ length: 7 }, (_, i) => ({ i, id: iso(sumarDias(lunesDe(new Date()), i)) }));
// v379: dónde se usa una plantilla. Mientras las listas y los mesociclos apunten a plantillas (MEJ-LISTAS-002 pendiente), eliminarla quita sus entradas
// de las listas y la deja como «?» en los mesociclos; los entrenos ya puestos en días NO cambian (son copias). Se avisa antes y se puede deshacer.
function usosPlantillas(ids) {
  const set = new Set(ids), listas = [], mesos = [];
  vivos("listas").forEach(l => { const n = (l.items || []).filter(x => typeof x === "string" && set.has(x)).length; if (n) listas.push("«" + l.nombre + "»" + (n > 1 ? " (" + n + " veces)" : "")); });   // v380/v330: «(n veces)» fuera de las comillas
  const pids = v => typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(pids) : v && typeof v === "object" ? Object.values(v).flatMap(pids) : [];
  vivos("mesociclos").forEach(m => { if (pids(m.dias).some(x => set.has(x))) mesos.push(m.nombre); });
  return { listas, mesos };
}
function textoUsosPlantillas(ids) {
  const u = usosPlantillas(ids), partes = [];
  if (u.listas.length) partes.push("Desaparecerá de " + (u.listas.length === 1 ? "la lista " + u.listas[0] : "las listas: " + u.listas.join(", ")) + ".");
  if (u.mesos.length) partes.push("Saldrá como «?» en " + (u.mesos.length === 1 ? "el mesociclo «" + u.mesos[0] + "»" : "los mesociclos: " + u.mesos.map(x => "«" + x + "»").join(", ")) + ".");
  partes.push("Los entrenos que ya pusiste en días no cambian.");
  return partes.join(" ");
}
function menuPlantilla(p) {
  abrirMenu(p.nombre, (esPlantillaCalentamiento(p) ? "Calentamiento · " : "") + resumenItems(p.items || []) + ": " + nombresItems(p.items || []), [
    { texto: "Añadir a un día de esta semana…", accion: () => {
      // v291: fechas propias desde el calendario real, también al entrar antes de visitar Semana; no se modifica dias[].id.
      const fechas = fechasGenerales();
      // v278/v291: «Elegir otra fecha…» además de los siete días de la semana actual del calendario.
      abrirMenu("¿A qué día?", p.nombre, [{ texto: "📅 Elegir otra fecha…", accion: () => abrirFechaPlantillas([p]) }].concat(fechas.map(d => ({ texto: NOMBRES[d.i] + " " + fmt(deIso(d.id)), accion: () => abrirFechaPlantillas([p], d.id) }))));
    } },
    { texto: "Compartir con un amigo…", accion: () => compartir(p.nombre, p.items || []) },
    { texto: "Cambiar nombre…", accion: async () => { const n = await pedirNombre("Nombre de la plantilla", p.nombre); if (!n) return;
      // v285: en cada lista donde está esta plantilla no puede haber otra entrada con el mismo nombre; si lo hay, se usa el siguiente sufijo libre y se avisa
      const usados = []; vivos("listas").forEach(l => { const rec = recorrerLista(l); if (rec.some(x => x.p.id === p.id)) rec.forEach(x => { if (x.p.id !== p.id) usados.push(x.p.nombre); }); });
      const final = nombreLibreEn(n, usados);
      cambiar("plantillas", { ...p, nombre: final }); pintarPlan();
      if (final !== n) avisoDeshacer("«" + n + "» ya existe en una lista de esta plantilla: se ha guardado como «" + final + "»", null); } },
    // v379: la confirmación (la de siempre de las opciones de peligro) dice ahora dónde se usa, y se puede deshacer (antes: «No se puede deshacer.», sin decir dónde)
    { texto: "Eliminar plantilla", peligro: true, confirmar: "Pulsa otra vez: " + textoUsosPlantillas([p.id]).replace(/\.$/, ""), accion: () => {
      const antes = db.plantillas[p.id]; if (!antes || antes.borrado) return;
      cambiar("plantillas", { ...antes, borrado: true }); persistir(); pintarPlan(); pintarListas();
      avisoDeshacer("Plantilla «" + p.nombre + "» eliminada", [["plantillas", { ...antes }]]);
    } }
  ]);
}
async function cambiarPerfil(uid, cambios, aviso) {
  if (!esAdminAprobado()) return;   // refuerzo en cliente; la autorización real sigue siendo la RLS del servidor
  try {
    const r = await api("/rest/v1/perfiles?user_id=eq." + encodeURIComponent(uid), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(cambios) });
    if (!r.ok) throw new Error();
    await cargarPerfil();
    setEstado(aviso);
  } catch { setEstado("No se ha podido cambiar. Revisa la conexión.", true); }
  pintarPlan();
}
function avisoUsuarios() {
  const n = esAdminAprobado() ? usuarios.filter(u => !u.aprobado).length : 0;
  $("tabPlan").querySelector("span").textContent = n ? "Ajustes · " + n : "Ajustes";
  $("tabPlan").classList.toggle("con-aviso", n > 0);
}

// Editor de mesociclo
let mesoEdit = null, mesoImportacion = null;
function abrirMeso(id, importacion = null) {
  terminarModoOrden();
  mesoImportacion = importacion;
  const m = id ? db.mesociclos[id] : null;
  mesoEdit = m ? { ...m, dias: JSON.parse(JSON.stringify(m.dias || {})) }
               : { id: nuevoId(), nombre: "", inicio: iso(lunesDe(new Date())), semanas: 4, dias: {}, progresion: 0, descarga: {}, notas: "", borrado: false, nuevo: true };
  if (importacion) mesoEdit = JSON.parse(JSON.stringify(importacion.borrador));
  $("mesoALista").hidden = !!importacion;
  $("mesoVolverImportacion").hidden = !importacion;
  const desc = mesoEdit.descarga || {};
  $("mesoDescUltima").checked = !!desc.ultima;
  $("mesoDescCada").value = n0(desc.cada) >= 2 ? desc.cada : "";
  $("mesoDescPct").value = n0(desc.pct) > 0 ? desc.pct : "";
  $("mesoDescModo").value = desc.modo === "series" ? "series" : "carga";
  $("mesoNombre").value = mesoEdit.nombre;
  $("mesoInicio").value = mesoEdit.inicio;
  $("mesoSemanas").value = mesoEdit.semanas;
  $("mesoProg").value = n0(mesoEdit.progresion) ? num(mesoEdit.progresion) : "";
  $("mesoNotas").value = mesoEdit.notas || "";
  $("mesoBorrar").hidden = !!mesoEdit.nuevo;
  $("mesoQuitar").hidden = !!mesoEdit.nuevo;
  $("mesoCompartir").hidden = !!mesoEdit.nuevo;
  $("mesoBorrar").classList.remove("confirmar"); $("mesoBorrar").textContent = "Eliminar mesociclo";
  $("mesoAviso").textContent = "";
  pintarDiasMeso();
  $("dlgMeso").showModal();
}
function pintarDiasMeso() {
  const cont = $("mesoDias");
  cont.textContent = "";
  const propias = semanasPropias(mesoEdit);
  if (propias && !mesoImportacion) {
    cont.appendChild(nota("Este mesociclo viene de un plan que cambia cada semana: cada semana usa sus propias plantillas (las que empiezan por «S1 ·», «S2 ·»…)."));
    return;
  }
  const importadas = mesoImportacion?.plantillas || {};
  const plantilla = pid => importadas[pid] || db.plantillas[pid];
  if (mesoImportacion) cont.appendChild(nota("Borrador sin guardar. Revisa la fecha, las semanas y los días. Pulsa + para asignar las sesiones importadas. Guardar conserva el plan; Guardar y rellenar calendario añade sus sesiones para editarlas allí."));
  const semanas = propias ? Object.keys(mesoEdit.dias).filter(k => /^s\d+$/.test(k)).sort((a,b) => +a.slice(1) - +b.slice(1)) : [null];
  semanas.forEach(clave => {
    const dias = clave ? mesoEdit.dias[clave] : mesoEdit.dias;
    if (clave) { const h = document.createElement("h4"); h.textContent = "Semana " + clave.slice(1); cont.appendChild(h); }
    const disponibles = Object.values(importadas).filter(p => !clave || p.semana === +clave.slice(1) - 1);
    const asignadas = new Set(Object.values(dias).flat());
    const faltan = disponibles.filter(p => !asignadas.has(p.id));
    if (faltan.length) cont.appendChild(nota("Por asignar: " + faltan.map(p => p.nombre).join(" · ")));
    NOMBRES.forEach((n, i) => {
      const fila = document.createElement("div"); fila.className = "meso-dia";
      fila.innerHTML = '<span class="md-n"></span><span class="md-chips"></span><button type="button" class="nav-btn md-mas">+</button>';
      fila.querySelector(".md-n").textContent = n;
      const chips = fila.querySelector(".md-chips");
      (dias[i] || []).forEach((pid, k) => {
        const c = document.createElement("button"); c.type = "button"; c.className = "chip";
        c.textContent = (plantilla(pid)?.nombre || "Plantilla borrada") + " ✕";
        c.setAttribute("aria-label", "Quitar " + c.textContent.slice(0, -2) + " del " + n);
        c.addEventListener("click", () => { dias[i].splice(k, 1); pintarDiasMeso(); }); chips.appendChild(c);
      });
      if (!(dias[i] || []).length) { const v = document.createElement("span"); v.className = "md-vacio"; v.textContent = "Descanso"; chips.appendChild(v); }
      const mas = fila.querySelector(".md-mas"); mas.setAttribute("aria-label", "Añadir plantilla al " + n);
      mas.addEventListener("click", () => {
        const ps = [...disponibles, ...vivos("plantillas").sort((a,b) => a.nombre.localeCompare(b.nombre, "es"))];
        if (!ps.length) { $("mesoAviso").textContent = "Primero crea alguna plantilla desde un día de la semana (menú ⋯ → Guardar ejercicios como plantilla)."; return; }
        const lista = document.createElement("div"); lista.className = "md-lista";
        ps.forEach(p => {
          const o = document.createElement("button"); o.type = "button"; o.className = "chip chip-op"; o.textContent = p.nombre;
          o.disabled = (dias[i] || []).includes(p.id);
          o.addEventListener("click", () => { (dias[i] = dias[i] || []).push(p.id); pintarDiasMeso(); }); lista.appendChild(o);
        });
        fila.after(lista); mas.disabled = true;
      });
      cont.appendChild(fila);
      (dias[i] || []).forEach(pid => {
        const p = plantilla(pid); if (!p) return;
        if (!importadas[pid]) { cont.appendChild(desplegableItems(n + " · " + p.nombre, p.items || [])); return; }
        const d = document.createElement("details"), s = document.createElement("summary");
        s.textContent = n + " · " + p.nombre; d.append(s, listaItems(p.items)); cont.appendChild(d);
      });
    });
  });
}
function leerMeso() {
  const nombre = $("mesoNombre").value.trim(), inicio = $("mesoInicio").value, semanas = parseInt($("mesoSemanas").value, 10);
  const progresion = parseFloat(($("mesoProg").value || "0").replace(",", "."));
  if (!nombre) { $("mesoAviso").textContent = "Ponle un nombre (por ejemplo, Fuerza · bloque 1)."; $("mesoNombre").focus(); return null; }
  if (!fechaSerieValida(inicio)) { $("mesoAviso").textContent = "Elige una fecha de inicio válida."; return null; }
  if (!(semanas >= 1 && semanas <= 26)) { $("mesoAviso").textContent = "El número de semanas debe estar entre 1 y 26."; return null; }
  if (isNaN(progresion)) { $("mesoAviso").textContent = "La progresión debe ser un número de kg (puede ser 0)."; return null; }
  const cada = parseInt($("mesoDescCada").value, 10) || 0, pct = parseFloat(($("mesoDescPct").value || "30").replace(",", "."));
  if (cada === 1 || cada < 0) { $("mesoAviso").textContent = "La descarga «cada N semanas» debe ser 2 o más (o déjalo vacío)."; return null; }
  if (!(pct > 0 && pct < 100)) { $("mesoAviso").textContent = "La reducción de la descarga debe estar entre 1 y 99 %."; return null; }
  const descarga = $("mesoDescUltima").checked || cada ? { ultima: $("mesoDescUltima").checked, cada, pct, modo: $("mesoDescModo").value } : {};
  if (mesoImportacion) {
    const propias = semanasPropias(mesoEdit);
    if (propias && semanas !== propias) { $("mesoAviso").textContent = "El documento contiene " + propias + " semanas distintas. Conserva esa duración para no omitir ni dejar vacías semanas."; return null; }
    const mapas = propias ? Object.values(mesoEdit.dias) : [mesoEdit.dias];
    const asignadas = new Set(mapas.flatMap(d => Object.values(d).flat()));
    if (Object.keys(mesoImportacion.plantillas).some(id => !asignadas.has(id))) {
      $("mesoAviso").textContent = "Asigna un día a cada sesión importada con el botón + antes de guardar. No se ha guardado ningún cambio."; return null;
    }
  }
  const m = { ...mesoEdit, nombre, inicio: iso(lunesDe(deIso(inicio))), semanas, progresion, descarga, notas: $("mesoNotas").value };
  delete m.nuevo;
  return m;
}
function quitarMesoDelCalendario(mesoId) {
  let n = 0;
  seriesVivas().filter(s => s.meso_id === mesoId && !hecha(s)).forEach(s => { cambiar("series", { ...s, borrado: true }, true); n++; });
  return n;
}
// Rellena el calendario: cada semana, cada día con sus plantillas; la progresión suma kg cada semana
// y las semanas de descarga bajan la carga o el número de series
// Sin duplicar nunca: cada sesión del plan (semana, plantilla) que ya esté en el calendario —en su día o movida a
// otro, hecha o pendiente— se respeta; solo se crean las que faltan. «rehacer» quita antes lo pendiente
function aplicarMeso(m, rehacer) {
  if (rehacer) quitarMesoDelCalendario(m.id);
  const lunes = deIso(m.inicio);
  const ya = seriesVivas().filter(s => s.meso_id === m.id);
  const semanaDe = f => Math.floor((deIso(f) - lunes) / (7 * 864e5));
  // Huecos del plan por plantilla y semana, y sesiones que ya hay (una por día y entreno)
  const huecos = {}, hay = {};
  for (let w = 0; w < m.semanas; w++) {
    const diasSemana = (m.dias || {})["s" + (w + 1)] || m.dias || {};
    for (let d = 0; d < 7; d++) (diasSemana[d] || []).forEach(pid => { const p = db.plantillas[pid]; if (p && !p.borrado) (huecos[pid + "|" + w] = huecos[pid + "|" + w] || []).push(d); });
  }
  const pidDe = nombre => Object.keys(db.plantillas).find(id => !db.plantillas[id].borrado && db.plantillas[id].nombre === nombre);
  new Set(ya.map(s => s.fecha + "|" + (s.grupo || ""))).forEach(k => {
    const [f, g] = [k.slice(0, 10), k.slice(11)], pid = pidDe(g), w = semanaDe(f);
    if (pid) (hay[pid] = hay[pid] || []).push({ w, d: (deIso(f).getDay() + 6) % 7 });
  });
  let total = 0;
  // v276 (INC-SEM-003, orden): las sesiones se recogen primero y se añaden en el orden previsto del plan (semana, día y orden en que las plantillas están asignadas a ese día);
  // antes se añadían por plantilla en el orden interno de la base de datos, y varias plantillas del mismo día salían en otro orden
  const tareas = [];
  Object.keys(db.plantillas).forEach(pid => {
    const p = db.plantillas[pid];
    if (p.borrado) return;
    const sesiones = (hay[pid] || []).slice();
    // Primero las que siguen en su semana; las movidas a otra semana cubren los huecos que falten
    const faltan = [];
    for (let w = 0; w < m.semanas; w++) {
      const dias = huecos[pid + "|" + w] || [];
      let enSemana = sesiones.filter(x => x.w === w);
      enSemana.slice(0, dias.length).forEach(x => sesiones.splice(sesiones.indexOf(x), 1));
      const libres = dias.filter(d => !enSemana.some(x => x.d === d));
      for (let k = 0; k < dias.length - Math.min(dias.length, enSemana.length); k++) faltan.push({ w, d: libres[k] !== undefined ? libres[k] : dias[k] });
    }
    faltan.slice(sesiones.length).forEach(({ w, d }) => {
      const lista = (((m.dias || {})["s" + (w + 1)] || m.dias || {})[d] || []);
      tareas.push({ w, d, pos: Math.max(0, lista.indexOf(pid)), p });
    });
  });
  tareas.sort((a, b) => a.w - b.w || a.d - b.d || a.pos - b.pos).forEach(({ w, d, p }) => {
    const items = esDescarga(m, w) ? descargarItems(p.items || [], m.descarga, w * n0(m.progresion)) : p.items || [];
    // Cada sesión nueva empieza después de todo lo existente: no empatar posiciones aunque Date.now() coincida.
    const fecha = iso(sumarDias(lunes, w * 7 + d));
    const inicio = Math.max(Date.now(), seriesDelDia(fecha).reduce((max, s) => Math.max(max, n0(s.orden)), 0) + 1);
    pegarItems(fecha, items, p.nombre, m.id, esDescarga(m, w) ? 0 : w * n0(m.progresion), inicio);
    total += contarSeries(items);
  });
  return total;
}
$("mesoGuardar").addEventListener("click", () => {
  const m = leerMeso(); if (!m || !guardarPlantillasImportadas(m)) return;
  cambiar("mesociclos", m);
  $("dlgMeso").close(); pintarPlan();
});
$("mesoAplicar").addEventListener("click", () => {
  const m = leerMeso(); if (!m) return;
  const fin = iso(sumarDias(deIso(m.inicio), n0(m.semanas) * 7));
  const ya = seriesVivas().filter(s => s.meso_id === m.id);
  const otros = vivos("mesociclos").filter(o => o.id !== m.id && o.inicio && o.inicio < fin && iso(sumarDias(deIso(o.inicio), n0(o.semanas) * 7)) > m.inicio && seriesVivas().some(s => s.meso_id === o.id && s.fecha >= m.inicio && s.fecha < fin));
  const importacionActiva = mesoImportacion;
  const aplicar = rehacer => {
    if (mesoImportacion !== importacionActiva || (importacionActiva && !$("dlgMeso").open)) return;
    if (!guardarPlantillasImportadas(m)) return;
    const antes = new Map(seriesVivas().filter(s => s.meso_id === m.id).map(s => [s.id, { ...s }]));
    cambiar("mesociclos", m, true);
    const n = aplicarMeso(m, rehacer);
    persistir();
    $("dlgMeso").close();
    // Deshacer: vuelve lo que había (lo pendiente quitado) y quita lo nuevo
    const ahora = seriesVivas().filter(s => s.meso_id === m.id);
    const deshacer = [...antes.values()].filter(s => !db.series[s.id] || db.series[s.id].borrado).map(s => ["series", s])
      .concat(ahora.filter(s => !antes.has(s.id)).map(s => ["series", { ...s, borrado: true }]));
    desplazamiento = Math.round((lunesDe(deIso(m.inicio)) - lunesDe(new Date())) / (7 * 864e5));
    verPestana("semana");
    avisoDeshacer(n ? "Mesociclo en el calendario: " + n + " series nuevas" : "No faltaba ninguna sesión: el calendario ya estaba completo", deshacer.length ? deshacer : null);
  };
  const conSolape = rehacer => !otros.length ? aplicar(rehacer) : abrirMenu("Se cruza con otro mesociclo", "En esas fechas ya tienes «" + otros.map(o => o.nombre).join("», «") + "» en el calendario. Si sigues, los dos quedarán juntos esos días.", [
    { texto: "Aplicar igualmente", accion: () => aplicar(rehacer) },
    { texto: "Cancelar", accion: () => {} }
  ]);
  if (!ya.length) { conSolape(false); return; }
  const hechas = new Set(ya.filter(hecha).map(s => s.fecha + "|" + s.grupo)).size, total = new Set(ya.map(s => s.fecha + "|" + s.grupo)).size;
  abrirMenu("Este mesociclo ya está en el calendario", total + (total === 1 ? " sesión" : " sesiones") + (hechas ? " (" + hechas + (hechas === 1 ? " hecha)" : " hechas)") : "") + ". No se duplica nada: lo que hayas movido de día o cambiado a mano se respeta.", [
    { texto: "Completar solo lo que falte (recomendado)", accion: () => conSolape(false) },
    { texto: "Rehacer lo pendiente según el plan", peligro: true, confirmar: "Pulsa otra vez: lo pendiente vuelve a los días del plan (lo hecho no se toca y se puede deshacer)", accion: () => conSolape(true) }
  ]);
});
$("dlgMeso").addEventListener("close", () => { if (!$("dlgMeso").open) mesoImportacion = null; });
$("mesoVolverImportacion").addEventListener("click", () => {
  $("dlgMeso").close(); mesoImportacion = null;
  pasoIA("vista"); pintarVistaIA(); $("dlgIA").showModal();
});
// Añadir un mesociclo a una lista: sus entrenamientos en el orden de la semana; si cada semana es distinta, una
// cabecera por semana («Meso · Semana 2»). Si ya estaba en esa lista, pregunta antes de repetirlo
function anadirMesoALista(m, l) {
  const pref = "«" + m.nombre + "»";
  const porSemana = Object.keys(m.dias || {}).some(k => /^s\d+$/.test(k));
  const semana = w => { const ds = porSemana ? (m.dias["s" + (w + 1)] || {}) : (m.dias || {}); const out = []; for (let d = 0; d < 7; d++) (ds[d] || []).forEach(pid => { if (db.plantillas[pid] && !db.plantillas[pid].borrado) out.push(pid); }); return out; };
  const nuevos = [];
  const copia = pid => nuevaEntradaPropia(db.plantillas[pid].nombre, db.plantillas[pid].items);   // v381: cada entreno como entrada propia (copia), no enlace
  if (porSemana) for (let w = 0; w < n0(m.semanas); w++) { const ps = semana(w); if (!ps.length) continue; nuevos.push({ sep: nuevoId(), titulo: "Semana " + (w + 1) + (esDescarga(m, w) ? " (descarga)" : "") }, ...ps.map(copia)); }
  else { const ps = semana(0); if (ps.length) nuevos.push(...ps.map(copia)); }
  if (nuevos.length) nuevos.unshift({ grupo: nuevoId(), titulo: m.nombre + " · " + n0(m.semanas) + " semanas" });
  if (!nuevos.length) { avisoDeshacer("Este mesociclo no tiene entrenos en sus días: añádelos primero", null); return; }
  const meter = () => {
    const fresca = db.listas[l.id], antes = { ...fresca };
    cambiar("listas", { ...fresca, items: (fresca.items || []).concat(nuevos) });
    pintarListas();
    avisoDeshacer(pref + " añadido a la lista «" + l.nombre + "» (" + nuevos.filter(x => !!entradaDe(x)).length + " entrenamientos)", [["listas", antes]]);
  };
  const ya = (db.listas[l.id].items || []).some(x => (esSep(x) && (x.titulo || "").startsWith(pref)) || (esGrupoL(x) && (x.titulo || "").startsWith(m.nombre + " · ")));
  if (ya) abrirMenu("Ya está en esta lista", pref + " ya está en «" + l.nombre + "». ¿Lo añado otra vez?", [{ texto: "Añadir otra vez", accion: meter }, { texto: "Cancelar", accion: () => {} }]);
  else meter();
}
$("mesoALista").addEventListener("click", () => {
  const m = leerMeso(); if (!m) return;
  cambiar("mesociclos", m);
  elegirLista("¿En qué lista añado «" + m.nombre + "»?", l => anadirMesoALista(db.mesociclos[m.id] || m, l));
});
$("mesoQuitar").addEventListener("click", () => {
  const n = quitarMesoDelCalendario(mesoEdit.id);
  persistir();
  $("mesoAviso").textContent = n ? "Quitadas " + n + " series planificadas (las que ya hiciste se conservan)." : "No había series planificadas de este mesociclo.";
});
$("mesoBorrar").addEventListener("click", async () => {
  if (!await confirmar("¿Eliminar este mesociclo?", "Se quitan también sus series planificadas del calendario (las hechas se conservan).")) return;
  quitarMesoDelCalendario(mesoEdit.id);
  cambiar("mesociclos", { ...db.mesociclos[mesoEdit.id], borrado: true });
  $("dlgMeso").close(); pintarPlan();
});
$("nuevoMeso").addEventListener("click", () => abrirMeso(null));
$("abrirComp").addEventListener("click", () => abrirCompartido($("codigoComp").value));
$("misCompartidos").addEventListener("click", () => abrirMisCompartidos());

// ---------- Navegación ----------
function irA(n) {
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const previo = diaAbierto;
  limpiarAnimDia();
  desplazamiento = n;
  pintarSemana();
  if (!SEMANA_COMPLETA && previo && diaAbierto && previo !== diaAbierto) entrarDia(diaAbierto > previo ? 1 : -1);   // v349
}
$("antBtn").addEventListener("click", () => irA(desplazamiento - 1));
$("sigBtn").addEventListener("click", () => irA(desplazamiento + 1));
// Volver a hoy: la semana actual con hoy desplegado y a la vista (o el día de hoy, en la vista de un día)
function irAHoy() {
  const hoy = iso(new Date());
  if (zonaReordenar && zonaReordenar !== "dia:" + hoy) terminarModoOrden();
  if (diaAbierto) { abrirDia(hoy); return; }
  desplegados[hoy] = true;
  escribir("dias-desplegados-v1", desplegados);
  irA(0);
  const d = dias.find(x => x.id === hoy);
  if (d) setTimeout(() => d.col.scrollIntoView({ block: "start", behavior: "smooth" }), 50);
}
$("hoyBtn").addEventListener("click", irAHoy);
$("diaHoy").addEventListener("click", irAHoy);
// ---------- Calendario del mes: ver de un vistazo qué días entrenaste y saltar a cualquier fecha ----------
let mesCal = null;
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function abrirCalendario() {
  const base = diaAbierto ? deIso(diaAbierto) : lunesVista();
  mesCal = new Date(base.getFullYear(), base.getMonth(), 1);
  pintarCalendario();
  $("dlgCal").showModal();
}
function pintarCalendario() {
  $("calMes").textContent = MESES_LARGOS[mesCal.getMonth()] + " " + mesCal.getFullYear();
  const cont = $("calDias"), hoy = iso(new Date()), ix = indiceSeries(), ini = lunesVista(), fin = sumarDias(ini, 6);
  cont.textContent = "";
  ["L", "M", "X", "J", "V", "S", "D"].forEach(d => { const c = document.createElement("span"); c.className = "cal-cab"; c.textContent = d; cont.appendChild(c); });
  let d = lunesDe(mesCal);
  const ultimo = new Date(mesCal.getFullYear(), mesCal.getMonth() + 1, 0);
  while (d <= ultimo || (d.getDay() + 6) % 7 !== 0) {
    const id = iso(d), ser = ix.porFecha[id] || [], e = db.entrenos[id], b = document.createElement("button");
    b.type = "button";
    b.className = "cal-dia" + (d.getMonth() !== mesCal.getMonth() ? " fuera" : "") + (id === hoy ? " hoy" : "") + (d >= ini && d <= fin ? " en-vista" : "");
    b.textContent = d.getDate();
    const hechas = ser.filter(hecha).length, tipos = [...new Set(ser.map(s => tipoDe(s.ejercicio_id)))];
    if (ser.length || (e && aTexto(e.html || "").trim())) {
      const p = document.createElement("span");
      p.className = "cal-punto" + (ser.length && hechas === ser.length ? " hecho" : hechas ? " medio" : "") + (tipos.length === 1 ? " t-" + tipos[0] : "");
      b.appendChild(p);
    }
    b.setAttribute("aria-label", d.getDate() + " de " + MESES_LARGOS[d.getMonth()] + (ser.length ? ": " + hechas + " de " + ser.length + " series hechas" : ""));
    const destino = id;
    b.addEventListener("click", () => irAFecha(destino));
    cont.appendChild(b);
    d = sumarDias(d, 1);
  }
}
// Ir a una fecha: se abre su semana con ese día desplegado (o el día suelto, si estabas en esa vista)
function irAFecha(id) {
  if (zonaReordenar && zonaReordenar !== "dia:" + id) terminarModoOrden();
  $("dlgCal").close();
  if (diaAbierto) { abrirDia(id); return; }
  if (id === iso(new Date())) { irAHoy(); return; }
  desplegados[id] = true;
  escribir("dias-desplegados-v1", desplegados);
  if ($("vistaSemana").hidden) verPestana("semana");
  irA(Math.round((lunesDe(deIso(id)) - lunesDe(new Date())) / 6048e5));
  const d = dias.find(x => x.id === id);
  if (d) setTimeout(() => d.col.scrollIntoView({ block: "start", behavior: "smooth" }), 50);
}
$("calBtn").addEventListener("click", abrirCalendario);
$("calAnt").addEventListener("click", () => { mesCal = new Date(mesCal.getFullYear(), mesCal.getMonth() - 1, 1); pintarCalendario(); });
$("calSig").addEventListener("click", () => { mesCal = new Date(mesCal.getFullYear(), mesCal.getMonth() + 1, 1); pintarCalendario(); });
$("calHoy").addEventListener("click", () => irAFecha(iso(new Date())));

let subVistaOrganizar = leer("organizar-vista-v1") || "listas";
const VISTAS = { semana: "vistaSemana", ejercicios: "vistaEjercicios", listas: "vistaListas", plan: "vistaPlan", marcas: "vistaMarcas" };
const TABS = { semana: "tabSemana", ejercicios: "tabEjercicios", listas: "tabListas", plan: "tabPlan", marcas: "tabMarcas" };
function verPestana(cual) {
  if (!VISTAS[cual]) cual = "semana";
  if (zonaReordenar && ![...document.querySelectorAll("[data-zona-orden]")].some(z => z.dataset.zonaOrden === zonaReordenar && z.closest("#" + VISTAS[cual]))) terminarModoOrden();
  if (cual !== "plan" && selPlant) { selPlant = null; $("selPlantAcciones").hidden = true; document.body.classList.remove("seleccionando"); }
  if (cual !== "plan" && selMeso) { selMeso = null; $("selMesoAcciones").hidden = true; document.body.classList.remove("seleccionando"); }
  Object.keys(VISTAS).forEach(k => {
    $(VISTAS[k]).hidden = k !== cual;
    $(TABS[k]).setAttribute("aria-selected", String(k === cual));
  });
  $("organizarNav").hidden = cual !== "listas";
  if (cual === "plan") { $("vistaListas").hidden = true; mostrarGrupoPlan("cuenta"); }
  else if (cual === "listas") mostrarSubVistaOrganizar(subVistaOrganizar);
  escribir("pestana-v1", cual);
  if (cual === "ejercicios") pintarCatalogo();
  else if (cual === "plan") { pintarPlan(); if (esAdminAprobado() && sesion) { cargarPerfil().catch(() => {}); cargarInicios(); } }
  else if (cual === "marcas") pintarMarcas();
  else if (cual === "listas") { if (subVistaOrganizar === "listas") pintarListas(); else pintarPlan(); }
  else pintarSemana();
}
Object.keys(TABS).forEach(k => $(TABS[k]).addEventListener("click", () => verPestana(k)));

function pintarTodo() {
  rellenar();
  pintarBloques(false);
  pintarBanda();
  pintarResumen();
  if (!$("vistaEjercicios").hidden) { pintarCatalogo(); if (ejVista === "calentamientos") pintarCalentamientos(); }
  if (!$("vistaPlan").hidden) pintarPlan();
  if (!$("vistaMarcas").hidden) pintarMarcas();
  if (!$("vistaListas").hidden) pintarListas();
  if ($("detalle").open) refrescarDetalle();
}

// Sincronizar al abrir, al volver a la app, al recuperar conexión y cada 30 s
let segundoPlanoDesde = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { segundoPlanoDesde = Date.now(); return; }
  const instalada = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (instalada && sesion && !$("app").hidden && segundoPlanoDesde && Date.now() - segundoPlanoDesde > 1200) reproducirApertura();
  segundoPlanoDesde = 0;
  registrarAcceso(); if (!$("vistaSemana").hidden && !escribiendoSerie()) pintarSemana(); sincronizar();
});
addEventListener("online", sincronizar);
setInterval(() => { if (!document.hidden) sincronizar(); }, 30000);

// ---------- Inicio de sesión y cuentas pendientes ----------
let creando = false;
// Espera complementaria del dispositivo; no sustituye los límites de Supabase.
const CLAVE_ESPERA_ACCESO = PREFIJO + "espera-acceso-v1";
let accesoEnCurso = false, relojAcceso = 0, esperaAccesoMemoria = {};
function leerEsperaAcceso() {
  let x = esperaAccesoMemoria;
  try { x = JSON.parse(localStorage.getItem(CLAVE_ESPERA_ACCESO) || "null") || x; } catch {}
  const ahora = Date.now();
  if (!x || !Number.isFinite(x.ultimo) || ahora - x.ultimo > 1800000) return {fallos:0, hasta:0, ultimo:ahora};
  return {fallos:Math.max(0, Math.min(20, Math.floor(Number(x.fallos)||0))), hasta:Math.max(0, Math.min(Number(x.hasta)||0, ahora+900000)), ultimo:x.ultimo};
}
function guardarEsperaAcceso(x) {
  esperaAccesoMemoria = x;
  try { localStorage.setItem(CLAVE_ESPERA_ACCESO, JSON.stringify(x)); } catch {}
}
function segundosEsperaAcceso() { return Math.max(0, Math.ceil((leerEsperaAcceso().hasta-Date.now())/1000)); }
function pintarEsperaAcceso() {
  clearTimeout(relojAcceso);
  const segundos = segundosEsperaAcceso();
  $("loginBtn").disabled = accesoEnCurso || segundos > 0;
  $("modoBtn").disabled = accesoEnCurso;
  $("loginBtn").textContent = segundos ? "Espera " + segundos + " s" : creando ? "Crear cuenta" : "Entrar";
  if (segundos) relojAcceso = setTimeout(pintarEsperaAcceso, 1000);
}
function registrarFalloAcceso() {
  const x=leerEsperaAcceso(); x.fallos++; x.ultimo=Date.now();
  if (x.fallos >= 5) x.hasta=Math.max(x.hasta, Date.now()+Math.min(900,60*2**(x.fallos-5))*1000);
  guardarEsperaAcceso(x);
}
function registrarLimiteAcceso(valor) {
  const n=Number(valor), fecha=Date.parse(valor || "");
  const segundos=valor && Number.isFinite(n) ? n : Number.isFinite(fecha) ? Math.ceil((fecha-Date.now())/1000) : 60;
  const x=leerEsperaAcceso(); x.ultimo=Date.now();
  x.hasta=Math.max(x.hasta, Date.now()+Math.max(1,Math.min(900,segundos))*1000); guardarEsperaAcceso(x);
}
addEventListener("storage", e => { if (e.key === CLAVE_ESPERA_ACCESO) pintarEsperaAcceso(); });

$("modoBtn").addEventListener("click", () => {
  if (accesoEnCurso) return;
  creando = !creando;
  $("loginBtn").textContent = creando ? "Crear cuenta" : "Entrar";
  $("modoBtn").textContent = creando ? "Ya tengo cuenta" : "¿Primera vez? Crear cuenta";
  $("password").autocomplete = creando ? "new-password" : "current-password";
  $("loginTexto").textContent = creando
    ? "Elige tu email y una contraseña de al menos 6 caracteres. Tu cuenta quedará pendiente hasta que el administrador la apruebe."
    : "Entra con tu email y tu contraseña. Solo hace falta una vez en cada dispositivo.";
  $("loginError").textContent = "";
  pintarEsperaAcceso();
});
const traducir = m => /invalid login/i.test(m) ? "Email o contraseña incorrectos."
  : /already registered|already exists/i.test(m) ? "Ya existe una cuenta con ese email. Pulsa «Ya tengo cuenta» y entra."
  : /at least 6|password should/i.test(m) ? "La contraseña debe tener al menos 6 caracteres."
  : /signups not allowed|signup is disabled/i.test(m) ? "Ahora mismo no se pueden crear cuentas nuevas."
  : /valid email|invalid format/i.test(m) ? "Escribe un email válido."
  : m || "No se ha podido entrar.";
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (accesoEnCurso) return;
  if (segundosEsperaAcceso()) { $("loginError").textContent="Demasiados intentos seguidos. Espera a que termine el contador."; pintarEsperaAcceso(); return; }
  const email = $("email").value.trim(), password = $("password").value, alta = creando;
  if (!email || password.length < 6) { $("loginError").textContent = "Escribe tu email y una contraseña de al menos 6 caracteres."; return; }
  accesoEnCurso = true; pintarEsperaAcceso(); $("loginError").textContent = "";
  const controlador = new AbortController(), tiempo = setTimeout(() => controlador.abort(), 25000);
  try {
    const accesoPrevio = localStorage.getItem(PREFIJO + "sesion-v1"), generacionAcceso = generacionSesion;
    const ruta = alta ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
    const r = await fetch(SUPA + ruta, { method: "POST", signal:controlador.signal, headers: { apikey: CLAVE, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const j = await r.json().catch(() => ({}));
    if (generacionSesion !== generacionAcceso || localStorage.getItem(PREFIJO + "sesion-v1") !== accesoPrevio) throw new Error("La sesión ha cambiado en otra pestaña. Vuelve a abrir la aplicación.");
    if (r.status === 429) { registrarLimiteAcceso(r.headers.get("Retry-After")); throw new Error("El servidor ha limitado los intentos de acceso. Espera a que termine el contador antes de volver a probar."); }
    if (r.ok && alta && !j.access_token) {
      $("password").value = "";
      $("loginError").textContent = "Revisa tu correo para confirmar la cuenta. Después podrás entrar y esperar la aprobación.";
      return;
    }
    if (!r.ok || !j.access_token) {
      const m=j.msg || j.error_description || j.message || "";
      if (!alta && (j.code === "invalid_credentials" || /invalid login credentials/i.test(m))) registrarFalloAcceso();
      throw new Error(segundosEsperaAcceso() ? "Varios intentos incorrectos. Espera a que termine el contador antes de volver a probar." : traducir(m));
    }
    guardarEsperaAcceso({fallos:0,hasta:0,ultimo:Date.now()});
    $("password").value = "";
    entrarConSesion(j);
  } catch (err) {
    $("loginError").textContent = navigator.onLine === false ? "Necesitas conexión para entrar la primera vez." : err.name === "AbortError" ? "La conexión ha tardado demasiado. Vuelve a intentarlo." : err.message;
  } finally {
    clearTimeout(tiempo); accesoEnCurso=false; pintarEsperaAcceso();
  }
});
pintarEsperaAcceso();
// ---------- Contraseña: «¿Has olvidado tu contraseña?» (enlace por correo) y cambiarla con la sesión abierta ----------
$("olvideBtn").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) { $("loginError").textContent = "Escribe arriba tu email y vuelve a pulsar «¿Has olvidado tu contraseña?»."; $("email").focus(); return; }
  $("olvideBtn").disabled = true;
  try {
    const vuelta = encodeURIComponent(location.origin + location.pathname);
    const r = await fetch(SUPA + "/auth/v1/recover?redirect_to=" + vuelta, { method: "POST", headers: { apikey: CLAVE, "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    if (r.status === 429) throw new Error("Has pedido varios correos seguidos. Espera unos minutos y vuelve a probar.");
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(traducir(j.msg || j.error_description || j.message || "") || "No se ha podido enviar el correo."); }
    $("loginError").textContent = "Si hay una cuenta con " + email + ", te hemos enviado un correo con un enlace para elegir una contraseña nueva. Ábrelo en este dispositivo (mira también en spam).";
  } catch (err) {
    $("loginError").textContent = navigator.onLine === false ? "Necesitas conexión para pedir el correo." : err.message;
  } finally { $("olvideBtn").disabled = false; }
});
// Al volver desde el enlace del correo (#access_token=…&type=recovery): se entra y se pide la contraseña nueva
async function entrarDesdeEnlace() {
  const p = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, "", location.pathname);
  if (p.get("error")) { $("login").hidden = false; $("loginError").textContent = /expired/i.test(p.get("error_code") || p.get("error_description") || "") ? "El enlace ha caducado o ya se usó. Pide otro con «¿Has olvidado tu contraseña?»." : "No se ha podido usar el enlace. Pide otro."; return; }
  try {
    const token = p.get("access_token");
    if (!token || !p.get("refresh_token")) throw new Error("Enlace incompleto");
    const accesoPrevio = localStorage.getItem(PREFIJO + "sesion-v1"), generacionAcceso = generacionSesion;
    const r = await fetch(SUPA + "/auth/v1/user", { headers: { apikey: CLAVE, Authorization: "Bearer " + token } });
    if (!r.ok) throw new Error();
    const user = await r.json();
    if (generacionSesion !== generacionAcceso || localStorage.getItem(PREFIJO + "sesion-v1") !== accesoPrevio) throw new Error("Sesión cambiada");
    entrarConSesion({ access_token: token, refresh_token: p.get("refresh_token"), expires_in: +p.get("expires_in") || 3600, user }, p.get("type") === "recovery");
  } catch {
    $("login").hidden = false;
    $("loginError").textContent = "El enlace no es válido o ha caducado. Pide otro con «¿Has olvidado tu contraseña?».";
  }
}
function abrirClave(recuperando) {
  $("claveTit").textContent = recuperando ? "Elige tu contraseña nueva" : "Cambiar contraseña";
  $("claveTexto").textContent = recuperando ? "Has entrado con el enlace del correo. Elige ahora una contraseña nueva de al menos 6 caracteres." : "Elige una contraseña nueva de al menos 6 caracteres. Seguirás con la sesión abierta en tus otros dispositivos.";
  $("claveNueva").value = ""; $("claveRepite").value = ""; $("claveAviso").textContent = "";
  $("dlgClave").showModal();
  $("claveNueva").focus();
}
$("claveBtn").addEventListener("click", () => abrirClave(false));
$("claveGuardar").addEventListener("click", async () => {
  const a = $("claveNueva").value, b = $("claveRepite").value;
  if (a.length < 6) { $("claveAviso").textContent = "La contraseña debe tener al menos 6 caracteres."; $("claveNueva").focus(); return; }
  if (a !== b) { $("claveAviso").textContent = "Las dos contraseñas no coinciden."; $("claveRepite").focus(); return; }
  $("claveGuardar").disabled = true;
  try {
    const r = await api("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: a }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const m = j.msg || j.error_description || j.message || "";
      throw new Error(/same|different/i.test(m) ? "La contraseña nueva tiene que ser distinta de la actual." : /reauth/i.test(m) ? "Por seguridad, cierra sesión, vuelve a entrar y cámbiala enseguida (o usa «¿Has olvidado tu contraseña?»)." : traducir(m) || "No se ha podido cambiar.");
    }
    $("dlgClave").close();
    setEstado("Contraseña cambiada");
  } catch (err) {
    $("claveAviso").textContent = navigator.onLine === false ? "Necesitas conexión para cambiar la contraseña." : err.message;
  } finally { $("claveGuardar").disabled = false; }
});
function detenerSesionLocal(msg) {
  // Conserva los cambios de esta cuenta y vacía las interfaces sensibles.
  if (sesion && sesion.user_id === cuentaLocal) { volcarExtra(); guardarLocal(); }
  clearTimeout(timerSync); clearTimeout(timerExtra);
  invalidarPeticiones();
  sesion = null; perfil = null; usuarios = []; historial = []; rehechos = [];
  actualizarVisibilidadUsuarios();   // sin sesión no queda en el DOM nada de la lista de usuarios
  if (typeof ent !== "undefined") ent = null;
  if (typeof bloqueoPantalla !== "undefined" && bloqueoPantalla) { bloqueoPantalla.release().catch(() => {}); bloqueoPantalla = null; }
  document.querySelectorAll("dialog[open]").forEach(d => d.close());
  $("app").hidden = true; $("pendiente").hidden = true; $("login").hidden = false;
  $("loginError").textContent = msg || "";
}
async function cerrarSesion(msg, revocar = false) {
  const anterior = sesion;
  detenerSesionLocal(msg);
  const generacion = generacionSesion;
  if (leerGeneral("sesion-v1")?.user_id === anterior?.user_id) escribir("sesion-v1", null);
  if (!revocar || !anterior?.access_token) return;
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 10000);
  try {
    const r = await fetch(SUPA + "/auth/v1/logout?scope=local", { method: "POST", signal: controller.signal,
      headers: { apikey: CLAVE, Authorization: "Bearer " + anterior.access_token } });
    if (!r.ok) throw new Error("logout " + r.status);
  } catch {
    if (!sesion && generacionSesion === generacion) $("loginError").textContent = "La sesión se ha cerrado en este dispositivo. No se ha podido confirmar el cierre en el servidor por un problema de conexión.";
  } finally { clearTimeout(timer); }
}
window.addEventListener("storage", e => {
  if (e.key !== PREFIJO + "sesion-v1" && e.key !== null) return;
  const actualizada = leerGeneral("sesion-v1");
  if (sesion && actualizada?.user_id === sesion.user_id) { sesion = actualizada; return; }
  detenerSesionLocal("La sesión ha cambiado en otra pestaña.");
  // Recarga todos los estados auxiliares bajo la cuenta correcta; nunca se mezclan.
  if (actualizada) location.reload();
});
function entrarConSesion(j, recuperando = false) {
  invalidarPeticiones();
  guardarSesion(j);
  // Las copias antiguas conservan su propietario. No se reasignan al nuevo usuario.
  if (recuperando) history.replaceState(null, "", location.pathname + "#cambio-clave");
  location.reload();
}
$("salirBtn").addEventListener("click", () => {
  volcarExtra();
  if (hayPendientes()) { setEstado("Hay cambios sin subir. Conéctate a internet antes de cerrar sesión.", true); return; }
  cerrarSesion("", true);
});
function mostrarPendiente() {
  $("login").hidden = true; $("app").hidden = true; $("pendiente").hidden = false;
  $("pendEmail").textContent = sesion.email || "";
}
$("pendReintentar").addEventListener("click", () => { $("pendAviso").textContent = "Comprobando…"; sincronizar().then(() => { $("pendAviso").textContent = perfil && perfil.aprobado ? "" : "Tu cuenta sigue pendiente."; }); });
$("pendSalir").addEventListener("click", () => cerrarSesion("", true));
// ---------- Último acceso (solo lo ve el administrador): se anota como mucho una vez cada 10 minutos ----------
function dispositivo() {
  const ua = navigator.userAgent, app = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const d = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(ua) ? "Android" : /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "otro";
  return d + (app ? " (app)" : " (navegador)");
}
setInterval(() => { if (document.visibilityState === "visible") registrarAcceso(); }, 5 * 60e3);
function registrarAcceso() {
  if (!sesion || !navigator.onLine) return;
  const ultimo = n0(leer("ultimo-acceso-v1"));
  if (Date.now() - ultimo < 10 * 60e3) return;
  escribir("ultimo-acceso-v1", Date.now());
  api("/rest/v1/rpc/registrar_acceso", { method: "POST", body: JSON.stringify({ disp: dispositivo(), ver: "v" + VERSION_VISIBLE + " (" + VERSION_APP.split(" ")[0] + ")" }) }).then(r => { if (!r.ok) escribir("ultimo-acceso-v1", ultimo); }).catch(() => escribir("ultimo-acceso-v1", ultimo));
}
// Fecha y hora absolutas: «hoy 21:14», «ayer 9:05» o «4 nov, 21:14» (con el año si no es este)
function fechaHora(ts) {
  if (!ts) return "—";
  const d = new Date(ts), dia = iso(d), hoy = iso(new Date()), hora = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  if (dia === hoy) return "hoy " + hora;
  if (dia === iso(sumarDias(new Date(), -1))) return "ayer " + hora;
  return d.getDate() + " " + MESES[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : "") + ", " + hora;
}
let iniciosSesion = {};   // último inicio de sesión de cada usuario (solo para el administrador)
async function cargarInicios() {
  if (!esAdminAprobado()) { iniciosSesion = {}; return; }
  try {
    const r = await api("/rest/v1/rpc/accesos_admin", { method: "POST", body: "{}" });
    if (!r.ok) return;
    iniciosSesion = {};
    (await r.json()).forEach(x => { iniciosSesion[x.user_id] = x.last_sign_in_at; });
    if (!$("vistaPlan").hidden) pintarPlan();
  } catch {}
}
let temporizadorApertura;
function reproducirApertura() {
  const panel = $("aperturaApp");
  if (!panel || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  clearTimeout(temporizadorApertura);
  panel.hidden = false;
  panel.setAttribute("aria-hidden", "false");
  panel.classList.remove("activa");
  void panel.offsetWidth;
  panel.classList.add("activa");
  temporizadorApertura = setTimeout(() => {
    panel.classList.remove("activa");
    panel.hidden = true;
    panel.setAttribute("aria-hidden", "true");
  }, 1080);
}
function mostrarApp(reapertura = false) {
  if (!perfil || perfil.aprobado !== true) { mostrarPendiente(); sincronizar(); return; }
  $("login").hidden = true; $("pendiente").hidden = true; $("app").hidden = false;
  verPestana(leer("pestana-v1") || "semana");
  if (reapertura) reproducirApertura();
  setEstado("Sincronizando…");
  sincronizar();
  registrarAcceso();
  if (esAdminAprobado()) cargarInicios();
  // Enlace compartido por un amigo: #c=CODIGO
  if (/^#c=/i.test(location.hash)) {
    const h = location.hash;
    history.replaceState(null, "", location.pathname);
    setTimeout(() => abrirCompartido(h), 1200);
  }
}

// ---------- Esfuerzo (RPE) y sensaciones de cada día ----------
const RPE_TEXTO = ["", "Muy suave", "Muy suave", "Suave", "Suave", "Moderado", "Moderado", "Duro", "Duro", "Muy duro", "Máximo"];
// Media del RPE de los últimos días (hasta 3 en los 10 anteriores): si fue alto, los objetivos de carrera bajan un poco
function ajusteRpe(fecha) {
  const desde = iso(sumarDias(deIso(fecha), -10));
  const ult = Object.values(db.entrenos).filter(e => n0(e.rpe) > 0 && e.fecha < fecha && e.fecha >= desde).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 3);
  if (!ult.length) return 0;
  const media = ult.reduce((x, e) => x + n0(e.rpe), 0) / ult.length;
  return media >= 9 ? 0.03 : media >= 8 ? 0.02 : 0;
}
function pintarRpe(dia) {
  const e = db.entrenos[dia.id] || {}, r = n0(e.rpe), el = dia.rpeEl;
  const algo = seriesDelDia(dia.id).some(hecha) || aTexto(e.html || "").trim();
  el.hidden = !r && !e.sensacion && !(algo && dia.id <= iso(new Date()));
  el.classList.toggle("con-rpe", r > 0 || !!e.sensacion);
  el.textContent = r || e.sensacion ? (r ? "Esfuerzo " + r + "/10 · " + RPE_TEXTO[r] : "Sensaciones") + (e.sensacion ? " — " + e.sensacion : "") : "+ Esfuerzo y sensaciones";
}
let rpeDia = null, rpeSel = 0;
const rpeEscala = $("rpeEscala");
for (let k = 1; k <= 10; k++) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = k; b.dataset.v = k;
  b.setAttribute("aria-label", "Esfuerzo " + k + ": " + RPE_TEXTO[k]);
  rpeEscala.appendChild(b);
}
function marcarRpe() {
  rpeEscala.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.v === rpeSel)));
  $("rpeTexto").textContent = rpeSel ? rpeSel + "/10 · " + RPE_TEXTO[rpeSel] : "1 = muy suave, 10 = esfuerzo máximo.";
}
rpeEscala.addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) { rpeSel = +b.dataset.v === rpeSel ? 0 : +b.dataset.v; marcarRpe(); } });
function abrirRpe(dia) {
  rpeDia = dia;
  const e = db.entrenos[dia.id] || {};
  rpeSel = n0(e.rpe);
  $("rpeTit").textContent = "Esfuerzo · " + NOMBRES[dia.i] + " " + fmt(deIso(dia.id));
  $("rpeNota").value = e.sensacion || "";
  marcarRpe();
  $("dlgRpe").showModal();
}
function guardarRpe(rpe, sensacion) {
  const e = db.entrenos[rpeDia.id] || { html: "", texto: "" };
  cambiar("entrenos", { ...e, fecha: rpeDia.id, rpe, sensacion });
  $("dlgRpe").close();
  pintarRpe(rpeDia);
  pintarResumen();
}
$("rpeGuardar").addEventListener("click", () => guardarRpe(rpeSel, $("rpeNota").value.trim().slice(0, 300)));
$("rpeQuitar").addEventListener("click", () => guardarRpe(0, ""));

// ---------- Resumen de la semana, comparado con la anterior ----------
function datosSemana(lunes) {
  const ini = iso(lunes), fin = iso(sumarDias(lunes, 7));
  const todas = seriesVivas().filter(s => s.fecha >= ini && s.fecha < fin && !s.calentamiento), hechas = todas.filter(hecha);
  const r = { series: hechas.length, total: todas.length, km: 0, nado: 0, kg: 0, mov: 0, prs: 0, dias: new Set(hechas.map(s => s.fecha)).size, entrenosHechos: 0, entrenosPrevistos: 0, porTipo: {} };
  todas.forEach(s => {
    const tipo = tipoDe(s.ejercicio_id);
    const t = r.porTipo[tipo] || (r.porTipo[tipo] = { hechas: 0, total: 0 });
    t.total++;
    if (hecha(s)) t.hechas++;
  });
  // Cuenta cada sesión del día una vez; incluye sesiones vacías creadas con «+ Entreno».
  const sesiones = new Map();
  seriesVivas().filter(s => s.fecha >= ini && s.fecha < fin).forEach(s => {
    const k = s.fecha + "|" + (s.grupo || "");
    if (!sesiones.has(k)) sesiones.set(k, []);
    sesiones.get(k).push(s);
  });
  Object.entries(sesionesVacias).forEach(([fecha, nombres]) => {
    if (fecha >= ini && fecha < fin) (nombres || []).forEach(nombre => {
      const k = fecha + "|" + (nombre || "");
      if (!sesiones.has(k)) sesiones.set(k, []);
    });
  });
  r.entrenosPrevistos = sesiones.size;
  sesiones.forEach(ss => { if (ss.length && ss.every(hecha)) r.entrenosHechos++; });
  hechas.forEach(s => { const t = tipoDe(s.ejercicio_id); if (t === "fuerza") r.kg += n0(s.peso) * n0(s.reps); else if (t === "movilidad") r.mov += n0(s.tiempo) * (s.por_lado ? 2 : 1) / 60; });
  // Los km y metros sí incluyen calentamiento y vuelta a la calma: también se corren
  seriesVivas().filter(s => s.fecha >= ini && s.fecha < fin && hecha(s)).forEach(s => {
    const t = tipoDe(s.ejercicio_id);
    const m = n0(s.distancia) + n0(s.rec_dist);   // igual que el total de cada día: con las recuperaciones en metros
    if (t === "carrera") r.km += m / 1000; else if (t === "natacion") r.nado += m;
  });
  r.prs = prsSemana(lunes).length;
  const rpes = Object.values(db.entrenos).filter(e => e.fecha >= ini && e.fecha < fin && n0(e.rpe) > 0).map(e => n0(e.rpe));
  r.rpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : 0;
  return r;
}
let claveResumen = "";
// La lista y el contador usan las mismas marcas, comparadas con todo el historial.
function prsSemana(lunes) {
  const ini = iso(lunes), fin = iso(sumarDias(lunes, 7));
  return seriesVivas().filter(s => s.fecha >= ini && s.fecha < fin && hecha(s) && !s.calentamiento && prsEj(s.ejercicio_id).has(s.id))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || n0(b.orden) - n0(a.orden));
}
function abrirPrsSemana(inicio) {
  const lunes = deIso(inicio), filas = prsSemana(lunes), lista = document.createElement("ul");
  lista.className = "pr-semana-lista";
  filas.forEach(s => {
    const li = document.createElement("li"), nombre = document.createElement("strong"), marca = document.createElement("span"), contexto = document.createElement("span");
    nombre.textContent = nombreEj(s.ejercicio_id);
    marca.className = "pr-semana-marca"; marca.textContent = serieTexto(s);
    contexto.className = "pr-semana-fecha";
    contexto.textContent = NOMBRES[(deIso(s.fecha).getDay() + 6) % 7] + " " + fmt(deIso(s.fecha)) + (nombreEntrenoHist(s) ? " · " + nombreEntrenoHist(s) : "");
    li.append(nombre, marca, contexto); lista.appendChild(li);
  });
  if (!filas.length) { const li = document.createElement("li"); li.textContent = "No hay nuevos récords personales en esta semana."; lista.appendChild(li); }
  abrirMenu("Tus PR de la semana", fmt(lunes) + " – " + fmt(sumarDias(lunes, 6)) + " · " + filas.length + (filas.length === 1 ? " récord personal" : " récords personales"),
    [{ texto: "Cerrar", accion: () => {} }], lista);
}

function pintarResumen() {
  pintarMolestias();
  const lunes = lunesVista(), clave = versionDatos + "|" + iso(lunes);
  if (clave === claveResumen) return;
  claveResumen = clave;
  const a = datosSemana(lunes), b = datosSemana(sumarDias(lunes, -7));
  $("resumenSem").hidden = !a.total && !b.series && !a.rpe && !a.entrenosPrevistos;
  if ($("resumenSem").hidden) return;
  const km = v => num(Math.round(v * 10) / 10) + " km", kg = v => num(Math.round(v)) + " kg", uno = v => num(Math.round(v * 10) / 10);
  const dif = (x, y, f) => Math.abs(x - y) < 1e-9 ? "igual que la semana anterior" : (x > y ? "+" : "−") + f(Math.abs(x - y)) + " frente a la anterior";
  $("resumenLinea").textContent = [a.km || b.km ? km(a.km) : "", a.kg || b.kg ? kg(a.kg) : "", a.mov >= 1 ? num(Math.round(a.mov)) + " min movilidad" : "", a.entrenosPrevistos ? a.entrenosHechos + "/" + a.entrenosPrevistos + " entrenos" : "", a.series + "/" + a.total + " series", a.prs ? a.prs + " PR" : ""].filter(Boolean).join(" · ");
  const cont = $("resumenCont");
  cont.textContent = "";
  if (a.km || b.km) cont.appendChild(recuadro("Carrera", km(a.km), dif(a.km, b.km, km)));
  if (a.nado || b.nado) cont.appendChild(recuadro("Natación", fmtDist(a.nado), dif(a.nado, b.nado, fmtDist)));
  if (a.kg || b.kg) cont.appendChild(recuadro("Fuerza (kg × reps)", kg(a.kg), dif(a.kg, b.kg, kg)));
  const mins = v => num(Math.round(v)) + " min";
  if (a.mov || b.mov) cont.appendChild(recuadro("Movilidad", mins(a.mov), dif(Math.round(a.mov), Math.round(b.mov), mins)));
  const pct = (hechas, total) => total ? Math.round(hechas / total * 100) + " % completado" : "Sin sesiones previstas";
  if (a.entrenosPrevistos || b.entrenosPrevistos) cont.appendChild(recuadro("Entrenos completados", a.entrenosHechos + " de " + a.entrenosPrevistos, pct(a.entrenosHechos, a.entrenosPrevistos) + " · semana anterior: " + b.entrenosHechos + " de " + b.entrenosPrevistos));
  cont.appendChild(recuadro("Series hechas", a.series + " de " + a.total, (a.total ? Math.round(a.series / a.total * 100) + " % de lo planificado · " : "") + "anterior: " + b.series + " de " + b.total));
  Object.entries(a.porTipo).forEach(([tipo, t]) => cont.appendChild(recuadro((TIPOS[tipo] || TIPOS.fuerza).nombre + " · series", t.hechas + " de " + t.total, pct(t.hechas, t.total))));
  cont.appendChild(recuadro("Días entrenados", String(a.dias), "anterior: " + b.dias));
  const tarjetaPr = recuadro("Récords (PR)", String(a.prs), "anterior: " + b.prs, a.prs > 0);
  if (a.prs) {
    const verPr = document.createElement("button");
    verPr.type = "button"; verPr.className = "pr-semana-abrir";
    verPr.textContent = "Ver " + (a.prs === 1 ? "el PR" : "los " + a.prs + " PR") + " de esta semana";
    verPr.setAttribute("aria-haspopup", "dialog");
    verPr.addEventListener("click", () => abrirPrsSemana(iso(lunes)));
    tarjetaPr.appendChild(verPr);
  } else tarjetaPr.querySelector(".r-sub").textContent = "Sin nuevos PR esta semana · anterior: " + b.prs;
  cont.appendChild(tarjetaPr);
  if (a.rpe || b.rpe) cont.appendChild(recuadro("Esfuerzo medio", a.rpe ? uno(a.rpe) + "/10" : "—", b.rpe ? "anterior: " + uno(b.rpe) + "/10" : "sin datos la semana anterior"));
}
$("resumenSem").open = !!leer("resumen-abierto-v1");
$("resumenSem").addEventListener("toggle", () => escribir("resumen-abierto-v1", $("resumenSem").open));

// ---------- Semana de descarga de los mesociclos ----------
const semanasPropias = m => Object.keys((m && m.dias) || {}).filter(k => /^s\d+$/.test(k)).length;
function esDescarga(m, w) {
  const d = (m && m.descarga) || {};
  return !!(d.ultima && w === n0(m.semanas) - 1) || (n0(d.cada) >= 2 && (w + 1) % n0(d.cada) === 0);
}
function textoDescarga(m) {
  const d = m.descarga || {}, cuando = [d.ultima && "la última semana", n0(d.cada) >= 2 && "cada " + d.cada + " semanas"].filter(Boolean);
  return cuando.length ? "descarga " + cuando.join(" y ") + " (−" + num(n0(d.pct) || 30) + " % " + (d.modo === "series" ? "series" : "carga") + ")" : "";
}
// En descarga: menos peso, % y distancia (modo carga) o menos series (modo series); Bilbo no cambia
function descargarItems(items, desc, masKg) {
  const f = 1 - (n0((desc || {}).pct) || 30) / 100, porSeries = (desc || {}).modo === "series";
  const conKg = v => n0(v.peso) > 0 ? n0(v.peso) + n0(masKg) : 0;
  const ajustar = v => v.bilbo ? v : porSeries ? { ...v, peso: conKg(v) } : {
    ...v, peso: conKg(v) ? redondear(conKg(v) * f) : 0, pct: n0(v.pct) > 0 ? Math.round(n0(v.pct) * f) : 0,
    distancia: n0(v.distancia) > 0 ? Math.round(n0(v.distancia) * f / 10) * 10 : 0, tiempo: Math.round(n0(v.tiempo) * f)
  };
  const recortar = lista => porSeries ? lista.slice(0, Math.max(1, Math.round(lista.length * f))) : lista;
  return items.map(it => it.bloque ? { ...it, tramos: (it.tramos || []).map(t => ({ ...t, series: recortar(t.series || []).map(ajustar) })) }
                                   : { ...it, series: recortar(it.series || []).map(ajustar) });
}

// ---------- Copia de seguridad: JSON completo (sirve para restaurar) y CSV para Excel ----------
function descargarArchivo(nombre, texto, tipo) {
  const archivo = new File([texto], nombre, { type: tipo });
  // En el iPhone se abre el menú de compartir (Guardar en Archivos, AirDrop…); en el ordenador, una descarga normal
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [archivo] })) {
    navigator.share({ files: [archivo], title: nombre }).catch(() => {});
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(archivo);
  a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const diaSemana = f => NOMBRES[(deIso(f).getDay() + 6) % 7];
const celda = v => { let t = String(v ?? ""); if (/^[=+\-@]/.test(t)) t = "'" + t; return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
const decimal = n => n ? String(Math.round(n * 100) / 100).replace(".", ",") : "";
const csv = filas => "﻿" + filas.map(f => f.map(celda).join(";")).join("\r\n");   // con ; y coma decimal, como lo espera Excel en español
function exportarJSON() {
  volcarExtra();
  const datos = {};
  Object.keys(TABLAS).forEach(t => { datos[t] = Object.values(db[t]).map(f => { const c = { ...f }; delete c.sucio; return c; }); });
  descargarArchivo("fuerza-y-ritmo-copia-" + iso(new Date()) + ".json", JSON.stringify({ app: "Fuerza y Ritmo", version: 1, exportado: new Date().toISOString(), email: (sesion && sesion.email) || "", datos, conflictos: leer("conflictos-copia-v1") || [], correccionesFechas: leer("fechas-series-copias-v1") || [] }), "application/json");
}
function exportarSeries() {
  const filas = [["Fecha", "Día", "Sesión", "Ejercicio", "Tipo", "Estado", "Peso (kg)", "% 1RM", "Reps", "Distancia (m)", "Tiempo", "Ritmo", "Descanso", "Recuperación (m)", "Superserie", "Esfuerzo del día (RPE)", "Sensaciones del día", "Referencia del %"]];   // v345: la columna «% 1RM» lleva el %; esta dice de qué
  seriesVivas().sort(ordenSerie).forEach(s => {
    const tipo = tipoDe(s.ejercicio_id), e = db.entrenos[s.fecha] || {};
    filas.push([s.fecha, diaSemana(s.fecha), nombreEntrenoHist(s), nombreEj(s.ejercicio_id), TIPOS[tipo].nombre, (s.calentamiento ? "Calentamiento · " : "") + (hecha(s) ? "Hecha" : "Planificada"),
      decimal(pesoMostrado(s)), decimal(n0(s.pct)), n0(s.reps) || "", decimal(n0(s.distancia)), n0(s.tiempo) ? fmtTiempo(s.tiempo) : "",
      esDistancia(tipo) && conMarca(s) ? ritmo(s, tipo) : "", n0(s.descanso) ? fmtTiempo(s.descanso) : "", decimal(n0(s.rec_dist)),
      s.bloque_id ? "Ronda " + n0(s.ronda) : "", n0(e.rpe) || "", e.sensacion || "", esPctReps(s) ? "% máx. reps" : n0(s.pct) > 0 ? "% 1RM" : ""]);
  });
  descargarArchivo("entreno-series-" + iso(new Date()) + ".csv", csv(filas), "text/csv");
}
function exportarDias() {
  const filas = [["Fecha", "Día", "Texto del día", "Esfuerzo (RPE)", "Sensaciones"]];
  Object.values(db.entrenos).filter(e => aTexto(e.html || "").trim() || n0(e.rpe) || e.sensacion).sort((a, b) => a.fecha.localeCompare(b.fecha))
    .forEach(e => filas.push([e.fecha, diaSemana(e.fecha), aTexto(e.html || "").trim(), n0(e.rpe) || "", e.sensacion || ""]));
  descargarArchivo("entreno-dias-" + iso(new Date()) + ".csv", csv(filas), "text/csv");
}
function limitesInforme() {
  const ref = deIso($("fechaInforme").value || iso(new Date())), modo = $("periodoInforme").value;
  let ini, fin;
  if (modo === "semana") { ini = lunesDe(ref); fin = sumarDias(ini, 7); }
  else if (modo === "mes") { ini = new Date(ref.getFullYear(), ref.getMonth(), 1); fin = new Date(ref.getFullYear(), ref.getMonth() + 1, 1); }
  else { ini = new Date(ref.getFullYear(), 0, 1); fin = new Date(ref.getFullYear() + 1, 0, 1); }
  return { desde: iso(ini), hasta: iso(fin), titulo: modo === "semana" ? "Semana del " + fmt(ini) + " a " + fmt(sumarDias(fin, -1)) : modo === "mes" ? "Mes de " + MESES[ref.getMonth()] + " de " + ref.getFullYear() : "Año " + ref.getFullYear() };
}
let mesCalendarioInforme = deIso(iso(new Date()));
function pintarCalendarioInforme() {
  const anio = mesCalendarioInforme.getFullYear(), mes = mesCalendarioInforme.getMonth();
  $("fechaInformeMes").textContent = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(mesCalendarioInforme);
  const primero = new Date(anio, mes, 1), inicio = (primero.getDay() + 6) % 7;
  const total = new Date(anio, mes + 1, 0).getDate(), elegido = $("fechaInforme").value, hoy = iso(new Date());
  const nombres = ["L", "M", "X", "J", "V", "S", "D"];
  $("fechaInformeDias").innerHTML = nombres.map((n, i) => `<span role="columnheader" aria-label="${["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"][i]}">${n}</span>`).join("");
  for (let i = 0; i < inicio; i++) $("fechaInformeDias").insertAdjacentHTML("beforeend", "<span aria-hidden=\"true\"></span>");
  for (let dia = 1; dia <= total; dia++) {
    const valor = iso(new Date(anio, mes, dia)), clases = [valor === hoy ? "hoy" : "", valor === elegido ? "seleccionado" : ""].filter(Boolean).join(" ");
    const mesLargo = new Intl.DateTimeFormat("es-ES", { month: "long" }).format(new Date(anio, mes, 1));
    $("fechaInformeDias").insertAdjacentHTML("beforeend", `<button type="button" role="gridcell" class="${clases}" aria-label="${dia} de ${mesLargo} de ${anio}" aria-pressed="${valor === elegido}">${dia}</button>`);
  }
  $("fechaInformeDias").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    const dia = Number(b.textContent); $("fechaInforme").value = iso(new Date(anio, mes, dia)); actualizarFechaInforme(); cerrarCalendarioInforme(); $("fechaInformeAbrir").focus();
  }));
}
function actualizarFechaInforme() {
  const fecha = deIso($("fechaInforme").value || iso(new Date()));
  $("fechaInformeAbrir").textContent = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" }).format(fecha);
}
function abrirCalendarioInforme() {
  mesCalendarioInforme = deIso($("fechaInforme").value || iso(new Date()));
  $("calendarioInforme").hidden = false; $("fechaInformeAbrir").setAttribute("aria-expanded", "true");
  pintarCalendarioInforme();
  $("fechaInformeDias").querySelector(".seleccionado")?.focus();
}
function cerrarCalendarioInforme() {
  $("calendarioInforme").hidden = true; $("fechaInformeAbrir").setAttribute("aria-expanded", "false");
}
$("fechaInformeAbrir").addEventListener("click", () => $("calendarioInforme").hidden ? abrirCalendarioInforme() : cerrarCalendarioInforme());
$("fechaInformeAnterior").addEventListener("click", () => { mesCalendarioInforme = new Date(mesCalendarioInforme.getFullYear(), mesCalendarioInforme.getMonth() - 1, 1); pintarCalendarioInforme(); });
$("fechaInformeSiguiente").addEventListener("click", () => { mesCalendarioInforme = new Date(mesCalendarioInforme.getFullYear(), mesCalendarioInforme.getMonth() + 1, 1); pintarCalendarioInforme(); });
$("calendarioInforme").addEventListener("keydown", e => { if (e.key === "Escape") { cerrarCalendarioInforme(); $("fechaInformeAbrir").focus(); } });
document.addEventListener("pointerdown", e => { if (!e.target.closest(".informe-fecha-campo")) cerrarCalendarioInforme(); });
function descargarResumenPeriodo(formato) {
  if (!formato) {
    abrirMenu("Descargar resumen", "Elige el formato del archivo.", [
      { texto: "Descargar HTML", accion: () => descargarResumenPeriodo("html") },
      { texto: "Guardar como PDF…", accion: () => descargarResumenPeriodo("pdf") }
    ]);
    return;
  }
  const { desde, hasta, titulo } = limitesInforme();
  const filas = seriesVivas().filter(s => s.fecha >= desde && s.fecha < hasta && hecha(s) && !s.calentamiento);
  const dias = new Set(filas.map(s => s.fecha)), sesiones = new Set(filas.map(s => s.fecha + "|" + (s.grupo || "Entreno"))), correr = filas.filter(s => tipoDe(s.ejercicio_id) === "carrera"), nadar = filas.filter(s => tipoDe(s.ejercicio_id) === "natacion"), fuerza = filas.filter(s => tipoDe(s.ejercicio_id) === "fuerza");
  const metros = xs => xs.reduce((a, s) => a + n0(s.distancia), 0), segundos = xs => xs.reduce((a, s) => a + n0(s.tiempo), 0), desnivel = correr.reduce((a, s) => a + n0(s.desnivel_pos), 0);
  const registros = new Map();
  fuerza.forEach(s => { if (!cuentaRm(s)) return; const nombre = nombreEj(s.ejercicio_id), r = rm(s); if (r > 0 && (!registros.has(nombre) || r > registros.get(nombre).valor)) registros.set(nombre, { nombre, valor: r, detalle: num(n0(s.peso)) + " kg × " + num(n0(s.reps)) + " reps · 1RM estimado " + num(r) + " kg" }); });
  correr.filter(s => n0(s.distancia) && n0(s.tiempo)).forEach(s => { const nombre = nombreEj(s.ejercicio_id), r = n0(s.tiempo) / n0(s.distancia); if (!registros.has(nombre) || r < registros.get(nombre).valor) registros.set(nombre, { nombre, valor: r, detalle: fmtDist(s.distancia) + " · " + fmtTiempo(s.tiempo) + " · " + ritmo(s, "carrera") }); });
  const esc = x => String(x).replace(/[&<>\"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]);
  const top = [...registros.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).slice(0, 30);
  const contenido = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(titulo)} · Fuerza y Ritmo</title><style>@page{margin:18mm}body{font:16px system-ui,sans-serif;max-width:760px;margin:36px auto;padding:0 20px;color:#20252b}h1{font-size:28px}small{color:#667}section{border-top:1px solid #ddd;padding:14px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px}.k{padding:14px;background:#f3f5f7;border-radius:12px}.k b{display:block;font-size:22px}li{margin:8px 0}@media print{body{margin:0 auto;padding:0;max-width:none}.grid{grid-template-columns:repeat(2,1fr)}.k{break-inside:avoid}section{break-inside:avoid}}</style><h1>${esc(titulo)}</h1><p>Resumen de entrenamientos registrados · ${desde} a ${iso(sumarDias(deIso(hasta),-1))}</p><section class="grid"><div class="k"><b>${sesiones.size}</b>sesiones</div><div class="k"><b>${filas.length}</b>series completadas</div><div class="k"><b>${dias.size}</b>días activos</div><div class="k"><b>${fmtDist(metros(correr))}</b>distancia de carrera</div><div class="k"><b>${fmtDist(metros(nadar))}</b>distancia de natación</div><div class="k"><b>${fmtTiempo(segundos(correr)+segundos(nadar))}</b>tiempo de carrera y natación</div><div class="k"><b>${Math.round(desnivel)} m</b>desnivel positivo registrado</div></section><section><h2>Mejores resultados registrados</h2>${top.length ? `<ul>${top.map(x=>`<li><b>${esc(x.nombre)}</b>: ${esc(x.detalle)}</li>`).join("")}</ul>` : "<p>No hay marcas de fuerza o carrera en este periodo.</p>"}</section><p>Generado por Fuerza y Ritmo. Los datos reflejan lo registrado en la app.</p></html>`;
  const nombre = "resumen-entrenamiento-" + desde + "-" + iso(sumarDias(deIso(hasta),-1));
  if (formato === "html") { descargarArchivo(nombre + ".html", contenido, "text/html"); return; }
  const ventana = window.open("", "_blank");
  if (!ventana) { setEstado("El navegador bloqueó la ventana para imprimir. Permite ventanas emergentes o descarga el resumen en HTML.", true); return; }
  let imprimirIniciado = false;
  const imprimir = () => { if (imprimirIniciado) return; imprimirIniciado = true; setTimeout(() => { ventana.focus(); ventana.print(); }, 250); };
  ventana.addEventListener("load", imprimir, { once: true });
  ventana.document.open(); ventana.document.write(contenido); ventana.document.close();
  setTimeout(imprimir, 700);
}
$("fechaInforme").value = iso(new Date());
actualizarFechaInforme();
$("descargarInforme").addEventListener("click", descargarResumenPeriodo);
// Restaurar: recupera lo que falta, lo borrado o lo más antiguo aquí; nunca borra nada
function restaurar(archivo) {
  const lector = new FileReader();
  lector.onload = () => {
    let j = null;
    try { j = JSON.parse(lector.result); } catch {}
    if (!j || !["Entreno Semanal", "Fuerza y Ritmo"].includes(j.app) || !j.datos) { setEstado("Ese archivo no es una copia de Fuerza y Ritmo.", true); return; }
    const cambios = [];
    Object.keys(TABLAS).forEach(t => (Array.isArray(j.datos[t]) ? j.datos[t] : []).forEach(f => {
      const k = f && f[TABLAS[t].clave];
      if (!claveDatoValida(k) || (t === "ejercicios" && f.compartido && f.user_id && f.user_id !== sesion.user_id)) return;   // el catálogo común no es tuyo
      const local = db[t][k];
      if (!local || (local.borrado && !f.borrado) || Date.parse(f.actualizado) > Date.parse(local.actualizado)) cambios.push([t, f]);
    }));
    if (!cambios.length) { setEstado("La copia no tiene nada que no esté ya en la app."); return; }
    abrirMenu("Restaurar copia", "Copia del " + (j.exportado ? fechaCorta(iso(new Date(j.exportado))) : "?") + ": se recuperan " + plural(cambios.length, "elemento", "elementos") + " que faltan o son más antiguos aquí. No se borra nada de lo que tienes.", [
      { texto: "Restaurar " + plural(cambios.length, "elemento", "elementos"), accion: () => {
        cambios.forEach(([t, f]) => {
          const fila = {};
          TABLAS[t].campos.forEach(c => { if (f[c] !== undefined) fila[c] = f[c]; });
          if (t === "ejercicios" && !(f.compartido && f.user_id === sesion.user_id)) fila.user_id = sesion.user_id;
          // Catálogo único: una copia antigua no crea ejercicios privados en la nube; se conservan en el dispositivo (retenidos) para no perder sus series.
          if (t === "ejercicios" && !fila.compartido && !db.ejercicios[fila.id]) fila.retenido = true;
          cambiar(t, fila, true);
        });
        persistir(); pintarTodo(); setEstado("Copia restaurada: " + plural(cambios.length, "elemento", "elementos"));
      } }
    ]);
  };
  lector.readAsText(archivo);
}
$("expJson").addEventListener("click", exportarJSON);
$("expCsv").addEventListener("click", exportarSeries);
$("expDias").addEventListener("click", exportarDias);
$("impJson").addEventListener("change", ev => { const f = ev.target.files[0]; ev.target.value = ""; if (f) restaurar(f); });

// ---------- Rutinas en texto: las de ejemplo y las que escribe una IA usan el mismo formato ----------
// RUTINA: nombre / NOTA: … / SEMANAS: n / SEMANA n / ## Sesión @ Lunes, Jueves / - Ejercicio [tipo]: 4x8 @RPE8 desc 2:00 / - BLOQUE x4: A [carrera] 400m | B [carrera] 200m
const TIPO_TEXTO = { fuerza: "fuerza", carrera: "carrera", natacion: "natacion", nado: "natacion", movilidad: "movilidad", estiramientos: "movilidad", estiramiento: "movilidad" };
function leerValor(txt, tipo) {
  // Une «400 m» → «400m» para leer cada valor como una sola palabra
  const t = txt.replace(/(\d)\s+(km|m|min|s|seg|reps?)\b/gi, "$1$2").replace(/(\d)\s*(minutos?|mins?)\b/gi, "$1min").trim();
  const v = { peso: 0, reps: 0, distancia: 0, tiempo: 0, descanso: 0, rec_dist: 0, pct: 0, bilbo: false, por_lado: false };
  if (/(por|cada|\/)\s*lado|c\/l\b|\bxlado/i.test(t)) v.por_lado = true;
  const tok = (t.split(/\s+/)[0] || "").toLowerCase().replace(/,(?=\d)/, ".");
  let rpe = 0, m;
  if ((m = t.match(/@?\s*RPE\s*(\d+(?:[.,]\d)?)/i))) rpe = parseFloat(m[1].replace(",", "."));
  if ((m = t.match(/@\s*(\d+(?:[.,]\d+)?)\s*%/))) v.pct = parseFloat(m[1].replace(",", "."));
  if ((m = t.match(/@\s*(\d+(?:[.,]\d+)?)\s*kg/i))) v.peso = parseFloat(m[1].replace(",", "."));
  const ritmoM = t.match(/@?\s*(?:ritmo\s*)?(\d+[:'´’]\d{2})\s*\/\s*(km|100\s*m)/i);
  const recM = t.match(/\b(?:desc(?:anso)?|rec(?:uperaci[oó]n)?)\.?\s*:?\s*(\d+(?:[.,:'´’]\d+)?)\s*(m\b|metros|min|s\b|seg)?/i);
  if (recM) {
    const n = recM[1], u = (recM[2] || "").toLowerCase();
    if (u === "m" || u === "metros") v.rec_dist = parseFloat(n.replace(",", "."));
    else if (u === "min") v.descanso = leerTiempo(n);
    else if (u === "s" || u === "seg") v.descanso = Math.round(parseFloat(n.replace(",", ".")));
    else v.descanso = leerDescanso(n);
    if (isNaN(v.descanso)) return { error: "no entiendo el descanso «" + recM[0] + "»" };
  }
  if ((m = tok.match(/^(\d+(?:\.\d+)?)(km|m)$/))) v.distancia = parseFloat(m[1]) * (m[2] === "km" ? 1000 : 1);
  else if ((m = tok.match(/^(\d+(?:\.\d+)?)(min|')$/))) v.tiempo = Math.round(parseFloat(m[1]) * 60);
  else if ((m = tok.match(/^(\d+)(s|seg|")$/))) v.tiempo = +m[1];
  else if (/^\d+[:'´’]\d{2}([:'´’]\d{2})?$/.test(tok)) v.tiempo = leerTiempo(tok);
  else if ((m = tok.match(/^(\d+)(?:-(\d+))?(?:reps?)?$/))) { v.reps = +m[1]; if (m[2] && +m[2] > +m[1]) { v.rango_min = +m[1]; v.rango_max = +m[2]; } }
  else if (/^(m[aá]x|amrap|fallo)/.test(tok)) { v.reps = 0; if (/^\s*m[aá]x\s*(s\b|seg|tiempo)/i.test(t)) v.max_tiempo = true; else v.max_reps = true; }
  else return { error: "no entiendo «" + tok + "» (usa 8, máx, 400m, 40min o 3:30)" };
  if (tipo === "movilidad") {
    if (v.distancia) return { error: "en movilidad las series van en repeticiones o tiempo (por ejemplo 2x10 por lado o 3x45s)" };
    return v;
  }
  if (tipo !== "fuerza" && v.reps >= 25) { v.distancia = v.reps; v.reps = 0; }   // «6x1000» en carrera son metros
  // En fuerza también valen series por tiempo (calentamiento en bici, movilidad, plancha…): 1x5min, 3x45s
  if (tipo === "fuerza" && v.distancia) return { error: "en fuerza las series van en repeticiones o tiempo (por ejemplo 3x12 o 3x45s)" };
  if (tipo !== "fuerza" && !v.distancia && !v.tiempo) return { error: "en " + TIPOS[tipo].nombre.toLowerCase() + " las series van en metros o tiempo (por ejemplo 5x1000m o 1x40min)" };
  // RPE en fuerza → % del 1RM con la misma fórmula del 1RM estimado (reps + las que quedan en reserva)
  // (con RPE bajo —calentamiento o movilidad— no se calcula carga)
  if (tipo === "fuerza" && rpe >= 6 && v.reps && !v.pct && !v.peso) v.pct = Math.max(50, Math.min(100, Math.round(100 / (1 + (v.reps + 10 - rpe) / 30))));
  if (ritmoM && v.distancia) v.tiempo = Math.round(leerTiempo(ritmoM[1]) * v.distancia / (/km/i.test(ritmoM[2]) ? 1000 : 100));
  return v;
}
function leerEjercicio(txt, conCuenta) {
  const m = txt.match(/^(.+?)\s*\[([^\]]+)\]\s*:?\s*(.*)$/) || txt.match(/^([^:]+):\s*(.*)$/);
  if (!m) return { error: conCuenta ? "falta «:» entre el ejercicio y las series (por ejemplo «Sentadilla [fuerza]: 4x8»)" : "cada tramo va como «Ejercicio [tipo] 400m»" };
  const nombre = m[1].trim(), conTipo = m.length === 4;
  let resto = (conTipo ? m[3] : m[2]).trim(), nota = "";
  const mn = resto.match(/\s*\b(?:nota|descripci[oó]n)\s*:\s*(.+)$/i);
  if (mn) { nota = mn[1].trim().slice(0, 300); resto = resto.slice(0, mn.index).trim(); }
  const tipo = conTipo ? TIPO_TEXTO[norm(m[2]).replace(/[^a-z]/g, "")] : adivinarTipo(nombre);
  if (!tipo) return { error: "tipo «" + m[2] + "» desconocido (usa fuerza, carrera, natacion o movilidad)" };
  if (!nombre) return { error: "falta el nombre del ejercicio" };
  const series = [];
  for (const parte of resto.split(/\s+\+\s+/)) {
    const c = conCuenta ? parte.match(/^(\d+)\s*[x×]\s*(.+)$/i) : [null, "1", parte];
    if (!c) return { error: "las series van como 4x8, 5x1000m o 1x40min" };
    if (!(+c[1] >= 1 && +c[1] <= 50)) return { error: "entre 1 y 50 series" };
    const v = leerValor(c[2], tipo);
    if (v.error) return v;
    for (let k = 0; k < +c[1]; k++) series.push({ ...v, nota });
  }
  return { ejercicio: nombre.slice(0, 80), tipo, series };
}
function leerRutina(texto) {
  const lineas = String(texto || "").replace(/\r/g, "").split("\n");
  const r = { nombre: "", nota: "", semanas: 0, bloques: [] };
  let semana = null, sesion = null, dentro = false, parteIA = "";
  const fallo = (i, msg) => ({ error: "Línea " + (i + 1) + ": " + msg + ". Dice: «" + lineas[i].trim().slice(0, 90) + "»" });
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i].trim().replace(/^\*\*(.*)\*\*$/, "$1");
    let m;
    if (/^```/.test(l)) { if (dentro && r.bloques.length) break; continue; }
    if ((m = l.match(/^RUTINA\s*:\s*(.+)$/i))) { r.nombre = m[1].trim().slice(0, 60); dentro = true; continue; }
    if (!dentro || !l || /^-{3,}$/.test(l)) continue;   // lo que la IA escriba antes de «RUTINA:» se ignora
    if ((m = l.match(/^NOTA\s*:\s*(.*)$/i))) { r.nota += (r.nota ? " " : "") + m[1].trim(); continue; }
    if ((m = l.match(/^SEMANAS\s*:\s*(\d+)/i))) { r.semanas = Math.min(26, +m[1]); continue; }
    if ((m = l.match(/^[=#\s]*SEMANA\s+(\d+)[=\s:]*$/i))) { semana = { sesiones: [] }; r.bloques.push(semana); sesion = null; continue; }
    if ((m = l.match(/^###\s*(.+)$/)) && sesion) { parteIA = m[1].trim().replace(/[:]+$/, "").slice(0, 40); continue; }   // parte dentro de la sesión
    if ((m = l.match(/^#{1,3}\s*(.+)$/))) {
      parteIA = "";
      const [nom, cuando] = m[1].split("@");
      const dias = [];
      for (const d of (cuando || "").split(/,|\s+y\s+/).map(x => norm(x).slice(0, 3)).filter(Boolean)) {
        const k = DIAS.findIndex(x => x.startsWith(d));
        if (k < 0) return fallo(i, "no reconozco el día «" + d + "» (usa Lunes, Martes…)");
        if (!dias.includes(k)) dias.push(k);
      }
      if (!semana) { semana = { sesiones: [] }; r.bloques.push(semana); }
      sesion = { nombre: nom.trim().slice(0, 50) || "Sesión", dias, items: [] };
      semana.sesiones.push(sesion);
      continue;
    }
    if ((m = l.match(/^[-•*]\s*(.+)$/))) {
      if (!sesion) return fallo(i, "falta antes una sesión que empiece por ## (por ejemplo «## Pierna @ Lunes»)");
      const b = m[1].match(/^(?:BLOQUE|SUPERSERIE)\s*[x×]\s*(\d+)\s*:?\s*(.+)$/i);
      if (b) {
        const rondas = +b[1], tramos = [];
        if (!(rondas >= 1 && rondas <= 50)) return fallo(i, "una superserie se repite entre 1 y 50 veces");
        for (const t of b[2].split("|")) {
          const e = leerEjercicio(t.trim(), false);
          if (e.error) return fallo(i, e.error);
          tramos.push({ ejercicio: e.ejercicio, tipo: e.tipo, series: Array.from({ length: rondas }, () => ({ ...e.series[0] })) });
        }
        sesion.items.push({ bloque: true, seccion: parteIA, tramos });
      } else {
        const e = leerEjercicio(m[1], true);
        if (e.error) return fallo(i, e.error);
        if (/^calentamiento$/i.test(parteIA)) e.series.forEach(v => { v.calentamiento = true; });
        if (/^(m[eé]todo )?bilbo$/i.test(parteIA)) e.series.forEach(v => { v.bilbo = true; });
        sesion.items.push({ ...e, seccion: parteIA });
      }
      continue;
    }
    return fallo(i, "no entiendo esta línea");
  }
  if (!r.nombre) return { error: "Falta la línea «RUTINA: nombre». Copia la respuesta completa de la IA." };
  r.bloques = r.bloques.filter(b => b.sesiones.some(s => s.items.length));
  r.bloques.forEach(b => { b.sesiones = b.sesiones.filter(s => s.items.length); });
  if (!r.bloques.length) return { error: "No hay ninguna sesión con ejercicios (cada sesión empieza por ## y sus ejercicios por -)." };
  r.multi = r.bloques.length > 1;
  r.conDias = r.bloques.some(b => b.sesiones.some(s => s.dias.length));
  return r;
}
// Texto corto de un ejercicio de la rutina: «Press banca 4×8 · 75 % · desc. 2:00»
function textoValor(v, tipo) {
  const base = esDistancia(tipo) ? (v.distancia ? fmtDist(v.distancia) + (v.tiempo ? " en " + fmtTiempo(v.tiempo) : "") : fmtDuracion(v.tiempo))
    : (v.tiempo && !v.reps ? fmtDuracion(v.tiempo) : (v.reps || "máx")) + (v.pct ? " · " + num(v.pct) + " %" : "") + (v.peso ? " · " + num(v.peso) + " kg" : "");
  return base + (descTexto(v) ? " · " + descTexto(v) : "");
}
const textoItemRutina = it => it.bloque
  ? "(" + it.tramos.map(t => t.ejercicio + " " + textoValor(t.series[0], t.tipo)).join(" + ") + ") ×" + it.tramos[0].series.length
  : it.ejercicio + " " + resumenSeriesRutina(it.series, it.tipo);
// Series iguales seguidas se agrupan: «5×1000 m en 4:05»; tramos distintos se enumeran: «1×8 km en 42:40 + 1×6 km en 29:00»
function resumenSeriesRutina(series, tipo) {
  const grupos = [];
  series.forEach(v => { const t = textoValor(v, tipo), u = grupos[grupos.length - 1]; if (u && u.t === t) u.n++; else grupos.push({ t, n: 1 }); });
  return grupos.map(g => g.n + "×" + g.t).join(" + ");
}
const textoDias = dias => dias.map(d => NOMBRES[d].slice(0, 3)).join(", ");
const lunesSiguiente = () => { const hoy = new Date(); return iso(hoy.getDay() === 1 ? lunesDe(hoy) : sumarDias(lunesDe(hoy), 7)); };
const semanasRutina = r => r.semanas || (r.multi ? r.bloques.length : 4);
// Guarda la rutina como plantillas (y, si se pide, un mesociclo que las reparte por los días); los ejercicios que falten se crean
function guardarRutina(r, comoMeso, inicio, semanas, enLista) {
  exigirImportados(r.bloques.flatMap(b => b.sesiones).flatMap(x => x.items));
  const usados = new Set(vivos("plantillas").map(p => norm(p.nombre)));
  const libre = n => { let x = n, k = 2; while (usados.has(norm(x))) x = n + " (" + k++ + ")"; usados.add(norm(x)); return x; };
  const prefijo = r.nombre.split(/[(:·]/)[0].trim();
  const dias = {}, porSemana = [];
  let n = 0;
  r.bloques.forEach((b, w) => {
    const destino = r.multi ? (dias["s" + (w + 1)] = {}) : dias;
    porSemana.push([]);
    b.sesiones.forEach(s => {
      if (enLista) { porSemana[w].push(nuevaEntradaPropia(r.multi ? prefijo + " · S" + (w + 1) + " · " + s.nombre : s.nombre, itemsDesdeImportacion(s.items))); n++; return; }   // v381: en una lista, entradas propias (sin plantillas)
      const id = nuevoId();
      porSemana[w].push(id);
      cambiar("plantillas", { id, nombre: libre(r.multi ? prefijo + " · S" + (w + 1) + " · " + s.nombre : s.nombre), items: itemsDesdeImportacion(s.items), borrado: false }, true);
      n++;
      s.dias.forEach(d => (destino[d] = destino[d] || []).push(id));
    });
  });
  // En una lista de entrenamientos: si el plan cambia cada semana, cada semana va en su bloque
  if (enLista) {
    const fresca = db.listas[enLista.id], items = (fresca.items || []).slice(), antes = [["listas", { ...fresca, items: copiaJson(fresca.items || []) }]];
    if (r.multi) items.push({ grupo: nuevoId(), titulo: r.nombre });
    porSemana.forEach((ids, w) => { if (r.multi) items.push({ sep: nuevoId(), titulo: "Semana " + (w + 1) }); items.push(...ids); });
    cambiar("listas", { ...fresca, items }, true);
    listasAbiertas[fresca.id] = true; escribir("listas-abiertas-v1", listasAbiertas);
    persistir(); pintarPlan();
    avisoDeshacer(n + (n === 1 ? " entreno guardado" : " entrenos guardados") + " en la lista «" + fresca.nombre + "»", antes);   // v381: con Deshacer
    verPestana("listas");
    return;
  }
  if (comoMeso) {
    const id = nuevoId();
    cambiar("mesociclos", { id, nombre: r.nombre, inicio, semanas, dias, progresion: 0, descarga: {}, notas: r.nota || "", borrado: false }, true);
    persistir(); pintarPlan();
    setEstado("Mesociclo «" + r.nombre + "» creado con " + n + " plantillas. Revísalo y pulsa «Guardar y rellenar calendario».");
    abrirMeso(id);
  } else {
    persistir(); pintarPlan();
    setEstado(n + (n === 1 ? " plantilla guardada" : " plantillas guardadas") + " desde «" + r.nombre + "»");
  }
}
// Editor del borrador importado: no escribe en db hasta elegir un destino y guardar.
// Selecciones explícitas solo en memoria; los documentos no pueden proporcionar IDs de catálogo.
const catalogoElegidoIA = new WeakMap();
function claveEjercicioIA(nombre) {
  return norm(nombre).replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
}
function afinidadEjercicioIA(a, b) {
  const x = claveEjercicioIA(a), y = claveEjercicioIA(b);
  if (x === y) return 100;
  const alias = t => t.replace(/\bhorizontal\b/g, "").replace(/\s+/g," ").trim();
  if (x.includes("press banca") && y.includes("press banca") && alias(x) === alias(y)) return 90;
  const palabras = x.split(" ").filter(p => p.length > 2);
  return palabras.filter(p => y.split(" ").includes(p)).length * 10;
}
function catalogoImportacionIA(e) {
  return vivos("ejercicios").filter(x => x.tipo === e.tipo).sort((a,b) => afinidadEjercicioIA(e.ejercicio,b.nombre)-afinidadEjercicioIA(e.ejercicio,a.nombre) || a.nombre.localeCompare(b.nombre));
}
function itemsDesdeImportacion(items) {
  const resolver = e => {
    const id = catalogoElegidoIA.get(e);
    const lista = vivos("ejercicios");
    if (id) {
      if (!lista.some(x => x.id === id && x.tipo === e.tipo)) throw new Error("El ejercicio elegido ya no está disponible. Vuelve a elegirlo.");
      return id;
    }
    return lista.find(x => x.tipo === e.tipo && compacto(x.nombre) === compacto(e.ejercicio))?.id || crearEjercicio(e.ejercicio,e.tipo);
  };
  const copias = new Map();
  return items.map(it => it.bloque
    ? {bloque:true,seccion:it.seccion||"",tramos:it.tramos.map(e => ({ejercicio_id:resolver(e),series:e.series}))}
    : (() => {
      const id=resolver(it), clave=JSON.stringify([id,it.seccion||""]), copia=(copias.get(clave)||0)+1;
      copias.set(clave,copia);
      return {ejercicio_id:id,seccion:it.seccion||"",series:it.series,copia:copia>1?copia:0};
    })());
}
function partesImportacionIA(s) {
  const disponibles = [...new Set(s.items.map(it=>it.seccion||"").concat(s.partesBorrador||[]))];
  s.ordenPartesIA = [...(s.ordenPartesIA||[]).filter(p=>disponibles.includes(p)),...disponibles.filter(p=>!(s.ordenPartesIA||[]).includes(p))];
  s.items.sort((a,b)=>s.ordenPartesIA.indexOf(a.seccion||"")-s.ordenPartesIA.indexOf(b.seccion||""));
  return s.ordenPartesIA;
}
function avisoImportacionIA(texto) {
  $("iaMensaje").textContent = texto;
  $("iaAvisoDias").textContent = texto;
}

const ejerciciosEditandoIA = new WeakSet();
function validarCamposBorradorIA() {
  for (const campo of $("iaVista").querySelectorAll("input, textarea, select")) {
    if (!campo.checkValidity()) {
      for (let p = campo.parentElement; p && p !== $("iaVista"); p = p.parentElement) if (p.tagName === "DETAILS") p.open = true;
      avisoImportacionIA("Revisa el campo marcado antes de continuar."); campo.scrollIntoView({block:"center"}); campo.reportValidity(); return false;
    }
  }
  return true;
}
function vistaRutina(r, cont) {
  cont.textContent = "";
  const repintar = () => vistaRutina(r, cont);
  const boton = (texto, accion, clase = "enlace") => {
    const b = document.createElement("button"); b.type = "button"; b.className = clase;
    b.textContent = texto; b.addEventListener("click", accion); return b;
  };
  const renombrar = async (titulo, valor, aplicar) => {
    if (!validarCamposBorradorIA()) return;
    const ctx = contextoSesion(), nombre = await pedirNombre(titulo, valor);
    try { comprobarSesion(ctx); } catch { return; }
    if (!nombre || rutinaIA !== r) return;
    aplicar(nombre.trim()); repintar();
  };
  const campo = (padre, texto, objeto, clave, numerico = false, entero = false) => {
    const lab = document.createElement("label"); lab.className = "campo"; lab.textContent = texto;
    const input = document.createElement(clave === "nota" ? "textarea" : "input");
    if (numerico) { input.type = "number"; input.min = "0"; input.max = "1000000"; input.step = entero ? "1" : "any"; input.inputMode = "decimal"; }
    else { input.maxLength = clave === "nota" ? 300 : 80; input.required = clave !== "nota"; }
    input.value = objeto[clave] ?? (numerico ? 0 : "");
    input.addEventListener("input", () => {
      input.setCustomValidity(!numerico && input.required && !input.value.trim() ? "Escribe un nombre." : "");
      if (numerico) { if (input.checkValidity()) objeto[clave] = Number(input.value); }
      else { objeto[clave] = input.value; if (clave === "ejercicio") catalogoElegidoIA.delete(objeto); }
    });
    lab.appendChild(input); padre.appendChild(lab); return input;
  };
  const marca = (padre, texto, serie, clave) => {
    const lab = document.createElement("label"); lab.className = "campo chk";
    const input = document.createElement("input"); input.type = "checkbox"; input.checked = !!serie[clave];
    input.addEventListener("change", () => { serie[clave] = input.checked; });
    lab.append(input, document.createTextNode(texto)); padre.appendChild(lab);
  };
  if (r.nota) {
    const info = document.createElement("details"), titulo = document.createElement("summary");
    info.className = "ia-indicaciones"; titulo.textContent = "Indicaciones del documento";
    info.append(titulo, nota(r.nota)); cont.appendChild(info);
  }
  r.bloques.forEach((b, w) => {
    if (r.multi) { const h = document.createElement("p"); h.className = "bc-t"; h.textContent = "Semana " + (w + 1); cont.appendChild(h); }
    b.sesiones.forEach(s => {
      const d = document.createElement("div"); d.className = "rutina-ses";
      const cab = document.createElement("div"); cab.className = "ia-editor-cab";
      const t = document.createElement("b"); t.textContent = s.nombre + (s.dias.length ? " · " + textoDias(s.dias) : "");
      cab.append(t, boton("Cambiar nombre", () => renombrar("Nombre del entreno", s.nombre, n => {
        s.nombre = n.slice(0,60); actualizarDestinoIA();
      }))); d.appendChild(cab);
      const partes = partesImportacionIA(s);
      partes.forEach((parte, posicionParte) => {
        const items = s.items.filter(it => (it.seccion || "") === parte);
        const caja = document.createElement("details"); caja.className = "rutina-parte-det ia-parte-editor"; caja.open = true;
        const summary = document.createElement("summary"); summary.textContent = (parte || "Sin parte") + " · " + plural(contarSeries(items), "serie", "series");
        caja.appendChild(summary);
        const acciones = document.createElement("div"); acciones.className = "ia-editor-acciones";
        acciones.appendChild(boton("Renombrar parte", () => renombrar("Nombre de la parte", parte, n => {
          n = n.slice(0,40);
          if (n !== parte && partes.includes(n)) { $("iaAvisoDias").textContent = "Ya existe una parte con ese nombre. Elige uno diferente."; return; }
          items.forEach((it, posicionEjercicio) => { it.seccion = n; });
          s.partesBorrador = (s.partesBorrador || []).map(p => p === parte ? n : p);
          s.ordenPartesIA = partes.map(p => p === parte ? n : p);
        })));
        [-1,1].forEach(paso => {
          const b = boton(paso < 0 ? "↑ Subir parte" : "↓ Bajar parte", () => {
            if (!validarCamposBorradorIA()) return;
            const orden = [...partes], otro = posicionParte + paso;
            [orden[posicionParte],orden[otro]] = [orden[otro],orden[posicionParte]];
            s.ordenPartesIA = orden; repintar();
          });
          b.disabled = posicionParte + paso < 0 || posicionParte + paso >= partes.length; acciones.appendChild(b);
        });
        if (!items.length) acciones.appendChild(boton("Quitar parte vacía", () => { s.partesBorrador = (s.partesBorrador || []).filter(p => p !== parte); repintar(); }));
        caja.appendChild(acciones);
        items.forEach((it, posicionEjercicio) => {
          const fila = document.createElement("div"); fila.className = "ia-ej-editor";
          const titulo = document.createElement("p"); titulo.textContent = textoItemRutina(it); fila.appendChild(titulo);
          const mover = document.createElement("div"); mover.className = "ia-editor-acciones";
          [-1,1].forEach(paso => {
            const b = boton(paso < 0 ? "↑ Subir ejercicio" : "↓ Bajar ejercicio", () => {
              if (!validarCamposBorradorIA()) return;
              const a = s.items.indexOf(it), b = s.items.indexOf(items[posicionEjercicio+paso]);
              [s.items[a],s.items[b]] = [s.items[b],s.items[a]]; repintar();
            });
            b.disabled = posicionEjercicio+paso < 0 || posicionEjercicio+paso >= items.length; mover.appendChild(b);
          });
          const labMover = document.createElement("label"); labMover.className="campo"; labMover.textContent="Mover a otra parte";
          const destino = document.createElement("select"); destino.appendChild(new Option("Elegir parte…",""));
          partes.forEach((p,i)=>{if(p!==parte)destino.appendChild(new Option(p||"Sin parte",String(i)));});
          destino.addEventListener("change",()=>{
            if(destino.value === "" || !validarCamposBorradorIA())return;
            const nueva = partes[Number(destino.value)];
            s.items.splice(s.items.indexOf(it),1); it.seccion=nueva;
            const ultimo=s.items.map(x=>x.seccion||"").lastIndexOf(nueva); s.items.splice(ultimo+1,0,it);
            if(!s.items.some(x=>(x.seccion||"")===parte)) s.partesBorrador=(s.partesBorrador||[]).filter(p=>p!==parte);
            repintar();
          });
          labMover.appendChild(destino); mover.appendChild(labMover); fila.appendChild(mover);
          // La vinculación está disponible sin desplegar todos los campos de las series.
          (it.bloque ? it.tramos : [it]).forEach(e => {
            const lab = document.createElement("label"); lab.className="campo ia-catalogo";
            lab.appendChild(document.createTextNode("Ejercicio guardado · " + e.ejercicio));
            const sel = document.createElement("select"); sel.setAttribute("aria-label","Vincular " + e.ejercicio);
            const lista = catalogoImportacionIA(e), exacto = lista.find(x=>compacto(x.nombre)===compacto(e.ejercicio));
            sel.appendChild(new Option(puedeCrearEjercicios() ? "Crear si no existe: " + e.ejercicio : "Elegir del catálogo (no se crean ejercicios nuevos)…",""));
            lista.forEach(x=>sel.appendChild(new Option(x.nombre+(afinidadEjercicioIA(e.ejercicio,x.nombre)>=90 ? " (posible coincidencia)" : ""),x.id)));
            sel.value=catalogoElegidoIA.get(e)||exacto?.id||"";
            sel.addEventListener("change",()=>{
              if(!validarCamposBorradorIA())return;
              const elegido=lista.find(x=>x.id===sel.value), anterior=e.ejercicio;
              // La misma denominación importada se vincula también en sus calentamientos y partes.
              r.bloques.flatMap(b=>b.sesiones).flatMap(s=>s.items).flatMap(it=>it.bloque?it.tramos:[it]).forEach(t=>{
                if(t.tipo!==e.tipo || t.ejercicio!==anterior)return;
                if(elegido){t.ejercicio=elegido.nombre;catalogoElegidoIA.set(t,elegido.id);} else catalogoElegidoIA.delete(t);
              }); repintar();
            });
            lab.appendChild(sel); fila.appendChild(lab);
            if(!exacto && lista.some(x=>afinidadEjercicioIA(e.ejercicio,x.nombre)>=90)) {
              const n=document.createElement("p"); n.className="nota"; n.textContent="Hay una posible coincidencia. Elígela arriba si es el mismo ejercicio; las variantes no se unen automáticamente."; fila.appendChild(n);
            }
          });
          const editando = ejerciciosEditandoIA.has(it);
          fila.appendChild(boton(editando ? "Terminar edición" : "Editar ejercicio y series", () => {
            if (!validarCamposBorradorIA()) return;
            if (editando) ejerciciosEditandoIA.delete(it); else ejerciciosEditandoIA.add(it); repintar();
          }, "nav-btn ia-editar-ej"));
          if (editando) {
            const campos = document.createElement("div"); campos.className = "ia-ej-campos";
            (it.bloque ? it.tramos : [it]).forEach(e => {
              campo(campos, "Nombre del ejercicio", e, "ejercicio");
              e.series.forEach((serie, i) => {
                const fs = document.createElement("fieldset"); fs.className = "ia-serie-editor";
                const legend = document.createElement("legend"); legend.textContent = "Serie " + (i + 1); fs.appendChild(legend);
                const grid = document.createElement("div"); grid.className = "ia-serie-campos";
                const camposSerie = e.tipo === "fuerza" ? [["reps","Repeticiones"],["peso","Peso · kg"],["pct","Carga · % RM"],["tiempo","Tiempo · segundos"]]
                  : e.tipo === "movilidad" ? [["reps","Repeticiones"],["tiempo","Tiempo · segundos"]]
                  : [["distancia","Distancia · metros"],["tiempo","Tiempo · segundos"],["rec_dist","Recuperación · metros"]];
                camposSerie.push(["descanso","Descanso · segundos"]);
                if (serie.rango_min || serie.rango_max) camposSerie.push(["rango_min","Repeticiones mínimas"],["rango_max","Repeticiones máximas"]);
                camposSerie.forEach(([k,n]) => campo(grid,n,serie,k,true,["reps","tiempo","descanso","rango_min","rango_max"].includes(k)));
                fs.appendChild(grid);
                marca(fs,"Calentamiento",serie,"calentamiento");
                if (e.tipo === "fuerza") { marca(fs,"Método Bilbo",serie,"bilbo"); marca(fs,"Máximas repeticiones",serie,"max_reps"); }
                marca(fs,"Por lado",serie,"por_lado");
                campo(fs,"Indicaciones",serie,"nota");
                if (!it.bloque && e.series.length > 1) fs.appendChild(boton("Quitar esta serie", () => { e.series.splice(i,1); repintar(); }));
                campos.appendChild(fs);
              });
              if (!it.bloque) campos.appendChild(boton("+ Serie", () => {
                if (!validarCamposBorradorIA()) return;
                e.series.push({ ...e.series[e.series.length-1] }); repintar();
              }));
            });
            fila.appendChild(campos);
          }
          caja.appendChild(fila);
        });
        caja.appendChild(boton("+ Ejercicio", async () => {
          if (!validarCamposBorradorIA()) return;
          const ctx = contextoSesion(), nombre = await pedirNombre("Nombre del ejercicio", "");
          try { comprobarSesion(ctx); } catch { return; }
          if (!nombre || rutinaIA !== r) return;
          const tipo = adivinarTipo(nombre), valor = { peso:0,reps:tipo === "fuerza" ? 10 : 0,distancia:0,tiempo:0,descanso:0,nota:"",calentamiento:/^calentamiento$/i.test(parte) };
          const it = { ejercicio:nombre.slice(0,80),tipo,seccion:parte,series:[valor] };
          s.items.push(it); ejerciciosEditandoIA.add(it); repintar();
        }));
        d.appendChild(caja);
      });
      d.appendChild(boton("+ Parte", () => renombrar("Nombre de la nueva parte", "", n => {
        n = n.slice(0,40);
        if (partes.includes(n)) { $("iaAvisoDias").textContent = "Ya existe esa parte."; return; }
        (s.partesBorrador = s.partesBorrador || []).push(n);
        // El calentamiento nuevo empieza arriba; después el usuario puede moverlo libremente.
        s.ordenPartesIA = /^calentamiento\b/i.test(n) ? [n,...partes] : [...partes,n];
      })));
      cont.appendChild(d);
    });
  });
}

// Rutinas de ejemplo (sugerencias generales)
const RUTINAS_TIPO = [
`RUTINA: Cuerpo completo 3 días
SEMANAS: 8
NOTA: Para quien empieza o vuelve a entrenar. Usa un peso con el que te sobren 2 o 3 repeticiones; cuando completes todas las series con buena técnica, sube 2,5 kg (1 o 2 kg en los ejercicios pequeños).
## Cuerpo completo A @ Lunes, Viernes
- Sentadilla [fuerza]: 3x8 @RPE7 desc 2:00
- Press banca [fuerza]: 3x8 @RPE7 desc 2:00
- Remo con barra [fuerza]: 3x10 @RPE7 desc 1:30
- Zancadas [fuerza]: 2x10 desc 1:00
## Cuerpo completo B @ Miércoles
- Peso muerto rumano [fuerza]: 3x8 @RPE7 desc 2:00
- Press militar [fuerza]: 3x8 @RPE7 desc 1:30
- Jalón al pecho [fuerza]: 3x10 @RPE7 desc 1:30
- Hip thrust [fuerza]: 3x10 desc 1:30`,
`RUTINA: Torso / Pierna 4 días
SEMANAS: 6
NOTA: Para quien ya entrena con regularidad. RPE 8 es dejar unas 2 repeticiones en reserva. Sube el peso cuando hagas todas las repeticiones; si te estancas dos semanas seguidas, haz una semana de descarga.
## Torso A @ Lunes
- Press banca [fuerza]: 4x6 @RPE8 desc 2:30
- Remo con barra [fuerza]: 4x8 @RPE8 desc 2:00
- Press militar [fuerza]: 3x8 @RPE8 desc 2:00
- Dominadas [fuerza]: 3xmáx desc 2:00
- Curl de bíceps [fuerza]: 2x12 desc 1:00
## Pierna A @ Martes
- Sentadilla [fuerza]: 4x6 @RPE8 desc 3:00
- Peso muerto rumano [fuerza]: 3x8 @RPE8 desc 2:00
- Zancadas [fuerza]: 3x10 desc 1:30
- Curl femoral [fuerza]: 3x12 desc 1:00
## Torso B @ Jueves
- Press inclinado con mancuernas [fuerza]: 4x10 @RPE8 desc 2:00
- Jalón al pecho [fuerza]: 4x10 @RPE8 desc 1:30
- Fondos [fuerza]: 3xmáx desc 1:30
- Elevaciones laterales [fuerza]: 3x15 desc 1:00
- Extensión de tríceps [fuerza]: 2x12 desc 1:00
## Pierna B @ Viernes
- Peso muerto [fuerza]: 3x5 @RPE8 desc 3:00
- Prensa [fuerza]: 3x10 @RPE8 desc 2:00
- Hip thrust [fuerza]: 3x10 desc 1:30
- Gemelos [fuerza]: 3x15 desc 1:00`,
`RUTINA: Empezar a correr (0 a 5 km)
NOTA: Para quien no corre o lleva mucho sin hacerlo. Trota a un ritmo al que puedas hablar. Si una semana se te hace muy dura, repítela antes de pasar a la siguiente.
SEMANA 1
## Correr y caminar @ Lunes, Miércoles, Sábado
- Caminar [carrera]: 1x5min
- SUPERSERIE x8: Trote suave [carrera] 1min | Caminar [carrera] 1:30
SEMANA 2
## Correr y caminar @ Lunes, Miércoles, Sábado
- Caminar [carrera]: 1x5min
- SUPERSERIE x6: Trote suave [carrera] 2min | Caminar [carrera] 2min
SEMANA 3
## Correr y caminar @ Lunes, Miércoles, Sábado
- Caminar [carrera]: 1x5min
- SUPERSERIE x5: Trote suave [carrera] 3min | Caminar [carrera] 1:30
SEMANA 4
## Correr y caminar @ Lunes, Miércoles, Sábado
- Caminar [carrera]: 1x5min
- SUPERSERIE x4: Trote suave [carrera] 5min | Caminar [carrera] 2min
SEMANA 5
## Correr y caminar @ Lunes, Miércoles, Sábado
- Caminar [carrera]: 1x5min
- SUPERSERIE x3: Trote suave [carrera] 8min | Caminar [carrera] 2min
SEMANA 6
## Correr y caminar @ Lunes, Miércoles, Sábado
- Caminar [carrera]: 1x5min
- SUPERSERIE x2: Trote suave [carrera] 12min | Caminar [carrera] 2min
SEMANA 7
## Trote continuo @ Lunes, Miércoles, Sábado
- Caminar [carrera]: 1x5min
- Trote suave [carrera]: 1x25min
SEMANA 8
## Trote continuo @ Lunes, Miércoles, Sábado
- Caminar [carrera]: 1x5min
- Trote suave [carrera]: 1x30min`,
`RUTINA: Series típicas de carrera
NOTA: Sesiones sueltas para guardar como plantilla. Con datos en Marcas, la app te propone el ritmo de cada serie según tu forma.
## Series 400 m
- Calentamiento carrera [carrera]: 1x15min
- Series 400 m [carrera]: 8x400m rec 1:30
- Trote de recuperación [carrera]: 1x10min
## Series 1000 m
- Calentamiento carrera [carrera]: 1x15min
- Series 1000 m [carrera]: 5x1000m rec 2:00
- Trote de recuperación [carrera]: 1x10min
## Fartlek
- Calentamiento carrera [carrera]: 1x10min
- SUPERSERIE x6: Fartlek [carrera] 2min | Trote de recuperación [carrera] 1min
- Trote de recuperación [carrera]: 1x10min
## Umbral
- Calentamiento carrera [carrera]: 1x15min
- Umbral [carrera]: 3x8min rec 2:00
- Trote de recuperación [carrera]: 1x10min`
].map(leerRutina);
function pintarRutinas() {
  const cont = $("listaRutinas");
  cont.textContent = "";
  RUTINAS_TIPO.forEach(r => {
    const sesiones = r.bloques.reduce((a, b) => a + b.sesiones.length, 0);
    cont.appendChild(tarjeta(r.nombre, [r.multi ? r.bloques.length + " semanas que van cambiando" : sesiones + (sesiones === 1 ? " sesión" : " sesiones") + (r.conDias ? " · " + semanasRutina(r) + " semanas" : ""), r.nota], () => abrirRutina(r)));
  });
}
function abrirRutina(r) {
  abrirIA("vista");
  rutinaIA = r;
  $("iaVistaTit").textContent = r.nombre;
  pintarVistaIA();
}

// ---------- Crear con IA: prompt listo para copiar y lectura de la respuesta ----------
const OBJETIVOS_IA = { fuerza: "ganar fuerza", hipertrofia: "ganar masa muscular (hipertrofia)", "1k": "mejorar mi marca en 1 km", "2k": "mejorar mi marca en 2 km", "5k": "preparar una carrera de 5 km", "10k": "preparar una carrera de 10 km", media: "preparar una media maratón (21,1 km)", maraton: "preparar un maratón (42,2 km)", combinado: "combinar fuerza y carrera" };
const CARRERA_IA = { "1k": 1000, "2k": 2000, "5k": 5000, "10k": 10000, media: 21097, maraton: 42195 };
const EJEMPLO_SESION_IA = `RUTINA: Pierna 60 min
NOTA: Nivel intermedio, RPE 7-8. Si te sobran repeticiones, sube 2,5 kg la próxima vez.
## Pierna
### Calentamiento
- Bicicleta estática [fuerza]: 1x5min
- Movilidad de cadera 90/90 [movilidad]: 2x8 por lado
- Movilidad de tobillo en pared [movilidad]: 2x10 por lado
- Puente de glúteo [fuerza]: 2x12
### Parte principal
- Sentadilla [fuerza]: 4x6 @RPE8 desc 2:30
- Peso muerto rumano [fuerza]: 3x8-10 @RPE7 desc 2:00
- Zancadas [fuerza]: 3x10 por lado @RPE7 desc 1:30
### Vuelta a la calma
- Estiramiento de cuádriceps [movilidad]: 1x30s por lado`;
const EJEMPLO_IA = `RUTINA: Fuerza y carrera 3 días
SEMANAS: 6
NOTA: Para nivel intermedio. Sube 2,5 kg cuando completes todas las series.
## Fuerza @ Lunes, Jueves
### Calentamiento
- Movilidad torácica en cuadrupedia [movilidad]: 2x8 por lado
- Movilidad de cadera 90/90 [movilidad]: 2x8 por lado
### Parte principal
- Sentadilla [fuerza]: 4x6 @RPE8 desc 2:30
- Press banca [fuerza]: 4x8-10 @75% desc 2:00
- Dominadas [fuerza]: 3xmáx desc 2:00
## Series @ Miércoles
### Calentamiento
- Calentamiento carrera [carrera]: 1x15min
- Movilidad dinámica de cadera [movilidad]: 1x10 por lado
### Parte principal
- Series 1000 m [carrera]: 5x1000m @4:10/km rec 2:00
- SUPERSERIE x4: Series 200 m [carrera] 200m | Trote de recuperación [carrera] 200m
## Rodaje @ Sábado
- Rodaje [carrera]: 1x45min`;
// ---------- Prompt basado en un mesociclo, una lista o tus últimas semanas ----------
// Resume lo anterior como texto corto para la otra IA: estructura (días, partes, ejercicios y series) y cómo progresaste
function lineasItemsIA(items) {
  const out = []; let parte = null;
  items.forEach(it => {
    const sec = it.seccion || "";
    if (sec !== parte) { if (sec) out.push("### " + sec); parte = sec; }
    if (it.bloque) out.push("- SUPERSERIE x" + Math.max(1, ...(it.tramos || []).map(t => t.series.length)) + ": " + (it.tramos || []).map(t => nombreEj(t.ejercicio_id) + " [" + tipoDe(t.ejercicio_id) + "] " + textoValor(t.series[0] || {}, tipoDe(t.ejercicio_id))).join(" | "));
    else if (ejercicioVivo(it.ejercicio_id)) out.push("- " + nombreEj(it.ejercicio_id) + " [" + tipoDe(it.ejercicio_id) + "]: " + resumenSeriesRutina(it.series, tipoDe(it.ejercicio_id)) + (it.series[0] && it.series[0].nota ? " nota: " + it.series[0].nota : ""));
  });
  return out;
}
// Sesiones de una semana a partir de sus series (por día y entreno)
function sesionesDeSeries(series) {
  const out = [];
  [...new Set(series.map(s => s.fecha))].sort().forEach(f => {
    const delDia = series.filter(s => s.fecha === f).sort(ordenSerie);
    [...new Set(delDia.map(s => s.grupo || ""))].forEach(g => {
      out.push("## " + (g || "Sesión") + " @ " + diaSemana(f));
      out.push(...lineasItemsIA(itemsDe(delDia.filter(s => (s.grupo || "") === g))));
    });
  });
  return out;
}
// Cómo progresó cada ejercicio de fuerza: la primera y la última vez que lo hiciste
function progresionDeSeries(series) {
  const hechas = series.filter(s => hecha(s) && tipoDe(s.ejercicio_id) === "fuerza");
  const ejs = [...new Set(hechas.map(s => s.ejercicio_id))].slice(0, 16);
  return ejs.map(id => {
    const deEj = hechas.filter(s => s.ejercicio_id === id), fechas = [...new Set(deEj.map(s => s.fecha))].sort();
    const txt = f => resumenSeriesRutina(deEj.filter(s => s.fecha === f).sort(ordenSerie).map(valores), "fuerza");
    return "- " + nombreEj(id) + ": " + (fechas.length > 1 ? fechaCorta(fechas[0]) + " " + txt(fechas[0]) + " → " + fechaCorta(fechas[fechas.length - 1]) + " " + txt(fechas[fechas.length - 1]) : fechaCorta(fechas[0]) + " " + txt(fechas[0]));
  });
}
function referenciaIA(val) {
  if (!val) return null;
  if (val.startsWith("m:")) {
    const m = db.mesociclos[val.slice(2)];
    if (!m || m.borrado) return null;
    const ss = seriesVivas().filter(s => s.meso_id === m.id);
    const sem1 = m.inicio ? ss.filter(s => s.fecha < iso(sumarDias(lunesDe(deIso(m.inicio)), 7))) : [];
    return { titulo: "Mi mesociclo anterior «" + m.nombre + "» (" + n0(m.semanas) + " semanas" + (m.inicio ? " desde el " + fechaCorta(m.inicio) : "") + (n0(m.progresion) ? ", +" + num(m.progresion) + " kg por semana" : "") + ")",
      estructura: sesionesDeSeries(sem1.length ? sem1 : ss.slice(0, 60)), progreso: progresionDeSeries(ss), notas: m.notas || "" };
  }
  if (val.startsWith("l:")) {
    const l = db.listas[val.slice(2)];
    if (!l || l.borrado) return null;
    const lineas = [];
    let sepAnt = null;
    recorrerLista(l).forEach(({ p, sep }) => {
      if (sep && sep !== sepAnt) { lineas.push("SEMANA/BLOQUE: " + (sep.titulo || "")); sepAnt = sep; }
      lineas.push("## " + p.nombre, ...lineasItemsIA(p.items || []));
    });
    const ids = new Set(entrenosDeLista(l).flatMap(p => (p.items || []).flatMap(it => it.bloque ? (it.tramos || []).map(t => t.ejercicio_id) : [it.ejercicio_id])));
    const hace = iso(sumarDias(new Date(), -84));
    return { titulo: "Mi lista de entrenamientos «" + l.nombre + "»", estructura: lineas.slice(0, 140), progreso: progresionDeSeries(seriesVivas().filter(s => ids.has(s.ejercicio_id) && s.fecha >= hace)) };
  }
  const n = val === "u8" ? 8 : 4, desde = iso(sumarDias(new Date(), -7 * n)), hoy = iso(new Date());
  const ss = seriesVivas().filter(s => s.fecha >= desde && s.fecha <= hoy && hecha(s));
  // La estructura: la semana más reciente con entrenamientos
  const ult = ss.length ? iso(lunesDe(deIso(ss.map(s => s.fecha).sort().pop()))) : "";
  return { titulo: "Lo que he entrenado las últimas " + n + " semanas", estructura: sesionesDeSeries(ss.filter(s => s.fecha >= ult)), progreso: progresionDeSeries(ss) };
}
const MODOS_REF = {
  variantes: "Mantén la estructura (días, tipo de sesión, partes, número de ejercicios y volumen parecidos), pero cambia los ejercicios por VARIANTES que trabajen el mismo patrón de movimiento y los mismos músculos: otro agarre, implemento, ángulo o versión unilateral (por ejemplo press banca → press inclinado con mancuernas, sentadilla → sentadilla frontal o búlgara, remo con barra → remo en polea o con mancuerna). Ajusta las cargas e intensidades a partir de mis resultados.",
  progresar: "Continúa la progresión con los mismos ejercicios principales: sube cargas, repeticiones o series según lo que hice; si algún ejercicio se estancó, cámbialo por una variante parecida.",
  nuevo: "Hazme algo con otro enfoque, sin repetir los ejercicios principales, usando lo anterior para saber de dónde parto (nivel, volumen que tolero y cargas)."
};
function bloqueReferenciaIA() {
  const ref = referenciaIA($("iaRef").value);
  if (!ref) return [];
  const out = ["Toma como referencia " + ref.titulo.charAt(0).toLowerCase() + ref.titulo.slice(1) + ". " + MODOS_REF[$("iaRefModo").value || "variantes"]];
  if (ref.notas) out.push("Notas que tenía: " + ref.notas);
  if (ref.estructura.length) out.push("Estructura de referencia:", ...ref.estructura);
  else out.push("(No hay entrenamientos apuntados en esa referencia.)");
  if (ref.progreso.length) out.push("Cómo me fue (primera → última vez):", ...ref.progreso);
  return out.concat("");
}
// Opciones de «Basado en»: tus mesociclos, tus listas y tus últimas semanas
function pintarRefIA() {
  const sel = $("iaRef"), antes = sel.value;
  sel.textContent = "";
  const op = (v, t) => { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); };
  op("", "Nada: desde cero");
  vivos("mesociclos").sort((a, b) => (b.inicio || "").localeCompare(a.inicio || "")).forEach(m => op("m:" + m.id, "Mesociclo · " + m.nombre + (m.inicio ? " (" + fechaCorta(m.inicio) + ")" : "")));
  listasOrdenadas().forEach(l => op("l:" + l.id, "Lista · " + l.nombre));
  op("u4", "Mis últimas 4 semanas");
  op("u8", "Mis últimas 8 semanas");
  sel.value = [...sel.options].some(o => o.value === antes) ? antes : "";
  $("iaRefModoL").hidden = !sel.value;
}
$("iaRef").addEventListener("change", () => {
  // Un mesociclo de referencia propone sus semanas y días
  const v = $("iaRef").value;
  if (v.startsWith("m:") && db.mesociclos[v.slice(2)]) {
    const m = db.mesociclos[v.slice(2)], dd = [...new Set(seriesVivas().filter(s => s.meso_id === m.id).map(s => diaSemana(s.fecha)))];
    if (n0(m.semanas)) $("iaSemanas").value = n0(m.semanas);
    if (dd.length) $("iaDias").value = dd.length;
  }
  pintarCamposIA();
});
$("iaRefModo").addEventListener("change", pintarCamposIA);
function textoPrompt() {
  if (docIA) return textoPromptDocumento();
  if ($("iaModo").value === "sesion") return textoPromptSesion();
  const g = id => $(id).value.trim(), obj = g("iaObjetivo");
  const f = rendimiento().forma;
  const rms = vivos("ejercicios").filter(e => tipoDe(e.id) === "fuerza" && rmReferencia(e.id) > 0)
    .sort((a, b) => rmReferencia(b.id) - rmReferencia(a.id)).slice(0, 8).map(e => e.nombre + " " + num(rmReferencia(e.id)) + " kg");
  const corre = !!CARRERA_IA[obj] || obj === "combinado", carrera = CARRERA_IA[obj];
  // Marcas previstas (VDOT y Riegel desde tu mejor marca) para que la IA ajuste el plan a tu nivel real
  const marcas = marcasDe("carrera"), ref = marcas.filter(m => m.d >= 1000).sort((x, y) => vdotDe(y.d, y.t) - vdotDe(x.d, x.t))[0];
  const previstas = f ? [250, 1000, 2000, 5000, 10000, 21097, 42195].map(d => nombreDist(d) + " " + fmtTiempo(tiempoPrevisto(f.vdot, d)) + (ref ? " (Riegel " + fmtTiempo(ref.t * Math.pow(d / ref.d, 1.06)) + ")" : "")).join(", ") : "";
  const fechaCarrera = g("iaFechaCarrera"), semanasHasta = fechaCarrera ? Math.max(1, Math.round((deIso(fechaCarrera) - lunesDe(new Date())) / 6048e5)) : 0;
  const datos = [
    "Objetivo: " + OBJETIVOS_IA[obj] + (g("iaMeta") ? " (" + g("iaMeta") + ")" : ""),
    "Días por semana: " + (g("iaDias") || 3),
    "Nivel: " + g("iaNivel"),
    "Duración: " + (semanasHasta || g("iaSemanas") || 4) + " semanas" + (semanasHasta ? " (la carrera es el " + fechaCorta(fechaCarrera) + ")" : ""),
    carrera && g("iaMarca") && "Marca objetivo en la carrera: " + g("iaMarca"),
    carrera && previstas && "Mis marcas previstas ahora: " + previstas,
    "Material: " + (g("iaMaterial") || "gimnasio completo"),
    g("iaLimites") && "Limitaciones: " + g("iaLimites"),
    obj !== "5k" && obj !== "10k" && rms.length && "Mis 1RM aproximados: " + rms.join(", "),
    molestiasActivas().length && "Molestias o lesiones que tengo ahora (adapta el plan para no agravarlas): " + molestiasActivas().map(m => m.zona + (m.descripcion ? " (" + m.descripcion + ")" : "")).join("; "),
    corre && f && "Mis ritmos de carrera actuales por km: " + ZONAS.map(([n, fr]) => n.split(" (")[0] + " " + fmtTiempo(ritmoZona(f.vdot, fr))).join(", ") + " (VDOT " + num(Math.round(f.vdot)) + "). Usa estos ritmos."
  ].filter(Boolean);
  return ["Actúa como entrenador. Diséñame un plan de entrenamiento con estos datos:", ...datos.map(d => "- " + d), "", ...bloqueReferenciaIA(),
    "Responde SOLO con el plan dentro de un bloque de código, sin texto fuera, en este formato exacto (una app lo lee automáticamente):",
    "```", EJEMPLO_IA, "```",
    "Reglas del formato:",
    "- Empieza por «RUTINA: nombre». Después, «NOTA:» con una o dos frases sobre para quién es y cómo progresar.",
    "- Si todas las semanas son iguales, pon «SEMANAS: número» y escribe las sesiones una sola vez. Si el plan cambia cada semana, escribe «SEMANA 1», «SEMANA 2»… y debajo las sesiones de esa semana.",
    "- Cada sesión empieza por «## Nombre @ Día» (Lunes, Martes, Miércoles, Jueves, Viernes, Sábado o Domingo; varios días separados por comas).",
    "- Un ejercicio por línea: «- Nombre [tipo]: series». El tipo es fuerza, carrera, natacion o movilidad (estiramientos y movilidad). Usa nombres de ejercicios comunes en español.",
    "- Series: 4x8 (repeticiones), 4x8-12 (ventana de repeticiones), 3xmáx, 5x1000m, 8x100m, 1x40min, 6x2min. En fuerza también por tiempo: 1x5min (bici de calentamiento), 3x45s (plancha). En movilidad: 2x10 por lado, 2x30s por lado.",
    "- Intensidad: @RPE8 o @75% (del 1RM) en fuerza, @4:30/km en carrera, @1:50/100m en natación. No pongas kilos fijos.",
    "- Descanso: «desc 2:00» o «desc 90» (segundos). En carrera y natación la recuperación también puede ir en metros: «rec 200m».",
    "- Indicaciones de un ejercicio (tempo, tipo de banda o resistencia, EEP/RIR, pausas…): al final de su línea, «nota: …». Ejemplo: «- Sentadilla [fuerza]: 4x6 @RPE8 nota: Tempo 3-1-1-0».",
    "- Tramos que se repiten seguidos: «- SUPERSERIE x4: Ejercicio [tipo] 400m rec 200m | Ejercicio [tipo] 200m».",
    "- Divide cada sesión en partes con una línea «### Calentamiento», «### Parte principal» y, si encaja, «### Vuelta a la calma» antes de sus ejercicios.",
    "- El calentamiento incluye movilidad [movilidad] de las articulaciones que se van a trabajar ese día (por ejemplo cadera y tobillo para pierna, hombro y columna torácica para torso, o movilidad dinámica antes de correr) y, si encaja, otros ejercicios: bici o trote suave, activación, técnica o series de aproximación [fuerza]. La vuelta a la calma puede llevar estiramientos [movilidad].",
    "- Tirada larga con ritmos distintos por tramos, en una línea: «- Tirada larga [carrera]: 1x8km @5:20/km + 1x6km @4:50/km + 1x2km @5:30/km».",
    carrera && "- Como el plan prepara una carrera, escribe «SEMANA 1», «SEMANA 2»… hasta la última, que es la de la carrera, con progresión, semanas de descarga y un tapering (menos volumen, algo de ritmo de carrera) en las 1–2 semanas previas. La carrera va como «## Carrera @ Día» con «- " + nombreDist(carrera) + " [carrera]: 1x" + (carrera / 1000).toString().replace(".", ",") + "km @ritmo»."].filter(Boolean).join("\n");
}
// Un solo entrenamiento: tipo de sesión, duración, nivel, material, intensidad y molestias
function textoPromptSesion() {
  const g = id => $(id).value.trim(), f = rendimiento().forma;
  const tipo = g("iaSesTipo") === "otro" ? g("iaSesOtro") || "sesión libre" : $("iaSesTipo").selectedOptions[0].textContent;
  const esCarrera = /carrera|series|umbral|rodaje|tirada/i.test(tipo);
  const rms = vivos("ejercicios").filter(e => tipoDe(e.id) === "fuerza" && rmReferencia(e.id) > 0)
    .sort((a, b) => rmReferencia(b.id) - rmReferencia(a.id)).slice(0, 8).map(e => e.nombre + " " + num(rmReferencia(e.id)) + " kg");
  const datos = [
    "Tipo de sesión: " + tipo,
    "Duración aproximada: " + g("iaDuracion") + " minutos",
    "Nivel: " + g("iaNivel"),
    "Intensidad: " + $("iaIntensidad").selectedOptions[0].textContent,
    "Material: " + (g("iaMaterial") || "gimnasio completo"),
    g("iaLimites") && "Limitaciones: " + g("iaLimites"),
    !esCarrera && rms.length && "Mis 1RM aproximados: " + rms.join(", "),
    molestiasActivas().length && "Molestias o lesiones que tengo ahora (adapta la sesión para no agravarlas): " + molestiasActivas().map(m => m.zona + (m.descripcion ? " (" + m.descripcion + ")" : "")).join("; "),
    esCarrera && f && "Mis ritmos de carrera actuales por km: " + ZONAS.map(([n, fr]) => n.split(" (")[0] + " " + fmtTiempo(ritmoZona(f.vdot, fr))).join(", ") + " (VDOT " + num(Math.round(f.vdot)) + "). Usa estos ritmos."
  ].filter(Boolean);
  return ["Actúa como entrenador. Diséñame UN SOLO entrenamiento (una sesión) con estos datos:", ...datos.map(d => "- " + d), "", ...bloqueReferenciaIA(),
    "Responde SOLO con la sesión dentro de un bloque de código, sin texto fuera, en este formato exacto (una app lo lee automáticamente):",
    "```", EJEMPLO_SESION_IA, "```",
    "Reglas del formato:",
    "- Empieza por «RUTINA: nombre» y «NOTA:» con una o dos frases. Después UNA sola línea «## Nombre de la sesión» (sin día).",
    "- Un ejercicio por línea: «- Nombre [tipo]: series». El tipo es fuerza, carrera, natacion o movilidad (estiramientos y movilidad). Incluye calentamiento y vuelta a la calma si encajan.",
    "- Series: 4x8, 4x8-12 (ventana de repeticiones), 3xmáx, 5x1000m, 8x100m, 1x40min, 6x2min. Intensidad: @RPE8 o @75% en fuerza, @4:30/km en carrera, @1:50/100m en natación.",
    "- Calentamiento o isométricos por tiempo: «- Bicicleta estática [fuerza]: 1x5min», «- Plancha [fuerza]: 3x45s».",
    "- Movilidad y estiramientos en repeticiones o tiempo, y «por lado» si se hace a cada lado: «- Movilidad de cadera 90/90 [movilidad]: 2x8 por lado», «- Estiramiento de isquios [movilidad]: 2x30s por lado».",
    "- Descanso: «desc 2:00» o «desc 90»; en carrera y natación también «rec 200m».",
    "- Indicaciones (tempo, banda, EEP/RIR, pausas…): al final de la línea del ejercicio, «nota: …». Ejemplo: «- Remo con banda [fuerza]: 3x12 nota: Banda roja, tempo 2-0-1-1».",
    "- Divide la sesión en partes con una línea «### Calentamiento», «### Parte principal» y «### Vuelta a la calma» antes de sus ejercicios.",
    "- El calentamiento incluye movilidad [movilidad] de las articulaciones que se van a trabajar (cadera y tobillo para pierna, hombro y columna torácica para torso, movilidad dinámica antes de correr) y, si encaja, otros ejercicios: bici o trote suave, activación, técnica o series de aproximación [fuerza]. La vuelta a la calma puede llevar estiramientos [movilidad].",
    "- Tramos que se repiten: «- SUPERSERIE x4: Ejercicio [tipo] 400m rec 200m | Ejercicio [tipo] 200m». Tirada por tramos: «- Tirada larga [carrera]: 1x8km @5:20/km + 1x6km @4:50/km»."].filter(Boolean).join("\n");
}
// ---------- Importar un documento de entrenamiento (PDF, Word, Excel, CSV, texto o foto) ----------
let docIA = null;   // { nombre, texto, sinTexto } mientras el prompt es para convertir un documento
const LECTORES_DOCUMENTOS = {
  "./vendor/mammoth.browser.min.js": "sha384-8NWE3bZDrmRI4IePMoQaEoLhAQ1MmRMJkdNgnGiHRFanTqsFKr0TmK6aSZvFJ/PO",
  "./vendor/xlsx.full.min.js": "sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT"
};
const lectoresCargando = new Map();
function cargarScript(url) {
  if (!Object.prototype.hasOwnProperty.call(LECTORES_DOCUMENTOS, url)) return Promise.reject(new Error("Lector de documentos no autorizado."));
  if (lectoresCargando.has(url)) return lectoresCargando.get(url);
  const promesa = new Promise((ok, mal) => {
    const sc = document.createElement("script");
    sc.integrity = LECTORES_DOCUMENTOS[url]; sc.crossOrigin = "anonymous";
    sc.onload = ok;
    sc.onerror = () => { sc.remove(); lectoresCargando.delete(url); mal(new Error("No se ha podido cargar el lector. Comprueba la conexión y vuelve a intentarlo.")); };
    sc.src = url; document.head.appendChild(sc);
  });
  lectoresCargando.set(url, promesa);
  return promesa;
}
async function textoDocumento(f) {
  if (f.size > 20 * 1024 * 1024) throw new Error("El documento supera los 20 MB. Divide el archivo antes de importarlo.");
  const n = f.name.toLowerCase();
  if (/^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/.test(n)) return "";
  if (/\.pdf$/.test(n) || f.type === "application/pdf") {
    const pdfjsLib = await import("./vendor/pdf.min.mjs");
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", location.href).href;
    const cargaPDF = pdfjsLib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false, enableScripting: false });
    try {
    const pdf = await cargaPDF.promise, partes = [];
    for (let i = 1; i <= Math.min(pdf.numPages, 40); i++) {
      const c = await (await pdf.getPage(i)).getTextContent();
      // Une los trozos por líneas (cambia la altura del texto = línea nueva)
      let linea = "", y = null;
      c.items.forEach(it => { const yy = Math.round(it.transform[5]); if (y !== null && Math.abs(yy - y) > 2) { partes.push(linea); linea = ""; } linea += (linea && !linea.endsWith(" ") ? " " : "") + it.str; y = yy; });
      partes.push(linea, "");
    }
    return partes.join("\n");
    } finally { await cargaPDF.destroy(); }
  }
  if (/\.docx$/.test(n)) {
    await cargarScript("./vendor/mammoth.browser.min.js");
    return (await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() }, { externalFileAccess: false })).value;
  }
  if (/\.(xlsx|xls|ods)$/.test(n)) {
    await cargarScript("./vendor/xlsx.full.min.js");
    const lib = XLSX.read(await f.arrayBuffer());
    return lib.SheetNames.map(h => "## Hoja «" + h + "»\n" + XLSX.utils.sheet_to_csv(lib.Sheets[h], { FS: " | " }).replace(/(\s*\|\s*)+$/gm, "")).join("\n\n");
  }
  return f.text();
}
async function importarDocumento(f) {
  const ctx = contextoSesion();
  setEstado("Leyendo «" + f.name + "»…");
  let texto = "";
  try { texto = (await textoDocumento(f) || "").replace(/\r/g, "").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim(); }
  catch (e) { setEstado(e.message || "No se ha podido leer el documento.", true); return; }
  try { comprobarSesion(ctx); } catch { return; }
  abrirIA(texto.trim() ? "pegar" : "prompt");
  docIA = { nombre: f.name, texto: texto.slice(0, 15000), cortado: texto.length > 15000, sinTexto: !texto.trim() };
  if (texto.trim()) {
    $("iaRespuesta").value = prepararTextoImportado(texto, f.name);
    $("iaDocumentoAyuda").hidden = false;
    $("iaRevisar").click();
    setEstado("Documento leído. Revisa el texto y el entreno antes de guardarlo.");
  } else {
    pintarCamposIA();
    setEstado("El archivo no contiene texto extraíble. Puedes adjuntarlo a tu IA con el prompt preparado.");
  }
}
function textoPromptDocumento() {
  const d = docIA, formato = (() => { const p = docIA; docIA = null; const t = textoPrompt(); docIA = p; return t.slice(t.indexOf("Responde SOLO")); })();
  return ["Actúa como entrenador. " + (d.sinTexto ? "Te adjunto en este mismo mensaje un documento («" + d.nombre + "», foto o PDF escaneado) con un plan o un entrenamiento." : "Este es el texto de un documento («" + d.nombre + "») con un plan o un entrenamiento."),
    "Conviértelo a mi formato SIN inventar nada: respeta los ejercicios, series, repeticiones, cargas, distancias, ritmos, descansos, días y semanas que indica. Si algo no aparece, déjalo con la opción más prudente. Si el plan cambia cada semana, usa «SEMANA 1», «SEMANA 2»…; si todas son iguales, «SEMANAS: número». Si es un solo entrenamiento, una sola sesión sin día.",
    d.sinTexto ? "" : "Documento:\n<<<\n" + d.texto + (d.cortado ? "\n[… el documento sigue; convierte al menos esta parte]" : "") + "\n>>>", "", formato].filter(x => x !== "").join("\n");
}
function pintarCamposIA() {
  $("iaPrompt").classList.toggle("con-doc", !!docIA);
  $("iaDocNota").hidden = !docIA;
  if (docIA) $("iaDocNota").textContent = docIA.sinTexto
    ? "📄 «" + docIA.nombre + "» no tiene texto que la app pueda leer (foto o PDF escaneado). Copia el prompt y pégalo en ChatGPT, Claude u otra IA adjuntando el documento; después pega aquí su respuesta (paso 2)."
    : "📄 Prompt preparado con el texto de «" + docIA.nombre + "»" + (docIA.cortado ? " (es largo: va la primera parte)" : "") + ". Cópialo, pégalo en tu IA y pega aquí su respuesta (paso 2).";
  const sesion = $("iaModo").value === "sesion", carrera = !sesion && !!CARRERA_IA[$("iaObjetivo").value];
  $("iaCamposPlan").hidden = sesion;
  $("iaCamposSesion").hidden = !sesion;
  $("iaCamposCarrera").hidden = !carrera;
  $("iaSesOtroL").hidden = $("iaSesTipo").value !== "otro";
  $("iaRefCaja").hidden = !!docIA;
  pintarRefIA();
  $("iaTexto").value = textoPrompt();
}
let rutinaIA = null, contextoIA = null;
// La clasificación usa la estructura reconocida, nunca el número de páginas del PDF.
function tipoRutinaImportada(r) {
  if (r.multi || r.semanas > 1 || /\bmesociclo\b/i.test(r.nombre)) return "mesociclo";
  return r.bloques.reduce((n, b) => n + b.sesiones.length, 0) === 1 ? "entrenamiento" : "elegir";
}
function orientarImportacionIA() {
  const tipo = tipoRutinaImportada(rutinaIA);
  if (tipo === "mesociclo") { abrirMesoImportado(); return; }
  pasoIA("vista");
  $("iaVistaTit").textContent = rutinaIA.nombre.replace(/_/g, " ");
  $("iaAvisoDias").textContent = tipo === "entrenamiento"
    ? "Edita las partes y los ejercicios aquí. Los cambios no se guardan hasta que elijas dónde añadir el entreno."
    : "Hay varias sesiones, pero no se indica una duración en semanas. Elige una sesión para el calendario o abre el editor de mesociclo para organizar el plan.";
  $("iaVistaCaja").scrollIntoView({ block: "start" });
}
function abrirMesoImportado() {
  if (!rutinaIA || !validarEdicionIA()) return;
  const r = rutinaIA, plantillas = {}, dias = {};
  r.bloques.forEach((b, w) => {
    const destino = r.multi ? (dias["s" + (w + 1)] = {}) : dias;
    b.sesiones.forEach(s => {
      const id = nuevoId();
      plantillas[id] = { id, nombre: (r.multi ? r.nombre + " · S" + (w + 1) + " · " : "") + s.nombre,
        items: JSON.parse(JSON.stringify(s.items)), semana: w };
      s.dias.forEach(d => (destino[d] = destino[d] || []).push(id));
    });
  });
  const borrador = { id: nuevoId(), nombre: r.nombre, inicio: lunesSiguiente(), semanas: semanasRutina(r),
    dias, progresion: 0, descarga: {}, notas: r.nota || "", borrado: false, nuevo: true };
  $("dlgIA").close();
  abrirMeso(null, { borrador, plantillas, contexto: contextoIA });
}
function guardarPlantillasImportadas(m) {
  if (!mesoImportacion) return true;
  try { comprobarSesion(mesoImportacion.contexto); }
  catch { $("mesoAviso").textContent = "La sesión ha cambiado. Vuelve a importar el documento desde tu cuenta."; return false; }
  try { Object.values(mesoImportacion.plantillas).forEach(p => exigirImportados(p.items)); }
  catch (e) { if (e instanceof FaltaEjercicio) { $("mesoAviso").textContent = e.message + " No se ha guardado nada."; return false; } throw e; }
  const usados = new Set(vivos("plantillas").map(p => norm(p.nombre)));
  Object.values(mesoImportacion.plantillas).forEach(p => {
    let nombre = p.nombre, n = 2;
    while (usados.has(norm(nombre))) nombre = p.nombre + " (" + n++ + ")";
    usados.add(norm(nombre));
    cambiar("plantillas", { id: p.id, nombre, items: itemsDesdeImportacion(p.items), borrado: false }, true);
  });
  mesoImportacion = null;
  return true;
}

function pasoIA(paso) {
  ["prompt", "pegar"].forEach(p => $("iaPasos").querySelector('[data-paso="' + p + '"]').setAttribute("aria-selected", String(p === paso || (paso === "vista" && p === "pegar"))));
  $("iaPasos").hidden = paso === "vista";
  $("iaPrompt").hidden = paso !== "prompt";
  $("iaPegar").hidden = paso !== "pegar";
  $("iaVistaCaja").hidden = paso === "prompt" || (paso === "pegar" && !rutinaIA);
  $("iaGuardarBarra").hidden = $("iaVistaCaja").hidden;
}
function abrirIA(paso) {
  contextoIA = contextoSesion();
  $("iaDiaOp").open = false;
  $("iaMensaje").textContent = "";
  $("iaDestino").value = "calendario";
  rutinaIA = null;
  docIA = null;
  $("iaDocumentoAyuda").hidden = true;
  $("iaVistaTit").textContent = "";
  $("iaError").textContent = "";
  $("dlgIA").setAttribute("aria-label", paso === "vista" ? "Rutina tipo" : "Crear con IA");
  pasoIA(paso);
  if (paso === "prompt") pintarCamposIA();
  if (!$("dlgIA").open) $("dlgIA").showModal();
}
function pintarVistaIA() {
  const r = rutinaIA;
  $("iaVistaCaja").hidden = !r;
  $("iaGuardarBarra").hidden = !r;
  if (!r) return;
  vistaRutina(r, $("iaVista"));
  const n = sesionesImportadas().length;
  $("iaPlantillas").textContent = "Guardar todas como plantillas (" + n + ")";
  $("iaPlantillas").hidden = n < 2;
  $("iaDiaFecha").value = $("iaDiaFecha").value || iso(new Date());
  actualizarDestinoIA();
}
$("iaPasos").addEventListener("click", ev => { const b = ev.target.closest("[data-paso]"); if (b) { pasoIA(b.dataset.paso); if (b.dataset.paso === "prompt") $("iaTexto").value = textoPrompt(); } });
["iaObjetivo", "iaDias", "iaNivel", "iaSemanas", "iaMaterial", "iaMeta", "iaLimites", "iaModo", "iaSesTipo", "iaSesOtro", "iaDuracion", "iaIntensidad", "iaMarca", "iaFechaCarrera"].forEach(id => ["input", "change"].forEach(ev => $(id).addEventListener(ev, pintarCamposIA)));
$("iaCopiar").addEventListener("click", () => {
  const t = $("iaTexto").value;
  const hecho = () => { $("iaCopiarAviso").textContent = "Prompt copiado. Pégalo en ChatGPT, Claude u otra IA y después pega su respuesta en el paso 2."; };
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(hecho, () => {
    $("iaTexto").focus(); $("iaTexto").select();
    $("iaCopiarAviso").textContent = document.execCommand && document.execCommand("copy") ? "Prompt copiado." : "Mantén pulsado el texto y elige Copiar.";
  });
});
$("iaRevisar").addEventListener("click", () => {
  // Si se pega el propio prompt (lleva un ejemplo dentro), la app leería el ejemplo: se avisa en vez de importarlo
  const txt = $("iaRespuesta").value;
  if (/Reglas del formato:/.test(txt) && /Responde SOLO con/.test(txt)) {
    rutinaIA = null;
    $("iaVistaTit").textContent = "";
    $("iaError").textContent = "Esto es el prompt, no la respuesta: pégalo en ChatGPT, Claude u otra IA y pega aquí lo que te conteste (empieza por «RUTINA:»).";
    pintarVistaIA();
    return;
  }
  const preparado = prepararTextoImportado(txt, docIA?.nombre || "Entrenamiento importado");
  const formato = leerRutina(preparado);
  const numerado = formato.error ? leerRutinaNumerada(txt, docIA?.nombre || "Entrenamiento importado") : null;
  const r = numerado || formato;
  if (!r.error && !numerado) $("iaRespuesta").value = preparado;
  rutinaIA = r.error ? null : r;
  $("iaError").textContent = r.error ? (docIA
    ? "El documento se ha leído, pero su estructura no se puede convertir completa automáticamente. No se ha guardado ningún entreno. Puedes preparar la conversión con tu IA o adaptar el texto; añadir solo RUTINA no basta si las series tienen otro formato."
    : r.error + " Puedes editar el texto aquí. Usa ## para cada sesión y - Ejercicio [fuerza]: 3x10 para sus ejercicios.") : "";
  $("iaVistaTit").textContent = r.error ? "" : r.nombre;
  pintarVistaIA();
  if (!r.error) orientarImportacionIA();
});
$("iaRespuesta").addEventListener("input", () => { rutinaIA = null; $("iaError").textContent = ""; pintarVistaIA(); });
$("iaPlantillas").addEventListener("click", () => { if (!rutinaIA || !validarEdicionIA()) return; $("dlgIA").close(); guardarRutina(rutinaIA, false); });
$("iaLista").addEventListener("click", () => {
  if (!rutinaIA || !validarEdicionIA()) return;
  const r = rutinaIA;
  $("dlgIA").close();
  elegirLista("¿En qué lista guardo «" + r.nombre + "»?", l => guardarRutina(r, false, null, null, l));
});
$("iaMeso").addEventListener("click", abrirMesoImportado);
$("iaVolverTexto").addEventListener("click", () => { pasoIA("pegar"); $("iaPegar").scrollIntoView({ block: "start" }); });
function actualizarGuardadoIA(cambiarNombre = false) {
  const destino = $("iaDestino").value;
  $("iaFechaCaja").hidden = destino === "plantilla";
  $("iaAnadirDia").textContent = destino === "plantilla" ? "Guardar plantilla" : destino === "ambos" ? "Guardar ambos y abrir calendario" : "Guardar y abrir calendario";
  $("iaDestinoNota").textContent = destino === "plantilla" ? "Quedará disponible como plantilla para añadirla a un día cuando quieras."
    : destino === "ambos" ? "Se guardará una plantilla y una copia en el día elegido. Los cambios posteriores del calendario no modifican la plantilla."
    : "Se añadirá al día elegido. Allí podrás editar las partes, ejercicios y series con los controles habituales.";
  if (cambiarNombre) $("iaNombreSesion").value = sesionesImportadas()[Number($("iaDiaSesion").value)]?.s.nombre.replace(/_/g, " ") || "";
}
$("iaContinuar").addEventListener("click", () => {
  if (!rutinaIA || !validarEdicionIA()) return;
  $("iaDiaOp").open = true;
  $("iaDiaOp").scrollIntoView({block:"start"});
  $("iaDestino").focus({preventScroll:true});
});
$("iaDestino").addEventListener("change", () => actualizarGuardadoIA());
$("iaDiaSesion").addEventListener("change", () => actualizarGuardadoIA(true));
$("iaAnadirDia").addEventListener("click", () => {
  const r = rutinaIA, f = $("iaDiaFecha").value, destino = $("iaDestino").value;
  if (!r || !validarEdicionIA()) return;
  const original = sesionesImportadas()[Number($("iaDiaSesion").value)]?.s;
  const titulo = $("iaNombreSesion").value.trim();
  if (!original || !titulo) { avisoImportacionIA("Escribe el nombre del entreno para guardarlo."); $("iaDiaOp").open=true; $("iaNombreSesion").focus(); return; }
  if (destino !== "plantilla" && !fechaSerieValida(f)) { avisoImportacionIA("Elige un día válido para el calendario."); $("iaDiaOp").open=true; $("iaDiaFecha").focus(); $("iaDiaFecha").reportValidity(); return; }
  const s = { ...original, nombre: titulo };
  if (destino !== "calendario") guardarRutina({ ...r, multi: false, bloques: [{ sesiones: [s] }] }, false);
  if (destino === "plantilla") { $("dlgIA").close(); return; }
  const nombre = nombreEntrenoLibre(f, s.nombre);   // v281: numeración común «Nombre (1)», «Nombre (2)»… (antes empezaba en (2) y solo miraba series y entrenos vacíos)
  pegarItems(f, itemsDesdeImportacion(s.items), nombre);
  gruposPlegados[f + "|" + nombre] = 0;
  persistir(); $("dlgIA").close(); abrirDia(f);
  setEstado("«" + nombre + "» añadido al " + fechaCorta(f) + ". Edita cada parte desde su menú ⋯; usa + Parte o + Ejercicio para ampliarlo.");
});
$("iaDocumentoAyuda").addEventListener("click", () => {
  if (!docIA) return;
  // Usa el texto que el usuario está viendo/editando, nunca una selección oculta.
  const texto = $("iaRespuesta").value;
  docIA = { ...docIA, texto: texto.slice(0,15000), cortado: texto.length > 15000, sinTexto: !texto.trim() };
  pasoIA("prompt"); pintarCamposIA();
});
$("iaAbrir").addEventListener("click", () => abrirIA("prompt"));
$("iaDocArchivo").addEventListener("change", ev => { const f = ev.target.files[0]; ev.target.value = ""; if (f) importarDocumento(f); });
$("iaPegarAbrir").addEventListener("click", () => { abrirIA("pegar"); $("iaRespuesta").focus(); });
pintarRutinas();

// ---------- Ajustes de este dispositivo: barra y salto de los botones − y + ----------
const ajustes = () => ({ barra: 20, pasoKg: 2.5, ...(leer("ajustes-v1") || {}) });
function pintarAjustes() {
  const a = leer("ajustes-v1") || {};
  $("ajBarra").value = a.barra ? num(a.barra) : "";
  $("ajPaso").value = a.pasoKg ? num(a.pasoKg) : "";
}
[["ajBarra", "barra"], ["ajPaso", "pasoKg"]].forEach(([id, k]) => $(id).addEventListener("change", () => {
  const a = leer("ajustes-v1") || {}, v = parseFloat($(id).value.replace(",", "."));
  if (v > 0 && v < 100) a[k] = v; else delete a[k];
  escribir("ajustes-v1", a);
  pintarAjustes();
  setEstado("Ajuste guardado en este dispositivo");
}));
pintarAjustes();
// Tamaño en el ordenador (en el móvil no cambia nada): automático según la pantalla o elegido
const ponerTam = () => { const t = ajustes().tam || ""; if (t) document.documentElement.dataset.tam = t; else delete document.documentElement.dataset.tam; $("ajTam").value = t; };
$("ajTam").addEventListener("change", () => {
  const a = leer("ajustes-v1") || {};
  if ($("ajTam").value) a.tam = $("ajTam").value; else delete a.tam;
  escribir("ajustes-v1", a);
  ponerTam();
  setEstado("Tamaño guardado en este dispositivo");
});
ponerTam();
// Discos por lado con los discos habituales (sin límite de pares)
const DISCOS = [25, 20, 15, 10, 5, 2.5, 1.25];
function textoDiscos(kg) {
  const barra = ajustes().barra;
  if (!(kg >= barra)) return "";
  let lado = (kg - barra) / 2;
  if (lado < 0.01) return "solo la barra";
  const usados = [];
  for (const d of DISCOS) while (lado >= d - 1e-9) { usados.push(d); lado -= d; }
  return "Discos: " + usados.map(num).join(" + ") + " por lado" + (lado > 0.01 ? " (faltan " + num(Math.round(lado * 200) / 100) + " kg)" : "");
}
// Campo con − y + a los lados
const paso = input => '<span class="paso"><button type="button" class="menos" aria-label="Menos" tabindex="-1">−</button>' + input + '<button type="button" class="mas" aria-label="Más" tabindex="-1">+</button></span>';
function ajustarCampo(inp, clase, signo) {
  const v = clase === "t" ? leerTiempo(inp.value) : clase === "s" ? leerSegs(inp.value) : parseFloat((inp.value || "0").replace(",", ".")) || 0;
  const n = Math.max(0, Math.round(((isNaN(v) ? 0 : v) + signo * { kg: ajustes().pasoKg, pct: 2.5, reps: 1, m: enKm() ? 0.1 : 100, dm: enKm() ? 0.01 : 5, t: 5, s: 5 }[clase]) * 100) / 100);
  inp.value = !n ? "" : clase === "s" ? (n < 60 ? String(n) : fmtTiempo(n)) : clase === "t" ? fmtTiempo(n) : clase === "kg" || clase === "pct" || clase === "m" || clase === "dm" ? num(n) : String(n);
  inp.dispatchEvent(new Event("input"));
}

// ---------- Discos y calentamiento sugerido ----------
// Con barra: por el nombre (sentadilla, press banca, peso muerto…) o lo que se marque en la ficha de este dispositivo
const usaBarraNombre = id => /sentadilla|banca|peso muerto|press militar|remo con barra|hip thrust|con barra|cargada|arrancada|clean|snatch|good morning|buenos dias/.test(norm(nombreEj(id)))
  && !/mancuerna|polea|maquina|kettle|smith|multipower|goblet/.test(norm(nombreEj(id)));
const usaBarra = id => { const o = (ajustes().barras || {})[id]; return tipoDe(id) === "fuerza" && (o !== undefined ? o : usaBarraNombre(id)); };
// Hoy, antes de la primera serie efectiva con peso: barra × 10 (si va con barra), 50 % × 5, 70 % × 3 y 85 % × 1
// La respuesta pertenece a fecha/ejercicio/entrenamiento/parte/superserie/copia, no al ejercicio global.
function claveCalent(fecha, id, series) {
  const s = series.find(s => !s.calentamiento) || series[0];
  return s ? fecha + "|" + JSON.stringify([id, s.grupo || "", s.seccion || "", s.bloque_id || "", n0(s.copia)]) : null;
}
// La aceptación se vincula a IDs de origen, aunque el calentamiento esté en otra parte.
const PARTE_CALENT_BILBO = "Calentamiento específico para Bilbo";
const esBilboCalent = series => series.some(s => !s.calentamiento && !!s.ciclo_id);
const claveRespuestaBilbo = (fecha, id, grupo) => fecha + "|" + JSON.stringify([id, grupo || ""]);
const nombreParteBilbo = id => "Calentamiento Bilbo · " + nombreEj(id);
function relacionBilboCompatible(fecha, id, grupo, r) {
  if (r?.e !== undefined && r?.g !== undefined) return r.e === id && r.g === grupo;
  // Legado: solo relacionar por IDs conocidos de origen Y calentamiento del mismo contexto, nunca por el rótulo.
  const enContexto = s => s && s.fecha === fecha && s.ejercicio_id === id && (s.grupo || "") === grupo;
  return Array.isArray(r?.o) && r.o.some(k => enContexto(db.series[k]) && !db.series[k].calentamiento)
    && Array.isArray(r?.c) && r.c.some(k => enContexto(db.series[k]) && db.series[k].calentamiento);
}
// Una relación conserva el historial; solo un calentamiento vivo del mismo contexto resuelve la propuesta.
function calentamientoBilboVivo(fecha, id, grupo, r) {
  return Array.isArray(r?.c) && r.c.some(k => {
    const s = db.series[k];
    return s && !s.borrado && s.calentamiento && s.fecha === fecha && s.ejercicio_id === id && (s.grupo || "") === grupo;
  });
}
function calentAceptado(fecha, series) {
  const relaciones = Object.values((db.entrenos[fecha] || {}).extra?.cb || {}), base = series.find(s => !s.calentamiento);
  if (base && esBilboCalent(series)) return relaciones.some(r => relacionBilboCompatible(fecha, base.ejercicio_id, base.grupo || "", r) && calentamientoBilboVivo(fecha, base.ejercicio_id, base.grupo || "", r));
  const ids = new Set(series.filter(s => !s.calentamiento).map(s => s.id));
  return relaciones.some(r => Array.isArray(r.o) && r.o.some(id => ids.has(id)));
}
function calentRechazado(fecha, id, series) {
  const r = leer("calent-respuesta-v2") || {};
  if (!esBilboCalent(series)) return !!r[claveCalent(fecha, id, series)];
  const grupo = (series.find(s => !s.calentamiento) || {}).grupo || "";
  const actuales = seriesDelDia(fecha).filter(s => s.ejercicio_id === id && (s.grupo || "") === grupo && !s.calentamiento && s.ciclo_id);
  // Anclar juntas las claves legadas de este contexto: no dejar un true de otra aparición que reviva al recrearla.
  let ancladas = false;
  if (actuales.length) Object.keys(r).forEach(clave => {
    if (r[clave] !== true || !clave.startsWith(fecha + "|")) return;
    let contexto; try { contexto = JSON.parse(clave.slice(fecha.length + 1)); } catch { return; }
    if (!Array.isArray(contexto) || ![2, 5].includes(contexto.length) || contexto[0] !== id || (contexto[1] || "") !== grupo) return;
    r[clave] = { o: actuales.map(s => s.id) }; ancladas = true;
  });
  if (ancladas) escribir("calent-respuesta-v2", r);
  const vigente = clave => Array.isArray(r[clave]?.o) && actuales.some(s => r[clave].o.includes(s.id));
  if (vigente(claveRespuestaBilbo(fecha, id, grupo))) return true;
  return actuales.some(s => vigente(claveCalent(fecha, id, [s])));
}
function conflictoNombreBilbo(fecha, id, grupo) {
  const etiqueta = norm(nombreEj(id)), parte = nombreParteBilbo(id), delGrupo = seriesDelDia(fecha).filter(s => (s.grupo || "") === grupo);
  if (delGrupo.some(s => s.ejercicio_id !== id && norm(nombreEj(s.ejercicio_id)) === etiqueta && (s.ciclo_id || (s.calentamiento && s.seccion === parte)))) return true;
  return Object.values((db.entrenos[fecha] || {}).extra?.cb || {}).some(r => r?.g === grupo && r?.p === parte && r?.e !== undefined && r.e !== id && calentamientoBilboVivo(fecha, r.e, grupo, r));
}
function sugerenciaCalent(fecha, id, series) {
  if (tipoDe(id) !== "fuerza" || !esBilboCalent(series)) return null;
  const efectivas = series.filter(s => !s.calentamiento).sort((a, b) => a.orden - b.orden);
  if (!efectivas.length || series.some(s => s.calentamiento) || efectivas.some(hecha) || calentAceptado(fecha, efectivas)) return null;
  if (calentRechazado(fecha, id, series)) return null;
  const bilbo = efectivas.find(s => !!s.ciclo_id), kg = pesoMostrado(bilbo || efectivas[0]), barra = usaBarra(id) ? ajustes().barra : 0;
  if (bilbo && conflictoNombreBilbo(fecha, id, bilbo.grupo || "")) {
    const aviso = []; aviso.aviso = "Hay ejercicios distintos con el mismo nombre. Antes de añadir, hay que decidir cómo distinguir sus calentamientos."; return aviso;
  }
  // Bilbo pendiente se puede preparar en cualquier fecha y con cualquier carga positiva finita.
  // [] mantiene visible la posibilidad, con explicación y Añadir deshabilitado si falta la carga.
  if (!Number.isFinite(kg) || !(kg > 0)) return [];
  const pasos = Number.isFinite(barra) && barra > 0 && barra <= kg ? [{ peso: barra, reps: 10, barra: true }] : [];
  [[0.5, 5], [0.7, 3], [0.85, 1]].forEach(([f, reps]) => {
    const p = redondear(kg * f), previo = pasos.length ? pasos[pasos.length - 1].peso : 0;
    if (Number.isFinite(p) && p > previo && p < kg) pasos.push({ peso: p, reps });
  });
  // Si el redondeo habitual no da cargas intermedias, un único paso al objetivo (nunca inventar una carga menor disponible).
  if (!pasos.length) pasos.push({ peso: kg, reps: 5 });
  return pasos;
}
const textoCalent = pasos => pasos.aviso || (pasos.length ? "¿Calentamiento? " + pasos.map(p => (p.barra ? "barra" : num(p.peso) + " kg") + " × " + p.reps).join(" · ")
  : "Calentamiento Bilbo: completa una carga objetivo válida en la programación o el ciclo para calcularlo.");
function aceptarCalent(fecha, id, grupo, series, pasos) {
  const clave = claveCalent(fecha, id, series);
  const actuales = seriesDelDia(fecha).filter(s => s.ejercicio_id === id && claveCalent(fecha, id, [s]) === clave);
  if (!clave || !esBilboCalent(actuales) || !actuales.some(s => !s.calentamiento) || actuales.some(hecha)) { setEstado("El contexto cambió; no se añadió calentamiento."); return []; }
  if (actuales.some(s => s.calentamiento) || calentAceptado(fecha, actuales)) { pintarBloques(true); return []; }
  // Un botón anterior no puede añadir la propuesta de otra carga ni reabrir una respuesta No.
  if (actuales.some(s => !!s.ciclo_id)) {
    pasos = sugerenciaCalent(fecha, id, actuales);
    if (!pasos || !pasos.length) { setEstado(pasos?.aviso || "Completa una carga Bilbo válida o revisa la respuesta de este ejercicio en el entreno y día; no se añadió calentamiento."); return []; }
  }
  const base = actuales.find(s => !s.calentamiento), g = base.grupo || "", bilbo = esBilboCalent(actuales), parte = bilbo ? nombreParteBilbo(id) : PARTE_CALENT_BILBO;
  const dia = dias.find(d => d.id === fecha), caja = dia && [...dia.bloquesEl.querySelectorAll(":scope > .grupo")].find(el => el.dataset.grupo === g);
  if (!caja || !Array.isArray(pasos) || !pasos.length) { setEstado("No se pudo comprobar el destino del calentamiento.", true); return []; }
  const secuencia = [...caja.children].filter(el => el.matches(".parte-caja, .bloque[data-clave]")).map(el => elementoMixtoParte(el, dia, g));
  const destino = secuencia.find(p => p.nombre === parte) || { nombre: parte, items: [] };
  // La primera aparición Bilbo en el orden visible fija el ancla, aunque se acepte desde una copia posterior.
  const ancla = bilbo ? secuencia.find(p => p.items.some(it => it.ids.some(k => {
    const s = db.series[k]; return s && s.ejercicio_id === id && !s.calentamiento && !!s.ciclo_id;
  }))) : null;
  if (bilbo && (!ancla || ancla === destino)) { setEstado("No se puede distinguir la parte de origen de la de calentamiento; no se ha añadido nada.", true); return []; }
  const kp = fecha + "|" + g, ordenAntes = estadoOrden("p|" + kp), gruposAntes = ordenGrupos[fecha]?.slice() || null;
  const gruposDespues = [...dia.bloquesEl.querySelectorAll(":scope > .grupo")].map(el => el.dataset.grupo || "");
  const delGrupo = seriesDelDia(fecha).filter(s => (s.grupo || "") === g), ordenSeriesAntes = new Map(delGrupo.map(s => [s.id, s.orden]));
  const usadas = delGrupo.filter(s => s.ejercicio_id === id && !s.bloque_id && (s.seccion || "") === parte).map(s => n0(s.copia) > 1 ? n0(s.copia) : 1)
    .concat((enEspera[fecha] || []).filter(k => ejDeClave(k) === id && (esperaGrupo[fecha + "|" + k] || "") === g && (esperaParte[fecha + "|" + k] || "") === parte).map(k => copiaDeClave(k) || 1));
  const copia = usadas.length ? Math.max(...usadas) + 1 : 0;
  const primera = Math.min(...delGrupo.map(s => n0(s.orden))) - pasos.length;
  const nuevas = pasos.map((p, k) => ({ id: nuevoId(), fecha, ejercicio_id: id, orden: primera + k, peso: p.peso, reps: p.reps, distancia: 0, tiempo: 0,
    descanso: 60, rec_dist: 0, pct: 0, ciclo_id: "", calentamiento: true, hecha: false, grupo: g, seccion: parte, copia, meso_id: "", bloque_id: "", ronda: 0, borrado: false }));
  const token = nuevas[0].id;
  registrarAntes("@orden", "p|" + kp, ordenAntes);
  registrarAntes("@orden", "g|" + fecha, estadoOrden("g|" + fecha));
  nuevas.forEach(f => cambiar("series", f, true));
  // Reutiliza el contenido anterior de la parte y añade otra tarjeta, sin mezclar ocurrencias.
  destino.items.push({ clave: claveSerie(nuevas[0]), ids: nuevas.map(s => s.id) });
  const colocadas = secuencia.filter(p => p.nombre !== parte);
  colocadas.splice(bilbo ? colocadas.indexOf(ancla) : 0, 0, destino);
  const datos = datosMixtosParte(colocadas);
  ordenPartes[kp] = datos.nombres;
  ponerPosPartes(kp, datos.pos);
  if (gruposDespues.length > 1) ordenGrupos[fecha] = gruposDespues;
  let orden = primera;
  datos.series.forEach(filas => filas.slice().sort((a, b) => n0(a.orden) - n0(b.orden)).forEach(s => {
    if (s.orden !== orden) cambiar("series", { ...s, orden }, true);
    orden++;
  }));
  const ordenSeriesDespues = new Map(delGrupo.map(s => [s.id, db.series[s.id].orden])), ordenDespues = estadoOrden("p|" + kp);
  const gruposGuardados = ordenGrupos[fecha]?.slice() || null;
  guardarSesiones();
  const guardarRelacion = quitar => {
    const previo = db.entrenos[fecha] || { fecha, html: "", texto: "", rpe: 0, sensacion: "" }, extra = extraDe(fecha), cb = { ...(extra.cb || {}) };
    if (quitar) delete cb[token]; else cb[token] = {
      o: (bilbo ? seriesDelDia(fecha).filter(s => s.ejercicio_id === id && (s.grupo || "") === g && !s.calentamiento && s.ciclo_id) : actuales.filter(s => !s.calentamiento)).map(s => s.id),
      c: nuevas.map(s => s.id), ...(bilbo ? { e: id, g, p: parte } : {})
    };
    if (Object.keys(cb).length) extra.cb = cb; else delete extra.cb;
    cambiar("entrenos", { ...previo, extra }, true);
  };
  guardarRelacion(false); // Marca el día pendiente inmediatamente, antes de cualquier respuesta antigua.
  persistir();
  pintarBloques(true);
  const deshacer = nuevas.map(f => ["series", { ...db.series[f.id], borrado: true }]);
  deshacer.push(["fn", () => {
    // Solo el orden que cambió esta acción; conserva los valores y las modificaciones posteriores.
    ordenSeriesAntes.forEach((antes, sid) => { const s = db.series[sid]; if (s && s.orden === ordenSeriesDespues.get(sid) && s.orden !== antes) cambiar("series", { ...s, orden: antes }, true); });
    const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    if (igual(ordenPartes[kp], ordenDespues.lista)) {
      if (ordenAntes.lista) ordenPartes[kp] = ordenAntes.lista.slice(); else delete ordenPartes[kp];
    }
    const pos = { ...(posPartes[kp] || {}) };
    new Set([...Object.keys(ordenAntes.pos || {}), ...Object.keys(ordenDespues.pos || {})]).forEach(n => {
      if (!igual(pos[n], ordenDespues.pos?.[n])) return;
      if (Object.hasOwn(ordenAntes.pos || {}, n)) pos[n] = ordenAntes.pos[n]; else delete pos[n];
    });
    ponerPosPartes(kp, pos);
    if (igual(ordenGrupos[fecha], gruposGuardados)) { if (gruposAntes) ordenGrupos[fecha] = gruposAntes.slice(); else delete ordenGrupos[fecha]; }
    guardarSesiones(); guardarRelacion(true); volcarExtra();
  }]);
  avisoDeshacer("Calentamiento añadido localmente · " + nombreEj(id), deshacer);
  return nuevas.map(s => db.series[s.id]);
}
function rechazarCalent(fecha, id, series) {
  const clave = claveCalent(fecha, id, series); if (!clave) return;
  // No caduca automáticamente: una programación pasada rechazada no debe reabrirse al responder en otra fecha.
  const r = leer("calent-respuesta-v2") || {};
  r[clave] = true; // Fuera de Bilbo se conserva la respuesta anterior.
  if (esBilboCalent(series)) {
    const grupo = (series.find(s => !s.calentamiento) || {}).grupo || "";
    const respuesta = { o: seriesDelDia(fecha).filter(s => s.ejercicio_id === id && (s.grupo || "") === grupo && !s.calentamiento && s.ciclo_id).map(s => s.id) };
    r[clave] = respuesta; // También truthy para clientes anteriores, pero ligada a IDs de esta planificación.
    r[claveRespuestaBilbo(fecha, id, grupo)] = respuesta;
  }
  escribir("calent-respuesta-v2", r);
}

// ---------- Molestias y lesiones, y zonas que trabaja cada ejercicio ----------
const ZONAS_CUERPO = ["Cuello", "Hombro", "Codo", "Muñeca", "Pecho", "Espalda alta", "Lumbar", "Cadera", "Glúteo", "Isquios", "Rodilla", "Gemelo", "Tobillo", "Pie"];
function zonasPorNombre(id) {
  const n = norm(nombreEj(id)), tipo = tipoDe(id), z = new Set();
  const si = (re, ...zs) => { if (re.test(n)) zs.forEach(x => z.add(x)); };
  if (tipo === "carrera") ["Rodilla", "Tobillo", "Pie", "Gemelo", "Cadera", "Isquios"].forEach(x => z.add(x));
  if (tipo === "natacion") { ["Hombro", "Cuello", "Lumbar"].forEach(x => z.add(x)); si(/braza/, "Rodilla"); }
  si(/sentadilla|prensa|zancada|bulgara|extension de cuadriceps|step|salto/, "Rodilla", "Cadera");
  si(/sentadilla|peso muerto|buenos dias|good morning|remo con barra|plancha|abdominal/, "Lumbar");
  si(/peso muerto|rumano|curl femoral|hip thrust|puente/, "Isquios", "Cadera", "Glúteo");
  si(/press|banca|fondos|aperturas|flexiones/, "Hombro", "Codo", "Muñeca");
  si(/banca|aperturas|fondos|flexiones/, "Pecho");
  si(/militar|elevaciones laterales|pajaro|face pull/, "Hombro");
  si(/dominada|jalon|remo/, "Espalda alta", "Codo", "Hombro");
  si(/curl|triceps/, "Codo", "Muñeca");
  si(/gemelo|pantorrilla/, "Gemelo", "Tobillo");
  si(/hip thrust|patada de gluteo/, "Glúteo");
  return ZONAS_CUERPO.filter(x => z.has(x));
}
const zonasDe = id => { const e = db.ejercicios[id]; return e && Array.isArray(e.zonas) && e.zonas.length ? e.zonas : zonasPorNombre(id); };
const molestiasActivas = () => vivos("molestias").filter(m => m.estado === "activa").sort((a, b) => (b.inicio || "").localeCompare(a.inicio || ""));
const molestiasDe = id => { const z = zonasDe(id); return molestiasActivas().filter(m => z.includes(m.zona)); };
function pintarMolestias() {
  const cont = $("listaMolestias");
  const activas = molestiasActivas().length;
  $("molestiasSem").classList.toggle("sin-activas", activas === 0);
  $("molestiasLinea").textContent = activas ? activas + (activas === 1 ? " activa" : " activas") : "Sin activas";
  cont.textContent = "";
  const lista = vivos("molestias").sort((a, b) => (a.estado === b.estado ? 0 : a.estado === "activa" ? -1 : 1) || (b.inicio || "").localeCompare(a.inicio || ""));
  if (!lista.length) { cont.appendChild(nota("Apunta aquí una molestia o lesión (zona, qué notas y desde cuándo). Los ejercicios que trabajan esa zona te avisarán con ⚠ y la IA la tendrá en cuenta.")); return; }
  const recientes = ejerciciosOrdenados().slice(0, 40);
  lista.forEach(m => {
    const afecta = m.estado === "activa" ? recientes.filter(e => zonasDe(e.id).includes(m.zona)).slice(0, 4).map(e => e.nombre) : [];
    const t = tarjeta((m.estado === "activa" ? "⚠ " : "✓ ") + m.zona, [m.descripcion || "Sin descripción",
      (m.inicio ? "desde el " + fechaCorta(m.inicio) + " · " : "") + (m.estado === "activa" ? "activa" : "resuelta") + (afecta.length ? " · afecta a " + afecta.join(", ") : "")], () => abrirMolestia(m.id));
    t.classList.toggle("molestia-resuelta", m.estado !== "activa");
    cont.appendChild(t);
  });
}
let molEdit = null;
ZONAS_CUERPO.forEach(z => { const o = document.createElement("option"); o.value = o.textContent = z; $("molZona").appendChild(o); });
function abrirMolestia(id) {
  const m = id ? db.molestias[id] : null;
  molEdit = m ? { ...m } : { id: nuevoId(), zona: "Rodilla", descripcion: "", inicio: iso(new Date()), estado: "activa", borrado: false, nueva: true };
  $("molZona").value = molEdit.zona;
  $("molDesc").value = molEdit.descripcion || "";
  $("molInicio").value = molEdit.inicio || "";
  $("molEstado").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.estado === molEdit.estado)));
  $("molBorrar").hidden = !!molEdit.nueva;
  $("molBorrar").classList.remove("confirmar"); $("molBorrar").textContent = "Eliminar";
  $("dlgMolestia").showModal();
}
$("molEstado").addEventListener("click", ev => {
  const b = ev.target.closest("[data-estado]");
  if (!b) return;
  molEdit.estado = b.dataset.estado;
  $("molEstado").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
});
$("molGuardar").addEventListener("click", () => {
  const m = { ...molEdit, zona: $("molZona").value, descripcion: $("molDesc").value.trim().slice(0, 500), inicio: $("molInicio").value || null };
  delete m.nueva;
  cambiar("molestias", m);
  $("dlgMolestia").close();
  pintarPlan();
  pintarBloques(true);
});
$("molBorrar").addEventListener("click", async () => {
  if (!await confirmar("¿Eliminar esta molestia?")) return;
  cambiar("molestias", { ...db.molestias[molEdit.id], borrado: true });
  $("dlgMolestia").close();
  pintarPlan();
  pintarBloques(true);
});
$("nuevaMolestia").addEventListener("click", () => abrirMolestia(null));
// En la ficha: zonas que trabaja el ejercicio (sugeridas por el nombre hasta que se ajusten) y si va con barra
function pintarZonasDetalle(e) {
  const cont = $("detZonas"), propias = Array.isArray(e.zonas) && e.zonas.length, actuales = zonasDe(e.id), puede = editable(e);
  cont.textContent = "";
  ZONAS_CUERPO.forEach(z => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip chip-op zona";
    b.textContent = z;
    b.setAttribute("aria-pressed", String(actuales.includes(z)));
    b.disabled = !puede;
    b.addEventListener("click", () => {
      const nuevas = actuales.includes(z) ? actuales.filter(x => x !== z) : ZONAS_CUERPO.filter(x => x === z || actuales.includes(x));
      editarEjercicio({ zonas: nuevas });
      pintarZonasDetalle(db.ejercicios[e.id]);
    });
    cont.appendChild(b);
  });
  $("detZonasNota").textContent = (propias ? "" : "Sugeridas según el nombre. ") + (puede ? "Toca para ajustarlas." : "Las ajusta quien edita el catálogo común.");
  $("detBarra").checked = usaBarra(e.id);
}
$("detBarra").addEventListener("change", () => {
  const a = leer("ajustes-v1") || {};
  a.barras = a.barras || {};
  a.barras[detalleId] = $("detBarra").checked;
  escribir("ajustes-v1", a);
  pintarBloques(true);
});

// ---------- Compartir un mesociclo entero (con sus plantillas) ----------
const nombreLibre = n => { const usados = new Set(vivos("plantillas").map(p => norm(p.nombre))); let x = n, k = 2; while (usados.has(norm(x))) x = n + " (" + k++ + ")"; return x; };
function compartirMeso(m) {
  const listas = [m.dias || {}].concat(Object.keys(m.dias || {}).filter(k => /^s\d+$/.test(k)).map(k => m.dias[k]));
  const pids = [...new Set(listas.flatMap(d => Object.keys(d).filter(k => /^\d$/.test(k)).flatMap(k => d[k] || [])))].filter(p => db.plantillas[p] && !db.plantillas[p].borrado);
  const idx = {};
  pids.forEach((p, i) => { idx[p] = i; });
  const mapa = d => { const r = {}; Object.keys(d).filter(k => /^\d$/.test(k)).forEach(k => { r[k] = (d[k] || []).filter(p => p in idx).map(p => idx[p]); }); return r; };
  const dias = mapa(m.dias || {});
  Object.keys(m.dias || {}).filter(k => /^s\d+$/.test(k)).forEach(k => { dias[k] = mapa(m.dias[k]); });
  compartir(m.nombre, [{ mesociclo: { semanas: n0(m.semanas), progresion: n0(m.progresion), descarga: m.descarga || {}, notas: m.notas || "", dias },
    plantillas: pids.map(p => ({ nombre: db.plantillas[p].nombre, items: paraCompartir(db.plantillas[p].items || []) })) }], true);
}
async function guardarMesoCompartido(c) {
  const x = c.items[0], mm = x.mesociclo;
  const mapa0 = await resolverEjerciciosCompartidos(ejerciciosDeItemsCompartidos(x.plantillas));   // confirma/vincula ANTES de escribir nada
  if (!mapa0) return;
  const ids = x.plantillas.map(p => { const id = nuevoId(); cambiar("plantillas", { id, nombre: nombreLibre(p.nombre), items: desdeCompartido(p.items, mapa0), borrado: false }, true); return id; });
  const mapa = d => { const r = {}; Object.keys(d || {}).filter(k => /^\d$/.test(k)).forEach(k => { r[k] = (d[k] || []).map(i => ids[i]).filter(Boolean); }); return r; };
  const dias = mapa(mm.dias);
  Object.keys(mm.dias || {}).filter(k => /^s\d+$/.test(k)).forEach(k => { dias[k] = mapa(mm.dias[k]); });
  const id = nuevoId();
  cambiar("mesociclos", { id, nombre: c.nombre, inicio: lunesSiguiente(), semanas: Math.min(26, n0(mm.semanas) || 4), dias, progresion: n0(mm.progresion), descarga: mm.descarga || {}, notas: mm.notas || "", borrado: false }, true);
  persistir();
  verPestana("plan");
  setEstado("Mesociclo «" + c.nombre + "» guardado con " + ids.length + " plantillas. Elige la fecha y pulsa «Guardar y rellenar calendario».");
  abrirMeso(id);
}
$("mesoCompartir").addEventListener("click", () => {
  const m = leerMeso();
  if (!m) return;
  cambiar("mesociclos", m);
  compartirMeso(m);
});

// ---------- Reordenar dentro de un día: series, ejercicios y bloques, y sesiones ----------
// Las series de cada día se ordenan por «orden»: reordenar es repartir los mismos valores en el orden nuevo
function reordenar(conjuntos, texto) {
  const todas = conjuntos.flat().filter(Boolean);
  if (todas.length < 2) return;
  const huecos = todas.map(s => n0(s.orden)).sort((a, b) => a - b), antes = [];
  let k = 0;
  conjuntos.forEach(c => c.filter(Boolean).slice().sort((a, b) => a.orden - b.orden).forEach(s => {
    const o = huecos[k++];
    if (n0(s.orden) !== o) { antes.push(["series", { ...s }]); cambiar("series", { ...s, orden: o }, true); }
  }));
  if (!antes.length) { pintarBloques(true); return; }
  persistir();
  pintarBloques(true);
  if (texto) avisoDeshacer(texto + " · Deshacer para volver como estaba", antes);
}
// Ejercicios añadidos y aún sin series: delante de qué elemento del día quedan (solo en este dispositivo)
let esperaAntes = leer("espera-antes-v1") || {};
// v269 (INC-SEM-008): momento en que se añadió cada ejercicio todavía sin series (fecha|id -> ms). La primera serie lo hereda como «orden» y, mientras espera,
// el ejercicio se pinta en ese sitio entre los que ya tienen series: así el orden en que se añaden varios no depende de cuál se confirma primero.
// Solo en este dispositivo (como esperaAntes); una posición puesta a mano (arrastre) lo sustituye y, sin él, todo funciona como antes.
let esperaOrden = leer("espera-orden-v1") || {};
// v272: nombre del entreno original de las series COMPLETADAS que «Vaciar día» conserva como ejercicios sueltos (fecha|id de serie -> nombre). Va en el extra del día
// (entrenos.extra.hn, columna que ya existe; sin esquema nuevo), no en la serie ni en sus notas. Solo se usa para IDENTIFICAR en el historial (PR de la semana y
// exportación); no crea ningún entrenamiento activo. Quien tenga el entreno asignado en la serie (grupo) manda sobre este dato.
let nombresHist = leer("nombres-hist-v1") || {};
const nombreEntrenoHist = s => s.grupo || nombresHist[s.fecha + "|" + s.id] || "";
const guardarEsperaOrden = () => escribir("espera-orden-v1", esperaOrden);
// Al recibir su primera serie, el ejercicio se queda donde estaba en vez de irse al final
function colocarPrimeraSerie(fecha, id, grupo, eraEspera) {
  const k = fecha + "|" + id, antes = esperaAntes[k];
  delete esperaAntes[k];
  escribir("espera-antes-v1", esperaAntes);
  if (esperaOrden[k] !== undefined) { delete esperaOrden[k]; guardarEsperaOrden(); }   // v269
  if (!eraEspera || !antes) return;
  const g = estructuraDia(fecha).find(x => x.nombre === (grupo || ""));
  if (!g) return;
  const items = g.items.slice(), i = items.findIndex(x => x.clave.split("§")[0] === id && !x.clave.startsWith("b:")), j = items.findIndex(x => x.clave === antes);
  if (i < 0 || j < 0) return;
  const [it] = items.splice(i, 1);
  items.splice(items.findIndex(x => x.clave === antes), 0, it);
  reordenar(items.map(x => x.series), "");
}
// Pasar un ejercicio o bloque a otra sesión del mismo día (con Deshacer)
function moverASesion(series, destino) {
  if (!series.length) return;
  const antes = series.map(s => ["series", { ...s }]);
  series.forEach(s => cambiar("series", { ...s, grupo: destino }, true));
  persistir();
  pintarBloques(true);
  avisoDeshacer("Movido a «" + (destino || "Sin sesión") + "»", antes);
}
// Sesiones del día con sus ejercicios y bloques, en el orden en que se ven
// Clave de un elemento del día: «b:bloque», o el ejercicio y, si tiene parte, «ejercicio§parte»
// El mismo ejercicio puede ir dos veces en la misma parte: la 2.ª tarjeta es «ejercicio#2» (columna «copia»)
const claveSerie = s => s.bloque_id ? "b:" + s.bloque_id : s.ejercicio_id + (n0(s.copia) > 1 ? "#" + n0(s.copia) : "") + (s.seccion ? "§" + s.seccion : "");
const ejDeClave = k => String(k).split("§")[0].split("#")[0];
const copiaDeClave = k => parseInt(String(k).split("§")[0].split("#")[1], 10) || 0;
function estructuraDia(fecha) {
  const grupos = [];
  seriesDelDia(fecha).forEach(s => {
    let g = grupos.find(x => x.nombre === (s.grupo || ""));
    if (!g) grupos.push(g = { nombre: s.grupo || "", items: [] });
    const clave = claveSerie(s);
    let it = g.items.find(x => x.clave === clave);
    if (!it) g.items.push(it = { clave, series: [] });
    it.series.push(s);
  });
  return grupos;
}
const seriesDeGrupo = (fecha, nombre) => seriesDelDia(fecha).filter(s => (s.grupo || "") === nombre);
const seriesDeItem = (fecha, grupo, clave) => ((estructuraDia(fecha).find(g => g.nombre === grupo) || { items: [] }).items.find(x => x.clave === clave) || { series: [] }).series;
function moverItem(fecha, grupo, clave, paso) {
  const g = estructuraDia(fecha).find(x => x.nombre === grupo);
  if (!g) return;
  const i = g.items.findIndex(x => x.clave === clave), j = i + paso;
  if (i < 0 || j < 0 || j >= g.items.length) return;
  const items = g.items.slice();
  [items[i], items[j]] = [items[j], items[i]];
  reordenar(items.map(x => x.series), "Ejercicio movido");
}
function moverGrupo(fecha, nombre, paso) {
  // v249: orden visible real del día (incluye entrenos vacíos) y orden explícito persistente
  const dia = dias.find(d => d.id === fecha);
  const nombres = dia ? [...dia.bloquesEl.querySelectorAll(":scope > .grupo")].map(x => x.dataset.grupo || "") : gruposDelDia(fecha);
  const i = nombres.indexOf(nombre), j = i + paso;
  if (i < 0 || j < 0 || j >= nombres.length) return;
  [nombres[i], nombres[j]] = [nombres[j], nombres[i]];
  fijarOrden("g", fecha, nombres, nombres.map(n => seriesDeGrupo(fecha, n)), "Sesión movida");
}
// Asa ≡: se arrastra (dedo o ratón) con vista en vivo, o se mueve con las flechas del teclado
// zonas (opcional): { lista: () => [elementos], alSoltar: zona => … } — soltar encima de una (p. ej. la cabecera
// de «Calentamiento») mete el elemento dentro, como una app en una carpeta
// Las asas solo capturan el gesto dentro de su zona explícitamente habilitada.
function prepararArrastreAsa(asa, iniciar) {
  asa.addEventListener("contextmenu", e => { if (puedeReordenar(asa)) e.preventDefault(); });
  asa.addEventListener("pointerdown", e => {
    e.stopPropagation();   // un asa bloqueada tampoco inicia selección por pulsación larga en su fila
    if (!puedeReordenar(asa) || e.button > 0 || e.isPrimary === false || arrastreOrden) return;
    e.preventDefault();
    const id = e.pointerId;
    const limpiar = () => {
      document.removeEventListener("pointerup", terminar, true);
      document.removeEventListener("pointercancel", terminar, true);
      document.removeEventListener("touchstart", varios, true);
      asa.removeEventListener("lostpointercapture", perdido);
      if (arrastreOrden?.cancelar === cancelar) arrastreOrden = null;
    };
    const cancelar = () => {
      asa.dispatchEvent(new PointerEvent("pointercancel", { pointerId: id, pointerType: e.pointerType }));
      limpiar();
      try { if (asa.hasPointerCapture(id)) asa.releasePointerCapture(id); } catch {}
    };
    const terminar = ev => {
      if (ev.pointerId !== id) return;
      if (ev.type === "pointerup") {
        const r = (libreOrden(asa) || raizOrden(asa))?.getBoundingClientRect();
        if (!r || ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) { cancelar(); return; }
      }
      limpiar();
    };
    const varios = ev => { if (ev.touches.length !== 1) cancelar(); };
    const perdido = () => { if (arrastreOrden?.cancelar === cancelar) cancelar(); };
    arrastreOrden = { asa, cancelar };
    document.addEventListener("pointerup", terminar, true);
    document.addEventListener("pointercancel", terminar, true);
    document.addEventListener("touchstart", varios, { passive: true, capture: true });
    asa.addEventListener("lostpointercapture", perdido);
    iniciar(e);   // sin espera: touch-action está definido por el modo antes de apoyar el dedo
  });
}

function asaArrastre(el, hermanos, alSoltar, nombre, zonas) {
  const asa = document.createElement("button");
  asa.type = "button";
  asa.className = "asa";
  asa.textContent = "≡";
  asa.setAttribute("aria-label", "Mover " + nombre + " (activa Reordenar en esta zona y arrastra o usa las flechas arriba y abajo)");
  asa.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); });
  asa.addEventListener("keydown", e => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    if (!puedeReordenar(asa)) return;   // v344: se comprueba con el asa (antes con el elemento): igual para todas las zonas existentes y vale para la zona «listas»
    e.preventDefault();
    const h = hermanos(), i = h.indexOf(el), j = i + (e.key === "ArrowUp" ? -1 : 1);
    if (j < 0 || j >= h.length) return;
    const n = h.slice();
    [n[i], n[j]] = [n[j], n[i]];
    alSoltar(n);
  });
  // Arrastre: el elemento sigue al dedo con transform (en cada fotograma), los demás se apartan con una
  // transición corta y el orden se guarda una sola vez al soltar; cerca de los bordes la vista se desplaza sola
  prepararArrastreAsa(asa, e => {
    if (e.button > 0) return;
    e.preventDefault();
    e.stopPropagation();
    ultimoTocado = null;   // al arrastrar, lo movido va a su nuevo sitio: no se «sujeta» la pantalla
    const lista = hermanos(), idx = lista.indexOf(el), zl = zonas ? zonas.lista() : [];
    if ((lista.length < 2 && !zl.length) || idx < 0) return;
    let zona = null, cand = null, candDesde = 0, tZona = 0;
    try { asa.setPointerCapture(e.pointerId); } catch {}
    arrastreActivo = true;
    const sc = libreOrden(el);   // ventana con su propio desplazamiento (editor de superserie): la vista que se desplaza es la suya, no la de la página
    const y0 = sc ? sc.scrollTop : scrollY, cajas = lista.map(x => { const r = x.getBoundingClientRect(); return { top: r.top + y0, alto: r.height }; });
    const hueco = idx + 1 < cajas.length ? cajas[idx + 1].top - cajas[idx].top - cajas[idx].alto : idx > 0 ? cajas[idx].top - cajas[idx - 1].top - cajas[idx - 1].alto : 0;
    const paso = cajas[idx].alto + Math.max(0, hueco);
    let inicioY = e.clientY + y0;
    const zf = el.offsetHeight > 0 ? cajas[idx].alto / el.offsetHeight || 1 : 1;   // zoom del ordenador
    let dedoX = e.clientX, dedoY = e.clientY, destino = idx, pendiente = false, vivo = true, dyAplicado = 0;
    // v283 (partes entre entrenos): lo arrastrado se reduce con suavidad al estar sobre un entreno destino y lo hace desde el punto que agarra el dedo (antes saltaba: la escala era la de CSS,
    // sobre el centro y de golpe, y desplazaba el asa hasta ~29 px respecto al dedo). Solo para zonas que lo piden (las partes); el resto de arrastres no cambia
    let escala = 1, escalaAplicada = 1, gy = 0;
    if (zonas && zonas.layoutVivo) {
      const er = el.getBoundingClientRect(), gx = (e.clientX - er.left) / zf; gy = (e.clientY - er.top) / zf;
      el.style.transformOrigin = gx + "px " + gy + "px"; el.classList.add("entre-entrenos");
    }
    const aplicadoSib = new Map();   // v282: desplazamiento que lleva puesto cada hermano (para medir de nuevo si el diseño cambia)
    el.classList.add("arrastrando");
    lista.forEach(x => { if (x !== el) x.classList.add("apartandose"); });
    const bordes = () => {
      let arriba = 0, abajo = innerHeight;
      if (sc) {
        const rs = sc.getBoundingClientRect(); arriba = rs.top; abajo = rs.bottom;
        sc.querySelectorAll(".d-cab, .d-botones").forEach(b => {
          if (getComputedStyle(b).position !== "sticky") return;
          const r = b.getBoundingClientRect();
          if (r.height && r.top < rs.top + rs.height / 2) arriba = Math.max(arriba, r.bottom); else if (r.height) abajo = Math.min(abajo, r.top);
        });
        return { arriba, abajo };
      }
      document.querySelectorAll(".cabecera, .tabbar").forEach(b => {
        const pos = getComputedStyle(b).position;
        if (pos !== "sticky" && pos !== "fixed") return;
        const r = b.getBoundingClientRect();
        if (r.height && r.top < innerHeight / 2) arriba = Math.max(arriba, r.bottom); else if (r.height) abajo = Math.min(abajo, r.top);
      });
      return { arriba, abajo };
    };
    const pintar = () => {
      pendiente = false;
      if (!vivo) return;
      // Desplazamiento automático cerca de la cabecera o de la barra de pestañas
      const { arriba, abajo } = bordes();
      const desplazar = d => { if (sc) sc.scrollTop += d; else scrollBy(0, d); };
      if (dedoY < arriba + 48) desplazar(-Math.min(14, arriba + 48 - dedoY));
      else if (dedoY > abajo - 48) desplazar(Math.min(14, dedoY - (abajo - 48)));
      destino = idx;
      // ¿El dedo está encima de una zona? Entonces se resalta y los demás no se apartan
      let zc = zl.find(x => { const r = x.getBoundingClientRect(); return dedoX >= r.left && dedoX <= r.right && dedoY >= r.top && dedoY <= r.bottom; }) || null;
      // v283: la zona en la que ya estás no se pierde al pasar por el hueco entre tarjetas (18 px de margen): evita parpadeos y que lo arrastrado vuelva a ser grande de golpe
      if (!zc && zona && zonas.layoutVivo) { const r = zona.getBoundingClientRect(); if (dedoX >= r.left - 18 && dedoX <= r.right + 18 && dedoY >= r.top - 18 && dedoY <= r.bottom + 18) zc = zona; }
      if (zc !== cand) { cand = zc; candDesde = Date.now(); }
      const esperaZona = zonas && zonas.espera !== undefined ? zonas.espera : 450;   // v280: las zonas «entreno entero» (partes) responden casi al instante
      const z = cand && Date.now() - candDesde >= esperaZona ? cand : null;
      if (cand && !z) { clearTimeout(tZona); tZona = setTimeout(pedir, esperaZona + 20 - (Date.now() - candDesde)); }
      if (z !== zona) { if (zona) zona.classList.remove("zona-destino"); zona = z; if (zona) zona.classList.add("zona-destino"); el.classList.toggle("sobre-zona", !!zona); if (zonas && zonas.alCambiar) zonas.alCambiar(zona); }
      if (zona && zonas.alMoverDentro) zonas.alMoverDentro(zona, dedoY);   // v281: posición de inserción dentro de la zona (cada fotograma, también al desplazarse la vista)
      // v282: si una zona cambia el diseño (un entreno plegado que se despliega al mantener encima, o que se vuelve a plegar), lo arrastrado sigue bajo el dedo y las posiciones
      // de sus hermanos se miden de nuevo. Solo con zonas que lo piden (partes); los demás arrastres no cambian
      if (zonas && zonas.layoutVivo) {
        const s = el.getBoundingClientRect().top + scrollY - dyAplicado - gy * zf * (1 - escalaAplicada) - cajas[idx].top;
        if (Math.abs(s) > 0.5) {
          inicioY += s;
          // v283: lo arrastrado lleva escala; su caja se mide sin ella (si no, el desfase se acumulaba fotograma a fotograma)
          lista.forEach((x, k) => { const r = x.getBoundingClientRect(); cajas[k] = k === idx ? { top: r.top + scrollY - dyAplicado - gy * zf * (1 - escalaAplicada), alto: cajas[idx].alto } : { top: r.top + scrollY - (aplicadoSib.get(x) || 0), alto: r.height }; });
        }
      }
      // Cambia de sitio cuando el borde de lo arrastrado (el de abajo al bajar, el de arriba al subir) pasa la mitad del otro: igual de fácil en los dos sentidos
      const dy = dedoY + (sc ? sc.scrollTop : scrollY) - inicioY, arribaEl = cajas[idx].top + dy, abajoEl = arribaEl + cajas[idx].alto;
      dyAplicado = dy;
      lista.forEach((x, k) => {
        if (k === idx) return;
        if (zona) { x.style.transform = ""; aplicadoSib.set(x, 0); return; }
        const medio = cajas[k].top + cajas[k].alto / 2;
        let mueve = 0;
        if (k < idx && arribaEl < medio) { mueve = paso; destino--; }
        else if (k > idx && abajoEl > medio) { mueve = -paso; destino++; }
        x.style.transform = mueve ? "translate3d(0," + mueve / zf + "px,0)" : "";
        aplicadoSib.set(x, mueve);
      });
      if (zonas && zonas.layoutVivo) {
        const objetivoEsc = zona ? 0.92 : 1;
        escala += (objetivoEsc - escala) * 0.4;
        if (Math.abs(objetivoEsc - escala) < 0.003) escala = objetivoEsc; else pedir();
        escalaAplicada = escala;
        el.style.transform = "translate3d(0," + dy / zf + "px,0)" + (escala !== 1 ? " scale(" + escala.toFixed(4) + ")" : "");
      } else el.style.transform = "translate3d(0," + dy / zf + "px,0)";
      if (dedoY < arriba + 48 || dedoY > abajo - 48) pedir();
    };
    const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
    if (zonas) zonas.repintar = pedir;   // v282: la zona puede pedir un fotograma (p. ej. al desplegar un entreno con el dedo quieto)
    let movido = false;
    const mover = ev => { if (ev.clientX !== e.clientX || ev.clientY !== e.clientY) movido = true; dedoX = ev.clientX; dedoY = ev.clientY; pedir(); };
    const fin = ev => {
      if (!movido && ev.type === "pointerup") ev = { type: "pointercancel" };
      if (ev.type === "pointerup") ultimoGesto = Date.now();   // el gesto termina ahora, aunque el arrastre haya durado varios segundos
      vivo = false;
      clearTimeout(tZona);
      arrastreActivo = false;
      asa.removeEventListener("pointermove", mover);
      asa.removeEventListener("pointerup", fin);
      asa.removeEventListener("pointercancel", fin);
      // Validar siempre la suelta contra el rectángulo actual, incluso si había resaltado.
      // clientX/clientY y getBoundingClientRect comparten coordenadas de viewport, también tras scroll.
      let fueraDelOrigen = false;
      if (ev.type === "pointerup" && zonas && zl.length) {
        const xS = Number.isFinite(ev.clientX) ? ev.clientX : dedoX;
        const yS = Number.isFinite(ev.clientY) ? ev.clientY : dedoY;
        const dentro = r => xS >= r.left && xS <= r.right && yS >= r.top && yS <= r.bottom;
        const zc = zl.find(x => dentro(x.getBoundingClientRect())) || null;
        if (zona !== zc) {
          if (zona) zona.classList.remove("zona-destino");
          zona = zc;
          if (zonas.alCambiar) zonas.alCambiar(zc);
        }
        if (zc && zonas.alMoverDentro) zonas.alMoverDentro(zc, yS);
        const origen = zonas.layoutVivo && el.closest(".grupo");
        fueraDelOrigen = !!origen && !zc && !dentro(origen.getBoundingClientRect());
      }
      lista.forEach(x => { x.style.transform = ""; x.classList.remove("apartandose"); });
      el.classList.remove("arrastrando", "sobre-zona", "entre-entrenos"); el.style.transformOrigin = "";
      if (zona) zona.classList.remove("zona-destino");
      if (zonas && zonas.alCambiar) zonas.alCambiar(null);   // v280: oculta la indicación del destino (también al cancelar)
      if (ev.type !== "pointercancel" && zona) { el.style.transform = ""; zonas.alSoltar(zona); return; }
      if (ev.type === "pointercancel" || fueraDelOrigen || destino === idx) { if (repintarLuego) pintarBloques(true); return; }
      const nuevo = lista.slice();
      nuevo.splice(idx, 1);
      nuevo.splice(destino, 0, el);
      alSoltar(nuevo, el);
    };
    asa.addEventListener("pointermove", mover);
    asa.addEventListener("pointerup", fin);
    asa.addEventListener("pointercancel", fin);
  });
  return asa;
}

// Arrastrar un ejercicio o bloque dentro de su entreno: lo arrastrado sigue al dedo y un hueco marca dónde caerá.
// Los demás no cambian de parte: solo se apartan dentro de la suya para dejar sitio. El hueco puede ir:
// entre dos ejercicios, al principio de una parte (mitad de abajo de su título), al final (mitad de arriba de su
// «+ Ejercicio») o suelto entre dos partes (mitad de arriba del título de la de abajo, o de abajo del «+ Ejercicio» de la de arriba)
function asaArrastreDia(el, caja, hermanos, alSoltar, nombre, zonas) {
  const asa = asaArrastre(el, hermanos, alSoltar, nombre, zonas);   // teclado (flechas) como siempre
  const nuevo = asa.cloneNode(true);
  nuevo.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); });
  nuevo.addEventListener("keydown", e => asa.dispatchEvent(new KeyboardEvent("keydown", { key: e.key, bubbles: false, cancelable: true })) || e.preventDefault());
  prepararArrastreAsa(nuevo, e => {
    if (e.button > 0) return;
    e.preventDefault();
    e.stopPropagation();
    ultimoTocado = null;
    try { nuevo.setPointerCapture(e.pointerId); } catch {}
    arrastreActivo = true;
    // Sin «position: fixed» (en el iPhone descoloca): lo arrastrado sigue en su sitio sin ocupar espacio
    // (margen negativo) y se mueve con transform; el hueco ocupa su lugar
    const r0 = el.getBoundingClientRect(), y0 = e.clientY, sy0 = scrollY;
    // En el ordenador la app va con zoom (body): las medidas de pantalla se pasan a px de CSS dividiendo por él
    const zf = el.offsetHeight > 0 ? r0.height / el.offsetHeight || 1 : 1;
    const gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
    // v250: secuencia mixta del entreno (partes y elementos con su parte) para saber si cambia aunque el orden de los elementos sea el mismo
    // (p. ej., un suelto que pasa de delante a detrás de una parte vacía)
    const SEL_MIXTO = ":scope > .parte-caja, :scope > .bloque[data-clave], :scope > .parte-caja > .bloque[data-clave], :scope > .parte-caja > .letra-caja > .bloque[data-clave], .hueco-arrastre";
    const parteDeEl = x => ((x.closest(".parte-caja") || {}).dataset || {}).parte || "";
    const firma = l => l.map(x => x.t === "p" ? "P:" + x.nombre : "E:" + x.el.dataset.clave + "@" + x.dentro).join("\n");
    const firmaIni = firma([...caja.querySelectorAll(SEL_MIXTO)].map(x => x.classList.contains("parte-caja") ? { t: "p", nombre: x.dataset.parte || "" } : { t: "e", el: x, dentro: parteDeEl(x) }));
    const zonaFin = caja.closest(".bloques") || caja;
    zonaFin.classList.add("arrastre-ej");   // resalta los destinos «al final del entreno» (sin cambiar su tamaño)
    const ph = document.createElement("div");
    ph.className = "hueco-arrastre";
    ph.style.height = el.offsetHeight + "px";
    el.before(ph);
    el.classList.add("arrastrando", "arrastre-fijo");
    el.style.marginBottom = -(el.offsetHeight + gap) + "px";
    const zl = zonas ? zonas.lista().filter(z => z.closest(".bloque-rep")) : [];
    let dedoY = e.clientY, ultY = e.clientY, dir = 1, pendiente = false, vivo = true, zona = null, cand = null, candDesde = 0, tZona = 0;
    // Bordes de la pantalla (cabecera y barra fijas): se miden una vez
    let bArriba = 0, bAbajo = innerHeight;
    document.querySelectorAll(".cabecera, .tabbar").forEach(b => {
      const pos = getComputedStyle(b).position;
      if (pos !== "sticky" && pos !== "fixed") return;
      const r = b.getBoundingClientRect();
      if (r.height && r.top < innerHeight / 2) bArriba = Math.max(bArriba, r.bottom); else if (r.height) bAbajo = Math.min(bAbajo, r.top);
    });
    // Posiciones (en el documento, sin transiciones) de lo que puede recibir el hueco: se miden al empezar y cada vez que se mueve el hueco
    // Todo el día: también se puede soltar en otro entreno (su título lo pone el primero; su «+ Ejercicio», el último)
    const zonaDia = caja.closest(".bloques") || caja;
    const calcObjetivos = () => [...zonaDia.querySelectorAll(".grupo .bloque[data-clave], .grupo > .parte-caja > .parte-cab, .grupo > .parte-caja > .add-fila, .letra-caja > .letra-cab, .grupo > .add-fila, .grupo > .grupo-cab, .grupo > .fin-grupo")]
      .filter(x => x !== el && !el.contains(x) && x.offsetParent !== null);
    let objetivos = calcObjetivos();
    // Partes, letras o entrenos plegados: si te quedas un momento encima de su título se despliegan para poder
    // meter ahí el ejercicio; al soltar fuera vuelven a quedar plegados (y si lo sueltas dentro, se quedan abiertos)
    const diaId = (dias.find(d => d.col.contains(zonaDia)) || {}).id || "";
    const plegable = cab => {
      const cont = cab.parentElement;
      if (cab.classList.contains("parte-cab") && cont.classList.contains("p-plegada")) return { cont, cls: "p-plegada", key: "p|" + diaId + "|" + ((cont.closest(".grupo") || {}).dataset || {}).grupo + "|" + cont.dataset.parte };
      if (cab.classList.contains("letra-cab") && cont.classList.contains("l-plegada")) { const pc = cont.closest(".parte-caja"); return { cont, cls: "l-plegada", key: "l|" + diaId + "|" + ((cont.closest(".grupo") || {}).dataset || {}).grupo + "|" + (pc ? pc.dataset.parte : "") + "|" + cont.dataset.letra }; }
      if (cab.classList.contains("grupo-cab") && cont.classList.contains("g-plegado")) return { cont, cls: "g-plegado", key: diaId + "|" + (cont.dataset.grupo || "") };
      return null;
    };
    const abiertasTemp = [];
    let candPl = null, candPlDesde = 0, tPl = 0;
    let pos = [], baseEl = 0, trasEl = 0;
    const medir = () => {
      const sy = scrollY;
      pos = objetivos.map(x => { const r = x.getBoundingClientRect(); return { x, top: r.top + sy, bottom: r.bottom + sy }; });
      const re = el.getBoundingClientRect();
      baseEl = re.top + sy - trasEl;   // dónde estaría sin el transform
      zlPos = zl.map(x => { const r = x.getBoundingClientRect(); return { x, top: r.top + sy, bottom: r.bottom + sy }; });
      // v261 (FASE_03, mover un ejercicio a un bloque): caja entera de cada bloque que puede recibirlo (ver abajo)
      zbPos = zl.map(x => { const r = (x.closest(".bloque-rep") || x).getBoundingClientRect(); return { top: r.top + sy, bottom: r.bottom + sy }; });
    };
    let zlPos = [], zbPos = [];
    const moverHueco = hacer => {
      const antes = new Map(pos.map(p => [p.x, p.top]));
      hacer();
      objetivos.forEach(x => { x.style.transition = "none"; x.style.transform = ""; });
      medir();
      pos.forEach(p => {
        const d = antes.get(p.x) - p.top;
        if (!d) return;
        p.x.style.transform = "translate3d(0," + d / zf + "px,0)";
        requestAnimationFrame(() => { p.x.style.transition = "transform 0.15s ease"; p.x.style.transform = ""; });
      });
    };
    const colocar = (ref, donde) => {   // donde: "antes" | "despues"
      if (donde === "antes" ? ref.previousElementSibling === ph || ref.previousElementSibling === el && el.previousElementSibling === ph : ref.nextElementSibling === ph) return;
      moverHueco(() => donde === "antes" ? ref.before(ph) : ref.after(ph));
    };
    medir();
    // El hueco ya ocupa espacio: mantener el punto de agarre antes del primer movimiento.
    trasEl = r0.top + scrollY - baseEl;
    el.style.transform = "translate3d(0," + trasEl / zf + "px,0)";
    const pintar = () => {
      pendiente = false;
      if (!vivo) return;
      if (dedoY < bArriba + 48) scrollBy(0, -Math.min(14, bArriba + 48 - dedoY));
      else if (dedoY > bAbajo - 48) scrollBy(0, Math.min(14, dedoY - (bAbajo - 48)));
      const sy = scrollY, topDoc = r0.top + (dedoY - y0) + sy;   // el dedo manda: lo arrastrado no se separa de él
      trasEl = topDoc - baseEl;
      el.style.transform = "translate3d(0," + trasEl / zf + "px,0)";
      const yDedo = dedoY + sy;
      const zc = (zlPos.find(p => yDedo >= p.top && yDedo <= p.bottom) || {}).x || null;
      if (zc !== cand) { cand = zc; candDesde = Date.now(); }
      const z = cand && Date.now() - candDesde >= 450 ? cand : null;
      if (cand && !z) { clearTimeout(tZona); tZona = setTimeout(pedir, 470 - (Date.now() - candDesde)); }
      if (z !== zona) { if (zona) zona.classList.remove("zona-destino"); zona = z; if (zona) zona.classList.add("zona-destino"); el.classList.toggle("sobre-zona", !!zona); }
      // v261: con el dedo dentro de la caja de un bloque que puede recibir el ejercicio, el hueco NO se mueve. Antes, en cuanto el borde de lo
      // arrastrado entraba en el bloque, el hueco se colocaba delante o detrás de él y el título del bloque se desplazaba (tantos píxeles como
      // altura del ejercicio) antes de que pasaran los 450 ms de espera: la zona «soltar sobre el título» no se podía alcanzar. Al salir del
      // bloque, el hueco vuelve a seguir el borde, como siempre (reordenar no cambia)
      const enBloque = zbPos.some(p => yDedo >= p.top && yDedo <= p.bottom);
      if (!zona && !enBloque) {
        // Se mira con el borde de lo arrastrado: el de abajo al bajar, el de arriba al subir (igual de fácil en los dos sentidos)
        const y = dir > 0 ? topDoc + r0.height - 4 : topDoc + 4;
        const t = pos.find(p => y >= p.top && y <= p.bottom && !plegable(p.x));   // un título plegado no mueve el hueco: espera a desplegarse
        if (t) {
          const x = t.x, arribaMitad = y < (t.top + t.bottom) / 2;
          if (x.classList.contains("grupo-cab")) colocar(x, "despues");
          else if (x.classList.contains("fin-grupo")) colocar(x, "antes");   // v250: al final del entreno, después de todas sus partes, sin parte
          else if (x.classList.contains("parte-cab") || x.classList.contains("letra-cab")) arribaMitad ? colocar(x.parentElement, "antes") : colocar(x, "despues");
          else if (x.classList.contains("add-fila")) x.parentElement.classList.contains("parte-caja") ? (arribaMitad ? colocar(x, "antes") : colocar(x.parentElement, "despues")) : colocar(x, "antes");
          else colocar(x, arribaMitad ? "antes" : "despues");
        }
      }
      // Si el hueco se ha movido, su sitio de partida ha cambiado: se recoloca en el mismo fotograma (sin saltos)
      if (topDoc - baseEl !== trasEl) { trasEl = topDoc - baseEl; el.style.transform = "translate3d(0," + trasEl / zf + "px,0)"; }
      // Desplegar lo plegado si el dedo se queda un momento encima de su título
      const cabPl = pos.find(p => yDedo >= p.top && yDedo <= p.bottom && plegable(p.x));
      const cp = cabPl ? cabPl.x : null;
      if (cp !== candPl) { candPl = cp; candPlDesde = Date.now(); }
      if (candPl) {
        if (Date.now() - candPlDesde >= 350) {
          const info = plegable(candPl);
          if (info) { info.cont.classList.remove(info.cls); abiertasTemp.push(info); objetivos = calcObjetivos(); medir(); trasEl = topDoc - baseEl; el.style.transform = "translate3d(0," + trasEl / zf + "px,0)"; }
          candPl = null;
        } else { clearTimeout(tPl); tPl = setTimeout(pedir, 370 - (Date.now() - candPlDesde)); }
      }
      ph.classList.toggle("oculto", !!zona);
      if (dedoY < bArriba + 48 || dedoY > bAbajo - 48) pedir();
    };
    const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
    let movido = false;
    const mover = ev => { if (ev.clientX !== e.clientX || ev.clientY !== e.clientY) movido = true; dedoY = ev.clientY; if (Math.abs(dedoY - ultY) > 2) { dir = dedoY > ultY ? 1 : -1; ultY = dedoY; } pedir(); };
    const fin = ev => {
      if (!movido && ev.type === "pointerup") ev = { type: "pointercancel" };
      if (ev.type === "pointerup") ultimoGesto = Date.now();   // el gesto termina ahora, aunque el arrastre haya durado varios segundos
      if (!vivo) return;   // v252: una sola vez (pointerup/pointercancel y la pérdida de captura pueden llegar seguidos)
      vivo = false;
      zonaFin.classList.remove("arrastre-ej");
      clearTimeout(tZona); clearTimeout(tPl);
      arrastreActivo = false;
      // Soltado justo encima del título de un entreno o parte plegados (sin esperar a que se abra): entra ahí, al final,
      // y se despliega para que se vea
      let cambioPl = false;
      if (ev.type !== "pointercancel" && !zona) {
        const yF = dedoY + scrollY, cabF = pos.find(p => yF >= p.top && yF <= p.bottom && plegable(p.x));
        if (cabF) {
          const info = plegable(cabF.x), fin = info.cont.querySelector(":scope > .add-fila");
          if (info.cls === "l-plegada") info.cont.appendChild(ph);
          else if (fin) fin.before(ph); else info.cont.appendChild(ph);
          info.cont.classList.remove(info.cls);
          gruposPlegados[info.key] = 0; cambioPl = true;
        }
      }
      // Lo desplegado al pasar: donde ha caído se queda abierto; lo demás vuelve a plegarse
      abiertasTemp.forEach(info => {
        if (!zona && ev.type !== "pointercancel" && info.cont.contains(ph)) { gruposPlegados[info.key] = 0; cambioPl = true; }
        else info.cont.classList.add(info.cls);
      });
      if (cambioPl) escribir("grupos-plegados-v1", gruposPlegados);
      nuevo.removeEventListener("pointermove", mover);
      nuevo.removeEventListener("pointerup", fin);
      nuevo.removeEventListener("pointercancel", fin);
      nuevo.removeEventListener("lostpointercapture", perdido);
      el.classList.remove("arrastrando", "arrastre-fijo", "sobre-zona");
      el.style.transform = ""; el.style.marginBottom = "";
      objetivos.forEach(x => { x.style.transition = ""; x.style.transform = ""; });
      if (zona) zona.classList.remove("zona-destino");
      if (ev.type !== "pointercancel" && zona) { ph.remove(); zonas.alSoltar(zona); return; }
      const destParte = ph.closest(".parte-caja") ? ph.closest(".parte-caja").dataset.parte || "" : "";
      const cajaDest = ph.closest(".grupo") || caja;
      const orden = [...cajaDest.querySelectorAll(".bloque[data-clave], .hueco-arrastre")].filter(x => x !== el).map(x => x === ph ? el : x);
      orden.mixto = [...cajaDest.querySelectorAll(SEL_MIXTO)].filter(x => x !== el).map(x => x.classList.contains("parte-caja") ? { t: "p", nombre: x.dataset.parte || "" } : { t: "e", el: x === ph ? el : x, dentro: x === ph ? destParte : parteDeEl(x) });
      ph.remove();
      if (ev.type === "pointercancel") { if (repintarLuego) pintarBloques(true); return; }
      if (cajaDest !== caja) { alSoltar(orden, el, destParte, cajaDest.dataset.grupo || ""); return; }
      const antes = hermanos();
      const igual = antes.length === orden.length && antes.every((x, k) => x === orden[k]) && destParte === (el.dataset.parte || "") && firma(orden.mixto) === firmaIni;
      if (igual) { if (repintarLuego) pintarBloques(true); return; }
      alSoltar(orden, el, destParte);
    };
    nuevo.addEventListener("pointermove", mover);
    nuevo.addEventListener("pointerup", fin);
    nuevo.addEventListener("pointercancel", fin);
    // v252: si el navegador pierde el puntero sin pointerup ni pointercancel, se trata como una cancelación: todo vuelve a su sitio y
    // lo desplegado al pasar se vuelve a plegar (antes el arrastre se quedaba a medias, con el hueco y las partes abiertas)
    const perdido = () => fin({ type: "pointercancel" });
    nuevo.addEventListener("lostpointercapture", perdido);
  });
  return nuevo;
}

// ---------- Vista de un solo día ----------
function abrirDia(id) {
  if (!id) return;
  if (zonaReordenar && zonaReordenar !== "dia:" + id) terminarModoOrden();
  const previo = diaAbierto, visible = !$("vistaSemana").hidden;
  limpiarAnimDia();   // v349: cualquier cambio de día corta una animación o un gesto en curso
  diaAbierto = id;
  escribir("dia-abierto-v1", { id, abierto: iso(new Date()) });
  desplazamiento = Math.round((lunesDe(deIso(id)) - lunesDe(new Date())) / 6048e5);
  if ($("vistaSemana").hidden) verPestana("semana"); else pintarSemana();
  scrollTo(0, 0);
  if (visible && previo && previo !== id) entrarDia(id > previo ? 1 : -1);   // el día posterior entra desde la derecha; el anterior, desde la izquierda
}
// ---------- v349: animación del cambio de día ----------
// Solo transform/opacity sobre #semana (el contenedor del día visible; los 7 días siguen pintados en el DOM). Entrada: el día nuevo entra desde el lado que toca (~220 ms).
// Gesto: el día actual SIGUE AL DEDO; al soltar, si pasa ≈35 % del ancho (o hay velocidad), sale por ese lado (~180 ms) y el nuevo día entra desde el lado contrario (también
// entre semanas: no se muestra el vecino pegado, solo se desliza el actual y entra el nuevo); si no, vuelve a su sitio. prefers-reduced-motion: cambio instantáneo.
const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let animDia = null;   // { anim, saliendo }
// v350: se mueve TODO lo que hay bajo la tira como un solo bloque: aviso del mesociclo (#mesoBanda, si se ve), resumen de semana (#resumenSem, si se ve), «Molestias y lesiones» (#molestiasSem, abierto o cerrado tal cual) y el día (#semana).
// La tira y la cabecera de semana se quedan fijas. Mismo transform/opacity y mismas fases en todos.
const IDS_BLOQUE_DIA = ["mesoBanda", "resumenSem", "molestiasSem", "semana"];
const bloqueDia = () => IDS_BLOQUE_DIA.map($).filter(e => e && !e.hidden);
function estiloBloque(transform, opacity, willChange, soloVisibles) { IDS_BLOQUE_DIA.forEach(id => { const e = $(id); if (e && !(soloVisibles && e.hidden)) { e.style.transform = transform; e.style.opacity = opacity; e.style.willChange = willChange; } }); }
function animarBloque(frames, opts) {
  const as = bloqueDia().map(e => e.animate(frames, opts));
  if (!as.length) return null;
  return { cancel() { as.forEach(a => { try { a.cancel(); } catch {} }); }, set onfinish(f) { as[0].onfinish = f; }, set oncancel(f) { as[0].oncancel = f; } };
}
function limpiarAnimDia() {
  if (animDia && animDia.anim) { try { animDia.anim.cancel(); } catch {} }
  animDia = null; gestoDia = null;
  estiloBloque("", "", "");
}
function entrarDia(dir) {
  const el = $("semana");
  if (sinMovimiento() || $("vistaSemana").hidden || !el.animate) return;
  const w = el.getBoundingClientRect().width || innerWidth;
  const a = animarBloque([{ transform: "translateX(" + dir * Math.min(w * 0.3, 160) + "px)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }], { duration: 220, easing: "ease-out" });
  if (!a) return;
  const mio = { anim: a }; animDia = mio;
  const fin = () => { if (animDia === mio) animDia = null; };
  a.onfinish = fin; a.oncancel = fin;
}
function cerrarDia() {
  terminarModoOrden();
  diaAbierto = null;
  escribir("dia-abierto-v1", null);
  pintarSemana();
}
$("volverSemana").addEventListener("click", cerrarDia);
$("diaAnt").addEventListener("click", () => abrirDia(iso(sumarDias(deIso(diaAbierto), -1))));
$("diaSig").addEventListener("click", () => abrirDia(iso(sumarDias(deIso(diaAbierto), 1))));
// Tocar «Semana» estando ya en la semana con un día abierto vuelve a la semana entera
let semanaVisible = false;
$("tabSemana").addEventListener("pointerdown", () => { semanaVisible = !$("vistaSemana").hidden; });
$("tabSemana").addEventListener("click", () => { if (!semanaVisible) return; if (SEMANA_COMPLETA) { if (diaAbierto) cerrarDia(); } else abrirDia(iso(new Date())); });   // v348: tocar «Semana» estando en ella lleva a hoy
// Deslizar en horizontal sobre el día pasa al anterior o al siguiente (no desde el borde, que es el «atrás» de Safari)
let gestoDia = null;
// v349: el gesto empieza en cualquier punto del día (también sobre ejercicios y series), salvo desde el borde izquierdo (el «atrás» de Safari), sobre campos de escritura,
// el editor y las asas de arrastre; no con el modo «Reordenar» activo ni mientras se arrastra. El scroll vertical sigue siendo de la página.
// v350: el gesto también puede empezar en el bloque de «Molestias y lesiones» / aviso del mesociclo / resumen de semana, salvo sobre campos, botones y su cabecera (summary)
const alIniciarGestoDia = e => {
  const t = e.touches[0], fuera = e.currentTarget !== $("semana");
  gestoDia = diaAbierto && !(animDia && animDia.saliendo) && !zonaReordenar && !arrastreActivo && !arrastreOrden && e.touches.length === 1 && t.clientX > 30 && !e.target.closest("input, textarea, select, .editor, .asa" + (fuera ? ", button, summary, a" : ""))
    ? { x: t.clientX, y: t.clientY, fase: 0, dx: 0, m: [[e.timeStamp, t.clientX]] } : null;
};
function volverDia(dx) {   // el gesto no se completa: el día vuelve a su sitio
  const el = $("semana");
  estiloBloque("", "", "");
  if (sinMovimiento() || !el.animate || !dx) { animDia = null; return; }
  const a = animarBloque([{ transform: "translateX(" + dx + "px)" }, { transform: "translateX(0)" }], { duration: 160, easing: "ease-out" });
  if (!a) { animDia = null; return; }
  const mio = { anim: a }; animDia = mio;
  const fin = () => { if (animDia === mio) animDia = null; };
  a.onfinish = fin; a.oncancel = fin;
}
const alMoverGestoDia = e => {
  const g = gestoDia; if (!g) return;
  if (e.touches.length !== 1) { const dx = g.fase ? g.dx : 0; gestoDia = null; if (g.fase) volverDia(dx); return; }
  const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
  if (!g.fase) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) * 0.7) { gestoDia = null; return; }   // vertical: scroll de la página
    if (Math.abs(dx) < 12 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    g.fase = 1;
    if (!sinMovimiento()) { limpiarAnimDia(); gestoDia = g; bloqueDia().forEach(e => { e.style.willChange = "transform"; }); }
  }
  g.dx = dx; g.m.push([e.timeStamp, t.clientX]); if (g.m.length > 6) g.m.shift();
  if (!sinMovimiento()) { const w = $("semana").getBoundingClientRect().width || innerWidth; estiloBloque("translateX(" + dx + "px)", String(1 - Math.min(0.4, Math.abs(dx) / w * 0.6)), "transform", true); }
};
const alCancelarGestoDia = () => { const g = gestoDia; gestoDia = null; if (g && g.fase) volverDia(g.dx); };
const alTerminarGestoDia = e => {
  const g = gestoDia; gestoDia = null;
  if (!g) return;
  const t = e.changedTouches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
  const el = $("semana"), w = el.getBoundingClientRect().width || innerWidth;
  const m = g.m.filter(x => x[0] >= e.timeStamp - 100), v = m.length > 1 ? (m[m.length - 1][1] - m[0][1]) / Math.max(1, m[m.length - 1][0] - m[0][0]) : 0;   // px/ms, solo con los últimos 100 ms (una pausa antes de soltar cancela el «flick»)
  const reducido = sinMovimiento();
  const completa = reducido ? Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy) : g.fase === 1 && (Math.abs(dx) > w * 0.35 || (Math.abs(v) > 0.45 && Math.abs(dx) > 40));
  if (!completa) { if (g.fase) volverDia(dx); return; }
  const destino = iso(sumarDias(deIso(diaAbierto), dx < 0 ? 1 : -1));
  if (reducido || !el.animate) { limpiarAnimDia(); abrirDia(destino); return; }
  const op = el.style.opacity || 1;
  estiloBloque("", "", "");
  const a = animarBloque([{ transform: "translateX(" + dx + "px)", opacity: op }, { transform: "translateX(" + (dx < 0 ? -1 : 1) * w * 0.5 + "px)", opacity: 0 }], { duration: 180, easing: "ease-out", fill: "forwards" });
  if (!a) { abrirDia(destino); return; }
  const mio = { anim: a, saliendo: true }; animDia = mio;
  a.onfinish = () => { if (animDia === mio) abrirDia(destino); };   // abrirDia limpia la salida y lanza la entrada desde el lado contrario
  a.oncancel = () => { if (animDia === mio) animDia = null; };
};
["semana", "molestiasSem", "mesoBanda", "resumenSem"].forEach(id => {
  const el = $(id);
  el.addEventListener("touchstart", alIniciarGestoDia, { passive: true });
  el.addEventListener("touchmove", alMoverGestoDia, { passive: true });
  el.addEventListener("touchcancel", alCancelarGestoDia, { passive: true });
  el.addEventListener("touchend", alTerminarGestoDia, { passive: true });
});
window.addEventListener("resize", () => { if (animDia || gestoDia) limpiarAnimDia(); });
window.addEventListener("orientationchange", () => { if (animDia || gestoDia) limpiarAnimDia(); });
// Días desplegados o plegados a mano; se recuerdan unas semanas
let desplegados = {}; // todos los días empiezan plegados en cada apertura
const desplegado = id => desplegados[id] ?? false;
function ponerPlegado(d, plegado) {
  if (plegado && puedeReordenar(d.col)) terminarModoOrden();
  d.col.classList.toggle("plegado", plegado);
  d.col.querySelector(".dia-abrir").setAttribute("aria-expanded", String(!plegado));
  d.col.querySelector(".dia-cuerpo").inert = plegado;
  actualizarModoOrden();
}
function plegarDia(d) {
  if (diaAbierto) return;
  desplegados[d.id] = !desplegado(d.id);
  const limite = iso(sumarDias(new Date(), -60));
  Object.keys(desplegados).forEach(k => { if (k < limite) delete desplegados[k]; });
  escribir("dias-desplegados-v1", desplegados);
  ponerPlegado(d, !desplegados[d.id]);
  if (desplegados[d.id]) verAlAbrir(d.col);
  $("hoyBtn").hidden = desplazamiento === 0 && desplegado(iso(new Date()));
}
// Tras abrir un desplegable, si su contenido queda fuera de la pantalla se desplaza lo justo para verlo
// (si es más alto que la pantalla, su cabecera queda arriba); scroll-margin deja sitio a la cabecera y a las pestañas
function verAlAbrir(el) {
  const rapido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(() => el.scrollIntoView({ block: "nearest", behavior: rapido ? "auto" : "smooth" }), rapido ? 0 : 280);
}

// Cabecera de cada día: anillo de series hechas, resumen de una línea (día plegado) y botón de entreno
function anilloSvg(f) {
  const c = 2 * Math.PI * 15;
  return '<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="a-fondo" cx="18" cy="18" r="15"/><circle class="a-hecho" cx="18" cy="18" r="15" stroke-dasharray="' +
    (f * c).toFixed(1) + " " + c.toFixed(1) + '" transform="rotate(-90 18 18)"/></svg>';
}
function pintarCabDia(dia) {
  const del = seriesDelDia(dia.id), h = del.filter(hecha).length, e = db.entrenos[dia.id] || {};
  dia.anillo.hidden = !del.length;
  if (del.length) {
    dia.anillo.innerHTML = anilloSvg(h / del.length) + "<span></span>";
    dia.anillo.lastChild.textContent = h + "/" + del.length;
    dia.anillo.classList.toggle("completo", h === del.length);
    dia.anillo.setAttribute("aria-label", h + " de " + del.length + " series hechas");
  }
  // Día plegado: su título (primera línea del texto o sus sesiones); si no hay ninguno, el resumen de series
  const titulo = aTexto(e.html || "").split("\n").map(l => l.trim()).find(Boolean) || "";
  const sesiones = [...new Set(del.map(s => s.grupo).filter(Boolean))];
  const nombre = titulo || sesiones.join(" + ");
  dia.resumenEl.classList.toggle("es-titulo", !!nombre);
  const km = lineasTotal(del).map(l => l.corto).join(" · ");
  dia.resumenEl.textContent = nombre ? (km ? km + " · " : "") + nombre
    : [km, del.length ? h + "/" + del.length + " series" : "", n0(e.rpe) ? "esfuerzo " + e.rpe + "/10" : ""].filter(Boolean).join(" · ") || "Nada apuntado";
  dia.resumenEl.title = nombre;
  dia.empezarEl.hidden = !del.length;
  const variasSesiones = new Set(del.map(s => s.grupo || "")).size > 1;
  dia.empezarEl.textContent = del.length && h === del.length ?
    (variasSesiones ? "✓ Día completado · Ver entrenos" : "✓ Completado · Ver entreno") :
    variasSesiones ? "▶ Elegir entreno" : h ? "▶ Seguir entreno (" + h + "/" + del.length + ")" : "▶ Empezar entreno";
}

// ---------- Deshacer, deslizar y récords ----------
let deshacerPend = null, timerAviso = null;
const capaArriba = () => ($("dlgEnSeries").open ? $("dlgEnSeries") : $("dlgEntreno").open ? $("dlgEntreno") : document.body);   // v328: el aviso con Deshacer va en la capa más alta
function avisoDeshacer(texto, deshacer, pr, arriba) {   // v331: «arriba» (solo tras ✓ Hecha en la pantalla de serie) lo coloca en una zona libre y lo acorta; los demás usos no cambian
  const t = $("toast");
  deshacerSug = null;
  if (t.parentNode !== capaArriba()) capaArriba().appendChild(t);
  deshacerPend = deshacer || null;
  $("toastTxt").textContent = texto;
  $("toastBtn").hidden = !deshacerPend;
  t.classList.toggle("pr", !!pr);
  t.classList.toggle("toast-arriba", !!arriba);
  t.hidden = false;
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => { t.hidden = true; deshacerPend = null; }, arriba ? 3500 : pr ? 6000 : 5000);
}
$("toastBtn").addEventListener("click", () => {
  if (deshacerSug) { const f = deshacerSug; deshacerSug = null; $("toast").hidden = true; f(); return; }
  if (!deshacerPend) return;
  deshacerPend.forEach(([t, f]) => { if (t === "fn") { f(); return; } const c = { ...f }; delete c.sucio; cambiar(t, c, true); });   // v279: «fn» = paso de restauración propio
  deshacerPend = null;
  persistir();
  $("toast").hidden = true;
  pintarTodo();
  if (ent) pintarEntreno();
});
function celebrar() {
  if (navigator.vibrate) navigator.vibrate(40);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const f = $("fiesta");
  if (f.parentNode !== capaArriba()) capaArriba().appendChild(f);
  f.textContent = "";
  const colores = ["var(--gold)", "var(--accent)", "var(--carrera)", "var(--fuerza)"];
  for (let k = 0; k < 22; k++) {
    const p = document.createElement("i");
    p.style.left = (Math.random() * 100).toFixed(1) + "%";
    p.style.animationDelay = (Math.random() * 0.3).toFixed(2) + "s";
    p.style.background = colores[k % 4];
    f.appendChild(p);
  }
  f.classList.remove("on"); void f.offsetWidth; f.classList.add("on");
  setTimeout(() => { f.classList.remove("on"); f.textContent = ""; }, 1800);
}
// Avisa del récord (con celebración) o, si no lo es, de que la serie está hecha; las dos con Deshacer
function avisarSiPR(fila, deshacer, modo) {   // v332: modo «vista» (Ver todas las series): ningún aviso flotante (el récord sale en su línea de mensaje); modo «pantalla» (pantalla de serie): sin aviso normal, solo el de récord (arriba); sin modo: como siempre
  const pr = hecha(fila) && prsEj(fila.ejercicio_id).has(fila.id);
  if (pr) { celebrar(); if (modo !== "vista") avisoDeshacer("¡Nuevo récord! " + nombreEj(fila.ejercicio_id) + " · " + serieTexto(fila), deshacer, true, modo === "pantalla"); }
  else if (deshacer && !modo) avisoDeshacer("Serie hecha · " + nombreEj(fila.ejercicio_id), deshacer);
  return pr;
}
function marcarHecha(antes, fila) {
  cambiar("series", fila);
  pintarBloques(true);
  avisarSiPR(fila, [["series", antes]]);
}
// Volver a pendiente una serie hecha: deja de contar para récords, volumen y marcas; los objetivos se recalculan
function desmarcar(s, sinAviso) {
  cambiar("series", { ...s, hecha: false });
  pintarBloques(true);
  if (!sinAviso) avisoDeshacer("Serie marcada como pendiente · " + nombreEj(s.ejercicio_id), [["series", s]]);
}
function botonHecha(s, texto, nombre) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "n n-hecha";
  b.textContent = texto;
  b.title = "Marcar como pendiente";
  b.setAttribute("aria-label", "Hecha: " + nombre + ". Pulsa para marcarla como pendiente");
  b.addEventListener("click", () => desmarcar(s));
  return b;
}
function borrarSerie(s) {
  cambiar("series", { ...s, borrado: true });
  pintarBloques(true);
  avisoDeshacer("Serie borrada · " + nombreEj(s.ejercicio_id), [["series", s]]);
}
// ---------- Modo entreno: una serie cada vez, en grande, con el descanso integrado ----------
let ent = null, bloqueoPantalla = null;
// Mismo orden que en pantalla: por sesión y, dentro, ejercicio a ejercicio o bloque ronda a ronda
function colaEntreno(fecha, grupo = null) {
  const delDia = seriesDelDia(fecha).filter(s => grupo === null || (s.grupo || "") === grupo), cola = [];
  let grupos = [];
  delDia.forEach(s => { if (!grupos.includes(s.grupo || "")) grupos.push(s.grupo || ""); });
  grupos = aplicarOrdenExplicito(grupos, ordenGrupos[fecha], g => g);   // v249: mismo orden de entrenos que Semana (incluidos los que estaban vacíos)
  grupos.forEach(g => {
    let partes = [];
    delDia.filter(s => (s.grupo || "") === g).forEach(s => {
      const nombre = s.seccion || "";
      let p = nombre ? partes.find(x => x.nombre === nombre) : partes[partes.length - 1];
      if (!p || (!nombre && p.nombre)) { p = { nombre, filas: [] }; partes.push(p); }
      p.filas.push(s);
    });
    partes = aplicarOrdenExplicito(partes, ordenPartes[fecha + "|" + g], p => p.nombre);   // v249: mismo orden de partes que Semana
    partes.forEach(p => {
      const claves = [...new Set(p.filas.map(claveSerie))];
      claves.forEach(k => p.filas.filter(s => claveSerie(s) === k)
        .sort((a, b) => sOrden(a, b)).forEach(s => cola.push(s.id)));
    });
  });
  return cola;
}
function sOrden(a, b) { return a.bloque_id ? n0(a.ronda) - n0(b.ronda) || n0(a.orden) - n0(b.orden) : n0(a.orden) - n0(b.orden); }
const serieEnt = () => ent && db.series[ent.cola[ent.i]];
// Misma ocurrencia que Semana; en superserie, solo el ejercicio activo de ese bloque.
// v347: etiqueta de orden (A1, B2, «A3» de una superserie…) de la serie, TAL COMO está en Semana: se lee de la propia tarjeta del día (la calcula pintarDia con las letras
// nuevas, las partes y el orden vigentes; así las dos pantallas no pueden discrepar). Un ejercicio que no está en una parte con nombre no la lleva: cadena vacía.
function etiquetaOrdenDe(s) {
  const cont = ent && ent.dia && ent.dia.bloquesEl; if (!s || !cont) return "";
  const sel = '[data-clave="' + CSS.escape(claveSerie(s)) + '"]';
  for (const g of cont.querySelectorAll(":scope > .grupo")) {
    if ((g.dataset.grupo || "") !== (s.grupo || "")) continue;
    for (const el of g.querySelectorAll(sel)) {
      if ((el.dataset.parte || "") !== (s.seccion || "")) continue;
      const e = el.querySelector(":scope > .bloque-cab .etq-orden");
      return e ? e.textContent : "";
    }
  }
  return "";
}
function nombreConEtiqueta(cont, s, nombre) {   // «A2 · Nombre» (etiqueta discreta, como en Semana) o solo el nombre
  cont.textContent = "";
  const t = etiquetaOrdenDe(s);
  if (t) { const e = document.createElement("span"); e.className = "etq-orden etq-ent"; e.textContent = t; e.setAttribute("aria-label", "Orden " + t); cont.appendChild(e); }
  cont.appendChild(document.createTextNode(nombre));
}
function ocurrenciaNotaEntreno(s) {
  const lista = seriesDeItem(s.fecha, s.grupo || "", claveSerie(s));
  return s.bloque_id ? lista.filter(x => x.ejercicio_id === s.ejercicio_id) : lista;
}
// MEJ-ENT-016 (v377): la descripción de la FICHA del ejercicio (solo lectura) bajo su nombre, aparte de las instrucciones del día (recuadro amarillo, MEJ-ENT-014).
// Larga: recortada a unas líneas; tocarla la muestra entera y volver a tocar la pliega. Sin descripción: no aparece nada. No toca borradores, serie, progreso ni descanso.
let enDescAbierta = "";
function pintarDescEntreno() {
  const s = serieEnt(), e = s && ejercicioVivo(s.ejercicio_id), txt = String(e?.notas || "").trim(), b = $("enDesc");
  b.hidden = !txt;
  if (!txt) { b.textContent = ""; return; }
  b.textContent = "";
  const t = document.createElement("span"); t.className = "en-desc-t"; t.textContent = txt; b.appendChild(t);   // v378: el recorte (line-clamp) va en un <span> interior: WebKit no lo aplica al contenido directo de un <button>
  const abierta = enDescAbierta === s.ejercicio_id;
  b.classList.toggle("abierta", abierta); b.setAttribute("aria-expanded", String(abierta));
  b.setAttribute("aria-label", "Descripción de la ficha de " + nombreEj(s.ejercicio_id) + (abierta ? ": tocar para recortar" : ": tocar para verla entera"));
  b.title = "Descripción de la ficha (solo lectura)";
}
$("enDesc").addEventListener("click", () => { const s = serieEnt(); if (!s) return; enDescAbierta = enDescAbierta === s.ejercicio_id ? "" : s.ejercicio_id; pintarDescEntreno(); });
function pintarNotaEntreno() {
  const s = serieEnt();
  $("enNota").textContent = s?.nota || "+ Añadir instrucciones";
  $("enNota").hidden = !s;
  $("enNota").setAttribute("aria-label", (s?.nota ? "Editar" : "Añadir") + " instrucciones de este ejercicio en este entreno y día");
}
async function editarNotaEntreno() {
  const contexto = ent, s = serieEnt();
  if (!s || !$("dlgEntreno").open) return;
  const alcance = ocurrenciaNotaEntreno(s);
  const distintas = new Set(alcance.map(x => x.nota || "")).size > 1;
  const ids = (distintas ? [s] : alcance).map(x => x.id);
  const foto = lista => JSON.stringify(lista.map(x => [x.id, x.nota || ""]).sort((a, b) => a[0].localeCompare(b[0])));
  const antes = foto(alcance), quitar = $("dlgTexto").querySelector('[data-cerrar="quitar"]');
  const oculto = quitar.hidden, aria = $("txtInput").getAttribute("aria-label");
  quitar.hidden = true; $("txtInput").setAttribute("aria-label", "Instrucciones de este entreno y día");
  let texto;
  try {
    texto = await pedirTexto((distintas ? "Instrucciones de esta serie" : "Instrucciones comunes") + " · " + nombreEj(s.ejercicio_id), s.nota || "",
      (distintas ? "Hay instrucciones distintas: solo se editará la serie activa. " : "Se aplicará a las " + ids.length + " series de esta ocurrencia. ") + "Ejercicio «" + nombreEj(s.ejercicio_id) + "», entrenamiento «" + (s.grupo || "Sin nombre") + "», día " + s.fecha + (s.seccion ? ", parte «" + s.seccion + "»" : "") + ". No cambia otros ejercicios, otras apariciones ni la ficha general. Para quitar el texto, bórralo y pulsa Guardar.");
  } finally { quitar.hidden = oculto; if (aria === null) $("txtInput").removeAttribute("aria-label"); else $("txtInput").setAttribute("aria-label", aria); }
  if (texto === null || texto === (s.nota || "")) return;
  if (ent !== contexto || serieEnt()?.id !== s.id || !$("dlgEntreno").open || foto(ocurrenciaNotaEntreno(s)) !== antes) {
    setEstado("La serie o sus instrucciones han cambiado. Abre de nuevo el editor; no se ha guardado el texto."); return;
  }
  ids.forEach(id => cambiar("series", { ...db.series[id], nota: texto }, true));
  persistir(); pintarNotaEntreno(); // No repintar magnitudes, progreso ni descanso.
}
$("enNota").addEventListener("click", editarNotaEntreno);
function empezarEntreno(dia, grupo) {
  if (grupo === undefined) {
    const grupos = [...new Set(seriesDelDia(dia.id).map(s => s.grupo || ""))];
    const abiertos = [...dia.bloquesEl.querySelectorAll(":scope > .grupo:not(.g-plegado)")].map(x => x.dataset.grupo || "").filter(g => grupos.includes(g));
    if (grupos.length > 1) {
      abrirMenu("Elige un entreno", "Los completados se pueden abrir para revisar lo registrado.", grupos.map(g => {
        const filas = seriesDelDia(dia.id).filter(s => (s.grupo || "") === g), hechas = filas.filter(hecha).length;
        return { texto: (hechas === filas.length ? "✓ " : "▶ ") + (g || (grupos.some(Boolean) ? "Ejercicios sueltos" : "Entreno 1")) +
          (hechas === filas.length ? " · Completado" : hechas ? " · Seguir (" + hechas + "/" + filas.length + ")" : " · Empezar"),
          accion: () => empezarEntreno(dia, g) };
      }));
      return;
    }
    grupo = abiertos.length === 1 ? abiertos[0] : grupos[0];
  }
  if (grupo === undefined) return;
  const cola = colaEntreno(dia.id, grupo);
  if (!cola.length) return;
  const i = cola.findIndex(id => !hecha(db.series[id]));
  ent = { dia, grupo, cola, i: Math.max(0, i), fin: 0, timer: null, campos: [] };
  $("enDescanso").hidden = true;
  $("enFin").hidden = true;
  $("dlgEntreno").showModal();
  pintarEntreno();
  if (navigator.wakeLock) navigator.wakeLock.request("screen").then(w => { bloqueoPantalla = w; }).catch(() => {});
}
function pintarEntreno() {
  ent.cola = ent.cola.filter(id => db.series[id] && !db.series[id].borrado && (db.series[id].grupo || "") === ent.grupo && ejercicioVivo(db.series[id].ejercicio_id));
  if (!ent.cola.length) { salirEntreno(); return; }
  ent.i = Math.min(ent.i, ent.cola.length - 1);
  const s = serieEnt(), tipo = tipoDe(s.ejercicio_id), dist = esDistancia(tipo), lista = ent.cola.map(id => db.series[id]);
  const hechas = lista.filter(hecha).length;
  $("enProg").textContent = "Serie " + (ent.i + 1) + " de " + lista.length + " · " + hechas + (hechas === 1 ? " hecha" : " hechas");
  $("enBarra").style.width = (hechas / lista.length * 100).toFixed(1) + "%";
  $("enGrupo").textContent = (s.grupo || NOMBRES[ent.dia.i] + " " + fmt(deIso(ent.dia.id))) + (s.seccion ? " · " + s.seccion : "");
  nombreConEtiqueta($("enEj"), s, nombreEj(s.ejercicio_id));   // v347: etiqueta de orden como en Semana
  $("enEj").appendChild(etiquetaTipo(tipo));
  const videoEj = ejercicioVivo(s.ejercicio_id);
  $("enVideo").hidden = !idYoutube(videoEj?.video_url);
  $("enVideo").setAttribute("aria-label", "Ver el vídeo de " + nombreEj(s.ejercicio_id));
  pintarNotaEntreno();
  pintarDescEntreno();   // v377 (MEJ-ENT-016)
  if (s.bloque_id) {
    const rondas = Math.max.apply(null, lista.filter(x => x.bloque_id === s.bloque_id).map(x => n0(x.ronda)));
    $("enSerie").textContent = "Superserie · ronda " + n0(s.ronda) + " de " + rondas;
  } else if (s.calentamiento) {
    $("enSerie").textContent = "Calentamiento";
  } else {
    const mismas = lista.filter(x => x.ejercicio_id === s.ejercicio_id && !x.bloque_id && !x.calentamiento && (x.grupo || "") === (s.grupo || ""));
    $("enSerie").textContent = "Serie " + (mismas.indexOf(s) + 1) + " de " + mismas.length;
  }
  $("enValor").textContent = serieTexto(s);
  $("enValor").classList.toggle("hecha", hecha(s));
  const kg = dist ? 0 : pesoMostrado(s), o = tipo === "carrera" && !hecha(s) ? objetivoSerie(s) : null;
  const dolor = molestiasDe(s.ejercicio_id);
  $("enExtra").textContent = [hecha(s) ? "✓ Hecha" : "", kg && usaBarra(s.ejercicio_id) ? textoDiscos(kg) : "", o ? textoObjetivo(o) : "", descTexto(s),
    dolor.length ? "⚠ cuidado con: " + dolor.map(m => m.zona).join(", ") : ""].filter(Boolean).join(" · ");
  // Calentamiento sugerido al llegar a la primera serie de un ejercicio
  const delEj = s.bloque_id ? [] : seriesDelDia(ent.dia.id).filter(x => x.ejercicio_id === s.ejercicio_id && claveCalent(ent.dia.id, s.ejercicio_id, [x]) === claveCalent(ent.dia.id, s.ejercicio_id, [s]));
  ent.calent = s.bloque_id ? null : sugerenciaCalent(ent.dia.id, s.ejercicio_id, delEj);
  $("enCalent").hidden = !ent.calent;
  $("enCalentSi").disabled = !(ent.calent && ent.calent.length);
  if (ent.calent) $("enCalentT").textContent = textoCalent(ent.calent);
  // Campos para apuntar lo que de verdad se hizo
  const mov = tipo === "movilidad";
  // v271: un ejercicio sin carga (ver sinCarga) no pide kg si la serie no tiene ninguno guardado; si ya lo tiene, el campo se muestra para no ocultar el dato
  const sc = !dist && !mov && sinCarga(s.ejercicio_id) && !cargaGuardada(s);
  const sinReps = !dist && soloTiempo(s.ejercicio_id) && !(n0(s.reps) > 0);   // v371: la ficha solo admite tiempo y la serie no tiene repeticiones guardadas
  ent.campos = sinReps && !sc && !mov ? ["kg", "s"] : sc ? (sinReps || !(n0(s.reps) > 0) && (n0(s.tiempo) > 0 || s.max_tiempo) ? ["s", "reps"] : ["reps", "s"]) : dist ? (n0(s.distancia) > 0 ? ["m", "t"] : ["t", "m"]) : !mov && ((n0(s.tiempo) > 0 || s.max_tiempo) && !(n0(s.reps) > 0) || conDistFuerza(s) && !(n0(s.reps) > 0)) ? ["kg", "s"] : mov ? (!sinReps && (n0(s.reps) > 0 || !(n0(s.tiempo) > 0)) ? ["reps", "s"] : ["s", "reps"]) : ["kg", "reps"];
  // Repeticiones antes de kg también en el recorrido de foco; mover la etiqueta completa conserva sus controles.
  $("enB").closest(".en-campo").hidden = sinReps && ent.campos[1] === "reps";   // v371: sin campo de repeticiones (queda 0); el tiempo es el primero
  const primerCampo = $(ent.campos[0] === "kg" && ent.campos[1] === "reps" ? "enB" : "enA").closest(".en-campo");
  if (primerCampo.parentElement.firstElementChild !== primerCampo) primerCampo.parentElement.prepend(primerCampo);
  const etiqueta = { kg: "Peso (kg)", reps: "Repeticiones" + (s.por_lado ? " por lado" : ""), m: enKm() ? "Kilómetros" : "Metros", t: "Tiempo", s: "Tiempo" + (s.por_lado ? " por lado" : "") + " (45 = segundos)" };
  const objPct = !dist && !mov && !hecha(s) ? objetivoPctSerie(s) : null;   // v338: objetivo/sugerencia aparte; el campo de peso queda vacío
  const valor = c => c === "kg" ? (kg && !(objPct && objPct.campo === "kg") ? num(kg) : "") : c === "reps" ? ((s.ciclo_id === "auto" || esRango(s)) && !hecha(s) ? "" : n0(s.reps) || "")
    : c === "m" ? distCampo(s.distancia) : c === "s" ? (n0(s.tiempo) > 0 ? (n0(s.tiempo) < 60 ? String(n0(s.tiempo)) : fmtTiempo(s.tiempo)) : "") : n0(s.tiempo) ? fmtTiempo(s.tiempo) : "";
  [["enA", "enEtA"], ["enB", "enEtB"]].forEach(([inp, et], k) => {
    const c = ent.campos[k];
    $(et).textContent = etiqueta[c] + ((dist || mov || sc || conDistFuerza(s)) && k === 1 ? " (opcional)" : "");
    $(inp).value = valor(c);
    $(inp).inputMode = c === "reps" ? "numeric" : "decimal";
    // En carrera, el ejemplo del tiempo es el objetivo de la serie (si lo hay), no un número cualquiera
    const obj = c === "t" && !hecha(s) ? objetivoSerie(s) : null;
    const esMaxE = !hecha(s) && !(n0(s.reps) > 0) && !(n0(s.tiempo) > 0);
    $(inp).placeholder = c === "reps" && esRango(s) && !hecha(s) ? rangoTxt(s) + ": ¿cuántas?" : c === "reps" && (s.ciclo_id || esMaxE) ? "máx: ¿cuántas?" : c === "s" ? (esMaxE ? "máx: ¿cuántos s?" : "45") : c === "t" ? (obj && obj.tiempo ? "obj. " + fmtTiempo(obj.tiempo) : "3:40") : "";
  });
  let cajaObj = $("enObjPct");
  if (!cajaObj) { cajaObj = document.createElement("div"); cajaObj.id = "enObjPct"; cajaObj.className = "en-objpct"; primerCampo.parentElement.before(cajaObj); }
  cajaObj.textContent = ""; cajaObj.hidden = !(objPct && ent.campos.includes(objPct.campo || "kg"));
  if (!cajaObj.hidden && objPct.campo === "reps") {   // v345: % del máximo de repeticiones: la sugerencia es el marcador del campo de reps; no se guarda sola
    const o1 = document.createElement("span"); o1.textContent = objPct.obj; cajaObj.appendChild(o1);
    if (objPct.sug) { const o2 = document.createElement("strong"); o2.textContent = objPct.sug; cajaObj.appendChild(o2); }
    const kR = ent.campos.indexOf("reps"), inpR = $(kR === 0 ? "enA" : "enB");
    inpR.placeholder = objPct.reps > 0 ? String(objPct.reps) : "reps";
    if (objPct.reps > 0) {
      const bu = document.createElement("button"); bu.type = "button"; bu.className = "nav-btn en-usar"; bu.textContent = "Usar " + objPct.reps + " reps";
      bu.setAttribute("aria-label", "Usar las " + objPct.reps + " repeticiones sugeridas en el campo de repeticiones (no confirma la serie)");
      bu.addEventListener("click", () => { inpR.value = String(objPct.reps); inpR.dispatchEvent(new Event("input", { bubbles: true })); inpR.focus(); });
      cajaObj.appendChild(bu);
    }
  } else if (!cajaObj.hidden) {
    const o1 = document.createElement("span"); o1.textContent = objPct.obj; cajaObj.appendChild(o1);
    if (objPct.sug) { const o2 = document.createElement("strong"); o2.textContent = objPct.sug; cajaObj.appendChild(o2); }
    [["enA", "enEtA"], ["enB", "enEtB"]].forEach(([inp], k) => { if (ent.campos[k] === "kg") $(inp).placeholder = objPct.kg ? num(objPct.kg) : "kg"; });
    if (objPct.kg > 0) {   // v339: «Usar sugerido» copia el sugerido al campo de peso (no guarda ni marca hecha); se puede corregir después
      const bu = document.createElement("button"); bu.type = "button"; bu.className = "nav-btn en-usar"; bu.textContent = "Usar " + num(objPct.kg) + " kg";
      bu.setAttribute("aria-label", "Usar el peso sugerido de " + num(objPct.kg) + " kg en el campo de peso (no confirma la serie)");
      bu.addEventListener("click", () => { const k = ent.campos.indexOf("kg"); if (k < 0) return; const inp = $(k === 0 ? "enA" : "enB"); inp.value = num(objPct.kg); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.focus(); });
      cajaObj.appendChild(bu);
    }
  }
  $("enHecha").textContent = hecha(s) ? "Guardar cambios" : "✓ Hecha";
  $("enDesmarcar").hidden = !hecha(s);
  $("enAviso").textContent = "";
  $("enAnt").disabled = ent.i === 0;
  $("enSig").disabled = ent.i >= lista.length - 1;
  pintarListaEntreno();   // v374
}
// ---------- v374 (MEJ-UI-020 L10): lista de series siempre visible bajo «✓ Hecha» + respuesta visible al marcar ----------
// Misma ocurrencia que «Ver todas las series» (día, entreno, parte y copia; en una superserie, la superserie entera por rondas). Solo lee datos: ✓ y «desmarcar» reutilizan
// ensConfirmar / ensDesmarcar (que a su vez ejecutan #enHecha / desmarcar); tocar una fila salta a esa serie como ‹ ›. No hay ningún guardado propio.
function filasOcurrenciaEnt(s) {
  if (s.bloque_id) return seriesDeItem(s.fecha, s.grupo || "", claveSerie(s)).filter(x => !x.borrado && x.bloque_id === s.bloque_id).sort((a, b) => n0(a.ronda) - n0(b.ronda) || a.orden - b.orden);
  return ocurrenciaNotaEntreno(s).filter(x => !x.borrado).sort(sOrden);
}
function entIrA(id) {
  const k = ent.cola.indexOf(id);
  if (k < 0 || k === ent.i) return;
  const s = serieEnt();
  if (s && !hecha(s) && ensPesoLibre(s) && ent.campos[0] === "kg" && ent.campos[1] === "reps") {   // lo escrito sin confirmar se conserva como borrador (igual que al abrir «Ver todas las series»)
    ent.borr = ent.borr || {};
    const b = {}, kgT = $("enA").value.trim(), rT = $("enB").value.trim();
    if (kgT !== ensKgTxt(s)) b.kg = kgT;
    if (rT !== ensRepsTxt(s)) b.reps = rT;
    if (Object.keys(b).length) ent.borr[s.id] = { ...(ent.borr[s.id] || {}), ...b };
  }
  ent.i = k; pintarEntreno(); ensAplicarBorradorActiva();
}
function pintarListaEntreno() {
  const cont = $("enLista"), s = ent && serieEnt();
  if (!cont) return;
  const filas = s ? filasOcurrenciaEnt(s) : [];
  if (!s || (filas.length < 2 && !s.bloque_id)) { cont.hidden = true; cont.textContent = ""; return; }
  if (!ent.ensFijo && !$("dlgEnSeries").open) ent.ensRef = { ...s };   // ensConfirmar / ensDesmarcar usan esta identidad (la misma con la que se abriría «Ver todas las series»); con la vista abierta o durante la acción no se cambia (v329: la vista sigue ligada a su ocurrencia)
  const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt !== undefined) x.textContent = txt; return x; };
  const bloque = !!s.bloque_id;
  cont.textContent = ""; cont.hidden = false;
  const hechas = filas.filter(hecha).length;
  const cab = el("p", "en-l-cab");
  const tit = el("span", "en-l-tit"); nombreConEtiqueta(tit, s, bloque ? "Superserie completa" : "Series del ejercicio");
  cab.append(tit, el("span", "en-l-n", hechas + "/" + filas.length + " hechas"));
  cont.appendChild(cab);
  const muchas = filas.length > 8;   // con muchas series, las hechas quedan plegadas (el estado vive solo en memoria) para que la actual y las pendientes sigan a la vista
  const ul = el("ul", "en-l-ul");
  let n = 0, ronda = null, plegadas = 0;
  let rondaPrev = null;
  filas.forEach(f => {
    if (bloque && n0(f.ronda) !== rondaPrev) { rondaPrev = n0(f.ronda); n = 0; }   // en una superserie la numeración vuelve a 1 en cada ronda
    n += f.calentamiento ? 0 : 1;
    const esHecha = hecha(f), esAct = f.id === s.id;
    if (muchas && esHecha && !esAct && !ent.listaHechas) { plegadas++; return; }
    if (bloque && n0(f.ronda) !== ronda) { ronda = n0(f.ronda); ul.appendChild(el("li", "en-l-ronda", "Ronda " + ronda)); }
    const li = el("li", "en-l-fila" + (esHecha ? " en-l-hecha" : "") + (esAct ? " en-l-act" : ""));
    li.dataset.lid = f.id;
    const ok = el("button", "en-l-ok", esHecha ? "✓" : String(f.calentamiento ? "·" : n)); ok.type = "button"; ok.setAttribute("aria-pressed", String(esHecha));
    const nom = bloque ? nombreEj(f.ejercicio_id) : (f.calentamiento ? "Calentamiento" : "Serie " + n);
    ok.setAttribute("aria-label", esHecha ? "Hecha: " + nom + ". Pulsa para marcarla como pendiente" : "Marcar hecha: " + nom);
    ok.addEventListener("click", () => {
      ent.ensFijo = true;
      try {
        if (esHecha) ensDesmarcar(f.id);
        else { ensConfirmar(f.id); if (!hecha(db.series[f.id])) entIrA(f.id); }   // si falta algún dato, se va a esa serie para completarlo (la vista cerrada no muestra el aviso)
      } finally { ent.ensFijo = false; pintarListaEntreno(); }
    });
    const ir = el("button", "en-l-ir"); ir.type = "button";
    ir.append(el("span", "en-l-nom", bloque ? nombreEj(f.ejercicio_id) : nom), el("span", "en-l-res", serieTexto(f).replace(/(\d) (reps?|kg|s|min|m|km)\b/g, "$1\u00a0$2").replace(/ \(/g, "\u00a0(")));
    ir.setAttribute("aria-label", "Ir a " + nom + ": " + serieTexto(f)); if (esAct) ir.setAttribute("aria-current", "step");
    ir.addEventListener("click", () => entIrA(f.id));
    li.append(ok, ir); ul.appendChild(li);
  });
  if (plegadas) { const li = el("li", "en-l-mas"), b = el("button", "nav-btn", "Mostrar " + plegadas + (plegadas === 1 ? " hecha" : " hechas")); b.type = "button"; b.addEventListener("click", () => { ent.listaHechas = true; pintarListaEntreno(); }); li.appendChild(b); ul.insertBefore(li, ul.firstChild); }
  if (muchas && ent.listaHechas) { const li = el("li", "en-l-mas"), b = el("button", "nav-btn", "Ocultar las hechas"); b.type = "button"; b.addEventListener("click", () => { ent.listaHechas = false; pintarListaEntreno(); }); li.appendChild(b); ul.insertBefore(li, ul.firstChild); }
  cont.appendChild(ul);
}
// v374 (A): respuesta visible al marcar «✓ Hecha». Solo clases CSS (animationend/reflow, sin temporizadores); con prefers-reduced-motion no hay animación (CSS)
function animarClase(x, cls) { if (!x) return; x.classList.remove(cls); void x.offsetWidth; x.classList.add(cls); }
function animarHecha(id) {
  animarClase($("enHecha"), "ok-anim");
  const fila = document.querySelector('#enLista [data-lid="' + id + '"]'); if (fila) animarClase(fila, "ev-hecha");
  ["enEj", "enSerie", "enValor", "enExtra"].forEach(i => animarClase($(i), "en-entra")); animarClase(document.querySelector("#dlgEntreno .en-campos"), "en-entra");
}
function siguientePendiente() {
  const n = ent.cola.length;
  const sig = Array.from({ length: n }, (_, k) => (ent.i + 1 + k) % n).find(k => !hecha(db.series[ent.cola[k]]));
  if (sig === undefined) {
    $("enFin").hidden = false;
    $("enTotal").textContent = lineasTotal(ent.cola.map(id => db.series[id]).filter(Boolean)).map(l => l.texto + (l.detalle ? " · " + l.detalle : "")).join("\n");
  } else ent.i = sig;
  pintarEntreno();
}
$("enHecha").addEventListener("click", () => {
  const s = serieEnt();
  if (!s) return;
  // El entrenamiento no activa audio: conserva la música de otras aplicaciones.
  const a = $("enA"), b = $("enB"), aviso = t => { $("enAviso").textContent = t; };
  const fila = { ...s, hecha: true };
  if (tipoDe(s.ejercicio_id) === "fuerza" && esMaxSinDato(s) && !s.max_tiempo) { if (soloTiempo(s.ejercicio_id) && !(n0(s.reps) > 0)) fila.max_tiempo = true; else fila.max_reps = true; }   // «máx reps» de antes, sin marca; v371: en un ejercicio solo tiempo, la serie al máximo es «máx tiempo»
  if (ent.campos[0] === "kg" && ent.campos[1] === "reps") {
    const kg = parseFloat((a.value.trim() || "0").replace(",", ".")), reps = parseInt(b.value, 10);
    if (!(kg >= 0)) { aviso("Revisa el peso."); a.focus(); return; }
    if (!(reps > 0)) { aviso("Pon las repeticiones que has hecho."); b.focus(); return; }
    fila.peso = kg; fila.reps = reps;
    if (s.ciclo_id === "auto") { const c = cicloActivo(s.ejercicio_id); fila.ciclo_id = c ? c.id : ""; }
  } else if (ent.campos.includes("s")) {
    const v = {}; v[ent.campos[0]] = a.value; v[ent.campos[1]] = b.value;
    if (ent.campos[0] === "kg") { const kg = parseFloat((v.kg.trim() || "0").replace(",", ".")); if (!(kg >= 0)) { aviso("Revisa el peso."); a.focus(); return; } fila.peso = kg; }
    fila.reps = parseInt(v.reps, 10) || 0;
    fila.tiempo = leerSegs(v.s);
    if (isNaN(fila.tiempo)) { aviso("Revisa el tiempo (por ejemplo 45 o 1,30)."); return; }
    if (!(fila.reps > 0) && !(fila.tiempo > 0) && !conDistFuerza(s)) { aviso(soloTiempo(s.ejercicio_id) && !(n0(s.reps) > 0) ? "Pon el tiempo." : "Pon las repeticiones o el tiempo."); return; }   // v262: con distancia, el tiempo es opcional
  } else {
    const v = {}; v[ent.campos[0]] = a.value; v[ent.campos[1]] = b.value;
    fila.distancia = leerDist(v.m);
    fila.tiempo = leerTiempo(v.t);
    if (isNaN(fila.tiempo)) { aviso("Revisa el tiempo (por ejemplo 3,40)."); return; }
    if (!(fila.distancia > 0) && !(fila.tiempo > 0)) { aviso("Pon los metros o el tiempo."); return; }
  }
  const yaHecha = hecha(s);
  cambiar("series", fila);
  pintarBloques(true);
  avisarSiPR(fila, [["series", s]], ent.ensSilencio ? "vista" : "pantalla");   // v332: sin aviso «Serie hecha» (se corrige con «↺ Marcar como pendiente»); el de récord se conserva
  if (yaHecha) { pintarEntreno(); return; }
  siguientePendiente();
  animarHecha(s.id);   // v374 (A)
  // v361: el descanso CONFIGURADO en la serie sale siempre, también tras la última serie (sobre la pantalla final «Entreno completado»); sin descanso configurado no sale nada.
  // La recuperación en metros (solo distancia) sigue sin mostrarse tras la última serie, como antes.
  const ultima = !$("enFin").hidden;
  if (n0(fila.descanso) > 0) empezarDescanso(n0(fila.descanso));
  else if (!ultima && n0(fila.rec_dist) > 0) mostrarRecuperacion(n0(fila.rec_dist));
});
document.querySelectorAll("#dlgEntreno .paso").forEach((p, k) => p.querySelectorAll("button").forEach(x => x.addEventListener("click", () => {
  if (ent) ajustarCampo(p.querySelector("input"), ent.campos[k], x.classList.contains("mas") ? 1 : -1);
})));
function empezarDescanso(seg) {
  ent.fin = Date.now() + seg * 1000;
  $("enDescTit").textContent = "Descanso";
  $("enDescanso").classList.remove("fin");
  $("enDescanso").hidden = false;
  $("enMenos").hidden = $("enMas").hidden = false;
  clearInterval(ent.timer);
  ent.timer = setInterval(ticDescanso, 250);
  ticDescanso();
}
function ticDescanso() {
  const r = Math.max(0, Math.ceil((ent.fin - Date.now()) / 1000));
  $("enReloj").textContent = fmtTiempo(r);
  if (r <= 0) finDescanso();
}
function finDescanso() {
  clearInterval(ent.timer);
  ent.timer = null;
  $("enDescanso").classList.add("fin");
  $("enDescTit").textContent = "¡A por la siguiente!";
  // Aviso visual y vibración, sin pitido que interrumpa la música.
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  setTimeout(() => { if (ent && !ent.timer) $("enDescanso").hidden = true; }, 4000);
}
function mostrarRecuperacion(m) {
  clearInterval(ent.timer);
  ent.timer = null;
  $("enDescanso").classList.remove("fin");
  $("enDescTit").textContent = "Recuperación";
  $("enReloj").textContent = fmtDist(m);
  $("enMenos").hidden = $("enMas").hidden = true;
  $("enDescanso").hidden = false;
}
const moverDescanso = seg => {
  if (!ent || !ent.fin) return;
  ent.fin = Math.max(Date.now(), ent.fin) + seg * 1000;
  $("enDescanso").classList.remove("fin");
  $("enDescTit").textContent = "Descanso";
  if (!ent.timer) ent.timer = setInterval(ticDescanso, 250);
  ticDescanso();
};
$("enMenos").addEventListener("click", () => moverDescanso(-15));
$("enMas").addEventListener("click", () => moverDescanso(15));
$("enSaltarD").addEventListener("click", () => { clearInterval(ent.timer); ent.timer = null; ent.fin = 0; $("enDescanso").hidden = true; });
// Abre el mismo visor de la ficha sin cerrar ni repintar el entrenamiento.
$("enFicha").addEventListener("click", () => {   // v271
  const s = serieEnt();
  if (s) abrirFichaEntreno(s.ejercicio_id);
});
$("enVideo").addEventListener("click", () => {
  const s = serieEnt(), e = s && ejercicioVivo(s.ejercicio_id);
  if ($("dlgEntreno").open && e && idYoutube(e.video_url)) verVideo(e);
});
$("enAnt").addEventListener("click", () => { if (ent.i > 0) { ent.i--; pintarEntreno(); } });
$("enDesmarcar").addEventListener("click", () => { const s = serieEnt(); if (!s || !hecha(s)) return; $("enFin").hidden = true; desmarcar(s, true); pintarEntreno(); });   // v332: sin aviso flotante
$("enCalentSi").addEventListener("click", () => {
  const s = serieEnt();
  if (!s || !ent.calent) return;
  const delEj = seriesDelDia(ent.dia.id).filter(x => x.ejercicio_id === s.ejercicio_id && claveCalent(ent.dia.id, s.ejercicio_id, [x]) === claveCalent(ent.dia.id, s.ejercicio_id, [s]));
  const nuevas = aceptarCalent(ent.dia.id, s.ejercicio_id, s.grupo, delEj, ent.calent);
  if (!nuevas.length) { pintarEntreno(); return; }
  ent.cola = colaEntreno(ent.dia.id, ent.grupo);
  ent.i = Math.max(0, ent.cola.indexOf(nuevas[0].id));
  pintarEntreno();
});
$("enCalentNo").addEventListener("click", () => { const s = serieEnt(); if (s) rechazarCalent(ent.dia.id, s.ejercicio_id, [s]); pintarEntreno(); });
$("enSig").addEventListener("click", () => { if (ent.i < ent.cola.length - 1) { ent.i++; pintarEntreno(); } });
// ---------- MEJ-ENT-015 (v328): vista de todas las series de la ocurrencia actual + Autorrellenar peso ----------
// La pantalla de serie activa no cambia. La vista agrupa por la MISMA ocurrencia que las instrucciones del entreno (día / entreno / parte / copia o, en superserie,
// solo el ejercicio en curso de ese bloque, por ronda). Los borradores de reps/kg viven en memoria mientras dura el entreno y no confirman nada.
// «Hecha» reutiliza EXACTAMENTE la acción de la pantalla actual (#enHecha): descanso, progreso, orden y marcas son los de siempre.
const ensKgTxt = s => pesoMostrado(s) ? num(pesoMostrado(s)) : "";
const ensRepsTxt = s => ((s.ciclo_id === "auto" || esRango(s)) && !hecha(s)) ? "" : String(n0(s.reps) || "");
// Series con campos kg/reps (los mismos criterios que decide pintarEntreno para ["kg", "reps"])
function ensKgReps(s) {
  const tipo = tipoDe(s.ejercicio_id);
  if (esDistancia(tipo) || tipo === "movilidad") return false;
  if (sinCarga(s.ejercicio_id) && !cargaGuardada(s)) return false;
  if (soloTiempo(s.ejercicio_id) && !(n0(s.reps) > 0)) return false;   // v371: solo tiempo: sin campo de repeticiones (se apunta en la pantalla de la serie)
  return !((n0(s.tiempo) > 0 || s.max_tiempo) && !(n0(s.reps) > 0) || conDistFuerza(s) && !(n0(s.reps) > 0));
}
// Peso libre en kg: ni calentamiento, ni peso de ciclo/Bilbo, ni porcentaje del RM
const ensPesoLibre = s => ensKgReps(s) && !s.calentamiento && !s.ciclo_id && !(n0(s.pct) > 0);
// v329: la vista queda ligada a la ocurrencia con la que se abrió (ent.ensRef); no cambia de ejercicio aunque la acción «Hecha» avance a otra serie
// v346: en una SUPERSERIE la vista muestra TODOS sus ejercicios, por ronda y, dentro de la ronda, en el orden de la superserie (el resto de vistas, como antes)
const ensFilas = () => {
  const r = ent && ent.ensRef; if (!r) return [];
  if (r.bloque_id) return seriesDeItem(r.fecha, r.grupo || "", claveSerie(r)).filter(x => !x.borrado && x.bloque_id === r.bloque_id).sort((a, b) => n0(a.ronda) - n0(b.ronda) || a.orden - b.orden);
  return ocurrenciaNotaEntreno(r).filter(x => !x.borrado).sort(sOrden);
};
function ensAplicarBorradorActiva() {
  const s = serieEnt(), b = s && ent.borr && ent.borr[s.id];
  if (!b || hecha(s) || !ensPesoLibre(s)) return;
  if (b.kg !== undefined) $("enA").value = b.kg;
  if (b.reps !== undefined) $("enB").value = b.reps;
}
function pintarVistaSeries() {
  const cuerpo = $("ensCuerpo"), filas = ensFilas(), base = ent && ent.ensRef, desp = $("dlgEnSeries").scrollTop;
  if (!ent || !base || !filas.length) { if ($("dlgEnSeries").open) $("dlgEnSeries").close(); return; }
  const activa = serieEnt(), act = activa && filas.some(x => x.id === activa.id) ? activa : filas.find(x => !hecha(x)) || null;   // resaltada: la activa si es de esta ocurrencia; si no, la primera pendiente
  const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt !== undefined) x.textContent = txt; return x; };
  cuerpo.textContent = "";
  const bloque = !!base.bloque_id;
  const rondasB = bloque ? [...new Set(filas.map(x => n0(x.ronda)))].sort((a, b) => a - b) : [], ejsB = bloque ? filas.filter(x => n0(x.ronda) === rondasB[0]).map(x => x.ejercicio_id).filter((x, i, a) => a.indexOf(x) === i) : [];
  const nombre = bloque ? ejsB.map(nombreEj).join(" + ") : nombreEj(base.ejercicio_id);   // v346
  { const pe = el("p", "ens-ej"); nombreConEtiqueta(pe, base, nombre); cuerpo.appendChild(pe); }   // v347: etiqueta de orden (en superserie, la de la superserie)
  cuerpo.appendChild(el("p", "ens-sub", (bloque ? "Superserie · " + rondasB.length + (rondasB.length === 1 ? " ronda" : " rondas") + " · " + ejsB.length + (ejsB.length === 1 ? " ejercicio" : " ejercicios") + " · " : "") + (base.grupo || "Entreno") + (base.seccion ? " · " + base.seccion : "")));
  const hayKg = filas.some(ensPesoLibre);
  const cab = el("div", "ens-fila ens-cab");
  cab.append(el("span", "", bloque ? "Ejercicio" : "Serie"), el("span", "", "Reps"));
  if (bloque) cab.classList.add("ens-b");
  const kgCab = el("span", "ens-kgcab"); kgCab.appendChild(el("span", "", "Kg"));
  let auto = null;
  if (hayKg) {
    auto = el("button", "nav-btn ens-auto", "Autorrellenar"); auto.type = "button"; auto.id = "ensAuto"; auto.disabled = true;
    auto.setAttribute("aria-label", "Autorrellenar peso: copia el peso de la serie elegida a las series pendientes que hay debajo");
    kgCab.appendChild(auto);
  }
  cab.append(kgCab, el("span", "", "Hecha")); cuerpo.appendChild(cab);
  let n = 0, rondaPintada = null;
  filas.forEach(s => {
    n += s.calentamiento ? 0 : 1;
    if (bloque && n0(s.ronda) !== rondaPintada) { rondaPintada = n0(s.ronda); cuerpo.appendChild(el("h4", "ens-ronda", "Ronda " + rondaPintada)); }   // v346: un encabezado por ronda
    const f = el("div", "ens-fila" + (bloque ? " ens-b" : "")); f.dataset.sid = s.id;
    if (act && s.id === act.id) f.classList.add("ens-activa");
    const kgRep = ensKgReps(s), hecho = hecha(s), b = (ent.borr && ent.borr[s.id]) || {};
    f.appendChild(el("span", "ens-n", s.calentamiento ? "Cal." : bloque ? nombreEj(s.ejercicio_id) : String(n)));
    if (!kgRep) {   // otras medidas: solo lectura (se editan en la pantalla de la serie)
      const t = el("span", "ens-texto", serieTexto(s)); f.appendChild(t); t.style.gridColumn = "2 / 4";
      const oT = !hecho ? objetivoPctSerie(s) : null;   // v345: también aquí (p. ej. % del máximo de repeticiones en un ejercicio sin carga)
      if (oT) f.dataset.objpct = oT.obj + (oT.sug ? " · " + oT.sug : "");
    } else {
      const rIn = document.createElement("input"), kIn = document.createElement("input");
      [rIn, kIn].forEach(i => { i.autocomplete = "off"; });
      rIn.inputMode = "numeric"; kIn.inputMode = "decimal"; rIn.dataset.campo = "reps"; kIn.dataset.campo = "kg";
      const etqF = s.calentamiento ? "calentamiento" : bloque ? "ronda " + n0(s.ronda) + ", " + nombreEj(s.ejercicio_id) : "serie " + n;
      rIn.setAttribute("aria-label", "Repeticiones, " + etqF); kIn.setAttribute("aria-label", "Peso en kg, " + etqF);
      const editable = !hecho && ensPesoLibre(s);
      const objV = !hecho ? objetivoPctSerie(s) : null;   // v338: serie con objetivo en %: el peso hecho queda vacío; el objetivo/sugerido va en su línea
      rIn.value = b.reps !== undefined ? b.reps : ensRepsTxt(s); kIn.value = b.kg !== undefined ? b.kg : objV && objV.campo === "kg" ? "" : ensKgTxt(s);
      if (objV && objV.campo === "kg") kIn.placeholder = objV.kg ? num(objV.kg) : "–";
      if (objV && objV.campo === "reps") { rIn.value = b.reps !== undefined ? b.reps : (n0(s.reps) > 0 ? String(n0(s.reps)) : ""); rIn.placeholder = objV.reps > 0 ? String(objV.reps) : "–"; }   // v345
      if (editable) {
        rIn.placeholder = (s.ciclo_id || esRango(s)) ? "máx" : "0"; kIn.placeholder = "0";
        rIn.addEventListener("input", () => { ent.borr = ent.borr || {}; ent.borr[s.id] = { ...(ent.borr[s.id] || {}), reps: rIn.value }; });
        kIn.addEventListener("input", () => { ent.borr = ent.borr || {}; ent.borr[s.id] = { ...(ent.borr[s.id] || {}), kg: kIn.value }; ent.ensFuente = s.id; ensActualizarAuto(); });
      } else { rIn.readOnly = kIn.readOnly = true; rIn.classList.add("ens-ro"); kIn.classList.add("ens-ro"); }
      if (hayKg && ensPesoLibre(s) || hecho && !s.calentamiento && !s.ciclo_id && !(n0(s.pct) > 0)) kIn.addEventListener("focus", () => { ent.ensFuente = s.id; ensActualizarAuto(); });
      f.append(rIn, kIn);
      if (objV) f.dataset.objpct = objV.obj + (objV.sug ? " · " + objV.sug : "");
    }
    if (hecho) {   // v330: el ✓ de una fila hecha es pulsable: vuelve a pendiente
      const bt = el("button", "nav-btn ens-ok", "✓"); bt.type = "button"; bt.setAttribute("aria-pressed", "true");
      bt.setAttribute("aria-label", "Hecha: " + (s.calentamiento ? "calentamiento" : bloque ? "ronda " + n0(s.ronda) + ", " + nombreEj(s.ejercicio_id) : "serie " + n) + ". Pulsa para marcarla como pendiente"); bt.title = "Marcar como pendiente";
      bt.addEventListener("click", () => ensDesmarcar(s.id)); f.appendChild(bt);
    }
    else {   // v346: ✓ en TODA serie pendiente; hace lo mismo que «✓ Hecha» de la pantalla de la serie (si falta un dato, el mismo mensaje en línea)
      const bt = el("button", "nav-btn ens-hecha", ""); bt.type = "button"; bt.setAttribute("aria-pressed", "false"); bt.setAttribute("aria-label", "Marcar hecha " + (s.calentamiento ? "el calentamiento" : bloque ? "la ronda " + n0(s.ronda) + ", " + nombreEj(s.ejercicio_id) : "la serie " + n));
      bt.addEventListener("click", () => ensConfirmar(s.id)); f.appendChild(bt);
    }
    cuerpo.appendChild(f);
    if (f.dataset.objpct) cuerpo.appendChild(el("p", "ens-obj", f.dataset.objpct));
  });
  cuerpo.appendChild(el("p", "ens-nota", "Escribir aquí no confirma nada: lo escrito es un borrador hasta que pulses ✓ en esa serie (hace lo mismo que «✓ Hecha» de la pantalla de la serie)." + (hayKg ? " «Autorrellenar» copia el peso de la serie elegida a las series pendientes de debajo (no toca hechas, reps ni notas)." : "")));
  const pie = el("p", "aviso ens-aviso", filas.every(hecha) ? (bloque ? "Todas las series de esta superserie están hechas. Cierra esta ventana cuando quieras." : "Todas las series de este ejercicio están hechas. Cierra esta ventana cuando quieras.") : ""); if (filas.every(hecha)) pie.classList.add("ens-bien"); cuerpo.appendChild(pie);
  $("dlgEnSeries").scrollTop = desp;
  ensActualizarAuto();
  if ($("dlgEntreno").open) pintarListaEntreno();   // v374: la lista de la pantalla refleja lo que cambie la vista
}
function ensActualizarAuto() {
  const b = $("ensAuto"); if (!b) return;
  const filas = ensFilas(), i = filas.findIndex(x => x.id === ent.ensFuente);
  b.disabled = i < 0;
  b.textContent = i < 0 ? "Autorrellenar" : "Autorrellenar ↓";
}
function ensAviso(t, bien, deshacer) {   // v330: el aviso va en línea (con «Deshacer» opcional), sin flotar sobre los controles
  const p = document.querySelector("#ensCuerpo .ens-aviso");
  if (!p) return;
  p.textContent = t; p.classList.toggle("ens-bien", !!bien);
  if (deshacer) { const b = document.createElement("button"); b.type = "button"; b.className = "nav-btn ens-deshacer"; b.textContent = "Deshacer"; b.addEventListener("click", deshacer); p.appendChild(b); }
}
function ensEtiqueta(filas, id) {
  const fi = filas.findIndex(x => x.id === id), bloque = !!(ent.ensRef && ent.ensRef.bloque_id);
  return bloque ? "Ronda " + n0(filas[fi].ronda) + " · " + nombreEj(filas[fi].ejercicio_id) : "Serie " + filas.slice(0, fi + 1).filter(x => !x.calentamiento).length;
}
// Volver a pendiente desde la vista: la misma acción que «↺ Marcar como pendiente» (sin aviso flotante); la serie pasa a ser la activa
function ensDesmarcar(id) {
  const s = db.series[id], k = ent.cola.indexOf(id);
  if (!s || !hecha(s) || k < 0) return;
  ent.i = k;
  $("enFin").hidden = true;
  desmarcar(s, true);
  pintarEntreno();
  pintarVistaSeries();
  ensAviso(ensEtiqueta(ensFilas(), id) + " pendiente", true);
}
function ensAutorrellenar() {
  const filas = ensFilas(), i = filas.findIndex(x => x.id === ent.ensFuente);
  if (i < 0) { ensAviso("Toca el peso de una serie para elegirla como origen."); return; }
  const campo = document.querySelector('#ensCuerpo .ens-fila[data-sid="' + filas[i].id + '"] input[data-campo="kg"]');
  const kg = parseFloat((campo ? campo.value.trim() : "").replace(",", "."));
  if (!(kg > 0)) { ensAviso("Escribe antes el peso de esa serie."); return; }
  const destinos = filas.slice(i + 1).filter(x => !hecha(x) && ensPesoLibre(x) && x.ejercicio_id === filas[i].ejercicio_id);   // v346: en superserie, solo el MISMO ejercicio en las rondas de debajo
  if (!destinos.length) { ensAviso(filas[i].bloque_id ? "No hay rondas pendientes de este ejercicio debajo." : "No hay series pendientes debajo de esa serie."); return; }
  const antes = destinos.map(x => ["series", { ...x }]), act = serieEnt();
  destinos.forEach(x => { cambiar("series", { ...x, peso: kg }, true); if (ent.borr && ent.borr[x.id]) delete ent.borr[x.id].kg; });
  persistir();
  pintarBloques(true);
  if (act && destinos.some(x => x.id === act.id)) $("enA").value = num(kg);
  pintarVistaSeries();
  ensAviso("Autorrellenar: " + destinos.length + (destinos.length === 1 ? " serie" : " series") + " a " + num(kg) + " kg", true, () => {
    antes.forEach(([t, f]) => { const c = { ...f }; delete c.sucio; cambiar(t, c, true); });   // igual que el Deshacer del aviso flotante
    persistir(); pintarTodo(); if (ent) pintarEntreno();
    pintarVistaSeries(); ensAviso("Autorrellenar deshecho", true);
  });
}
function ensConfirmar(id) {
  const k = ent.cola.indexOf(id);
  if (k < 0 || hecha(db.series[id])) return;
  const previa = ent.i, b = (ent.borr && ent.borr[id]) || {};
  ent.i = k; pintarEntreno();
  if (b.kg !== undefined) $("enA").value = b.kg;
  if (b.reps !== undefined) $("enB").value = b.reps;
  $("enAviso").textContent = "";
  ent.ensSilencio = true;
  try { $("enHecha").click(); } finally { ent.ensSilencio = false; }   // la misma acción que la pantalla de la serie, sin el aviso flotante
  const error = $("enAviso").textContent;
  if (error) { ent.i = previa; pintarEntreno(); ensAplicarBorradorActiva(); pintarVistaSeries(); ensAviso(error); return; }
  if (ent.borr) delete ent.borr[id];
  // v329: la vista sigue abierta y ligada a su ocurrencia; se repinta (conserva scroll, borradores y la serie origen de Autorrellenar si sigue en la lista)
  const filas = ensFilas();
  const fin = !$("enFin").hidden;
  pintarVistaSeries();
  const pr = hecha(db.series[id]) && prsEj(db.series[id].ejercicio_id).has(id);
  ensAviso(ensEtiqueta(filas, id) + " hecha" + (pr ? " · ¡Nuevo récord!" : "") + (fin ? " · entreno completado" : "") + (filas.length && filas.every(hecha) ? (filas[0].bloque_id ? ". Todas las series de esta superserie están hechas." : ". Todas las series de este ejercicio están hechas.") : ""), true);
}
// v362: el cronómetro de descanso también se ve y se usa DENTRO de «Ver todas las series»: una línea fija en la cabecera de la vista que solo REFLEJA el estado único
// del descanso (la caja #enDescanso de la pantalla de la serie: título, reloj y botones −15/+15) y cuyos botones pulsan los mismos botones de la pantalla (mismas funciones, un solo temporizador).
// Se actualiza con un observador de #enDescanso, así no hace falta tocar empezarDescanso/ticDescanso/finDescanso/moverDescanso/mostrarRecuperacion ni el botón Saltar.
function ensSincDescanso() {
  const dlg = $("dlgEnSeries"), linea = $("ensDesc");
  if (!dlg.open) return;
  const caja = $("enDescanso"), activo = !caja.hidden && !!ent;
  const tit = $("enDescTit").textContent, reloj = $("enReloj").textContent, fin = caja.classList.contains("fin");
  if ($("ensDescTit").textContent !== tit) $("ensDescTit").textContent = tit;
  if ($("ensReloj").textContent !== reloj) $("ensReloj").textContent = reloj;
  linea.classList.toggle("fin", fin);
  $("ensMenos").hidden = $("ensMas").hidden = $("enMenos").hidden;   // en «Recuperación» solo hay Saltar, como en la pantalla
  if (linea.hidden === activo) {
    const cab = dlg.querySelector(".d-cab"), h0 = cab.offsetHeight;
    linea.hidden = !activo;
    const d = cab.offsetHeight - h0;
    if (d && dlg.scrollHeight > dlg.clientHeight) dlg.scrollTop = Math.max(0, dlg.scrollTop + d);   // las filas se quedan donde estaban al aparecer/desaparecer la línea
  }
}
new MutationObserver(ensSincDescanso).observe($("enDescanso"), { attributes: true, attributeFilter: ["hidden", "class"], childList: true, characterData: true, subtree: true });
$("ensMenos").addEventListener("click", () => $("enMenos").click());
$("ensMas").addEventListener("click", () => $("enMas").click());
$("ensSaltarD").addEventListener("click", () => $("enSaltarD").click());
$("enSeries").addEventListener("click", () => {
  const s = serieEnt();
  if (!s) return;
  ent.borr = ent.borr || {};
  if (!hecha(s) && ensPesoLibre(s) && ent.campos[0] === "kg" && ent.campos[1] === "reps") {   // lo escrito en la pantalla actual pasa a ser borrador de la vista
    const b = {}, kgT = $("enA").value.trim(), rT = $("enB").value.trim();
    if (kgT !== ensKgTxt(s)) b.kg = kgT;
    if (rT !== ensRepsTxt(s)) b.reps = rT;
    if (Object.keys(b).length) ent.borr[s.id] = { ...(ent.borr[s.id] || {}), ...b };
  }
  ent.ensFuente = null;
  ent.ensRef = { ...s };   // identidad de la ocurrencia con la que se abre la vista
  pintarVistaSeries();
  $("dlgEnSeries").showModal();
  ensSincDescanso();   // v362: con un descanso ya en marcha, la línea aparece al abrir
});
$("ensCuerpo").addEventListener("click", e => { if (e.target.closest("#ensAuto")) ensAutorrellenar(); });
$("dlgEnSeries").addEventListener("close", () => {
  if ($("toast").parentNode === $("dlgEnSeries")) capaArriba().appendChild($("toast"));
  if (ent) ensAplicarBorradorActiva();
});

function salirEntreno() {
  if ($("dlgEnSeries").open) $("dlgEnSeries").close();
  if ($("dlgEntreno").open) $("dlgEntreno").close();
}
$("dlgEntreno").addEventListener("close", () => {
  if (ent) clearInterval(ent.timer);
  ent = null;
  if (bloqueoPantalla) { bloqueoPantalla.release().catch(() => {}); bloqueoPantalla = null; }
  document.body.append($("toast"), $("fiesta"));
  pintarTodo();
});
$("enSalir").addEventListener("click", salirEntreno);
$("enRpe").addEventListener("click", () => { const d = ent.dia; salirEntreno(); abrirRpe(d); });

// ---------- Sugerencias: se guardan en el dispositivo y se envían en cuanto hay conexión ----------
// VERSION_APP es interna (sube en cada publicación para que los móviles se actualicen); la que se ve es siempre la 26
const VERSION_APP = "v383" + (BETA ? " beta" : "");
let sugPend = leer("sugerencias-pend-v1") || [], sugTipo = "idea", sugerencias = [];
function abrirSug() {
  sugTipo = "idea";
  $("sugTipo").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tipo === sugTipo)));
  $("sugAviso").textContent = "";
  if ($("dlgAyuda").open) $("dlgAyuda").close();
  $("dlgSug").showModal();
  $("sugTexto").focus();
}
$("sugTipo").addEventListener("click", ev => {
  const b = ev.target.closest("[data-tipo]");
  if (!b) return;
  sugTipo = b.dataset.tipo;
  $("sugTipo").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
});
$("sugEnviar").addEventListener("click", async () => {
  const texto = $("sugTexto").value.trim();
  if (!texto) { $("sugAviso").textContent = "Escribe tu sugerencia antes de enviarla."; $("sugTexto").focus(); return; }
  sugPend.push({ id: nuevoId(), tipo: sugTipo, texto: texto.slice(0, 2000), email: (sesion && sesion.email) || "", version: VERSION_APP, agente: navigator.userAgent.slice(0, 300), creado: new Date().toISOString() });
  escribir("sugerencias-pend-v1", sugPend);
  $("sugTexto").value = "";
  $("dlgSug").close();
  const ok = await enviarSugerencias();
  avisoDeshacer(ok ? "¡Gracias! Tu sugerencia se ha enviado" : "¡Gracias! Se enviará en cuanto haya conexión");
});
// Envía las pendientes; el id evita duplicados si un envío se repite
async function enviarSugerencias() {
  if (!sugPend.length || !sesion) return true;
  try {
    const enviadas = sugPend.slice(), ids = new Set(enviadas.map(x => x.id));
    const filas = enviadas.map(x => ({ ...x, user_id: sesion.user_id, email: sesion.email || "" }));
    const r = await api("/rest/v1/sugerencias?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(filas) });
    if (!r.ok) return false;
    sugPend = sugPend.filter(x => !ids.has(x.id));
    escribir("sugerencias-pend-v1", sugPend);
    return true;
  } catch { return false; }
}
// Para el administrador: lista en Plan con leídas y no leídas
async function cargarSugerencias() {
  if (!esAdminAprobado()) return;
  try {
    const r = await api("/rest/v1/sugerencias?select=id,email,tipo,texto,version,agente,creado,leida&borrada=is.false&order=creado.desc&limit=200");
    if (r.ok) sugerencias = await r.json();
  } catch {}
  pintarSugerencias();
}
function pintarSugerencias() {
  actualizarVisibilidadUsuarios();   // oculta (hidden + inert) y vacía el panel si no es administrador aprobado; aplicarGrupoPlan lo repite
  if (!esAdminAprobado()) return;
  const noLeidas = sugerencias.filter(s => !s.leida).length;
  contadorSec("sugerencias", noLeidas ? noLeidas + " sin leer" : sugerencias.length);
  const cont = $("listaSug");
  cont.textContent = "";
  if (!sugerencias.length) { cont.appendChild(nota("No hay sugerencias. Cuando alguien envíe una, te llegará también un correo.")); return; }
  const leidas = sugerencias.filter(s => s.leida);
  if (leidas.length) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "enlace sug-borrar-leidas";
    b.textContent = "Borrar las leídas (" + leidas.length + ")";
    b.addEventListener("click", () => abrirMenu("Borrar " + leidas.length + (leidas.length === 1 ? " sugerencia leída" : " sugerencias leídas"), "", [{ texto: "Borrar", peligro: true,
      confirmar: "Pulsa otra vez: se borran " + leidas.length, accion: () => borrarSugerencias(leidas) }]));
    cont.appendChild(b);
  }
  sugerencias.forEach(s => {
    const d = document.createElement("div");
    d.className = "sug" + (s.leida ? " leida" : "");
    d.innerHTML = '<div class="sug-cab"><span class="sug-tipo"></span><span class="sug-de"></span><button type="button" class="nav-btn"></button><button type="button" class="borrar" aria-label="Borrar sugerencia">✕</button></div><p class="sug-texto"></p>';
    d.querySelector(".borrar").addEventListener("click", () => borrarSugerencias([s]));
    d.querySelector(".sug-tipo").textContent = { idea: "Idea", fallo: "Fallo", otro: "Otro" }[s.tipo] || s.tipo;
    d.querySelector(".sug-tipo").classList.add("t-" + s.tipo);
    d.querySelector(".sug-de").textContent = (s.email || "?") + " · " + fechaCorta(iso(new Date(s.creado))) + (s.version ? " · " + s.version : "");
    d.querySelector(".sug-de").title = s.agente || "";
    d.querySelector(".sug-texto").textContent = s.texto;
    const b = d.querySelector(".nav-btn");
    b.textContent = s.leida ? "Marcar no leída" : "Marcar leída";
    b.addEventListener("click", async () => {
      try {
        const r = await api("/rest/v1/sugerencias?id=eq." + encodeURIComponent(s.id), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ leida: !s.leida }) });
        if (!r.ok) throw new Error();
        s.leida = !s.leida;
        pintarSugerencias();
      } catch { setEstado("No se ha podido cambiar. Revisa la conexión.", true); }
    });
    cont.appendChild(d);
  });
}
// Borrado lógico (columna «borrada»), con Deshacer
async function marcarSugerencias(ids, borrada) {
  const r = await api("/rest/v1/sugerencias?id=in.(" + ids.map(encodeURIComponent).join(",") + ")", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ borrada }) });
  if (!r.ok) throw new Error();
}
async function borrarSugerencias(lista) {
  const ids = lista.map(s => s.id);
  try { await marcarSugerencias(ids, true); } catch { setEstado("No se ha podido borrar. Revisa la conexión.", true); return; }
  sugerencias = sugerencias.filter(s => !ids.includes(s.id));
  pintarSugerencias();
  avisoDeshacer(ids.length === 1 ? "Sugerencia borrada" : ids.length + " sugerencias borradas", null);
  // Deshacer propio: vuelven a la lista y al servidor
  $("toastBtn").hidden = false;
  deshacerSug = async () => {
    try { await marcarSugerencias(ids, false); } catch { setEstado("No se ha podido deshacer. Revisa la conexión.", true); return; }
    await cargarSugerencias();
  };
}
let deshacerSug = null;
$("sugAyuda").addEventListener("click", abrirSug);
$("sugPie").addEventListener("click", abrirSug);
$("sugRecargar").addEventListener("click", cargarSugerencias);
$("tabPlan").addEventListener("click", cargarSugerencias);

// ---------- Importar carreras: GPX y TCX del reloj, o el CSV de actividades de Strava o Garmin ----------
const ritmoRecImport = () => n0(ajustes().ritmoRec) || 480;   // más lento que esto (s/km) es recuperación
const distGeo = (a, b) => {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
};
const textoDe = (el, tag) => ((el.getElementsByTagName(tag)[0] || {}).textContent || "").trim();
function leerGPX(doc) {
  return [...doc.getElementsByTagName("trk")].map(trk => {
    const altura = p => { const e = p.getElementsByTagName("ele")[0]; return e ? parseFloat(e.textContent) : NaN; };
    const pts = [...trk.getElementsByTagName("trkpt")].map(p => ({ lat: +p.getAttribute("lat"), lon: +p.getAttribute("lon"), t: Date.parse(textoDe(p, "time")), ele: altura(p) }))
      .filter(p => !isNaN(p.lat) && !isNaN(p.lon) && !isNaN(p.t));
    if (pts.length < 2) return null;
    let d = 0;
    pts[0].d = 0;
    for (let i = 1; i < pts.length; i++) { d += distGeo(pts[i - 1], pts[i]); pts[i].d = d; }
    return { inicio: pts[0].t, nombre: textoDe(trk, "name"), deporte: textoDe(trk, "type"), vueltas: [{ distancia: d, tiempo: (pts[pts.length - 1].t - pts[0].t) / 1000, ...(perfilDesnivel(pts) || {}) }] };
  }).filter(Boolean);
}
function leerTCX(doc) {
  return [...doc.getElementsByTagName("Activity")].map(a => {
    const laps = [...a.getElementsByTagName("Lap")];
    const t0 = Date.parse(textoDe(a, "Time")) / 1000;
    const vueltas = laps.map(l => {
      // Altitud y pulsaciones de cada punto de la vuelta (si el reloj las guarda), con su distancia acumulada
      const pts = [...l.getElementsByTagName("Trackpoint")].map(tp => {
        const a = tp.getElementsByTagName("AltitudeMeters")[0], dm = tp.getElementsByTagName("DistanceMeters")[0], hr = tp.getElementsByTagName("HeartRateBpm")[0];
        return { ele: a ? parseFloat(a.textContent) : NaN, d: dm ? parseFloat(dm.textContent) : NaN, t: Date.parse(textoDe(tp, "Time")) / 1000, fc: hr ? parseFloat(textoDe(hr, "Value")) : NaN };
      });
      const pulso = analizarPulso(pts, t0) || {}, fcs = pts.map(x => x.fc).filter(x => x > 0);
      return { distancia: +textoDe(l, "DistanceMeters") || 0, tiempo: +textoDe(l, "TotalTimeSeconds") || 0, ...(perfilDesnivel(pts) || {}), ...pulso,
        fc: Math.round(+textoDe(l, "AverageHeartRateBpm").replace(/\D/g, "") || (fcs.length ? fcs.reduce((x, y) => x + y, 0) / fcs.length : 0)), fcMax: +textoDe(l, "MaximumHeartRateBpm").replace(/\D/g, "") || (fcs.length ? Math.max(...fcs) : 0) };
    });
    if (!vueltas.length) return null;
    return { inicio: Date.parse(textoDe(a, "Id") || laps[0].getAttribute("StartTime")), nombre: textoDe(a, "Notes"), deporte: a.getAttribute("Sport") || "", vueltas };
  }).filter(Boolean);
}
// ---------- Archivos FIT (COROS, Garmin…): decodificador binario propio, sin servidor ni librerías ----------
// Solo se leen los mensajes que hacen falta: session (18), lap (19), record (20), workout (26) y workout_step (27)
const FIT_EPOCA = 631065600;   // 31-12-1989 en segundos Unix
function decodificarFIT(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  const cab = u8[0];
  if (buf.byteLength < 14 || String.fromCharCode(u8[8], u8[9], u8[10], u8[11]) !== ".FIT") throw new Error("no es un archivo FIT");
  const fin = Math.min(buf.byteLength, cab + dv.getUint32(4, true));
  const defs = {}, out = { 18: [], 19: [], 20: [], 26: [], 27: [] };
  const TAM = { 0: 1, 1: 1, 2: 1, 3: 2, 4: 2, 5: 4, 6: 4, 7: 1, 8: 4, 9: 8, 10: 1, 11: 2, 12: 4, 13: 1, 14: 8, 15: 8, 16: 8 };
  let pos = cab, ultimoTs = 0;
  const leerValor = (bt, off, tam, le) => {
    const t = bt & 0x1f;
    if (t === 7) { let x = ""; for (let i = 0; i < tam && u8[off + i]; i++) x += String.fromCharCode(u8[off + i]); try { return decodeURIComponent(escape(x)); } catch { return x; } }
    if (tam < (TAM[t] || 1)) return null;
    let v;
    switch (t) {
      case 0: case 2: case 10: case 13: v = u8[off]; return (t === 10 ? v === 0 : v === 0xff) ? null : v;
      case 1: v = dv.getInt8(off); return v === 0x7f ? null : v;
      case 3: v = dv.getInt16(off, le); return v === 0x7fff ? null : v;
      case 4: case 11: v = dv.getUint16(off, le); return (t === 11 ? v === 0 : v === 0xffff) ? null : v;
      case 5: v = dv.getInt32(off, le); return v === 0x7fffffff ? null : v;
      case 6: case 12: v = dv.getUint32(off, le); return (t === 12 ? v === 0 : v === 0xffffffff) ? null : v;
      case 8: v = dv.getFloat32(off, le); return isFinite(v) ? v : null;
      case 9: v = dv.getFloat64(off, le); return isFinite(v) ? v : null;
      default: return null;
    }
  };
  while (pos < fin) {
    const h = u8[pos++];
    if (!(h & 0x80) && (h & 0x40)) {
      // Definición: qué campos trae cada tipo de mensaje local
      const le = u8[pos + 1] === 0, global = le ? dv.getUint16(pos + 2, true) : dv.getUint16(pos + 2, false), n = u8[pos + 4];
      pos += 5;
      const campos = [];
      for (let i = 0; i < n; i++, pos += 3) campos.push({ num: u8[pos], tam: u8[pos + 1], bt: u8[pos + 2] });
      let extra = 0;
      if (h & 0x20) { const nd = u8[pos++]; for (let i = 0; i < nd; i++, pos += 3) extra += u8[pos + 1]; }   // campos de desarrollador: se saltan
      defs[h & 0x0f] = { le, global, campos, extra };
      continue;
    }
    const local = h & 0x80 ? (h >> 5) & 3 : h & 0x0f, d = defs[local];
    if (!d) throw new Error("archivo FIT dañado");
    const m = {};
    d.campos.forEach(c => { if (out[d.global]) m[c.num] = leerValor(c.bt, pos, c.tam, d.le); pos += c.tam; });
    pos += d.extra;
    if (h & 0x80) {   // cabecera con la hora comprimida (5 bits de desfase)
      const off = h & 0x1f;
      ultimoTs = (ultimoTs & ~0x1f) + off + (off < (ultimoTs & 0x1f) ? 0x20 : 0);
      m[253] = ultimoTs;
    } else if (m[253] != null) ultimoTs = m[253];
    if (out[d.global]) out[d.global].push(m);
  }
  return out;
}
const INTENSIDAD_FIT = { 0: "serie", 1: "parado", 2: "calent", 3: "calma", 4: "rec", 5: "serie" };
const DEPORTE_FIT = { 1: "running", 2: "cycling", 5: "swimming", 11: "walking", 17: "hiking" };
function leerFIT(buf) {
  const f = decodificarFIT(buf), ses = f[18][0] || {};
  const recs = f[20].filter(r => r[253] != null).map(r => ({
    t: r[253], d: r[5] != null ? r[5] / 100 : NaN,
    ele: r[78] != null ? r[78] / 5 - 500 : r[2] != null ? r[2] / 5 - 500 : NaN,   // altitud del barómetro si la hay
    fc: r[3], cad: r[4]
  }));
  const laps = f[19].length ? f[19] : [{ 2: ses[2], 253: ses[253], 7: ses[7], 8: ses[8], 9: ses[9], 15: ses[16], 16: ses[17], 17: ses[18], 21: ses[22], 22: ses[23] }];
  // Objetivos del entrenamiento programado (ritmo entre dos velocidades, en m/s × 1000)
  const pasos = f[27].map(p => ({ i: p[254], nombre: p[0] || "", lo: p[5], hi: p[6], tipo: p[3] }));
  const objetivoPaso = i => {
    const p = pasos.find(x => x.i === i);
    if (!p || p.tipo !== 0 || !(p.lo > 0) || !(p.hi > 0)) return "";
    return "obj. " + fmtTiempo(1e6 / p.hi) + "–" + fmtTiempo(1e6 / p.lo) + "/km";
  };
  const vueltas = laps.map(l => {
    const ini = l[2] != null ? l[2] : null, fin = l[253];
    const tramo = ini != null && fin != null ? recs.filter(r => r.t >= ini && r.t <= fin) : [];
    const perfil = perfilDesnivel(tramo);
    const v = { distancia: (l[9] || 0) / 100, tiempo: (l[8] != null ? l[8] : l[7] || 0) / 1000, intensidad: l[23] };
    if (perfil) Object.assign(v, perfil);
    else if (l[21] != null || l[22] != null) { v.subida = l[21] || 0; v.bajada = l[22] || 0; v.factor = factorVuelta(v.distancia, v.subida, v.bajada); }
    // Pulsaciones y cadencia: las de la vuelta o, si faltan, la media de sus puntos
    const fcs = tramo.map(r => r.fc).filter(x => x > 0), cads = tramo.map(r => r.cad).filter(x => x > 0);
    v.fc = l[15] || (fcs.length ? Math.round(fcs.reduce((a, b) => a + b, 0) / fcs.length) : 0);
    v.fcMax = l[16] || (fcs.length ? Math.max(...fcs) : 0);
    const cad = l[17] || (cads.length ? cads.reduce((a, b) => a + b, 0) / cads.length : 0);
    v.cad = cad ? Math.round(cad * 2) : 0;   // el FIT guarda zancadas por minuto (un pie); se muestran pasos
    v.objetivo = objetivoPaso(l[71]);
    Object.assign(v, analizarPulso(tramo.map(x => ({ t: x.t, fc: x.fc })), recs.length ? recs[0].t : 0) || {});
    return v;
  }).filter(v => v.tiempo > 0);
  const inicio = (ses[2] != null ? ses[2] : recs.length ? recs[0].t : laps[0][2]) ;
  const nombre = (f[26][0] && f[26][0][8]) || "";
  return vueltas.length ? [{ inicio: (inicio + FIT_EPOCA) * 1000, nombre, deporte: DEPORTE_FIT[ses[5]] || "", vueltas, fit: true }] : [];
}
function filasCSV(texto) {
  const primera = texto.split("\n")[0], sep = (primera.match(/;/g) || []).length > (primera.match(/,/g) || []).length ? ";" : ",";
  const filas = [];
  let fila = [], campo = "", comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) { if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else comillas = false; } else campo += c; }
    else if (c === '"') comillas = true;
    else if (c === sep) { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && texto[i + 1] === "\n") i++; fila.push(campo); filas.push(fila); fila = []; campo = ""; }
    else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter(f => f.some(x => x.trim()));
}
const MESES_EN = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function leerFechaCSV(s) {
  const t = norm(String(s || "")).replace(/\./g, "");
  let m;
  if ((m = t.match(/^(\d{4})-(\d{2})-(\d{2})[ t](\d{1,2}):(\d{2})/))) return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();   // Garmin: hora local
  if ((m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2}):(\d{2}))?/))) return new Date(+m[3], m[2] - 1, +m[1], +(m[4] || 12), +(m[5] || 0)).getTime();
  // Strava (en UTC): «Nov 3, 2026, 5:45:12 PM» o «3 nov 2026, 17:45:12»
  if ((m = t.match(/^([a-z]{3})[a-z]* (\d{1,2}),? (\d{4}),? (\d{1,2}):(\d{2})(?::\d{2})? ?(am|pm)?/)) && MESES_EN.includes(m[1])) {
    let h = +m[4];
    if (m[6] === "pm" && h < 12) h += 12;
    if (m[6] === "am" && h === 12) h = 0;
    return Date.UTC(+m[3], MESES_EN.indexOf(m[1]), +m[2], h, +m[5]);
  }
  if ((m = t.match(/^(\d{1,2}) (?:de )?([a-z]{3})[a-z]*(?: de)? (\d{4}),? (\d{1,2}):(\d{2})/)) && MESES.map(norm).includes(m[2])) return Date.UTC(+m[3], MESES.map(norm).indexOf(m[2]), +m[1], +m[4], +m[5]);
  const x = Date.parse(s);
  return isNaN(x) ? NaN : x;
}
function leerCSVActividades(texto, archivo) {
  const filas = filasCSV(texto);
  if (filas.length < 2) return [];
  const cab = filas[0].map(h => norm(h)), col = (...n) => cab.findIndex(h => n.includes(h));
  const vueltasCSV = leerCSVVueltas(filas, cab, col, archivo);
  if (vueltasCSV) return vueltasCSV;
  const iF = col("activity date", "date", "fecha", "fecha de la actividad", "start time", "hora de inicio"), iT = col("activity type", "tipo de actividad", "type", "tipo");
  const iD = col("distance", "distancia"), iM = col("moving time", "tiempo en movimiento"), iE = col("elapsed time", "tiempo transcurrido", "time", "tiempo");
  const iN = col("activity name", "title", "titulo", "nombre de la actividad", "nombre");
  const iS = col("elevation gain", "ascenso total", "desnivel positivo"), iB = col("elevation loss", "descenso total", "desnivel negativo");
  if (iF < 0 || iD < 0 || (iM < 0 && iE < 0)) throw new Error("No reconozco las columnas del CSV (hacen falta fecha, distancia y tiempo).");
  return filas.slice(1).map(f => {
    const tt = String((iM >= 0 && f[iM]) || (iE >= 0 && f[iE]) || "").trim(), tiempo = /:/.test(tt) ? leerTiempo(tt.replace(/\.\d+$/, "")) : parseFloat(tt.replace(",", "."));
    let d = parseFloat(String(f[iD] || "").replace(/\s/g, "").replace(",", "."));
    if (d > 0 && d < 300) d *= 1000;   // en km
    const v = { distancia: d || 0, tiempo: tiempo || 0 };
    if (iS >= 0 && parseFloat(f[iS]) >= 0) {
      // Si solo trae la subida, la bajada se toma igual (casi todas las carreras vuelven al punto de salida)
      v.subida = parseFloat(f[iS]) || 0;
      v.bajada = iB >= 0 && parseFloat(f[iB]) >= 0 ? parseFloat(f[iB]) : v.subida;
      v.factor = factorVuelta(v.distancia, v.subida, v.bajada);
    }
    return { inicio: leerFechaCSV(f[iF]), nombre: iN >= 0 ? (f[iN] || "").trim() : "", deporte: iT >= 0 ? f[iT] || "" : "", vueltas: [v] };
  }).filter(a => !isNaN(a.inicio) && a.vueltas[0].distancia > 0 && a.vueltas[0].tiempo > 0);
}
// CSV de las vueltas de UNA actividad (app de COROS: «Split», «Time», «Moving Time», «GetDistance», «Elevation Gain»…): no trae la fecha,
// así que sale del nombre del archivo (…20261103185611.csv) o de su fecha, y se puede corregir en la vista previa
function leerCSVVueltas(filas, cab, col, archivo) {
  const iV = col("split", "splits", "lap", "laps", "vuelta", "vueltas", "intervalo", "interval");
  const iD = col("getdistance", "distance", "distancia"), iM = col("moving time", "tiempo en movimiento"), iE = col("time", "tiempo", "elapsed time", "tiempo transcurrido");
  if (iV < 0 || iD < 0 || (iM < 0 && iE < 0) || col("activity date", "date", "fecha", "start time", "hora de inicio") >= 0) return null;
  const iS = col("elevation gain", "elev gain", "ascenso", "ascenso total", "desnivel positivo", "ganancia de altura"), iB = col("elev loss", "elevation loss", "descenso", "descenso total", "desnivel negativo");
  const seg = t => { const x = String(t || "").trim().replace(/\.\d+$/, ""); return /:/.test(x) ? leerTiempo(x) : parseFloat(x.replace(",", ".")) || 0; };
  const vueltas = filas.slice(1).filter(f => f.length > iD && !/^(summary|resumen|total)/.test(norm(f[iV] || ""))).map(f => {
    let d = parseFloat(String(f[iD] || "").replace(/\s/g, "").replace(",", "."));
    if (d > 0 && d < 300) d *= 1000;   // en km
    // Con tiempo en movimiento, ese (una pausa larga con el reloj en marcha no cuenta como ritmo)
    const v = { distancia: d || 0, tiempo: (iM >= 0 && seg(f[iM])) || seg(f[iE]) };
    if (iS >= 0) v.subida = parseFloat(f[iS]) || 0;
    if (iB >= 0) v.bajada = parseFloat(f[iB]) || 0;
    if (iS >= 0 || iB >= 0) v.factor = factorVuelta(v.distancia, v.subida || 0, v.bajada || 0);
    return v;
  }).filter(v => v.tiempo > 0);
  if (!vueltas.length) return [];
  const nombre = (archivo && archivo.name) || "", m = nombre.match(/(20\d{2})(\d{2})(\d{2})(\d{2})?(\d{2})?/);
  const inicio = m ? new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0)).getTime() : (archivo && archivo.lastModified) || Date.now();
  const titulo = nombre.replace(/\.[a-z]+$/i, "").replace(/[\d_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  return [{ inicio, nombre: titulo, deporte: "", vueltas, fechaDudosa: true }];
}
// Clasifica las vueltas: las rápidas son series; más lentas que el límite, recuperación; sin avanzar, descanso parado;
// las lentas y largas del principio y del final, calentamiento y vuelta a la calma
function clasificarVueltas(vueltas) {
  const lim = ritmoRecImport();
  const v = vueltas.map(x => ({ ...x, ritmo: x.distancia > 0 ? x.tiempo / (x.distancia / 1000) : Infinity }));
  // FIT: el reloj ya dice qué es cada vuelta (activa, descanso, calentamiento, vuelta a la calma, recuperación); sin adivinar por el ritmo
  if (v.some(x => x.intensidad != null && x.intensidad !== 0 && INTENSIDAD_FIT[x.intensidad])) {
    v.forEach(x => { x.clase = x.distancia < 50 && x.intensidad === 0 ? "parado" : INTENSIDAD_FIT[x.intensidad] || "serie"; });
    return { continuo: !v.some(x => x.clase !== "serie") || v.filter(x => x.clase === "serie").length < 2, vueltas: v, delReloj: true };
  }
  v.forEach(x => { x.clase = x.distancia < 50 || x.tiempo <= 0 || x.ritmo > 1800 ? "parado" : x.ritmo > lim ? "rec" : "serie"; });
  const rapidas = v.filter(x => x.clase === "serie").map(x => x.ritmo).sort((a, b) => a - b);
  if (!rapidas.length) return { continuo: true, vueltas: v };
  // Vueltas automáticas por km en un rodaje: ritmos parecidos y sin recuperaciones
  if (v.length === 1 || (!v.some(x => x.clase === "rec") && rapidas[rapidas.length - 1] / rapidas[0] < 1.15)) return { continuo: true, vueltas: v };
  const ref = rapidas[Math.floor((rapidas.length - 1) / 3)], lenta = x => x.ritmo > ref * 1.2, larga = x => x.distancia >= 800 || x.tiempo >= 240;
  const i0 = v.findIndex(x => x.clase === "serie" && !lenta(x)), i1 = v.length - 1 - v.slice().reverse().findIndex(x => x.clase === "serie" && !lenta(x));
  v.forEach((x, i) => {
    if (x.clase === "parado" || !larga(x) || !(lenta(x) || x.clase === "rec")) return;
    if (i < i0) x.clase = "calent"; else if (i > i1) x.clase = "calma";
  });
  return { continuo: false, vueltas: v };
}
const CLASES_VUELTA = { serie: "Serie", rec: "Recuperación", parado: "Descanso parado", calent: "Calentamiento", calma: "Vuelta a la calma", ignorar: "No importar" };
// Series de distancia parecida (±5 %): se pueden agrupar como bloque ×N
function patronSeries(v) {
  const s = v.filter(x => x.clase === "serie");
  if (!s.length) return { nombre: "Series", regular: false };
  const media = s.reduce((a, x) => a + x.distancia, 0) / s.length, regular = s.every(x => Math.abs(x.distancia - media) <= media * 0.05);
  const redondo = media >= 300 ? Math.round(media / 100) * 100 : Math.round(media / 50) * 50;
  return { nombre: regular ? "Series " + redondo + " m" : "Series", regular: regular && s.length >= 3, n: s.length };
}
let importadas = [];
const noEsCarrera = d => /bik|cycl|ride|cicl|bici|swim|nata|walk|camin|hik|sender|yoga|weight|fuerza|gym/.test(norm(d));
function prepararActividad(a) {
  const d0 = new Date(a.inicio), fecha = iso(d0), hora = String(d0.getHours()).padStart(2, "0") + ":" + String(d0.getMinutes()).padStart(2, "0");
  const total = a.vueltas.reduce((x, v) => ({ d: x.d + v.distancia, t: x.t + v.tiempo }), { d: 0, t: 0 });
  const c = clasificarVueltas(a.vueltas), grupo = (a.nombre || "Carrera").slice(0, 40) + " · " + hora;
  // Ya importada: misma sesión ese día, o casi la misma distancia de carrera ese día
  const delDia = seriesVivas().filter(s => s.fecha === fecha && tipoDe(s.ejercicio_id) === "carrera");
  const kmDia = delDia.reduce((x, s) => x + n0(s.distancia) + n0(s.rec_dist), 0);
  const dup = delDia.some(s => s.grupo === grupo) || (kmDia > 0 && Math.abs(kmDia - total.d) <= total.d * 0.03);
  return { ...a, fecha, hora, grupo, total, vueltas: c.vueltas, modo: c.continuo ? "rodaje" : "vueltas", bloque: patronSeries(c.vueltas).regular, dup, otro: noEsCarrera(a.deporte), importar: !dup && !noEsCarrera(a.deporte) };
}
async function leerArchivosImport(archivos) {
  $("impAviso").textContent = "";
  const nuevas = [];
  for (const f of archivos) {
    try {
      const nombre = f.name.toLowerCase();
      if (/\.fit$/.test(nombre)) {
        const acts = leerFIT(await f.arrayBuffer());
        if (!acts.length) throw new Error("no tiene ninguna vuelta con tiempo");
        nuevas.push(...acts.map(prepararActividad));
        continue;
      }
      const texto = await f.text();
      let acts;
      if (/\.csv$/.test(nombre) || !/^\s*</.test(texto)) acts = leerCSVActividades(texto, f);
      else {
        const doc = new DOMParser().parseFromString(texto, "application/xml");
        if (doc.getElementsByTagName("parsererror").length) throw new Error("el archivo está dañado o no es GPX/TCX");
        acts = doc.getElementsByTagName("TrainingCenterDatabase").length ? leerTCX(doc) : leerGPX(doc);
      }
      if (!acts.length) throw new Error("no tiene ninguna actividad con distancia y tiempo");
      nuevas.push(...acts.map(prepararActividad));
    } catch (e) { $("impAviso").textContent += f.name + ": " + (e.message || "no se ha podido leer") + ". "; }
  }
  importadas = nuevas.sort((a, b) => b.inicio - a.inicio);
  pintarImportar();
}
function pintarImportar() {
  const cont = $("impLista");
  cont.textContent = "";
  importadas.forEach((a, k) => {
    const caja = document.createElement("div");
    caja.className = "imp-act";
    const cab = document.createElement("label");
    cab.className = "imp-cab";
    cab.innerHTML = '<input type="checkbox"><span class="imp-t"></span>';
    const chk = cab.querySelector("input");
    chk.checked = a.importar;
    chk.addEventListener("change", () => { a.importar = chk.checked; pintarBotonImport(); });
    cab.querySelector(".imp-t").textContent = NOMBRES[(new Date(a.inicio).getDay() + 6) % 7] + " " + fechaCorta(a.fecha) + " · " + a.hora + (a.nombre ? " · " + a.nombre : "") +
      " — " + fmtDist(a.total.d) + " en " + fmtTiempo(a.total.t) + " (" + fmtTiempo(a.total.t / (a.total.d / 1000)) + "/km)";
    caja.appendChild(cab);
    if (a.fechaDudosa) {
      const fl = document.createElement("label");
      fl.className = "imp-fecha";
      fl.innerHTML = 'Fecha de la carrera <input type="date">';
      const fi = fl.querySelector("input");
      fi.value = a.fecha;
      fl.title = "El CSV de vueltas no trae la fecha: sale del nombre del archivo. Corrígela si no es esa.";
      fi.addEventListener("change", () => {
        if (!fi.value) return;
        const d = new Date(a.inicio), n = deIso(fi.value);
        n.setHours(d.getHours(), d.getMinutes());
        importadas[k] = prepararActividad({ inicio: n.getTime(), nombre: a.nombre, deporte: a.deporte, fechaDudosa: true, vueltas: a.vueltas.map(v => ({ ...v })) });
        pintarImportar();
      });
      caja.appendChild(fl);
      caja.appendChild(nota("Este CSV no trae la fecha: sale del nombre del archivo. Corrígela si no es esa."));
    }
    if (a.dup || a.otro) caja.appendChild(nota(a.dup ? "Parece que ya está en tu calendario: no se importará salvo que la marques." : "No parece una carrera (" + a.deporte + "): márcala si quieres importarla igualmente."));
    if (a.vueltas.length > 1) {
      const modo = document.createElement("select");
      modo.className = "imp-modo";
      modo.innerHTML = '<option value="rodaje">Como un rodaje (una sola serie)</option><option value="vueltas">Vuelta a vuelta (series y recuperaciones)</option>';
      modo.value = a.modo;
      modo.setAttribute("aria-label", "Cómo guardar esta actividad");
      modo.addEventListener("change", () => { a.modo = modo.value; pintarImportar(); });
      caja.appendChild(modo);
    }
    if (a.modo === "vueltas") {
      const tabla = document.createElement("div");
      tabla.className = "imp-vueltas";
      a.vueltas.forEach((v, i) => {
        const fila = document.createElement("div");
        fila.className = "imp-v c-" + v.clase;
        fila.innerHTML = '<span class="imp-n"></span><span class="imp-d"></span><select></select>';
        fila.querySelector(".imp-n").textContent = i + 1;
        // Casilla para agrupar a mano las series en un bloque
        if (v.clase === "serie" && v.grupoManual == null) {
          const chk = document.createElement("input");
          chk.type = "checkbox"; chk.className = "imp-marca"; chk.checked = !!v.marcada;
          chk.setAttribute("aria-label", "Elegir la vuelta " + (i + 1) + " para agruparla");
          chk.addEventListener("change", () => { v.marcada = chk.checked; pintarImportar(); });
          fila.querySelector(".imp-n").prepend(chk);
        } else if (v.grupoManual != null) fila.querySelector(".imp-n").textContent = "▣ " + (i + 1);
        const aj = v.factor && v.distancia >= 50 && isFinite(v.ritmo) ? v.ritmo / v.factor : 0;
        fila.querySelector(".imp-d").textContent = fmtDist(v.distancia) + " · " + fmtTiempo(v.tiempo) + (isFinite(v.ritmo) && v.distancia >= 50 ? " · " + fmtTiempo(v.ritmo) + "/km" : "") +
          (aj && Math.abs(aj - v.ritmo) >= 1 ? " (aj. " + fmtTiempo(aj) + ")" : "") + (n0(v.subida) + n0(v.bajada) > 0 ? " · +" + Math.round(n0(v.subida)) + " m / −" + Math.round(n0(v.bajada)) + " m" : "") +
          (v.fc ? " · ♥ " + v.fc + (v.fcMax ? "/" + v.fcMax : "") : "") + (v.cad ? " · " + v.cad + " ppm" : "") + (v.objetivo ? " · " + v.objetivo : "");
        const sel = fila.querySelector("select");
        Object.keys(CLASES_VUELTA).forEach(c => { const o = document.createElement("option"); o.value = c; o.textContent = CLASES_VUELTA[c]; sel.appendChild(o); });
        sel.value = v.clase;
        sel.setAttribute("aria-label", "Vuelta " + (i + 1));
        sel.addEventListener("change", () => { v.clase = sel.value; a.bloque = a.bloque && patronSeries(a.vueltas).regular; pintarImportar(); });
        tabla.appendChild(fila);
      });
      caja.appendChild(tabla);
      // Agrupar a mano: las vueltas marcadas forman un bloque ×N (N según el patrón de distancias que se repite)
      const marcadas = a.vueltas.filter(v => v.marcada && v.clase === "serie" && v.grupoManual == null);
      const grupos = [...new Set(a.vueltas.filter(v => v.grupoManual != null).map(v => v.grupoManual))];
      if (marcadas.length >= 2 || grupos.length) {
        const bot = document.createElement("div");
        bot.className = "botonera imp-agrupar";
        if (marcadas.length >= 2) {
          const n = marcadas.length / periodoRepetido(marcadas.map(v => Math.round(v.distancia / 50)));
          const b = document.createElement("button");
          b.type = "button"; b.className = "anadir";
          b.textContent = "Agrupar las " + marcadas.length + " marcadas en superserie ×" + n;
          b.addEventListener("click", () => { const g = (a.siguienteGrupo = (a.siguienteGrupo || 0) + 1); marcadas.forEach(v => { v.grupoManual = g; v.marcada = false; }); a.bloque = false; pintarImportar(); });
          bot.appendChild(b);
        }
        if (grupos.length) {
          const q = document.createElement("button");
          q.type = "button"; q.className = "nav-btn";
          q.textContent = "Quitar agrupación" + (grupos.length > 1 ? "es (" + grupos.length + ")" : "");
          q.addEventListener("click", () => { a.vueltas.forEach(v => { delete v.grupoManual; }); pintarImportar(); });
          bot.appendChild(q);
        }
        caja.appendChild(bot);
      }
      if (grupos.length) caja.appendChild(nota("Las vueltas con ▣ se guardarán como " + (grupos.length === 1 ? "una superserie" : grupos.length + " superseries") + " (×N según cuántas veces se repite su patrón)."));
      const p = patronSeries(a.vueltas);
      caja.appendChild(nota(p.n ? p.n + (p.n === 1 ? " serie" : " series") + " → «" + p.nombre + "». Las recuperaciones y los descansos se guardan como descanso de la serie anterior; el calentamiento y la vuelta a la calma no cuentan para marcas." : "No hay ninguna vuelta marcada como serie."));
      if (p.regular) {
        const b = document.createElement("label");
        b.className = "permiso";
        b.innerHTML = '<input type="checkbox"> Agrupar las series como superserie ×' + p.n;
        b.querySelector("input").checked = a.bloque;
        b.querySelector("input").addEventListener("change", ev => { a.bloque = ev.target.checked; });
        caja.appendChild(b);
      }
    }
    cont.appendChild(caja);
  });
  pintarBotonImport();
}
function pintarBotonImport() {
  const n = importadas.filter(a => a.importar).length;
  $("impGuardar").hidden = !importadas.length;
  $("impGuardar").disabled = !n;
  $("impGuardar").textContent = n ? "Importar " + n + (n === 1 ? " actividad" : " actividades") : "Marca alguna actividad";
}
function guardarActividad(a) {
  let orden = Date.now() + Math.round(Math.random() * 1000);
  const filas = [];
  const fila = (ej, extra) => { const f = { id: nuevoId(), fecha: a.fecha, ejercicio_id: ej, orden: orden++, peso: 0, reps: 0, distancia: 0, tiempo: 0, descanso: 0, rec_dist: 0, pct: 0,
    ciclo_id: "", calentamiento: false, hecha: true, grupo: a.grupo, meso_id: "", bloque_id: "", ronda: 0, borrado: false, ...extra }; filas.push(f); return f; };
  // Desnivel y ritmo ajustado por pendiente, solo si el archivo traía altitud
  const conAltura = a.vueltas.some(v => v.factor);
  // Pulsaciones y cadencia (FIT): media ponderada por tiempo y máxima
  const pulso = vs => {
    const conFc = vs.filter(v => v.fc > 0), t = conFc.reduce((x, v) => x + v.tiempo, 0), tc = vs.filter(v => v.cad > 0).reduce((x, v) => x + v.tiempo, 0);
    return {
      fc_media: t > 0 ? Math.round(conFc.reduce((x, v) => x + v.fc * v.tiempo, 0) / t) : 0,
      fc_max: Math.max(0, ...vs.map(v => n0(v.fcMax))),
      cadencia: tc > 0 ? Math.round(vs.filter(v => v.cad > 0).reduce((x, v) => x + v.cad * v.tiempo, 0) / tc) : 0,
      fc_pico: Math.max(0, ...vs.map(v => n0(v.fcPico))),
      fc_hist: vs.some(v => v.fcHist) ? sumaHist(vs.map(v => v.fcHist)) : []
    };
  };
  const desnivel = (vs, d, t) => {
    if (!conAltura || !(d > 0) || !(t > 0)) return {};
    const eq = vs.reduce((x, v) => x + v.distancia * (v.factor || 1), 0), dv = vs.reduce((x, v) => x + v.distancia, 0);
    return { desnivel_pos: Math.round(vs.reduce((x, v) => x + n0(v.subida), 0)), desnivel_neg: Math.round(vs.reduce((x, v) => x + n0(v.bajada), 0)), ritmo_ajustado: eq > 0 ? Math.round(t / (d * eq / dv / 1000)) : 0 };
  };
  if (a.modo === "rodaje") { exigirEjercicios([["Rodaje", "carrera"]]); fila(idPorNombre("Rodaje", "carrera"), { distancia: Math.round(a.total.d), tiempo: Math.round(a.total.t), ...desnivel(a.vueltas, a.total.d, a.total.t), ...pulso(a.vueltas) }); }
  else {
    const p = patronSeries(a.vueltas), idSerie = (exigirEjercicios([[p.nombre, "carrera"], ...(a.vueltas.some(v => v.clase === "calent") ? [["Calentamiento carrera", "carrera"]] : []), ...(a.vueltas.some(v => v.clase === "calma") ? [["Vuelta a la calma", "carrera"]] : [])]), idPorNombre(p.nombre, "carrera")), bloque = a.bloque && p.regular ? nuevoId() : "";
    // Bloques hechos a mano en la vista previa: su ×N sale del patrón de distancias que se repite
    const manual = {};
    [...new Set(a.vueltas.filter(v => v.grupoManual != null && v.clase === "serie").map(v => v.grupoManual))].forEach(g => {
      const vs = a.vueltas.filter(v => v.grupoManual === g && v.clase === "serie");
      manual[g] = { id: nuevoId(), p: periodoRepetido(vs.map(v => Math.round(v.distancia / 50))), k: 0 };
    });
    let ultima = null, ronda = 0;
    a.vueltas.forEach(v => {
      const d = Math.round(v.distancia), t = Math.round(v.tiempo), m = v.clase === "serie" && manual[v.grupoManual];
      const enBloque = m ? { bloque_id: m.id, ronda: Math.floor(m.k++ / m.p) + 1 } : { bloque_id: bloque, ronda: bloque ? ++ronda : 0 };
      if (v.clase === "serie") ultima = fila(idSerie, { distancia: d, tiempo: t, ...enBloque, ...desnivel([v], d, t), ...pulso([v]) });
      else if ((v.clase === "rec" || v.clase === "parado") && ultima) { ultima.descanso += t; if (v.clase === "rec") ultima.rec_dist += d; if (v.fcHist) ultima.fc_hist = sumaHist([ultima.fc_hist, v.fcHist]); }
      else if (v.clase === "calent" || v.clase === "calma") { fila(idPorNombre(v.clase === "calent" ? "Calentamiento carrera" : "Vuelta a la calma", "carrera"), { distancia: d, tiempo: t, calentamiento: true, ...desnivel([v], d, t), ...pulso([v]) }); ultima = null; }
    });
  }
  filas.forEach(f => cambiar("series", f, true));
  return filas.length;
}
$("impArchivo").addEventListener("change", ev => { const fs = [...ev.target.files]; ev.target.value = ""; if (fs.length) leerArchivosImport(fs); });
$("impGuardar").addEventListener("click", () => {
  const elegidas = importadas.filter(a => a.importar);
  const n = elegidas.reduce((x, a) => x + guardarActividad(a), 0);
  persistir();
  $("dlgImport").close();
  setEstado("Importadas " + elegidas.length + (elegidas.length === 1 ? " actividad" : " actividades") + " (" + n + " series)");
  if (elegidas.length === 1) abrirDia(elegidas[0].fecha); else { pintarTodo(); verPestana("semana"); }
});
$("impAbrir").addEventListener("click", () => {
  importadas = [];
  $("impLista").textContent = "";
  $("impAviso").textContent = "";
  pintarBotonImport();
  $("dlgImport").showModal();
});
$("selSerAgrupar").addEventListener("click", agruparSeleccion);
$("selSerSalir").addEventListener("click", salirSelSeries);
// Ajuste: las series con mucho desnivel cuentan o no para las marcas por distancia
$("ajDesnivel").value = ajustes().desnivelMarcas === "contar" ? "contar" : "excluir";
$("ajDesnivel").addEventListener("change", () => {
  const a = leer("ajustes-v1") || {};
  if ($("ajDesnivel").value === "contar") a.desnivelMarcas = "contar"; else delete a.desnivelMarcas;
  escribir("ajustes-v1", a);
  versionDatos++;   // las marcas y los récords se recalculan
  setEstado("Ajuste guardado en este dispositivo");
});
// Ajuste: FC máxima (si no se pone, la mayor registrada en los archivos FIT del último año)
$("ajFcMax").value = n0(ajustes().fcMax) || "";
function pintarInfoFc() {
  const i = infoFcMax(), o = opcionesFcMax(), a = ajustes();
  $("ajFcModo").value = a.fcModo || (n0(a.fcMax) > 0 ? "manual" : "auto");
  $("ajFcMaxL").hidden = $("ajFcModo").value !== "manual";
  $("ajFcMax").placeholder = "p. ej. " + (o.auto ? o.auto.valor : o.edad || 190);
  $("ajFcInfo").textContent = (i ? "Se usa: " + i.valor + " ppm (" + i.fuente + ")" + (i.superada ? " · ojo: has llegado a " + i.superada.valor + " ppm" : "") + ". " : "Sin datos de pulso todavía: importa un FIT o TCX, o pon tu edad. ") +
    "Automática: " + (o.auto ? o.auto.valor + " ppm (" + o.auto.fuente + ")" : "sin archivos con pulso") + " · Por edad: " + (o.edad ? o.edad + " ppm" : "pon tu edad") + " · A mano: " + (o.manual ? o.manual + " ppm" : "—") + ".";
}
$("ajFcModo").addEventListener("change", () => {
  const a = leer("ajustes-v1") || {};
  a.fcModo = $("ajFcModo").value;
  escribir("ajustes-v1", a);
  versionDatos++; pintarInfoFc();
  if (a.fcModo === "manual" && !n0(a.fcMax)) $("ajFcMax").focus();
  if (a.fcModo === "edad" && !n0(a.edad)) $("ajEdad").focus();
  setEstado("Ajuste guardado en este dispositivo");
});
[["ajEdad", "edad", 10, 99], ["ajFcReposo", "fcReposo", 30, 100]].forEach(([id, k, lo, hi]) => {
  $(id).value = n0(ajustes()[k]) || "";
  $(id).addEventListener("change", () => {
    const a = leer("ajustes-v1") || {}, v = parseInt($(id).value, 10);
    if (v >= lo && v <= hi) a[k] = v; else delete a[k];
    escribir("ajustes-v1", a);
    $(id).value = a[k] || "";
    versionDatos++; pintarInfoFc();
    setEstado("Ajuste guardado en este dispositivo");
  });
});
pintarInfoFc();
$("ajFcMax").addEventListener("change", () => {
  const a = leer("ajustes-v1") || {}, v = parseInt($("ajFcMax").value, 10);
  if (v >= 120 && v <= 230) a.fcMax = v; else delete a.fcMax;
  escribir("ajustes-v1", a);
  $("ajFcMax").value = a.fcMax || "";
  versionDatos++; pintarInfoFc();
  setEstado("Ajuste guardado en este dispositivo");
});
// Ajuste: unidad de las distancias
$("ajUnidad").value = UNIDAD;
$("ajUnidad").addEventListener("change", () => {
  const a = leer("ajustes-v1") || {};
  UNIDAD = $("ajUnidad").value;
  if (UNIDAD === "auto") delete a.unidad; else a.unidad = UNIDAD;
  escribir("ajustes-v1", a);
  pintarTodo();
  setEstado("Ajuste guardado en este dispositivo");
});
// Ajuste: ritmo a partir del cual una vuelta es recuperación
$("ajRitmoRec").value = ajustes().ritmoRec ? fmtTiempo(ajustes().ritmoRec) : "";
$("ajRitmoRec").addEventListener("change", () => {
  const a = leer("ajustes-v1") || {}, v = leerTiempo($("ajRitmoRec").value);
  if (v >= 180 && v <= 1200) a.ritmoRec = v; else delete a.ritmoRec;
  escribir("ajustes-v1", a);
  $("ajRitmoRec").value = a.ritmoRec ? fmtTiempo(a.ritmoRec) : "";
  setEstado("Ajuste guardado en este dispositivo");
});

// ---------- Selección múltiple de plantillas ----------
let selPlant = null, pulsacionLarga = false;
// Mantener pulsado medio segundo sin mover el dedo entra en modo selección
function mantenerPulsado(el, accion) {
  let timer = null, x = 0, y = 0;
  const parar = () => { clearTimeout(timer); timer = null; };
  el.addEventListener("pointerdown", e => { if (e.button > 0) return; x = e.clientX; y = e.clientY; parar(); timer = setTimeout(() => { timer = null; pulsacionLarga = true; if (navigator.vibrate) navigator.vibrate(15); accion(); }, 500); });
  el.addEventListener("pointermove", e => { if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 10) parar(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => el.addEventListener(ev, parar));
  el.addEventListener("contextmenu", e => { if (pulsacionLarga) e.preventDefault(); });
}
// ---------- v263: seleccionar y eliminar varios mesociclos ----------
// Regla (la misma que ya usaba «Eliminar este mesociclo» del editor): el mesociclo se marca como borrado (no se pierde el registro en la nube
// ni el historial) y, si se elige, se quitan del calendario SOLO sus series planificadas (no hechas). Las series ya hechas se conservan
// siempre. NO se tocan plantillas (el mesociclo solo las referencia), listas (copian referencias a plantillas, no al mesociclo), el diario
// ni los entrenamientos. Con «Deshacer» se recupera todo lo borrado.
let selMeso = null;
function marcarMeso(id) {
  if (selMeso.has(id)) selMeso.delete(id); else selMeso.add(id);
  pintarPlan();
}
function salirSeleccionMesos() { selMeso = null; pulsacionLarga = false; pintarPlan(); }
function pintarSeleccionMesos(visibles) {
  const n = selMeso ? selMeso.size : 0;
  $("selMesoEntrar").hidden = !!selMeso || !visibles.length;
  $("selMesoAcciones").hidden = !selMeso;
  document.body.classList.toggle("seleccionando", !!selPlant || !!selMeso);
  if (!selMeso) return;
  $("selMesoN").textContent = n === 1 ? "1 seleccionado" : n + " seleccionados";
  const todos = visibles.length && visibles.every(m => selMeso.has(m.id));
  $("selMesoTodos").textContent = todos ? "Ninguno" : "Todos";
  $("selMesoTodos").onclick = () => { visibles.forEach(m => todos ? selMeso.delete(m.id) : selMeso.add(m.id)); pintarPlan(); };
  $("selMesoBorrar").disabled = !n;
}
$("selMesoEntrar").addEventListener("click", () => { selMeso = new Set(); selPlant = null; pintarPlan(); });
$("selMesoCancelar").addEventListener("click", salirSeleccionMesos);
$("selMesoBorrar").addEventListener("click", () => {
  const ms = [...(selMeso || [])].map(id => db.mesociclos[id]).filter(m => m && !m.borrado).sort((a, b) => (b.inicio || "").localeCompare(a.inicio || ""));
  if (!ms.length) return;
  const ids = new Set(ms.map(m => m.id)), ss = seriesVivas().filter(s => ids.has(s.meso_id));
  const planificadas = ss.filter(s => !hecha(s)), hechas = ss.length - planificadas.length;
  const eliminar = quitarSeries => {
    const antes = [];
    if (quitarSeries) planificadas.forEach(s => { antes.push(["series", { ...s }]); cambiar("series", { ...s, borrado: true }, true); });
    ms.forEach(m => { antes.push(["mesociclos", { ...m }]); cambiar("mesociclos", { ...m, borrado: true }, true); });
    persistir();
    selMeso = null; pulsacionLarga = false;
    pintarTodo();
    avisoDeshacer(ms.length + (ms.length === 1 ? " mesociclo eliminado" : " mesociclos eliminados") + (quitarSeries && planificadas.length ? " · " + planificadas.length + " series planificadas quitadas del calendario" : ""), antes);
  };
  const nombres = ms.map(m => "«" + m.nombre + "» (" + rangoMeso(m) + ")").join("; ");
  const cuantos = ms.length + (ms.length === 1 ? " mesociclo" : " mesociclos");
  abrirMenu("Eliminar " + cuantos, nombres + ". Se conservan las " + hechas + " series ya hechas (tu historial), tus plantillas, tus listas y tu diario: no se borra nada de eso.", [
    { texto: "Eliminar y quitar del calendario sus " + planificadas.length + " series planificadas", peligro: true, confirmar: "Pulsa otra vez: se eliminan " + cuantos + " y se quitan " + planificadas.length + " series planificadas (las hechas se conservan)", accion: () => eliminar(true) },
    { texto: "Eliminar solo los mesociclos (sus series planificadas se quedan en el calendario)", peligro: true, confirmar: "Pulsa otra vez: se eliminan " + cuantos + "; el calendario no cambia", accion: () => eliminar(false) }
  ]);
});
function marcarPlant(id) {
  if (selPlant.has(id)) selPlant.delete(id); else selPlant.add(id);
  pintarPlan();
}
function salirSeleccion() { selPlant = null; pulsacionLarga = false; pintarPlan(); }
function pintarSeleccion(visibles) {
  const n = selPlant ? selPlant.size : 0;
  document.body.classList.toggle("seleccionando", !!selPlant);
  $("selPlantBarra").hidden = !selPlant;
  $("selPlantAcciones").hidden = !selPlant;
  $("selPlantEntrar").hidden = !!selPlant || !vivos("plantillas").length;
  if (!selPlant) return;
  $("selPlantN").textContent = n === 1 ? "1 seleccionada" : n + " seleccionadas";
  $("selPlantTodas").textContent = visibles.length && visibles.every(p => selPlant.has(p.id)) ? "Quitar todas" : "Seleccionar todas";
  $("selPlantTodas").onclick = () => { const todas = visibles.every(p => selPlant.has(p.id)); visibles.forEach(p => todas ? selPlant.delete(p.id) : selPlant.add(p.id)); pintarPlan(); };
  $("selPlantAcciones").querySelectorAll("button").forEach(b => { b.disabled = !n; });
}
const plantillasSel = () => [...(selPlant || [])].map(id => db.plantillas[id]).filter(p => p && !p.borrado).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
$("selPlantEntrar").addEventListener("click", () => { selPlant = new Set(); pintarPlan(); });
$("selPlantCancelar").addEventListener("click", salirSeleccion);
// Añadir todas a un día de la semana (cada una como su propia sesión)
$("selPlantDia").addEventListener("click", () => {
  // O-3: Set conserva el orden de selección; otros usos de plantillasSel no cambian.
  const ps = [...(selPlant || [])].map(id => db.plantillas[id]).filter(p => p && !p.borrado);
  const fechas = fechasGenerales();
  abrirMenu("Añadir " + ps.length + (ps.length === 1 ? " plantilla" : " plantillas"), ps.map(p => p.nombre).join(" → "), [
    { texto: "📅 Elegir otra fecha…", accion: () => abrirFechaPlantillas(ps) },
    ...fechas.map(d => ({ texto: NOMBRES[d.i] + " " + fmt(deIso(d.id)), accion: () => abrirFechaPlantillas(ps, d.id) }))
  ]);
});
const fechaLargaPlant = f => deIso(f).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
let fpPlantillas = null;
function abrirFechaPlantillas(ps, inicial) {
  fpPlantillas = ps;
  $("fpResumen").textContent = ps.length + (ps.length === 1 ? " plantilla" : " plantillas") + " (en este orden): " + ps.map(p => p.nombre).join(" → ");
  $("fpFecha").value = inicial || ""; $("fpAviso").textContent = ""; $("fpElegida").textContent = "Elige una fecha: se mostrará aquí antes de añadir.";
  $("fpAnadir").disabled = true;
  fpValidar();
  $("dlgFechaPlant").showModal();
}
function fpValidar() {
  const f = $("fpFecha").value;
  if (!fechaSerieValida(f)) { $("fpElegida").textContent = f ? "Fecha no válida." : "Elige una fecha: se mostrará aquí antes de añadir."; $("fpAnadir").disabled = true; return; }
  const hoyIso = iso(new Date()), visible = iso(lunesDe(deIso(f))) === iso(lunesVista());
  const rel = f === hoyIso ? "hoy" : f < hoyIso ? "fecha pasada" : "fecha futura";
  $("fpElegida").textContent = "Se añadirá el " + fechaLargaPlant(f) + " (" + rel + (visible ? ", en la semana que estás viendo" : ", de otra semana: al confirmar se abrirá ese día") + ").";
  const hay = seriesDelDia(f).length;
  const grupos = gruposDelDia(f).length;
  if (!hay && grupos) $("fpElegida").textContent += " Ese día ya tiene " + plural(grupos, "entreno", "entrenos") + " o elementos vacíos: se conservan y lo nuevo se añade detrás.";
  if (aTexto((db.entrenos[f] || {}).html || "").trim()) $("fpElegida").textContent += " Las notas del día se conservan.";
  if (hay) $("fpElegida").textContent += " Ese día ya tiene " + hay + (hay === 1 ? " serie" : " series") + ": se conservan y las nuevas se añaden detrás.";
  $("fpAnadir").disabled = false;
}
$("fpFecha").addEventListener("input", fpValidar);
$("fpFecha").addEventListener("change", fpValidar);
$("fpCancelar").addEventListener("click", () => $("dlgFechaPlant").close());
$("fpAnadir").addEventListener("click", () => {
  const f = $("fpFecha").value, ps = fpPlantillas;
  if (!ps || !fechaSerieValida(f)) { $("fpAviso").textContent = "Elige una fecha válida."; return; }
  $("dlgFechaPlant").close();
  const ordenAntes = aplicarOrdenExplicito(gruposDelDia(f), ordenGrupos[f], x => x);
  const agregados = [];
  const renom = [];   // v281
  ps.forEach(p => { const nf = nombreEntrenoLibre(f, p.nombre); pegarItems(f, p.items || [], nf); agregados.push(nf); if (nf !== p.nombre) renom.push("«" + nf + "»"); });
  ordenGrupos[f] = ordenAntes.concat(agregados);
  guardarSesiones();
  persistir();
  if (selPlant) salirSeleccion();
  abrirDia(f);
  setEstado(ps.length + (ps.length === 1 ? " plantilla añadida" : " plantillas añadidas") + " al " + fechaLargaPlant(f) + (renom.length ? " · con sufijo por nombre repetido: " + renom.join(", ") : ""));
});
// Mesociclo: crear uno nuevo repartiéndolas por la semana, o añadirlas a un día de uno existente
const REPARTO = [0, 2, 4, 1, 3, 5, 6];
$("selPlantMeso").addEventListener("click", () => {
  const ps = plantillasSel();
  const nuevo = { texto: "Crear un mesociclo nuevo con ellas", accion: () => {
    const id = nuevoId(), d = {};
    ps.forEach((p, k) => { const dia = REPARTO[k % 7]; (d[dia] = d[dia] || []).push(p.id); });
    cambiar("mesociclos", { id, nombre: "Mesociclo nuevo", inicio: lunesSiguiente(), semanas: 4, dias: d, progresion: 0, descarga: {}, notas: "", borrado: false });
    salirSeleccion();
    abrirMeso(id);
    setEstado("Repartidas por la semana: ajusta los días, el nombre y las semanas, y pulsa «Guardar y rellenar calendario».");
  } };
  const existentes = vivos("mesociclos").sort((a, b) => (b.inicio || "").localeCompare(a.inicio || "")).map(m => ({ texto: "Añadir a «" + m.nombre + "»…", accion: () => {
    abrirMenu("¿Qué día de «" + m.nombre + "»?", "Se añaden las " + ps.length + " plantillas a ese día de cada semana.", NOMBRES.map((nom, i) => ({ texto: nom, accion: () => {
      const dias2 = JSON.parse(JSON.stringify(m.dias || {}));
      dias2[i] = (dias2[i] || []).concat(ps.map(p => p.id));
      cambiar("mesociclos", { ...m, dias: dias2 });
      salirSeleccion();
      abrirMeso(m.id);
    } })));
  } }));
  abrirMenu("Mesociclo con " + ps.length + " plantillas", "", [nuevo].concat(existentes));
});
// Compartir juntas: un solo enlace o código con todas
$("selPlantCompartir").addEventListener("click", () => {
  const ps = plantillasSel();
  compartir(ps.length === 1 ? ps[0].nombre : ps.length + " plantillas", [{ paquete: true, plantillas: ps.map(p => ({ nombre: p.nombre, items: paraCompartir(p.items || []) })) }], true);
});
// Eliminar: confirmación (es un borrado grande) y Deshacer
$("selPlantBorrar").addEventListener("click", () => {
  const ps = plantillasSel();
  abrirMenu("Eliminar " + ps.length + (ps.length === 1 ? " plantilla" : " plantillas"), ps.map(p => p.nombre).join(", ") + " · " + textoUsosPlantillas(ps.map(p => p.id)) /* v379: + dónde se usan */, [{ texto: "Eliminar", peligro: true, confirmar: "Pulsa otra vez: se eliminan " + ps.length + (ps.length === 1 ? " plantilla" : " plantillas"), accion: () => {
    ps.forEach(p => cambiar("plantillas", { ...p, borrado: true }, true));
    persistir();
    salirSeleccion();
    avisoDeshacer(ps.length + (ps.length === 1 ? " plantilla eliminada" : " plantillas eliminadas"), ps.map(p => ["plantillas", p]));
  } }]);
});
async function guardarPaqueteCompartido(c) {
  const x = c.items[0];
  const mapa = await resolverEjerciciosCompartidos(ejerciciosDeItemsCompartidos(x.plantillas));   // confirma/vincula ANTES de escribir nada
  if (!mapa) return;
  x.plantillas.forEach(p => cambiar("plantillas", { id: nuevoId(), nombre: nombreLibre(p.nombre), items: desdeCompartido(p.items, mapa), borrado: false }, true));
  persistir();
  verPestana("plan");
  setEstado(x.plantillas.length + " plantillas guardadas");
}

// ---------- Plan: secciones desplegables con contador; se recuerda cuáles quedan abiertas ----------
let seccionesPlan = {}; // todas las secciones empiezan plegadas en cada apertura (salvo Plantillas, ver debajo)
// v383 (MEJ-UI-020 L7, F-22): Plantillas sale abierta mientras la app no tenga guardado su estado; si el usuario ya la plegó o desplegó, se respeta lo guardado (no se borra ni reinicia nada)
{ const g = leer("plan-abiertas-v1"); seccionesPlan.plantillas = g && typeof g.plantillas === "boolean" ? g.plantillas : true; }
function ponerSeccion(sec, abierta) {
  sec.classList.toggle("cerrada", !abierta);
  sec.querySelector(".sec-toggle").setAttribute("aria-expanded", String(abierta));
  sec.querySelector(".sec-cuerpo").inert = !abierta;
}
function contadorSec(clave, n) {
  const el = document.querySelector('#vistaPlan [data-sec="' + clave + '"] .sec-n');
  if (el) el.textContent = n === "" || n === 0 ? "" : "· " + n;
}
document.querySelectorAll("#vistaPlan > .plan-sec[data-sec]").forEach(sec => {
  const h = sec.querySelector("h3"), clave = sec.dataset.sec;
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "sec-toggle";
  boton.innerHTML = '<span class="flecha-dia" aria-hidden="true">▸</span>';
  h.before(boton);
  boton.appendChild(h);
  const n = document.createElement("span"); n.className = "sec-n"; boton.appendChild(n);
  // La cabecera es la fila con botones (.sec-cab) o, si el título va solo, el propio botón; lo de después se pliega
  const cab = boton.closest(".sec-cab") || boton;
  const cuerpo = document.createElement("div"), dentro = document.createElement("div");
  cuerpo.className = "sec-cuerpo"; dentro.className = "sec-cuerpo-in";
  while (cab.nextSibling) dentro.appendChild(cab.nextSibling);
  cuerpo.appendChild(dentro);
  sec.appendChild(cuerpo);
  ponerSeccion(sec, !!seccionesPlan[clave]);
  boton.addEventListener("click", () => {
    seccionesPlan[clave] = sec.classList.contains("cerrada");
    escribir("plan-abiertas-v1", seccionesPlan);
    ponerSeccion(sec, seccionesPlan[clave]);
    if (seccionesPlan[clave]) verAlAbrir(sec);
  });
});
const GRUPOS_PLAN = {
  crear: ["importar", "ia", "compartido"],
  entrenos: ["plantillas", "mesociclos", "rutinas"],
  cuenta: ["copia", "ajustes", "ayuda", "sugerencias", "usuarios"]
};
function aplicarGrupoPlan() {
  const grupo = leer("plan-grupo-v1") || "crear", secciones = GRUPOS_PLAN[grupo] || GRUPOS_PLAN.crear;
  document.querySelectorAll("#vistaPlan > .plan-sec[data-sec]").forEach(sec => { sec.hidden = !secciones.includes(sec.dataset.sec); });
  $("cuentaAcc").hidden = grupo !== "cuenta";   // v366 (L5-c): «Enviar sugerencia», «Cambiar contraseña» y «Cerrar sesión» solo en Ajustes
  // «Usuarios» solo existe para el administrador aprobado, estén donde estén las preferencias de grupo
  actualizarVisibilidadUsuarios();
}
function mostrarGrupoPlan(grupo) {
  const elegido = GRUPOS_PLAN[grupo] ? grupo : "crear";
  escribir("plan-grupo-v1", elegido);
  aplicarGrupoPlan();
}
function mostrarSubVistaOrganizar(vista) {
  if (vista !== subVistaOrganizar) terminarModoOrden();
  subVistaOrganizar = ["listas", "crear", "entrenos"].includes(vista) ? vista : "listas";
  const esLista = subVistaOrganizar === "listas";
  $("vistaListas").hidden = esLista ? false : true;
  $("vistaPlan").hidden = esLista ? true : false;
  if (!esLista) mostrarGrupoPlan(subVistaOrganizar);
  document.querySelectorAll(".plan-nav-btn[data-organizar]").forEach(b => {
    const activa = b.dataset.organizar === subVistaOrganizar;
    b.classList.toggle("activa", activa);
    b.setAttribute("aria-pressed", String(activa));
  });
  escribir("organizar-vista-v1", subVistaOrganizar);
}
document.querySelectorAll(".plan-nav-btn[data-organizar]").forEach(b => b.addEventListener("click", () => {
  mostrarSubVistaOrganizar(b.dataset.organizar);
  if (b.dataset.organizar === "listas") pintarListas(); else pintarPlan();
}));
mostrarGrupoPlan(leer("plan-grupo-v1") || "crear");
$("buscarPlantilla").addEventListener("input", () => {
  const sec = $("buscarPlantilla").closest(".plan-sec");
  if (sec.classList.contains("cerrada")) { seccionesPlan.plantillas = true; escribir("plan-abiertas-v1", seccionesPlan); ponerSeccion(sec, true); }
  pintarPlan();
});

// INC-EDITOR-001: una comprobación al estabilizar teclado/foco, solo en el editor embebido.
// No se restaura un scroll antiguo ni se persigue el campo mientras el usuario desplaza la página.
(() => {
  const vv = window.visualViewport;
  if (!vv) return;
  let campo = null, timer = 0, frame = 0, turno = 0, manual = false, ajustado = false, abierto = false, apoyo = null, contexto = null, referencia = null;
  const esCampo = el => el && el.matches("#vistaSemana .bloques .bloque form.nueva-serie input:not([type=checkbox]):not([type=radio])");
  const valido = () => campo && campo.isConnected && !campo.closest("[hidden], [inert], .plegado, .g-plegado, .p-plegada") && campo.getClientRects().length && document.activeElement === campo && !document.querySelector("dialog[open]");
  // Mismo margen de teclado ya empleado por la barra: no confundir las barras de Safari con el teclado.
  const teclado = () => matchMedia("(max-width: 760px)").matches && vv.scale <= 1.02 && innerHeight - vv.height > 150;
  const cancelar = () => { clearTimeout(timer); cancelAnimationFrame(frame); timer = frame = 0; turno++; };
  const quitarContexto = () => { contexto?.remove(); contexto = null; referencia?.remove(); referencia = null; };
  const terminar = () => { cancelar(); quitarContexto(); campo = null; apoyo = null; manual = ajustado = abierto = false; };
  function limites() {
    // Medir el origen de los fixed en las mismas coordenadas que el campo. En el registro de
    // Safari ese origen se desplaza -offsetTop; sumar el offset sin esta conversión lo contaba dos veces.
    if (!referencia) {
      referencia = document.createElement("div"); referencia.className = "editor-serie-referencia";
      referencia.setAttribute("aria-hidden", "true"); referencia.inert = true;
      referencia.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;visibility:hidden;pointer-events:none";
      document.body.appendChild(referencia);
    }
    const origen = referencia.getBoundingClientRect();
    let arriba = origen.top + vv.offsetTop, abajo = arriba + vv.height;
    const dia = campo.closest(".dia"), cab = dia?.querySelector(":scope > .dia-cab");
    for (const el of [document.querySelector("#app > .cabecera"), document.querySelector("#diaNav"), cab, document.querySelector("#cubiertaDia")]) {
      if (!el) continue;
      const css = getComputedStyle(el), r = el.getBoundingClientRect();
      if (["fixed", "sticky"].includes(css.position) && r.height && css.visibility !== "hidden" && r.top <= arriba + 1 && r.bottom > arriba && r.bottom < abajo - 60) arriba = r.bottom;
    }
    const barra = document.querySelector("#app > .tabbar"), r = barra?.getBoundingClientRect();
    if (r?.height && r.top > arriba && r.top < abajo && r.bottom >= abajo - 1) abajo = r.top;
    return { arriba, abajo, origenX: origen.left, origenY: origen.top };
  }
  function mostrarContexto(l) {
    if (!contexto) {
      contexto = document.createElement("div"); contexto.className = "editor-serie-contexto";
      const nombre = campo.closest(".bloque").querySelector(".ej-nombre");
      contexto.textContent = "Editando: " + ([...nombre?.childNodes || []].find(n => n.nodeType === Node.TEXT_NODE)?.textContent.trim() || "ejercicio");
      document.body.appendChild(contexto);
    }
    const r = campo.closest("form").getBoundingClientRect();
    contexto.style.top = (l.arriba + 6 - l.origenY) + "px";
    contexto.style.left = (Math.max(l.origenX + vv.offsetLeft + 8, r.left) - l.origenX) + "px";
    contexto.style.width = Math.max(0, Math.min(r.width, vv.width - 16)) + "px";
    contexto.hidden = l.abajo - l.arriba < campo.getBoundingClientRect().height + 60;
    if (!contexto.hidden && ajustado) {
      // Un repintado de notas puede mover el formulario sin cambiar foco. Mover solo el rótulo;
      // nunca tapar un control ni volver a desplazar la página mientras se escribe.
      const alto = contexto.getBoundingClientRect().height;
      const libre = top => [campo, ...campo.closest("form").querySelectorAll(".anadir,.cancelar-form")].every(el => {
        const r = el.getBoundingClientRect(); return !r.height || r.bottom <= top - 4 || r.top >= top + alto + 4;
      });
      if (!libre(l.arriba + 6)) {
        const top = l.abajo - alto - 6;
        if (libre(top)) contexto.style.top = (top - l.origenY) + "px";
        else contexto.hidden = true;   // el campo y Guardar/Cancelar tienen prioridad si no cabe
      }
    }
    return contexto.hidden ? 0 : contexto.getBoundingClientRect().height + 12;
  }
  function comprobar() {
    if (!valido()) { terminar(); return; }
    if (!teclado()) { quitarContexto(); return; }
    const l = limites(), margen = mostrarContexto(l), r = campo.getBoundingClientRect();
    // Espacio cómodo proporcional al control (20px para el campo de40px del iPhone),
    // después de convertir coordenadas; no compensar offsetTop con un margen arbitrario.
    const arriba = l.arriba + margen + 6, abajo = l.abajo - Math.min(24, Math.max(12, r.height / 2));
    let inicio = r.top, fin = r.bottom;
    const botones = [...campo.closest("form").querySelectorAll(".anadir,.cancelar-form")].map(el => el.getBoundingClientRect()).filter(r => r.height);
    const primero = Math.min(inicio, ...botones.map(r => r.top)), ultimo = Math.max(fin, ...botones.map(r => r.bottom));
    // Solo si el conjunto cabe: no centrar una tarjeta larga ni sacrificar el campo por sus botones.
    if (ultimo - primero <= abajo - arriba) { inicio = primero; fin = ultimo; }
    let dy = 0;
    if (fin > abajo) dy = fin - abajo;
    if (inicio - dy < arriba) dy = inicio - arriba;
    ajustado = true;   // antes del scroll: sus propios eventos no pueden generar otro ajuste
    if (Math.abs(dy) > 2) window.scrollBy({ top: dy, left: 0, behavior: "instant" });
  }
  function preparar() {
    cancelar();
    if (!campo || manual || ajustado) return;
    const actual = turno;
    // Coalescer la transición medida (resize + retorno39msdespués) y leer geometría ya asentada.
    timer = setTimeout(() => { frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { if (actual === turno && !manual) comprobar(); }); }); }, 120);
  }
  function viewport() {
    if (!campo) return;
    if (!valido() || vv.scale > 1.02) { terminar(); return; }
    const ahora = teclado();
    if (!ahora) { cancelar(); quitarContexto(); abierto = ajustado = manual = false; return; }
    if (!abierto) { abierto = true; ajustado = false; }
    if (!manual && !ajustado) preparar();
    else if (contexto) mostrarContexto(limites());
  }
  document.addEventListener("focusin", ev => {
    terminar();
    if (!esCampo(ev.target) || !matchMedia("(max-width: 760px)").matches) return;
    campo = ev.target; abierto = teclado(); preparar();
  });
  document.addEventListener("focusout", ev => { if (ev.target === campo) terminar(); });
  const ceder = () => { if (campo) { manual = true; cancelar(); } };
  document.addEventListener("pointerdown", ev => {
    if (!campo) return;
    if (ev.target !== campo) { terminar(); return; }
    apoyo = { x: ev.clientX, y: ev.clientY };
  }, { capture: true, passive: true });
  document.addEventListener("pointermove", ev => { if (apoyo && Math.hypot(ev.clientX - apoyo.x, ev.clientY - apoyo.y) > 8) ceder(); }, { capture: true, passive: true });
  document.addEventListener("pointerup", () => { apoyo = null; }, { passive: true });
  document.addEventListener("pointercancel", () => { apoyo = null; ceder(); }, { passive: true });
  document.addEventListener("touchmove", ceder, { capture: true, passive: true });
  document.addEventListener("wheel", ceder, { capture: true, passive: true });
  document.addEventListener("keydown", ev => { if (["PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"].includes(ev.key)) ceder(); });
  vv.addEventListener("resize", viewport); vv.addEventListener("scroll", viewport);
  window.addEventListener("scroll", () => { if (!campo) return; if (!manual && !ajustado && abierto) preparar(); else if (contexto && valido()) mostrarContexto(limites()); }, { passive: true });
  new MutationObserver(() => { if (campo && !valido()) terminar(); else if (campo && contexto) mostrarContexto(limites()); }).observe($("vistaSemana"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "inert", "class"] });
  document.addEventListener("visibilitychange", () => { if (document.hidden) terminar(); });
})();

// INC-EDITOR-001: ocultación sin reflujo de la navegación durante el teclado del editor.
(() => {
  const vv = window.visualViewport, barra = document.querySelector("#app > .tabbar");
  if (!vv || !barra) return;
  let form = null, ocultada = false, inertAnterior = false;
  const restaurar = () => {
    if (!ocultada) return;
    barra.classList.remove("editor-teclado-oculta"); barra.inert = inertAnterior; ocultada = false;
  };
  const actualizar = () => {
    if (!form?.isConnected || form.closest("[hidden], [inert], .plegado, .g-plegado, .p-plegada") || document.hidden || document.querySelector("dialog[open]")) { form = null; restaurar(); return; }
    const teclado = matchMedia("(max-width: 760px)").matches && vv.scale <= 1.02 && innerHeight - vv.height > 150 && getComputedStyle(barra).position === "fixed";
    if (!teclado) { restaurar(); return; }
    if (!ocultada) { inertAnterior = barra.inert; barra.inert = true; barra.classList.add("editor-teclado-oculta"); ocultada = true; }
  };
  document.addEventListener("focusin", ev => {
    const f = ev.target.closest?.("#vistaSemana .bloques .bloque form.nueva-serie");
    if (f && ev.target.matches("input:not([type=checkbox]):not([type=radio])")) form = f;
    else if (!form?.contains(ev.target)) form = null;
    actualizar();
  });
  document.addEventListener("focusout", () => queueMicrotask(() => { if (form && !form.contains(document.activeElement)) { form = null; restaurar(); } else actualizar(); }));
  vv.addEventListener("resize", actualizar); vv.addEventListener("scroll", actualizar);
  new MutationObserver(actualizar).observe($("vistaSemana"), { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden", "inert"] });
  document.addEventListener("visibilitychange", actualizar);
})();

// ---------- Zoom: sin doble toque a tamaño normal; si se amplía con los dedos, el doble toque nativo de iOS vuelve atrás ----------
// (con zoom se quita «touch-action: manipulation», así el doble toque reduce el zoom en vez de pulsar lo de debajo)
// INC-UI-007 (v245): con zoom de pellizco la barra inferior (position:fixed) sigue anclada al layout viewport y queda fuera de la zona
// visible. Mientras hay zoom se la recoloca en la esquina inferior izquierda del visual viewport con una transformación (solo la barra),
// contrarrestando la escala para que conserve su tamaño normal. A escala 1 se quitan las variables y todo queda como antes.
// El pellizco sigue permitido (sin user-scalable, sin interceptar gestos). Solo actúa donde la barra es fixed (regla CSS @media móvil).
if (window.visualViewport) {
  const vv = visualViewport, raiz = document.documentElement;
  let sonda = null, ultimo = "";
  const VARS = ["--vv-tx", "--vv-ty", "--vv-s"];
  const escribiendo = () => {   // con el teclado abierto no se mueve la barra: iOS ya recoloca el visual viewport
    const a = document.activeElement;
    return !!a && a.matches("textarea, select, [contenteditable]:not([contenteditable='false']), input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=range]):not([type=file])");
  };
  const aplicar = () => {
    const zoom = vv.scale > 1.02;
    raiz.classList.toggle("ampliado", zoom);
    if (!zoom || escribiendo()) { if (ultimo) { VARS.forEach(p => raiz.style.removeProperty(p)); ultimo = ""; } return; }
    // Alto del layout viewport = bloque contenedor de los elementos fixed (una sonda fixed a pantalla completa lo mide sin suposiciones)
    if (!sonda) {
      sonda = document.createElement("div");
      sonda.setAttribute("aria-hidden", "true"); sonda.inert = true;
      sonda.style.cssText = "position:fixed;left:0;top:0;width:1px;height:100%;visibility:hidden;pointer-events:none";
      document.body.appendChild(sonda);
    }
    const alto = sonda.getBoundingClientRect().height;
    // v266: con el teclado visible el visual viewport se acorta mucho más de lo que explica el zoom (barras del navegador: ~100 px como mucho). Entonces no se
    // mueve la barra aunque el foco ya no esté en un campo (antes quedaba una traslación obsoleta que la dejaba flotando a media pantalla)
    if (alto / vv.scale - vv.height > 150) { if (ultimo) { VARS.forEach(p => raiz.style.removeProperty(p)); ultimo = ""; } return; }
    const tx = Math.round(vv.offsetLeft * 100) / 100, ty = Math.round((vv.offsetTop + vv.height - alto) * 100) / 100, s = Math.round(100000 / vv.scale) / 100000;
    const clave = tx + "|" + ty + "|" + s;
    if (clave === ultimo) return;
    ultimo = clave;
    raiz.style.setProperty("--vv-tx", tx + "px"); raiz.style.setProperty("--vv-ty", ty + "px"); raiz.style.setProperty("--vv-s", String(s));
  };
  // v246: se aplica dentro del propio evento (sin esperar a requestAnimationFrame) para no añadir un fotograma de retraso al gesto
  // v266: además, tras cada evento se vuelve a leer el estado real unos instantes después (el teclado, la rotación o volver de segundo plano pueden
  // dejar el último evento con medidas a medias o no enviar el final) y al volver a la app, rotar o cambiar el tamaño de la ventana.
  let asentando = [];
  const asentar = () => { asentando.forEach(clearTimeout); asentando = [200, 700].map(ms => setTimeout(aplicar, ms)); };
  const programar = () => { aplicar(); asentar(); };
  const alVolver = () => { if (document.visibilityState === "visible") programar(); };
  const activar = () => {
    vv.addEventListener("resize", programar, { passive: true });
    vv.addEventListener("scroll", programar, { passive: true });
    document.addEventListener("focusin", programar, { passive: true });
    document.addEventListener("focusout", programar, { passive: true });
    document.addEventListener("visibilitychange", alVolver, { passive: true });
    window.addEventListener("orientationchange", programar, { passive: true });
    window.addEventListener("resize", programar, { passive: true });
    aplicar();
  };
  const desactivar = () => {
    vv.removeEventListener("resize", programar); vv.removeEventListener("scroll", programar);
    document.removeEventListener("focusin", programar); document.removeEventListener("focusout", programar);
    document.removeEventListener("visibilitychange", alVolver);
    window.removeEventListener("orientationchange", programar); window.removeEventListener("resize", programar);
    asentando.forEach(clearTimeout); asentando = [];
  };
  window.addEventListener("pagehide", desactivar);
  window.addEventListener("pageshow", () => { desactivar(); activar(); asentar(); });   // v266: también al volver sin que la página se hubiera descartado
  activar();
}

// ---------- Instrucciones de uso ----------
// Novedades sin ver: el «?» lleva un punto (y un pulso suave) hasta que abres la Ayuda; se recuerda en tu perfil y en el dispositivo
const VERSION_NOV = VERSION_APP.split(" ")[0];
const novedadesVistas = () => [(perfil && perfil.novedades_vistas) || "", leer("novedades-vistas-v1") || ""].includes(VERSION_NOV);
// Versiones con novedades que merece la pena avisar; en las demás (o para quien entra por primera vez) no hay aviso
const AVISAR_NOVEDADES = false;
function pintarAvisoNovedades() {
  // Quien nunca ha visto ninguna versión entra por primera vez: para él todo es nuevo, así que se da por vista
  if (sesion && perfil && !perfil.novedades_vistas && !leer("novedades-vistas-v1")) { marcarNovedadesVistas(); return; }
  const nuevo = AVISAR_NOVEDADES && !!sesion && !novedadesVistas();
  $("ayudaBtn").classList.toggle("nuevo", nuevo);
  $("ayudaBtn").setAttribute("aria-label", nuevo ? "Instrucciones de uso (hay novedades)" : "Instrucciones de uso");
}
function marcarNovedadesVistas() {
  escribir("novedades-vistas-v1", VERSION_NOV);
  if (perfil) { perfil.novedades_vistas = VERSION_NOV; escribir("perfil-v1", perfil); }
  if (sesion) api("/rest/v1/rpc/marcar_novedades", { method: "POST", body: JSON.stringify({ v: VERSION_NOV }) }).catch(() => {});
  pintarAvisoNovedades();
}
function abrirAyuda() {
  $("ayudaAdmin").hidden = !(perfil && perfil.es_admin);
  const habia = $("ayudaBtn").classList.contains("nuevo");
  if (!$("dlgAyuda").open) $("dlgAyuda").showModal();
  if (habia) {
    // Con novedades sin ver, se abre directamente por ellas
    const nov = $("dlgAyuda").querySelector(".novedades");
    if (nov) { nov.open = true; nov.scrollIntoView({ block: "start" }); }
    marcarNovedadesVistas();
  }
}
pintarAvisoNovedades();
$("ayudaBtn").addEventListener("click", abrirAyuda);
// v372 (MEJ-UI-020 L7): acceso «?» a la misma Ayuda desde cualquier pestaña (en PC, en la cabecera; en móvil, flotando sobre la barra inferior).
["ayudaCab", "ayudaFlota"].forEach(id => $(id).addEventListener("click", abrirAyuda));
$("dlgAyuda").querySelectorAll("details").forEach(d => d.addEventListener("toggle", () => { if (d.dataset.ayudaAuto) { delete d.dataset.ayudaAuto; return; } if (d.open) verAlAbrir(d); }));
// v383 (MEJ-UI-020 L7, F-05): buscador de la Ayuda. Filtra los temas que ya existen (título y contenido, sin distinguir mayúsculas ni tildes; todas las palabras escritas);
// abre los que coinciden y oculta los demás. Al vaciar el campo o cerrar la Ayuda, todo vuelve a como estaba antes de buscar. No duplica textos.
(() => {
  const dlg = $("dlgAyuda"), campo = $("ayudaBuscar"), sin = $("ayudaSin");
  const temas = () => [...dlg.querySelectorAll(".d-cuerpo > details")];
  let antes = null;   // qué temas estaban abiertos antes de empezar a buscar
  const poner = (d, abierto) => { if (d.open !== abierto) { d.dataset.ayudaAuto = "1"; d.open = abierto; } };   // sin desplazamientos automáticos al abrir o cerrar desde el buscador
  function restaurar() {
    if (antes) temas().forEach(d => { d.classList.remove("ayuda-fuera"); poner(d, antes.get(d) === true); });
    antes = null;
    sin.hidden = true;
    dlg.classList.remove("buscando");
    dlg.style.minHeight = "";
  }
  function aplicar() {
    const palabras = norm(campo.value).split(/\s+/).filter(Boolean);
    if (!palabras.length) { restaurar(); return; }
    if (!antes) {
      antes = new Map(temas().map(d => [d, d.open]));
      // el diálogo conserva su alto mientras se busca: en el ordenador va centrado y, al encoger, el campo saltaría de sitio
      dlg.style.minHeight = "min(" + Math.round(dlg.getBoundingClientRect().height) + "px, calc(100dvh - 16px))";
    }
    let n = 0;
    temas().forEach(d => {
      const texto = norm(d.textContent), ok = !d.hidden && palabras.every(w => texto.includes(w));
      d.classList.toggle("ayuda-fuera", !ok);
      poner(d, ok);
      if (ok) n++;
    });
    sin.hidden = n > 0;
    dlg.classList.add("buscando");
  }
  campo.addEventListener("input", aplicar);
  campo.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); campo.blur(); } });
  dlg.addEventListener("close", () => { if (campo.value || antes) { campo.value = ""; restaurar(); } });
})();


if (new URLSearchParams(location.hash.slice(1)).has("access_token") || /type=recovery|error_code=/.test(location.hash)) entrarDesdeEnlace();
else if (sesion) {
  mostrarApp(true);
  if (location.hash === "#cambio-clave") { history.replaceState(null, "", location.pathname); abrirClave(true); }
} else $("login").hidden = false;

// Cuando el día está fijado, la zona superior queda limpia de contenido desplazado.
(() => {
  const cubierta = document.createElement("div");
  cubierta.id = "cubiertaDia"; cubierta.hidden = true;
  cubierta.setAttribute("aria-hidden", "true"); document.body.appendChild(cubierta);
  let pendiente = false;
  const actualizar = () => {
    pendiente = false;
    let altura = 0;
    if (matchMedia("(max-width: 760px)").matches && !document.querySelector("dialog[open]")) {
      document.querySelectorAll('#vistaSemana .dia:not(.plegado):not([hidden]) > .dia-cab').forEach(cab => {
        if (!cab.getClientRects().length) return;
        const estilo = getComputedStyle(cab), rect = cab.getBoundingClientRect(), top = parseFloat(estilo.top);
        if (estilo.position === "sticky" && Number.isFinite(top) && top > 0 && rect.top > 0 && rect.top <= top + 1)
          altura = Math.ceil(rect.top);
      });
    }
    const oculta = altura === 0;
    if (cubierta.hidden !== oculta) cubierta.hidden = oculta;
    if (!oculta && cubierta.style.height !== altura + "px") cubierta.style.height = altura + "px";
  };
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } };
  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", pedir);
  document.addEventListener("click", pedir, true);
  document.addEventListener("toggle", pedir, true);
  document.addEventListener("close", pedir, true);
  const app = document.getElementById("app");
  if (app) new MutationObserver(pedir).observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "open"] });
  actualizar();
})();

// Aviso en la propia app cuando hay una versión publicada más nueva que la que se está usando
async function comprobarVersionNueva() {
  if (BETA) return; // La beta no muestra el aviso emergente de actualización.
  try {
    const txt = await (await fetch("sw.js?v=" + Date.now(), { cache: "no-store" })).text();
    const nueva = +((txt.match(/"v(\d+)"/) || [])[1] || 0), actual = +VERSION_APP.split(" ")[0].slice(1);
    if (!(nueva > actual) || document.getElementById("avisoVersion")) return;
    const a = document.createElement("div");
    a.id = "avisoVersion"; a.className = "aviso-version"; a.setAttribute("role", "status");
    a.innerHTML = '<span>⚠ Hay una versión nueva. Reinicia el navegador o cierra y abre la aplicación.</span><button type="button" class="anadir">Actualizar ahora</button>';
    a.querySelector("button").addEventListener("click", () => location.reload());
    document.body.appendChild(a);
  } catch {}
}
setTimeout(comprobarVersionNueva, 8000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(comprobarVersionNueva, 3000); });
setInterval(comprobarVersionNueva, 30 * 60e3);
// Versión nueva: en el navegador (y en la app) se busca al volver a la pestaña; cuando la nueva toma el control,
// la página se recarga sola una vez (si no estás escribiendo), para que la web y la app vayan siempre igual
if ("serviceWorker" in navigator) {
  const habiaControl = !!navigator.serviceWorker.controller;
  let recargando = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!habiaControl || recargando) return;
    const recargar = () => { if (recargando) return; recargando = true; location.reload(); };
    if (escribiendoSerie() || document.querySelector("dialog[open]")) document.addEventListener("visibilitychange", () => { if (document.hidden) recargar(); }, { once: true });
    else recargar();
  });
  navigator.serviceWorker.register("sw.js").then(reg => {
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
    setInterval(() => reg.update().catch(() => {}), 30 * 60e3);
  }).catch(() => {});
}
