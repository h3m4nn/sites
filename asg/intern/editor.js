/* A.S.G. Intern – Jahresprogramm bearbeiten und veröffentlichen.
   Wahrheit ist events.json neben der öffentlichen Seite; jahresplan.ics (Kalender-Abo) wird beim Veröffentlichen
   aus denselben Daten erzeugt. Ungespeicherte Änderungen liegen als Entwurf im Browser (localStorage). */
(function () {
    'use strict';
    const K = window.ASGKalender, esc = K.esc, KONF = window.ASG_INTERN;
    const $ = id => document.getElementById(id);
    const ENTWURF = 'asg-intern-entwurf', TOKEN = 'asg-intern-github-token', MODUS = 'asg-intern-speicher';
    const ZUGANG = 'zugang.json', ITERATIONEN = 600000;

    const speicherLesen = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const speicherSchreiben = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* privat/gesperrt */ } };

    let events = [], veroeffentlicht = '[]', neueIds = new Set(), bearbeiteId = null;

    // ---------- Daten ----------
    const ohneStand = evs => JSON.stringify(K.sortieren(evs));
    const geaendert = () => ohneStand(events) !== veroeffentlicht;
    function slug(s) {
        return s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
            .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'termin';
    }
    function neueId(datum, titel, ausser) {
        const basis = `${datum}-${slug(titel)}`; let id = basis, n = 2;
        while (events.some(e => e.id === id && e.id !== ausser)) id = `${basis}-${n++}`;
        return id;
    }
    const zeitIcal = v => /^\d{2}:\d{2}$/.test(v || '') ? v.replace(':', '') + '00' : null;
    const zeitFeld = t => /^\d{6}$/.test(t || '') ? `${t.slice(0, 2)}:${t.slice(2, 4)}` : '';
    function zeitAnzeige(allDay, start, ende) {
        if (allDay) return 'ganztägig';
        if (!start) return 'Uhrzeit folgt';
        return ende ? `${zeitFeld(start)}–${zeitFeld(ende)} Uhr` : `${zeitFeld(start)} Uhr`;
    }
    function termin(werte, alt) {
        const start = werte.allDay ? null : zeitIcal(werte.zeitStart), ende = werte.allDay || !start ? null : zeitIcal(werte.zeitEnde);
        const kat = K.FARBE[werte.color] || K.KATEGORIEN[0];
        return {
            id: alt && alt.dateStart === werte.dateStart && alt.title === werte.title ? alt.id : neueId(werte.dateStart, werte.title, alt && alt.id),
            title: werte.title.trim(),
            dateStart: werte.dateStart,
            dateEnd: werte.dateEnd && werte.dateEnd > werte.dateStart ? werte.dateEnd : null,
            timeDisplay: zeitAnzeige(werte.allDay, start, ende),
            timeIcal: start,
            timeEndIcal: ende,
            allDay: !start,
            location: (werte.location || '').trim(),
            address: (werte.address || '').trim(),
            color: kat.farbe,
            category: alt && alt.color === kat.farbe && alt.category ? alt.category : kat.kurz,
            description: (werte.description || '').trim()
        };
    }

    // ---------- Anzeige ----------
    function jahreAktualisieren() {
        const wahl = $('jahrWahl'), aktuell = wahl.value, diesesJahr = K.heute().slice(0, 4);
        const jahre = new Set(events.map(e => e.dateStart.slice(0, 4)));
        jahre.add(diesesJahr); jahre.add(String(+diesesJahr + 1));
        wahl.innerHTML = '<option value="">alle</option>' + [...jahre].sort().map(j => `<option>${j}</option>`).join('');
        wahl.value = [...wahl.options].some(o => o.value === aktuell) ? aktuell : '';
    }
    function liste() {
        const jahr = $('jahrWahl').value, alte = $('vergangeneZeigen').checked, heute = K.heute();
        const evs = K.sortieren(events).filter(e => (!jahr || e.dateStart.startsWith(jahr)) && (alte || (e.dateEnd || e.dateStart) >= heute));
        const vorbei = events.filter(e => (!jahr || e.dateStart.startsWith(jahr)) && (e.dateEnd || e.dateStart) < heute).length;
        if (!evs.length) {
            $('liste').innerHTML = `<p class="leer">Keine ${alte ? '' : 'kommenden '}Termine${jahr ? ' in ' + esc(jahr) : ''}.${!alte && vorbei ? ` (${vorbei} vergangene ausgeblendet)` : ''} Mit „+ Termin“ oder „+ Serie“ geht es los.</p>`;
            return;
        }
        let html = '', monat = '';
        evs.forEach(e => {
            const ym = e.dateStart.slice(0, 7);
            if (ym !== monat) {
                monat = ym;
                const n = evs.filter(x => x.dateStart.startsWith(ym)).length;
                html += `<h2 class="monat">${esc(K.MONATE[+ym.slice(5) - 1])} ${esc(ym.slice(0, 4))} <small>${n} ${n === 1 ? 'Termin' : 'Termine'}</small></h2>`;
            }
            const kat = K.FARBE[e.color] || {}, [, m, d] = e.dateStart.split('-');
            html += `<div class="termin${(e.dateEnd || e.dateStart) < heute ? ' vorbei' : ''}${neueIds.has(e.id) ? ' neu' : ''}">
                <div class="datum"><span>${esc(K.WOCHENTAGE_KURZ[K.wochentag(e.dateStart)])}</span><b>${+d}</b><span>${esc(K.MONATE_KURZ[+m - 1])}</span></div>
                <div><div class="termin-titel"><span class="punkt" style="background:${kat.hex || '#888'}" title="${esc(kat.name || '')}"></span>${esc(e.title)}</div>
                    <div class="termin-meta">${esc(K.datumText(e))} · ${esc(K.zeitText(e))}${e.location ? ' · ' + esc(e.location) : ''}</div></div>
                <div class="termin-knoepfe">
                    <button type="button" class="knopf knopf-zweit knopf-klein" data-aktion="bearbeiten" data-id="${esc(e.id)}">Bearbeiten</button>
                    <button type="button" class="knopf knopf-zweit knopf-klein" data-aktion="kopieren" data-id="${esc(e.id)}" title="Als neuen Termin kopieren">Kopie</button>
                </div></div>`;
        });
        if (!alte && vorbei) html = `<p class="leer" style="padding:6px 8px">${vorbei} vergangene ${vorbei === 1 ? 'Termin' : 'Termine'} ausgeblendet.</p>` + html;
        $('liste').innerHTML = html;
    }
    function status(text, art) { const s = $('status'); s.textContent = text; s.className = 'status' + (art ? ' ' + art : ''); }
    function aktualisieren() {
        jahreAktualisieren(); liste();
        $('orte').innerHTML = [...new Set(events.map(e => e.location).filter(Boolean))].map(o => `<option value="${esc(o)}">`).join('');
        const g = geaendert();
        $('speichernKnopf').disabled = !g;
        if (g) status('Ungespeicherte Änderungen', 'ungespeichert');
        else if (!$('status').classList.contains('ok')) status(`${events.length} Termine veröffentlicht`);
        speicherSchreiben(ENTWURF, g ? JSON.stringify(events) : null);
    }

    // ---------- Termin-Dialog ----------
    function kategorienFeld(ziel, name) {
        $(ziel).insertAdjacentHTML('beforeend', K.KATEGORIEN.map((k, i) =>
            `<label><input type="radio" name="${name}" value="${k.farbe}"${i === 0 ? ' checked' : ''}><span class="punkt" style="background:${k.hex}"></span>${esc(k.name)}</label>`).join(''));
    }
    function oeffneTermin(ev, kopie) {
        const f = $('terminForm'); f.reset(); $('terminFehler').textContent = '';
        bearbeiteId = ev && !kopie ? ev.id : null;
        $('terminDialogTitel').textContent = bearbeiteId ? 'Termin bearbeiten' : (kopie ? 'Termin kopieren' : 'Neuer Termin');
        $('loeschenKnopf').hidden = !bearbeiteId;
        if (ev) {
            f.title.value = ev.title; f.dateStart.value = kopie ? '' : ev.dateStart; f.dateEnd.value = kopie ? '' : (ev.dateEnd || '');
            f.zeitStart.value = zeitFeld(ev.timeIcal); f.zeitEnde.value = zeitFeld(ev.timeEndIcal);
            f.allDay.checked = ev.allDay && ev.timeDisplay === 'ganztägig';
            f.location.value = ev.location || ''; f.address.value = ev.address || ''; f.description.value = ev.description || '';
            const r = f.querySelector(`input[name="color"][value="${ev.color}"]`); if (r) r.checked = true;
        }
        zeitFelderSchalten();
        $('terminDialog').showModal();
        (kopie ? f.dateStart : f.title).focus();
    }
    function zeitFelderSchalten() { const f = $('terminForm'); f.zeitStart.disabled = f.zeitEnde.disabled = f.allDay.checked; }
    function terminUebernehmen(e) {
        e.preventDefault();
        const f = $('terminForm'), w = Object.fromEntries(new FormData(f));
        w.allDay = f.allDay.checked; w.color = (f.querySelector('input[name="color"]:checked') || {}).value;
        if (!w.title || !w.title.trim()) return fehler('terminFehler', 'Bitte einen Titel eintragen.', f.title);
        if (!w.dateStart) return fehler('terminFehler', 'Bitte ein Datum wählen.', f.dateStart);
        if (w.dateEnd && w.dateEnd < w.dateStart) return fehler('terminFehler', '„bis“ liegt vor dem Datum.', f.dateEnd);
        if (w.zeitEnde && !w.zeitStart && !w.allDay) return fehler('terminFehler', 'Zum Ende bitte auch den Beginn eintragen.', f.zeitStart);
        const alt = bearbeiteId ? events.find(x => x.id === bearbeiteId) : null;
        const neu = termin(w, alt);
        if (alt) events = events.map(x => x.id === alt.id ? neu : x); else events.push(neu);
        neueIds.add(neu.id);
        $('terminDialog').close(); aktualisieren();
    }
    function fehler(feld, text, fokus) { $(feld).textContent = text; if (fokus) fokus.focus(); return false; }
    function terminLoeschen() {
        const ev = events.find(x => x.id === bearbeiteId); if (!ev) return;
        if (!confirm(`„${ev.title}“ am ${K.datumDE(ev.dateStart)} löschen?`)) return;
        events = events.filter(x => x.id !== bearbeiteId);
        $('terminDialog').close(); aktualisieren();
    }

    // ---------- Serie ----------
    function serienTermine(w) {
        const [vy, vm] = (w.von || '').split('-').map(Number), [by, bm] = (w.bis || '').split('-').map(Number);
        if (!vy || !by) return [];
        const ohne = new Set((w.ohne || '').split(/[^0-9]+/).filter(Boolean).map(Number));
        const tage = [];
        for (let y = vy, m = vm; y < by || (y === by && m <= bm); m === 12 ? (y++, m = 1) : m++) {
            if (ohne.has(m)) continue;
            const wt = +w.wochentag, woche = +w.woche;
            let tag;
            if (woche > 0) { const erster = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); tag = 1 + ((wt - erster + 7) % 7) + (woche - 1) * 7; }
            else { const letzter = new Date(Date.UTC(y, m, 0)); tag = letzter.getUTCDate() - ((letzter.getUTCDay() - wt + 7) % 7); }
            if (tag <= new Date(Date.UTC(y, m, 0)).getUTCDate()) tage.push(`${y}-${K.pad2(m)}-${K.pad2(tag)}`);
            if (tage.length > 60) break;
        }
        return tage;
    }
    function serieVorschau() {
        const w = Object.fromEntries(new FormData($('serieForm'))), tage = serienTermine(w);
        $('serieVorschau').textContent = tage.length
            ? `${tage.length} Termine: ${tage.slice(0, 6).map(K.datumDE).join(', ')}${tage.length > 6 ? ' …' : ''}` : '';
    }
    function oeffneSerie() {
        const f = $('serieForm'), j = $('jahrWahl').value || K.heute().slice(0, 4);
        $('serieFehler').textContent = '';
        if (!f.von.value) { f.von.value = `${j}-01`; f.bis.value = `${j}-12`; }
        serieVorschau(); $('serieDialog').showModal(); f.title.focus();
    }
    function serieAnlegen(e) {
        e.preventDefault();
        const f = $('serieForm'), w = Object.fromEntries(new FormData(f));
        if (!w.title.trim()) return fehler('serieFehler', 'Bitte einen Titel eintragen.', f.title);
        const tage = serienTermine(w);
        if (!tage.length) return fehler('serieFehler', 'Im Zeitraum liegt kein Termin. Bitte „von“ und „bis“ prüfen.', f.von);
        const doppelt = tage.filter(d => events.some(x => x.dateStart === d && x.title === w.title.trim()));
        tage.filter(d => !doppelt.includes(d)).forEach(d => {
            const neu = termin({ ...w, dateStart: d, dateEnd: '', allDay: false }); events.push(neu); neueIds.add(neu.id);
        });
        $('serieDialog').close(); aktualisieren();
        status(`${tage.length - doppelt.length} Termine angelegt${doppelt.length ? `, ${doppelt.length} gab es schon` : ''} – noch nicht veröffentlicht`, 'ungespeichert');
    }

    // ---------- Veröffentlichen ----------
    const modus = () => speicherLesen(MODUS) || KONF.speicher;
    function dateien() {
        const sortiert = K.sortieren(events);
        return {
            json: JSON.stringify({ titel: 'Jahresprogramm A.S.G. zu Berlin', stand: new Date().toISOString().slice(0, 19), events: sortiert }, null, 2) + '\n',
            ics: K.ical(sortiert)
        };
    }
    function base64(text) {
        const bytes = new TextEncoder().encode(text); let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        return btoa(bin);
    }
    async function githubSchreiben(pfad, inhalt, nachricht, token) {
        const g = KONF.github, url = `https://api.github.com/repos/${g.repo}/contents/${g.ordner}${pfad}`;
        const kopf = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
        const alt = await fetch(`${url}?ref=${encodeURIComponent(g.branch)}`, { headers: kopf, cache: 'no-store' });
        if (alt.status === 401) throw new Error('GitHub-Schlüssel ungültig oder abgelaufen');
        const sha = alt.ok ? (await alt.json()).sha : undefined;
        const r = await fetch(url, { method: 'PUT', headers: kopf, body: JSON.stringify({ message: nachricht, content: base64(inhalt), sha, branch: g.branch }) });
        if (!r.ok) { const t = await r.json().catch(() => ({})); throw new Error(`GitHub ${r.status}: ${t.message || r.statusText}`); }
    }
    async function veroeffentlichen() {
        const d = dateien(), m = modus(), knopf = $('speichernKnopf');
        knopf.disabled = true; status('Wird veröffentlicht …');
        try {
            if (m === 'github') {
                const token = schluessel();
                if (!token) { knopf.disabled = false; status('Bitte neu anmelden', 'fehler'); anmeldungZeigen('anmelden'); return; }
                const msg = `Jahresprogramm aktualisiert (${events.length} Termine, interner Bereich)`;
                await githubSchreiben('events.json', d.json, msg, token);
                await githubSchreiben('jahresplan.ics', d.ics, msg, token);
                status('Veröffentlicht – in etwa einer Minute auf der Website', 'ok');
            } else if (m === 'server') {
                const r = await fetch(KONF.server.api, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-ASG': '1' }, body: JSON.stringify(d) });
                if (!r.ok) throw new Error(`Server ${r.status}: ${(await r.text()).slice(0, 120)}`);
                status('Veröffentlicht', 'ok');
            } else {
                K.herunterladen(d.json, 'events.json', 'application/json');
                setTimeout(() => K.herunterladen(d.ics, 'jahresplan.ics', 'text/calendar;charset=utf-8'), 400);
                status('Dateien heruntergeladen – bitte hochladen', 'ok');
            }
            veroeffentlicht = ohneStand(events); neueIds.clear(); speicherSchreiben(ENTWURF, null);
            liste(); $('speichernKnopf').disabled = true;
        } catch (err) {
            knopf.disabled = false; status('Nicht veröffentlicht: ' + err.message, 'fehler');
        }
    }

    // ---------- Speicherort ----------
    function oeffneEinstellungen() {
        const f = $('einstellungenForm'); f.speicher.value = modus();
        modiSchalten(); $('einstellungenDialog').showModal();
    }
    function modiSchalten() { const m = $('einstellungenForm').speicher.value; document.querySelectorAll('.modus').forEach(el => { el.hidden = el.dataset.modus !== m; }); }

    // ---------- Start ----------
    function verdrahten() {
        kategorienFeld('kategorien', 'color'); kategorienFeld('serieKategorien', 'color');
        $('serieForm').querySelector('input[name="color"][value="purple"]').checked = true;
        $('serieForm').wochentag.innerHTML = [1, 2, 3, 4, 5, 6, 0].map(i => `<option value="${i}"${i === 3 ? ' selected' : ''}>${K.WOCHENTAGE[i]}</option>`).join('');
        $('neuKnopf').addEventListener('click', () => oeffneTermin(null));
        $('serieKnopf').addEventListener('click', oeffneSerie);
        $('terminForm').addEventListener('submit', terminUebernehmen);
        $('terminForm').allDay.addEventListener('change', zeitFelderSchalten);
        $('terminForm').location.addEventListener('change', function () {
            const bekannt = events.find(x => x.location === this.value && x.address); const a = $('terminForm').address;
            if (bekannt && !a.value) a.value = bekannt.address;
        });
        $('terminAbbrechen').addEventListener('click', () => $('terminDialog').close());
        $('loeschenKnopf').addEventListener('click', terminLoeschen);
        $('serieForm').addEventListener('input', serieVorschau);
        $('serieForm').addEventListener('submit', serieAnlegen);
        $('serieAbbrechen').addEventListener('click', () => $('serieDialog').close());
        $('jahrWahl').addEventListener('change', liste);
        $('vergangeneZeigen').addEventListener('change', liste);
        $('speichernKnopf').addEventListener('click', veroeffentlichen);
        $('einstellungenKnopf').addEventListener('click', oeffneEinstellungen);
        $('einstellungenForm').speicher.addEventListener('change', modiSchalten);
        $('einstellungenForm').addEventListener('submit', () => {
            const f = $('einstellungenForm');
            speicherSchreiben(MODUS, f.speicher.value === KONF.speicher ? null : f.speicher.value);
            aktualisieren();
        });
        $('zugangNeu').addEventListener('click', () => { $('einstellungenDialog').close(); anmeldungZeigen('einrichten', true); });
        $('anmeldeForm').addEventListener('submit', anmelden);
        $('einrichtenForm').addEventListener('submit', einrichten);
        $('einrichtenAbbrechen').addEventListener('click', () => anmeldungZeigen(null));
        $('abmeldenKnopf').addEventListener('click', abmelden);
        document.querySelectorAll('.repoName').forEach(el => { el.textContent = KONF.github.repo; });
        $('liste').addEventListener('click', e => {
            const b = e.target.closest('button[data-aktion]'); if (!b) return;
            const ev = events.find(x => x.id === b.dataset.id); if (ev) oeffneTermin(ev, b.dataset.aktion === 'kopieren');
        });
        window.addEventListener('beforeunload', e => { if (geaendert()) { e.preventDefault(); e.returnValue = ''; } });
    }

    async function laden() {
        try {
            const r = await fetch('../events.json', { cache: 'no-store' });
            if (!r.ok) throw new Error('HTTP ' + r.status);
            events = ((await r.json()).events || []).map(e => ({ timeEndIcal: null, ...e }));
        } catch (err) {
            events = []; status('events.json nicht geladen – neue Liste', 'fehler');
        }
        veroeffentlicht = ohneStand(events);
        const entwurf = speicherLesen(ENTWURF);
        if (entwurf && entwurf !== veroeffentlicht) {
            const box = $('wiederherstellen'); box.hidden = false;
            box.innerHTML = '<span>Hier liegen noch ungespeicherte Änderungen aus einer früheren Sitzung.</span> <button type="button" class="knopf knopf-klein" id="entwurfLaden">Wiederherstellen</button> <button type="button" class="knopf knopf-zweit knopf-klein" id="entwurfVerwerfen">Verwerfen</button>';
            $('entwurfLaden').onclick = () => { try { events = JSON.parse(entwurf); } catch (e) { /* kaputt */ } box.hidden = true; aktualisieren(); };
            $('entwurfVerwerfen').onclick = () => { speicherSchreiben(ENTWURF, null); box.hidden = true; };
        }
        aktualisieren();
    }

    // ---------- Anmeldung ----------
    // GitHub Pages hat keinen Server: Das Passwort entschlüsselt den GitHub-Schlüssel (AES-GCM, Schlüssel aus dem Passwort
    // per PBKDF2-SHA-256). Ohne Passwort kann niemand veröffentlichen. Mit eigenem Server (speicher: 'server') übernimmt
    // der Passwortschutz von intern/ (.htaccess) diese Rolle, die Anmeldeseite entfällt dort.
    const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
    const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    async function schluesselAusPasswort(passwort, salz, iter) {
        const basis = await crypto.subtle.importKey('raw', new TextEncoder().encode(passwort), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salz, iterations: iter }, basis, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }
    async function verschluesseln(text, passwort) {
        const salz = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
        const k = await schluesselAusPasswort(passwort, salz, ITERATIONEN);
        const daten = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(text));
        return { version: 1, verfahren: 'PBKDF2-SHA256/AES-GCM', iterationen: ITERATIONEN, salz: b64(salz), iv: b64(iv), daten: b64(daten) };
    }
    async function entschluesseln(z, passwort) {
        const k = await schluesselAusPasswort(passwort, unb64(z.salz), z.iterationen);
        return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(z.iv) }, k, unb64(z.daten)));
    }
    const SITZUNG = 'asg-intern-sitzung';
    function schluessel() { try { return sessionStorage.getItem(SITZUNG) || speicherLesen(TOKEN); } catch (e) { return speicherLesen(TOKEN); } }
    function schluesselMerken(token, dauerhaft) {
        try { sessionStorage.setItem(SITZUNG, token); } catch (e) { /* privat */ }
        speicherSchreiben(TOKEN, dauerhaft ? token : null);
    }
    let zugang = null, gestartet = false;
    function anmeldungZeigen(art, abbrechbar) {
        $('anmeldung').hidden = !art; $('hauptbereich').hidden = !!art;
        $('anmeldeForm').hidden = art !== 'anmelden'; $('einrichtenForm').hidden = art !== 'einrichten';
        $('einrichtenAbbrechen').hidden = !abbrechbar;
        $('abmeldenKnopf').hidden = !!art || modus() !== 'github';
        $('einstellungenKnopf').hidden = !!art && !abbrechbar;
        if (art) { const f = $(art === 'anmelden' ? 'anmeldeForm' : 'einrichtenForm'); f.reset(); f.querySelector('input').focus(); }
        else if (!gestartet) { gestartet = true; laden(); }
    }
    async function anmelden(e) {
        e.preventDefault();
        const f = $('anmeldeForm'), knopf = f.querySelector('[type=submit]');
        $('anmeldeFehler').textContent = ''; knopf.disabled = true; knopf.textContent = 'Prüfe …';
        try {
            const token = await entschluesseln(zugang, f.passwort.value);
            schluesselMerken(token, f.merken.checked); anmeldungZeigen(null);
        } catch (err) {
            $('anmeldeFehler').textContent = 'Passwort falsch.'; f.passwort.select();
        } finally { knopf.disabled = false; knopf.textContent = 'Anmelden'; }
    }
    async function einrichten(e) {
        e.preventDefault();
        const f = $('einrichtenForm'), token = f.token.value.trim(), pw = f.passwort.value, knopf = f.querySelector('[type=submit]');
        const fehlerText = t => { $('einrichtenFehler').textContent = t; return false; };
        if (!/^(github_pat_|ghp_)\w{20,}$/.test(token)) return fehlerText('Das sieht nicht wie ein GitHub-Schlüssel aus (beginnt mit github_pat_).');
        if (pw.length < 12) return fehlerText('Das Passwort braucht mindestens 12 Zeichen.');
        if (pw !== f.passwort2.value) return fehlerText('Die beiden Passwörter stimmen nicht überein.');
        knopf.disabled = true; knopf.textContent = 'Richte ein …'; $('einrichtenFehler').textContent = '';
        try {
            const neu = await verschluesseln(token, pw);
            await githubSchreiben('intern/' + ZUGANG, JSON.stringify(neu, null, 2) + '\n', 'Interner Bereich: Zugang eingerichtet', token);
            zugang = neu; schluesselMerken(token, false); anmeldungZeigen(null);
            status('Zugang eingerichtet – ab jetzt reicht das Passwort', 'ok');
        } catch (err) {
            fehlerText('Einrichten fehlgeschlagen: ' + err.message);
        } finally { knopf.disabled = false; knopf.textContent = 'Einrichten'; }
    }
    function abmelden() {
        if (geaendert() && !confirm('Es gibt ungespeicherte Änderungen. Sie bleiben als Entwurf in diesem Browser. Trotzdem abmelden?')) return;
        try { sessionStorage.removeItem(SITZUNG); } catch (e) { /* privat */ }
        speicherSchreiben(TOKEN, null); anmeldungZeigen('anmelden');
    }
    async function start() {
        verdrahten();
        if (modus() !== 'github') { anmeldungZeigen(null); return; }
        try {
            const r = await fetch(ZUGANG, { cache: 'no-store' });
            zugang = r.ok ? await r.json() : null;
        } catch (e) { zugang = null; }
        if (!zugang) anmeldungZeigen('einrichten');
        else if (schluessel()) anmeldungZeigen(null);
        else anmeldungZeigen('anmelden');
    }
    start();
})();
