// Krach-Messer: hoert zu, zeigt eine Zahl, nimmt nichts auf
import { el, t, store, save, num, calm, asset, shareIt, toast } from './common.js';
const REIHEN = 6, SPALTEN = 14;
class Ohr {
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('kein Mikrofon'), { name: 'NotFoundError' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    this.ctx = new (window.AudioContext || window.webkitAudioContext)(); await this.ctx.resume(); const s = this.ctx.createMediaStreamSource(this.stream), hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 600; this.an = this.ctx.createAnalyser(); this.an.fftSize = 2048; s.connect(hp).connect(this.an); this.buf = new Float32Array(2048);
  }
  /* Spielwert 20 bis 120, angelehnt an Dezibel, nicht geeicht */
  read() { this.an.getFloatTimeDomainData(this.buf); let s = 0; for (const v of this.buf) s += v * v; const db = 20 * Math.log10(Math.sqrt(s / this.buf.length) + 1e-6); return Math.max(20, Math.min(120, 119 + db * 1.3)); }
  stop() { this.stream?.getTracks().forEach(x => x.stop()); this.ctx?.close(); this.stream = this.ctx = null; }
}
export const stufe = n => n < 58 ? 0 : n < 76 ? 1 : n < 96 ? 2 : 3;
export function krach(root, { duel = false } = {}) {
  let ohr = null, raf = 0, now = 20, top = 0, bite = 0, still = 0, cells = [];
  const zahl = el('output', { class: 'kr-zahl', 'aria-live': 'off' }, '0'), wort = el('p', { class: 'kr-wort', 'aria-live': 'polite' }), svgNS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${SPALTEN * 10 + 5} ${REIHEN * 9 + 5}`); svg.setAttribute('class', 'kr-gitter'); svg.setAttribute('aria-hidden', 'true');
  for (let c = 0; c < SPALTEN; c++) for (let r = 0; r < REIHEN; r++) { const p = document.createElementNS(svgNS, 'path'), x = c * 10 + (r % 2 ? 7.5 : 2.5) + 2.5, y = r * 9 + 7; p.setAttribute('d', `M${x} ${y - 4.6}L${x + 4.1} ${y}L${x} ${y + 4.6}L${x - 4.1} ${y}Z`); svg.append(p); const mid = Math.abs(c - (SPALTEN - 1) / 2) / (SPALTEN / 2); cells.push({ p, at: (REIHEN - 1 - r) / REIHEN * .62 + mid * .38 + ((c * 7 + r * 13) % 5) * .012, on: false }); }
  const mic = el('button', { class: 'knopf kr-mic', onclick: () => ohr ? stop() : start() }), teilen = el('button', { class: 'knopf leise', hidden: true, onclick: () => share() }), note = el('p', { class: 'kr-note' }), best = el('p', { class: 'kr-best' });
  const name = el('input', { type: 'text', maxlength: 14, autocomplete: 'off', class: 'kr-name' }), saveB = el('button', { class: 'knopf', type: 'submit' }), list = el('ol', { class: 'kr-liste' }), leeren = el('button', { class: 'textknopf', type: 'button', onclick: () => { store.duel = []; save(); duelle(); } });
  const lab = el('span'), dh = el('h2'), dp = el('p'), form = el('form', { class: 'kr-form', onsubmit: e => { e.preventDefault(); const n = name.value.trim(); if (!n) { name.focus(); return; } if (top <= 20) { toast(t('mic_wait')); return; } store.duel.push({ n, v: Math.round(top) }); store.duel.sort((a, b) => b.v - a.v); store.duel = store.duel.slice(0, 8); save(); name.value = ''; reset(); duelle(); toast(t('saved')); } }, el('label', {}, lab, name), saveB);
  const box = duel ? el('section', { class: 'kr-duell' }, dh, dp, form, list, leeren) : null;
  root.replaceChildren(el('div', { class: 'kr-mess' }, svg, el('div', { class: 'kr-werte' }, zahl, wort), el('div', { class: 'kr-tasten' }, mic, teilen), best, note), ...(box ? [box] : []));
  const paint = v => { const f = (v - 34) / 80; for (const c of cells) { const on = c.at < f; if (on !== c.on) { c.on = on; c.p.classList.toggle('an', on); } } const s = Math.max(0, Math.min(1, (v - 30) / 80)); zahl.style.fontVariationSettings = `"wght" ${Math.round(500 + s * 400)}, "SHRP" ${Math.round(s * 100)}`; root.style.setProperty('--laut', s.toFixed(3)); };
  function loop() { if (!ohr) return; const v = ohr.read(); now = v > now ? v : now + (v - now) * .12; if (v > top) { top = v; bite = 1; still = 0; } else if (bite) still++; zahl.textContent = num(Math.round(bite ? top : now)); paint(now); if (bite && still > 45) { bite = 0; fertig(); } raf = requestAnimationFrame(loop); }
  function fertig() { if (top < 58) return; wort.textContent = t('lv')[stufe(top)]; teilen.hidden = false; if (top > store.best) { store.best = Math.round(top); save(); } bestT(); }
  const reset = () => { top = 0; bite = 0; };
  async function start() { mic.disabled = true; const o = new Ohr(); try { await o.start(); ohr = o; reset(); wort.textContent = t('mic_wait'); loop(); } catch (e) { o.stop(); wort.textContent = t(e?.name === 'NotFoundError' ? 'mic_none' : 'mic_no'); } mic.disabled = false; texte(); }
  function stop() { cancelAnimationFrame(raf); ohr?.stop(); ohr = null; if (top > 20) { zahl.textContent = num(Math.round(top)); fertig(); } paint(20); texte(); }
  const bestT = () => { best.textContent = store.best ? `${t('best')}: ${num(store.best)}` : ''; };
  const duelle = () => { if (!duel) return; list.replaceChildren(...(store.duel.length ? store.duel.map(d => el('li', {}, el('span', {}, d.n), el('b', {}, num(d.v)))) : [el('li', { class: 'leer' }, t('nobody'))])); leeren.hidden = !store.duel.length; };
  function texte() { mic.textContent = t(ohr ? 'mic_off' : 'mic_on'); mic.setAttribute('aria-pressed', String(!!ohr)); teilen.textContent = t('share'); note.textContent = t('mic_note'); bestT(); if (duel) { dh.textContent = t('duel'); dp.textContent = t('duel_p'); lab.textContent = t('name'); saveB.textContent = t('save'); leeren.textContent = t('clear'); duelle(); } }
  async function share() { const n = num(Math.round(top || store.best)), c = await karte(n), f = await new Promise(r => c.toBlob(b => r(b && new File([b], 'krc-biss.png', { type: 'image/png' })), 'image/png')); shareIt({ title: 'KRC!', text: t('share_t', { n }), url: new URL(asset('../app/#krach')).href, file: f }); }
  addEventListener('krc:lang', texte); document.addEventListener('visibilitychange', () => { if (document.hidden && ohr) stop(); }); paint(20); texte();
  return { stop, demo(v) { top = v; bite = 0; zahl.textContent = num(v); paint(v); wort.textContent = t('lv')[stufe(v)]; teilen.hidden = false; } };
}
/* Bild zum Teilen, 1080 x 1350 */
export async function karte(n) {
  await document.fonts.load('900 200px KRC'); const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d'); g.fillStyle = '#D42A1C'; g.fillRect(0, 0, W, H); g.strokeStyle = '#B92013'; g.lineWidth = 26; for (let x = -H; x < W + H; x += 190) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.moveTo(x + H, 0); g.lineTo(x, H); g.stroke(); }
  g.textAlign = 'center'; g.fillStyle = '#FFF4E4'; g.font = `900 ${n.length > 2 ? 520 : 640}px KRC`; g.textBaseline = 'middle'; g.fillText(n, W / 2, 610); g.font = '700 58px KRC'; g.fillText(t('lv')[stufe(+n)], W / 2, 960);
  const im = new Image(); im.src = asset(`img/${document.documentElement.lang === 'mk' ? 'krc-mk-hell' : 'krc-hell'}.svg`); try { await im.decode(); const w = 330, h = w * im.naturalHeight / im.naturalWidth; g.drawImage(im, W / 2 - w / 2, 1090, w, h); } catch { /* Logo fehlt: Karte geht trotzdem */ } return c;
}
