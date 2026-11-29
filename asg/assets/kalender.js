/* A.S.G. zu Berlin – gemeinsame Kalender-Bausteine für die öffentliche Seite und den internen Bereich.
   Datenformat events.json: { titel, stand, events: [ { id, title, dateStart, dateEnd, timeDisplay, timeIcal,
   timeEndIcal, allDay, location, address, color, category, description } ] }
   Datum „JJJJ-MM-TT“, Uhrzeiten „HHMMSS“ (Wanduhrzeit Berlin). */
(function () {
    'use strict';

    // Wo die Seite dauerhaft liegt. Auf echtem Server: nur diese Zeile (und intern/konfig.js) anpassen.
    const KONFIG = {
        kalenderName: 'A.S.G. zu Berlin',
        kalenderDatei: 'jahresplan.ics',
        oeffentlicheAdresse: 'https://entwurf.wolkenschanze.de/asg/'
    };

    // Farbe → Kategorie wie in der Legende. Reihenfolge = Reihenfolge in Legende und Editor.
    const KATEGORIEN = [
        { farbe: 'green',  name: 'Schießsport & Wettkampf', kurz: 'Schießsport', hex: '#2f5d43' },
        { farbe: 'orange', name: 'Kneipe & Kommers',        kurz: 'Kneipe',      hex: '#b08d46' },
        { farbe: 'purple', name: 'Stammtisch',              kurz: 'Stammtisch',  hex: '#6f7469' },
        { farbe: 'blue',   name: 'Offizieller Termin · Gäste willkommen', kurz: 'Offiziell', hex: '#3a5a53' }
    ];
    const FARBE = Object.fromEntries(KATEGORIEN.map(k => [k.farbe, k]));

    const MONATE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
    const MONATE_KURZ = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
    const WOCHENTAGE = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
    const WOCHENTAGE_KURZ = ['So','Mo','Di','Mi','Do','Fr','Sa'];

    const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => HTML_ESC[c]);
    const pad2 = n => String(n).padStart(2, '0');

    const datumDE = s => { const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
    const wochentag = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
    const heute = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
    const uhrzeitAnzeige = t => /^\d{6}$/.test(t || '') ? `${t.slice(0, 2)}:${t.slice(2, 4)}` : '';
    const sortieren = evs => [...evs].sort((a, b) => (a.dateStart + (a.timeIcal || '')).localeCompare(b.dateStart + (b.timeIcal || '')));

    function zeitText(ev) {
        if (ev.timeDisplay) return ev.timeDisplay;
        const a = uhrzeitAnzeige(ev.timeIcal), e = uhrzeitAnzeige(ev.timeEndIcal);
        return a ? (e ? `${a}–${e} Uhr` : `${a} Uhr`) : (ev.allDay ? 'ganztägig' : 'Uhrzeit folgt');
    }
    function datumText(ev) {
        const wt = WOCHENTAGE_KURZ[wochentag(ev.dateStart)];
        return ev.dateEnd && ev.dateEnd !== ev.dateStart
            ? `${wt}, ${datumDE(ev.dateStart)} – ${WOCHENTAGE_KURZ[wochentag(ev.dateEnd)]}, ${datumDE(ev.dateEnd)}`
            : `${wt}, ${datumDE(ev.dateStart)}`;
    }

    // Adresse des Kalender-Abos: auf dem echten Host die eigene, lokal/Datei die öffentliche (Google holt Abos selbst ab)
    function kalenderUrl() {
        const lokal = location.protocol === 'file:' || /^(localhost|127\.|\[::1\])/.test(location.hostname);
        const basis = lokal ? KONFIG.oeffentlicheAdresse : new URL('.', location.href).href.replace(/intern\/$/, '');
        return new URL(KONFIG.kalenderDatei, basis).href;
    }
    const webcalUrl = () => kalenderUrl().replace(/^https?:/, 'webcal:');
    const googleAboUrl = () => 'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent(webcalUrl());

    // ---- iCal (RFC 5545) ----
    const DAUER_STD = 2; // angenommene Dauer, wenn nur eine Anfangszeit bekannt ist
    const ZEITZONE = [
        'BEGIN:VTIMEZONE', 'TZID:Europe/Berlin', 'X-LIC-LOCATION:Europe/Berlin',
        'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
        'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
        'END:VTIMEZONE'
    ];
    const wanduhr = (d, t) => { const [y, m, dd] = d.split('-').map(Number); const z = t || '000000'; return Date.UTC(y, m - 1, dd, +z.slice(0, 2), +z.slice(2, 4), +z.slice(4, 6)); };
    const icalDatum = ms => { const d = new Date(ms); return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}`; };
    const icalZeit = ms => { const d = new Date(ms); return `${icalDatum(ms)}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}`; };
    const icalText = v => String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
    function falten(zeile) {
        let out = '', len = 0;
        for (const ch of zeile) {
            const cp = ch.codePointAt(0), b = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
            if (len + b > 75) { out += '\r\n '; len = 1; }
            out += ch; len += b;
        }
        return out;
    }
    function ical(events) {
        const stamp = icalZeit(Date.now()) + 'Z';
        const z = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//A.S.G. zu Berlin//Jahresprogramm//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
            'X-WR-CALNAME:' + icalText(KONFIG.kalenderName), 'X-WR-TIMEZONE:Europe/Berlin', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
            'X-PUBLISHED-TTL:PT6H', ...ZEITZONE];
        sortieren(events).forEach(ev => {
            z.push('BEGIN:VEVENT', `UID:asg-berlin-${ev.id}@asg-berlin.de`, `DTSTAMP:${stamp}`,
                'SUMMARY:' + icalText(ev.title),
                'LOCATION:' + icalText([ev.location, ev.address].filter(Boolean).join(', ')));
            const beschr = [ev.description, ev.category ? 'Kategorie: ' + ev.category : ''].filter(Boolean).join('\n\n');
            if (beschr) z.push('DESCRIPTION:' + icalText(beschr));
            if (!ev.allDay && /^\d{6}$/.test(ev.timeIcal || '')) {
                const a = wanduhr(ev.dateStart, ev.timeIcal);
                let e = /^\d{6}$/.test(ev.timeEndIcal || '') ? wanduhr(ev.dateEnd || ev.dateStart, ev.timeEndIcal) : a + DAUER_STD * 3600000;
                if (e <= a) e += 86400000; // Ende nach Mitternacht
                z.push(`DTSTART;TZID=Europe/Berlin:${icalZeit(a)}`, `DTEND;TZID=Europe/Berlin:${icalZeit(e)}`);
            } else {
                z.push(`DTSTART;VALUE=DATE:${icalDatum(wanduhr(ev.dateStart))}`, `DTEND;VALUE=DATE:${icalDatum(wanduhr(ev.dateEnd || ev.dateStart) + 86400000)}`);
            }
            z.push('END:VEVENT');
        });
        z.push('END:VCALENDAR');
        return z.map(falten).join('\r\n') + '\r\n';
    }
    function herunterladen(inhalt, dateiname, typ) {
        const b = new Blob([inhalt], { type: typ }), u = URL.createObjectURL(b), a = document.createElement('a');
        a.href = u; a.download = dateiname; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 10000);
    }

    window.ASGKalender = {
        KONFIG, KATEGORIEN, FARBE, MONATE, MONATE_KURZ, WOCHENTAGE, WOCHENTAGE_KURZ,
        esc, pad2, datumDE, wochentag, heute, uhrzeitAnzeige, sortieren, zeitText, datumText,
        kalenderUrl, webcalUrl, googleAboUrl, ical, herunterladen
    };
})();
