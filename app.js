'use strict';
// Entscheide – Wochenliste, Kacheln mit Nachladen, Suche. Keine fremden Skripte, keine Cookies.
(() => {
  const STAPEL = 20;                 // Kacheln je Nachladeschritt
  const VORLAUF = '1600px';          // so weit vor dem Ende wird nachgeladen
  const EIMER = 1024;                // muss zu bauen.py passen
  const $ = s => document.querySelector(s);
  const B = 'd/' + (document.body.dataset.bereich || 'bund') + '/';
  const GEBIET = { 'öffR': 'öffentliches Recht', PrivatR: 'Privatrecht', StrafR: 'Strafrecht',
    SozV: 'Sozialversicherungsrecht', Verw: 'Gerichtsverwaltung', EMRK: 'Menschenrechte (EMRK)', Div: 'übrige' };
  const liste = $('#liste'), waechter = $('#waechter'), ende = $('#ende'), trefferBox = $('#treffer');
  // Leitentscheid: selbst ein BGE oder ein BGer-Urteil, das später als BGE publiziert wurde
  const LEIT = t => t.s === 'BGE' || !!(t.bezug && String(t.bezug.id).startsWith('CH_BGE'));
  let nurBGE = false, allesZu = false, gruppenZu = false;   // gruppenZu: Abteilungen anfangs zugeklappt (je Ansicht)
  try { nurBGE = localStorage.getItem('filter') === 'bge'; } catch (e) { /* privat */ }
  const filterAn = () => nurBGE && (document.body.dataset.bereich || 'bund') === 'bund';

  const cache = new Map();
  async function json(pfad) {
    if (!cache.has(pfad)) cache.set(pfad, fetch(pfad, { cache: 'no-cache' }).then(r => {   // Daten ändern täglich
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
  const datumDe = d => d && d.length >= 10 ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : (d || '');

  // ---------------------------------------------------------------- Kacheln
  function kachel(t) {
    const seite = 'e/' + encodeURIComponent(t.id) + '.html';
    const kopfzeile = el('summary', {},
      el('b', { text: t.num }), ' ',
      el('span', { class: 'mut', text: datumDe(t.datum) }),
      t.ab ? el('span', { class: 'marke-s ab-' + t.ab, title: (GEBIET[t.ab] || t.ab) + ' · ' + (t.g || ''), text: t.ab }) : null,
      LEIT(t) ? el('span', { class: 'marke-s bge', title: t.s === 'BGE' ? 'Leitentscheid (BGE)' : 'Leitentscheid, publiziert als ' + t.bezug.num,
                             text: t.s === 'BGE' ? 'BGE' : t.bezug.num }) : el('span', { class: 'marke-s' + (t.s === 'OGer ZH' ? ' oger' : t.s === 'HGer ZH' ? ' hger' : ''), text: t.s,
                             title: t.s === 'OGer ZH' ? 'Obergericht des Kantons Zürich' : t.s === 'HGer ZH' ? 'Handelsgericht des Kantons Zürich' : '' }),
      t.sprache && t.sprache !== 'de' ? el('span', { class: 'marke-s', text: t.sprache }) : null,
      t.zf ? el('span', { class: 'marke-s zf', title: 'mit Zusammenfassung', text: 'Zusammenfassung' }) : null,
      // Weiterzug ans Bundesgericht: schon in der zugeklappten Zeile sichtbar (Regel MJ 09.12.2026)
      t.wz ? el('span', { class: 'marke-s wz-' + t.wz[0].farbe, title: t.wz[0].titel + ' (Zuordnung ' + t.wz[0].grad + ')',
                          text: '→ BGer ' + t.wz[0].num }) : null,
      el('span', { class: 'kurz', text: t.kurz || '' }));
    const inhalt = el('div', { class: 'inhalt' },
      el('p', { class: 'mut klein', text: (t.g || '') + ' · ' + t.kopf }));
    for (const w of t.wz || []) {
      const ziel = w.link ? el('a', { href: w.link, text: 'Urteil ' + w.num + ' vom ' + datumDe(w.datum) })
                          : document.createTextNode('Urteil ' + w.num + ' vom ' + datumDe(w.datum));
      inhalt.append(el('p', { class: 'wz wz-' + w.farbe }, el('b', { text: w.titel + ': ' }), ziel,
        el('span', { class: 'klein', text: ' (Zuordnung ' + w.grad + ')' })));
    }
    if (t.wz_keiner) inhalt.append(el('p', { class: 'mut klein', text: 'Kein Weiterzug ans Bundesgericht gefunden (nicht abschliessend; Rechtskraft selbst prüfen).' }));
    if (t.regeste) inhalt.append(...[el('h4', { text: t.titel_r }), t.notiz_r ? el('p', { class: 'mut klein', text: t.notiz_r }) : null,
      el('p', { text: t.regeste })].filter(Boolean));
    if (t.dispositiv) inhalt.append(el('h4', { text: 'Ergebnis: Urteilsspruch (wörtlich)' }), el('p', { text: '„' + t.dispositiv.trim() + '“' }));
    if (t.dispositiv_de) inhalt.append(el('p', { class: 'zu-deutsch', text: 'Zu Deutsch: ' + t.dispositiv_de }));
    if (t.zf && t.zf.de) {
      inhalt.append(...[el('h4', { text: 'Zusammenfassung' }), el('p', { text: t.zf.de }),
        t.zf_info ? el('p', { class: 'mut klein', text: t.zf_info }) : null].filter(Boolean));
    } else {
      inhalt.append(el('p', { class: 'mut klein', text: 'Noch keine Zusammenfassung.' }));
    }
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
    return el('details', { class: 'kachel', id: 'k-' + t.id }, kopfzeile, inhalt);
  }

  // ---------------------------------------------------------------- Liste mit Nachladen
  // quellen: [{w, titel, n, datei}] in Anzeigereihenfolge; pos = nächste zu ladende Quelle
  let quellen = [], pos = 0, puffer = [], gitter = null, block = null, laedt = false, lauf = 0, gruppiert = false, letzteG = null;

  // Überschrift mit Klappknopf; die Sektion darum herum wird auf- oder zugeklappt
  function kopf(tag, attrs, ...kinder) {
    return el(tag, attrs, el('button', { type: 'button', class: 'klapp', 'aria-expanded': 'true' }, ...kinder));
  }
  const sektion = cls => el('section', { class: cls + (allesZu || (cls === 'gruppe-block' && gruppenZu) ? ' zu' : '') });

  async function mehr() {
    if (laedt) return;
    laedt = true;
    const meinLauf = lauf;
    try {
      let n = 0;
      while (n < STAPEL) {
        if (!puffer.length) {
          if (pos >= quellen.length) { ende.hidden = false; break; }
          const q = quellen[pos++];
          const roh = await json(q.datei);
          if (meinLauf !== lauf) return;
          const alleK = Array.isArray(roh) ? roh : roh.k;
          const daten = filterAn() ? alleK.filter(LEIT) : alleK;
          if (filterAn() && !daten.length && !q.immer) continue;      // Woche ohne Leitentscheid überspringen
          gruppiert = !!q.gruppiert; letzteG = null;
          block = sektion('block');
          block.append(kopf('h2', { class: 'woche', id: q.w }, q.titel + ' ',
            el('span', { class: 'mut', text: `(${filterAn() ? daten.length + ' BGE' : (q.n ?? roh.gesamt ?? daten.length)})` })));
          if (!Array.isArray(roh) && roh.gebaut)
            block.append(el('p', { class: 'mut klein', text: (roh.abruf ? 'Letzter Abruf: ' + datumDe(roh.abruf.slice(0, 10)) + ', ' + roh.abruf.slice(11) + ' Uhr. ' : '') +
              'Gezeigt werden die Entscheide, die in den 7 Tagen vor dem ' + datumDe(roh.gebaut.slice(0, 10)) +
              ' neu abgerufen wurden. Die Liste wird täglich nachgeführt.' }));
          if (!filterAn() && !Array.isArray(roh) && roh.gesamt > daten.length)
            block.append(el('p', { class: 'mut klein', text: `Gezeigt ${daten.length} von ${roh.gesamt} (die zuletzt geladenen).` }));
          gitter = el('div', { class: 'gitter' });
          block.append(gitter);
          liste.append(block);
          if (allesZu) block.querySelector('button.klapp').setAttribute('aria-expanded', 'false');
          puffer = daten.slice();
          if (!puffer.length) gitter.append(el('p', { class: 'mut', text: filterAn() ? 'Keine Leitentscheide (BGE).' : 'Keine Entscheide.' }));
        }
        const t = puffer.shift();
        if (t && gruppiert && t.g !== letzteG) {
          letzteG = t.g;
          const anzahl = puffer.filter(x => x.g === t.g).length + 1;
          const gb = sektion('gruppe-block');
          gb.append(kopf('h3', { class: 'gruppe' },
            t.ab ? el('span', { class: 'marke-s ab-' + t.ab, text: t.ab }) : null, ' ' + t.g + ' ',
            el('span', { class: 'mut', text: `(${anzahl})` })));
          gitter = el('div', { class: 'gitter' });
          gb.append(gitter);
          block.append(gb);
          if (gb.classList.contains('zu')) gb.querySelector('button.klapp').setAttribute('aria-expanded', 'false');
        }
        if (t) { gitter.append(kachel(t)); n++; }
      }
    } catch (err) {
      liste.append(el('p', { class: 'warn', text: 'Laden fehlgeschlagen: ' + err.message }));
    } finally {
      if (meinLauf === lauf) laedt = false;
    }
    if (meinLauf === lauf) pruefen();
  }

  function pruefen() {      // Beobachter meldet nur Wechsel; nach dem Anfügen selbst nachsehen
    if (ende.hidden && waechter.getBoundingClientRect().top < innerHeight + 1600) requestAnimationFrame(mehr);
  }
  new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) mehr(); }, { rootMargin: VORLAUF })
    .observe(waechter);

  function starten(neueQuellen, vorher, gruppenAnfangsZu) {
    lauf++; laedt = false;
    allesZu = false; gruppenZu = !!gruppenAnfangsZu;
    quellen = neueQuellen; pos = 0; puffer = []; gitter = null;
    liste.replaceChildren();
    ende.hidden = true;
    if (vorher) liste.append(el('p', { class: 'mehr-oben' }, vorher));
    scrollTo(0, 0);
    mehr();
  }

  // ---------------------------------------------------------------- Wochenleiste
  let wochen = [], baende = [], seitJahr = 0;
  const wochenQuelle = w => ({ w: w.w, titel: w.titel, n: w.n, datei: B + 'w/' + w.w + '.json', gruppiert: true });

  function markieren(id) {
    document.querySelectorAll('#leiste a').forEach(a => a.classList.toggle('hier', a.dataset.w === id));
    const a = document.querySelector(`#leiste a[data-w="${CSS.escape(id)}"]`);
    if (a) a.scrollIntoView({ block: 'nearest' });
  }

  function gespeicherterFilter() { try { return localStorage.getItem('filter') === 'bge'; } catch (e) { return false; } }
  function filterFuerAnsicht(an) {        // BGE-Bände: anfangs «Nur Leitentscheide»; sonst gilt die gespeicherte Wahl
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
    starten(wochen.slice(i).map(wochenQuelle), vorher, false);   // Kalenderwoche: Abteilungen offen
  }

  function nachHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    zeigeWoche(h || 'alle');
  }

  // aktuelle Woche in der Leiste mitführen, während gescrollt wird
  const kopfBeobachter = new IntersectionObserver(e => {
    for (const x of e) if (x.isIntersecting && x.target.id) markieren(x.target.id);
  }, { rootMargin: '-60px 0px -75% 0px' });
  new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(n => {
    const h = n.nodeType === 1 ? (n.matches('h2.woche') ? n : n.querySelector('h2.woche')) : null;
    if (h) kopfBeobachter.observe(h);
  }))).observe(liste, { childList: true });

  // ---------------------------------------------------------------- Suche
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
    const z = q.trim().match(/^([a-z]{2})\s?(\d{6})(?:-[a-z0-9]+)?$/i);   // Ober-/Handelsgericht ZH, z. B. LA230004, HG220131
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
    trefferBox.replaceChildren(el('b', { text: kopf }));
    if (zusatz) trefferBox.append(el('p', { class: 'mut klein', text: zusatz }));
    if (eintraege.length) trefferBox.append(el('ol', {}, ...eintraege));
    const zu = el('button', { class: 'knopf', type: 'button', text: 'Suche schliessen' });
    zu.addEventListener('click', () => { trefferBox.hidden = true; $('#q').value = ''; });
    trefferBox.append(zu);
    trefferBox.hidden = false;
    trefferBox.scrollIntoView({ block: 'nearest' });
  }

  let suchLauf = 0;
  async function suchen(q) {
    q = q.trim();
    const meinLauf = ++suchLauf;
    if (!q) { trefferBox.hidden = true; return; }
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
    if (!v.trim()) { trefferBox.hidden = true; return; }
    if (v.trim().length >= 3) warte = setTimeout(() => suchen(v), 450);
  });

  // ---------------------------------------------------------------- Leiste ein/aus
  try { if (localStorage.getItem('leiste') === 'zu') document.body.classList.add('zu'); } catch (e) { /* privat */ }
  $('#leiste-knopf').addEventListener('click', () => {
    if (matchMedia('(max-width:800px)').matches) { document.body.classList.toggle('auf'); return; }
    const zu = document.body.classList.toggle('zu');
    try { localStorage.setItem('leiste', zu ? 'zu' : 'auf'); } catch (e) { /* privat */ }
  });

  // ---------------------------------------------------------------- Beschreibung des BGE-Bands (oben und als Tooltip)
  function bandText(b) {
    const nr = b.w.replace('bge-', ''), jahr = String(parseInt(nr, 10) + 1874);
    const ab = seitJahr && parseInt(jahr, 10) - 1 < seitJahr;     // Urteile des Vorjahrs liegen vor dem Seitenbeginn
    return `Alle Leitentscheide, die das Bundesgericht ${jahr} in der amtlichen Sammlung publiziert hat (BGE Band ${nr}), ` +
      `in der amtlichen Fassung mit Regeste, geordnet nach Teil (Rechtsgebiet) und Seite. ` +
      (ab ? `Viele beruhen auf Urteilen aus dem Vorjahr; diese fehlen unter «Alle Entscheide», weil die Seite dort erst mit dem ` +
            `1.1.${seitJahr} beginnt. ` : '') +
      `Der Schieber «Nur Leitentscheide (BGE)» zeigt dagegen unter «Alle Entscheide» die Urteile in der Fassung des Urteils, ` +
      `nach Kalenderwoche, die später als BGE publiziert wurden.`;
  }

  // ---------------------------------------------------------------- Wochenleiste (Zahlen je nach Schieber)
  function wochenLeiste() {
    const ul = $('#wochen');
    ul.replaceChildren();
    let jahr = '';
    for (const x of wochen) {
      const j = x.bis.slice(0, 4);
      if (j !== jahr) { jahr = j; ul.append(el('li', { class: 'mut klein', text: j })); }
      const n = filterAn() ? (x.nl || 0) : x.n;
      ul.append(el('li', {}, el('a', { href: '#' + x.w, 'data-w': x.w, class: n ? null : 'leer' },
        x.titel.replace(/\.\d{4}$/, '.'), el('span', { class: 'n', text: String(n) }))));
    }
  }

  // ---------------------------------------------------------------- Schieber und Klappen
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
    const b = s.querySelector(':scope > :is(h2, h3) > button.klapp');
    if (b) b.setAttribute('aria-expanded', String(!zu));
  }
  liste.addEventListener('click', ev => {
    const b = ev.target.closest('button.klapp');
    if (!b) return;
    const s = b.closest('section');
    klappen(s, !s.classList.contains('zu'));
    pruefen();
  });
  function alleSetzen(zu) {
    allesZu = zu; gruppenZu = zu;
    liste.querySelectorAll('section.block, section.gruppe-block').forEach(s => klappen(s, zu));
    pruefen();
  }
  $('#alle-auf').addEventListener('click', () => alleSetzen(false));
  $('#alle-zu').addEventListener('click', () => alleSetzen(true));

  // ---------------------------------------------------------------- Start
  (async () => {
    try {
      const [w, b, stand] = await Promise.all([json(B + 'wochen.json'), json(B + 'baende.json'), json(B + 'stand.json')]);
      wochen = w; baende = b; seitJahr = parseInt((stand.seit || '').slice(0, 4), 10) || 0;
      if (!baende.length) { $('#baende').hidden = true; $('#baende').previousElementSibling.hidden = true; }
      const ulb = $('#baende');
      for (const x of baende) ulb.append(el('li', {}, el('a', { href: '#' + x.w, 'data-w': x.w, title: bandText(x) },
        x.titel, el('span', { class: 'n', text: String(x.n) }))));
      $('#stand').textContent = `Stand ${datumDe(stand.gebaut.slice(0, 10))} ${stand.gebaut.slice(11)} · ` +
        `${stand.entscheide} Entscheide, ${stand.zusammenfassungen} mit Zusammenfassung`;
      wochenLeiste();
      addEventListener('hashchange', nachHash);
      $('#leiste').addEventListener('click', ev => {     // gleiche Woche nochmals angeklickt: neu starten
        const a = ev.target.closest('a[data-w]');
        if (a && decodeURIComponent(location.hash.slice(1)) === a.dataset.w) { ev.preventDefault(); zeigeWoche(a.dataset.w); }
      });
      nachHash();
    } catch (err) {
      liste.append(el('p', { class: 'warn', text: 'Daten konnten nicht geladen werden: ' + err.message }));
    }
  })();
})();
