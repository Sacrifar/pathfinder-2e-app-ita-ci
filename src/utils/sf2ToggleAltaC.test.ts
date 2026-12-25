import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { setStrikeStance } from './grantedUnarmedStrikes';

const SCARS = 'self:battle-scars';
const SURGE = 'ironblood-surge';
const STANCE = 'stance:ironblood-stance';

const featEntry = (name: string) => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class' as const };
};
/** `strong`: Forza +4 (boost di classe, libero e due di livello); altrimenti Forza di base (+0 senza boost) */
const build = (cls: string, level: number, featNames: string[], toggles: string[] = [], over: Partial<Character> = {}, strong = false): Character => {
    const empty = createEmptyCharacter();
    const base = recalculateCharacter({
        ...empty, classId: getClassIdByName(cls)!, level, feats: featNames.map(featEntry),
        abilityBoosts: strong ? { ...empty.abilityBoosts, class: 'str', free: ['str'], levelUp: { 5: ['str'], 10: ['str'] } } : { ...empty.abilityBoosts, class: 'dex' },
        ...over,
    } as Character);
    return toggles.length ? recalculateCharacter(toggles.reduce((c, a) => setSituationToggle(c, a, true), base)) : base;
};
const applied = (c: Character, type: string) => c.resistances.filter(r => r.type === type && !r.conditional).map(r => r.value);
const situational = (c: Character, type: string) => c.resistances.filter(r => r.type === type && r.conditional).map(r => r.value);
const group = (c: Character, toggle: string) => collectSituationalEffects(c).groups.find(g => g.toggle === toggle);
const strMod = (c: Character) => Math.floor((c.abilityScores.str - 10) / 2);

describe('Battle Scars (Hellbreaker 10): resistenza contundente/tagliente pari a meta del livello', () => {
    it('spenta: nessuna resistenza applicata, solo voci situazionali (diavoli)', () => {
        const c = build('Fighter', 20, ['Hellbreaker Dedication', 'Battle Scars']);
        expect(applied(c, 'bludgeoning')).toEqual([]);
        expect(applied(c, 'slashing')).toEqual([]);
        expect(situational(c, 'bludgeoning')).toEqual([10]);
        expect(situational(c, 'slashing')).toEqual([10]);
    });
    it('accesa: contundente e tagliente 10 a livello 20, 5 a livello 10, niente perforante', () => {
        const c20 = build('Fighter', 20, ['Hellbreaker Dedication', 'Battle Scars'], [SCARS]);
        expect(applied(c20, 'bludgeoning')).toEqual([10]);
        expect(applied(c20, 'slashing')).toEqual([10]);
        expect(applied(c20, 'piercing')).toEqual([]);
        const c10 = build('Fighter', 10, ['Hellbreaker Dedication', 'Battle Scars'], [SCARS]);
        expect(applied(c10, 'bludgeoning')).toEqual([5]);
        expect(applied(c10, 'slashing')).toEqual([5]);
    });
    it('la spunta sta nel pannello con la resistenza giusta; senza il talento non c\'e\'', () => {
        const g = group(build('Fighter', 20, ['Hellbreaker Dedication', 'Battle Scars']), SCARS)!;
        expect(g.on).toBe(false);
        expect(g.effects.map(e => [e.kind, e.type, e.value])).toEqual([['resistance', 'bludgeoning, slashing', 10]]);
        expect(group(build('Fighter', 20, ['Hellbreaker Dedication', 'Battle Scars'], [SCARS]), SCARS)!.on).toBe(true);
        expect(group(build('Fighter', 20, ['Hellbreaker Dedication']), SCARS)).toBeUndefined();
    });
});

describe('Ironblood Surge (Monaco 14): +1 CA circostanza e resistenza pari a For nella Posizione del Sangue di Ferro', () => {
    const feats = ['Ironblood Stance', 'Ironblood Surge'];
    const inStance: Partial<Character> = { activeMonkStance: { stanceId: 'ironblood-stance', stanceName: 'Ironblood Stance' } };
    const acBuffs = (c: Character) => c.buffs.filter(b => b.selector === 'ac' && b.name === 'Ironblood Surge').map(b => [b.bonus, b.type]);

    it('Forza della prova: +4 con i boost, +0 senza', () => {
        expect(strMod(build('Monk', 14, feats, [], inStance, true))).toBe(4);
        expect(strMod(build('Monk', 14, feats, [], inStance))).toBe(0);
    });
    it('nella posizione ma con la spunta spenta: resistenza della posizione (3 a 12-15), nessun bonus alla CA', () => {
        const c = build('Monk', 14, feats, [], inStance, true);
        expect(applied(c, 'all-damage')).toEqual([3]);
        expect(acBuffs(c)).toEqual([]);
        expect(group(c, SURGE)!.on).toBe(false);
    });
    it('accesa con For +4 (livello 14): resistenza 4 (il piu\' alto fra posizione 3 e For) e +1 CA di circostanza', () => {
        const c = build('Monk', 14, feats, [SURGE], inStance, true);
        expect(applied(c, 'all-damage')).toEqual([4]);
        expect(acBuffs(c)).toEqual([[1, 'circumstance']]);
    });
    it('accesa con For +0: resta la resistenza della posizione, il +1 CA c\'e\' lo stesso', () => {
        const c = build('Monk', 14, feats, [SURGE], inStance);
        expect(applied(c, 'all-damage')).toEqual([3]);
        expect(acBuffs(c)).toEqual([[1, 'circumstance']]);
    });
    it('il pannello mostra il numero giusto (For) e la CA', () => {
        const g = group(build('Monk', 14, feats, [SURGE], inStance, true), SURGE)!;
        expect(g.on).toBe(true);
        expect(g.effects.map(e => [e.kind, e.type ?? null, e.value])).toEqual([['modifier', null, 1], ['resistance', 'all-damage', 4]]);
    });
    it('posizione via activeMonkStance: finita la posizione la spunta si spegne da sola', () => {
        const on = build('Monk', 14, feats, [SURGE], inStance, true);
        const ended = recalculateCharacter({ ...on, activeMonkStance: undefined });
        expect(ended.activeToggles ?? []).not.toContain(SURGE);
        expect(acBuffs(ended)).toEqual([]);
        expect(applied(ended, 'all-damage')).toEqual([]);
    });
    it('posizione accesa dal pulsante del pannello armi (setStrikeStance): la Surge e\' disponibile', () => {
        const stance = recalculateCharacter(setStrikeStance(build('Monk', 14, feats, [], {}, true), STANCE, true));
        expect(stance.activeToggles).toContain(STANCE);
        expect(applied(stance, 'all-damage')).toEqual([3]);
        expect(group(stance, SURGE)!.on).toBe(false);
        const on = recalculateCharacter(setSituationToggle(stance, SURGE, true));
        expect(acBuffs(on)).toEqual([[1, 'circumstance']]);
        expect(applied(on, 'all-damage')).toEqual([4]);
    });
    it('Surge accesa e posizione spenta dal pulsante: niente +1 CA ne\' resistenza, la spunta si spegne', () => {
        const stance = recalculateCharacter(setStrikeStance(build('Monk', 14, feats, [], {}, true), STANCE, true));
        const on = recalculateCharacter(setSituationToggle(stance, SURGE, true));
        const out = recalculateCharacter(setStrikeStance(on, STANCE, false));
        expect(out.activeToggles ?? []).not.toContain(SURGE);
        expect(out.activeToggles ?? []).not.toContain(STANCE);
        expect(acBuffs(out)).toEqual([]);
        expect(applied(out, 'all-damage')).toEqual([]);
    });
    it('accenderla senza la posizione porta con se\' la posizione vera (stance:ironblood-stance), che il pulsante poi toglie', () => {
        const c = build('Monk', 14, feats, [SURGE], {}, true);
        expect(c.activeToggles).toContain(STANCE);
        expect(c.activeToggles).not.toContain('self:effect:ironblood-stance');
        expect(acBuffs(c)).toEqual([[1, 'circumstance']]);
        const out = recalculateCharacter(setStrikeStance(c, STANCE, false));
        expect(acBuffs(out)).toEqual([]);
        expect(applied(out, 'all-damage')).toEqual([]);
    });
    it('senza il talento nessun gruppo', () => {
        expect(group(build('Monk', 14, ['Ironblood Stance'], [], inStance), SURGE)).toBeUndefined();
    });
});
