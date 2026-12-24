// Baukasten: sechs Schritte, links das 3D-Modell, rechts die Auswahl. Fuer Webseite und App.
import { el, t, lang, M, money, num, opt, cfgPrice, leerCfg, cfgOf, item, addLine, allergenText, diet, asset, cut, d3, crunch, linePrice, nameOf, calm } from './common.js';
const STEPS = ['crust', 'fill', 'sauce', 'fresh', 'extra', 'side'], SINGLE = { crust: 1, fill: 1, side: 1 };
export function builder(root, { onAdd } = {}) {
  let cfg = leerCfg(), von = null, step = 0, scene = null, tot = false;
  const canvas = el('canvas', { class: 'bk-canvas', tabindex: '-1', 'aria-hidden': 'true' }), hint = el('p', { class: 'bk-hint' }), poster = el('img', { class: 'bk-poster', src: asset('img/cut/carsija-720.webp'), alt: '' });
  const stage = el('div', { class: 'bk-buehne' }, poster, canvas, hint), tabs = el('div', { class: 'bk-schritte', role: 'tablist' }), head = el('p', { class: 'bk-kopf' }), tiles = el('div', { class: 'bk-kacheln' });
  const price = el('output', { class: 'bk-preis' }), info = el('p', { class: 'bk-info' }), back = el('button', { class: 'knopf leise', type: 'button', onclick: () => go(step - 1) }), next = el('button', { class: 'knopf', type: 'button', onclick: () => step < 5 ? go(step + 1) : add() }), dice = el('button', { class: 'textknopf', type: 'button', onclick: () => zufall() });
  root.replaceChildren(stage, el('div', { class: 'bk-wahl' }, tabs, head, tiles, info, el('div', { class: 'bk-fuss' }, price, el('div', { class: 'bk-tasten' }, back, next)), dice));
  const line = () => ({ id: von || 'own', cfg: (({ side, ...c }) => c)(cfg), side: cfg.side });
  function go(i) { step = Math.max(0, Math.min(5, i)); draw(); tiles.querySelector('[aria-checked="true"], button')?.focus({ preventScroll: true }); }
  function add() { const l = line(); if (von && JSON.stringify(l.cfg) === JSON.stringify(item(von).builder)) l.cfg = null; addLine(l); crunch(.6); scene?.spin(); onAdd?.(l); }
  function pick(g, id) { if (SINGLE[g]) cfg[g] = id; else { const a = cfg[g], i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.push(id); const o = M.options[g].map(x => x.id); a.sort((x, y) => o.indexOf(x) - o.indexOf(y)); } if (g !== 'side') crunch(.25); update(); }
  function zufall() { const r = a => a[Math.floor(Math.random() * a.length)], some = (g, n) => M.options[g].map(o => o.id).filter(id => id !== 'doppelt').sort(() => Math.random() - .5).slice(0, n); von = null; cfg = { crust: r(M.options.crust).id, fill: r(M.options.fill).id, sauce: some('sauce', 2), fresh: some('fresh', 2 + Math.floor(Math.random() * 2)), extra: some('extra', Math.random() < .6 ? 1 : 0), side: null }; crunch(.5); update(); }
  function tile(g, o) {
    const on = SINGLE[g] ? cfg[g] === o.id : cfg[g].includes(o.id), extraSauce = g === 'sauce' && !on && cfg.sauce.length >= M.maxSauce, p = extraSauce ? M.sauceExtra : o.p, txt = p ? (g === 'fill' ? money(p) : `+${num(p)}`) : '';
    return el('button', { type: 'button', class: `bk-kachel g-${g}`, role: SINGLE[g] ? 'radio' : 'checkbox', 'aria-checked': String(on), style: { '--k': o.col || '' }, onclick: () => pick(g, o.id) }, el('img', { src: g === 'side' ? cut(o.id) : asset(`img/opt/${g}-${o.id}.webp`), alt: '', loading: 'lazy', width: 360, height: 270, onerror: e => e.target.classList.add('fehlt') }), el('span', { class: 'n' }, o[lang].split(':')[0]), el('span', { class: 'p' }, txt || (g === 'side' ? '' : ' ')));
  }
  function draw() {
    const g = STEPS[step]; tabs.replaceChildren(...STEPS.map((s, i) => el('button', { type: 'button', role: 'tab', class: 'bk-tab', 'aria-selected': String(i === step), onclick: () => go(i) }, t('st_' + s)))); const akt = tabs.children[step]; if (akt) tabs.scrollLeft = akt.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - akt.offsetWidth) / 2;
    head.textContent = g === 'sauce' ? t('sauce_note') : g === 'fresh' ? t('fresh_note') : g === 'side' ? t('side_note') : t('step', { n: step + 1, m: 6 }); tiles.setAttribute('role', SINGLE[g] ? 'radiogroup' : 'group'); tiles.setAttribute('aria-label', t('st_' + g)); tiles.className = `bk-kacheln s-${g}`;
    tiles.replaceChildren(...(g === 'side' ? [el('button', { type: 'button', class: 'bk-kachel g-side ohne', role: 'radio', 'aria-checked': String(!cfg.side), onclick: () => pick('side', null) }, el('span', { class: 'n' }, t('none')), el('span', { class: 'p' }, ' '))] : []), ...M.options[g].map(o => tile(g, o)));
    back.textContent = t('back'); back.hidden = step === 0; next.textContent = step < 5 ? t('next') : t('add'); dice.textContent = t('surprise'); hint.textContent = tot ? t('no3d') : t('drag'); foot();
  }
  function foot() { const l = line(); price.textContent = money(linePrice(l)); const d = diet(cfg); info.textContent = [d === 'vegan' ? t('vegan') : d === 'veg' ? t('veg') : '', allergenText(l)].filter(Boolean).join('. '); }
  function update() { const f = document.activeElement, i = [...tiles.children].indexOf(f); draw(); if (i >= 0) tiles.children[i]?.focus({ preventScroll: true }); scene?.set(cfg); }
  function set(id) { von = id && item(id)?.builder ? id : null; cfg = von ? cfgOf(item(id)) : leerCfg(); step = von ? 1 : 0; update(); }
  // Ohne Empfang bleibt das Bild stehen, sobald das Netz wieder da ist, kommt das 3D-Modell nach
  const ohne = () => { tot = true; stage.classList.add('ohne3d'); draw(); };
  async function lade3d() {
    try { const m = await d3(); if (!m.supported()) return ohne(); scene?.dispose?.(); scene = new m.Builder(canvas, { base: asset('models/'), onReady: () => { tot = false; stage.classList.remove('ohne3d'); stage.classList.add('bereit'); draw(); }, onFail: () => { ohne(); addEventListener('online', lade3d, { once: true }); } }); scene.set(cfg, true); } catch { ohne(); }
  }
  const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); lade3d(); } }, { rootMargin: '500px' }); io.observe(stage); addEventListener('krc:lang', draw); draw();
  return { set, get cfg() { return cfg; }, get scene() { return scene; }, go };
}
