/**
 * Fase 7, lotto L7a: sei incantesimi persistenti a piu' bersagli nel catalogo dei buff degli alleati.
 * Ogni voce: offerta -> `acceptAllyOffer` -> `recalculateCharacter` -> i numeri della descrizione Foundry (citata nel catalogo),
 * compreso un grado potenziato quando l'effetto cambia col grado.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { loadContentTranslations } from './i18n';
import { ALLY_BUFF_CATALOG, getAllyBuffEntry } from './allyBuffCatalog';
import { getEffectByName } from './effectLibrary';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getBuffBonus } from '../utils/conditionModifiers';
import { createActiveEffect } from '../utils/effectInstances';
import { listOptionalRollModifiers } from '../utils/situationalEffects';
import { acceptAllyOffer, ROUNDS_MARGIN } from '../utils/allyEffects';
import type { ReceivedOffer } from '../utils/allyOffers';

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level: 8, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    } as Character);

const offer = (key: string, extra: Partial<ReceivedOffer> = {}): ReceivedOffer =>
    ({ key, kind: 'spell', fromUid: 'u-anna', fromName: 'Anna', ...extra });
/** L'offerta accettata e la scheda ricalcolata (il ricalcolo conserva i PF temporanei impostati all'accettazione) */
const receive = (o: ReceivedOffer, from: Character = base()): Character => recalculateCharacter(acceptAllyOffer(from, o));
const resistance = (c: Character, type: string) => c.resistances.filter(r => r.type === type && r.source?.kind === 'effect').map(r => r.value);
const effectBuff = (c: Character, selector: string) => c.buffs.find(b => b.selector === selector && b.source?.startsWith('effect:'));

const L7A_KEYS = ['spell:call-to-arms', 'spell:downpour', 'spell:blessing-of-defiance', 'spell:zealous-conviction', 'spell:resist-energy', 'spell:protection'];

describe('catalogo L7a: forma delle voci', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('le sei voci ci sono, con chiavi spell: uniche', () => {
        for (const key of L7A_KEYS) expect(getAllyBuffEntry(key), key).toBeDefined();
        const keys = ALLY_BUFF_CATALOG.map(e => e.key);
        expect(new Set(keys).size).toBe(keys.length);
    });

    it('round come nelle descrizioni: 1 round = 1, 1 minuto = 10, 10 minuti = 100', () => {
        const rounds = Object.fromEntries(L7A_KEYS.map(k => [k, getAllyBuffEntry(k)!.rounds]));
        expect(rounds).toEqual({
            'spell:call-to-arms': 10,
            'spell:downpour': 10,
            'spell:blessing-of-defiance': 1,
            'spell:zealous-conviction': 100,
            'spell:resist-energy': 100,
            'spell:protection': 10,
        });
    });

    it('ogni voce di incantesimo con effetto scalabile ha minRank e maxRank (senza maxRank L3 scarta il grado)', () => {
        for (const e of ALLY_BUFF_CATALOG) {
            if (e.category !== 'spell' || e.source.type !== 'library') continue;
            const rankable = getEffectByName(e.name)?.rankable;
            if (rankable) {
                expect(e.maxRank, e.key).toBeDefined();
                expect(e.minRank, e.key).toBeDefined();
                expect(e.minRank!, e.key).toBeLessThanOrEqual(e.maxRank!);
            }
        }
        // Protezione non cambia col grado, ma il rango 3 e' cio' che la rende un'emanazione sugli alleati: il grado minimo viaggia comunque
        expect(getAllyBuffEntry('spell:protection')).toMatchObject({ minRank: 3, maxRank: 10 });
        expect(getAllyBuffEntry('spell:blessing-of-defiance')!.maxRank).toBeUndefined();
    });

    it('solo Chiamata alle Armi e\' legacy (testo pre-remaster, chiave separata, D7)', () => {
        expect(ALLY_BUFF_CATALOG.filter(e => e.legacy).map(e => e.key)).toEqual(['spell:call-to-arms']);
    });

    it('portate italiane: metri, rango (mai grado per gli incantesimi)', () => {
        for (const key of L7A_KEYS) {
            const e = getAllyBuffEntry(key)!;
            expect(e.rangeIt, key).not.toMatch(/\b(ft|feet|piedi|grado|rank)\b/i);
        }
        expect(getAllyBuffEntry('spell:call-to-arms')!.rangeIt).toBe('emanazione di 6 m');
        expect(getAllyBuffEntry('spell:downpour')!.rangeIt).toContain('esplosione di 9 m');
    });
});

describe('Chiamata alle Armi: +2 stato all\'iniziativa (+3 dal rango 6, +4 dal 9) e PF temporanei pari al rango', () => {
    const key = 'spell:call-to-arms';
    const init = (c: Character) => effectBuff(c, 'initiative');

    it('rango 1: +2 stato all\'iniziativa, 1 PF temporaneo, sorgente effect:Call to Arms, round 10 + margine', () => {
        const c = receive(offer(key, { rank: 1 }));
        expect(init(c)).toMatchObject({ source: 'effect:Call to Arms', type: 'status', bonus: 2 });
        expect(getBuffBonus(c.buffs, 'initiative')).toBe(2);
        expect(c.hitPoints.temporary).toBe(1);
        expect(c.activeEffects![0].roundsRemaining).toBe(10 + ROUNDS_MARGIN);
        expect(c.activeEffects![0].fromAlly).toEqual({ uid: 'u-anna', name: 'Anna', key });
    });

    it('rango 5 -> +2 e 5 PF; rango 6 -> +3 e 6 PF; rango 9 -> +4 e 9 PF', () => {
        const at = (rank: number) => receive(offer(key, { rank }));
        expect([getBuffBonus(at(5).buffs, 'initiative'), at(5).hitPoints.temporary]).toEqual([2, 5]);
        expect([getBuffBonus(at(6).buffs, 'initiative'), at(6).hitPoints.temporary]).toEqual([3, 6]);
        expect([getBuffBonus(at(9).buffs, 'initiative'), at(9).hitPoints.temporary]).toEqual([4, 9]);
    });

    it('un rango oltre il massimo (99) vale 10: +4 e 10 PF; PF temporanei piu\' alti gia\' presenti non si abbassano', () => {
        const c = receive(offer(key, { rank: 99 }));
        expect([getBuffBonus(c.buffs, 'initiative'), c.hitPoints.temporary]).toEqual([4, 10]);
        const start = base();
        const high = receive(offer(key, { rank: 6 }), { ...start, hitPoints: { ...start.hitPoints, temporary: 30 } });
        expect(high.hitPoints.temporary).toBe(30);
        expect(getBuffBonus(high.buffs, 'initiative')).toBe(3);
    });
});

describe('Acquazzone: resistenza al fuoco 10 al rango 4, +2 per rango', () => {
    const key = 'spell:downpour';

    it('rango 4 -> fuoco 10, nessun bonus a statistiche', () => {
        const c = receive(offer(key, { rank: 4 }));
        expect(resistance(c, 'fire')).toEqual([10]);
        expect(c.buffs.filter(b => b.source?.startsWith('effect:'))).toEqual([]);
        expect(c.activeEffects![0].roundsRemaining).toBe(10 + ROUNDS_MARGIN);
    });

    it('rango 5 -> 12, rango 7 -> 16, rango 10 -> 22', () => {
        expect(resistance(receive(offer(key, { rank: 5 })), 'fire')).toEqual([12]);
        expect(resistance(receive(offer(key, { rank: 7 })), 'fire')).toEqual([16]);
        expect(resistance(receive(offer(key, { rank: 10 })), 'fire')).toEqual([22]);
    });

    it('un rango sotto il minimo (1) o assente vale 4: fuoco 10', () => {
        expect(resistance(receive(offer(key, { rank: 1 })), 'fire')).toEqual([10]);
        expect(resistance(receive(offer(key)), 'fire')).toEqual([10]);
    });
});

describe('Benedizione della Sfida: +4 stato al tiro salvezza scelto (round 1); con 2 azioni anche resistenza/velocita\'', () => {
    const key = 'spell:blessing-of-defiance';
    const pick = (save: string, actions: string) => receive(offer(key, { choices: { blessingOfDefianceSave: save, blessingOfDefianceActions: actions } }));

    it('3 azioni (tutti gli alleati), Volonta\': +4 stato alla Volonta\', niente altro; 1 round + margine', () => {
        const c = pick('will', 'three');
        expect(effectBuff(c, 'will')).toMatchObject({ source: 'effect:Blessing of Defiance', type: 'status', bonus: 4 });
        expect(getBuffBonus(c.buffs, 'fortitude')).toBe(0);
        expect(getBuffBonus(c.buffs, 'reflex')).toBe(0);
        expect(resistance(c, 'mental')).toEqual([]);
        expect(c.activeEffects![0].roundsRemaining).toBe(1 + ROUNDS_MARGIN);
    });

    it('le azioni sono fissate a «three» (versione a piu\' bersagli): «two» o «one» dalla rete non danno resistenze ne\' velocita\', e la scelta salvata e\' three', () => {
        const start = base();
        for (const actions of ['two', 'one', 'zero', undefined]) {
            for (const [save, selector] of [['fortitude', 'fortitude'], ['will', 'will'], ['reflex', 'reflex']] as const) {
                const c = pick(save, actions as string);
                expect(getBuffBonus(c.buffs, selector), `${save}/${actions}`).toBe(4);
                expect(resistance(c, 'poison'), `${save}/${actions}`).toEqual([]);
                expect(resistance(c, 'mental'), `${save}/${actions}`).toEqual([]);
                expect(c.speed.land, `${save}/${actions}`).toBe(start.speed.land);
                expect(c.activeEffects![0].choices, `${save}/${actions}`).toEqual({ blessingOfDefianceSave: save, blessingOfDefianceActions: 'three' });
            }
        }
    });

    it('tiro salvezza mancante o non valido: ricade sulla prima opzione (Tempra), mai su regole della rete', () => {
        const c = receive(offer(key, { choices: { blessingOfDefianceSave: 'charisma' } }));
        expect(getBuffBonus(c.buffs, 'fortitude')).toBe(4);
        expect(c.activeEffects![0].choices).toEqual({ blessingOfDefianceSave: 'fortitude', blessingOfDefianceActions: 'three' });
        expect(getBuffBonus(receive(offer(key)).buffs, 'fortitude')).toBe(4);
    });
});

describe('Convinzione Zelante: 12 PF temporanei e +2 stato ai TS Volonta\' contro effetti mentali (18 e +3 al rango 9)', () => {
    const key = 'spell:zealous-conviction';
    const willVsMental = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Zealous Conviction' && m.selectors.includes('will'));

    it('rango 6: 12 PF temporanei; il +2 e\' un modificatore opzionale (non sempre attivo) sul TS Volonta\'', () => {
        const c = receive(offer(key, { rank: 6 }));
        expect(c.hitPoints.temporary).toBe(12);
        expect(getBuffBonus(c.buffs, 'will')).toBe(0);
        const mods = willVsMental(c);
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 2, bonusType: 'status' });
        expect(mods[0].conditions.join(' ')).toMatch(/mental/);
        expect(c.activeEffects![0].roundsRemaining).toBe(100 + ROUNDS_MARGIN);
    });

    it('rango 8 resta 12 e +2; rango 9: 18 PF e +3', () => {
        const eight = receive(offer(key, { rank: 8 }));
        expect([eight.hitPoints.temporary, willVsMental(eight)[0].bonus]).toEqual([12, 2]);
        const nine = receive(offer(key, { rank: 9 }));
        expect([nine.hitPoints.temporary, willVsMental(nine)[0].bonus]).toEqual([18, 3]);
    });

    it('un rango sotto il minimo (3) vale 6: 12 PF e +2', () => {
        const c = receive(offer(key, { rank: 3 }));
        expect([c.hitPoints.temporary, willVsMental(c)[0].bonus]).toEqual([12, 2]);
    });
});

describe('Resistere all\'Energia (rango 4+, piu\' bersagli): resistenza 10 al rango 4, 15 dal 7, al tipo scelto', () => {
    const key = 'spell:resist-energy';
    const at = (rank: number | undefined, type: string) => receive(offer(key, { ...(rank !== undefined ? { rank } : {}), choices: { resistEnergyType: type } }));

    it('rango 4, fuoco: 10 al fuoco e nient\'altro', () => {
        const c = at(4, 'fire');
        expect(resistance(c, 'fire')).toEqual([10]);
        for (const other of ['acid', 'cold', 'electricity', 'sonic']) expect(resistance(c, other), other).toEqual([]);
        expect(c.activeEffects![0].roundsRemaining).toBe(100 + ROUNDS_MARGIN);
    });

    it('rango 7 -> 15 (freddo); rango 10 -> 15 (non oltre)', () => {
        expect(resistance(at(7, 'cold'), 'cold')).toEqual([15]);
        expect(resistance(at(10, 'electricity'), 'electricity')).toEqual([15]);
    });

    it('rango assente o sotto il minimo (2): vale 4 -> 10, mai il 5 del bersaglio singolo', () => {
        expect(resistance(at(undefined, 'acid'), 'acid')).toEqual([10]);
        expect(resistance(at(2, 'sonic'), 'sonic')).toEqual([10]);
    });

    it('tipo non valido (forza): ricade sul primo (acido), non su un tipo inventato dalla rete', () => {
        const c = at(4, 'force');
        expect(resistance(c, 'force')).toEqual([]);
        expect(resistance(c, 'acid')).toEqual([10]);
    });
});

describe('Protezione (rango 3+, emanazione): +1 stato a CA e a tutti i tiri salvezza', () => {
    const key = 'spell:protection';

    it('+1 stato alla CA e ai tre TS, sorgente effect:Protection; round 10 + margine; nessun grado salvato', () => {
        const start = base();
        const c = receive(offer(key, { rank: 3 }));
        expect(effectBuff(c, 'ac')).toMatchObject({ source: 'effect:Protection', type: 'status', bonus: 1 });
        for (const save of ['fortitude', 'reflex', 'will'] as const) expect(getBuffBonus(c.buffs, save), save).toBe(1);
        expect(getBuffBonus(start.buffs, 'ac')).toBe(0);
        expect(c.activeEffects![0].roundsRemaining).toBe(10 + ROUNDS_MARGIN);
        expect(c.activeEffects![0].rank).toBeUndefined();
    });

    it('il grado non cambia i numeri (rango 3 e rango 10 uguali)', () => {
        const high = receive(offer(key, { rank: 10 }));
        expect(getBuffBonus(high.buffs, 'ac')).toBe(1);
        expect(getBuffBonus(high.buffs, 'will')).toBe(1);
    });

    it('stesso tipo non si somma: con Eroismo (+1 stato ai TS) i TS restano +1; la CA prende il +1 di Protezione', () => {
        const heroism = getEffectByName('Heroism')!;
        const withHeroism = recalculateCharacter({ ...base(), activeEffects: [createActiveEffect(heroism, 'h1', { rank: 3 })] });
        expect(getBuffBonus(withHeroism.buffs, 'fortitude')).toBe(1);
        const both = receive(offer(key, { rank: 3 }), withHeroism);
        expect(both.activeEffects).toHaveLength(2);
        expect(getBuffBonus(both.buffs, 'fortitude')).toBe(1);
        expect(getBuffBonus(both.buffs, 'ac')).toBe(1);
    });
});
