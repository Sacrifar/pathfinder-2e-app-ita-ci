/**
 * Banco, controlli su tutti i dati, punto 1: testi e nomi. Ogni voce del catalogo (non solo quelle dei personaggi di prova) ha nome e
 * descrizione italiani, e la descrizione italiana dice gli stessi numeri, dadi, distanze, durate, CD, gradi e termini di quella inglese
 * del JSON grezzo di Foundry. Gli scarti noti stanno uno per uno in `eccezioni.ts`: uno nuovo è rosso, uno superato pure.
 *
 * Altrove, e quindi non qui: privilegi di classe (classFeatureDescriptionsIt.test.ts), nomi di privilegi, stirpi, retaggi e classi
 * (nomiInglesi.test.ts), markup e formule residue a schermo
 * (descriptionResidualMarkupScan, descriptionRawFormulaScan), piedi residui (distanzeInMetriIt), creature (audit propri).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FAMILIAR_ABILITIES_IT } from '../../data/familiarAbilitiesIt';
import { ancestries, heritages } from '../../data';
import { getContentNameIt } from '../../data/translations';
import type { ContentCategory } from '../../data/i18n';
import { parsePF2EAnnotations } from '../../utils/pf2eAnnotationParser';
import { SCARTI_NOMI, SCARTI_TESTI, fuoriRegistro } from './eccezioni';
import { descrizione, grezzi, tabellaIt, type Grezzo } from './grezzi';
import { chiave, confrontaProsa, confrontaTesti, numeri, pulisci, separa } from './testi';

const PACCHETTI: Array<{ pacchetto: string; categoria: ContentCategory; tabelle: string[] }> = [
    { pacchetto: 'feats', categoria: 'feat', tabelle: ['feats'] },
    { pacchetto: 'spells', categoria: 'spell', tabelle: ['spells'] },
    // Le armi e le armature hanno una tabella a parte; a parità di voce vince `equipment`
    { pacchetto: 'equipment', categoria: 'equipment', tabelle: ['equipment-combat', 'equipment'] },
    { pacchetto: 'actions', categoria: 'action', tabelle: ['actions'] },
    { pacchetto: 'conditions', categoria: 'condition', tabelle: ['conditions'] },
    { pacchetto: 'backgrounds', categoria: 'background', tabelle: ['backgrounds'] },
];

interface Coppia { voce: string; en: string; it: string | undefined }

const etichetta = (pacchetto: string, v: Grezzo): string => `${pacchetto}/${v._id} ${v.name}`;

const testiBulk = (): Coppia[] => PACCHETTI.flatMap(({ pacchetto, tabelle }) => {
    const it: Record<string, string> = Object.assign({}, ...tabelle.map(t => tabellaIt(t).descriptions));
    return grezzi(pacchetto).map(v => ({ voce: etichetta(pacchetto, v), en: descrizione(v), it: it[v._id] }));
});

const testiFamiglio = (): Coppia[] => grezzi('familiar-abilities').map(v => ({ voce: etichetta('familiar-abilities', v), en: descrizione(v), it: FAMILIAR_ABILITIES_IT[v.file]?.[1] }));

const testiRetaggi = (): Coppia[] => {
    const it = new Map(heritages.map(h => [h.name, h.descriptionIt]));
    return grezzi('heritages').map(v => ({ voce: etichetta('heritages', v), en: descrizione(v), it: it.get(v.name) }));
};

/** Le quattro righe di ogni carta critica: il testo inglese sta fra `<blockquote>` nello stesso ordine della tabella italiana */
const testiCarte = (): Coppia[] => {
    const it = JSON.parse(readFileSync(join(process.cwd(), 'src/data/i18n/criticaldeck.it.json'), 'utf8')) as Record<'hit' | 'fumble', Record<string, [string, string][]>>;
    return grezzi('criticaldeck').flatMap(v => {
        const [, mazzo, numero] = /critical-(hit|fumble)-deck-(\d+)/.exec(v.file)!;
        const html = (v as unknown as { pages: Array<{ text: { content: string } }> }).pages[0].text.content;
        return [...html.matchAll(/<blockquote>([\s\S]*?)<\/blockquote>/g)].map((m, i) => ({
            voce: `criticaldeck/${v.file} riga ${i + 1}`, en: m[1], it: it[mazzo as 'hit' | 'fumble'][numero]?.[i]?.[1],
        }));
    });
};

const scarti = (coppie: Coppia[], confronta = confrontaTesti): Record<string, string[]> => Object.fromEntries(coppie.flatMap(({ voce, en, it }) => {
    if (!pulisci(en) && !it) return [];
    const trovati = it?.trim() ? confronta(en, it) : ['descrizione italiana assente'];
    return trovati.length ? [[voce, trovati] as const] : [];
}));

describe('banco dati: nomi italiani di tutto il catalogo', () => {
    const senza = (pacchetto: string, nome: (v: Grezzo) => string | undefined): Record<string, string[]> =>
        Object.fromEntries(grezzi(pacchetto).filter(v => !nome(v)?.trim()).map(v => [etichetta(pacchetto, v), ['nome italiano assente']]));

    it.each(PACCHETTI)('$pacchetto: ogni voce ha il nome italiano', ({ pacchetto, categoria }) => {
        expect(grezzi(pacchetto).length).toBeGreaterThan(40);
        expect(fuoriRegistro(senza(pacchetto, v => getContentNameIt(categoria, v.name)), SCARTI_NOMI, new RegExp(`^${pacchetto}/`))).toEqual([]);
    });

    it('abilità del famiglio: ogni voce ha il nome italiano', () => {
        expect(fuoriRegistro(senza('familiar-abilities', v => FAMILIAR_ABILITIES_IT[v.file]?.[0]), SCARTI_NOMI, /^familiar-abilities\//)).toEqual([]);
    });
});

describe('banco dati: descrizioni italiane contro il JSON grezzo', () => {
    it('talenti, incantesimi, oggetti, azioni, condizioni e background', () => {
        const coppie = testiBulk();
        expect(coppie.length).toBeGreaterThan(15000);
        expect(fuoriRegistro(scarti(coppie), SCARTI_TESTI, /^(?:feats|spells|equipment|actions|conditions|backgrounds)\//)).toEqual([]);
    });

    it('retaggi, abilità del famiglio e carte critiche', () => {
        const prosa = [...testiRetaggi(), ...testiFamiglio()];
        const carte = testiCarte();
        expect(prosa.length).toBeGreaterThan(400);
        expect(carte.length).toBe(424);
        expect(fuoriRegistro({ ...scarti(prosa, confrontaProsa), ...scarti(carte) }, SCARTI_TESTI, /^(?:heritages|familiar-abilities|criticaldeck)\//)).toEqual([]);
    });

    it('stirpi: descrizione italiana presente', () => {
        expect(ancestries.length).toBeGreaterThan(40);
        expect(ancestries.filter(a => !a.descriptionIt?.trim()).map(a => a.name)).toEqual([]);
    });
});

/** Ciò che un'annotazione semplice deve mostrare, ricavato dal suo contenuto e non dal parser dell'app */
function attesa(k: string, lingua: 'en' | 'it'): RegExp | undefined {
    const area = /^Template (?:type:)?\w+\|distance:(\d+)$/.exec(k);
    if (area) {
        const metri = String(Math.round(Number(area[1]) * 3) / 10).replace('.', ',');
        return lingua === 'en' ? new RegExp(`(?<!\\d)${area[1]}[- ](?:foot|feet)`) : new RegExp(`(?<![\\d,])${metri} m(?:etri)?\\b`);
    }
    const danno = /^Damage \(?(\d+d\d+)\)?(?:\[[\w,]*\])?$/.exec(k);
    if (danno) return new RegExp(`(?<!\\d)${danno[1]}(?!\\d)`);
    const cd = /^Check [\w-]+(?:\|basic)?\|dc:(\d+)(?:\|basic)?$/.exec(k);
    return cd ? new RegExp(`${lingua === 'en' ? 'DC' : 'CD'} ${cd[1]}(?!\\d)`) : undefined;
}

describe('banco dati: annotazioni del catalogo rese a schermo', () => {
    it('aree, dadi e CD di ogni annotazione diversa si leggono uguali al contenuto grezzo, in inglese e in italiano', () => {
        const distinte = new Map<string, { testo: string; k: string }>();
        for (const { en } of testiBulk()) {
            for (const a of separa(en).annotazioni) {
                const k = a.etichetta || a.tag === 'tiro' ? undefined : chiave(a);
                if (k) distinte.set(k, { testo: `@${a.tag}[${a.contenuto}]`, k });
            }
        }
        let viste = 0;
        const errate: string[] = [];
        for (const { testo, k } of distinte.values()) {
            for (const lingua of ['en', 'it'] as const) {
                const re = attesa(k, lingua);
                if (!re) continue;
                viste++;
                const reso = pulisci(parsePF2EAnnotations(testo, lingua, 1));
                if (!re.test(reso)) errate.push(`${lingua} ${testo} -> ${reso}`);
            }
        }
        expect(viste).toBeGreaterThan(400);
        expect(errate).toEqual([]);
    });
});

describe('banco dati: i controlli sui testi vedono gli errori (prove sintetiche)', () => {
    const EN = '<p>Each creature in a @Template[cone|distance:30] takes @Damage[2d6[fire]] damage (DC 20 Reflex save) and is @UUID[x.Frightened]{Frightened 2} for 1 minute.</p><ul><li>5 feet</li></ul><p><strong>Critical Success</strong> 10 rounds</p>';
    const IT = '<p>Ogni creatura in un @Template[cone|distance:30] subisce @Damage[2d6[fire]] danni (tiro salvezza su Riflessi con CD 20) ed è @UUID[x.Frightened]{Spaventata 2} per 1 minuto.</p><ul><li>1,5 m</li></ul><p><strong>Successo Critico</strong> 10 round</p>';

    it('la traduzione giusta non dà scarti', () => {
        expect(confrontaTesti(EN, IT)).toEqual([]);
    });

    it.each([
        ['dadi', '2d6[fire]', '3d6[fire]', /numeri|annotazioni/],
        ['tipo di danno', '2d6[fire]', '2d6[cold]', /termini assenti in italiano: danno fire/],
        ['area', 'distance:30', 'distance:15', /numeri|annotazioni/],
        ['CD', 'CD 20', 'CD 21', /numeri: EN \[CD 20\] IT \[CD 21\]/],
        ['valore di una condizione', 'Spaventata 2', 'Spaventata 3', /numeri: EN \[2\]/],
        ['distanza', '1,5 m', '5 m', /numeri/],
        ['durata', '10 round', '10 minuti', /numeri/],
        ['tiro salvezza', 'Riflessi', 'Tempra', /termini assenti in italiano: Reflex/],
        ['grado di successo', 'Successo Critico', 'Fallimento Critico', /gradi di successo/],
        ['voce di elenco persa', '<li>1,5 m</li>', '<li>1,5 m</li><li>altro</li>', /<li>/],
        ['etichetta di un\'area', '@Template[cone|distance:30]', '@Template[cone|distance:30]{cono di 6 m}', /etichette/],
    ])('%s sbagliato: rosso', (_nome, da, a, scarto) => {
        expect(IT).toContain(da);
        expect(confrontaTesti(EN, IT.replace(da, a)).join('\n')).toMatch(scarto);
    });

    it('le migliaia all\'inglese in un testo italiano valgono un millesimo: rosso', () => {
        expect(confrontaTesti('Cost 20,000 gp', 'Costo 20,000 mo')).toEqual(['numeri: EN [20000] IT [20]']);
        expect(confrontaTesti('Cost 20,000 gp', 'Costo 20.000 mo')).toEqual([]);
    });

    it('una superficie convertita come lunghezza è rossa, il lato o i metri quadrati giusti no', () => {
        expect(confrontaTesti('a 10-foot-square area', 'un\'area di 0,9 m²')).toHaveLength(1);
        expect(confrontaTesti('a 10-foot-square area', 'un\'area di 9 m²')).toEqual([]);
        expect(confrontaTesti('a 10-foot-square area', 'un quadrato di 3 m di lato')).toEqual([]);
    });

    it('un dado perso è rosso anche se il testo italiano ha un «un»', () => {
        expect(confrontaProsa('It takes @Damage[1d4[persistent,acid]] in an area', 'Subisce danni persistenti da acido in un\'area')).toEqual(['numeri: EN [1d4] IT []']);
        expect(confrontaTesti('It takes 1d4 damage in an area', 'Subisce danni in un\'area')).toEqual(['numeri: EN [1d4] IT []']);
    });

    it('un\'unità inglese rimasta nel testo italiano è rossa', () => {
        expect(confrontaTesti('Range 10 feet', 'Gittata 10 ft')).toEqual(['numeri: EN [3 m] IT [10]']);
    });

    it('le conversioni sono quelle del glossario', () => {
        const u = (testo: string, lingua: 'en' | 'it') => numeri(testo, lingua).map(n => [Math.round(n.valore * 1e4) / 1e4, n.unita]);
        expect(u('5, 10 or 15 feet', 'en')).toEqual([[1.5, 'm'], [3, 'm'], [4.5, 'm']]);
        expect(u('2 miles, 6 inches, 100 pounds', 'en')).toEqual([[3000, 'm'], [0.15, 'm'], [50, 'kg']]);
        expect(u('3 km, 15 cm, 1.500 kg', 'it')).toEqual([[3000, 'm'], [0.15, 'm'], [1500, 'kg']]);
    });

    it('una descrizione assente è uno scarto, e il registro boccia scarti nuovi, cambiati e superati', () => {
        expect(scarti([{ voce: 'feats/x X', en: '<p>Text</p>', it: undefined }])).toEqual({ 'feats/x X': ['descrizione italiana assente'] });
        const registro = { 'feats/a A': { scarto: ['numeri: EN [1] IT [2]'], tipo: 'eccezione' as const, motivo: 'prova' } };
        expect(fuoriRegistro({ 'feats/a A': ['numeri: EN [1] IT [2]'] }, registro, /^feats/)).toEqual([]);
        expect(fuoriRegistro({ 'feats/a A': ['numeri: EN [1] IT [3]'] }, registro, /^feats/)).toHaveLength(1);
        expect(fuoriRegistro({}, registro, /^feats/)[0]).toMatch(/superat/);
        expect(fuoriRegistro({ 'feats/b B': ['x'] }, {}, /^feats/)[0]).toMatch(/nuovo/);
    });
});
