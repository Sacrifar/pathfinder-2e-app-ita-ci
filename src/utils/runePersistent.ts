/**
 * The persistent damage a weapon property rune deals (flaming and decaying on a critical hit; wounding, ashen, vitalizing and demolishing on every hit): each is a
 * roll of its own on the Strike (PersistentStrikeButtons), never part of the damage total. On every hit it is doubled on a critical hit (Player Core, «Persistent
 * Damage»); demolishing has an amount of its own on a critical hit, «instead» of the normal one.
 */
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { localizeSpellDamage } from './spellText';
import type { OptionalRollModifier } from './situationalEffects';
import type { SourcedOutcomeNote } from './strikeOutcomeNotes';

/**
 * The modifiers of a Strike of a weapon with these runes: a merciful weapon deals no persistent damage, whatever the source (runes, feats, ammunition, effects), so
 * those pieces leave the list whole (roll and text alike). What is not persistent damage of the weapon stays: splash, the supporting companion's damage, and the
 * damage that is not the Strike's (Funeral Flames: dealt by Dismissing the spell).
 */
export function dealtByWeapon(mods: OptionalRollModifier[], runeIds: readonly string[]): OptionalRollModifier[] {
    if (!runeIds.some(id => PROPERTY_RUNES[id]?.negatesPersistentDamage)) return mods;
    return mods.filter(m => m.notFromStrike || !(m.persistent || m.persistentDice || (m.persistentRoll && !m.persistentRoll.splash && !m.persistentRoll.fromCompanion)));
}

/**
 * `switchedOn` = the runes the player switched on for this weapon: only a rune with dice of its own in the hit damage has that switch, the others always deal theirs.
 * `weaponDice` = the weapon damage dice of the Strike, for an activation that deals one die per weapon die (unholy): it is not the rune's damage and has no switch;
 * without it (the construct, whose rune only gives its damage) there is no activation roll.
 */
export function runePersistentModifiers(runeIds: readonly string[], switchedOn: readonly string[], weaponDice = 0): OptionalRollModifier[] {
    return dealtByWeapon(runeIds.flatMap(id => {
        const rune = PROPERTY_RUNES[id];
        if (!rune) return [];
        const switchedOff = !!rune.damage && !switchedOn.includes(id);
        const { persistentDamage: onHit, criticalPersistent: onCritical } = switchedOff ? {} as typeof rune : rune;
        const activation = weaponDice ? rune.activationPersistent : undefined;
        const roll = (suffix: string, piece: { dice: string; type: string }, criticalOnly: boolean, requirement = rune.persistentRequirement): OptionalRollModifier => ({
            id: `rune:${id}:${suffix}`, name: rune.name, nameIt: rune.nameIt, source: rune.name, sourceIt: rune.nameIt,
            bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [], ...(criticalOnly ? { critical: true } : {}),
            persistentRoll: {
                base: piece.dice, damageType: piece.type, criticalOnly, nonCriticalOnly: !criticalOnly && !!onCritical, multiplies: !criticalOnly && !onCritical,
                ...(requirement ? { requirement } : {}),
            },
        } as OptionalRollModifier);
        return [
            ...(onHit ? [roll('persistent', onHit, false)] : []),
            ...(onCritical ? [roll('critical-persistent', onCritical, true)] : []),
            ...(activation ? [roll('activation', { dice: `${weaponDice}${activation.die}`, type: activation.type }, true, activation.requirement)] : []),
        ];
    }), runeIds);
}

/** What these runes do to the target with nothing to roll, for the outcome of the attack roll (`WeaponRollData.outcomeNotes`), named after the rune */
export function runeOutcomeNotes(runeIds: readonly string[], wielder: 'character' | 'construct' = 'character'): SourcedOutcomeNote[] {
    return runeIds.flatMap(id => {
        const rune = PROPERTY_RUNES[id];
        return (rune?.outcomeNotes ?? []).map(({ construct, ...n }) => ({ ...n, ...(wielder === 'construct' ? construct : {}), source: rune.name, ...(rune.nameIt ? { sourceIt: rune.nameIt } : {}) }));
    });
}

/** The same rolls as written lines, for the printed sheet: the ×2 and ×3 of a critical hit are not other damage */
export function runePersistentNotes(mods: ReadonlyArray<OptionalRollModifier>, language: 'en' | 'it', t: (key: string) => string): string[] {
    return persistentStrikeButtons(mods).filter(button => !button.multiply).map(button => {
        const trigger = button.kind === 'criticalOnly' ? ` (${t('spell.persistentOnCriticalHit')})` : '';
        const source = (language === 'it' && button.sourceIt) || button.source;
        const only = button.requirement ? ` (${t('situational.onlyIf')}: ${button.requirement[language]})` : '';
        return `${t('spell.persistentDamage')}${trigger}: ${button.formula} ${localizeSpellDamage(button.damageType, language)} - ${source}${only}`;
    });
}
