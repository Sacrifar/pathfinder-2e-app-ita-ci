/**
 * Lotto C1d: nomi italiani approvati dall'utente (2026-11-21) e le due aure rimaste senza offerta agli alleati:
 * Rapidita' Benedetta (benedizione del Campione, `grantedByFeature`) e Athamaru Speranzoso (retaggio, `grantedByHeritage`).
 * Ogni voce: il concedente la offre dal possesso -> `acceptAllyOffer` -> `recalculateCharacter` -> numero atteso sulla scheda dell'alleato; il concedente non cambia.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getHeritages } from './pf2e-loader';
import { loadContentTranslations } from './i18n';
import { ALLY_BUFF_CATALOG, getAllyBuffEntry } from './allyBuffCatalog';
import { effectNameIt } from './effectLibrary';
import { heritageTranslations } from './translations';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getBuffBonus } from '../utils/conditionModifiers';
import { listOptionalRollModifiers } from '../utils/situationalEffects';
import { acceptAllyOffer } from '../utils/allyEffects';
import { getAllyOffers } from '../utils/allyOffers';
import type { ReceivedOffer } from '../utils/allyOffers';
import { validateOffer } from '../services/allyOffersValidation';

const fighter = classes.find(c => c.name === 'Fighter')!;
const champion = classes.find(c => c.name === 'Champion')!;
const human = ancestries.find(a => a.name === 'Human')!;
const athamaru = ancestries.find(a => a.name === 'Athamaru')!;

const SWIFT = 'aura:champion:blessed-swiftness';
const HOPE = 'aura:heritage:hopeful-athamaru';
const NIMBUS = 'aura:ascended-celestial:nimbus';
const FIELD = 'aura:overwatch:overwatch-field';

const feat = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' });
const hopefulId = () => getHeritages().find(h => h.name === 'Hopeful Athamaru')!.id;
const swiftChampion = (level: number, extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: champion.id, level, championData: { blessingSelections: ['blessed-swiftness'] }, ...extra }) as Character;
const hopeful = (heritageId = hopefulId()): Character => ({ ...createEmptyCharacter(), classId: champion.id, level: 1, ancestryId: athamaru.id, heritageId }) as Character;
const ally = (): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 8, ancestryId: human.id } as Character);
const offerOf = (from: Character, key: string) => getAllyOffers(from).find(o => o.key === key);
const receive = (from: Character, key: string, to: Character = ally()): Character =>
    recalculateCharacter(acceptAllyOffer(to, { ...offerOf(from, key)!, fromUid: 'u-giver', fromName: 'Giver' } as ReceivedOffer));
const optional = (c: Character, re: RegExp) => listOptionalRollModifiers(c).filter(m => m.bonus !== 0 && re.test(`${m.name} ${m.source}`));

describe('nomi italiani approvati (2026-11-21)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('le quattro voci portano il nome dell\'effetto/retaggio, non quello del talento', () => {
        expect(getAllyBuffEntry(NIMBUS)).toMatchObject({ name: 'Ascended Celestial Nimbus', nameIt: 'Nimbo del Celeste Asceso' });
        expect(getAllyBuffEntry(FIELD)).toMatchObject({ name: 'Overwatch Field', nameIt: 'Campo di Sorveglianza' });
        expect(getAllyBuffEntry(SWIFT)).toMatchObject({ name: 'Blessed Swiftness', nameIt: 'Rapidità Benedetta' });
        expect(getAllyBuffEntry(HOPE)).toMatchObject({ name: 'Hopeful Athamaru', nameIt: 'Athamaru Speranzoso' });
    });

    it('le traduzioni dell\'app danno gli stessi nomi (effetti di libreria e retaggio)', () => {
        expect(effectNameIt({ name: 'Ascended Celestial Nimbus', category: 'feat' })).toBe('Nimbo del Celeste Asceso');
        expect(effectNameIt({ name: 'Overwatch Field', category: 'feat' })).toBe('Campo di Sorveglianza');
        expect(effectNameIt({ name: 'Blessed Swiftness', category: 'feat' })).toBe('Rapidità Benedetta');
        expect(heritageTranslations['Hopeful Athamaru']?.nameIt).toBe('Athamaru Speranzoso');
    });

    it('le chiavi di rete non sono cambiate', () => {
        expect(getAllyBuffEntry(NIMBUS)).toBeDefined();
        expect(getAllyBuffEntry(FIELD)).toBeDefined();
    });
});

describe('Rapidità Benedetta (benedizione del Campione, grantedByFeature)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('forma: un solo modo di possesso, distanze in metri, regole valide', () => {
        const e = getAllyBuffEntry(SWIFT)!;
        expect(e.category).toBe('aura');
        expect(e.grantedByFeature).toEqual({ blessing: 'blessed-swiftness' });
        expect([e.grantedBy, e.grantedByJunction, e.grantedByItem, e.grantedByHeritage, e.grantedByFeature].filter(Boolean)).toHaveLength(1);
        expect(e.rangeIt).not.toMatch(/\b(ft|feet|piedi)\b/i);
        expect(validateOffer({ key: SWIFT, kind: 'aura' })).toBeDefined();
    });

    it('la offre chi ha scelto la benedizione e il livello 3 (slot), non chi non l\'ha scelta né sotto livello', () => {
        expect(offerOf(swiftChampion(3), SWIFT)).toEqual({ key: SWIFT, kind: 'aura' });
        expect(offerOf(swiftChampion(2), SWIFT)).toBeUndefined();
        expect(offerOf(swiftChampion(10, { championData: { blessingSelections: ['blessed-shield'] } }), SWIFT)).toBeUndefined();
        expect(offerOf({ ...createEmptyCharacter(), classId: fighter.id, level: 10 } as Character, SWIFT)).toBeUndefined();
    });

    it('con Seconda Benedizione (talento) la benedizione scelta lì vale quanto quella del Campione', () => {
        const c = swiftChampion(8, { championData: { blessingSelections: ['blessed-armament'] }, feats: [{ ...feat('second-blessing', 8), choices: ['blessed-swiftness'] } as CharacterFeat] });
        expect(offerOf(c, SWIFT)).toBeDefined();
    });

    it('sull\'alleato: +2 di stato a CA e a ogni tiro salvezza SOLO come opzione (reazione scatenata dal movimento), mai sempre attivo', () => {
        const before = ally();
        const c = receive(swiftChampion(3), SWIFT, before);
        for (const selector of ['ac', 'fortitude', 'reflex', 'will'] as const) {
            expect(getBuffBonus(c.buffs, selector), selector).toBe(getBuffBonus(before.buffs, selector));
        }
        const mods = optional(c, /Blessed Swiftness/);
        const selectors = mods.flatMap(m => m.selectors).sort();
        expect(selectors).toEqual(expect.arrayContaining(['ac', 'fortitude', 'reflex', 'will']));
        for (const m of mods) {
            expect(m.bonus).toBe(2);
            expect(m.bonusType).toBe('status');
            expect(m.conditions).toContain('movement-reaction');
        }
        // doppia accettazione: non somma
        const twice = recalculateCharacter(acceptAllyOffer(c, { ...offerOf(swiftChampion(3), SWIFT)!, fromUid: 'u-giver', fromName: 'Giver' } as ReceivedOffer));
        expect(optional(twice, /Blessed Swiftness/)).toHaveLength(mods.length);
    });

    it('il concedente non riceve nulla dalla propria aura (includesSelf falso)', () => {
        const giverSheet = recalculateCharacter(swiftChampion(3));
        expect(listOptionalRollModifiers(giverSheet).filter(m => m.bonus === 2 && m.bonusType === 'status' && (m.conditions ?? []).includes('movement-reaction'))).toEqual([]);
    });
});

describe('Athamaru Speranzoso (retaggio, grantedByHeritage)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('forma: un solo modo di possesso, aura di 3 m', () => {
        const e = getAllyBuffEntry(HOPE)!;
        expect(e.category).toBe('aura');
        expect(e.rangeIt).toBe('aura di 3 m');
        expect([e.grantedBy, e.grantedByJunction, e.grantedByItem, e.grantedByHeritage, e.grantedByFeature].filter(Boolean)).toHaveLength(1);
        expect(validateOffer({ key: HOPE, kind: 'aura' })).toBeDefined();
    });

    it('la offre chi ha il retaggio (id del loader, slug o `_id` Foundry), non un altro retaggio né nessuno', () => {
        for (const id of [hopefulId(), 'hopeful-athamaru', 'yEQSw61sNRvgPy4T']) expect(offerOf(hopeful(id), HOPE), id).toEqual({ key: HOPE, kind: 'aura' });
        const other = getHeritages().find(h => h.name !== 'Hopeful Athamaru')!;
        expect(offerOf(hopeful(other.id), HOPE)).toBeUndefined();
        expect(offerOf({ ...createEmptyCharacter(), classId: fighter.id, level: 1 } as Character, HOPE)).toBeUndefined();
    });

    it('sull\'alleato: +1 di circostanza ai tiri salvezza contro paura, solo come opzione', () => {
        const before = ally();
        const c = receive(hopeful(), HOPE, before);
        for (const selector of ['fortitude', 'reflex', 'will'] as const) expect(getBuffBonus(c.buffs, selector), selector).toBe(getBuffBonus(before.buffs, selector));
        const mods = optional(c, /Hopeful Athamaru/);
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 1, bonusType: 'circumstance' });
        const twice = recalculateCharacter(acceptAllyOffer(c, { ...offerOf(hopeful(), HOPE)!, fromUid: 'u-giver', fromName: 'Giver' } as ReceivedOffer));
        expect(optional(twice, /Hopeful Athamaru/)).toHaveLength(1);
    });

    it('il concedente non riceve il +1 dalla propria aura (per Player Core non sei alleato di te stesso)', () => {
        const giverSheet = recalculateCharacter(hopeful());
        expect(optional(giverSheet, /Hopeful Athamaru/)).toEqual([]);
    });
});

describe('catalogo: nessuna chiave doppia dopo C1d', () => {
    it('le chiavi sono uniche', () => {
        const keys = ALLY_BUFF_CATALOG.map(e => e.key);
        expect(new Set(keys).size).toBe(keys.length);
    });
});
