/**
 * Banco, controlli su tutti i dati, punto 3: danni e potenziamenti. Per ogni incantesimo con danni, a ogni rango dal suo al 10°, i dadi, i
 * tipi e gli aumenti che l'app mostra sono quelli ricavati dal JSON grezzo (`danni.ts`), in inglese e in italiano. Gli scarti noti stanno
 * uno per uno in `eccezioni.ts`.
 */
import { describe, expect, it } from 'vitest';
import { getConditionalPersistentEntries } from '../../data/spellPersistentFromText';
import { getSpells } from '../../data/pf2e-loader';
import { getDisplayedSpellDamage } from '../../utils/spellDisplayDamage';
import { getHeightenedSpellData } from '../../utils/spellHeightening';
import { localizeSpellDamage } from '../../utils/spellText';
import { aumentoNelTesto, dannoAtteso, dannoDiverso, formula, leggiDanno, mostraParte, persistenteColRango, persistentiNelTesto, potenziamentoDiverso, ranghiFissiDiversi, rangoBase, valuta, type Parte } from './danni';
import { SCARTI_DANNI, SCARTI_PERSISTENTI, SCARTI_POTENZIAMENTI, fuoriRegistro } from './eccezioni';
import { grezzi, type Grezzo } from './grezzi';

/** Le parole italiane dei tipi secondo il glossario (docs/GLOSSARIO-IT.md), scritte qui e non lette dalla tabella dell'app */
const TIPI_IT: Record<string, string> = {
    fuoco: 'fire', freddo: 'cold', acido: 'acid', elettricità: 'electricity', sonoro: 'sonic', forza: 'force', vitalità: 'vitality', vuoto: 'void', spirituale: 'spirit',
    mentale: 'mental', veleno: 'poison', contundente: 'bludgeoning', perforante: 'piercing', tagliente: 'slashing', sanguinamento: 'bleed', 'senza tipo': 'untyped',
};

const etichetta = (v: Grezzo): string => `spells/${v._id} ${v.name}`;
const conDanno = (): Grezzo[] => grezzi('spells').filter(v => Object.keys((v.system.damage as object | undefined) ?? {}).length > 0);
const ranghi = (v: Grezzo): number[] => Array.from({ length: 11 - rangoBase(v) }, (_, i) => rangoBase(v) + i);
const caricati = () => new Map(getSpells().map(s => [s.id, s]));

// Nei casi verificati sulle fonti il dato strutturato è errato. L'oracolo
// legge passo e dado dal testo grezzo, indipendentemente dalle errata del loader.
const dalTesto = new Set(['Breath of Life', 'Wall of Ice', 'Gluttonous Growth', 'Theatrical Throwdown', 'Tacky Pine Sap', 'Lost Things Returned', 'Elemental Annihilation Wave']);
function fonteDanno(v: Grezzo): Grezzo {
    if (!dalTesto.has(v.name)) return v;
    const testo = aumentoNelTesto(v);
    const ids = Object.keys(v.system.damage as object);
    if (v.name === 'Elemental Annihilation Wave' && testo?.aumenti.length === 2) {
        const damage = Object.fromEntries(Object.entries(v.system.damage as Record<string, { type: string }>).map(
            ([id, part]) => [id, testo.aumenti[part.type === 'bludgeoning' ? 0 : 1]]));
        return { ...v, system: { ...v.system, heightening: { type: 'interval', interval: testo.intervallo, damage } } };
    }
    if (ids.length !== 1 || testo?.aumenti.length !== 1) throw new Error(etichetta(v));
    const heightening = { type: 'interval', interval: testo.intervallo, damage: { [ids[0]]: testo.aumenti[0] } };
    return { ...v, system: { ...v.system, heightening } };
}

/** Il danno mostrato a un rango: i trucchetti e gli incantesimi focalizzati salgono col livello, gli altri con lo slot */
function mostrato(spell: ReturnType<typeof getSpells>[number], base: number, rango: number): string | null | undefined {
    const daSolo = spell.rank === 0 || spell.traits.includes('cantrip') || spell.traits.includes('focus');
    return daSolo ? getDisplayedSpellDamage(spell, rango * 2) : rango === base ? spell.damage : getHeightenedSpellData(spell, rango).damage;
}

/** Uno scarto per incantesimo, col primo rango a cui compare e quanti ranghi tocca */
function scartiPerRango(voce: Grezzo, diverso: (rango: number) => string): string[] {
    const trovati = ranghi(voce).flatMap(r => { const d = diverso(r); return d ? [[r, d] as const] : []; });
    return trovati.length ? [`dal rango ${trovati[0][0]} (${trovati.length} ranghi): ${trovati[0][1]}`] : [];
}

describe('banco dati: danni degli incantesimi a ogni rango contro il JSON grezzo', () => {
    it('la riga di Spruzzo Acido al 5° indica il tipo prima dello spargimento', () => {
        const spell = getSpells().find(s => s.name === 'Acid Splash')!;
        expect(localizeSpellDamage(getDisplayedSpellDamage(spell, 9), 'it')).toBe('3d6 acido + 2 acido da spargimento');
    });
    it.each(['en', 'it'] as const)('dadi, tipi e aumenti mostrati (%s)', lingua => {
        const app = caricati();
        const voci = conDanno();
        expect(voci.length).toBeGreaterThan(500);
        let confronti = 0;
        const trovati: Record<string, string[]> = {};
        for (const v of voci) {
            const spell = app.get(v._id);
            if (!spell) { trovati[etichetta(v)] = ['assente nell\'app']; continue; }
            const fonte = fonteDanno(v);
            const s = scartiPerRango(v, r => {
                confronti++;
                const testo = localizeSpellDamage(mostrato(spell, rangoBase(v), r), lingua);
                return dannoDiverso(dannoAtteso(fonte, r), leggiDanno(testo, lingua === 'it' ? TIPI_IT : {}));
            });
            if (s.length) trovati[etichetta(v)] = s;
        }
        expect(confronti).toBeGreaterThan(3500);
        expect(fuoriRegistro(trovati, SCARTI_DANNI, /^spells\//)).toEqual([]);
    });

    it('persistenti condizionali: ogni formula delle tabelle dell\'app è nel testo grezzo, a ogni rango', () => {
        const trovati: Record<string, string[]> = {};
        let voci = 0;
        for (const v of grezzi('spells')) {
            const tabella = getConditionalPersistentEntries(v.name);
            if (!tabella.length) continue;
            voci++;
            const intervallo = (v.system.heightening as { interval?: number } | undefined)?.interval || 1;
            const s = scartiPerRango(v, r => {
                if (r > rangoBase(v) && !persistenteColRango(v)) return '';
                const testo = persistentiNelTesto(v, r).map(mostraParte);
                const mancanti = tabella.flatMap(e => {
                    const f = e.byRank
                        ? formula(e.byRank[Math.max(...Object.keys(e.byRank).map(Number).filter(k => k <= r))] ?? '')
                        : formula(e.formula);
                    if (!f) return [];
                    const inc = e.byRank ? undefined : formula(e.increment ?? '');
                    const passi = Math.floor((r - rangoBase(v)) / (e.interval ?? intervallo));
                    const parte: Parte = { dadi: f.dadi + (inc?.dadi ?? 0) * passi, facce: f.facce || inc?.facce || 0, fisso: f.fisso + (inc?.fisso ?? 0) * passi, tipo: e.type, persistente: true };
                    return testo.includes(mostraParte(parte)) ? [] : [mostraParte(parte)];
                });
                return mancanti.length ? `tabella «${mancanti.join(', ')}», testo «${testo.join(', ')}»` : '';
            });
            if (s.length) trovati[etichetta(v)] = s;
        }
        expect(voci).toBeGreaterThan(40);
        expect(fuoriRegistro(trovati, SCARTI_PERSISTENTI, /^spells\//)).toEqual([]);
    });

    it('il testo «Heightened» e i dati di potenziamento, da cui l\'app calcola, dicono gli stessi dadi', () => {
        const app = caricati();
        const trovati = Object.fromEntries(grezzi('spells').flatMap(v => {
            const effettiva = dalTesto.has(v.name) ? { ...v, system: { ...v.system, heightening: app.get(v._id)?.heightening } } : v;
            const d = [potenziamentoDiverso(effettiva) ?? [], ranghiFissiDiversi(v)].flat();
            return d.length ? [[etichetta(v), d]] : [];
        }));
        expect(fuoriRegistro(trovati, SCARTI_POTENZIAMENTI, /^spells\//)).toEqual([]);
    });
});

describe('banco dati: i controlli sui danni vedono gli errori (prove sintetiche)', () => {
    const voce = (system: Record<string, unknown>): Grezzo => ({ file: 'x', _id: 'x', name: 'X', type: 'spell', system: { level: { value: 3 }, traits: { value: [] }, ...system } });
    const PALLA = voce({ damage: { 0: { formula: '6d6', type: 'fire', category: null } }, heightening: { type: 'interval', interval: 1, damage: { 0: '2d6' } } });

    it('l\'oracolo calcola intervalli, trucchetti e ranghi fissi', () => {
        expect(dannoAtteso(PALLA, 3).map(mostraParte)).toEqual(['6d6 fire']);
        expect(dannoAtteso(PALLA, 5).map(mostraParte)).toEqual(['10d6 fire']);
        const trucchetto = voce({ traits: { value: ['cantrip'] }, damage: { a: { formula: '1d4', type: 'acid' } }, heightening: { type: 'interval', interval: 2, damage: { a: '1d4' } } });
        expect(dannoAtteso(trucchetto, 5).map(mostraParte)).toEqual(['3d4 acid']);
        const fisso = voce({ damage: { a: { formula: '1d8', type: 'cold' }, b: { formula: '1', type: 'cold', category: 'persistent' } }, heightening: { type: 'fixed', levels: { 6: { damage: { a: { formula: '2d8', type: 'cold' } } } } } });
        expect(dannoAtteso(fisso, 7).map(mostraParte)).toEqual(['2d8 cold', '1 persistente cold']);
    });

    it.each([
        ['dadi', '9d6 fire'], ['facce', '10d8 fire'], ['tipo', '10d6 cold'], ['persistente di troppo', '10d6 persistent fire'], ['parte in più', '10d6 fire + 1 fire'], ['assente', null],
    ])('%s sbagliato: rosso', (_nome, testo) => {
        expect(dannoDiverso(dannoAtteso(PALLA, 5), leggiDanno('10d6 fire'))).toBe('');
        expect(dannoDiverso(dannoAtteso(PALLA, 5), leggiDanno(testo))).not.toBe('');
    });

    it('un tipo tradotto con la parola sbagliata è rosso', () => {
        expect(dannoDiverso(dannoAtteso(PALLA, 3), leggiDanno('6d6 fuoco', TIPI_IT))).toBe('');
        expect(dannoDiverso(dannoAtteso(PALLA, 3), leggiDanno('6d6 freddo', TIPI_IT))).not.toBe('');
    });

    it('le espressioni del testo si calcolano al rango; quelle che dipendono dal personaggio no', () => {
        expect(valuta('ceil(@item.rank/2)+1', 5)).toBe(4);
        expect(valuta('ternary(gte(@item.rank,6),2,1)', 5)).toBe(1);
        expect(valuta('@actor.level', 5)).toBeUndefined();
        const testo = voce({ description: { value: 'takes @Damage[(floor(@item.rank/2))d6[persistent,acid]] damage and @Damage[2d6[fire]]' } });
        expect(persistentiNelTesto(testo, 6).map(mostraParte)).toEqual(['3d6 persistente acid']);
    });

    it('un aumento diverso fra testo e dati è rosso', () => {
        const con = (testo: string) => voce({ ...PALLA.system, description: { value: `<p><strong>Heightened (+1)</strong> ${testo}</p>` } });
        expect(potenziamentoDiverso(con('The damage increases by 2d6.'))).toBeUndefined();
        expect(potenziamentoDiverso(con('The damage increases by 1d6.'))).toMatch(/testo \+1d6; dati \+2d6/);
        expect(potenziamentoDiverso(voce({ ...con('The damage increases by 2d6.').system, heightening: { type: 'interval', interval: 2, damage: { 0: '2d6' } } }))).toMatch(/ogni 1 nel testo, ogni 2 nei dati/);
        expect(potenziamentoDiverso(voce({ ...con('The damage increases by 2d6.').system, heightening: undefined }))).toMatch(/i dati non aumentano/);
        const fisso = voce({ damage: PALLA.system.damage, description: { value: '<p><strong>Heightened (5th)</strong> The damage increases to 9d6.</p>' } });
        expect(ranghiFissiDiversi(fisso)).toEqual(['5° rango: testo 9d6, dati 6d6']);
    });

    it('uno spargimento mostrato come danno normale è rosso', () => {
        const acido = voce({ damage: { a: { formula: '1', type: 'acid', category: 'splash' } } });
        expect(dannoDiverso(dannoAtteso(acido, 3), leggiDanno('1 splash acid'))).toBe('');
        expect(dannoDiverso(dannoAtteso(acido, 3), leggiDanno('1 acid'))).not.toBe('');
    });
});
