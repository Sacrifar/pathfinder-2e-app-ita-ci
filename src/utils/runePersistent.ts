/**
 * The persistent damage a weapon property rune deals (flaming and decaying on a critical hit; wounding, ashen, vitalizing and demolishing on every hit): each is a
 * roll of its own on the Strike (PersistentStrikeButtons), never part of the damage total. On every hit it is doubled on a critical hit (Player Core, «Persistent
 * Damage»); demolishing has an amount of its own on a critical hit, «instead» of the normal one.
 */
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { localizeSpellDamage } from './spellText';
import type { OptionalRollModifier } from './situationalEffects';

/**
 * The modifiers of a Strike of a weapon with these runes: a merciful weapon deals no persistent damage, whatever the source (runes, feats, ammunition, effects), so
 * those pieces leave the list whole (roll and text alike). What is not persistent damage of the weapon stays: splash, the supporting companion's damage, and the
 * damage that is not the Strike's (Funeral Flames: dealt by Dismissing the spell).
 */
export function dealtByWeapon(mods: OptionalRollModifier[], runeIds: readonly string[]): OptionalRollModifier[] {
    if (!runeIds.some(id => PROPERTY_RUNES[id]?.negatesPersistentDamage)) return mods;
    return mods.filter(m => m.notFromStrike || !(m.persistent || m.persistentDice || (m.persistentRoll && !m.persistentRoll.splash && !m.persistentRoll.fromCompanion)));
}

/** `switchedOn` = the runes the player switched on for this weapon: only a rune with dice of its own in the hit damage has that switch, the others always deal theirs */
export function runePersistentModifiers(runeIds: readonly string[], switchedOn: readonly string[]): OptionalRollModifier[] {
    return dealtByWeapon(runeIds.flatMap(id => {
        const rune = PROPERTY_RUNES[id];
        if (!rune || (rune.damage && !switchedOn.includes(id))) return [];
        const { persistentDamage: onHit, criticalPersistent: onCritical, persistentRequirement: requirement } = rune;
        const roll = (suffix: string, piece: { dice: string; type: string }, criticalOnly: boolean): OptionalRollModifier => ({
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
        ];
    }), runeIds);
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
