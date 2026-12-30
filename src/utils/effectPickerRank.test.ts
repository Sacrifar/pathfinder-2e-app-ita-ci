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
import { getClassIdByName } from '../data/classMetadata';
import { DOMAINS } from './clericDomainSystem';

const sheet = (level: number, spells: string[] = []): Character => recalculateCharacter({
    ...createEmptyCharacter(), level,
    spellcasting: { tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: {}, knownSpells: spells },
} as unknown as Character);

const cantripNamed = (name: string) => getSpells().find(s => s.name === name && s.traits.includes('cantrip'));
/** Library effects whose number is a spell rank and whose source is a cantrip */
const cantripEffects = (): EffectDef[] => getEffectLibrary()
    .filter(d => d.rankable && !d.rankIsLevel && d.sources.some(s => s.kind === 'spell' && cantripNamed(s.name)));
const sourcesOf = (d: EffectDef) => d.sources.filter(s => s.kind === 'spell').map(s => getSpells().find(sp => sp.name === s.name)!.id);

const focusNamed = (name: string) => getSpells().find(s => s.name === name && s.traits.includes('focus') && !s.traits.includes('cantrip'));
/** Effects you suffer from others (the caster puts them on the target): never offered by what the character owns */
const ON_THE_TARGET = ['Elemental Betrayal', 'Incendiary Ashes (Failure)', 'Incendiary Ashes (Success)', 'Wish-Twisted Form (Failure)', 'Wish-Twisted Form (Success)'];
const focusEffects = (): EffectDef[] => getEffectLibrary()
    .filter(d => d.rankable && !d.rankIsLevel && !ON_THE_TARGET.includes(d.name) && d.sources.some(s => s.kind === 'spell' && focusNamed(s.name)));

// Player Core, «Focus Spells»: a focus spell is automatically heightened to half your level rounded up, like a cantrip
describe('rango iniziale degli effetti di un incantesimo di focalizzazione', () => {
    it.each(['change', 'duty', 'fate', 'introspection', 'lightning', 'metal', 'might', 'protection', 'water', 'zeal'])(
        'Fede Frammentata, gli effetti del dominio esterno %s partono dal grado di lancio', domain => {
            const cleric = recalculateCharacter({
                ...createEmptyCharacter(), level: 12, deityId: 'deity-sarenrae',
                classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_warpriest',
                feats: [
                    { featId: 'splinter-faith', level: 1, source: 'class', choices: ['fire', 'healing', 'repose', domain] },
                    { featId: 'domain-initiate', level: 2, source: 'class', choices: [domain] },
                    { featId: 'advanced-domain', level: 8, source: 'class', choices: [domain] },
                ],
            });
            const ids = [DOMAINS[domain].initialSpellId, DOMAINS[domain].advancedSpellId];
            const effects = focusEffects().filter(d => sourcesOf(d).some(id => ids.includes(id)));
            expect(effects.length).toBeGreaterThan(0);
            for (const def of effects) expect(initialEffectRank(def, cleric), def.name).toBe(5);
        });

    it('chi ha l\'incantesimo parte dal rango a cui lo lancia (metà livello per eccesso, mai sotto il minimo)', () => {
        expect(focusEffects().length).toBeGreaterThan(5);
        const wrong = focusEffects()
            .map(d => ({ name: d.name, got: initialEffectRank(d, sheet(15, sourcesOf(d))), want: Math.max(d.level, Math.min(d.maxRank ?? 10, 8)) }))
            .filter(r => r.got !== r.want);
        expect(wrong).toEqual([]);
    });

    it('chi non ce l\'ha parte dal minimo dell\'effetto', () => {
        for (const d of focusEffects()) expect([d.name, initialEffectRank(d, sheet(15))]).toEqual([d.name, defaultEffectRank(d)]);
    });
});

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
