// Werbespot auf der Webseite. Der Film laedt erst beim Antippen, vorher steht nur ein Bild da.
// Eigene Datei mit eigenen Texten: Wer die Seite schon kennt, bekommt i18n.js und site.css beim naechsten Besuch noch einmal alt aus dem Zwischenspeicher, neue Dateinamen dagegen sofort.
import { $, $$, el, lang, store, asset, calm } from './common.js';

const T = {
  mk: { nav: 'Филм', h: 'Дваесет и пет секунди крцкање', p: 'Филмот за KRC!, најдобар со звук. Сите слики се 3D-нацрти.', play: 'Пушти го филмот', again: 'Пушти повторно', name: 'Рекламен филм за KRC!, 25 секунди, со звук' },
  sq: { nav: 'Filmi', h: 'Njëzet e pesë sekonda kërcitje', p: 'Filmi i KRC!, më i mirë me zë. Tekstet janë në maqedonisht, të gjitha pamjet janë skica 3D.', play: 'Luaje filmin', again: 'Luaje përsëri', name: 'Film reklamues për KRC!, 25 sekonda, me zë' },
  en: { nav: 'Film', h: 'Twenty-five seconds of crunch', p: 'The KRC! film, best with the sound on. Its captions are in Macedonian, and every picture is a 3D draft.', play: 'Play the film', again: 'Play again', name: 'KRC! commercial, 25 seconds, with sound' },
  de: { nav: 'Film', h: 'Fünfundzwanzig Sekunden Krach', p: 'Der Film zu KRC!, am besten mit Ton. Die Texte sind mazedonisch, alle Bilder sind 3D-Entwürfe.', play: 'Film abspielen', again: 'Nochmals abspielen', name: 'Werbespot für KRC!, 25 Sekunden, mit Ton' },
};
const bild = $('.film-bild'), start = $('.film-start'), wort = $('.film-start [data-film]'); let v = null, gesehen = false;

function texte() {
  const x = T[lang] || T.de; $$('[data-film]').forEach(n => { n.textContent = x[n.dataset.film]; });
  if (gesehen) wort.textContent = x.again; start.setAttribute('aria-label', `${gesehen ? x.again : x.play}. ${x.name}`); v?.setAttribute('aria-label', x.name);
}
function ende() { const drin = document.activeElement === v; gesehen = true; bild.removeAttribute('data-an'); texte(); if (drin) start.focus({ preventScroll: true }); }
function abspielen() {
  if (!v) {
    v = el('video', { src: asset('film/krc-werbespot.mp4'), poster: asset('img/film-540.webp'), playsinline: '', controls: '', preload: 'auto', width: 720, height: 1280 });
    v.addEventListener('ended', ende); v.addEventListener('error', () => bild.removeAttribute('data-an')); bild.prepend(v);      // ohne Empfang: zurueck zum Bild, naechstes Tippen versucht es neu
    // weiterscrollen haelt den Film an, ausser er laeuft im Vollbild oder in einem eigenen Fenster
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !v.paused && !document.fullscreenElement && !document.pictureInPictureElement && !v.webkitDisplayingFullscreen) v.pause(); }, { threshold: .2 }).observe(bild);
  }
  if (v.error) v.load(); v.muted = !store.sound; v.currentTime = 0; bild.setAttribute('data-an', ''); texte(); v.focus({ preventScroll: true }); bild.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  v.play().catch(e => { if (e.name === 'NotAllowedError') { v.muted = true; v.play().catch(ende); } });
}
start.addEventListener('click', abspielen);
$('.ton')?.addEventListener('click', () => setTimeout(() => { if (v) v.muted = !store.sound; }));
addEventListener('krc:lang', texte); texte();
// Direktlink …/#film: erst springen, wenn site.js alle Texte gesetzt hat (Klasse «da»), sonst verschiebt sich die Seite und der Abspielknopf liegt ausserhalb
if (location.hash === '#film') {
  const h = document.documentElement, hin = () => requestAnimationFrame(() => bild.scrollIntoView({ block: 'center', behavior: 'instant' }));
  if (h.classList.contains('da')) hin(); else new MutationObserver((_, o) => { if (h.classList.contains('da')) { o.disconnect(); hin(); } }).observe(h, { attributes: true, attributeFilter: ['class'] });
}
