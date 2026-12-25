import { describe, expect, it, vi } from 'vitest';
import { getEffectLibrary, getReceivedEffects, effectNameIt } from '../data/effectLibrary';
import { applyEffectToTarget, buildEffectPayload, effectDisplayName, effectNoteLine, effectNoteLines, searchReceivedEffects } from './gmEffectApply';

const received = getReceivedEffects();

describe('searchReceivedEffects', () => {
    it('cerca solo tra gli effetti subiti, mai nei buff', () => {
        const all = searchReceivedEffects('', 'en');
        expect(all.length).toBe(received.length);
        expect(all.every(def => def.received === true)).toBe(true);
        const buff = getEffectLibrary().find(def => def.received !== true)!;
        expect(searchReceivedEffects(buff.name, 'en').some(def => def.id === buff.id)).toBe(false);
    });

    it('trova per nome inglese, senza distinguere maiuscole e accenti, e per nome italiano', () => {
        const target = received.find(def => effectNameIt(def)) ?? received[0];
        const en = searchReceivedEffects(target.name.toUpperCase(), 'en');
        expect(en.some(def => def.id === target.id)).toBe(true);
        const it = effectNameIt(target);
        if (it) expect(searchReceivedEffects(it.toLowerCase(), 'it').some(def => def.id === target.id)).toBe(true);
        expect(searchReceivedEffects('zzzz-nessuno', 'en')).toEqual([]);
    });

    it('ordina per nome mostrato', () => {
        const names = searchReceivedEffects('', 'en').map(def => effectDisplayName(def, 'en'));
        expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));
    });
});

describe('buildEffectPayload', () => {
    it('porta solo id, grado (se la voce lo prevede) e scelte valide', () => {
        const plain = received.find(def => !def.rankable && def.choices.length === 0)!;
        expect(buildEffectPayload(plain, 5, {})).toEqual({ effectId: plain.id });
        const rankable = received.find(def => def.rankable && def.choices.length === 0);
        if (rankable) expect(buildEffectPayload(rankable, rankable.level, {})).toEqual({ effectId: rankable.id, rank: rankable.level });
    });

    it('resta indefinito finche\' una scelta visibile manca', () => {
        const withChoices = received.find(def => def.choices.length > 0 && !def.choices[0].predicate);
        if (!withChoices) return;
        expect(buildEffectPayload(withChoices, 1, {})).toBeUndefined();
        const flag = withChoices.choices[0].flag;
        const payload = buildEffectPayload(withChoices, 1, { [flag]: withChoices.choices[0].options[0].value });
        expect(payload?.choices?.[flag]).toBe(withChoices.choices[0].options[0].value);
    });
});

describe('applyEffectToTarget', () => {
    const payload = { effectId: 'abc' };
    it('a un giocatore invia il payload (mai la riga di commento)', async () => {
        const onPlayerEffect = vi.fn().mockResolvedValue(undefined);
        const onMonsterNote = vi.fn();
        expect(await applyEffectToTarget({ onPlayerEffect, onMonsterNote }, { kind: 'player', id: 'u1' }, payload, 'Effetto: X')).toBe(true);
        expect(onPlayerEffect).toHaveBeenCalledWith('u1', payload);
        expect(onMonsterNote).not.toHaveBeenCalled();
    });

    it('a una creatura scrive la riga di commento; false se la riga non c\'e\' piu\'', async () => {
        const onPlayerEffect = vi.fn();
        const onMonsterNote = vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce(false);
        const handlers = { onPlayerEffect, onMonsterNote };
        expect(await applyEffectToTarget(handlers, { kind: 'monster', id: 'm1' }, payload, effectNoteLine('Effetto', 'Maledizione'))).toBe(true);
        expect(onMonsterNote).toHaveBeenCalledWith('m1', 'Effetto: Maledizione');
        expect(await applyEffectToTarget(handlers, { kind: 'monster', id: 'm1' }, payload, 'x')).toBe(false);
        expect(onPlayerEffect).not.toHaveBeenCalled();
    });

    it('le rese della riga in altre lingue viaggiano con la riga (effectNoteLines: lingua del GM per prima)', async () => {
        const onMonsterNote = vi.fn().mockResolvedValue(undefined);
        const def = { name: 'Stumbling Curse', category: 'spell' as const };
        const english = effectNoteLines(def, 'en');
        expect(english.line).toBe('Effect: Stumbling Curse');
        expect(english.alternatives).toHaveLength(1);
        expect(english.alternatives[0].startsWith('Effetto: ')).toBe(true);
        // the Italian line of the same entry is the alternative of the English one and vice versa
        expect(effectNoteLines(def, 'it').alternatives).toContain('Effect: Stumbling Curse');
        await applyEffectToTarget({ onPlayerEffect: vi.fn(), onMonsterNote }, { kind: 'monster', id: 'm1' }, payload, english.line, english.alternatives);
        expect(onMonsterNote).toHaveBeenCalledWith('m1', english.line, english.alternatives);
    });

    it('un errore di scrittura arriva a chi chiama', async () => {
        const onPlayerEffect = vi.fn().mockRejectedValue(new Error('permission-denied'));
        await expect(applyEffectToTarget({ onPlayerEffect, onMonsterNote: vi.fn() }, { kind: 'player', id: 'u1' }, payload, 'x')).rejects.toThrow('permission-denied');
    });
});
