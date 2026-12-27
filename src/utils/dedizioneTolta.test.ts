/**
 * Dedizione tolta e ripresa: i talenti dell'archetipo rimasti nel piano non danno niente finché manca, ma non riprendono gli usi spesi.
 * Un talento d'archetipo tolto davvero invece è nuovo, come ogni altro.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getFeatById, getFeats, getSpells } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { isInnateSpellSource } from '../data/innateSpellSources';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { prepareCharacterUpdate as salva } from './characterUpdate';
import { getRequiredDedications } from './dedicationRequirements';
import { removeFeat } from './featActions';
import { parseGrantedItems } from './featChoiceParsing';
import { getFeatPlanChoices } from './featPlanChoices';
import { applyFeatSelection, withoutFeatEntries } from './featSelection';
import { calculateMaxFocusPoints } from './focusCalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

const CHIAVI = ['slug', '_id'] as const;
type Chiave = typeof CHIAVI[number];
const talento = (slug: string, level: number, chiave: Chiave, choices?: string[]): CharacterFeat =>
    ({ featId: chiave === 'slug' ? slug : getFeatById(slug)!.rawId!, source: 'class', slotType: 'class', level, ...(choices ? { choices } : {}) });
/** I talenti si aggiungono dopo l'apertura, che riscriverebbe gli `_id` in slug */
const pg = (level: number, feats: CharacterFeat[], classe = 'Fighter') =>
    salva({ ...createEmptyCharacter(), level, classId: getClassIdByName(classe)!, feats } as Character);
const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const a = (c: Character, level: number) => salva({ ...c, level });
const chi = (f: CharacterFeat) => getFeatById(f.featId)!.id;
/** Come «Svuota»: escono quei talenti e ciò che avevano concesso, gli altri dell'archetipo restano nel piano */
const senza = (c: Character, ...via: CharacterFeat[]) => salva(withoutFeatEntries(c, c.feats.filter(f => !f.grantedBy && via.some(v => chi(v) === chi(f)))));
const con = (c: Character, ...feats: CharacterFeat[]) => salva({ ...c, feats: [...feats, ...c.feats] });
/** Presi dal selettore, uno alla volta, con ciò che concedono (Jalmeri Heavenseeker: Qi Spells) */
const prende = (c: Character, ...feats: CharacterFeat[]) => feats.reduce((pg, f) => {
    const feat = getFeatById(f.featId)!;
    const dopo = applyFeatSelection(pg, { feat, level: f.level, source: 'class', slotType: 'class', grantedItems: parseGrantedItems(feat) }, 0)!;
    return salva({ ...dopo, feats: dopo.feats.map(x => chi(x) === feat.id && !x.grantedBy ? { ...x, featId: f.featId } : x) });
}, c);
const punti = (c: Character) => `${c.spellcasting?.focusPool?.current ?? 0}/${c.spellcasting?.focusPool?.max ?? 0}`;
const puntiSpesi = (c: Character) => salva({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current: 0 } } });
/** Le voci che quel talento ha concesso */
const concessi = (c: Character, da: CharacterFeat) => c.feats.filter(f => f.grantedBy && getFeatById(f.grantedBy)?.id === chi(da)).map(chi);
/** «usi/massimo» delle righe innate con un limite, di quel talento o di tutti */
const usi = (c: Character, f?: CharacterFeat) => (c.spellcasting?.innateSpells ?? [])
    .filter(r => r.maxUses > 0 && r.maxUses < 999 && (!f || r.sourceKey === getFeatById(f.featId)!.rawId || r.sourceKey === chi(f)))
    .map(r => `${r.uses}/${r.maxUses}`);
const tuttoSpeso = (c: Character) => salva({ ...c, spellcasting: { ...c.spellcasting!,
    innateSpells: c.spellcasting!.innateSpells!.map(r => r.maxUses > 0 && r.maxUses < 999 ? { ...r, uses: 0 } : r) } });

describe.each(CHIAVI)('Ammaliatore (%s)', chiave => {
    const occulti = [1, 2, 3].map(rank => getSpells().find(s => s.rank === rank && s.traditions.includes('occult')
        && s.traits.some(t => t === 'mental' || t === 'illusion') && !s.traits.includes('cantrip') && !s.traits.includes('focus'))!.id);
    const dedizione = talento('captivator-dedication', 2, chiave), base = talento('basic-captivator-spellcasting', 4, chiave, occulti);
    const speso = () => tuttoSpeso(pg(5, [dedizione, base]));

    it.each([['subito', (c: Character) => c], ['riaprendo la scheda', riaperto], ['passando dal 1° livello', (c: Character) => a(riaperto(a(c, 1)), 5)],
        ['dopo un altro salvataggio', salva]])('tolta la Dedizione e ripresa %s: l\'incantesimo speso resta speso', (_, intanto) => {
        const c = speso();
        expect(usi(c)).toEqual(['0/1']);
        const priva = senza(c, dedizione);
        expect(usi(priva)).toEqual([]);
        expect(usi(con(intanto(priva), dedizione))).toEqual(['0/1']);
        expect(usi(riaperto(con(intanto(priva), dedizione)))).toEqual(['0/1']);
    });

    it('un\'altra Dedizione al suo posto, poi di nuovo la prima: resta speso', () => {
        const altra = con(senza(speso(), dedizione), talento('acrobat-dedication', 2, chiave));
        expect(usi(altra)).toEqual([]);
        expect(usi(con(senza(altra, talento('acrobat-dedication', 2, chiave)), dedizione))).toEqual(['0/1']);
    });

    it('tolto anche il talento, è nuovo; pure se lo si toglie quando la Dedizione manca già', () => {
        for (const priva of [senza(speso(), base, dedizione), senza(senza(speso(), dedizione), base), senza(senza(speso(), base), dedizione)]) {
            expect(priva.spellcasting?.dormantInnateSpells).toBeUndefined();
            expect(usi(con(priva, dedizione, base))).toEqual(['1/1']);
        }
    });

    it('cambiato l\'incantesimo mentre la Dedizione manca, il nuovo arriva pieno', () => {
        const priva = senza(speso(), dedizione), altro = getSpells().find(s => s.rank === 1 && s.id !== occulti[0] && s.traditions.includes('occult') && s.traits.includes('mental'))!.id;
        const cambiato = salva({ ...priva, feats: priva.feats.map(f => chi(f) === chi(base) ? talento(chi(base), 4, chiave, [altro, occulti[1], occulti[2]]) : f) });
        const dopo = con(cambiato, dedizione);
        expect(usi(dopo)).toEqual(['1/1']);
        expect(dopo.spellcasting!.innateSpells!.some(r => r.spellId === altro)).toBe(true);
    });

    it('senza spese non resta nessun ricordo', () => {
        const priva = senza(pg(5, [dedizione, base]), dedizione);
        expect(priva.spellcasting?.dormantInnateSpells).toBeUndefined();
        expect(usi(con(priva, dedizione))).toEqual(['1/1']);
    });
});

describe('ogni archetipo', () => {
    /** I talenti d'archetipo (non Dedizioni) con la prima Dedizione che li regge */
    const retti = getFeats().filter(f => f.traits.includes('archetype') && !f.traits.includes('dedication')).flatMap(f => {
        const nome = getRequiredDedications(f)[0], dedizione = nome && getFeats().find(d => d.name.toLowerCase() === nome.toLowerCase());
        return dedizione ? [{ f, dedizione }] : [];
    });

    it('incantesimi innati: tolta e ripresa la Dedizione, gli usi restano spesi', () => {
        let provati = 0;
        for (const { f, dedizione } of retti.filter(x => isInnateSpellSource(x.f.rawId!))) {
            const chiave = CHIAVI[provati % 2], suo = talento(f.id, Math.max(4, f.level), chiave), ded = talento(dedizione.id, 2, chiave);
            const pieno = pg(20, [ded, suo]), massimi = usi(pieno, suo);
            if (!massimi.length) continue; // a volontà, o dipende da una scelta
            const vuoti = massimi.map(x => x.replace(/^\d+/, '0')), priva = senza(tuttoSpeso(pieno), ded);
            if (usi(priva, suo).length) continue; // lo regge un'altra cosa
            provati++;
            expect(usi(con(priva, ded), suo), `${f.name} (${chiave})`).toEqual(vuoti);
            expect(usi(a(con(riaperto(a(priva, 1)), ded), 20), suo), `${f.name} (${chiave}), dal 1°`).toEqual(vuoti);
        }
        expect(provati).toBeGreaterThan(40);
    });

    it('punti focalizzazione: tolta e ripresa la Dedizione, il punto del talento rimasto resta speso', () => {
        const massimo = (...feats: CharacterFeat[]) => calculateMaxFocusPoints({ ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')!, feats } as Character);
        let provati = 0;
        for (const { f, dedizione } of retti) {
            const chiave = CHIAVI[provati % 2], suo = talento(f.id, Math.max(4, f.level + f.level % 2), chiave), ded = talento(dedizione.id, 2, chiave);
            // I talenti che aggiungono un punto loro, e solo con la Dedizione
            if (massimo(ded, suo) - massimo(ded) !== 1 || massimo(suo)) continue;
            provati++;
            // Il punto che dà la Dedizione, anche con un talento concesso (Qi Spells): si aggiunge a quello del talento
            const sola = prende(pg(20, []), ded), dellaDedizione = sola.spellcasting?.focusPool?.max ?? 0, tutti = dellaDedizione + 1;
            const pieno = prende(sola, suo), priva = senza(puntiSpesi(pieno), ded);
            expect([punti(pieno), punti(priva)], f.name).toEqual([`${tutti}/${tutti}`, '0/0']);
            expect(concessi(priva, ded), `${f.name}, concessi dalla Dedizione tolta`).toEqual([]);
            expect(punti(prende(riaperto(priva), ded)), `${f.name} (${chiave})`).toBe(`0/${tutti}`);
            expect(punti(prende(senza(priva, suo), ded, suo)), `${f.name} (${chiave}), tolto anche il talento`).toBe(`${tutti}/${tutti}`);
        }
        expect(provati).toBeGreaterThan(40);
    });
});

/** Qi Spells arriva dalla Dedizione e se ne va con lei, con l'incantesimo scelto e il punto */
describe.each(CHIAVI.flatMap(chiave => [
    [chiave, 'jalmeri-heavenseeker-dedication', 'steal-the-sky', 10] as const,
    [chiave, 'student-of-perfection-dedication', 'perfect-strike', 4] as const,
]))('Dedizione che dà Qi Spells (%s): %s con %s', (chiave, idDedizione, idSuo, livello) => {
    const dedizione = talento(idDedizione, 2, chiave), suo = talento(idSuo, livello, chiave);
    const incantesimi = (c: Character) => c.spellcasting?.focusSpells ?? [];
    const speso = () => {
        const c = prende(pg(20, []), dedizione, suo);
        const casella = getFeatPlanChoices(c, { language: 'en', t: k => k, getName: e => e.name }).find(s => s.id.endsWith('-qiSpell'))!;
        const scelto = salva(casella.select(c, casella.options[0].value));
        expect([punti(scelto), concessi(scelto, dedizione), incantesimi(scelto).length]).toEqual(['2/2', ['qi-spells'], 2]);
        return puntiSpesi(scelto);
    };
    const intanto: [string, (c: Character) => Character][] = [['subito', c => c], ['riaprendo la scheda', riaperto], ['passando dal 1° livello', c => a(riaperto(a(c, 1)), 20)]];

    it.each(intanto)('col comando Rimuovi se ne va tutto l\'archetipo, e ripreso %s è nuovo', (_, passa) => {
        for (const dallaRiga of [true, false]) {
            const c = speso(), i = c.feats.findIndex(f => chi(f) === idDedizione);
            const priva = passa(salva(removeFeat(c, { entryIndex: dallaRiga ? i : null, selectionType: 'classFeat', selectionLevel: 2, selectionSlotIndex: 0 }, c.feats[i].featId)!));
            expect([punti(priva), incantesimi(priva)]).toEqual(['0/0', []]);
            expect(priva.feats.map(chi).filter(id => ['qi-spells', idDedizione, idSuo].includes(id))).toEqual([]);
            expect(punti(prende(priva, dedizione, suo))).toBe('2/2');
        }
    });

    it.each(intanto)('con un\'altra Dedizione al suo posto il talento resta senza effetto, e ripresa %s lo speso resta speso', (_, passa) => {
        const altra = passa(prende(speso(), talento('acrobat-dedication', 2, chiave)));
        expect([punti(altra), incantesimi(altra)]).toEqual(['0/0', []]);
        expect(altra.feats.map(chi).filter(id => ['qi-spells', idDedizione, idSuo].includes(id))).toEqual([idSuo]);
        const ripresa = prende(altra, dedizione);
        expect([punti(ripresa), concessi(ripresa, dedizione)]).toEqual(['0/2', ['qi-spells']]);
    });
});
