/**
 * Le ultime otto famiglie di mutageni nella libreria degli effetti (Applereed, Braccio Flessibile, Peso Morto, Idra, Ittiosi,
 * Ommatoforico, Pallestesico, Preda): beneficio, svantaggio e Mutageno Perfetto.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { effectNameIt, getEffectByName, type EffectDef } from '../data/effectLibrary';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { activateLibraryEffect } from './compositionDuration';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { collectSituationalEffects, groupsForPanel, isDefenseDCOnlyEffect, listOptionalRollModifiers } from './situationalEffects';
import { formatRollAtoms } from './rollAtomLabel';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { calculateDamageBreakdown } from './damageBreakdown';
import { buildSaveRollDegree, saveRollOutcome } from './saveRollDegree';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { calculateSavingThrow } from './pf2e-math';
import { getAC, getPerceptionMod, calculateSkills } from './sheetStats';
import { getArmorPenalties } from './armorPenalties';
import { getCharacterSize } from './recalcMovementSenses';
import { getCharacterReach } from './strikeReach';
import { persistentRecoveryByType } from './persistentRecovery';
import { effectChoiceOptions } from './effectChoiceLabels';
import { isMutagenEffect } from './mutagenRules';
import { describeActiveEffect } from './effectDescribe';

const MUTAGENIST = 'tvdb1jkjl2bRZjSp';

const perfect = (): CharacterFeat[] => {
    const found = getFeats().find(f => f.id === 'perfect-mutagen')!;
    return [{ featId: found.id, level: 20, source: 'class', slotType: 'class' }];
};

const build = (feats: CharacterFeat[] = [], extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(),
    classId: classes.find(x => x.name === 'Alchemist')!.id,
    classSpecializationId: MUTAGENIST,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    level: 20,
    feats,
    hitPoints: { current: 200, max: 200, temporary: 0 },
    ...extra,
} as Character);

const effect = (name: string): EffectDef => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} missing`);
    return def;
};

const drink = (c: Character, name: string, choices?: Record<string, string>): Character => {
    const def = effect(name);
    return recalculateCharacter(activateLibraryEffect(c, createActiveEffect(def, `m-${name}`, { choices: choices ?? defaultEffectChoices(def) })));
};

const penalties = (c: Character) => calculateConditionPenalties(getEffectiveConditions(c));
const skill = (c: Character, id: string) => calculateSkills(c, penalties(c), getArmorPenalties(0, null)).find(s => s.id === id)!.modifier;
const save = (c: Character, type: 'fortitude' | 'reflex' | 'will') => calculateSavingThrow(c, type);
const ac = (c: Character) => getAC(c, penalties(c));
const perception = (c: Character) => getPerceptionMod(c, penalties(c));
const conditions = (c: Character) => getEffectiveConditions(c).map(x => x.id).sort();
const ticks = (c: Character, source: string) => listOptionalRollModifiers(c).filter(m => m.source === source);
const tickSummary = (c: Character, source: string) => ticks(c, source).map(m => `${m.bonus}@${m.selectors.join(',')}`).sort();
const sense = (c: Character, type: string) => c.senseDetails?.find(s => s.type === type);
const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const swordDamage = (c: Character) => calculateDamageBreakdown(c, sword(), false, { id: sword().id, name: sword().name, bulk: 0 } as never, []);

beforeAll(async () => {
    await loadContentTranslations();
});

const NAMES = [
    'Applereed Mutagen (Lesser)', 'Applereed Mutagen (Moderate)', 'Applereed Mutagen (Greater)',
    'Bendy-Arm Mutagen (Lesser)', 'Bendy-Arm Mutagen (Moderate)', 'Bendy-Arm Mutagen (Greater)', 'Bendy-Arm Mutagen (Major)',
    'Deadweight Mutagen (Lesser)', 'Deadweight Mutagen (Moderate)', 'Deadweight Mutagen (Greater)', 'Deadweight Mutagen (Major)',
    'Hydra Mutagen', 'Ichthyosis Mutagen', 'Ommatophoric Mutagen', 'Pallesthetic Mutagen',
    'Prey Mutagen (Lesser)', 'Prey Mutagen (Moderate)', 'Prey Mutagen',
];

describe('le ultime famiglie di mutageni in libreria', () => {
    it('ci sono tutte, contano come mutageni e hanno il nome italiano', () => {
        for (const name of NAMES) {
            const def = effect(name);
            expect(isMutagenEffect(def), name).toBe(true);
            expect(effectNameIt(def), name).toMatch(/^Mutageno /);
        }
        expect(effectNameIt(effect('Prey Mutagen'))).toBe('Mutageno della Preda (Superiore o Maggiore)');
        // Suggested from both items
        expect(effect('Prey Mutagen').sources.map(s => s.name)).toEqual(['Prey Mutagen (Greater)', 'Prey Mutagen (Major)']);
    });

    it('la carta dice in italiano le parti senza numero', () => {
        const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;
        for (const [name, key] of [['Applereed Mutagen (Lesser)', 'applereedSize'], ['Deadweight Mutagen (Major)', 'deadweightSizes'], ['Hydra Mutagen', 'hydra'],
            ['Ichthyosis Mutagen', 'ichthyosisTracked'], ['Ommatophoric Mutagen', 'allAroundVision'], ['Prey Mutagen', 'preyHunted']] as const) {
            const on = drink(build(), name);
            expect(describeActiveEffect(on, on.activeEffects![0], t, 'it'), name).toContain(t(`effects.note.${key}`));
        }
    });

    it('nel pannello situazionale solo la Schivata Tempestiva: nessuna riga che non fa niente; le condizioni delle spunte in italiano', () => {
        const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;
        const ctx = { t, language: 'it', entityName: (kind: Parameters<typeof resolveAtomEntityName>[0], slug: string) => resolveAtomEntityName(kind, slug, 'it', t) };
        const labels: string[] = [];
        for (const name of NAMES) {
            const on = drink(build(), name);
            const panel = collectSituationalEffects(on);
            expect(groupsForPanel(panel.groups).map(g => g.toggle), name).toEqual(name.startsWith('Prey') ? ['self:timely-dodge'] : []);
            expect(panel.unresolved.filter(u => !isDefenseDCOnlyEffect(u)), name).toEqual([]);
            labels.push(...ticks(on, name).map(m => formatRollAtoms(m.conditions, ctx, undefined, m.conditionsJoin)));
        }
        expect(labels).toContain("usi l'ecolocalizzazione o usi la percezione tellurica");
        expect(labels.filter(l => /Using|Visual/.test(l))).toEqual([]);
        expect(describeActiveEffect(drink(build(), 'Bendy-Arm Mutagen (Major)'), drink(build(), 'Bendy-Arm Mutagen (Major)').activeEffects![0], t, 'it')).toContain('Portata +4,5 m');
    });

    it('Applereed: Atletica e Velocità per grado, CA -1, Riflessi -2, una taglia in più senza più portata', () => {
        const base = build();
        for (const [grade, bonus, speed] of [['Lesser', 2, 10], ['Moderate', 3, 15], ['Greater', 4, 20]] as const) {
            const on = drink(base, `Applereed Mutagen (${grade})`);
            expect(skill(on, 'athletics') - skill(base, 'athletics'), grade).toBe(bonus);
            expect(on.speed.land - base.speed.land, grade).toBe(speed);
            expect(ac(on) - ac(base), grade).toBe(-1);
            expect(save(on, 'reflex') - save(base, 'reflex'), grade).toBe(-2);
            expect(getCharacterSize(on), grade).toBe('large');
            expect(getCharacterReach(on), grade).toBe(getCharacterReach(base));
        }
        const flawless = drink(build(perfect()), 'Applereed Mutagen (Lesser)');
        expect(ac(flawless)).toBe(ac(build(perfect())));
        expect(getCharacterSize(flawless)).toBe('large');
    });

    it('Braccio Flessibile: portata per grado, -1 ad Atletica e agli attacchi, -1 per dado ai danni, Acrobazia da spuntare', () => {
        const base = build();
        for (const [grade, bonus, reach] of [['Lesser', 1, 10], ['Moderate', 2, 10], ['Greater', 3, 15], ['Major', 4, 20]] as const) {
            const name = `Bendy-Arm Mutagen (${grade})`;
            const on = drink(base, name);
            expect(getCharacterReach(on), grade).toBe(reach);
            expect(skill(on, 'athletics') - skill(base, 'athletics'), grade).toBe(-1);
            expect(skill(on, 'stealth') - skill(base, 'stealth'), grade).toBe(-1);
            expect(skill(on, 'thievery') - skill(base, 'thievery'), grade).toBe(-1);
            expect(skill(on, 'acrobatics'), grade).toBe(skill(base, 'acrobatics'));
            expect(tickSummary(on, name), grade).toContain(`${bonus}@skill-acrobatics`);
            expect(on.buffs!.some(b => b.source === `effect:${name}` && b.selector === 'attack' && b.bonus === -1), grade).toBe(true);
            expect(swordDamage(on).buffs.filter(b => b.source === name).map(b => b.value), grade).toEqual(['-1']);
        }
        const flawless = drink(build(perfect()), 'Bendy-Arm Mutagen (Major)');
        expect(getCharacterReach(flawless)).toBe(20);
        expect(skill(flawless, 'athletics')).toBe(skill(build(perfect()), 'athletics'));
        expect(swordDamage(flawless).buffs.filter(b => b.source === 'Bendy-Arm Mutagen (Major)')).toEqual([]);
        expect(getWeaponOptionalModifiers(flawless, sword(), undefined, undefined, sword().id).filter(m => m.source.startsWith('Bendy-Arm'))).toEqual([]);
    });

    it('Peso Morto: Ingombrato (e Maldestro) mentre è acceso, Atletica e tiri salvezza da spuntare', () => {
        const base = build();
        for (const [grade, bonus] of [['Lesser', 1], ['Moderate', 2], ['Greater', 3], ['Major', 4]] as const) {
            const name = `Deadweight Mutagen (${grade})`;
            const on = drink(base, name);
            expect(conditions(on), grade).toContain('encumbered');
            expect(ac(on) - ac(base), grade).toBe(-1);
            expect(on.speed.land - base.speed.land, grade).toBe(-10);
            expect(tickSummary(on, name), grade).toEqual([`${bonus}@all-saves`, `${bonus}@skill-athletics`]);
        }
        const flawless = drink(build(perfect()), 'Deadweight Mutagen (Lesser)');
        expect(conditions(flawless)).not.toContain('encumbered');
        expect(flawless.speed.land).toBe(build(perfect()).speed.land);
    });

    it('Idra: +3 alle abilità di Intelligenza e Saggezza, Maldestro 1, Volontà contro mentale un grado meglio', () => {
        const base = build();
        const on = drink(base, 'Hydra Mutagen');
        for (const id of ['arcana', 'medicine', 'nature', 'religion', 'survival', 'society', 'occultism', 'crafting']) {
            expect(skill(on, id) - skill(base, id), id).toBe(3);
        }
        expect(skill(on, 'diplomacy')).toBe(skill(base, 'diplomacy'));
        expect(perception(on)).toBe(perception(base));
        expect(conditions(on)).toContain('clumsy');
        const degreeTick = ticks(on, 'Hydra Mutagen').find(m => !!m.degreeRule);
        expect(degreeTick?.conditions).toContain('item:trait:mental');
        const rolled = saveRollOutcome({ total: 5, d20: 10, saveRoll: buildSaveRollDegree(on, 'will', [degreeTick!]) }, 20)!.degree;
        const plain = saveRollOutcome({ total: 5, d20: 10, saveRoll: buildSaveRollDegree(on, 'will', []) }, 20)!.degree;
        expect(rolled).toBe(plain + 1);
        const flawless = drink(build(perfect()), 'Hydra Mutagen');
        expect(conditions(flawless)).not.toContain('clumsy');
        expect(skill(flawless, 'arcana') - skill(build(perfect()), 'arcana')).toBe(3);
    });

    it('Ittiosi: guarigione rapida 2, Riflessi -2, il sanguinamento persistente finisce da solo', () => {
        const base = build();
        const on = drink(base, 'Ichthyosis Mutagen');
        expect(describeActiveEffect(on, on.activeEffects![0], (key: string) => (itDict as Record<string, string>)[key] ?? key, 'it'))
            .toContain(`${itDict['defense.fastHealing']} 2`);
        expect(save(on, 'reflex') - save(base, 'reflex')).toBe(-2);
        expect(persistentRecoveryByType(on).filter(r => r.damageType === 'bleed').map(r => r.dc)).toEqual([0]);
        expect(persistentRecoveryByType(on).map(r => r.damageType)).toEqual(['bleed']);
        expect(persistentRecoveryByType(base)).toEqual([]);
        expect(itDict['condition.persistentRecoveryAuto']).toBeDefined();
        const flawless = drink(build(perfect()), 'Ichthyosis Mutagen');
        expect(save(flawless, 'reflex')).toBe(save(build(perfect()), 'reflex'));
    });

    it('Ommatoforico: visione crepuscolare, Percezione visiva e TS contro effetti visivi da spuntare', () => {
        const on = drink(build(), 'Ommatophoric Mutagen');
        expect(on.senses).toContain('low-light-vision');
        expect(tickSummary(on, 'Ommatophoric Mutagen')).toEqual(['-2@all-saves', '2@perception']);
        expect(tickSummary(drink(build(perfect()), 'Ommatophoric Mutagen'), 'Ommatophoric Mutagen')).toEqual(['2@perception']);
    });

    it('Pallestesico: ecolocalizzazione e percezione tellurica, Accecato senza il -4 a Percezione', () => {
        const base = build();
        const on = drink(base, 'Pallesthetic Mutagen');
        expect(sense(on, 'echolocation')).toMatchObject({ acuity: 'precise', range: 40 });
        expect(sense(on, 'tremorsense')).toMatchObject({ acuity: 'imprecise', range: 60 });
        expect(conditions(on)).toContain('blinded');
        expect(perception(on)).toBe(perception(base));
        expect(tickSummary(on, 'Pallesthetic Mutagen')).toEqual(['2@perception']);
        // Blinded set by hand (Foundry id): -4 only while vision is the only precise sense
        const byHand = (c: Character) => recalculateCharacter({ ...c, conditions: [{ id: 'XgEqL1kFApUbl5Z2' }] } as Character);
        expect(perception(byHand(base))).toBe(perception(base) - 4);
        expect(perception(byHand(on))).toBe(perception(base));
        // Deafened: echolocation is a hearing sense, so vision is again the only precise one
        const deafened = recalculateCharacter({ ...on, conditions: [{ id: 'XgEqL1kFApUbl5Z2' }, { id: 'deafened' }] } as Character);
        expect(perception(deafened)).toBe(perception(base) - 4);
        const flawless = drink(build(perfect()), 'Pallesthetic Mutagen');
        expect(conditions(flawless)).not.toContain('blinded');
    });

    it('Preda: Velocità per grado e Schivata Tempestiva sulla CA quando la spunti', () => {
        const base = build();
        const versions = [
            ['Prey Mutagen (Lesser)', undefined, 10, 1],
            ['Prey Mutagen (Moderate)', undefined, 20, 2],
            ['Prey Mutagen', 'prey-mutagen-greater', 30, 3],
            ['Prey Mutagen', 'prey-mutagen-major', 40, 4],
        ] as const;
        for (const [name, pick, speed, dodge] of versions) {
            const on = drink(base, name, pick ? { 'prey-mutagen': pick } : undefined);
            expect(on.speed.land - base.speed.land, `${name} ${pick}`).toBe(speed);
            expect(ac(on), `${name} ${pick}`).toBe(ac(base));
            const dodging = recalculateCharacter({ ...on, activeToggles: [...(on.activeToggles ?? []), 'self:timely-dodge'] });
            expect(ac(dodging) - ac(base), `${name} ${pick}`).toBe(dodge);
        }
        const flag = effect('Prey Mutagen').choices[0];
        expect(flag.flag).toBe('prey-mutagen');
        expect(effectChoiceOptions(flag, k => (itDict as Record<string, string>)[k] ?? k, 'it').map(o => o.label))
            .toEqual(['Superiore (+9 m, Schivata +3)', 'Maggiore (+12 m, Schivata +4)']);
    });
});
