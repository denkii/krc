import { $, $$, el, t, lang, LANGS, translate, langSelect, setLang, loadMenu, M, item, opt, money, num, datum, nameOf, cut, pic, asset, d3, crunch, store, save, wipe, addLine, linePrice, lineName, cfgText, total, count, allergenText, toast, calm } from './common.js';
import { builder } from './builder.js';
import { krach } from './krach.js';

const svg = (d, k = '') => { const x = el('span'); x.innerHTML = `<svg viewBox="0 0 20 20" class="${k}" aria-hidden="true"><path d="${d}" fill="none"/></svg>`; return x.firstChild; };
const PLUS = 'M10 2v16M2 10h16', X = 'M3 3l14 14M17 3L3 17', lade = $('#lade');
let filter = 'all', bau, messer, dreh, wann, frage = null, frisch = false;
const farbe = { side: '#F6E3C6' };

/* ---------- Navigation ueber die Adresse ---------- */
const SEITEN = ['menue', 'bauen', 'krach', 'karte'];
function geh() {
  let [h, arg] = location.hash.slice(1).split('='); if (h === 'korb') { zeig(aktuell || 'menue'); korb(); return; } if (!SEITEN.includes(h)) h = 'menue'; if (lade.open) lade.close(); zeig(h); if (h === 'bauen' && arg) { bau.set(arg); history.replaceState(null, '', '#bauen'); }
}
let aktuell = null;
function zeig(h) { if (h === aktuell) return; if (aktuell === 'krach') messer?.stop(); aktuell = h; for (const s of SEITEN) $('#s-' + s).hidden = s !== h; $$('.reiter a').forEach(a => a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); scrollTo(0, 0); if (h === 'karte') karte(); }

/* ---------- Menue ---------- */
const FILTER = [['all', () => t('all')], ['veg', () => t('veg')], ['vegan', () => t('vegan')], ['milk', () => `${t('without')} ${t('al').milk}`], ['egg', () => `${t('without')} ${t('al').egg}`], ['nuts', () => `${t('without')} ${t('al').nuts}`]];
const passt = (o, al) => filter === 'all' || (filter === 'veg' ? o.veg || o.vegan : filter === 'vegan' ? o.vegan : !al.includes(filter));
function menue() {
  $('.filter').replaceChildren(...FILTER.map(([k, n]) => el('button', { type: 'button', 'aria-pressed': String(filter === k), onclick: () => { filter = k; menue(); } }, n()))); const out = [];
  const gruppe = (c, ...k) => out.push(el('section', { class: `gruppe g-${c}` }, el('h2', {}, t('cat')[c]), ...k));
  for (const c of ['krc', 'side', 'drink', 'share', 'sweet']) {
    if (c === 'side') {
      const s = M.options.side.filter(o => passt(o, o.al)); if (s.length) gruppe(c, el('div', { class: 'beilagen' }, s.map(o => el('div', { class: 'beilage' }, pic(o.id, '', { sizes: '45vw' }), el('span', { class: 'n' }, o[lang]), el('span', { class: 'p' }, money(o.p)), el('button', { class: 'plus', type: 'button', 'aria-label': `${t('add')}: ${o[lang]}`, onclick: () => rein({ id: 'side:' + o.id }) }, svg(PLUS))))));
      continue;
    }
    const l = M.items.filter(i => i.cat === c && passt({ veg: i.tags.includes('veg'), vegan: i.tags.includes('vegan') }, i.al)); if (!l.length) continue;
    gruppe(c, el('div', { class: 'reihe' }, l.map(i => {
      const z = i.tags.includes('vegan') ? t('vegan') : i.tags.includes('morning') ? t('morning') : i.tags.includes('veg') ? t('veg') : i.id === 'bomba' ? t('for2') : '';
      return el('article', { class: `posten p-${i.id}`, style: { '--f': i.color, '--i': i.ink } }, el('div', { class: 'posten-text' }, el('button', { class: 'n', type: 'button', onclick: () => detail(i.id) }, nameOf(i)), el('p', { class: 'd' }, i.desc[lang]), el('p', { class: 'p' }, money(i.price), z && el('small', {}, z))), pic(i.id, '', { sizes: '70vw' }), el('button', { class: 'plus', type: 'button', 'aria-label': `${t('add')}: ${nameOf(i)}`, onclick: () => rein({ id: i.id }) }, svg(PLUS)));
    })));
  }
  $('.liste').replaceChildren(...out);
}
function rein(l) { addLine(l); crunch(.55); navigator.vibrate?.(18); toast(t('added'), el('button', { type: 'button', onclick: korb }, t('cart'))); }

/* ---------- Lade ---------- */
function oeffne(...k) { $('#meldung')?.classList.remove('an'); const x = el('button', { class: 'lade-zu', type: 'button', 'aria-label': t('close'), onclick: () => lade.close() }, svg(X)); lade.replaceChildren(x, ...k); if (!lade.open) lade.showModal(); lade.scrollTop = 0; }
lade.addEventListener('close', () => { wann = null; dreh?.dispose(); dreh = null; if (location.hash === '#korb') history.replaceState(null, '', '#' + aktuell); }); lade.addEventListener('click', e => { if (e.target === lade) lade.close(); });
async function detail(id) {
  const i = item(id), c = el('canvas'), bild = el('div', { class: 'd-bild', style: { '--f': i.color, '--i': i.ink } }, el('img', { src: cut(id), alt: '' }), c, el('p', {}, t('drag'))), l = { id, combo: false }, preis = el('output', { class: 'bk-preis' }), zahl = () => { preis.textContent = money(linePrice({ ...l, cfg: null, side: null })); };
  const kombi = i.cat === 'krc' && id !== 'bomba' ? el('label', { class: 'schalter' }, el('span', {}, t('combo'), el('small', {}, `${t('combo_p')}, +${num(M.combo)}`)), el('input', { type: 'checkbox', onchange: e => { l.combo = e.target.checked; zahl(); } })) : null; zahl();
  oeffne(bild, el('div', { class: 'd-text' }, el('h2', {}, nameOf(i)), el('p', {}, i.desc[lang]), kombi, el('p', { class: 'klein' }, `${allergenText({ id })}. ${t('al_note')}`), el('div', { class: 'd-kauf' }, preis, el('button', { class: 'knopf', type: 'button', onclick: () => { lade.close(); rein({ ...l }); } }, t('add')), i.builder && el('button', { class: 'textknopf', type: 'button', onclick: () => { lade.close(); location.hash = 'bauen=' + id; } }, t('adapt')))));
  const mein = wann = Symbol(); try { const m = await d3(); if (!m.supported() || wann !== mein) return; dreh?.dispose(); dreh = new m.Turntable(c, asset(`models/${id}.glb`), { onReady: () => bild.classList.add('bereit') }); } catch { /* Bild bleibt */ }
}
const bildVon = l => l.id === 'own' ? (l.cfg.fill === 'kebapi' ? 'carsija' : { smash: 'smes', poulet: 'stip', knusper: 'megdan', forelle: 'ohrid', spinat: 'zelnik', bohnen: 'posno', ruehrei: 'utro' }[l.cfg.fill]) : l.id.replace('side:', '');
function korb() {
  if (!store.cart.length) { oeffne(el('div', { class: 'korb' }, el('div', { class: 'korb-leer' }, pic('carsija', '', { sizes: '15rem' }), el('h2', {}, t('empty_h')), el('p', {}, t('empty_p')), el('button', { class: 'knopf', type: 'button', onclick: () => { lade.close(); location.hash = 'menue'; } }, t('empty_btn'))))); return; }
  const aend = (l, d) => { l.n += d; if (l.n < 1) store.cart = store.cart.filter(x => x !== l); save(); dispatchEvent(new Event('krc:cart')); korb(); };
  const zeit = el('select', { id: 'zeit' }, el('option', { value: 0 }, t('asap')), [15, 30, 45, 60].map(n => el('option', { value: n }, t('inmin', { n }))));
  oeffne(el('div', { class: 'korb' }, el('h2', {}, t('cart')), el('ul', { class: 'korb-liste' }, store.cart.map(l => { const zus = [[l.cfg && cfgText(l.cfg), l.side && `${t('with_')} ${opt('side', l.side)[lang].split(':')[0]}`].filter(Boolean).join(', '), l.combo && t('combo_p')].filter(Boolean).join('. '); return el('li', {}, el('img', { src: cut(bildVon(l), 420), alt: '' }), el('span', { class: 'n' }, lineName(l)), el('span', { class: 'p' }, money(linePrice(l) * l.n)), el('small', {}, zus), el('div', { class: 'menge' }, el('button', { type: 'button', 'aria-label': `${l.n > 1 ? t('less') : t('remove')}: ${lineName(l)}`, onclick: () => aend(l, -1) }, '−'), el('output', {}, String(l.n)), el('button', { type: 'button', 'aria-label': `${t('more')}: ${lineName(l)}`, onclick: () => aend(l, 1) }, '+'))); })),
    el('div', { class: 'korb-zeit' }, el('label', { for: 'zeit' }, t('pickup')), zeit), el('div', { class: 'korb-summe' }, el('span', {}, t('total')), el('span', {}, money(total()))), el('button', { class: 'knopf', type: 'button', onclick: () => bestelle(+zeit.value) }, t('order')), el('p', { class: 'klein' }, t('order_note'))));
}
function bestelle(min) {
  const nr = (store.orders[0]?.nr || 0) + 1; store.orders.unshift({ nr, at: Date.now(), min, sum: total(), lines: structuredClone(store.cart) }); store.orders = store.orders.slice(0, 20); store.stamps = store.stamps >= 10 ? 1 : store.stamps + 1; store.cart = []; frisch = true; save(); dispatchEvent(new Event('krc:cart')); crunch(1); navigator.vibrate?.([30, 40, 80]);
  oeffne(el('div', { class: 'fertig' }, el('h2', {}, t('order_ok', { n: nr })), el('p', {}, t('order_ok_p')), el('button', { class: 'knopf', type: 'button', onclick: () => { lade.close(); location.hash = 'karte'; aktuell === 'karte' && karte(); } }, t('tab_card'))));
}

/* ---------- Karte ---------- */
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), alsApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function karte() {
  const n = store.stamps;
  $('#s-karte').replaceChildren(
    el('div', { class: 'k-stempel' }, el('h1', {}, t('card_h')), el('p', {}, n >= 10 ? t('card_full') : t('card_p')), el('ul', { class: 'stempel', 'aria-label': t('card_n', { n }) }, Array.from({ length: 10 }, (_, i) => i < n ? el('li', { class: `voll${frisch && i === n - 1 ? ' frisch' : ''}`, style: { '--r': `${(i * 47) % 50 - 25}deg` } }, el('img', { src: asset('img/stempel.webp'), alt: '' })) : el('li', {}, String(i + 1)))), el('p', {}, t('card_n', { n }))),
    el('div', { class: 'k-best' }, el('h2', {}, t('orders')), store.orders.length ? el('ul', {}, store.orders.slice(0, 5).map(o => el('li', {}, el('span', {}, o.lines.map(l => `${l.n} ${lineName(l)}`).join(', ')), el('button', { class: 'textknopf', type: 'button', onclick: () => { o.lines.forEach(l => addLine(structuredClone(l))); crunch(.6); korb(); } }, t('reorder')), el('small', {}, `${datum(o.at)}, ${money(o.sum)}`)))) : el('p', {}, t('no_orders'))),
    !alsApp && el('div', { class: 'k-app' }, el('h2', {}, t('app_h')), frage ? el('button', { class: 'knopf hell', type: 'button', onclick: installiere }, t('install')) : el('p', {}, t(ios ? 'ios' : 'android'))),
    el('div', { class: 'k-ein' }, el('h2', {}, t('settings')), el('label', { class: 'schalter zeile' }, el('span', {}, t('snd_on')), el('input', { type: 'checkbox', checked: store.sound, onchange: e => { store.sound = e.target.checked; save(); crunch(.5); } })), el('a', { class: 'textknopf', href: '../' }, t('site')), el('button', { class: 'textknopf', type: 'button', onclick: frageWeg }, t('wipe')), el('p', { class: 'klein' }, t('foot'))));
  frisch = false;
}
function frageWeg() { oeffne(el('div', { class: 'korb' }, el('h2', {}, t('wipe_q')), el('button', { class: 'knopf', type: 'button', onclick: () => { wipe(); dispatchEvent(new Event('krc:cart')); lade.close(); karte(); } }, t('yes')), el('button', { class: 'knopf leise', type: 'button', onclick: () => lade.close() }, t('no')))); }

/* ---------- Installieren, Netz, Zaehler ---------- */
async function installiere() { await frage?.prompt(); frage = null; $('.hinzu').hidden = true; if (aktuell === 'karte') karte(); }
function hinzu() { const h = $('.hinzu'); let weg = false; try { weg = sessionStorage.getItem('krc-hinzu'); } catch { /* egal */ } if (alsApp || weg || !(frage || ios)) { h.hidden = true; return; } h.hidden = false; h.replaceChildren(el('img', { src: asset('img/icon.svg'), alt: '' }), el('p', {}, frage ? t('app_h') : t('ios')), el('button', { class: 'zu', type: 'button', 'aria-label': t('close'), onclick: () => { try { sessionStorage.setItem('krc-hinzu', '1'); } catch { /* egal */ } h.hidden = true; } }, svg(X)), ...(frage ? [el('button', { class: 'knopf', type: 'button', onclick: installiere }, t('install'))] : [])); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); frage = e; hinzu(); if (aktuell === 'karte') karte(); }); addEventListener('appinstalled', () => { toast(t('installed')); $('.hinzu').hidden = true; });
const zaehl = () => { const n = count(), z = $('.korb-zahl'); z.hidden = !n; if (z.textContent !== String(n)) { z.textContent = n; z.classList.remove('neu'); void z.offsetWidth; z.classList.add('neu'); } }; addEventListener('krc:cart', zaehl); addEventListener('krc:store', zaehl);
const netz = () => $('.netz').hidden = navigator.onLine; addEventListener('online', netz); addEventListener('offline', netz); $('.korbknopf').addEventListener('click', korb); addEventListener('hashchange', geh);

await loadMenu(); $('.sprache-platz').replaceWith(langSelect());
const logo = () => $('.oben-logo img').src = asset(`img/${lang === 'mk' ? 'krc-mk-hell' : 'krc-hell'}.svg`);
translate(); logo(); menue(); zaehl(); netz(); hinzu(); bau = builder($('#baukasten'), { onAdd: () => toast(t('added'), el('button', { type: 'button', onclick: korb }, t('cart'))) }); messer = krach($('#krachmesser'), { duel: true }); geh(); document.documentElement.classList.add('da');
addEventListener('krc:lang', () => { logo(); menue(); hinzu(); if (aktuell === 'karte') karte(); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.search.includes('sw'))) { const r = await navigator.serviceWorker.register('../sw.js'); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast(t('update'), el('button', { type: 'button', onclick: () => location.reload() }, t('reload'))); }); });
  if (!navigator.connection?.saveData) navigator.serviceWorker.ready.then(q => setTimeout(() => q.active?.postMessage({ vorrat: [...M.items, ...M.options.side].map(i => cut(i.id)).concat(['crust', 'fill', 'sauce', 'fresh', 'extra'].flatMap(g => M.options[g].map(o => asset(`img/opt/${g}-${o.id}.webp`))), asset('js/krc3d.js'), asset('models/tasche.glb')) }), 2500)); }
window.krc = { get bau() { return bau; }, get dreh() { return dreh; }, messer, detail, korb, store };
