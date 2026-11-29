/* =====================================================================
   A.S.G. zu Berlin  ·  Lokale Icons (Ersatz für das Lucide-Script vom CDN)
   Stellt API-kompatibel window.lucide.createIcons() bereit und ersetzt
   <i data-lucide="name"> durch Inline-SVG. Enthält nur die Icons, die die
   Seite nutzt (auch die per JS erzeugten im Jahresplan).
   Neues Icon: Pfaddaten aus
   https://cdn.jsdelivr.net/npm/lucide-static@0.469.0/icons/<name>.svg
   übernehmen und unten in ICONS eintragen.

   Icons: Lucide v0.469.0 (https://lucide.dev), ISC License
   Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as
   part of Feather (MIT). All other copyright (c) for Lucide are held by
   Lucide Contributors 2022.
   Permission to use, copy, modify, and/or distribute this software for any
   purpose with or without fee is hereby granted, provided that the above
   copyright notice and this permission notice appear in all copies.
   THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
   WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
   MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
   ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
   WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
   ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
   OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
   ===================================================================== */
(function () {
    'use strict';
    const SVG_NS = 'http://www.w3.org/2000/svg';

    // Standard-Attribute wie bei Lucide
    const DEFAULT_ATTRS = {
        width: '24', height: '24', viewBox: '0 0 24 24',
        fill: 'none', stroke: 'currentColor', 'stroke-width': '2',
        'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    };

    // Pfaddaten aus lucide-static@0.469.0 – je Icon eine Liste aus [Tag, Attribute]
    const ICONS = {
        'calendar': [
            ['path', { d: 'M8 2v4' }],
            ['path', { d: 'M16 2v4' }],
            ['rect', { width: '18', height: '18', x: '3', y: '4', rx: '2' }],
            ['path', { d: 'M3 10h18' }]
        ],
        'calendar-plus': [
            ['path', { d: 'M8 2v4' }],
            ['path', { d: 'M16 2v4' }],
            ['path', { d: 'M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8' }],
            ['path', { d: 'M3 10h18' }],
            ['path', { d: 'M16 19h6' }],
            ['path', { d: 'M19 16v6' }]
        ],
        'chevron-right': [
            ['path', { d: 'm9 18 6-6-6-6' }]
        ],
        'refresh-cw': [
            ['path', { d: 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8' }],
            ['path', { d: 'M21 3v5h-5' }],
            ['path', { d: 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16' }],
            ['path', { d: 'M8 16H3v5' }]
        ],
        'clock': [
            ['circle', { cx: '12', cy: '12', r: '10' }],
            ['polyline', { points: '12 6 12 12 16 14' }]
        ],
        'download': [
            ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
            ['polyline', { points: '7 10 12 15 17 10' }],
            ['line', { x1: '12', x2: '12', y1: '15', y2: '3' }]
        ],
        'map-pin': [
            ['path', { d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0' }],
            ['circle', { cx: '12', cy: '10', r: '3' }]
        ],
        'x': [
            ['path', { d: 'M18 6 6 18' }],
            ['path', { d: 'm6 6 12 12' }]
        ]
    };

    function setAttrs(el, attrs) {
        Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k]));
    }

    // Ersetzt alle <i data-lucide="…"> (bzw. opts.nameAttr) durch Inline-SVG.
    // Mehrfach aufrufbar: bereits ersetzte SVGs werden übersprungen.
    function createIcons(opts) {
        opts = opts || {};
        const nameAttr = opts.nameAttr || 'data-lucide';
        const root = opts.root || document;
        root.querySelectorAll('[' + nameAttr + ']').forEach(el => {
            if (el.namespaceURI === SVG_NS) return;
            const name = el.getAttribute(nameAttr);
            const nodes = ICONS[name];
            if (!nodes) { console.warn('Icon "' + name + '" fehlt in assets/icons.js'); return; }

            const svg = document.createElementNS(SVG_NS, 'svg');
            setAttrs(svg, DEFAULT_ATTRS);
            if (opts.attrs) setAttrs(svg, opts.attrs);
            // Attribute des Platzhalters übernehmen (style, title, aria-* …), Klassen zusammenführen
            Array.from(el.attributes).forEach(a => { if (a.name !== 'class') svg.setAttribute(a.name, a.value); });
            svg.setAttribute('class', ['lucide', 'lucide-' + name, el.getAttribute('class'), opts.attrs && opts.attrs.class].filter(Boolean).join(' '));
            // Rein dekorativ, solange nichts anderes angegeben ist
            if (!svg.hasAttribute('aria-hidden') && !svg.hasAttribute('aria-label')) svg.setAttribute('aria-hidden', 'true');

            nodes.forEach(([tag, attrs]) => {
                const child = document.createElementNS(SVG_NS, tag);
                setAttrs(child, attrs);
                svg.appendChild(child);
            });
            el.parentNode.replaceChild(svg, el);
        });
    }

    window.lucide = { createIcons: createIcons, icons: ICONS };
})();
