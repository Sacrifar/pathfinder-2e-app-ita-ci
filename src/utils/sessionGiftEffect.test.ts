import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import { getEffectLibrary, getReceivedEffects } from '../data/effectLibrary';
import { effectMaxRank } from './effectInstances';
import { applyGiftToCharacter, effectGiftInstanceId, sessionGiftKind, type SessionEffectGift, type SessionGift } from './sessionGift';

// L-E5b-2: the GM applies a received effect to a player as a gift {effectId, rank?, choices?}; the rules come from the receiver's catalog.
const receivedAt = '2026-11-16T10:00:00.000Z';
const received = getReceivedEffects()[0];
const effectGift = (effect: SessionEffectGift['effect'] = { effectId: received.id }, id = 'g1'): SessionEffectGift => ({ id, fromName: 'GM', effect });

describe('gift con effetto (effetti subiti applicati dal GM)', () => {
    it('c\'e\' almeno un effetto subito nella libreria (altrimenti il resto non prova nulla)', () => {
        expect(received).toBeDefined();
    });

    it('un payload valido accende l\'effetto una volta sola, con id deterministico e ricevuta', () => {
        const once = applyGiftToCharacter(createEmptyCharacter(), effectGift(), 'unused', receivedAt);
        expect(once.activeEffects).toHaveLength(1);
        expect(once.activeEffects![0]).toMatchObject({ id: effectGiftInstanceId('g1'), effectId: received.id });
        expect(once.activeEffects![0].id).toBe('gm:g1');
        expect(once.receivedSessionGiftIds).toEqual(['g1']);
        expect(once.updatedAt).toBe(receivedAt);
        // ricevuto una seconda volta (conferma non andata a buon fine): nessun doppione, stesso oggetto
        expect(applyGiftToCharacter(once, effectGift(), 'unused', receivedAt)).toBe(once);
        // dopo un salvataggio e una migrazione vale lo stesso
        const reloaded = migrateCharacter(JSON.parse(JSON.stringify(once)));
        expect(applyGiftToCharacter(reloaded, effectGift(), 'unused', receivedAt)).toBe(reloaded);
        expect(reloaded.activeEffects).toHaveLength(1);
    });

    it('un mutageno non si può donare: nessuna voce è «subìta», quindi la bevuta passa solo da scheda e modale', () => {
        const mutagens = getEffectLibrary().filter(d => /\bMutagen\b/.test(d.name));
        expect(mutagens.length).toBeGreaterThan(30);
        // Se un giorno un mutageno diventa donabile, sessionGift.ts deve accenderlo con drinkMutagen (PF temporanei del Mutagenista)
        expect(mutagens.filter(d => d.received).map(d => d.name)).toEqual([]);
        const gift = effectGift({ effectId: mutagens[0].id });
        expect(sessionGiftKind(gift)).toBe('ignored');
        const before = createEmptyCharacter();
        expect(applyGiftToCharacter(before, gift, 'unused', receivedAt)).toBe(before);
    });

    it('se il giocatore ha tolto l\'effetto, una riconsegna dello stesso regalo non lo rimette', () => {
        const once = applyGiftToCharacter(createEmptyCharacter(), effectGift(), 'unused', receivedAt);
        const removed = { ...once, activeEffects: [] };
        const again = applyGiftToCharacter(removed, effectGift(), 'unused', receivedAt);
        expect(again).toBe(removed);
        expect(again.activeEffects).toEqual([]);
    });

    it('due regali dello stesso effetto con le stesse scelte: una sola carta, ma entrambi i regali sono consumati (ricevute)', () => {
        const first = applyGiftToCharacter(createEmptyCharacter(), effectGift(undefined, 'g1'), 'unused', receivedAt);
        const second = applyGiftToCharacter(first, effectGift(undefined, 'g2'), 'unused', receivedAt);
        expect(second.activeEffects!.map(e => e.id)).toEqual(['gm:g1']);
        expect(second.receivedSessionGiftIds).toEqual(['g1', 'g2']);
    });

    it('stesso effetto con scelte diverse: la carta vecchia e\' sostituita da quella nuova; con le stesse scelte (in altro ordine) non si aggiunge nulla', () => {
        const def = getReceivedEffects().find(d => d.choices.length > 0 && d.choices[0].options.length >= 2 && !d.rankable);
        expect(def, 'a received effect with a choice of two options and no ranks').toBeDefined();
        const flag = def!.choices[0].flag;
        const [a, b] = def!.choices[0].options.map(o => o.value).filter((v, i, all) => all.indexOf(v) === i);
        const gift = (value: string, id: string) => effectGift({ effectId: def!.id, choices: { ...Object.fromEntries(def!.choices.slice(1).map(c => [c.flag, c.options[0].value])), [flag]: value } }, id);
        const first = applyGiftToCharacter(createEmptyCharacter(), gift(a, 'g1'), 'unused', receivedAt);
        const same = applyGiftToCharacter(first, gift(a, 'g2'), 'unused', receivedAt);
        expect(same.activeEffects).toHaveLength(1);
        expect(same.activeEffects![0].id).toBe('gm:g1');
        const other = applyGiftToCharacter(first, gift(b, 'g3'), 'unused', receivedAt);
        expect(other.activeEffects).toHaveLength(1);
        expect(other.activeEffects![0]).toMatchObject({ id: 'gm:g3', effectId: def!.id });
        expect(other.activeEffects![0].choices![flag]).toBe(b);
        expect(other.receivedSessionGiftIds).toEqual(['g1', 'g3']);
    });

    it('stesse scelte con le chiavi in ordine inverso: nessuna carta nuova (confronto indipendente dall\'ordine)', () => {
        const def = getReceivedEffects().find(d => d.choices.length >= 2);
        expect(def, 'a received effect with at least two choices').toBeDefined();
        const picks = def!.choices.map(c => [c.flag, c.options[0].value] as const);
        const asc = effectGift({ effectId: def!.id, choices: Object.fromEntries(picks) }, 'g1');
        const desc = effectGift({ effectId: def!.id, choices: Object.fromEntries([...picks].reverse()) }, 'g2');
        expect(Object.keys(asc.effect.choices!)).not.toEqual(Object.keys(desc.effect.choices!));
        const first = applyGiftToCharacter(createEmptyCharacter(), asc, 'unused', receivedAt);
        const second = applyGiftToCharacter(first, desc, 'unused', receivedAt);
        expect(second.activeEffects!.map(e => e.id)).toEqual(['gm:g1']);
        expect(second.receivedSessionGiftIds).toEqual(['g1', 'g2']);
    });

    it('stesse scelte ma grado diverso: la carta vecchia e\' sostituita (una sola carta, grado nuovo; ricevute di entrambi)', () => {
        const def = getReceivedEffects().find(d => d.rankable && effectMaxRank(d) > d.level);
        expect(def, 'a received effect with at least two ranks').toBeDefined();
        const low = applyGiftToCharacter(createEmptyCharacter(), effectGift({ effectId: def!.id, rank: def!.level }, 'g1'), 'unused', receivedAt);
        const high = applyGiftToCharacter(low, effectGift({ effectId: def!.id, rank: effectMaxRank(def!) }, 'g2'), 'unused', receivedAt);
        expect(high.activeEffects).toHaveLength(1);
        expect(high.activeEffects![0]).toMatchObject({ id: 'gm:g2', effectId: def!.id, rank: effectMaxRank(def!) });
        expect(high.receivedSessionGiftIds).toEqual(['g1', 'g2']);
    });

    it('un effetto diverso non tocca quello gia\' attivo', () => {
        const [x, y] = getReceivedEffects();
        const first = applyGiftToCharacter(createEmptyCharacter(), effectGift({ effectId: x.id }, 'g1'), 'unused', receivedAt);
        const second = applyGiftToCharacter(first, effectGift({ effectId: y.id }, 'g2'), 'unused', receivedAt);
        expect(second.activeEffects!.map(e => e.id)).toEqual(['gm:g1', 'gm:g2']);
    });

    it('un effectId sconosciuto e\' ignorato: nessun effetto, nessuna ricevuta', () => {
        const gift = effectGift({ effectId: 'does-not-exist' });
        expect(sessionGiftKind(gift)).toBe('ignored');
        const character = createEmptyCharacter();
        expect(applyGiftToCharacter(character, gift, 'unused', receivedAt)).toBe(character);
    });

    it('un effetto della libreria che non e\' «subito» (un buff) non si applica da un regalo', () => {
        const buff = getEffectLibrary().find(def => def.received !== true)!;
        const gift = effectGift({ effectId: buff.id });
        expect(sessionGiftKind(gift)).toBe('ignored');
        const character = createEmptyCharacter();
        expect(applyGiftToCharacter(character, gift, 'unused', receivedAt)).toBe(character);
    });

    it('regole estranee nel payload non vengono lette: l\'effetto attivo porta solo id, grado e scelte', () => {
        const hostile = { effectId: received.id, rules: [{ key: 'FlatModifier', selector: 'ac', value: 99 }], description: 'x' } as unknown as SessionEffectGift['effect'];
        const result = applyGiftToCharacter(createEmptyCharacter(), effectGift(hostile), 'unused', receivedAt);
        expect(result.activeEffects).toHaveLength(1);
        expect(Object.keys(result.activeEffects![0]).sort()).toEqual(['effectId', ...(result.activeEffects![0].rank !== undefined ? ['rank'] : []), ...(result.activeEffects![0].choices ? ['choices'] : []), 'id'].sort());
        expect(JSON.stringify(result.activeEffects)).not.toContain('99');
    });

    it('grado fuori dai limiti e scelte non valide vengono ricondotti a quanto ammette la voce', () => {
        // The library must really offer both kinds of entry: otherwise this test would prove nothing (no silent skip)
        const rankable = getReceivedEffects().find(def => def.rankable);
        expect(rankable, 'a received effect with ranks').toBeDefined();
        const high = applyGiftToCharacter(createEmptyCharacter(), effectGift({ effectId: rankable!.id, rank: 9999 }), 'unused', receivedAt);
        expect(high.activeEffects![0].rank).toBe(effectMaxRank(rankable!));
        const low = applyGiftToCharacter(createEmptyCharacter(), effectGift({ effectId: rankable!.id, rank: -3 }, 'g2'), 'unused', receivedAt);
        expect(low.activeEffects![0].rank).toBe(rankable!.level);
        const withChoices = getReceivedEffects().find(def => def.choices.length > 0);
        expect(withChoices, 'a received effect with choices').toBeDefined();
        const result = applyGiftToCharacter(createEmptyCharacter(), effectGift({ effectId: withChoices!.id, choices: { [withChoices!.choices[0].flag]: 'nope', other: 'x', num: 5 as unknown as string } }), 'unused', receivedAt);
        const picked = result.activeEffects![0].choices!;
        expect(Object.keys(picked)).not.toContain('other');
        expect(withChoices!.choices[0].options.map(o => o.value)).toContain(picked[withChoices!.choices[0].flag]);
    });

    it('forme sconosciute sono ignorate (nessun regalo con item/effetto/monete riconoscibili)', () => {
        const odd = { id: 'x', fromName: 'GM' } as unknown as SessionGift;
        expect(sessionGiftKind(odd)).toBe('ignored');
        // an item that is not even an object can never be delivered
        expect(sessionGiftKind({ id: 'x', fromName: 'GM', item: 'rope' } as unknown as SessionGift)).toBe('ignored');
        expect(sessionGiftKind({ id: 'x', fromName: 'GM', item: null } as unknown as SessionGift)).toBe('ignored');
        expect(sessionGiftKind({ id: 'x', fromName: 'GM', effect: 'nope' } as unknown as SessionGift)).toBe('ignored');
        expect(sessionGiftKind({ id: 'x', fromName: 'GM', item: { name: 'Rope' }, effect: { effectId: received.id } } as unknown as SessionGift)).toBe('ignored');
        const character = createEmptyCharacter();
        expect(applyGiftToCharacter(character, odd, 'unused', receivedAt)).toBe(character);
    });

    it('un oggetto senza name non viene scartato in silenzio: arriva nell\'equipaggiamento come prima di questo lotto', () => {
        const nameless = { id: 'g9', fromName: 'GM', item: { id: 'rope', quantity: 1 } } as unknown as SessionGift;
        expect(sessionGiftKind(nameless)).toBe('item');
        const result = applyGiftToCharacter(createEmptyCharacter(), nameless, 'inst-1', receivedAt);
        expect(result.equipment).toHaveLength(1);
        expect(result.equipment![0]).toMatchObject({ id: 'rope', instanceId: 'inst-1' });
        expect(result.receivedSessionGiftIds).toEqual(['g9']);
    });

    it('oggetti e monete continuano a essere riconosciuti', () => {
        expect(sessionGiftKind({ id: 'a', fromName: 'GM', item: { id: 'rope', name: 'Rope' } } as unknown as SessionGift)).toBe('item');
        expect(sessionGiftKind({ id: 'coin_x', fromName: 'S', copper: 100 })).toBe('coin');
    });
});
