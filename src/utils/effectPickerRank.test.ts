/**
 * Player Core, «Cantrips»: a cantrip is always cast heightened to half the caster's level rounded up. The picker of the
 * effect library starts there for the effect of a cantrip the character has; who receives it from someone else keeps the
 * lowest rank (the caster's is not on this sheet).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getSpells } from '../data/pf2e-loader';
import { getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { defaultEffectRank } from './effectInstances';
import { initialEffectRank } from './effectPickerRank';

const sheet = (level: number, spells: string[] = []): Character => recalculateCharacter({
    ...createEmptyCharacter(), level,
    spellcasting: { tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: {}, knownSpells: spells },
} as unknown as Character);

const cantripNamed = (name: string) => getSpells().find(s => s.name === name && s.traits.includes('cantrip'));
/** Library effects whose number is a spell rank and whose source is a cantrip */
const cantripEffects = (): EffectDef[] => getEffectLibrary()
    .filter(d => d.rankable && !d.rankIsLevel && d.sources.some(s => s.kind === 'spell' && cantripNamed(s.name)));
const sourcesOf = (d: EffectDef) => d.sources.filter(s => s.kind === 'spell').map(s => getSpells().find(sp => sp.name === s.name)!.id);

describe('rango iniziale degli effetti di un trucchetto', () => {
    it('chi ha il trucchetto parte dal rango a cui lo lancia (metà livello per eccesso, mai sotto il minimo)', () => {
        expect(cantripEffects().length).toBeGreaterThan(0);
        const wrong = cantripEffects()
            .map(d => ({ name: d.name, got: initialEffectRank(d, sheet(9, sourcesOf(d))), want: Math.max(d.level, 5) }))
            .filter(r => r.got !== r.want);
        expect(wrong).toEqual([]);
    });

    it('chi non ce l\'ha (lo riceve da un alleato) parte dal minimo dell\'effetto', () => {
        for (const d of cantripEffects()) expect([d.name, initialEffectRank(d, sheet(9))]).toEqual([d.name, defaultEffectRank(d)]);
    });
});
