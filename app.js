'use strict';
const NEU = (() => {
  const NR = +document.documentElement.dataset.entwurf;
  const PROZ = '(?:' + [
    '(?:(?:Subsidiäre|Strafrechtliche|Öffentlich-rechtliche|Zivilrechtliche) )?(?:Verfassungs|Stimmrechts|Aufsichts|Kosten|Rechtsverzögerungs|Rechtsverweigerungs)?[Bb]eschwerden? (?:gegen|in |vom |des |der |von |betreffend|an |wegen|zum |im )',
    '(?:Rekurs|Rechtsmittel|Berufung|Einsprache|Klage|Ausstandsgesuch|Ausstandsbegehren|Erläuterungsgesuch|Berichtigungsgesuch|Revisionsgesuche?|Revisionsbegehren|Wiedererwägungsgesuch|Revision|Erläuterung|Berichtigung) (?:gegen|des |der |vom |zu |zum |betreffend|von )',
    '(?:[Gg]esuche?|[Bb]egehren) um (?:Revision|Erläuterung|Berichtigung|Fristwiederherstellung|Wiederherstellung|Wiedererwägung)',
    '[Rr]ecours (?:abstrait |constitutionnel |en matière |de droit )?(?:contre|pour|constitutionnel|en matière|de droit|du |de l|dirigé|et )',
    '[Dd]emandes? (?:de (?:révision|rectification|interprétation|récusation|restitution|reconsidération)|d.interprétation|en révision)', '[Rr]equêtes? (?:de|en) (?:révision|rectification|interprétation)', '[Aa]ction (?:contre|en )', '[Rr]évision de ',
    '[Rr]icors[oi] (?:contro|in materia|sussidiari|del |di |per )', '[Dd]omand[ae] di (?:revisione|rettifica|interpretazione|ricusa)', '[Ii]stanz[ae] di (?:revisione|rettifica|interpretazione)', '[Rr]ecurs[as]? (?:cunter|da )'].join('|') + ')';
  const MIT_PROZ = new RegExp('^(.{3,}?)([,;.:]+\\s+|\\s+[–-]\\s+)(' + PROZ + '.*)$', 'su');
  const OHNE_KOMMA = /^(.{3,}?[^\s,;.:–-])(?<!(?:^|[\s„"«(])(?:auf|die|der|den|dem|eine|einer|zur|zu|und|sowie|bei|von|einem|le|la|un|une|du|de|des|sur|au|il|del|al|sul|un|et|e|al))(\s+)((?:Beschwerden? (?:gegen (?:das|den|die|dem)|vom)|recours contre (?:l.|le|la|les) ?|ricors[oi] contro (?:la|il|l.|le) ?).*)$/su;
  const NUR_PROZ = /^((?:(?:Subsidiäre |Verspätete )?(?:Verfassungs|Stimmrechts)?[Bb]eschwerden?|(?:[Gg]esuch um )?(?:Revision|Erläuterung|Berichtigung)|[\p{L}]+(?:gesuch|begehren)|Rekurs|Klage|Rechtsmittel|[Rr]ecours(?: abstrait| constitutionnel| en matière [\p{L}]+)?|(?:[Dd]emande|[Rr]equête) (?:de|en) [\p{L}]+|[Dd]emande d.interprétation|[Rr]ectification|[Rr]évision|[Ii]nterprétation|[Rr]icors[oi]|(?:[Dd]omanda|[Ii]stanza) di [\p{L}]+)(?: \([^)]*\))?)(\s+)((?:gegen|contre|contro|pour|de l.|du|de la|des|della|dell.|del|vom|der|von|in|en|au|zu)\b.*)$/su;
  const ABK = /^(?:\d{1,2}|[\p{L}]|Art|Abs|art|al|let|cpv|lett|lit|Bst|Ziff|ch|cifra|cf|vgl|bzw|resp|Nr|no|ff|Kt|St|Dr|Prof|usw|etc|consid|Erw|par|LAS|RS|SR|Anh|Fn|aArt|sog|insb|ev|evtl|inkl|gem|Rz|Rn|Kap|Mio|Mrd|Fr|ca|Inc|Ltd|Co)$/u;
  function satzende(s, ab) {
    const R = /([\p{L}\d]+|[)\]"”“»%])[.]\s+(?=[\p{Lu}„"«(])/gu;
    R.lastIndex = ab;
    for (let m; (m = R.exec(s));) if (!ABK.test(m[1])) return m.index + m[0].length;
    return -1;
  }
  const NORM = /^(?:SUISSE|Suisse|(?:und |et |sowie |ainsi que |e )?(?:(?:a|n|al|altr)?[Aa]rt|§|Ziff|ch|Anhang|Anh|Annexe|annexe|Allegato|Abs|al|Bst|lit|let|Übergangsbestimmung|Schlussbestimmung|n)[.\s]|Anhang|Annexe|§)/u;
  const LANG = 120;
  function nachStrichpunkt(s, von, bis) {
    let j = -1;
    for (let k = s.indexOf(';', von); k > 0 && k < bis && k - von <= LANG; k = s.indexOf(';', k + 1)) if (k - von > 12) j = k;
    return j;
  }
  function teile(t) {
    const s = t.kurz || '', p = [], zu = (c, x) => { if (x) p.push([c, x]); };
    const auf = /^[„"«]/.test(s) ? s[0] : '';
    if (!s) return p;
    if (/^Parteien:/.test(s)) return [['k-text', s]];
    const mitRest = (titel, rest) => {
      if (!rest) return zu('k-titel', titel);
      const m = titel.match(/^([\s\S]*?)(\s*[;,.:]?\s*)$/);
      zu('k-titel', m[1]); zu('k-sep', m[2]); zu('k-rest', rest);
    };
    if (t.s === 'BGE' || /^BGE /.test(t.num || '') || t.s === 'EGMR') {
      let i = auf.length;
      const vor = s.slice(i).match(/^(?:Regeste(?:\s+[a-z](?![\p{L}]))?\s*\n+\s*|D[ÉE]CISION[^:]{0,60}:\s*|ARR[ÊE]T[^:]{0,60}:\s*|Inhaltsangabe des BJ\s*\n+\s*(?:\([^)]*\)\s*)?)+/u);
      if (vor) i += vor[0].length;
      for (;;) {
        if (!NORM.test(s.slice(i))) break;
        let j = s.indexOf(';', i), e = satzende(s, i);
        j = j < 0 ? Infinity : j + 1 + s.slice(j + 1).match(/^\s*/)[0].length;
        if (e > 0 && e < j) j = e;
        if (!isFinite(j) || j >= s.length) return [['k-text', s]];
        i = j;
      }
      let e = satzende(s, i); if (e < 0) e = s.length;
      if (e - i > LANG) { const j = nachStrichpunkt(s, i, e); if (j > 0) e = j + 1 + s.slice(j + 1).match(/^\s*/)[0].length; }
      if (i > auf.length) zu('k-norm', s.slice(0, i)); else i = 0;
      if (e - i > 170 || e - i < 4) { zu('k-text', s.slice(i)); return p; }
      mitRest(s.slice(i, e), s.slice(e));
      return p;
    }
    let m = s.match(MIT_PROZ) || s.match(OHNE_KOMMA);
    let titel = m ? m[1] : '', sep = m ? m[2] : '', rest = m ? m[3] : '';
    if (!m && (m = s.slice(auf.length).match(NUR_PROZ))) { titel = auf + m[1]; sep = m[2]; rest = m[3]; }
    if (!m) { titel = s; }
    if (titel.length > LANG) {
      const j = nachStrichpunkt(titel, auf.length, titel.length);
      if (j > 0) { rest = titel.slice(j + 1).replace(/^\s+/, '') + sep + rest; sep = s.slice(j, s.length - rest.length); titel = titel.slice(0, j); }
      else if (titel.length > 170 || !m) return [['k-text', s]];
    }
    const leer = rest ? titel.match(/\s+$/) : null;
    if (leer) { titel = titel.slice(0, leer.index); sep = leer[0] + sep; }
    zu('k-titel', titel); zu('k-sep', sep); zu('k-rest', rest);
    return p;
  }
  function kurzTeile(t, el) {
    const T = teile(t), out = [];
    T.forEach(([c, x], i) => {
      const e = el('span', { class: c + (c === 'k-titel' && x.length > 72 ? ' lang' : '') });
      const q = i === 0 && /^[„"«]/.test(x) ? x[0] : '';
      if (q) e.append(el('span', { class: 'k-auf', text: q }));
      e.append(x.slice(q.length)); out.push(e);
    });
    const s = t.kurz || '', sprache = t.s === 'EGMR' ? (/^[„"«]?(?:SUISSE|D[ÉE]CISION|ARR[ÊE]T)/.test(s) ? 'fr' : '') : t.s === 'BGE' || /^Parteien:/.test(s) ? '' : t.sprache;
    return { ohne: !T.some(x => x[0] === 'k-titel'), zitat: /^[„"«]/.test(s), lang: sprache && sprache !== 'de' ? sprache : null, teile: out };
  }
  function inSicht(a) {
    for (let p = a.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (!/auto|scroll/.test(s.overflowX + s.overflowY)) continue;
      const r = a.getBoundingClientRect(), q = p.getBoundingClientRect();
      if (r.left < q.left || r.right > q.right) p.scrollLeft += r.left - q.left - (q.width - r.width) / 2;
      if (r.top < q.top || r.bottom > q.bottom) p.scrollTop += r.top - q.top - (q.height - r.height) / 2;
      return;
    }
  }
  function mitlaufen(liste, melden, linie = () => innerHeight * .25) {
    let letzte = '', geplant = false;
    const messen = () => {
      geplant = false;
      let id = ''; const bis = linie();
      for (const s of liste.querySelectorAll('section.block')) {
        const h = s.querySelector('h2.woche');
        if (!id || s.getBoundingClientRect().top <= bis) id = h.dataset.w; else break;
      }
      if (id && id !== letzte) { letzte = id; melden(id); }
    };
    addEventListener('scroll', () => { if (!geplant) { geplant = true; requestAnimationFrame(messen); } }, { passive: true });
    return { messen, neu: () => { letzte = ''; } };
  }
  function tafel(knopf, text) {
    if (text) knopf.textContent = text;
    const setze = an => {
      document.body.classList.toggle('auf', an);
      knopf.setAttribute('aria-expanded', String(an));
      const h = an && document.querySelector('#leiste a.hier'); if (h) inSicht(h);
    };
    setze(false);
    knopf.addEventListener('click', () => setze(!document.body.classList.contains('auf')));
    addEventListener('keydown', ev => { if (ev.key === 'Escape' && document.body.classList.contains('auf')) { setze(false); knopf.focus(); } });
    document.addEventListener('click', ev => { if (document.body.classList.contains('auf') && !ev.target.closest('#leiste,#leiste-knopf')) setze(false); });
  }
  function ruhig(liste) {
    liste.addEventListener('click', ev => {
      const s = ev.target.closest('details.kachel > summary');
      if (!s || ev.defaultPrevented) return;
      const y = s.getBoundingClientRect().top;
      requestAnimationFrame(() => { const d = s.getBoundingClientRect().top - y; if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' }); });
    });
  }
  function randspalte(e) {
    new ResizeObserver(() => e.style.setProperty('--h', e.offsetHeight + 'px')).observe(e);
    return e;
  }
  function blatt(liste) {
    const neu = (tag, cls, text, label) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (label) e.setAttribute('aria-label', label); if (tag === 'button') e.type = 'button'; return e; };
    const d = neu('dialog'), zurueck = neu('button', 'b-pfeil b-zurueck', '', 'Vorheriger Eintrag'), vor = neu('button', 'b-pfeil b-vor', '', 'Nächster Eintrag'), zu = neu('button', 'b-zu', '', 'Schliessen');
    const leiste = neu('div', 'b-leiste'), kopf = neu('div', 'b-kopf'), box = neu('div', 'b-inhalt');
    d.id = 'blatt'; d.tabIndex = -1; leiste.append(zurueck, vor, zu); d.append(leiste, kopf, box); document.body.append(d);
    let k = null, inhalt = null;
    const alle = () => [...liste.querySelectorAll('details.kachel')].filter(x => x.offsetParent);
    const heim = () => { if (k && inhalt) k.append(inhalt); inhalt = null; };
    function zeige(n) {
      heim(); k = n; inhalt = k.querySelector(':scope > .inhalt');
      kopf.className = 'b-kopf ' + [...k.classList].filter(c => c !== 'kachel').join(' ');
      if (k.dataset.ab) d.dataset.ab = k.dataset.ab; else delete d.dataset.ab;
      kopf.replaceChildren(...[...k.querySelector('summary').childNodes].map(x => x.cloneNode(true)));
      box.replaceChildren(inhalt);
      if (k.holen) k.holen();
      const a = alle(), i = a.indexOf(k); zurueck.disabled = i <= 0; vor.disabled = i < 0 || i >= a.length - 1;
      d.setAttribute('aria-label', (k.querySelector('.nr, .gesetz') || k).textContent);
      if (!d.open) { d.showModal(); d.focus(); }
      d.scrollTop = 0;
    }
    function weiter(um) {
      const a = alle(), n = a[a.indexOf(k) + um]; if (!n) return;
      zeige(n); n.scrollIntoView({ block: 'nearest' });
    }
    liste.addEventListener('click', ev => {
      const s = ev.target.closest('details.kachel > summary');
      if (s) { ev.preventDefault(); zeige(s.parentElement); }
    });
    zu.addEventListener('click', () => d.close());
    zurueck.addEventListener('click', () => weiter(-1)); vor.addEventListener('click', () => weiter(1));
    d.addEventListener('click', ev => { if (ev.target === d) d.close(); });
    d.addEventListener('keydown', ev => {
      if (ev.target.closest('input,textarea')) return;
      if (ev.key === 'ArrowLeft') weiter(-1); else if (ev.key === 'ArrowRight') weiter(1);
    });
    d.addEventListener('close', () => { const s = k && k.querySelector('summary'); heim(); if (s && s.offsetParent) s.focus({ preventScroll: true }); });
    addEventListener('hashchange', () => { if (d.open) d.close(); });
  }
  return { NR, kurzTeile, teile, inSicht, mitlaufen, tafel, ruhig, randspalte, blatt };
})();
'use strict';
const TEXTE = {
  urteile: {
    neu:  'Nach Abteilung: alles, was in den letzten 7 Tagen publiziert wurde. Das Urteilsdatum liegt davor.',
    alle: 'Fortlaufend nach Kalenderwochen und Abteilungen',
  },
  egmr: {
    neu:  'Alles, was in den letzten 7 Tagen publiziert wurde. Das Urteilsdatum liegt davor.',
    alle: 'Fortlaufend nach Kalenderwochen',
  },
  gesetze: {
    neu:  'Alles, was in den letzten 30 Tagen publiziert wurde',
    alle: 'Fortlaufend nach Monaten des Inkrafttretens',
  },
};
for (const [w, text] of Object.entries(TEXTE[/egmr\.html$/.test(location.pathname) ? 'egmr' : document.documentElement.dataset.seite] || {})) {
  const a = document.querySelector(`#leiste a.neu[data-w="${w}"] .mut`);
  if (a) { a.textContent = text; a.classList.add('erkl'); }
}
'use strict';
const N3 = (() => {
  const NR = NEU.NR, STILE = { 11: 'Farbfelder', 12: 'Elegantes Blau', 13: 'Heute in Farbe', 14: 'Modern' };
  const FELDER = NR === 11;
  const LEGENDE = NR !== 12;
  const SPIEGEL = NR === 12;
  const AUSWAHL = NR === 14;
  const RECHTS = NR === 12 || NR === 14;
  const REIHE = ['öffR', 'PrivatR', 'StrafR', 'SozV', 'IntR', 'EMRK', 'Verw', 'Div', '?'];
  const $ = s => document.querySelector(s);
  function el(tag, attrs, ...kinder) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
    }
    for (const k of kinder) if (k !== null && k !== undefined && k !== false) e.append(k);
    return e;
  }
  const GROSS = s => s.charAt(0).toUpperCase() + s.slice(1);
  const merk = {
    lies: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    schreib: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* privat */ } } };
  const meldung = el('p', { class: 'nur-vorlesen', role: 'status' }), melde = text => { meldung.textContent = text; };
  document.body.append(meldung);
  const THEMEN = {
    1: 'Raumplanung und Bau, Umwelt, Enteignung, Führerausweis, Einbürgerung, politische Rechte, Datenschutz und Öffentlichkeitsprinzip, öffentliches Personal, Rechtshilfe in Strafsachen, Ermächtigung zur Strafverfolgung von Beamten',
    2: 'Ausländerrecht, Staatshaftung, Amtshilfe in Steuersachen, Wirtschaft und Berufe (z. B. Kartelle, Finanzmarktaufsicht, Anwälte), Beschaffungen, Bildung, Gesundheit, Tierschutz, Energie, Landwirtschaft und bäuerliches Bodenrecht',
    4: 'Vertragsrecht (z. B. Miete, Arbeit), Gesellschaftsrecht, Haftpflicht (auch öffentlicher Spitäler), Versicherungsvertrag, Marken und Patente, unlauterer Wettbewerb, Schiedsgerichte, Rechtsöffnung',
    5: 'ZGB (Personen-, Familien-, Erb- und Sachenrecht), Kindes- und Erwachsenenschutz, Schuldbetreibung und Konkurs',
    6: 'Schuldspruch und Strafe (auch Verkehrsdelikte), Landesverweisung, Zivilansprüche im Strafverfahren',
    7: 'Strafverfahren (z. B. Nichtanhandnahme, Einstellung, Haft, Ausstand, Entsiegelung), Straf- und Massnahmenvollzug, vereinzelt auch Schuldspruch und Strafe',
    8: 'Invaliden-, Unfall- und Arbeitslosenversicherung, Ergänzungsleistungen, Sozialhilfe, kantonale Sozialversicherung, Familienzulagen, Militärversicherung',
    9: 'Steuern und Abgaben, AHV, Invaliden- und Krankenversicherung, berufliche Vorsorge, Erwerbsersatz',
    12: 'Aufsicht über die Geschäftsführung von Bundesverwaltungs-, Bundesstraf- und Bundespatentgericht; Urteile werden hier nicht überprüft',
    13: 'Einzug von Gerichtskosten, Zugang zu archivierten Akten und Verwaltungsunterlagen des Bundesgerichts' };
  const HERKUNFT = { I: 'meist aus der I. und II. öffentlich-rechtlichen Abteilung', II: 'meist aus der I., II. und III. öffentlich-rechtlichen Abteilung', III: 'meist aus der I. und II. zivilrechtlichen Abteilung',
    IV: 'meist aus der I. und II. strafrechtlichen Abteilung', V: 'aus der III. und IV. öffentlich-rechtlichen Abteilung' };
  function themen(t) {
    const bge = t.s === 'BGE', nr = parseInt(t.num, 10), x = bge ? HERKUNFT[(t.g || '').split(' ')[1]] : t.s === 'BGer' && THEMEN[nr];
    return x ? el('span', { class: 'themen', text: NR === 12 ? '(' + x.replace(/\(/g, '[').replace(/\)/g, ']') + ')' : x, title: bge ? 'Die Teile I–V der amtlichen Sammlung ordnen nach Rechtsgebiet. Sie haben nichts mit der Nummer der Abteilung zu tun.'
      : nr > 9 ? null : 'Zuständig nach dem Reglement für das Bundesgericht, Stand 1.1.2027. Entscheidend ist, wo das Schwergewicht des Falls liegt; zum Ausgleich der Geschäftslast werden einzelne Fälle umgeteilt.' }) : null;
  }
  const FALSCH = /I(?:II|V)\. (ö)ffentlich-rechtliche Abteilung \(I{1,2}\. sozialrechtliche[^)]*\)/gi, richtig = (s, neun) => s.replace(FALSCH, (_, o) => `${neun ? 'III' : 'IV'}. ${o}ffentlich-rechtliche Abteilung`);
  function amtlich(roh) {
    const L = Array.isArray(roh) ? roh : roh.k || [], i = [];
    L.forEach((t, n) => { if (t.s === 'BGer' && /^[89][A-Z]/.test(t.num) && t.datum >= '2023') i.push(n); });
    const alt = i.map(n => L[n]), neun = t => t.num[0] === '9';
    for (const t of alt) { t.g = richtig(t.g || '', neun(t)); t.kopf = richtig(t.kopf || '', neun(t)); }
    [...alt.filter(neun), ...alt.filter(t => !neun(t))].forEach((t, j) => { L[i[j]] = t; });
    return roh;
  }
  function oben() {
    let y = 0;
    for (const e of [$('#kopf'), $('#zeit')]) if (e && getComputedStyle(e).position === 'sticky') y = Math.max(y, e.getBoundingClientRect().bottom);
    return y;
  }
  const leselinie = () => scrollY > 4 ? oben() + 40 : -Infinity;
  const rolle = d => { if (Math.abs(d) > 1) scrollTo({ top: Math.round(scrollY + d), behavior: 'instant' }); };
  function nachmessen(mit, ...E) {
    const r = new ResizeObserver(() => requestAnimationFrame(mit.messen)); E.forEach(e => r.observe(e));
  }
  function amOrt(s, tun) {
    const y = Math.max(s.getBoundingClientRect().top, oben() + 8);
    tun();
    rolle(s.getBoundingClientRect().top - y);
  }
  function anker(liste) {
    const o = oben(), b = scrollY > 4 && [...liste.querySelectorAll('details.kachel, h2 .klapp, .gruppe .klapp, .rang .klapp, section.ressort.zu')]
      .find(x => x.offsetParent && x.getBoundingClientRect().bottom > o + 8);
    if (!b) return () => {};
    const y = b.getBoundingClientRect().top - o;
    return () => {
      let z = b; while (z && !z.offsetParent) z = z.parentElement?.closest('section');
      if (z) rolle(z.getBoundingClientRect().top - oben() - (z === b ? y : 8));
    };
  }
  function ruhe(liste, tun) { const zurueck = anker(liste); tun(); zurueck(); }
  const gemessen = new WeakSet();
  function ausrichten(wo, alle) {
    if (!FELDER) return;
    const R = [...(wo.matches('.ressort') ? [wo] : wo.querySelectorAll('.ressort'))].filter(r => !r.classList.contains('zu') && r.offsetParent && (alle || !gemessen.has(r)));
    R.forEach(r => r.classList.remove('flach'));
    const flach = R.map(r => r.querySelector('.r-titel>.klapp').offsetHeight - [...r.children].slice(1).reduce((s, x) => s + x.offsetHeight, 0) > 70);
    R.forEach((r, i) => { r.classList.toggle('flach', flach[i]); gemessen.add(r); });
  }
  function linien(liste) {
    const r = document.createRange(), breite = (von, bis, links) => { r.setStartBefore(von); r.setEndAfter(bis); return Math.ceil(Math.max(0, ...[...r.getClientRects()].map(x => x.right)) - links); };
    const messen = () => {
      const M = [...liste.querySelectorAll('.gruppe')].filter(h => h.offsetParent).map(h => {
        const k = h.querySelector('.klapp'), t = k.querySelector('.themen'), n = k.querySelector('.mut'), links = h.getBoundingClientRect().left;
        const name = breite(k.firstChild, n, links), thema = t ? breite(t.firstChild, t.firstChild, links) : name;
        return [h, thema, Math.max(name, thema)];
      });
      for (const [h, lw, lt] of M) { h.style.setProperty('--lw', lw + 'px'); h.style.setProperty('--lt', lt + 'px'); }
    };
    new ResizeObserver(messen).observe(liste); document.fonts.ready.then(messen);
  }
  function suchstelle(box) {
    let war = null;
    const beiTreffern = () => !box.hidden && box.getBoundingClientRect().bottom > oben();
    return {
      merken() { if (!beiTreffern()) war = { y: scrollY, zurueck: anker($('#liste')), w: $('#leiste a.hier')?.dataset.w }; },
      beiTreffern, woche: () => war && beiTreffern() ? war.w : undefined,
      zeigen() { box.hidden = false; const r = box.getBoundingClientRect(); if (r.top < oben() || r.bottom > innerHeight) box.scrollIntoView({ block: 'start' }); },
      schliessen() {
        if (box.hidden) return;
        if (war && beiTreffern()) { box.hidden = true; scrollTo(0, war.y); war.zurueck(); }
        else ruhe($('#liste'), () => { box.hidden = true; });
      },
      vergessen() { war = null; }
    };
  }
  function auswahl(name) {
    const G = new Set(AUSWAHL && name ? (merk.lies(name) || '').split(' ').filter(Boolean) : []);
    return { G, an: () => G.size > 0, passt: ab => !G.size || G.has(ab),
      summe: (z, i) => [...G].reduce((s, ab) => s + (z[ab] ? z[ab][i] : 0), 0),
      pruefen: da => { for (const ab of [...G]) if (!da.has(ab)) G.delete(ab); if ([...da].every(x => G.has(x))) G.clear(); },
      waehle(ab, da) {
        if (!ab) G.clear(); else if (!G.delete(ab)) G.add(ab);
        if ([...da].every(x => G.has(x))) G.clear();
        merk.schreib(name, [...G].join(' '));
      } };
  }
  function zeitstrahl({ namen, beiGebiet }) {
    const wahl = el('div', { class: 'z-wahl' }), strahl = el('div', { class: 'z-strahl', tabindex: '-1' }), jahre = el('div', { class: 'z-jahre' });
    const legende = el('div', { class: 'z-legende', role: beiGebiet ? 'group' : null, 'aria-label': AUSWAHL ? 'Nach Rechtsgebiet auswählen' : beiGebiet ? 'Rechtsgebiete in allen Wochen auf- oder zuklappen' : null });
    const nav = el('nav', { id: 'zeit', 'aria-label': 'Zeitstrahl' }, wahl, LEGENDE ? legende : null, strahl, jahre);
    const halt = a => { const alt = strahl.querySelector('a[tabindex="0"]'); if (alt) alt.tabIndex = -1; if (a) a.tabIndex = 0; };
    $('#rahmen').before(nav);
    let hier = '', gezeigt = false, steht = false, rest = 0;
    const merke = () => { rest = strahl.scrollWidth - strahl.clientWidth - strahl.scrollLeft; };
    strahl.addEventListener('scroll', merke, { passive: true });
    new ResizeObserver(() => { if (rest < 40) strahl.scrollLeft = strahl.scrollWidth; else marke(hier); }).observe(strahl);
    function bauen(punkte, da) {
      const max = Math.max(1, ...punkte.map(p => p.n)), fokus = strahl.contains(document.activeElement) ? document.activeElement.dataset.w : null;
      strahl.replaceChildren();
      let jahr = '', reihe = null;
      for (const p of punkte) {
        if (p.jahr !== jahr) { jahr = p.jahr; reihe = el('div', { class: 'z-reihe' }); strahl.append(el('div', { class: 'z-jahr', 'data-j': jahr }, el('span', { class: 'z-jz', text: jahr }), reihe)); }
        const G = REIHE.filter(ab => p.gebiete && p.gebiete[ab]);
        const balken = el('span', { class: 'z-b', 'aria-hidden': 'true' });
        for (const ab of G) { const i = el('i', { 'data-ab': ab }); i.style.flexGrow = p.gebiete[ab]; balken.append(i); }
        if (!G.length && p.n) balken.append(el('i', {}));
        const a = el('a', { href: '#' + p.w, 'data-w': p.w, tabindex: '-1', 'aria-label': `${p.titel}: ${p.n} ${p.wort}`, class: [p.n ? '' : 'leer', p.kommend ? 'kommend' : '', p.heute ? 'heute' : ''].filter(Boolean).join(' ') || null,
          title: `${p.titel}\n${p.n} ${p.wort}` + (G.length > 1 ? '\n' + G.map(ab => `${namen[ab] || 'übrige'}: ${p.gebiete[ab]}`).join('\n') : '') },
          el('span', { class: 'z-n', text: String(p.n) }), balken, el('span', { class: 'z-t', text: p.kurz }));
        balken.style.setProperty('--h', (p.n / max).toFixed(4));
        reihe.append(a);
      }
      if (LEGENDE && !legende.childElementCount) for (const ab of mitKnopf(da)) {
        if (AUSWAHL && !legende.childElementCount) { const b = el('button', { class: 'z-g z-alle', type: 'button', text: 'Alle', title: 'Alle Rechtsgebiete zeigen' }); b.addEventListener('click', () => beiGebiet('')); legende.append(b); }
        const n = GROSS(namen[ab]);
        const b = el(beiGebiet ? 'button' : 'span', { class: 'z-g', type: beiGebiet ? 'button' : null, 'data-ab': ab, 'aria-label': n, 'aria-pressed': beiGebiet ? 'true' : null,
          title: beiGebiet && !AUSWAHL ? n + ' in allen Wochen zu- oder aufklappen' : null }, el('span', { class: 'z-gn', text: n }), el('span', { class: 'z-gk', text: ab, 'aria-hidden': 'true' }));
        if (beiGebiet) b.addEventListener('click', () => beiGebiet(ab, b.getAttribute('aria-pressed') === 'true'));
        legende.append(b);
      }
      legende.hidden = !legende.childElementCount;
      const J = [...strahl.querySelectorAll('.z-jahr')];
      jahre.replaceChildren(); jahre.hidden = J.length < 2 || J.length > 4;
      if (!jahre.hidden) for (const s of J.reverse()) {
        const b = el('button', { type: 'button', text: s.dataset.j, title: 'Zeitstrahl zum Jahr ' + s.dataset.j });
        b.addEventListener('click', () => { strahl.scrollLeft += s.getBoundingClientRect().left - strahl.getBoundingClientRect().left; halt(s.querySelector('a')); });
        jahre.append(b);
      }
      if (!wahl.childElementCount) for (const u of ['#leiste>a.neu', '#baende a']) {
        const g = el('div', {}); for (const a of document.querySelectorAll(u)) g.append(a.cloneNode(true)); if (g.childElementCount) wahl.append(g);
      }
      strahl.classList.toggle('leiste-fest', strahl.offsetHeight - strahl.clientHeight > 2);
      if (fokus) strahl.querySelector(`a[data-w="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
      gezeigt = false; marke(hier, steht); steht = true; merke();
    }
    function marke(id, still) {
      hier = id;
      for (const x of nav.querySelectorAll('a[data-w]')) { const an = x.dataset.w === id; x.classList.toggle('hier', an); if (an) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); }
      const b = strahl.querySelector('a.hier'), ziel = b || (gezeigt ? null : strahl.querySelector('a.heute') || strahl.querySelector('.z-jahr:last-child a:last-child'));
      if (!ziel) return;
      halt(ziel); gezeigt = true;
      if (still) return;
      const r = ziel.getBoundingClientRect(), q = strahl.getBoundingClientRect();
      if (r.left >= q.left && r.right <= q.right) return;
      const jahr = ziel.closest('.z-jahr'), ganz = jahr.offsetWidth <= strahl.clientWidth + 2;
      strahl.scrollLeft += ganz ? jahr.getBoundingClientRect().left - q.left : r.left - q.left - (q.width - r.width) / 2;
    }
    strahl.addEventListener('keydown', ev => {
      const A = [...strahl.querySelectorAll('a')], i = A.indexOf(ev.target);
      const n = { ArrowLeft: A[i - 1], ArrowRight: A[i + 1], Home: A[0], End: A[A.length - 1] }[ev.key];
      if (i < 0 || !n) return;
      ev.preventDefault(); ev.target.tabIndex = -1; n.tabIndex = 0; n.focus({ preventScroll: true }); NEU.inSicht(n);
    });
    const mitKnopf = da => da.size > 1 ? REIHE.filter(x => da.has(x) && namen[x] && x !== 'Verw' && x !== 'Div') : [];
    const gebiete = zu => { if (!AUSWAHL) legende.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(!zu.has(b.dataset.ab)))); };
    function gewaehlt(G) {
      if (!AUSWAHL) return;
      document.body.classList.toggle('auswahl', G.size > 0);
      for (const b of legende.querySelectorAll('button')) {
        const ab = b.dataset.ab, an = ab ? G.has(ab) : !G.size;
        b.setAttribute('aria-pressed', String(an));
        if (ab) b.title = !G.size ? `Nur ${GROSS(namen[ab])} zeigen` : !an ? GROSS(namen[ab]) + ' dazunehmen' : G.size > 1 ? GROSS(namen[ab]) + ' weglassen' : 'Wieder alle Rechtsgebiete zeigen';
      }
    }
    return { nav, bauen, marke, gebiete, gewaehlt, mitKnopf };
  }
  function lesepult(liste) {
    const gross = matchMedia('(min-width:1200px)');
    const knopf = (cls, label) => el('button', { type: 'button', class: cls, 'aria-label': label, title: label });
    const zurueck = knopf('p-pfeil p-zurueck', 'Vorheriger Eintrag (Pfeil links)'), vor = knopf('p-pfeil p-vor', 'Nächster Eintrag (Pfeil rechts)');
    const kopf = el('div', { class: 'p-kopf' }), box = el('div', { class: 'p-inhalt' }), zu = RECHTS ? knopf('p-pfeil p-zu', 'Schliessen (Escape)') : null;
    const p = el('aside', { id: 'pult', tabindex: '-1', 'aria-label': 'Lesepult' }, el('div', { class: 'p-leiste' }, zurueck, vor, zu), kopf, box);
    $('#rahmen').append(p);
    if (NR === 12) linien(liste);
    if ($('#fuss')) $('#haupt').append($('#fuss'));
    const schalter = el('input', { type: 'checkbox', id: 'pult-an', role: 'switch' });
    if (!RECHTS) $('.klappknoepfe').before(el('label', { class: 'schalter', id: 'pult-schalter', title: 'Einträge in der Liste aufklappen oder rechts daneben lesen' },
      el('span', { class: 'l', text: 'In der Liste öffnen' }), schalter, el('span', { class: 'spur', 'aria-hidden': 'true' }), el('span', { class: 'r', text: 'Lesepult' })));
    let k = null, inhalt = null, vonHand = false, taste = false, imPult = null;
    addEventListener('focusin', ev => { imPult = p.contains(ev.target) ? ev.target : null; });
    addEventListener('pointerdown', ev => { taste = false; if (!p.contains(ev.target)) imPult = null; });
    addEventListener('keydown', ev => { if (ev.key === 'Tab' || ev.key === 'Enter') taste = true; }, true);
    const an = () => (RECHTS || schalter.checked) && gross.matches;
    const imBild = x => { const r = x.getBoundingClientRect(); return x.offsetParent && r.bottom > oben() + 8 && r.top < innerHeight; };
    const alle = () => [...liste.querySelectorAll('details.kachel')].filter(x => x.offsetParent);
    function heim() {
      if (k) { if (inhalt) k.append(inhalt); k.classList.remove('gewaehlt'); k.querySelector('summary').removeAttribute('aria-current'); }
      k = inhalt = null;
    }
    function ueberschrift(n) {
      let z = (n.isConnected ? n : alle().find(imBild) || n).querySelector('summary');
      if (!z.offsetParent) { let s = n.closest('section.zu'); while (s && !s.offsetParent) s = s.parentElement.closest('section.zu'); z = s && s.querySelector('button.klapp'); }
      return z;
    }
    const hin = (z, zeigen) => { if (!z) return; z.focus({ preventScroll: true }); if (zeigen) (z.closest('details.kachel') || z).scrollIntoView({ block: 'nearest' }); };
    function leeren() {
      const n = k && p.contains(document.activeElement) && k; heim();
      if (n) hin(ueberschrift(n));
      vonHand = false; document.body.classList.remove('gelesen'); kopf.replaceChildren(); delete p.dataset.ab; p.classList.add('leer'); if (RECHTS) document.body.classList.remove('mit-pult'); knoepfe();
    }
    function nachbar(um) {
      const a = alle(); let i = a.indexOf(k);
      if (i < 0) {
        if (!k) return a[0];
        if (!k.isConnected) return um > 0 ? a.find(imBild) || a[0] : undefined;
        i = a.filter(x => k.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_PRECEDING).length - (um > 0 ? 1 : 0);
      }
      return a[i + um];
    }
    function knoepfe() {
      const f = document.activeElement; zurueck.disabled = !k || !nachbar(-1); vor.disabled = !k || !nachbar(1);
      if (f && f.disabled && p.contains(f)) p.focus({ preventScroll: true });
    }
    function zeige(n, hand) {
      heim(); k = n; vonHand = !!hand; k.open = false; document.body.classList.toggle('gelesen', vonHand);
      inhalt = k.querySelector(':scope>.inhalt');
      k.classList.add('gewaehlt'); k.querySelector('summary').setAttribute('aria-current', 'true');
      kopf.className = 'p-kopf ' + [...k.classList].filter(c => !/^(kachel|gewaehlt)$/.test(c)).join(' ');
      kopf.replaceChildren(...[...k.querySelector('summary').childNodes].map(x => x.cloneNode(true)));
      box.replaceChildren(inhalt);
      if (k.dataset.ab) p.dataset.ab = k.dataset.ab; else delete p.dataset.ab;
      p.setAttribute('aria-label', 'Lesepult: ' + (kopf.querySelector('.nr,.gesetz') || kopf).textContent);
      p.classList.remove('leer'); p.scrollTop = 0;
      if (k.holen) k.holen();
      knoepfe();
    }
    function oeffne(n) {
      if (document.body.classList.contains('mit-pult')) return zeige(n, true);
      amOrt(n, () => { document.body.classList.add('mit-pult'); zeige(n, true); });
    }
    function schliesse() {
      const n = k;
      if (imBild(n)) amOrt(n, leeren); else ruhe(liste, leeren);
      return n;
    }
    function weiter(um) {
      const n = nachbar(um); if (!n || !k) return;
      zeige(n, true); n.scrollIntoView({ block: 'nearest' });
      melde(p.getAttribute('aria-label'));
    }
    function erster() { if (an() && RECHTS) knoepfe(); else if (an()) { if (!k) { const n = alle()[0]; if (n) zeige(n, false); } knoepfe(); } }
    function stellen(breite) {
      const fokus = document.activeElement === document.body && imPult || document.activeElement, drin = fokus.closest?.('#pult, details.kachel>.inhalt');
      const offen = [...liste.querySelectorAll('details.kachel[open]')], z = offen.find(imBild) || offen[0], lese = an() ? z : vonHand && k;
      (lese && imBild(lese) ? f => amOrt(lese, f) : f => ruhe(liste, f))(() => {
        if (an()) {
          document.body.classList.toggle('mit-pult', !RECHTS || !!z);
          offen.forEach(x => { x.open = false; });
          if (z) zeige(z, true); else erster();
        } else {
          const x = vonHand && k; leeren(); document.body.classList.remove('mit-pult');
          if (x) x.open = true;
        }
        ausrichten(liste, true);
      });
      const ziel = fokus.offsetParent ? fokus : an() ? p : lese && lese.querySelector('summary');
      if (drin && ziel && document.activeElement !== fokus) ziel.focus({ preventScroll: true });
      if (breite === true && lese && !imBild(lese)) lese.scrollIntoView({ block: 'start' });
    }
    schalter.checked = !RECHTS && merk.lies('pult') !== 'aus';
    schalter.addEventListener('change', () => { merk.schreib('pult', schalter.checked ? 'an' : 'aus'); stellen(); });
    gross.addEventListener('change', () => { if (!matchMedia('print').matches && !(an() && k && document.body.classList.contains('mit-pult'))) stellen(true); });
    liste.addEventListener('click', ev => {
      const s = an() && ev.target.closest('details.kachel>summary');
      if (!s) return;
      ev.preventDefault();
      if (ev.detail > 1) return;
      if (RECHTS && s.parentElement === k) { schliesse(); return; }
      if (RECHTS) oeffne(s.parentElement); else zeige(s.parentElement, true);
      if (ev.detail === 0) p.focus({ preventScroll: true });
    });
    if (RECHTS) {
      const zumEintrag = () => {
        hin(ueberschrift(schliesse()), taste);
      };
      zu.addEventListener('click', zumEintrag);
      addEventListener('keydown', ev => { if (ev.key === 'Escape' && k && an() && !ev.defaultPrevented && !ev.target.closest?.('input,textarea,select')) zumEintrag(); });
    } else p.addEventListener('keydown', ev => { if (ev.key === 'Escape' && k) k.querySelector('summary').focus(); });
    p.addEventListener('keydown', ev => {
      if (ev.key !== 'Tab' || !ev.shiftKey || !k || (ev.target !== p && ev.target !== p.querySelector('.p-leiste button:not(:disabled)'))) return;
      ev.preventDefault(); hin(ueberschrift(k), true);
    });
    zurueck.addEventListener('click', () => weiter(-1)); vor.addEventListener('click', () => weiter(1));
    addEventListener('keydown', ev => {
      if (!an() || ev.defaultPrevented || ev.ctrlKey || ev.altKey || ev.metaKey || ev.shiftKey || ev.target.closest?.('input,textarea,select,.z-strahl')) return;
      if (ev.key === 'ArrowLeft') weiter(-1); else if (ev.key === 'ArrowRight') weiter(1);
    });
    if (an() && !RECHTS) document.body.classList.add('mit-pult');
    let breit = 0;
    const neuAusrichten = () => ruhe(liste, () => ausrichten(liste, true));
    if (FELDER) new ResizeObserver(() => { if (breit !== liste.clientWidth) { breit = liste.clientWidth; neuAusrichten(); liste.getBoundingClientRect(); } }).observe(liste);
    if (FELDER) document.fonts.ready.then(neuAusrichten);
    leeren();
    const offen = () => RECHTS ? k : null;
    const mitnehmen = () => { const da = !!offen()?.isConnected; if (da) k.scrollIntoView({ block: 'nearest' }); return da; };
    return { an, leeren, erster, knoepfe, offen, mitnehmen };
  }
  function stilwahl() {
    const g = el('span', { class: 'stilwahl', role: 'group', 'aria-label': 'Stil der Seite' }, el('span', { class: 'mut', text: 'Stil' }));
    for (const [n, name] of Object.entries(STILE)) {
      if (![11, 12, 14, NR].includes(+n)) continue;
      const b = el('button', { type: 'button', 'aria-pressed': String(+n === NR), text: name });
      b.addEventListener('click', () => { merk.schreib('stil', n); if (+n !== NR) location.reload(); });
      g.append(b);
    }
    $('#werkzeug').append(el('span', { class: 'anzeige' }, g, ...ANZEIGE.knoepfe()));
  }
  return { NR, FELDER, LEGENDE, SPIEGEL, AUSWAHL, RECHTS, REIHE, themen, amtlich, auswahl, melde, leselinie, nachmessen, suchstelle, amOrt, ruhe, ausrichten, zeitstrahl, lesepult, stilwahl };
})();
'use strict';
(() => {
  const STAPEL = 20;
  const VORLAUF = '1600px';
  const EIMER = 1024;
  const $ = s => document.querySelector(s);
  const B = 'd/' + (document.body.dataset.bereich || 'bund') + '/';
  const GEBIET = { 'öffR': 'öffentliches Recht', PrivatR: 'Privatrecht', StrafR: 'Strafrecht',
    SozV: 'Sozialversicherungsrecht', Verw: 'Gerichtsverwaltung', EMRK: 'Menschenrechte (EMRK)', Div: 'übrige' };
  const liste = $('#liste'), waechter = $('#waechter'), ende = $('#ende'), trefferBox = $('#treffer');
  const LEIT = t => t.s === 'BGE' || !!(t.bezug && String(t.bezug.id).startsWith('CH_BGE'));
  let nurBGE = false, allesZu = false, gruppenZu = false;
  try { nurBGE = localStorage.getItem('filter') === 'bge'; } catch (e) { /* privat */ }
  const filterAn = () => nurBGE && (document.body.dataset.bereich || 'bund') === 'bund';
  const auswahl = N3.auswahl((document.body.dataset.bereich || 'bund') === 'bund' ? 'gebiete' : '');
  const cache = new Map();
  async function json(pfad) {
    if (!cache.has(pfad)) cache.set(pfad, fetch(pfad, { cache: 'no-cache' }).then(r => {
      if (!r.ok) throw new Error(pfad + ': ' + r.status);
      return r.json();
    }));
    return cache.get(pfad);
  }
  function el(tag, attrs, ...kinder) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
    }
    for (const k of kinder) if (k !== null && k !== undefined && k !== false) e.append(k);
    return e;
  }
  const GROSS = s => s.charAt(0).toUpperCase() + s.slice(1);
  const datumDe = d => d && d.length >= 10 ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : (d || '');
  const FELDER = N3.FELDER;
  const gebietZu = new Set();
  function titelTeile(t) {
    const m = t.match(/^(KW \d+) · (.+)$/) || t.match(/^(\p{L}+) (\d{4})$/u);
    return m ? [el('span', { class: 'w1', text: m[1] }), ' ', el('span', { class: 'w2', text: m[2] }), ' '] : [el('span', { class: 'w0', text: t }), ' '];
  }
  function kachel(t) {
    if (behalten && behalten.id === 'k-' + t.id) { const b = behalten; behalten = null; if (pult.an()) b.open = false; return b; }
    const seite = 'e/' + encodeURIComponent(t.id) + '.html';
    const K = NEU.kurzTeile(t, el);
    const kopfzeile = el('summary', {},
      el('b', { class: 'nr', text: t.num }), ' ',
      el('span', { class: 'mut dat', text: datumDe(t.datum) }), ' ',
      el('span', { class: 'marken' },
      t.ab ? el('span', { class: 'marke-s ab-' + t.ab, title: (GEBIET[t.ab] || t.ab) + ' · ' + (t.g || ''), text: t.ab }) : null,
      LEIT(t) ? el('span', { class: 'marke-s bge', title: t.s === 'BGE' ? 'Leitentscheid (BGE)' : 'Leitentscheid, publiziert als ' + t.bezug.num,
                             text: t.s === 'BGE' ? 'BGE' : t.bezug.num }) : el('span', { class: 'marke-s' + (t.s === 'OGer ZH' ? ' oger' : t.s === 'HGer ZH' ? ' hger' : ''), text: t.s,
                             title: t.s === 'OGer ZH' ? 'Obergericht des Kantons Zürich' : t.s === 'HGer ZH' ? 'Handelsgericht des Kantons Zürich' : '' }),
      t.sprache && t.sprache !== 'de' ? el('span', { class: 'marke-s', text: t.sprache }) : null,
      t.zf ? el('span', { class: 'marke-s zf', title: 'mit Zusammenfassung', text: 'Zusammenfassung' }) : null,
      t.eo ? el('span', { class: 'marke-s eo', title: 'mit Einordnung in Rechtsprechung und Lehre', text: 'Einordnung' }) : null,
      t.wz ? el('span', { class: 'marke-s wz-' + t.wz[0].farbe, title: t.wz[0].titel + ' (Zuordnung ' + t.wz[0].grad + ')',
                          text: '→ BGer ' + t.wz[0].num }) : null),
      el('span', { class: 'kurz' + (t.regeste && t.kurz && t.regeste.startsWith(t.kurz.replace(/…?[“"]?$/, '').slice(0, 60)) ? ' doppelt' : '') + (K.ohne ? ' ohne' : '') + (K.zitat ? ' zitat' : ''), lang: K.lang }, ...K.teile));
    const inhalt = el('div', { class: 'inhalt' },
      el('p', { class: 'i-titel' }, el('b', { text: t.num }), ' ', el('span', { class: 'mut', text: datumDe(t.datum) })),
      el('p', { class: 'mut klein i-kopf', text: (t.g || '') + ' · ' + t.kopf }));
    const teile = el('div', { class: 'i-teile' });
    const teil = (cls, ...k) => { const s = el('div', { class: 'i-teil ' + cls }, ...k.filter(Boolean)); teile.append(s); return s; };
    for (const w of t.wz || []) {
      const ziel = w.link ? el('a', { href: w.link, text: 'Urteil ' + w.num + ' vom ' + datumDe(w.datum) })
                          : document.createTextNode('Urteil ' + w.num + ' vom ' + datumDe(w.datum));
      inhalt.append(el('p', { class: 'wz wz-' + w.farbe }, el('b', { text: w.titel + ': ' }), ziel,
        el('span', { class: 'klein', text: ' (Zuordnung ' + w.grad + ')' })));
    }
    if (t.wz_keiner) inhalt.append(el('p', { class: 'mut klein', text: 'Kein Weiterzug ans Bundesgericht gefunden (nicht abschliessend; Rechtskraft selbst prüfen).' }));
    if (t.regeste) teil('i-gegenstand', el('h4', { text: t.titel_r }), t.notiz_r ? el('p', { class: 'mut klein', text: t.notiz_r }) : null,
      el('p', { text: t.regeste }));
    if (t.dispositiv || t.dispositiv_de) teil('i-spruch',
      t.dispositiv ? el('h4', { text: 'Ergebnis: Urteilsspruch (wörtlich)' }) : null, t.dispositiv ? el('p', { text: '„' + t.dispositiv.trim() + '“' }) : null,
      t.dispositiv_de ? el('p', { class: 'zu-deutsch', text: 'Zu Deutsch: ' + t.dispositiv_de }) : null);
    if (t.zf && t.zf.de) {
      teil('i-zf', el('h4', { text: 'Zusammenfassung' }), ...gegliedert(t.zf.de), t.zf_info ? el('p', { class: 'mut klein', text: t.zf_info }) : null);
    } else {
      teil('i-zf', el('p', { class: 'mut klein', text: 'Keine Zusammenfassung vorhanden.' }));
    }
    inhalt.append(teile);
    if (t.eo) inhalt.append(el('p', {}, el('a', { href: seite + '#einordnung', text: 'Einordnung lesen: Stand vorher, Entscheid, Bedeutung' })));
    const links = el('p', { class: 'links' }, el('a', { href: seite, text: 'Entscheid lesen' }));
    if (t.bezug) {
      const a = el('a', { href: 'e/' + encodeURIComponent(t.bezug.id) + '.html', text: t.bezug.num });
      const d = t.bezug.datum ? t.bezug.datum.split('-').reverse().join('.') : '';
      inhalt.append(t.bezug.bge
        ? el('p', { class: 'bezug' }, 'Als Leitentscheid publiziert: ', a)
        : el('p', { class: 'bezug' }, 'Zugrunde liegendes Urteil: ', a, ` vom ${d} (${t.bezug.kw})` +
            (t.bezug.wochen !== undefined ? ` · als BGE erschienen nach ${t.bezug.wochen} Wochen` : '')));
    }
    if (t.orig) links.append(el('a', { href: t.orig, rel: 'noopener noreferrer', text: 'Original (Gericht)' }));
    inhalt.append(links);
    return el('details', { class: 'kachel' + (LEIT(t) ? ' leit' : ''), id: 'k-' + t.id, 'data-ab': t.ab || null }, kopfzeile, inhalt);
  }
  let themenNr = 0;
  let quellen = [], pos = 0, puffer = [], gitter = null, block = null, laedt = false, lauf = 0, gruppiert = false, letzteG = null, ressorts = null;
  let behalten = null, behaltenW = '', still = false;
  let gerueckt = null;
  const noch = () => behalten && (puffer.some(t => behalten.id === 'k-' + t.id) || quellen.slice(pos, pos + 3).some(q => q.w === behaltenW));
  function kopf(tag, attrs, ...kinder) {
    return el(tag, attrs, el('button', { type: 'button', class: 'klapp', 'aria-expanded': 'true' }, ...kinder));
  }
  function sektion(cls, ab) {
    const zu = cls === 'ressort' ? gebietZu.has(ab) : FELDER ? cls === 'gruppe-block' && gruppenZu : allesZu || (cls === 'gruppe-block' && (gruppenZu || gebietZu.has(ab)));
    return el('section', { class: cls + (zu ? ' zu' : ''), 'data-ab': ab || null });
  }
  const anfang = s => { if (s.classList.contains('zu')) s.querySelector('button.klapp').setAttribute('aria-expanded', 'false'); return s; };
  function feld(t) {
    const ab = t.ab || '?', da = [...ressorts.children].find(x => x.dataset.ab === ab);
    if (da) return da;
    const alle = [t, ...puffer].filter(x => (x.ab || '?') === ab), je = new Map();
    for (const x of alle) je.set(x.g, (je.get(x.g) || 0) + 1);
    const r = sektion('ressort', ab);
    r.append(kopf('h3', { class: 'r-titel', title: 'Dieses Feld zu- oder aufklappen' }, el('span', { class: 'r-name', text: GROSS(GEBIET[ab] || 'übrige').replace('versicherungsrecht', 'versicherungs\u00ADrecht') }), ' ', el('span', { class: 'mut', text: `(${alle.length})` }),
      el('span', { class: 'r-teile', text: [...je].map(([g, n]) => `${g} (${n})`).join(' · ') })));
    ressorts.insertBefore(anfang(r), [...ressorts.children].find(x => N3.REIHE.indexOf(x.dataset.ab) > N3.REIHE.indexOf(ab)) || null);
    return r;
  }
  async function mehr() {
    if (laedt) return;
    laedt = true;
    const meinLauf = lauf;
    try {
      let n = 0;
      while (n < STAPEL || (FELDER && puffer.length) || noch()) {
        if (!puffer.length) {
          if (pos >= quellen.length) {
            ende.hidden = false;
            if (auswahl.an() && quellen.length && !liste.querySelector('section.block, p:not(.mehr-oben)')) liste.append(el('p', { class: 'mut', text: (filterAn() ? 'Keine Leitentscheide (BGE)' : 'Keine Entscheide') + ' in dieser Auswahl.' }));
            break;
          }
          const q = quellen[pos++];
          if ((auswahl.an() || filterAn()) && !q.immer && proGebiet[q.w] && !zahl(q)) continue;
          const roh = N3.amtlich(await json(q.datei));
          if (meinLauf !== lauf) return;
          const alleK = Array.isArray(roh) ? roh : roh.k;
          const vor = filterAn() ? alleK.filter(LEIT) : alleK, daten = vor.filter(t => auswahl.passt(t.ab));
          if ((filterAn() || auswahl.an()) && !daten.length && !q.immer) continue;
          gruppiert = !!q.gruppiert; letzteG = null;
          block = sektion('block');
          block.append(kopf('h2', { class: 'woche', 'data-w': q.w }, ...titelTeile(q.titel),
            el('span', { class: 'mut', text: auswahl.an() ? `(${daten.length} von ${vor.length}${filterAn() ? ' BGE' : ''})` : `(${filterAn() ? daten.length + ' BGE' : (q.n ?? roh.gesamt ?? daten.length)})` })));
          if (!Array.isArray(roh) && roh.gebaut)
            block.append(el('p', { class: 'mut klein', text: (roh.abruf ? 'Stand ' + datumDe(roh.abruf.slice(0, 10)) + '. ' : '') +
              'Gezeigt werden die Entscheide, die in den 7 Tagen bis zum ' + datumDe(roh.gebaut.slice(0, 10)) +
              ' neu publiziert wurden, unabhängig vom Datum des Urteils.' }));
          if (!filterAn() && !Array.isArray(roh) && roh.gesamt > alleK.length)
            block.append(el('p', { class: 'mut klein', text: auswahl.an() ? `Ausgewählt aus den ${alleK.length} zuletzt publizierten von insgesamt ${roh.gesamt}.` : `Gezeigt ${daten.length} von ${roh.gesamt} (die zuletzt publizierten).` }));
          gitter = el('div', { class: 'gitter' });
          ressorts = el('div', { class: 'ressorts' });
          block.append(gitter); if (FELDER) block.append(ressorts);
          block.classList.toggle('band', String(q.w).startsWith('bge-'));
          liste.append(block);
          anfang(block);
          puffer = daten.slice();
          if (!puffer.length) gitter.append(el('p', { class: 'mut', text: (filterAn() ? 'Keine Leitentscheide (BGE)' : 'Keine Entscheide') + (auswahl.an() ? ' in dieser Auswahl.' : '.') }));
        }
        const t = puffer.shift();
        if (t && gruppiert && t.g !== letzteG) {
          letzteG = t.g;
          const anzahl = puffer.filter(x => x.g === t.g).length + 1;
          const gb = sektion('gruppe-block', t.ab);
          gb.append(kopf(FELDER ? 'h4' : 'h3', { class: 'gruppe' },
            t.ab ? el('span', { class: 'marke-s ab-' + t.ab, text: t.ab }) : null, ' ' + t.g + ' ',
            el('span', { class: 'mut', text: `(${anzahl})` }), ' ', N3.themen(t)));
          const th = gb.querySelector('.themen');
          if (th) {
            th.id = 'themen-' + ++themenNr;
            const b = gb.querySelector('button.klapp'); b.setAttribute('aria-label', `${t.g} (${anzahl})`); b.setAttribute('aria-describedby', th.id);
          }
          gitter = el('div', { class: 'gitter' });
          gb.append(gitter);
          (FELDER ? feld(t) : block).append(anfang(gb));
        }
        if (t) { gitter.append(kachel(t)); n++; }
      }
    } catch (err) {
      if (meinLauf === lauf) liste.append(el('p', { class: 'warn', text: 'Laden fehlgeschlagen: ' + err.message }));
    } finally {
      if (meinLauf === lauf) laedt = false;
    }
    if (meinLauf === lauf) {
      N3.ausrichten(liste);
      if (still && scrollY < 3 && !stelle.beiTreffern() && pult.mitnehmen()) gerueckt = { w: decodeURIComponent(location.hash.slice(1)) || 'alle', y: scrollY };
      mit.messen();
      if (still) N3.melde(liste.querySelector('h2.woche')?.textContent || liste.textContent);
      still = false;
      pult.erster();
      pruefen();
    }
  }
  const beobachter = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) mehr(); }, { rootMargin: VORLAUF });
  beobachter.observe(waechter);
  function pruefen() {
    if (!ende.hidden) return;
    if (waechter.getBoundingClientRect().top < innerHeight + 1600) requestAnimationFrame(mehr);
    else { beobachter.unobserve(waechter); beobachter.observe(waechter); }
  }
  function starten(neueQuellen, vorher, gruppenAnfangsZu) {
    lauf++; laedt = false;
    if (!behalten) pult.leeren();
    gerueckt = null; stelle.vergessen();
    if (allesZu) { gebietZu.clear(); zeit.gebiete(gebietZu); }
    allesZu = false; gruppenZu = !!gruppenAnfangsZu;
    quellen = neueQuellen; pos = 0; puffer = []; gitter = null; mit.neu();
    liste.replaceChildren();
    ende.hidden = true;
    if (vorher) liste.append(el('p', { class: 'mehr-oben' }, vorher));
    scrollTo(0, 0);
    mehr();
  }
  let wochen = [], baende = [], seitJahr = 0, proGebiet = {}, vorhanden = new Set();
  const wochenQuelle = w => ({ w: w.w, titel: w.titel, n: w.n, datei: B + 'w/' + w.w + '.json', gruppiert: true });
  function markieren(id) {
    document.querySelectorAll('#leiste a').forEach(a => a.classList.toggle('hier', a.dataset.w === id));
    const a = document.querySelector(`#leiste a[data-w="${CSS.escape(id)}"]`);
    if (a && !still) NEU.inSicht(a);
    zeit.marke(id, still);
    if (spiegel) {
      const q = quellen.find(x => x.w === id), w = wochen.find(x => x.w === id) || q;
      if (w) spiegel.replaceChildren(...titelTeile(id === 'neu' ? 'Letzte Woche' : w.titel.split(' – ')[0]));
    }
  }
  const spiegel = N3.SPIEGEL ? el('p', { id: 'spiegel', 'aria-hidden': 'true' }) : null;
  if (spiegel) $('#gerichte').after(spiegel);
  const zeit = N3.zeitstrahl({ namen: GEBIET, beiGebiet: N3.AUSWAHL ? waehle : gebiet });
  const pult = N3.lesepult(liste);
  function gespeicherterFilter() { try { return localStorage.getItem('filter') === 'bge'; } catch (e) { return false; } }
  function filterFuerAnsicht(an) {
    if (nurBGE === an) return;
    nurBGE = an;
    const s = document.getElementById('nur-bge'); if (s) s.checked = an;
    wochenLeiste();
  }
  function zeigeWoche(id) {
    document.body.classList.remove('auf');
    const istBand = baende.some(b => b.w === id);
    if (!zeigeWoche.vonSchalter) filterFuerAnsicht(istBand ? true : gespeicherterFilter());
    if (id === 'neu') {
      markieren('neu');
      starten([{ w: 'neu', titel: 'Publiziert in der letzten Woche', datei: B + 'neu.json', gruppiert: true, immer: true }], null, false);
      return;
    }
    if (id === 'alle' || !id) {
      markieren('alle');
      starten(wochen.map(wochenQuelle), null, false);
      return;
    }
    const band = baende.find(b => b.w === id);
    if (band) {
      markieren(band.w);
      starten([{ w: band.w, titel: band.titel + ' – Leitentscheide, nach Teil und Seite', n: band.n, datei: B + 'w/' + band.w + '.json', gruppiert: true, immer: true }],
        el('span', { class: 'beschreibung', text: bandText(band) }), false);
      return;
    }
    let i = wochen.findIndex(w => w.w === id);
    if (i < 0) i = 0;
    markieren(wochen[i] ? wochen[i].w : '');
    const vorher = i > 0 ? el('button', { class: 'knopf', type: 'button', text: '↑ Neuere Woche (' + wochen[i - 1].titel + ')' }) : null;
    if (vorher) vorher.addEventListener('click', () => { location.hash = wochen[i - 1].w; });
    const Q = wochen.slice(i).map(wochenQuelle);
    if (auswahl.an() && Q.length) Q[0].immer = true;
    starten(Q, vorher, false);
  }
  function nachHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    behalten = null; still = false;
    zeigeWoche(h || 'alle');
  }
  const mit = NEU.mitlaufen(liste, markieren, N3.leselinie); N3.nachmessen(mit, liste, trefferBox);
  const stelle = N3.suchstelle(trefferBox);
  const BGE_RX = /\b(?:BGE|ATF|DTF)\s*(\d{2,3})\s+(I[ab]?|II|III|IV|V|VI)\s+(\d{1,4})\b/i;
  const NR_RX = /(?:^|[^\w/.])(\d{1,2}[A-Z]{1,2}|[A-Z]{1,2})[ _.\-](\d{1,5})\/(\d{4}|\d{2})(?![\d/])/i;
  const E_RX = /\b(?:E\.|Erw\.|consid\.|cons\.|E)\s*(\d+(?:\.\d+)*[a-z]{0,2})\b/i;
  function fnv(s) {
    let h = 0x811c9dc5;
    for (const b of new TextEncoder().encode(s)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  const woerter = t => [...new Set((t.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .filter(w => w.length >= 2 && w.length <= 40))];
  const dekodieren = s => { let v = 0; return s.split(',').map(x => (v += parseInt(x, 36))); };
  function nummernSchluessel(q) {
    const k = [];
    const b = q.match(BGE_RX);
    if (b) {
      let teil = b[2].toUpperCase();
      teil = teil === 'IA' ? 'Ia' : teil === 'IB' ? 'Ib' : teil;
      k.push(`${parseInt(b[1], 10)} ${teil} ${parseInt(b[3], 10)}`);
    }
    const z = q.trim().match(/^([a-z]{2})\s?(\d{6})(?:-[a-z0-9]+)?$/i);
    if (z) k.push(z[1].toUpperCase() + z[2]);
    const n = q.match(NR_RX);
    if (n) {
      let j = parseInt(n[3], 10);
      if (n[3].length === 2) j += j >= 50 ? 1900 : 2000;
      k.push(`${n[1].toUpperCase()}|${parseInt(n[2], 10)}|${j}`);
    }
    return k;
  }
  function trefferZeigen(kopf, eintraege, zusatz) {
    stelle.merken();
    trefferBox.replaceChildren(el('b', { text: kopf }));
    if (zusatz) trefferBox.append(el('p', { class: 'mut klein', text: zusatz }));
    if (eintraege.length) trefferBox.append(el('ol', {}, ...eintraege));
    const zu = el('button', { class: 'knopf', type: 'button', text: 'Suche schliessen' });
    zu.addEventListener('click', () => { stelle.schliessen(); $('#q').value = ''; });
    trefferBox.append(zu);
    stelle.zeigen();
  }
  let suchLauf = 0;
  async function suchen(q) {
    q = q.trim();
    const meinLauf = ++suchLauf;
    if (!q) { stelle.schliessen(); return; }
    const em = q.match(E_RX);
    const erw = em && (BGE_RX.test(q) || NR_RX.test(q)) ? '#E' + em[1] : '';
    const schluessel = nummernSchluessel(q);
    if (schluessel.length) {
      const nr = await json('s/nr.json');
      if (meinLauf !== suchLauf) return;
      const hits = schluessel.flatMap(k => nr[k] || []);
      if (hits.length === 1) { location.href = 'e/' + encodeURIComponent(hits[0][0]) + '.html' + erw; return; }
      if (hits.length) {
        trefferZeigen(hits.length + ' Treffer für die Nummer', hits.map(h =>
          el('li', {}, el('a', { href: 'e/' + encodeURIComponent(h[0]) + '.html' + erw, text: h[1] }))));
        return;
      }
      trefferZeigen('Nummer nicht gefunden', [], 'Die Seite enthält zurzeit nur Entscheide ab ' +
        ((await json('d/stand.json')).seit || '2026') + '. Es folgt die Wortsuche.');
    }
    const [haeufig, docs] = await Promise.all([json('s/haeufig.json'), json('s/docs.json')]);
    if (meinLauf !== suchLauf) return;
    const hset = new Set(haeufig);
    const alle = woerter(q);
    const genutzt = alle.filter(w => !hset.has(w));
    const ignoriert = alle.filter(w => hset.has(w));
    if (!genutzt.length) {
      trefferZeigen('Keine verwertbaren Suchwörter', [], ignoriert.length ? 'Zu häufig, nicht indexiert: ' + ignoriert.join(', ') : '');
      return;
    }
    const listen = await Promise.all(genutzt.map(async w => {
      const eimer = await json('s/t/' + (fnv(w) % EIMER).toString(16).padStart(3, '0') + '.json');
      return eimer[w] ? dekodieren(eimer[w]) : [];
    }));
    if (meinLauf !== suchLauf) return;
    listen.sort((a, b) => a.length - b.length);
    let menge = new Set(listen[0]);
    for (const l of listen.slice(1)) { const s = new Set(l); menge = new Set([...menge].filter(x => s.has(x))); }
    const ids = [...menge].sort((a, b) => (docs[b][2] > docs[a][2] ? 1 : docs[b][2] < docs[a][2] ? -1 : 0));
    const MAX = 200;
    const zusatz = ['Ganze Wörter, alle müssen vorkommen (Volltext, Regeste, Zusammenfassung). Neueste zuerst.',
      ignoriert.length ? 'Zu häufig, nicht berücksichtigt: ' + ignoriert.join(', ') + '.' : '',
      ids.length > MAX ? `Gezeigt die ${MAX} neuesten.` : ''].filter(Boolean).join(' ');
    trefferZeigen(ids.length + ' Treffer', ids.slice(0, MAX).map(i => {
      const d = docs[i];
      return el('li', {}, el('a', { href: 'e/' + encodeURIComponent(d[0]) + '.html', text: d[1] }), ' ',
        el('span', { class: 'mut', text: datumDe(d[2]) + ' · ' + d[3] }),
        d[4] ? el('div', { class: 'klein', text: d[4] + (d[4].length >= 140 ? '…' : '') }) : null);
    }), zusatz);
  }
  let warte;
  $('#suche').addEventListener('submit', ev => { ev.preventDefault(); clearTimeout(warte); suchen($('#q').value); });
  $('#q').addEventListener('input', () => {
    clearTimeout(warte);
    const v = $('#q').value;
    if (!v.trim()) { stelle.schliessen(); return; }
    if (v.trim().length >= 3) warte = setTimeout(() => suchen(v), 450);
  });
  NEU.ruhig(liste);
  N3.stilwahl();
  if (FELDER) NEU.tafel($('#leiste-knopf'), '');
  try { if (!FELDER && localStorage.getItem('leiste') === 'zu') document.body.classList.add('zu'); } catch (e) { /* privat */ }
  if (!FELDER) $('#leiste-knopf').addEventListener('click', () => {
    if (matchMedia('(max-width:800px)').matches) { document.body.classList.toggle('auf'); return; }
    const zu = document.body.classList.toggle('zu');
    try { localStorage.setItem('leiste', zu ? 'zu' : 'auf'); } catch (e) { /* privat */ }
  });
  function bandText(b) {
    const nr = b.w.replace('bge-', ''), jahr = String(parseInt(nr, 10) + 1874);
    const ab = seitJahr && parseInt(jahr, 10) - 1 < seitJahr;
    return `Alle Leitentscheide, die das Bundesgericht ${jahr} in der amtlichen Sammlung publiziert hat (BGE Band ${nr}), ` +
      `in der amtlichen Fassung mit Regeste, geordnet nach Teil (Rechtsgebiet) und Seite. ` +
      (ab ? `Viele beruhen auf Urteilen aus dem Vorjahr; diese fehlen unter «Alle Entscheide», weil die Seite dort erst mit dem ` +
            `1.1.${seitJahr} beginnt. ` : '') +
      `Der Schieber «Nur Leitentscheide (BGE)» zeigt dagegen unter «Alle Entscheide» die Urteile in der Fassung des Urteils, ` +
      `nach Kalenderwoche, die später als BGE publiziert wurden.`;
  }
  const zahl = x => auswahl.an() && proGebiet[x.w] ? auswahl.summe(proGebiet[x.w], filterAn() ? 1 : 0) : !filterAn() ? x.n : proGebiet[x.w] ? Object.values(proGebiet[x.w]).reduce((s, z) => s + z[1], 0) : x.nl || 0;
  const wort = n => (filterAn() ? 'Leitentscheid' : 'Entscheid') + (n === 1 ? '' : 'e');
  function wochenLeiste() {
    const ul = $('#wochen');
    ul.replaceChildren();
    let jahr = '', ulj = ul;
    for (const x of wochen) {
      const j = x.w.slice(0, 4);
      if (j !== jahr) { jahr = j; ulj = el('ul'); ul.append(el('li', { class: 'jahr' }, el('span', { class: 'jz', text: j }), ulj)); }
      const n = zahl(x);
      const [kw, zeit] = x.titel.replace(/\.\d{4}$/, '.').split(' · ');
      const a = el('a', { href: '#' + x.w, 'data-w': x.w, class: n ? null : 'leer', title: `${kw} · ${zeit} – ${n} ${wort(n)}` },
        el('span', { class: 't' }, el('span', { class: 'vor', text: 'KW ' }), kw.replace('KW ', '')), el('span', { class: 'zeit', text: zeit }), el('span', { class: 'n', text: String(n) }));
      ulj.append(el('li', {}, a));
    }
    zeit.bauen([...wochen].reverse().map(x => ({ w: x.w, jahr: x.w.slice(0, 4), kurz: String(+x.w.slice(-2)), titel: x.titel, wort: wort(zahl(x)), n: zahl(x),
      gebiete: Object.fromEntries(Object.entries(proGebiet[x.w] || {}).filter(([ab]) => auswahl.passt(ab)).map(([ab, z]) => [ab, z[filterAn() ? 1 : 0]])) })), vorhanden);
    zeit.gewaehlt(auswahl.G);
  }
  const schalter = $('#nur-bge');
  if ((document.body.dataset.bereich || 'bund') !== 'bund') $('#bge-schalter').hidden = true;
  schalter.checked = nurBGE;
  schalter.addEventListener('change', () => {
    nurBGE = schalter.checked;
    const id = decodeURIComponent(location.hash.slice(1));
    if (!baende.some(b => b.w === id)) { try { localStorage.setItem('filter', nurBGE ? 'bge' : 'alle'); } catch (e) { /* privat */ } }
    wochenLeiste();
    zeigeWoche.vonSchalter = true; try { nachHash(); } finally { zeigeWoche.vonSchalter = false; }
    markieren(decodeURIComponent(location.hash.slice(1)) || 'alle');
  });
  function klappen(s, zu) {
    s.classList.toggle('zu', zu);
    const b = s.querySelector(':scope > :is(h2, h3, h4) > button.klapp');
    if (b) b.setAttribute('aria-expanded', String(!zu));
  }
  liste.addEventListener('click', ev => {
    const b = ev.target.closest('button.klapp');
    if (!b) return;
    const s = b.closest('section');
    N3.amOrt(s, () => { klappen(s, !s.classList.contains('zu')); N3.ausrichten(s, s.matches('.ressort')); });
    nachKlappen();
  });
  function nachKlappen() { zeit.gebiete(gebietZu); pult.erster(); pruefen(); }
  function gebiet(ab, zu) {
    if (zu) gebietZu.add(ab); else gebietZu.delete(ab);
    N3.ruhe(liste, () => {
      if (!zu && allesZu && !FELDER) liste.querySelectorAll('section.block').forEach(s => klappen(s, false));
      if (!zu) { allesZu = false; if (!FELDER) gruppenZu = false; }
      liste.querySelectorAll(`section.${FELDER ? 'ressort' : 'gruppe-block'}[data-ab="${CSS.escape(ab)}"]`).forEach(s => klappen(s, zu));
      N3.ausrichten(liste, true);
    });
    nachKlappen();
  }
  function waehle(ab) {
    mit.messen();
    auswahl.waehle(ab, zeit.mitKnopf(vorhanden));
    const jetzt = gerueckt && Math.abs(gerueckt.y - scrollY) < 2 ? gerueckt.w : stelle.woche() || $('#leiste a.hier')?.dataset.w || 'alle', h = decodeURIComponent(location.hash.slice(1)) || 'alle';
    const ziel = h === 'alle' && (jetzt === 'alle' || jetzt === liste.querySelector('h2.woche')?.dataset.w) ? 'alle' : jetzt;
    if (ziel !== h) history.replaceState(null, '', '#' + ziel);
    const k = pult.offen(); behalten = k && auswahl.passt(k.dataset.ab) ? k : null; if (k?.isConnected) behaltenW = k.closest('section.block').querySelector('h2.woche').dataset.w; still = true;
    wochenLeiste();
    zeigeWoche.vonSchalter = true; try { zeigeWoche(ziel); } finally { zeigeWoche.vonSchalter = false; }
  }
  function alleSetzen(zu) {
    allesZu = zu; gruppenZu = zu && !FELDER;
    for (const ab of N3.REIHE) if (zu) gebietZu.add(ab); else gebietZu.delete(ab);
    N3.ruhe(liste, () => { liste.querySelectorAll(FELDER && zu ? 'section.ressort' : 'section.block, section.ressort, section.gruppe-block').forEach(s => klappen(s, zu)); N3.ausrichten(liste, true); });
    nachKlappen();
  }
  $('#alle-auf').addEventListener('click', () => alleSetzen(false));
  $('#alle-zu').addEventListener('click', () => alleSetzen(true));
  (async () => {
    try {
      const [w, b, stand, g] = await Promise.all([json(B + 'wochen.json'), json(B + 'baende.json'), json(B + 'stand.json'),
        json(B + 'gebiete.json').catch(() => ({}))]);
      wochen = w; baende = b; proGebiet = g; vorhanden = new Set(Object.values(g).flatMap(Object.keys)); auswahl.pruefen(new Set(zeit.mitKnopf(vorhanden))); seitJahr = parseInt((stand.seit || '').slice(0, 4), 10) || 0;
      if (!baende.length) { $('#baende').hidden = true; $('#baende').previousElementSibling.hidden = true; }
      const ulb = $('#baende');
      for (const x of baende) ulb.append(el('li', {}, el('a', { href: '#' + x.w, 'data-w': x.w, title: bandText(x) },
        x.titel, el('span', { class: 'n', text: String(x.n) }))));
      $('#stand').textContent = `Stand ${datumDe(stand.gebaut.slice(0, 10))} · ${stand.entscheide} Entscheide`;
      wochenLeiste();
      addEventListener('hashchange', nachHash);
      for (const nav of [$('#leiste'), zeit.nav]) nav.addEventListener('click', ev => {
        const a = ev.target.closest('a[data-w]');
        if (a && decodeURIComponent(location.hash.slice(1)) === a.dataset.w) { ev.preventDefault(); nachHash(); }
      });
      nachHash();
    } catch (err) {
      liste.append(el('p', { class: 'warn', text: 'Daten konnten nicht geladen werden: ' + err.message }));
    }
  })();
})();
