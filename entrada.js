"use strict";
const params = new URLSearchParams(location.search);
const guardada = ultimaEntrada();
const codigo = (params.get("c") || (guardada && guardada.c) || "").toUpperCase();
const llave = (params.get("k") || (guardada && guardada.c === codigo && guardada.k) || "").toUpperCase();
const enlace = location.origin + location.pathname + "?c=" + encodeURIComponent(codigo) + "&k=" + encodeURIComponent(llave);   // lo que lleva el QR
let entrada = null;

function mostrar(v){ ["vCarga", "vTicket", "vNo"].forEach(id => $(id).classList.toggle("oculto", id !== v)); }
function noHay(texto){ if (texto) $("noTexto").textContent = texto; mostrar("vNo"); }

function fechasCal(){
  const ini = new Date(CONFIG.INICIO), fin = new Date(ini.getTime() + CONFIG.DURACION_HORAS * 3600e3);
  const f = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return {ini: f(ini), fin: f(fin), ahora: f(new Date())};
}
function dibujarQR(g, texto, x, y, lado){
  const m = QR.make(texto), n = m.length, celda = lado / n;
  g.fillStyle = "#111";
  m.forEach((fila, r) => fila.forEach((on, c) => { if (on) g.fillRect(x + c * celda, y + r * celda, Math.ceil(celda), Math.ceil(celda)); }));
}
function pintar(e, verificada){
  entrada = e;
  $("tCodigo").textContent = e.codigo; $("tApodo").textContent = e.apodo;
  $("tEdad").textContent = e.edad + " años"; $("tFecha").textContent = textoFecha();
  $("tEstado").textContent = verificada ? "✓ ENTRADA VÁLIDA · FOLIO " + String(e.folio).padStart(3, "0") : "";
  const dl = $("tFilaDatos"); dl.textContent = "";
  if (verificada) {
    [["Fila", e.fila], ["Folio", String(e.folio).padStart(3, "0")], ["Código", e.codigo], ["Nombre", e.apodo], ["Edad", e.edad + " años"], ["Registrado", e.fecha]]
      .forEach(([k, v]) => { if (v === undefined || v === null || v === "") return;
        const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); });
  }
  $("tFila").classList.toggle("oculto", !dl.childElementCount);
  const n = QR.make(enlace).length, esc = 8, q = 4, tam = (n + q * 2) * esc;
  const c = document.createElement("canvas"); c.width = c.height = tam;
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, tam, tam);
  dibujarQR(g, enlace, q * esc, q * esc, n * esc);
  const img = new Image(); img.alt = "Código QR de tu entrada"; img.src = c.toDataURL("image/png");
  img.style.cssText = "display:block;width:100%;height:100%;image-rendering:pixelated";
  $("tQR").textContent = ""; $("tQR").appendChild(img);
  const k = fechasCal();
  $("calGoogle").href = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(CONFIG.TITULO)
    + "&dates=" + k.ini + "/" + k.fin + "&location=" + encodeURIComponent(CONFIG.LUGAR) + "&details=" + encodeURIComponent("Pase " + e.codigo + "\n" + enlace);
  mostrar("vTicket");
}
function confeti(){
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const col = ["#1B432A", "#B92728", "#FFFFFF", "#E0B33A", "#2E7A4F"];
  for (let i = 0; i < 70; i++){
    const e = document.createElement("i"); e.className = "confeti"; e.style.left = Math.random() * 100 + "vw";
    e.style.background = col[i % 5]; e.style.animationDuration = (1.8 + Math.random() * 1.8) + "s"; e.style.animationDelay = Math.random() * .4 + "s";
    document.body.appendChild(e); setTimeout(() => e.remove(), 4200);
  }
}
function bajar(blob, nombre){
  const a = document.createElement("a"); a.download = nombre; a.href = URL.createObjectURL(blob);
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

$("descargar").addEventListener("click", async () => {
  if (!entrada) return;
  try { await document.fonts.ready; } catch (e) {}
  const W = 900, H = 1180, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  g.fillStyle = "#1B432A"; g.fillRect(0, 0, W, H);
  rr(40, 40, W - 80, H - 80, 48); g.fillStyle = "#FFFFFF"; g.fill();
  rr(62, 62, W - 124, H - 124, 34); g.strokeStyle = "#E0B33A"; g.lineWidth = 5; g.stroke();
  const logo = $("logo"), lw = 200, lh = lw * (logo.naturalHeight / logo.naturalWidth || 1.3);
  try { g.drawImage(logo, (W - lw) / 2, 95, lw, lh); } catch (e) {}
  g.textAlign = "center"; let y = 95 + lh + 60;
  g.fillStyle = "#B92728"; g.font = "800 34px Inter, sans-serif"; g.fillText("ENTRADA · ISAAC FONSECA", W / 2, y);
  y += 60; g.font = "800 22px Inter, sans-serif"; g.fillText("CÓDIGO DE PASE", W / 2, y);
  y += 78; g.fillStyle = "#1B432A"; g.font = "900 76px Inter, sans-serif"; g.fillText(entrada.codigo, W / 2, y, W - 180);
  y += 78; g.font = "800 52px Inter, sans-serif"; g.fillText(entrada.apodo, W / 2, y, W - 200);
  y += 48; g.fillStyle = "#3A5A46"; g.font = "400 30px Inter, sans-serif"; g.fillText(entrada.edad + " años · " + textoFecha(), W / 2, y, W - 160);
  const q = 280, qx = (W - q) / 2, qy = y + 44;
  rr(qx - 22, qy - 22, q + 44, q + 44, 22); g.strokeStyle = "#1B432A"; g.lineWidth = 4; g.stroke();
  dibujarQR(g, enlace, qx, qy, q);
  c.toBlob(b => bajar(b, "entrada-isaac-fonseca-" + entrada.codigo + ".png"), "image/png");
});

$("calIcs").addEventListener("click", () => {
  if (!entrada) return;
  const k = fechasCal();
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Juventud Taurina Yucateca//ES", "BEGIN:VEVENT",
    "UID:" + entrada.codigo + "@juventudtaurinayucateca", "DTSTAMP:" + k.ahora, "DTSTART:" + k.ini, "DTEND:" + k.fin,
    "SUMMARY:" + CONFIG.TITULO, "LOCATION:" + CONFIG.LUGAR, "DESCRIPTION:Pase " + entrada.codigo, "URL:" + enlace,
    "BEGIN:VALARM", "TRIGGER:-PT3H", "ACTION:DISPLAY", "DESCRIPTION:Hoy es tu clase con Isaac Fonseca", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  bajar(new Blob([ics], {type: "text/calendar;charset=utf-8"}), "clase-isaac-fonseca.ics");
});

(async () => {
  if (!codigo) return noHay("Todavía no tienes una entrada en este teléfono.");
  if (!codigoValido(codigo) || !llaveValida(llave)) return noHay("El enlace de esta entrada no es válido o está incompleto. Escanea de nuevo el QR.");
  try {
    const d = await apiEntrada(codigo, llave);
    if (!d.ok) return noHay();
    pintar(d.entrada, true);
    if (params.get("nueva")) { confeti(); history.replaceState(null, "", enlaceEntrada(codigo, llave)); }
  } catch (e) {
    noHay("No pudimos comprobar tu entrada. Revisa tu conexión y vuelve a abrir este enlace.");
  }
})();
