// Gemeinsames fuer Webseite und App: Sprache, Speicher, Menue, Preise, Klang, kleine Helfer
import { T, LANGS } from './i18n.js';
export { LANGS };
const A = new URL('../', import.meta.url).href;
export const asset = p => A + p;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
/* Element bauen: el('button', {class:'x', onclick:fn}, 'Text', kind) */
export function el(tag, at = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(at)) { if (v === false || v == null) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') for (const [a, b] of Object.entries(v)) n.style.setProperty(a, b); else n.setAttribute(k, v === true ? '' : v); }
  n.append(...kids.flat().filter(x => x != null && x !== false)); return n;
}

/* ---------- Speicher: bleibt auf dem Geraet ---------- */
const KEY = 'krc-v1', leer = () => ({ lang: null, cart: [], stamps: 0, orders: [], duel: [], best: 0, sound: true });
const lies = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const store = Object.assign(leer(), lies());
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* privater Modus: dann nur bis zum Schliessen */ } };
export const wipe = () => { const l = store.lang; Object.assign(store, leer(), { lang: l }); save(); };
addEventListener('storage', e => { if (e.key === KEY) { Object.assign(store, leer(), lies()); dispatchEvent(new Event('krc:store')); } });

/* ---------- Sprache ---------- */
const wunsch = () => { const q = new URLSearchParams(location.search).get('lang'); if (q in T) return q; if (store.lang in T) return store.lang; for (const l of navigator.languages || [navigator.language]) { const k = (l || '').slice(0, 2).toLowerCase(); if (k in T) return k; } return 'en'; };
export let lang = wunsch();
export const t = (k, v) => { let s = T[lang][k] ?? T.de[k] ?? k; if (v && typeof s === 'string') for (const [a, b] of Object.entries(v)) s = s.replaceAll(`{${a}}`, b); return s; };
// Nicht jeder Browser kennt mk und sq. Dann eine Sprache mit gleicher Schreibweise der Zahlen nehmen, Datum nur mit Ziffern
const ORT = { de: ['de-CH'], en: ['en-GB'], mk: ['mk-MK', 'de-DE'], sq: ['sq-AL', 'fr-FR'] }, ort = () => ORT[lang].find(l => Intl.NumberFormat.supportedLocalesOf(l).length) || 'en-GB';
export const num = n => new Intl.NumberFormat(ort()).format(n);
export const datum = d => { const l = ort(), eigen = l.startsWith(lang); return new Intl.DateTimeFormat(eigen ? l : 'de-DE', { day: 'numeric', month: eigen ? 'short' : 'numeric', hour: '2-digit', minute: '2-digit' }).format(d); };
export const money = n => `${num(n)} ${lang === 'mk' ? 'ден.' : 'den'}`;
export function setLang(l) { if (!(l in T)) return; lang = l; store.lang = l; save(); translate(); dispatchEvent(new Event('krc:lang')); }
export function translate(root = document) {
  document.documentElement.lang = lang;
  for (const n of $$('[data-t]', root)) { const [k, i] = n.dataset.t.split('.'); const s = t(k); n.textContent = i === undefined ? s : s[i]; }
  for (const n of $$('[data-ta]', root)) for (const p of n.dataset.ta.split(';')) { const [a, k] = p.split(':'); n.setAttribute(a, t(k)); }
}
export function langSelect() { const s = el('select', { class: 'sprache', 'data-ta': 'aria-label:lang', 'aria-label': t('lang'), onchange: e => setLang(e.target.value) }, Object.entries(LANGS).map(([k, n]) => el('option', { value: k, lang: k }, n))); const b = el('b', { 'aria-hidden': 'true' }), neu = () => { s.value = lang; b.textContent = { de: 'DE', en: 'EN', mk: 'МК', sq: 'SQ' }[lang]; }; neu(); addEventListener('krc:lang', neu); return el('span', { class: 'sprachwahl' }, b, s); }

/* ---------- Menue und Preise ---------- */
export let M = null;
export async function loadMenu() { if (!M) M = await (await fetch(asset('data/menu.json'))).json(); return M; }
export const item = id => M.items.find(i => i.id === id);
export const opt = (g, id) => M.options[g].find(o => o.id === id);
export const nameOf = it => lang === 'mk' ? it.mk : it.name;
export const leerCfg = () => ({ crust: 'natur', fill: 'kebapi', sauce: ['ajvar'], fresh: ['zwiebel', 'kraut'], extra: [], side: null });
export const cfgOf = it => ({ ...structuredClone(it.builder), side: null });
export const cfgPrice = c => (opt('fill', c.fill)?.p || 0) + (opt('crust', c.crust)?.p || 0) + c.extra.reduce((s, x) => s + opt('extra', x).p, 0) + Math.max(0, c.sauce.length - M.maxSauce) * M.sauceExtra;
/* Position im Korb: {id, n, cfg|null, side|null, combo}. id 'own' = selbst gebaut, 'side:x' = Beilage einzeln */
export function linePrice(l) {
  let p; if (l.id === 'own') p = cfgPrice(l.cfg); else if (l.id.startsWith('side:')) p = opt('side', l.id.slice(5)).p; else { const it = item(l.id); p = it.price + (l.cfg ? cfgPrice(l.cfg) - cfgPrice(it.builder) : 0); }
  if (l.side) p += opt('side', l.side).p; if (l.combo) p += M.combo; return p;
}
export const total = () => store.cart.reduce((s, l) => s + linePrice(l) * l.n, 0);
export const count = () => store.cart.reduce((s, l) => s + l.n, 0);
export const lineName = l => l.id === 'own' ? t('own') : l.id.startsWith('side:') ? opt('side', l.id.slice(5))[lang].split(':')[0] : nameOf(item(l.id));
export const cfgText = c => [opt('fill', c.fill)?.[lang], c.crust !== 'natur' && opt('crust', c.crust)[lang], ...c.sauce.map(x => opt('sauce', x)[lang]), ...c.fresh.map(x => opt('fresh', x)[lang]), ...c.extra.map(x => opt('extra', x)[lang])].filter(Boolean).join(', ');
const same = (a, b) => a.id === b.id && a.side === b.side && !!a.combo === !!b.combo && JSON.stringify(a.cfg) === JSON.stringify(b.cfg);
export function addLine(l) { l = { n: 1, cfg: null, side: null, combo: false, ...l }; const x = store.cart.find(q => same(q, l)); if (x) x.n += l.n; else store.cart.push(l); save(); dispatchEvent(new Event('krc:cart')); }
const REIHE = ['gluten', 'milk', 'egg', 'fish', 'nuts', 'sesame', 'mustard'];
export function allergens(l) {
  const s = new Set(); const c = l.cfg; if (c) { for (const g of ['crust', 'fill']) opt(g, c[g])?.al.forEach(a => s.add(a)); for (const g of ['sauce', 'extra']) c[g].forEach(x => opt(g, x).al.forEach(a => s.add(a))); } else if (l.id.startsWith('side:')) opt('side', l.id.slice(5)).al.forEach(a => s.add(a)); else item(l.id)?.al.forEach(a => s.add(a));
  if (l.side) opt('side', l.side).al.forEach(a => s.add(a)); if (l.combo) s.add('milk'); return REIHE.filter(a => s.has(a));
}
export const allergenText = l => { const a = allergens(l); return a.length ? `${t('contains')}: ${a.map(x => t('al')[x]).join(', ')}` : `${t('contains')}: ${t('al_none')}`; };
/* rein pflanzlich / vegetarisch einer Zusammenstellung */
export function diet(c) { const o = [opt('fill', c.fill), ...c.sauce.map(x => opt('sauce', x)), ...c.extra.filter(x => x !== 'doppelt').map(x => opt('extra', x))]; if (o.every(x => x.vegan) && c.crust !== 'kaese') return 'vegan'; return o.every(x => x.vegan || x.veg) ? 'veg' : null; }

/* ---------- Bilder ---------- */
export const cut = (n, w = 720) => asset(`img/cut/${n}-${w}.webp`);
export const pic = (n, alt = '', at = {}) => el('img', { src: cut(n), srcset: `${cut(n, 420)} 420w, ${cut(n, 720)} 720w, ${cut(n, 1200)} 1200w`, sizes: '50vw', alt, loading: 'lazy', decoding: 'async', draggable: 'false', width: 1200, height: 900, ...at });

/* ---------- Das Krachen: synthetisch, keine Aufnahme ---------- */
let ac; const noise = {};
export function crunch(k = 1) {
  if (!store.sound) return; try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const sr = ac.sampleRate, key = k >= 1 ? 'gross' : 'klein';
    if (!noise[key]) { const D = k >= 1 ? .62 : .24, b = ac.createBuffer(1, sr * D, sr), d = b.getChannelData(0), N = k >= 1 ? 120 : 34; for (let i = 0; i < N; i++) { const s = Math.floor(Math.pow(Math.random(), 2.1) * D * .9 * sr), tau = (.0008 + Math.random() * .006) * sr, a = (.25 + Math.random() * .75) * Math.exp(-s / sr / (D * .42)); for (let j = 0; j < tau * 6 && s + j < d.length; j++) d[s + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / tau); } noise[key] = b; }
    const now = ac.currentTime, src = ac.createBufferSource(), hp = ac.createBiquadFilter(), pk = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = noise[key]; src.playbackRate.value = .9 + Math.random() * .25; hp.type = 'highpass'; hp.frequency.value = 420; pk.type = 'peaking'; pk.frequency.value = 3200; pk.gain.value = 9; pk.Q.value = .8; g.gain.value = .34 * Math.min(1, .55 + k * .45); src.connect(hp).connect(pk).connect(g).connect(ac.destination); src.start(now);
    const o = ac.createOscillator(), og = ac.createGain(); o.frequency.setValueAtTime(170, now); o.frequency.exponentialRampToValueAtTime(48, now + .12); og.gain.setValueAtTime(.30 * k, now); og.gain.exponentialRampToValueAtTime(.001, now + .18); o.connect(og).connect(ac.destination); o.start(now); o.stop(now + .2);
  } catch { /* ohne Ton geht es auch */ }
}

/* ---------- kleine Meldung unten ---------- */
let tm; export function toast(msg, action) { let n = $('#meldung'); if (!n) { n = el('div', { id: 'meldung', role: 'status' }); document.body.append(n); } n.replaceChildren(el('span', {}, msg), ...(action ? [action] : [])); n.classList.add('an'); clearTimeout(tm); tm = setTimeout(() => n.classList.remove('an'), action ? 6000 : 2600); }
export const d3 = () => import('./krc3d.js');
export async function shareIt({ title, text, url, file }) { try { if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title, text }); return; } if (navigator.share) { await navigator.share({ title, text, url }); return; } await navigator.clipboard.writeText(`${text} ${url}`); toast(t('copied')); } catch (e) { if (e?.name !== 'AbortError') toast(t('copied_no')); } }
