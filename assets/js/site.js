import { $, $$, el, t, lang, translate, langSelect, loadMenu, M, item, money, num, nameOf, cut, pic, asset, d3, crunch, store, save, calm, addLine, allergenText, toast } from './common.js';
import { builder } from './builder.js';
import { krach } from './krach.js';

const X = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M17 3L3 17" fill="none"/></svg>';
let bau, dreh, wann;

/* ---------- Auftakt ---------- */
const held = $('#held'), wort = $('.held-wort'), hinweis = $('.held-hinweis'), schlag = $('#schlag'); let bomba = null, n = 0;
function buchstaben() { wort.replaceChildren(...(lang === 'mk' ? 'КРЦ!' : 'KRC!').split('').map(c => el('span', { class: 'b' }, el('i', {}, c), el('i', {}, c)))); $$('.kopf-logo img, .fuss > img').forEach(i => i.src = asset(`img/${lang === 'mk' ? 'krc-mk-hell' : 'krc-hell'}.svg`)); }
function stand() { hinweis.textContent = n === 0 ? t('hit3') : n === 1 ? t('hit2') : n === 2 ? t('hit1') : ''; schlag.textContent = n >= 3 ? t('again') : t('hit_btn'); held.dataset.schlag = n; document.body.classList.toggle('held-kopf-dunkel', n >= 3); $('.kopf-logo img').style.filter = n >= 3 ? 'brightness(0) saturate(100%) invert(9%) sepia(36%) saturate(3300%) hue-rotate(290deg)' : ''; }
function treffer(k) { n = k; crunch(k >= 3 ? 1 : .55); navigator.vibrate?.(k >= 3 ? [40, 30, 90] : 25); stand(); }
schlag.addEventListener('click', () => { if (n >= 3) { n = 0; bomba?.reset(); stand(); return; } if (bomba?.ready) bomba.hit(); else treffer(n + 1); });
async function auftakt() { try { const m = await d3(); if (!m.supported()) return; bomba = new m.Bomba($('.held-canvas'), { base: asset('models/'), onHit: treffer, onReady: () => held.classList.add('bereit') }); if (n) { n = 0; stand(); } } catch { /* Bild bleibt stehen */ } }

/* ---------- Idee ---------- */
function schichten() { $('.idee-stapel').replaceChildren(...t('lay').map((x, i) => el('li', { style: { '--o': i - 3, 'z-index': 10 - i } }, el('img', { src: asset(`img/lay/${i}.webp`), alt: '', loading: 'lazy', decoding: 'async', width: 900, height: 420 }), el('span', {}, x)))); }
function bahn() { const b = $('.idee-bahn'), s = $('.idee-stapel'); let an = false; const f = () => { an = false; const r = b.getBoundingClientRect(), p = calm.matches ? 1 : Math.max(0, Math.min(1, (innerHeight * .35 - r.top) / (r.height - innerHeight * 1.15))); s.style.setProperty('--p', p.toFixed(4)); }; addEventListener('scroll', () => { if (!an) { an = true; requestAnimationFrame(f); } }, { passive: true }); addEventListener('resize', f); f(); }

/* ---------- Mosaik ---------- */
const tag = it => it.tags.includes('vegan') ? t('vegan') : it.tags.includes('morning') ? t('morning') : it.tags.includes('veg') ? t('veg') : it.id === 'bomba' ? t('for2') : '';
function mosaik() {
  const f = M.items.map(it => el('button', { type: 'button', class: `feld f-${it.id}`, style: { '--f': it.color, '--i': it.ink }, onclick: () => blatt(it.id) }, pic(it.id, '', { sizes: it.id === 'bomba' ? '50vw' : '34vw' }), el('span', { class: 'n' }, nameOf(it)), el('span', { class: 'u' }, el('span', { class: 'pr' }, money(it.price)), el('span', { class: 'tg' }, tag(it)))));
  $('.mosaik').replaceChildren(...f, el('a', { class: 'feld eigen', href: '#bauen' }, el('span', { class: 'n' }, t('build')), el('span', { class: 'u' }, el('span', { class: 'pr' }, t('price_from', { n: money(Math.min(...M.options.fill.map(o => o.p))) })))));
}
async function blatt(id) {
  const it = item(id), d = $('#blatt'), c = el('canvas'), bild = el('div', { class: 'blatt-bild', style: { '--f': it.color, '--i': it.ink } }, el('img', { src: cut(id), alt: '' }), c, el('p', {}, t('drag'))), zu = () => d.close();
  d.replaceChildren(el('div', { class: 'blatt-in' }, bild, el('div', { class: 'blatt-text' }, el('h2', { id: 'blatt-titel' }, nameOf(it)), el('p', { class: 'gross' }, it.desc[lang]), el('p', { class: 'klein' }, [tag(it), allergenText({ id })].filter(Boolean).join('. ') + '. ' + t('al_note')), el('p', { class: 'preis' }, money(it.price)), el('div', { class: 'blatt-tasten' }, el('button', { class: 'knopf', type: 'button', onclick: () => { addLine({ id }); crunch(.6); zu(); korb(); } }, t('add')), it.builder && el('button', { class: 'knopf leise', type: 'button', onclick: () => { zu(); bau.set(id); $('#baukasten').scrollIntoView({ block: 'start' }); } }, t('adapt'))))));
  const x = el('button', { class: 'zu', type: 'button', 'aria-label': t('close'), onclick: zu }); x.innerHTML = X; d.prepend(x); d.setAttribute('aria-labelledby', 'blatt-titel'); d.showModal(); const mein = wann = Symbol();
  try { const m = await d3(); if (!m.supported() || wann !== mein || !d.open) return; dreh?.dispose(); dreh = new m.Turntable(c, asset(`models/${id}.glb`), { onReady: () => bild.classList.add('bereit') }); } catch { /* Bild bleibt */ }
}
$('#blatt').addEventListener('close', () => { wann = null; dreh?.dispose(); dreh = null; }); $('#blatt').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
const korb = () => toast(t('added'), el('a', { href: 'app/#korb' }, t('nav_app')));

/* ---------- Rest ---------- */
const ORT = ['innen', 'theke', 'krach', 'fassade'];
function rest() {
  $('.lokal-band').replaceChildren(...ORT.map((o, i) => el('figure', {}, el('img', { src: asset(`img/ort/${o}-1600.webp`), srcset: `${asset(`img/ort/${o}-800.webp`)} 800w, ${asset(`img/ort/${o}-1600.webp`)} 1600w`, sizes: '84vw', alt: t('place')[i], loading: 'lazy', decoding: 'async', width: 1600, height: 1000 }), el('figcaption', {}, t('place')[i])))); $('.lokal-band').setAttribute('aria-label', t('place_h'));
  $('.insta-raster').replaceChildren(...Array.from({ length: 9 }, (_, i) => el('img', { src: asset(`img/ig/${i + 1}.webp`), alt: '', loading: 'lazy', decoding: 'async', width: 540, height: 675 })));
  $('.bauen-zahl').textContent = t('combos', { n: num(M.combos) }); $('.ton').setAttribute('aria-label', t(store.sound ? 'snd_off' : 'snd_on')); $('.ton').setAttribute('aria-pressed', String(store.sound));
}
$('.ton').addEventListener('click', () => { store.sound = !store.sound; save(); rest(); if (store.sound) crunch(.5); });
let frage = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); frage = e; $('#installieren').hidden = false; }); $('#installieren').addEventListener('click', async () => { await frage?.prompt(); $('#installieren').hidden = true; }); addEventListener('appinstalled', () => toast(t('installed')));

await loadMenu(); $('.sprache-platz').replaceWith(langSelect());
const alles = () => { buchstaben(); stand(); schichten(); mosaik(); rest(); document.title = lang === 'mk' ? 'КРЦ! Скопје' : 'KRC! Skopje'; };
translate(); alles(); document.documentElement.classList.add('da'); addEventListener('krc:lang', alles); bahn();
bau = builder($('#baukasten'), { onAdd: korb }); const messer = krach($('#krachmesser'));
(window.requestIdleCallback || setTimeout)(auftakt, { timeout: 900 });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
window.krc = { get bomba() { return bomba; }, get bau() { return bau; }, messer, blatt };
