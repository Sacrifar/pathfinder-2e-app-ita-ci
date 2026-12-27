/**
 * Contrasto delle coppie testo/fondo note: ogni regola CSS che dichiara insieme `color` e uno sfondo pieno deve stare
 * almeno a 4,5:1 (3:1 per il testo grande dichiarato nella stessa regola). I colori si risolvono coi token di `:root`.
 * Delle coppie divise fra regole diverse vede solo quelle elencate in `SPEZZATE`. Non vede sfondi trasparenti o sfumati,
 * opacità, filtri, bordi, stili in linea né quale regola vince nella pagina: quelli si misurano nel browser.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const STILI = fileURLToPath(new URL('.', import.meta.url));

/** Coppie sotto soglia già note, «file selettore». L'elenco si può solo accorciare: oggi è vuoto, e così resta. */
const NOTI: string[] = [];
const TETTO_NOTI = 0;

/** Coppie divise in due regole: il testo è in quella di base, il fondo in quella dello stato. [file, testo da, fondo da] */
const SPEZZATE: [string, string, string][] = [
    ['alchemist-modal.css', ':where(.alchemist-modal-content) .quantity-btn', ':where(.alchemist-modal-content) .quantity-btn:hover'],
    ['components.css', '.btn-danger', '.btn-danger:hover'],
    ['custom-pack-modal.css', '.custom-pack-modal .cpm-footer .danger', '.custom-pack-modal .cpm-footer button'],
    ['custom-pack-modal.css', '.custom-pack-modal .cpm-row-actions .danger', '.custom-pack-modal .cpm-row-actions button'],
    ['desktop.css', '.add-btn', '.add-btn:hover:not(:disabled)'],
    ['desktop.css', '.badge.hp', '.selection-list-item.selected .badge.hp'],
    ['desktop.css', '.header-btn.advance-round-btn', '.header-btn.advance-round-btn:hover'],
    ['desktop.css', '.daily-uses button', '.daily-uses button:hover:not(:disabled)'],
    ['desktop.css', '.investment-notice button', '.investment-notice button:hover'],
    ['desktop.css', '.modal-tab .badge', '.modal-tab.accent-green .badge'],
    ['desktop.css', '.resources-panel .resource-btn', '.resources-panel .resource-btn:hover:not(:disabled)'],
    ['desktop.css', '.rte-btn', '.rte-btn:hover'],
    ['desktop.css', '.spell-cast-btn', '.spell-cast-btn:hover'],
    ['oracle-modal.css', '.oracle-tab .badge', '.oracle-tab .badge.curse-badge'],
    ['runesmith-modal.css', '.runesmith-modal-content .btn-primary', '.runesmith-modal-content .btn-primary:hover:not(:disabled)'],
];

interface Regola { selettore: string; corpo: string; dentro: string }

export function regole(css: string): Regola[] {
    const trovate: Regola[] = [];
    const pila: { selettore: string; corpo: string }[] = [];
    let testo = '';
    for (const c of css.replace(/\/\*[\s\S]*?\*\//g, ' ')) {
        if (c === '{') {
            // ciò che precede l'ultimo `;` è del blocco aperto (o un @import), non del selettore
            const taglio = testo.lastIndexOf(';') + 1;
            if (pila.length) pila[pila.length - 1].corpo += testo.slice(0, taglio);
            pila.push({ selettore: testo.slice(taglio).trim().replace(/\s+/g, ' '), corpo: '' });
            testo = '';
        } else if (c === '}') {
            const blocco = pila.pop();
            if (blocco) trovate.push({ selettore: blocco.selettore, corpo: blocco.corpo + testo, dentro: pila.map(p => p.selettore).join(' ') });
            testo = '';
        } else testo += c;
    }
    return trovate;
}

const dichiarazioni = (corpo: string): [string, string][] =>
    corpo.split(';').flatMap(pezzo => {
        const due = pezzo.indexOf(':');
        return due < 1 ? [] : [[pezzo.slice(0, due).trim(), pezzo.slice(due + 1).trim().replace(/\s*!important$/, '')] as [string, string]];
    });

type Rgb = [number, number, number];
const NOMI: Record<string, string> = { white: '#ffffff', black: '#000000' };

/** Colore pieno, oppure `null` se trasparente o non riconosciuto (sfumature, `color-mix`, `inherit`…). */
export function colore(valore: string, token: Map<string, string>, giri = 0): Rgb | null {
    const variabile = valore.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
    if (variabile) {
        const dentro = token.get(variabile[1]) ?? variabile[2];
        return dentro && giri < 5 ? colore(dentro.trim(), token, giri + 1) : null;
    }
    const testo = NOMI[valore.toLowerCase()] ?? valore;
    const esa = testo.match(/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/)?.[1];
    if (esa) {
        const intero = esa.length < 6 ? [...esa].map(c => c + c).join('') : esa;
        if (intero.length === 8 && intero.slice(6).toLowerCase() !== 'ff') return null;
        return [0, 2, 4].map(i => parseInt(intero.slice(i, i + 2), 16)) as Rgb;
    }
    const rgb = testo.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/]\s*([\d.]+%?))?\s*\)$/);
    if (rgb && (rgb[4] === undefined || rgb[4] === '1' || rgb[4] === '100%')) return [+rgb[1], +rgb[2], +rgb[3]];
    return null;
}

const luminanza = (c: Rgb) => {
    const [r, g, b] = c.map(v => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrasto = (a: Rgb, b: Rgb) => {
    const [chiaro, scuro] = [luminanza(a), luminanza(b)].sort((x, y) => y - x);
    return (chiaro + 0.05) / (scuro + 0.05);
};

/** 3:1 solo se la stessa regola dichiara un testo grande: da 24 px, o da 18,66 px in grassetto. */
export function soglia(regola: Map<string, string>): number {
    const corpo = regola.get('font-size')?.match(/^([\d.]+)(px|rem)$/);
    if (!corpo) return 4.5;
    const px = Number(corpo[1]) * (corpo[2] === 'rem' ? 16 : 1);
    const grassetto = /^(bold|bolder|[789]00)$/.test(regola.get('font-weight') ?? '');
    return px >= 24 || (px >= 18.66 && grassetto) ? 3 : 4.5;
}

export function coppie(file: string, css: string, token: Map<string, string>) {
    return regole(css).flatMap(({ selettore, corpo, dentro }) => {
        if (dentro.includes('print')) return [];
        const regola = new Map<string, string>();
        // `background` e `background-color` scrivono lo stesso fondo: vale l'ultimo
        for (const [nome, valore] of dichiarazioni(corpo)) regola.set(nome === 'background' ? 'background-color' : nome, valore);
        const testo = colore(regola.get('color') ?? '', token);
        const fondo = colore(regola.get('background-color') ?? '', token);
        if (!testo || !fondo) return [];
        return [{ chiave: `${file} ${selettore}`, rapporto: contrasto(testo, fondo), minimo: soglia(regola) }];
    });
}

describe('contrasto nel CSS', () => {
    it('legge colori, regole annidate e testo grande', () => {
        const token = new Map([['--blu', '#4a9eff'], ['--alias', 'var(--blu)']]);
        expect(colore('var(--alias)', token)).toEqual([74, 158, 255]);
        expect(colore('var(--manca, white)', token)).toEqual([255, 255, 255]);
        expect(colore('rgb(1, 2, 3)', token)).toEqual([1, 2, 3]);
        expect(colore('rgba(1, 2, 3, 0.5)', token)).toBeNull();
        expect(colore('#ffffff80', token)).toBeNull();
        const trovate = coppie('a.css', '@media (x) { .a { background: var(--blu) !important; color: white; } }'
            + '@media print { .no { background: #fff; color: #fff; } }'
            + '.b { color: #fff; background-color: #000; font-size: 2rem; }', token);
        expect(trovate.map(c => [c.chiave, c.rapporto.toFixed(2), c.minimo])).toEqual([['a.css .a', '2.75', 4.5], ['a.css .b', '21.00', 3]]);
    });

    const file = readdirSync(STILI).filter(f => f.endsWith('.css')).sort((a, b) => Number(b === 'design-tokens.css') - Number(a === 'design-tokens.css') || a.localeCompare(b));
    const testi = file.map(f => [f, readFileSync(STILI + f, 'utf8')] as const);
    const token = new Map<string, string>();
    for (const [, css] of testi) {
        for (const { selettore, corpo, dentro } of regole(css)) {
            if (dentro || !selettore.split(',').some(s => s.trim() === ':root')) continue;
            for (const [nome, valore] of dichiarazioni(corpo)) if (nome.startsWith('--') && !token.has(nome)) token.set(nome, valore);
        }
    }

    it.each(SPEZZATE)('%s: il testo di «%s» sul fondo di «%s» sta sopra 4,5:1', (nome, daTesto, daFondo) => {
        const tutte = regole(testi.find(([f]) => f === nome)![1]);
        const ultimo = (selettore: string, ...nomi: string[]) => tutte
            .filter(r => !r.dentro && r.selettore.split(',').some(s => s.trim() === selettore))
            .flatMap(r => dichiarazioni(r.corpo).filter(([n]) => nomi.includes(n)).map(([, v]) => v))
            .pop() ?? '';
        const testo = colore(ultimo(daTesto, 'color'), token);
        const fondo = colore(ultimo(daFondo, 'background', 'background-color'), token);
        // se una delle due regole sparisce o cambia nome, la coppia va aggiornata
        expect(testo).not.toBeNull();
        expect(fondo).not.toBeNull();
        expect(contrasto(testo!, fondo!)).toBeGreaterThanOrEqual(4.5);
    });

    // il fondo di questi testi viene da un antenato: si provano contro i fondi scuri dell'app
    const FONDI_SCURI = ['--desktop-bg', '--desktop-bg-secondary', '--desktop-bg-tertiary', '--desktop-card', '--color-neutral-800', '--color-neutral-900'];
    it.each(['--color-error', '--color-primary-400'])('il testo rosso %s sta sopra 4,5:1 su ogni fondo scuro', rosso => {
        const testo = colore(`var(${rosso})`, token)!;
        const sotto = FONDI_SCURI.filter(fondo => contrasto(testo, colore(`var(${fondo})`, token)!) < 4.5);
        expect(sotto).toEqual([]);
    });

    const leggi = (nome: string) => regole(testi.find(([f]) => f === nome)![1]);
    it('la riga col prerequisito mancante sbiadisce il contenuto, non il distintivo', () => {
        // un'opacità sulla riga sbiadisce anche il distintivo «Manca: …», e il contrasto a schermo scende sotto soglia
        const sbiadite = leggi('desktop.css').filter(r => r.selettore.includes('.browser-item.prereq-unmet') && /(^|;)\s*opacity\s*:/.test(r.corpo));
        expect(sbiadite).toHaveLength(1);
        for (const selettore of sbiadite[0].selettore.split(/,(?![^(]*\))/).map(s => s.trim())) {
            expect(selettore).toMatch(/\.prereq-unmet .*\.item-(name|action|meta)/);
            if (selettore.includes('.item-meta')) expect(selettore).toContain(':not(.item-level-warning');
        }
    });

    it('i rossi del catalogo talenti dati con `style` dal .tsx sono ridefiniti chiari', () => {
        // la coppia testo/fondo qui non si legge dal CSS: si controlla che la variabile sia ridefinita sugli elementi giusti
        const chiaro = leggi('desktop.css').find(r => r.selettore.includes('.detail-category') && r.corpo.includes('--desktop-accent-red'));
        for (const selettore of ['.browser-item .item-category', '.feat-item-category', '.detail-category', '.detail-prereqs-unmet']) {
            expect(chiaro?.selettore.split(',').map(s => s.trim())).toContain(selettore);
        }
        const rosso = colore(/--desktop-accent-red:\s*([^;]+)/.exec(chiaro!.corpo)![1], token)!;
        expect(FONDI_SCURI.filter(fondo => contrasto(rosso, colore(`var(${fondo})`, token)!) < 4.5)).toEqual([]);
    });

    it('sul telefono il «Compra» spento resta a opacità piena', () => {
        // `.mobile-character-sheet button:disabled` sbiadisce a 0,4 e batte `.buy-weapon-btn:disabled`
        const vince = leggi('mobile-character-sheet.css').find(r => r.selettore === '.mobile-character-sheet button:disabled:is(.buy-weapon-btn, .buy-btn)');
        expect(vince?.corpo).toMatch(/opacity:\s*1\b/);
    });

    it.each([
        ['VariantRulesPanel.tsx', 'getLevelColor'],
        ['CommanderModal.tsx', 'getTierColor'],
        ['ExemplarModal.tsx', 'getIkonTypeColor'],
    ])('%s: i colori di %s reggono il testo bianco', (componente, nome) => {
        // il colore arriva da una funzione del .tsx: la scansione dei fogli non lo vede
        const sorgente = readFileSync(fileURLToPath(new URL(`../components/desktop/${componente}`, import.meta.url)), 'utf8');
        const funzione = new RegExp(`const ${nome}[\\s\\S]*?\\n {4}\\};`).exec(sorgente)![0];
        const fondi = [...funzione.matchAll(/return '([^']+)'/g)].map(m => m[1]);
        expect(fondi.length).toBeGreaterThanOrEqual(3);
        expect(fondi.filter(fondo => contrasto([255, 255, 255], colore(fondo, token)!) < 4.5)).toEqual([]);
    });

    it('VariantRulesPanel.tsx: i fondi scritti in linea sotto testo bianco stanno sopra 4,5:1', () => {
        const sorgente = readFileSync(fileURLToPath(new URL('../components/desktop/VariantRulesPanel.tsx', import.meta.url)), 'utf8');
        const fondi = [...sorgente.matchAll(/background: '([^']+)',\s*color: 'white'/g)].map(m => m[1]);
        expect(fondi.length).toBeGreaterThan(0);
        expect(fondi.filter(fondo => contrasto([255, 255, 255], colore(fondo, token)!) < 4.5)).toEqual([]);
    });

    const ultimaDi =(nome: string, selettore: string, ...proprieta: string[]) => leggi(nome)
        .filter(r => !r.dentro && r.selettore.split(',').some(s => s.trim() === selettore))
        .flatMap(r => dichiarazioni(r.corpo).filter(([n]) => proprieta.includes(n)).map(([, v]) => v))
        .pop() ?? '';

    // testo in una regola, fondo nella carta che lo contiene
    it.each([
        ['gunslinger-archetype-modal.css', '.way-card', ['.way-card .way-name', '.way-card .way-skill', '.way-card .way-deeds', '.deed-name']],
        ['swashbuckler-archetype-modal.css', '.style-card', ['.style-card .style-name', '.style-card .style-skill', '.style-card .style-bravado']],
        ['psychic-archetype-modal.css', '.mind-card', ['.mind-card .mind-name', '.mind-card .mind-cantrips']],
        ['werecreature-archetype-modal.css', '.type-card', ['.type-card .type-name', '.type-card .type-animal', '.type-card .type-speed']],
        ['thaumaturge-archetype-modal.css', '.thaumaturge-archetype-modal-content .implement-card',
            ['.thaumaturge-archetype-modal-content .implement-card .implement-name', '.thaumaturge-archetype-modal-content .implement-card .implement-type']],
        ['summoner-modal.css', '.eidolon-card', ['.eidolon-card .eidolon-name', '.eidolon-card .eidolon-tradition']],
    ])('%s: i testi sulla carta «%s» stanno sopra 4,5:1', (nome, carta, testiDellaCarta) => {
        const fondo = colore(ultimaDi(nome, carta, 'background', 'background-color'), token);
        expect(fondo).not.toBeNull();
        const sotto = testiDellaCarta.filter(selettore => {
            const testo = colore(ultimaDi(nome, selettore, 'color'), token);
            return !testo || contrasto(testo, fondo!) < 4.5;
        });
        expect(sotto).toEqual([]);
    });

    // il riquadro azzurro dà al testo un colore scuro: il campo di testo non può tenere il fondo scuro dell'app
    it('Comandante: il campo nel riquadro dello stendardo ha fondo e testo propri', () => {
        const campo = '.commander-modal-content .banner-benefits input';
        const fondo = colore(ultimaDi('commander-modal.css', campo, 'background', 'background-color'), token);
        expect(fondo).not.toBeNull();
        for (const selettore of [campo, `${campo}::placeholder`]) {
            const testo = colore(ultimaDi('commander-modal.css', selettore, 'color'), token);
            expect(testo && contrasto(testo, fondo!), selettore).toBeGreaterThanOrEqual(4.5);
        }
    });

    it('il distintivo delle abilità regge sul proprio velo, su ogni fondo scuro', () => {
        const velo = /rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/.exec(ultimaDi('desktop.css', '.badge.skill', 'background'))!.slice(1).map(Number);
        const testo = colore(ultimaDi('desktop.css', '.badge.skill', 'color'), token)!;
        const sotto = FONDI_SCURI.filter(fondo => {
            const base = colore(`var(${fondo})`, token)!;
            return contrasto(testo, base.map((c, i) => velo[i] * velo[3] + c * (1 - velo[3])) as Rgb) < 4.5;
        });
        expect(sotto).toEqual([]);
    });

    // I fogli d'archetipo si caricano con la scheda: un colore senza contenitore veste anche le altre finestre.
    it.each(['gunslinger', 'psychic', 'swashbuckler', 'thaumaturge', 'werecreature'])(
        '%s-archetype: i nomi condivisi si colorano solo nella propria finestra', archetipo => {
            const sconfinano = leggi(`${archetipo}-archetype-modal.css`)
                .filter(r => dichiarazioni(r.corpo).some(([n]) => ['color', 'background', 'background-color', 'border-color'].includes(n)))
                .flatMap(r => r.selettore.split(',').map(s => s.trim()))
                .filter(s => /\.(feat-name|feat-level|cantrip-item|implement-card|prof-value)(?![\w-])/.test(s))
                .filter(s => !s.startsWith(`.${archetipo}-archetype-modal-content `));
            expect(sconfinano).toEqual([]);
        });

    it('ogni coppia testo/fondo dichiarata insieme sta sopra la soglia', () => {
        const tutte = testi.flatMap(([f, css]) => coppie(f, css, token));
        // la scansione vede davvero i fogli di stile
        expect(token.size).toBeGreaterThan(50);
        expect(tutte.length).toBeGreaterThan(200);
        const sotto = tutte.filter(c => c.rapporto < c.minimo);
        const nuove = sotto.filter(c => !NOTI.includes(c.chiave)).map(c => `${c.chiave} — ${c.rapporto.toFixed(2)}:1, minimo ${c.minimo}`).sort();
        expect(nuove).toEqual([]);
        // una voce corretta si toglie dall'elenco
        expect(NOTI.filter(chiave => !sotto.some(c => c.chiave === chiave))).toEqual([]);
        expect(NOTI.length).toBeLessThanOrEqual(TETTO_NOTI);
    });
});
