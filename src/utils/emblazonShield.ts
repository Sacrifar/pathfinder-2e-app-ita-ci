/**
 * What the held shield gives beyond its numbers: the shield halves of the emblazons and the lines of the shield box about Shield Block.
 *  - Emblazon Antimagic (12): «When the wielder has the shield raised, they gain the shield's circumstance bonus to saving throws against magic, and they can use Shield
 *    Block against damage from their enemies' spells». The effect of the library, picked on the held shield.
 *  - Emblazon Energy (8): «The wielder gains the shield's circumstance bonus to saving throws against that damage type and can use Shield Block against damage of that type»
 *    (no raised shield in the text, unlike Antimagic). The effect of the library too, so an ally who holds the shield has it. «The shield also gains resistance to that
 *    damage type equal to half your level if you have a domain spell with the matching trait»: the shield's, never the character's, so it is a line of the shield box; «your
 *    level» is the cleric's (the sheet's own for who has the feat, the picked one for an ally).
 *  - Sparkling Targe (Magus): in Arcane Cascade, Shield Block also against magic, with the Hardness raised by the stance's resistance. Spellguard Shield: against spells.
 * The save bonus is a tick of the roll; Shield Block and the shield's resistance are lines in the shield box. A broken shield gives none of this.
 */
import type { ActiveEffect, Character } from '../types/character';
import { getShields } from '../data/pf2e-loader';
import { getEffectById, type EffectDef } from '../data/effectLibrary';
import { getProgressionValue } from '../data/classAbilityProgressions';
import { getClassIdByName } from '../data/classMetadata';
import { getEquippedShieldEntry } from './equippedDefense';
import { effectLevelOnSheet, substituteFormula } from './effectInstances';
import { evaluateFormulaWithCharacter } from './formulaEvaluator';
import { getShieldAcBonus } from './itemToggleStats';
import { getMagusStudyData } from './magusSpellcasting';
import { isToggleOn } from './situationalToggles';
import { getShieldDisplayStats, isHeldShieldBroken, isShieldRaised } from './shieldStats';

type EnergyType = 'acid' | 'cold' | 'electricity' | 'fire' | 'sonic';

export interface ShieldBlockNote {
    key: 'defense.blockMagic' | 'defense.blockEnergy' | 'defense.shieldResistance' | 'defense.blockTarge' | 'defense.blockSpellguard';
    damageType?: EnergyType;
    value?: number;
}

/** A shield in hand that is not broken */
const holdsUsableShield = (character: Character): boolean => !!character.equippedShield && !isHeldShieldBroken(character);

/** The active effects of that name picked on the shield the character holds, with the level each one has on this sheet */
function emblazonsOnHeldShield(character: Character, name: 'Emblazon Antimagic' | 'Emblazon Energy'): Array<{ effect: ActiveEffect; def: EffectDef; level: number }> {
    const held = holdsUsableShield(character) ? getEquippedShieldEntry(character)?.instanceId : undefined;
    if (!held) return [];
    return (character.activeEffects ?? []).flatMap(effect => {
        const def = getEffectById(effect.effectId);
        if (def?.name !== name || effect.choices?.weapon !== held) return [];
        const { level, active } = effectLevelOnSheet(def, effect, character);
        return active ? [{ effect, def, level }] : [];
    });
}

/** The rules the errata write for the shield readers (this module and effectDescribe.ts): the sheet's own rule engine never sees them */
export const isShieldReaderRule = (rule: { key?: unknown }): boolean => rule.key === 'ShieldResistance' || rule.key === 'SpellShield';

/** The shield's own resistance of an Emblazon Energy (`ShieldResistance`) at that level, 0 without the domain spell with the matching trait */
export function shieldEnergyResistance(def: EffectDef, effect: ActiveEffect, level: number, character: Character): number {
    const rule = def.rules.find(r => r.key === 'ShieldResistance');
    if (!rule || effect.choices?.matchingDomain !== 'yes') return 0;
    return Number(evaluateFormulaWithCharacter(substituteFormula(rule.value, level, {}) as string, character)) || 0;
}

const energyOnHeldShield = (character: Character) => emblazonsOnHeldShield(character, 'Emblazon Energy').flatMap(({ effect, def, level }) => {
    const damageType = effect.choices?.damageType as EnergyType | undefined;
    return damageType ? [{ effect, damageType, resistance: shieldEnergyResistance(def, effect, level, character) }] : [];
});

/**
 * The save bonuses of a shield, as rules of the sheet (read by activeRules.ts): Antimagic only with the shield raised, Energy as its text says (no raise), and a
 * Sparkling Targe's spell shields (the physical shield of the study is its class feature's own rule, classFeatureChoices.ts).
 */
export function getEmblazonShieldRules(character: Character): Array<{ name: string; id: string; kind: 'effect'; rules: Array<Record<string, unknown>> }> {
    const energy = energyOnHeldShield(character);
    const antimagic = isShieldRaised(character) ? emblazonsOnHeldShield(character, 'Emblazon Antimagic') : [];
    // «These benefits apply whether you're using an actual shield, the shield spell, or something else that works like a shield»
    const spellShields = getTargeBonus(character) === undefined ? [] : (character.activeEffects ?? []).flatMap(effect => {
        const def = getEffectById(effect.effectId);
        const shield = def?.rules.find(r => r.key === 'SpellShield');
        return def && shield ? [{ name: def.name, id: effect.id, raised: typeof shield.raised === 'string' ? shield.raised : undefined }] : [];
    });
    if (energy.length === 0 && antimagic.length === 0 && spellShields.length === 0) return [];
    const value = getShieldAcBonus(character, getShields().find(s => s.id === character.equippedShield));
    const saves = (predicate: string[], bonus = value) => ({ key: 'FlatModifier', selector: 'saving-throw', type: 'circumstance', value: bonus, predicate });
    return [
        ...antimagic.map(({ effect }) => ({ name: 'Emblazon Antimagic', id: effect.id, kind: 'effect' as const, rules: [saves(['self:shield:raised', 'defend-against-magic'])] })),
        ...energy.map(({ effect, damageType }) => ({ name: 'Emblazon Energy', id: effect.id, kind: 'effect' as const, rules: [saves([`item:damage:type:${damageType}`])] })),
        ...spellShields.map(({ name, id, raised }) => ({ name, id, kind: 'effect' as const, rules: [saves(['self:effect:arcane-cascade', ...(raised ? [raised] : []), 'defend-against-magic'], 1)] })),
    ];
}

/**
 * A Sparkling Targe in Arcane Cascade: «increase your shield's Hardness by an amount equal to the resistance you have from Arcane Cascade» (the same progression as the
 * stance's damage), or undefined
 */
export function getTargeBonus(character: Character): number | undefined {
    if (character.classId !== getClassIdByName('Magus') || getMagusStudyData(character)?.slug !== 'sparkling-targe') return undefined;
    if (!isToggleOn(character, 'self:effect:arcane-cascade')) return undefined;
    return getProgressionValue<number>('arcane-cascade-damage', character.level) ?? 1;
}

/** The Hardness of the held shield against a magical effect, for a Sparkling Targe in Arcane Cascade */
function targeHardness(character: Character): number | undefined {
    const bonus = getTargeBonus(character);
    const shield = bonus !== undefined && holdsUsableShield(character) ? getShields().find(s => s.id === character.equippedShield) : undefined;
    return shield && bonus !== undefined ? getShieldDisplayStats(character, shield, getEquippedShieldEntry(character)).hardness + bonus : undefined;
}

const holdsSpellguardShield = (character: Character): boolean =>
    holdsUsableShield(character) && getShields().find(s => s.id === character.equippedShield)?.name === 'Spellguard Shield';

/** What else Shield Block can stop with the held shield, and the resistance the shield has */
export function getShieldBlockNotes(character: Character): ShieldBlockNote[] {
    // Two emblazons of the same energy are one line, with the higher resistance
    const energies = new Map<EnergyType, number>();
    for (const { damageType, resistance } of energyOnHeldShield(character)) energies.set(damageType, Math.max(resistance, energies.get(damageType) ?? 0));
    const targe = targeHardness(character);
    return [
        ...(emblazonsOnHeldShield(character, 'Emblazon Antimagic').length ? [{ key: 'defense.blockMagic' as const }] : []),
        ...(holdsSpellguardShield(character) ? [{ key: 'defense.blockSpellguard' as const }] : []),
        ...(targe !== undefined ? [{ key: 'defense.blockTarge' as const, value: targe }] : []),
        ...[...energies].flatMap(([damageType, resistance]): ShieldBlockNote[] => [
            { key: 'defense.blockEnergy', damageType },
            ...(resistance ? [{ key: 'defense.shieldResistance' as const, damageType, value: resistance }] : []),
        ]),
    ];
}
