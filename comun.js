/* Generador de QR sin dependencias (modo byte UTF-8, corrección M) */
const QR = (() => {
  const ECC = [-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28];
  const BLK = [-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49];
  const rawMods = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const dataCw = v => Math.floor(rawMods(v) / 8) - ECC[v] * BLK[v];
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; };
  const rsDiv = d => { const r = new Array(d).fill(0); r[d - 1] = 1; let root = 1; for (let i = 0; i < d; i++) { for (let j = 0; j < d; j++) { r[j] = mul(r[j], root); if (j + 1 < d) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; };
  const rsRem = (data, div) => { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= mul(c, f)); } return r; };
  const bit = (x, i) => ((x >>> i) & 1) !== 0;

  function make(text) {
    const bytes = Array.from((typeof TextEncoder !== "undefined" ? new TextEncoder().encode(text) : unescape(encodeURIComponent(text)).split("").map(ch => ch.charCodeAt(0))));
    let ver = 1;
    for (; ver <= 40; ver++) { const cc = ver <= 9 ? 8 : 16; if (4 + cc + bytes.length * 8 <= dataCw(ver) * 8) break; }
    if (ver > 40) throw new Error("texto demasiado largo");
    const bb = []; const app = (val, len) => { for (let i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1); };
    app(4, 4); app(bytes.length, ver <= 9 ? 8 : 16); bytes.forEach(b => app(b, 8));
    const cap = dataCw(ver) * 8;
    app(0, Math.min(4, cap - bb.length)); app(0, (8 - bb.length % 8) % 8);
    for (let p = 0xEC; bb.length < cap; p ^= 0xEC ^ 0x11) app(p, 8);
    const data = []; for (let i = 0; i < bb.length; i += 8) { let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bb[i + j]; data.push(v); }
    // ECC + intercalado
    const nb = BLK[ver], el = ECC[ver], raw = Math.floor(rawMods(ver) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
    const div = rsDiv(el), blocks = []; let k = 0;
    for (let i = 0; i < nb; i++) { const len = shortLen - el + (i < nShort ? 0 : 1); const d = data.slice(k, k + len); k += len; const e = rsRem(d, div); if (i < nShort) d.push(0); blocks.push(d.concat(e)); }
    const cw = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - el || j >= nShort) cw.push(b[i]); });
    // matriz
    const size = ver * 4 + 17, m = [], fn = [];
    for (let y = 0; y < size; y++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    const set = (x, y, d) => { m[y][x] = d; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < size && yy >= 0 && yy < size) set(xx, yy, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    let al = [];
    if (ver > 1) { const n = Math.floor(ver / 7) + 2, step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2; al = [6]; for (let p = size - 7; al.length < n; p -= step) al.splice(1, 0, p); }
    al.forEach((a, i) => al.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = mask => {
      const d = (0 << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) set(8, i, bit(b, i));
      set(8, 7, bit(b, 6)); set(8, 8, bit(b, 7)); set(7, 8, bit(b, 8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(b, i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(b, i));
      set(8, size - 8, true);
    };
    format(0);
    if (ver >= 7) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = (ver << 12) | r; for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, bit(b, i)); set(c, a, bit(b, i)); } }
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
        if (!fn[y][x] && i < cw.length * 8) { m[y][x] = bit(cw[i >>> 3], 7 - (i & 7)); i++; }
      }
    }
    const mask = 2;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && x % 3 === 0) m[y][x] = !m[y][x];
    format(mask);
    return m;
  }
  return { make };
})();

/* Funciones compartidas por index.html y entrada.html */
"use strict";
// No permitir que el sitio se muestre dentro de otra página (clickjacking)
if (window.top !== window.self) { document.documentElement.hidden = true; try { window.top.location = window.self.location.href; } catch (e) {} }
const CONFIG = window.JTY;
const $ = id => document.getElementById(id);
const DEMO = !CONFIG.API_URL;
const KEY_ULTIMA = "jty-ultima-entrada";   // código de la última entrada generada en este teléfono
const KEY_DEMO = "jty-demo-entradas";      // solo modo de prueba

function store(k, v){
  try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); }
  catch (e) { return null; }
}
function textoFecha(){ return CONFIG.FECHA_TEXTO + " · " + CONFIG.HORA_TEXTO + " · " + CONFIG.LUGAR; }
function codigoValido(c){ return /^JTY-[A-Z2-9]{6}$/.test(c || ""); }

function codigoAzar(){
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = new Uint32Array(6);
  crypto.getRandomValues(r);
  return "JTY-" + Array.from(r, x => a[x % a.length]).join("");
}

/* --- Llamadas al servidor (o simulación en modo de prueba) --- */
async function pedir(url, opciones){
  const ctl = new AbortController(), reloj = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(url, Object.assign({redirect: "follow", credentials: "omit", referrerPolicy: "no-referrer", signal: ctl.signal}, opciones));
    const d = await r.json();
    if (!d || typeof d !== "object") throw new Error("respuesta");
    return d;
  } finally { clearTimeout(reloj); }
}
async function apiCupo(){
  if (DEMO) return {ok: true, restantes: CONFIG.CUPO - Object.keys(store(KEY_DEMO) || {}).length};
  return pedir(CONFIG.API_URL + "?t=" + Date.now());
}
async function apiEntrada(codigo){
  if (DEMO) { const e = (store(KEY_DEMO) || {})[codigo]; return e ? {ok: true, entrada: e} : {ok: false, error: "no_existe"}; }
  return pedir(CONFIG.API_URL + "?codigo=" + encodeURIComponent(codigo) + "&t=" + Date.now());
}
async function apiRegistrar(apodo, edad, extra){
  if (DEMO) {
    const todas = store(KEY_DEMO) || {}, n = Object.keys(todas).length + 1;
    if (n > CONFIG.CUPO) return {ok: false, error: "lleno"};
    const e = {folio: n, fila: n + 1, codigo: codigoAzar(), apodo, edad, fecha: new Date().toLocaleString("es-MX")};
    todas[e.codigo] = e; store(KEY_DEMO, todas);
    return {ok: true, entrada: e, restantes: CONFIG.CUPO - n};
  }
  // text/plain evita la verificación previa (preflight) que Apps Script no responde
  return pedir(CONFIG.API_URL, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(Object.assign({apodo, edad}, extra))});
}

if (DEMO) document.addEventListener("DOMContentLoaded", () => {
  const d = document.createElement("div"); d.className = "demo";
  d.textContent = "MODO DE PRUEBA · los registros no se guardan";
  document.querySelector(".boleto").prepend(d);
});
