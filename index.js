"use strict";
$("iFecha").textContent = CONFIG.FECHA_TEXTO.replace(" de ", " ").replace("diciembre", "Dic");
$("iHora").textContent = CONFIG.HORA_TEXTO; $("iLugar").textContent = CONFIG.LUGAR;

const ultima = ultimaEntrada();
if (ultima) ["verMia", "verMia2"].forEach(id => { $(id).href = enlaceEntrada(ultima.c, ultima.k); $(id).classList.remove("oculto"); });

const espera = ms => new Promise(r => setTimeout(r, ms));
let ficha = null;   // pase de un solo uso que entrega el servidor al cargar la página
function lleno(){ $("vForm").classList.add("oculto"); $("vLleno").classList.remove("oculto"); }
async function pedirFicha(){
  const d = await apiCupo();
  if (d && d.ok) { if (d.restantes <= 0) lleno(); if (d.ficha) ficha = {ficha: d.ficha, firma: d.firma, t: Date.now()}; }
  return d;
}
pedirFicha().catch(() => {});

$("edad").addEventListener("input", () => {
  const v = parseInt($("edad").value, 10);
  $("avisoMenor").style.display = v > 0 && v < 18 ? "block" : "none";
});

$("form").addEventListener("submit", async ev => {
  ev.preventDefault();
  const apodo = $("apodo").value.trim().replace(/\s+/g, " "), edad = parseInt($("edad").value, 10);
  $("error").textContent = "";
  if (apodo.length < 2){ $("error").textContent = "Escribe tu nombre o apodo."; $("apodo").focus(); return; }
  if (!(edad >= 5 && edad <= 99)){ $("error").textContent = "Escribe una edad válida."; $("edad").focus(); return; }
  const b = $("enviar"); b.disabled = true; b.textContent = "Generando tu entrada…";
  try {
    let d = null;
    for (let intento = 0; intento < 4; intento++) {
      if (!ficha) await pedirFicha();
      const faltan = ficha ? 3500 - (Date.now() - ficha.t) : 0;
      if (faltan > 0) await espera(faltan);
      d = await apiRegistrar(apodo, edad, {sitio: $("sitio").value, ficha: ficha && ficha.ficha, firma: ficha && ficha.firma, dispositivo: dispositivo()});
      if (d.ok || !["ocupado", "ficha"].includes(d.error)) break;
      if (d.error === "ficha") ficha = null;                       // caducó o ya se usó: se pide otra
      else { b.textContent = "Hay fila, reintentando…"; await espera(4000 * (intento + 1)); }
    }
    if (d.ok) { guardarUltima(d.entrada.codigo, d.entrada.llave); location.href = enlaceEntrada(d.entrada.codigo, d.entrada.llave) + "&nueva=1"; return; }
    if (d.error === "lleno") lleno();
    else if (d.error === "datos") $("error").textContent = "Revisa tu nombre y tu edad.";
    else if (d.error === "dispositivo") $("error").textContent = "Ya se generaron varias entradas desde este teléfono. Si necesitas más, pide apoyo a la organización.";
    else if (d.error === "ocupado" || d.error === "ficha") $("error").textContent = "Hay muchos registros en este momento. Espera un minuto e inténtalo de nuevo.";
    else throw new Error(d.error);
  } catch (e) {
    $("error").textContent = "No se pudo generar tu entrada. Revisa tu conexión e inténtalo de nuevo.";
  }
  b.disabled = false; b.textContent = "Generar mi entrada gratis";
});
