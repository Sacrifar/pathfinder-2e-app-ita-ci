import type { RollLabelPart } from './rollLabel';
import { localizeSpellDamage } from './spellText';

/**
 * Parts of the title of a weapon Damage roll: "Damage Roll: <name> (<damage type>) (Critical) <extras>".
 * `damageType` is the weapon's effective base type (after its own options: Chimera Flail head, custom type), shown in
 * both languages from the damage-type table; nothing is added when the weapon has no type.
 */
export function weaponDamageLabelParts(opts: {
    nameParts: readonly RollLabelPart[];
    damageType?: string;
    critical?: boolean;
    /** With `critical`: 3 = «triplo danno» (×3), label «(Triplo ×3)» instead of «(Critico)» */
    factor?: 2 | 3;
    /** Keep both languages for the roll history. */
    typedNote?: { en: string; it: string };
    /** Situational suffix, already localised. */
    suffix?: string;
}): RollLabelPart[] {
    const type = opts.damageType?.trim();
    return [
        { k: 'weapons.damageRoll' },
        { s: ': ' },
        ...opts.nameParts,
        ...(type ? [{ s: ' (' }, { en: type, it: localizeSpellDamage(type, 'it') }, { s: ')' }] : []),
        ...(opts.critical ? [opts.factor === 3 ? { en: ' (Triple ×3)', it: ' (Triplo ×3)' } : { en: ' (Critical)', it: ' (Critico)' }] : []),
        ...(opts.typedNote ? [{ s: ' (' }, opts.typedNote, { s: ')' }] : []),
        { s: opts.suffix ?? '' },
    ];
}
