'use strict';
(() => {
  const h = document.documentElement, V = { 11: 'b85f0c1bd0', 12: 'd82c637e99' }, VORGABE = '11', FEST = '14';
  const lies = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const nr = ['11', '12', '14'].includes(lies('stil')) ? lies('stil') : VORGABE;
  h.dataset.entwurf = nr;
  if (nr !== FEST) {
    document.querySelectorAll('link[rel=stylesheet]').forEach(l => l.remove());
    document.write(`<link rel="stylesheet" href="${document.currentScript.src.replace(/[^/]*$/, '')}stil-${nr}.css?v=${V[nr]}">`);
  }
  const wahl = () => ['stil', 'farbe', 'schrift'].map(lies).join();
  let war = '';
  addEventListener('pagehide', () => { war = wahl(); });
  addEventListener('pageshow', ev => { if (ev.persisted && war !== wahl()) location.reload(); });
})();
'use strict';
const ANZEIGE = (() => {
  const h = document.documentElement, STUFEN = [.9, 1, 1.12, 1.25, 1.4, 1.6], dunkel = matchMedia('(prefers-color-scheme:dark)');
  const lies = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, schreib = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* privat */ } };
  let farbe = ['light', 'dark'].includes(lies('farbe')) ? lies('farbe') : null, sg = STUFEN.includes(+lies('schrift')) ? +lies('schrift') : 1;
  const anwenden = () => { h.style.colorScheme = farbe || ''; h.style.setProperty('--sg', sg); h.toggleAttribute('data-gross', sg > 1.2); };
  anwenden();
  function knoepfe() {
    const gruppe = (name, ...k) => { const g = document.createElement('span'); g.className = 'stilwahl'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', name); g.append(...k); return g; };
    const knopf = (text, titel, tun) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (titel) { b.title = titel; b.setAttribute('aria-label', titel); } b.addEventListener('click', () => { tun(); zeigen(); dispatchEvent(new Event('resize')); }); return b; };
    const hell = knopf('Hell', '', () => { schreib('farbe', farbe = 'light'); anwenden(); }), dkl = knopf('Dunkel', '', () => { schreib('farbe', farbe = 'dark'); anwenden(); });
    const setzen = x => { sg = x; schreib('schrift', x === 1 ? null : x); anwenden(); }, schritt = d => setzen(STUFEN[Math.min(STUFEN.length - 1, Math.max(0, STUFEN.indexOf(sg) + d))]);
    const kl = knopf('A−', 'Schrift kleiner', () => schritt(-1)), mitte = knopf('', 'Schrift in normaler Grösse', () => setzen(1)), gr = knopf('A+', 'Schrift grösser', () => schritt(1));
    mitte.className = 'prozent';
    const zeigen = () => {
      const d = farbe ? farbe === 'dark' : dunkel.matches; hell.setAttribute('aria-pressed', String(!d)); dkl.setAttribute('aria-pressed', String(d));
      mitte.textContent = Math.round(sg * 100) + ' %'; mitte.setAttribute('aria-label', `Schriftgrösse ${Math.round(sg * 100)} Prozent, auf normal zurückstellen`);
      kl.setAttribute('aria-disabled', String(sg === STUFEN[0])); gr.setAttribute('aria-disabled', String(sg === STUFEN.at(-1)));
    };
    dunkel.addEventListener('change', zeigen); zeigen();
    return [gruppe('Hell oder dunkel', hell, dkl), gruppe('Schriftgrösse', kl, mitte, gr)];
  }
  return { knoepfe };
})();
'use strict';
function gliedern(text) {
  let A = text.split(/\n+/).map(a => a.trim()).filter(Boolean);
  if (A.length && !A.some(a => /^Gegenstand/.test(a))) A = [...A[0].split(/(?<=[.!?”“»] )(?=Gegenstand(?:: | ist ))/), ...A.slice(1)].map(a => a.trim());
  const T = A.map(a => {
    let m = a.match(/^([\p{Lu}][\p{L} ]{3,32}): ?([\s\S]+)$/u); if (m) return [m[1].replace(/^Der (?=Ausgang)/, ''), m[2]];
    m = a.match(/^Gegenstand (?=\p{Ll})([\s\S]+)$/u); return m ? ['Gegenstand', m[1], true] : [null, a];
  });
  const hat = n => T.some(t => t[0] === n);
  if (T.length > 2 && T[0][0] === 'Parteien') {
    if (!hat('Gegenstand') && !T[1][0]) T[1][0] = 'Gegenstand';
    if (!hat('Kernerwägung') && T[1][0] === 'Gegenstand' && !T[2][0] && T[2][1].length > 120) T[2][0] = 'Kernerwägung';
  }
  return T;
}
function gegliedert(text) {
  return gliedern(text).map(([titel, rest, satz]) => {
    const p = document.createElement('p');
    if (titel) { const b = document.createElement('b'); b.textContent = titel + (satz ? ' ' : ': '); p.append(b); p.className = 'abs'; }
    p.append(rest); return p;
  });
}
document.addEventListener('DOMContentLoaded', () => {
  if (!document.body.classList.contains('entscheid')) return;
  const neun = /^9[A-Z]/.test(document.querySelector('h1')?.textContent || '');
  for (const n of document.querySelector('main > p.mut')?.childNodes || [])
    if (n.nodeType === 3) n.data = n.data.replace(/I(?:II|V)\. öffentlich-rechtliche Abteilung \(I{1,2}\. sozialrechtliche[^)]*\)/, (neun ? 'III' : 'IV') + '. öffentlich-rechtliche Abteilung');
  const z = [...document.querySelectorAll('section.zf>h2')].find(x => x.textContent === 'Zusammenfassung'), P = [];
  for (let p = z?.nextElementSibling; p?.matches('p:not(.mut)'); p = p.nextElementSibling) P.push(p);
  if (P.length) { z.after(...gegliedert(P.map(p => p.textContent).join('\n'))); P.forEach(p => p.remove()); }
});
