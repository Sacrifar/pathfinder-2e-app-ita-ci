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
const senza = (c: Character, ...via: CharacterFeat[]) => salva({ ...c, feats: c.feats.filter(f => !via.some(v => chi(v) === chi(f))) });
const con = (c: Character, ...feats: CharacterFeat[]) => salva({ ...c, feats: [...feats, ...c.feats] });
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
        const punti = (c: Character) => `${c.spellcasting?.focusPool?.current ?? 0}/${c.spellcasting?.focusPool?.max ?? 0}`;
        const massimo = (...feats: CharacterFeat[]) => calculateMaxFocusPoints({ ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')!, feats } as Character);
        let provati = 0;
        for (const { f, dedizione } of retti) {
            const chiave = CHIAVI[provati % 2], suo = talento(f.id, Math.max(4, f.level), chiave), ded = talento(dedizione.id, 2, chiave);
            // Solo i talenti che danno il loro punto a una Dedizione che non ne dà: così lo speso è per forza il suo
            if (massimo(ded, suo) !== 1 || massimo(ded) || massimo(suo)) continue;
            provati++;
            const pieno = pg(20, [ded, suo]);
            const priva = senza(salva({ ...pieno, spellcasting: { ...pieno.spellcasting!, focusPool: { ...pieno.spellcasting!.focusPool!, current: 0 } } }), ded);
            expect([punti(pieno), punti(priva)], f.name).toEqual(['1/1', '0/0']);
            expect(punti(con(riaperto(priva), ded)), `${f.name} (${chiave})`).toBe('0/1');
            expect(punti(con(senza(priva, suo), ded, suo)), `${f.name} (${chiave}), tolto anche il talento`).toBe('1/1');
        }
        expect(provati).toBeGreaterThan(25);
    });
});
