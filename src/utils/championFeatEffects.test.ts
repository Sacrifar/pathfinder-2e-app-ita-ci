import { describe, expect, it, beforeEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';
import { getSaveDegreeAdjustments, adjustSaveDegree } from './saveDegreeUpgrades';
import { getOathOfTheSlayerDamage, getOathOfTheDefenderResistance, getSacrificeArmorReduction, hasChampionFeatSlug } from './championFeatEffects';

const champion = classes.find(c => c.name === 'Champion')!;
const causes = getSpecializationsForClass(champion.id)[0].options;
const cause = (name: string) => causes.find(c => c.name === name)!.id;
const feat = (name: string, level = 2): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
let base: Character;
const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({ ...base, ...extra } as Character);

beforeEach(() => {
    base = { ...createEmptyCharacter(), classId: champion.id, level: 12, ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character;
});

const damageFlat = (ch: Character, slug: string) =>
    collectSituationalEffects(ch).groups.flatMap(g => g.effects).filter(e => e.source.slug === slug || e.source.name === slug);

describe('Champion: Divine Health', () => {
    it('successo -> critico contro malattie/veleni su tutti i TS; con Sacred Body anche critico-fallimento -> fallimento', () => {
        const ch = build({ feats: [feat('Divine Health')], level: 9, classSpecializationId: cause('Justice') });
        const adj = getSaveDegreeAdjustments(ch);
        for (const save of ['fortitude', 'reflex', 'will'] as const) {
            expect(adjustSaveDegree(adj[save], 2, ['disease-poison'])).toBe(3);
            expect(adjustSaveDegree(adj[save], 0, ['disease-poison'])).toBe(1);
        }
        expect(adjustSaveDegree(adj.reflex, 2)).toBe(2);
    });
    it('senza il talento nessun miglioramento condizionale', () => {
        const adj = getSaveDegreeAdjustments(build({ level: 9 }));
        expect(adj.reflex.conditional).toHaveLength(0);
    });
});

describe('Champion: reazione, danno extra e Gruesome Strike', () => {
    it('Desecration: il toggle del danno extra vale 2 al 12 (livello 9-15) e Gruesome Strike lo raddoppia', () => {
        const ch = build({ classSpecializationId: cause('Desecration'), feats: [feat('Gruesome Strike', 12)] });
        const groups = collectSituationalEffects(ch).groups;
        const extra = groups.find(g => g.toggle === 'self:effect:champions-extra-damage')!;
        const gruesome = groups.find(g => g.toggle === 'self:effect:gruesome-strike')!;
        expect(extra.effects.map(e => e.value)).toEqual([2, 4]);
        expect(gruesome.effects.map(e => e.value)).toEqual([2, 4]);
        expect(extra.effects[0]).toMatchObject({ type: 'spirit', selectors: ['strike-damage'] });
    });
    it('senza Gruesome Strike esiste solo il danno extra semplice', () => {
        const groups = collectSituationalEffects(build({ classSpecializationId: cause('Desecration') })).groups;
        expect(groups.find(g => g.toggle === 'self:effect:gruesome-strike')).toBeUndefined();
        expect(groups.find(g => g.toggle === 'self:effect:champions-extra-damage')!.effects.map(e => e.value)).toEqual([2]);
    });
    it('Selfish Shield: resistenza a tutti i danni solo con il toggle (2 + meta\' livello)', () => {
        const ch = build({ classSpecializationId: cause('Desecration'), level: 8 });
        expect(ch.resistances.some(r => r.type === 'all-damage')).toBe(false);
        const on = recalculateCharacter(setSituationToggle(ch, 'self:effect:selfish-shield', true));
        expect(on.resistances.find(r => r.type === 'all-damage')?.value).toBe(6);
        expect(recalculateCharacter(setSituationToggle(build({ classSpecializationId: cause('Desecration'), level: 12 }), 'self:effect:selfish-shield', true)).resistances.find(r => r.type === 'all-damage')?.value).toBe(8);
    });
    it('Justice non ha danno extra ne\' resistenza propria', () => {
        const ch = recalculateCharacter(setSituationToggle(build({ classSpecializationId: cause('Justice') }), 'self:effect:selfish-shield', true));
        expect(ch.resistances.some(r => r.type === 'all-damage')).toBe(false);
    });
});

describe('Champion: talenti con numeri', () => {
    it('Oath of the Slayer: 1 / 2 / 3 e il toggle di raddoppio', () => {
        expect([1, 7, 14].map(getOathOfTheSlayerDamage)).toEqual([1, 2, 3]);
        const ch = build({ feats: [feat('Oath of the Slayer')], level: 14 });
        const on = recalculateCharacter(setSituationToggle(ch, 'self:effect:oath-of-the-slayer-double', true));
        expect(JSON.stringify(collectSituationalEffects(on))).toContain('oath-of-the-slayer-double');
    });
    it('Oath of the Defender 2 / 3 / 4 / 5 e Sacrifice Armor 2 x livello armatura', () => {
        expect([1, 7, 12, 17].map(getOathOfTheDefenderResistance)).toEqual([2, 3, 4, 5]);
        expect(getSacrificeArmorReduction(3)).toBe(6);
    });
    it('Celestial Form e Fiendish Form danno scurovisione', () => {
        expect(build({ feats: [feat('Celestial Form', 18)], level: 18 }).senses).toContain('darkvision');
        expect(build({ feats: [feat('Fiendish Form', 18)], level: 18 }).senses).toContain('darkvision');
        expect(build({ level: 18 }).senses).not.toContain('darkvision');
    });
    it('Blessed Counterstrike espone il toggle per il dado extra', () => {
        const ch = build({ feats: [feat('Blessed Counterstrike', 12)] });
        expect(damageFlat(ch, 'blessed-counterstrike').length + collectSituationalEffects(ch).groups.length).toBeGreaterThan(0);
        expect(hasChampionFeatSlug(ch, 'blessed-counterstrike')).toBe(true);
    });
    it('Divine Grace e Divine Health espongono un bonus opzionale ai TS', () => {
        const ch = build({ feats: [feat('Divine Grace'), feat('Divine Health')] });
        const sources = collectSituationalEffects(ch).rollModifiers.map(e => e.source.name);
        expect(sources).toEqual(expect.arrayContaining(['Divine Grace', 'Divine Health']));
    });
});
