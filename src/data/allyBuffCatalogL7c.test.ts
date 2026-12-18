/**
 * Fase 7, lotto L7c: giunzioni d'aura del Cineticista offerte agli alleati nell'aura cinetica (Aria, Acqua, Legno).
 * Terra, Fuoco e Metallo agiscono solo sui nemici: non hanno voce.
 * Ogni voce: il Cineticista con la giunzione al livello giusto la offre da solo -> `acceptAllyOffer` -> `recalculateCharacter` -> numero atteso.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getClassIdByName } from './classMetadata';
import { loadContentTranslations } from './i18n';
import { ALLY_BUFF_CATALOG, allyRulesEffectId, getAllyBuffEntry } from './allyBuffCatalog';
import { effectNameIt, getEffectById, getEffectLibrary } from './effectLibrary';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { acceptAllyOffer, allyEffectHidesRank, reconcileAllyEffects } from '../utils/allyEffects';
import { describeActiveEffect } from '../utils/effectDescribe';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { getAllyOffers, isValidAllyRules, toggleSuspendedAura } from '../utils/allyOffers';
import type { ReceivedOffer } from '../utils/allyOffers';
import { validateOffer } from '../services/allyOffersValidation';

const fighter = classes.find(c => c.name === 'Fighter')!;
const ally = (level = 8): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character);

/** Un Cineticista di `level` con le giunzioni scelte al Portale (livello soglia -> id giunzione) */
const kineticist = (level: number, junctions: Record<number, string[]> = {}): Character => ({
    ...createEmptyCharacter(),
    classId: getClassIdByName('Kineticist')!,
    level,
    kineticistGateMode: 'single',
    kineticistJunctions: Object.fromEntries(
        Object.entries(junctions).map(([lv, junctionIds]) => [lv, { choice: 'expand_the_portal' as const, junctionIds }]),
    ),
});

const keyOf = (element: string) => `aura:kineticist:${element}-aura-junction`;
const KEYS = ['air', 'water', 'wood'].map(keyOf);
const offerOf = (giver: Character, key: string) => getAllyOffers(giver).find(o => o.key === key);
const receive = (giver: Character, key: string, to: Character = ally()): Character => {
    const published = offerOf(giver, key);
    if (!published) throw new Error(`offerta ${key} assente`);
    return recalculateCharacter(acceptAllyOffer(to, { ...published, fromUid: 'u-kin', fromName: 'Kin' } as ReceivedOffer));
};
const fireResistance = (c: Character) => c.resistances.filter(r => r.type === 'fire' && r.source?.kind === 'effect').map(r => r.value);

describe('catalogo L7c: forma delle tre voci', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('tre aure di classe con regole scritte a mano valide, portata «aura cinetica», senza durata', () => {
        for (const key of KEYS) {
            const e = getAllyBuffEntry(key)!;
            expect(e, key).toBeDefined();
            expect(e.category, key).toBe('aura');
            expect(e.grantedBy, key).toBeUndefined();
            expect(e.grantedByJunction, key).toBeDefined();
            expect(e.source.type, key).toBe('rules');
            expect(isValidAllyRules(e.source.type === 'rules' ? e.source.rules : undefined), key).toBe(true);
            expect(e.rounds, key).toBeUndefined();
            expect(e.rangeIt, key).toBe('aura cinetica');
            expect(e.rangeIt, key).not.toMatch(/\b(ft|feet|piedi)\b/i);
        }
        expect(ALLY_BUFF_CATALOG.filter(e => e.grantedByJunction).map(e => e.key)).toEqual(KEYS);
    });

    it('nessuna voce per Terra, Fuoco, Metallo (colpiscono solo i nemici)', () => {
        for (const element of ['earth', 'fire', 'metal']) expect(getAllyBuffEntry(keyOf(element)), element).toBeUndefined();
        expect(ALLY_BUFF_CATALOG.filter(e => e.grantedByJunction).map(e => e.grantedByJunction!.element)).toEqual(['air', 'water', 'wood']);
    });

    it('nome e descrizione dell\'effetto sono quelli della voce, nome italiano dalle traduzioni, non entra nella libreria del selettore', () => {
        for (const key of KEYS) {
            const e = getAllyBuffEntry(key)!;
            const def = getEffectById(allyRulesEffectId(key))!;
            expect(def.name, key).toBe(e.name);
            expect(def.description, key).toBe(e.description);
            expect(effectNameIt(def), key).toBe(e.nameIt);
            expect(getEffectLibrary().some(l => l.id === def.id), key).toBe(false);
        }
    });

    it('Aria: le regole sono quelle dell\'effetto Foundry «Aura Junction (Air)»', () => {
        const foundry = JSON.parse(readFileSync(resolve(process.cwd(), 'src/data/pf2e/feat-effects/effect-aura-junction-air.json'), 'utf8')) as { system: { rules: unknown[] } };
        const e = getAllyBuffEntry(keyOf('air'))!;
        expect(e.source.type === 'rules' && e.source.rules).toEqual(foundry.system.rules);
    });

    it('Acqua e Legno: grado pubblicato = meta\' livello / scaglione (il livello vero supera il tetto dei gradi); Aria non scala', () => {
        expect([getAllyBuffEntry(keyOf('air'))!.minRank, getAllyBuffEntry(keyOf('air'))!.maxRank]).toEqual([undefined, undefined]);
        expect(getAllyBuffEntry(keyOf('water'))).toMatchObject({ minRank: 2, maxRank: 10 });
        expect(getAllyBuffEntry(keyOf('wood'))).toMatchObject({ minRank: 1, maxRank: 3 });
    });
});

describe('offerta per possesso della giunzione al livello', () => {
    it('senza la giunzione nessuna delle tre voci e\' offerta (nemmeno un Cineticista senza giunzioni d\'aura)', () => {
        expect(getAllyOffers(kineticist(12)).filter(o => KEYS.includes(o.key))).toEqual([]);
        expect(getAllyOffers(ally(12)).filter(o => KEYS.includes(o.key))).toEqual([]);
        // giunzione di un altro tipo (resistenza) dello stesso elemento: non e' l'aura
        expect(getAllyOffers(kineticist(12, { 5: ['water_gate_elemental_resistance'] })).filter(o => KEYS.includes(o.key))).toEqual([]);
    });

    it('con la giunzione d\'aura dell\'elemento: offerta di categoria «aura», solo quella dell\'elemento', () => {
        for (const element of ['air', 'water', 'wood']) {
            const giver = kineticist(12, { 5: [`${element}_gate_aura_junction`] });
            expect(getAllyOffers(giver).filter(o => KEYS.includes(o.key)).map(o => o.key), element).toEqual([keyOf(element)]);
            expect(offerOf(giver, keyOf(element))!.kind, element).toBe('aura');
        }
    });

    it('le giunzioni d\'aura di Terra, Fuoco e Metallo non producono offerte', () => {
        for (const element of ['earth', 'fire', 'metal']) {
            expect(getAllyOffers(kineticist(12, { 5: [`${element}_gate_aura_junction`] })), element).toEqual([]);
        }
    });

    it('builder: la giunzione scelta al livello 9 non vale a livello 8 e torna a livello 9 senza riscegliere', () => {
        const junctions = { 9: ['water_gate_aura_junction'] };
        expect(offerOf(kineticist(8, junctions), keyOf('water'))).toBeUndefined();
        expect(offerOf(kineticist(9, junctions), keyOf('water'))).toBeDefined();
    });

    it('«Sospendi aura» toglie l\'offerta e la riattiva', () => {
        const giver = kineticist(12, { 5: ['air_gate_aura_junction'], 9: ['wood_gate_aura_junction'] });
        const suspended = toggleSuspendedAura(giver, keyOf('air'));
        expect(suspended.suspendedAuras).toEqual([keyOf('air')]);
        expect(getAllyOffers(suspended).map(o => o.key)).toEqual([keyOf('wood')]);
        expect(getAllyOffers(toggleSuspendedAura(suspended, keyOf('air'))).map(o => o.key)).toEqual([keyOf('air'), keyOf('wood')]);
    });

    it('il grado pubblicato segue il livello del concedente ed e\' valido per chi riceve (validateOffer)', () => {
        const water = (level: number) => offerOf(kineticist(level, { 5: ['water_gate_aura_junction'] }), keyOf('water'))!;
        const wood = (level: number) => offerOf(kineticist(level, { 5: ['wood_gate_aura_junction'] }), keyOf('wood'))!;
        expect([5, 6, 12, 19, 20].map(l => water(l).rank)).toEqual([2, 3, 6, 9, 10]);
        expect([5, 9, 10, 14, 15, 20].map(l => wood(l).rank)).toEqual([1, 1, 2, 2, 3, 3]);
        expect(offerOf(kineticist(12, { 5: ['air_gate_aura_junction'] }), keyOf('air'))).toEqual({ key: keyOf('air'), kind: 'aura' });
        for (const o of [water(5), water(20), wood(5), wood(15)]) expect(validateOffer(o), o.key).toEqual(o);
    });
});

describe('chi riceve l\'offerta ha il modificatore atteso', () => {
    it('Aria: +10 piedi di stato alla Velocita\' di terra (le regole citano anche fly-speed: vale solo per chi ha una Velocita\' di volo), nessun round', () => {
        const giver = kineticist(8, { 5: ['air_gate_aura_junction'] });
        const start = ally();
        const c = receive(giver, keyOf('air'), start);
        expect(c.speed.land).toBe(start.speed.land + 10);
        expect(c.activeEffects![0]).toMatchObject({ effectId: allyRulesEffectId(keyOf('air')), fromAlly: { uid: 'u-kin', key: keyOf('air') } });
        expect(c.activeEffects![0].roundsRemaining).toBeUndefined();
    });

    it('Acqua: resistenza al fuoco = meta\' del livello del Cineticista (5 -> 2, 12 -> 6, 20 -> 10)', () => {
        const at = (level: number) => fireResistance(receive(kineticist(level, { 5: ['water_gate_aura_junction'] }), keyOf('water')));
        expect([5, 12, 20].map(at)).toEqual([[2], [6], [10]]);
        expect(ally().resistances.filter(r => r.type === 'fire')).toEqual([]);
    });

    it('Legno: PF temporanei 1/2/3 ai livelli 1/10/15 del Cineticista, impostati all\'accettazione', () => {
        const tempHp = (level: number) => receive(kineticist(level, { 5: ['wood_gate_aura_junction'] }), keyOf('wood')).hitPoints.temporary;
        expect([5, 9, 10, 14, 15, 20].map(tempHp)).toEqual([1, 1, 2, 2, 3, 3]);
        expect(ally().hitPoints.temporary ?? 0).toBe(0);
    });

    it('Legno: i PF temporanei non si sommano a quelli che l\'alleato ha gia\' (vale il piu\' alto)', () => {
        const start = ally();
        const withTemp = { ...start, hitPoints: { ...start.hitPoints, temporary: 5 } };
        const c = receive(kineticist(15, { 5: ['wood_gate_aura_junction'] }), keyOf('wood'), withTemp);
        expect(c.hitPoints.temporary).toBe(5);
    });

    it('un grado fuori limite dalla rete non supera il tetto della voce (Acqua 99 -> resistenza 10)', () => {
        const hostile = { key: keyOf('water'), kind: 'aura', rank: 99, fromUid: 'u-kin', fromName: 'Kin' } as ReceivedOffer;
        expect(fireResistance(recalculateCharacter(acceptAllyOffer(ally(), hostile)))).toEqual([10]);
        expect(validateOffer(hostile)).toBeUndefined();
    });
});

describe('correzioni di revisione L7c', () => {
    const t = (key: string) => (en as Record<string, string>)[key] ?? key;
    const water = (level: number) => kineticist(level, { 5: ['water_gate_aura_junction'] });
    const offersOf = (giver: Character) => ({ 'u-kin': getAllyOffers(giver).map(o => ({ key: o.key, rank: o.rank })) });

    it('il Cineticista sale da 11 a 12: la resistenza al fuoco dell\'alleato passa da 5 a 6 senza riaccettare; scende a 3 se torna a 6', () => {
        const received = receive(water(11), keyOf('water'));
        expect(fireResistance(received)).toEqual([5]);
        const up = recalculateCharacter(reconcileAllyEffects(received, offersOf(water(12)), ['u-kin']));
        expect(fireResistance(up)).toEqual([6]);
        expect(up.activeEffects).toHaveLength(1);
        const down = recalculateCharacter(reconcileAllyEffects(up, offersOf(water(6)), ['u-kin']));
        expect(fireResistance(down)).toEqual([3]);
    });

    it('stesso grado: stesso oggetto; offerta senza grado o effetto non scalabile (Aria): il grado non cambia; il tetto della voce vale anche qui', () => {
        const received = receive(water(12), keyOf('water'));
        expect(reconcileAllyEffects(received, offersOf(water(12)), ['u-kin'])).toBe(received);
        expect(reconcileAllyEffects(received, { 'u-kin': [{ key: keyOf('water') }] }, ['u-kin'])).toBe(received);
        const capped = reconcileAllyEffects(received, { 'u-kin': [{ key: keyOf('water'), rank: 99 }] }, ['u-kin']);
        expect(capped.activeEffects![0].rank).toBe(10);
        const air = receive(kineticist(8, { 5: ['air_gate_aura_junction'] }), keyOf('air'));
        expect(reconcileAllyEffects(air, { 'u-kin': [{ key: keyOf('air'), rank: 5 }] }, ['u-kin'])).toBe(air);
    });

    it('un concedente non fresco non cambia il grado', () => {
        const received = receive(water(11), keyOf('water'));
        const stale = reconcileAllyEffects(received, offersOf(water(12)), []);
        expect(stale.activeEffects![0].rank).toBe(5);
    });

    it('niente badge «grado» per aure e capacita\' degli alleati (il grado resta nell\'effetto), sì per gli incantesimi', () => {
        const water12 = receive(water(12), keyOf('water'));
        expect(water12.activeEffects![0].rank).toBe(6);
        expect(allyEffectHidesRank(water12.activeEffects![0])).toBe(true);
        const shield = recalculateCharacter(acceptAllyOffer(ally(), { key: 'ability:kineticist:shattershields', kind: 'ability', fromUid: 'u-k', fromName: 'K' }));
        expect(allyEffectHidesRank(shield.activeEffects![0])).toBe(true);
        const spell = recalculateCharacter(acceptAllyOffer(ally(), { key: 'spell:entwined-roots', kind: 'spell', rank: 5, fromUid: 'u-a', fromName: 'A' }));
        expect(allyEffectHidesRank(spell.activeEffects![0])).toBe(false);
        expect(allyEffectHidesRank({})).toBe(false);
    });

    it('descrizione: la riga «fly-speed» dell\'Aria c\'è solo per chi ha una Velocità di volo', () => {
        const air = receive(kineticist(8, { 5: ['air_gate_aura_junction'] }), keyOf('air'));
        const lines = (c: Character) => describeActiveEffect(c, c.activeEffects![0], t, 'en');
        expect(lines(air)).toHaveLength(1);
        const flier = { ...air, speed: { ...air.speed, fly: 30 } };
        expect(lines(flier)).toHaveLength(2);
        expect(lines(flier).filter(l => /fly/i.test(l))).toHaveLength(1);
    });

    it('Legno: la carta dell\'effetto ricevuto spiega come rinnovare i PF temporanei; Chiamata alle Armi (PF per tutta la durata) no', () => {
        const wood = receive(kineticist(10, { 5: ['wood_gate_aura_junction'] }), keyOf('wood'));
        const lines = describeActiveEffect(wood, wood.activeEffects![0], t, 'en');
        expect(lines).toContain(en['effects.allyTempHpRenew']);
        expect(itDict['effects.allyTempHpRenew']).toBeTruthy();
        const call = recalculateCharacter(acceptAllyOffer(ally(), { key: 'spell:call-to-arms', kind: 'spell', rank: 2, fromUid: 'u-a', fromName: 'A' }));
        expect(describeActiveEffect(call, call.activeEffects![0], t, 'en')).not.toContain(en['effects.allyTempHpRenew']);
    });
});
