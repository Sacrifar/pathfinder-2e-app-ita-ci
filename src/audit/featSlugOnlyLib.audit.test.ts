/** Prova fissa dello scanner featSlugOnly: sorgenti finti, il rilevatore solo-slug diventa un caso (= audit rosso), i trattati no. */
import { describe, it, expect } from 'vitest';
import { readSources } from './featSlugSources';
import { collectStringConstants, scanFeatIdSource, stripComments, type FeatLiteralResolver } from './featSlugOnlyLib';

// Talento finto «double-slice» (slug) / «AbC123» (_id)
const resolve: FeatLiteralResolver = lit => {
    if (lit === 'double-slice') return { kind: 'slug', counterpart: 'AbC123' };
    if (lit === 'AbC123') return { kind: 'rawId', counterpart: 'double-slice' };
    if (lit === "enigma's-knowledge") return { kind: 'slug', counterpart: 'Zz9' };
    if (lit === 'Zz9') return { kind: 'rawId', counterpart: "enigma's-knowledge" };
    return undefined;
};
const scan = (src: string, constants: Map<string, string> = new Map()) => scanFeatIdSource('fake.ts', src, resolve, constants);

describe('featSlugOnly: il rilevatore solo-slug / solo-_id viene segnalato', () => {
    it('confronto con il solo slug = un caso (audit rosso)', () => {
        const f = scan(`export function hasDoubleSlice(c: Character): boolean {\n    return c.feats.some(f => f.featId === 'double-slice');\n}`);
        expect(f).toHaveLength(1);
        expect(f[0]).toMatchObject({ key: 'fake.ts::hasDoubleSlice::double-slice', kind: 'slug-only', counterpart: 'AbC123', lines: [2] });
    });
    it('confronto con il solo _id = un caso rawid-only', () => {
        const f = scan(`export function has(c) {\n    return c.feats.some(f => f.featId !== 'AbC123');\n}`);
        expect(f.map(x => [x.kind, x.counterpart])).toEqual([['rawid-only', 'double-slice']]);
    });
    it('anche con letterale a sinistra e con ?.featId', () => {
        expect(scan(`export function a(c) { return 'double-slice' === c.feat?.featId; }`)).toHaveLength(1);
    });
    it('array e Set inline con includes / has', () => {
        expect(scan(`export function a(c) { return ['double-slice', 'other'].includes(f.featId); }`)).toHaveLength(1);
        expect(scan(`export function a(c) { return new Set(['double-slice']).has(f.featId); }`)).toHaveLength(1);
    });
    it('const array / Set usata con .includes / .has', () => {
        const f = scan(`const IDS = new Set(['double-slice']);\nexport function a(c) { return c.feats.some(f => IDS.has(f.featId)); }`);
        expect(f.map(x => x.key)).toEqual(['fake.ts::IDS::double-slice']);
    });
    it('letterale con apostrofo escapato', () => {
        expect(scan(`export function a(c) { return c.feats.some(f => f.featId === 'enigma\\'s-knowledge'); }`).map(x => x.literal)).toEqual(["enigma's-knowledge"]);
        expect(scan(`export function a(c) { return c.feats.some(f => f.featId === 'enigma\\'s-knowledge' || f.featId === 'Zz9'); }`)).toEqual([]);
    });
});

describe('stripComments: gli apostrofi di un testo JSX non aprono una stringa che attraversa le righe', () => {
    it('un apostrofo in un testo JSX, poi un commento con un letterale (cancellato) e un confronto vero (resta)', () => {
        const src = [
            'export function M() {',
            "    return (<p>L'utente non c'e'</p>);",
            '}',
            "// c.featId === 'in-comment'",
            'export function N(c) {',
            "    return c.feats.some(f => f.featId === 'real-one');",
            '}',
        ].join('\n');
        const out = stripComments(src);
        expect(out).not.toContain('in-comment');
        expect(out).toContain("f.featId === 'real-one'");
        expect(out.split('\n')).toHaveLength(src.split('\n').length);
    });
    it('uno slug con apostrofo tra doppi apici seguito da un commento sulla stessa riga: il letterale resta, il commento va, la riga dopo e\' intatta', () => {
        const src = ['hasFeat(c, "thief\'s-calling"); // commento con \'apostrofo\' e featId === \'in-comment\'', "const next = c.feats.some(f => f.featId === 'real-two');"].join('\n');
        const out = stripComments(src);
        expect(out).toContain('"thief\'s-calling"');
        expect(out).not.toContain('commento');
        expect(out).not.toContain('in-comment');
        expect(out).toContain("f.featId === 'real-two'");
    });
    it('un apostrofo dentro un template literal su piu\' righe non apre una stringa: il codice dopo il template e il commento vero sono trattati bene', () => {
        const src = ["const MSG = `Don't panic:", "the user's feat isn't here`;", "c.feats.some(f => f.featId === 'real-three'); // vero commento 'x'"].join('\n');
        const out = stripComments(src);
        expect(out).toContain("Don't panic:");
        expect(out).toContain("the user's feat isn't here");
        expect(out).toContain("f.featId === 'real-three'");
        expect(out).not.toContain('vero commento');
    });
    it('un template literal puo\' attraversare le righe (non si tocca) e le stringhe con apici normali restano intere', () => {
        const src = "const A = `riga uno\n// non un commento\nriga tre`;\nconst B = 'a // b';\nconst C = 1; // vero commento";
        const out = stripComments(src);
        expect(out).toContain('// non un commento');
        expect(out).toContain("'a // b'");
        expect(out).not.toContain('vero commento');
    });
});

describe('stripComments: la versione a pezzi (slice) coincide con quella di riferimento carattere per carattere', () => {
    /** La versione precedente (lenta: `out += c`), tenuta qui solo come riferimento. */
    const reference = (source: string): string => {
        let out = '';
        let i = 0;
        let quote: string | null = null;
        while (i < source.length) {
            const c = source[i];
            const n = source[i + 1];
            if (quote) {
                out += c;
                if (c === '\\') { out += n ?? ''; i += 2; continue; }
                if (c === quote) quote = null;
                else if (c === '\n' && quote !== '`') quote = null;
                i++;
                continue;
            }
            if (c === '\'' || c === '"' || c === '`') { quote = c; out += c; i++; continue; }
            if (c === '/' && n === '/') { while (i < source.length && source[i] !== '\n') { out += ' '; i++; } continue; }
            if (c === '/' && n === '*') {
                while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) { out += source[i] === '\n' ? '\n' : ' '; i++; }
                out += '  ';
                i += 2;
                continue;
            }
            out += c;
            i++;
        }
        return out;
    };
    it('casi limite: commento a fine file senza invio, blocco non chiuso, escape in fondo, commenti vicini, URL in stringa', () => {
        const cases = [
            'a // fine', 'a /* b */ c', 'a /* mai chiuso', "x = 'a\\'b' // c", 'x = "https://x.it/a" // c', '/* a */ /* b */', '// a\n// b\nc', 'x = `a // b\n c` // d',
            "x = 'fine\\", '', '/', '//', '/*', 'a\n/* riga\ndue */\nb',
        ];
        for (const src of cases) expect(stripComments(src), JSON.stringify(src)).toBe(reference(src));
    });
    it('tutti i sorgenti scansionati (utils, data, components, pages, hooks, services): stesso testo del riferimento', () => {
        const sources = readSources();
        expect(sources.length).toBeGreaterThan(900);
        const different = sources.filter(s => stripComments(s.source) !== reference(s.source)).map(s => s.rel);
        expect(different).toEqual([]);
    });
});

describe('featSlugOnly: i casi trattati non sono segnalati', () => {
    it('slug e _id nella stessa funzione', () => {
        expect(scan(`export function a(c) { return c.feats.some(f => f.featId === 'double-slice' || f.featId === 'AbC123'); }`)).toEqual([]);
    });
    it('helper che risolve entrambe le forme vicino al confronto', () => {
        expect(scan(`export function a(c) {\n    return c.feats.some(f => f.featId === 'double-slice' || getFeatById(f.featId)?.id === 'double-slice');\n}`)).toEqual([]);
        expect(scan(`export function a(c) { return characterHasFeatId(c, 'AbC123') || c.feats.some(f => f.featId === 'double-slice'); }`)).toEqual([]);
    });
    it('l\'altra forma tramite una costante (VERSATILE_FONT_ID)', () => {
        const src = `export function a(c) { return c.feats.some(f => f.featId === 'double-slice' || f.featId === DOUBLE_SLICE_ID); }`;
        expect(scan(src)).toHaveLength(1);
        expect(scan(src, collectStringConstants(`export const DOUBLE_SLICE_ID = 'AbC123';`))).toEqual([]);
    });
    it('array con entrambe le forme', () => {
        expect(scan(`export function a(c) { return ['double-slice', 'AbC123'].includes(f.featId); }`)).toEqual([]);
        expect(scan(`const IDS = new Set(['double-slice', 'AbC123']);\nexport function a(c) { return IDS.has(f.featId); }`)).toEqual([]);
    });
    it('commenti, variabili locali, letterali sconosciuti e confronti non featId', () => {
        expect(scan(`export function a(c) {\n    // f.featId === 'double-slice'\n    /* f.featId === 'double-slice' */\n    return true;\n}`)).toEqual([]);
        expect(scan(`export function a(featId: string) { return featId === 'double-slice'; }`)).toEqual([]);
        expect(scan(`export function a(c) { return c.feats.some(f => f.featId === 'not-a-feat'); }`)).toEqual([]);
        expect(scan(`export function a(c) { return c.classId === 'double-slice'; }`)).toEqual([]);
    });
    it('stripComments conserva righe e stringhe con //', () => {
        const out = stripComments(`const u = 'http://x'; // c\nconst v = 1; /* a\nb */ const w = 2;`);
        expect(out.split('\n')).toHaveLength(3);
        expect(out).toContain(`'http://x'`);
        expect(out).not.toContain('// c');
    });
});
