"use strict";
$("iFecha").textContent = CONFIG.FECHA_TEXTO.replace(" de ", " ").replace("diciembre", "Dic");
$("iHora").textContent = CONFIG.HORA_TEXTO; $("iLugar").textContent = CONFIG.LUGAR;

const CARGA = Date.now();
const ultima = store(KEY_ULTIMA);
if (codigoValido(ultima)) ["verMia", "verMia2"].forEach(id => { $(id).href = "entrada.html?c=" + ultima; $(id).classList.remove("oculto"); });

function lleno(){ $("vForm").classList.add("oculto"); $("vLleno").classList.remove("oculto"); }
apiCupo().then(d => { if (d && d.ok && d.restantes <= 0) lleno(); }).catch(() => {});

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
    const d = await apiRegistrar(apodo, edad, {sitio: $("sitio").value, ms: Date.now() - CARGA});
    if (d.ok) { store(KEY_ULTIMA, d.entrada.codigo); location.href = "entrada.html?c=" + encodeURIComponent(d.entrada.codigo) + "&nueva=1"; return; }
    if (d.error === "lleno") lleno();
    else if (d.error === "datos") $("error").textContent = "Revisa tu nombre y tu edad.";
    else if (d.error === "ocupado" || d.error === "rapido") $("error").textContent = "Hay muchos registros en este momento. Espera unos segundos e inténtalo de nuevo.";
    else throw new Error(d.error);
  } catch (e) {
    $("error").textContent = "No se pudo generar tu entrada. Revisa tu conexión e inténtalo de nuevo.";
  }
  b.disabled = false; b.textContent = "Generar mi entrada gratis";
});
