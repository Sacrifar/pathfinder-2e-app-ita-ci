import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getAbilityModifier } from './pf2e-math';
import { getKineticistElements } from './kineticistElements';
import { getClassChoiceFacts } from './classFeatureChoices';
import { getEffectiveFeats } from './featSlotUsage';

export type KineticistReminderId =
    | 'kineticActivation'
    | 'elementalFamiliar'
    | 'furnaceForm'
    | 'alloyFleshAndSteel'
    | 'elementalApotheosis'
    | 'igniteTheSun'
    | 'rebirthInLivingStone'
    | 'kineticPinnacle'
    | 'criticalBlastAir'
    | 'criticalBlastEarth'
    | 'criticalBlastFire'
    | 'criticalBlastMetal'
    | 'criticalBlastWater'
    | 'criticalBlastWood'
    | 'impulseJunctionAir'
    | 'impulseJunctionEarth'
    | 'impulseJunctionFire'
    | 'impulseJunctionMetal'
    | 'impulseJunctionWater'
    | 'impulseJunctionWood'
    | 'auraJunctionAir'
    | 'auraJunctionEarth'
    | 'auraJunctionFire'
    | 'auraJunctionMetal'
    | 'auraJunctionWater'
    | 'auraJunctionWood';

export interface KineticistReminder {
    id: KineticistReminderId;
    /** Feat name (English), used as the title key fallback. */
    featName: string;
    /** Numeric value to show next to the text (familiar Con modifier, temp HP...). */
    value?: number;
    /** Elements of the Gate (Elemental Apotheosis). */
    elements?: string[];
}

const REMINDER_FEATS: Array<{ id: KineticistReminderId; name: string }> = [
    { id: 'elementalFamiliar', name: 'Elemental Familiar (Kineticist)' },
    { id: 'kineticActivation', name: 'Kinetic Activation' },
    { id: 'furnaceForm', name: 'Furnace Form' },
    { id: 'alloyFleshAndSteel', name: 'Alloy Flesh and Steel' },
    { id: 'elementalApotheosis', name: 'Elemental Apotheosis' },
    { id: 'igniteTheSun', name: 'Ignite the Sun' },
    { id: 'rebirthInLivingStone', name: 'Rebirth in Living Stone' },
    { id: 'kineticPinnacle', name: 'Kinetic Pinnacle' },
];

/**
 * Kineticist feats whose effect depends on the table (targets, allies, spells, items, extra action)
 * and so cannot be computed on the sheet: shown as reminders in KineticistModal.
 * Feats stay in the list (builder invariant); only those available at the current level are returned.
 */
export function getKineticistReminders(character: Character): KineticistReminder[] {
    const level = character.level || 1;
    const all = getFeats();
    const owned = new Set<string>();
    for (const cf of getEffectiveFeats(character)) {
        const def = all.find(d => d.id === cf.featId || d.rawId === cf.featId);
        if (def) owned.add(def.name);
    }
    const halfLevel = Math.max(1, Math.floor(level / 2));
    const criticalBlasts: KineticistReminder[] = [];
    for (const opt of getClassChoiceFacts(character).rollOptions) {
        const m = opt.match(/^junction:(air|earth|fire|metal|water|wood):(critical|impulse|aura)$/);
        if (!m) continue;
        const prefix = m[2] === 'critical' ? 'criticalBlast' : m[2] === 'impulse' ? 'impulseJunction' : 'auraJunction';
        const id = (prefix + m[1][0].toUpperCase() + m[1].slice(1)) as KineticistReminderId;
        if (criticalBlasts.some(r => r.id === id)) continue;
        const reminder: KineticistReminder = { id, featName: 'Gate Junction', elements: [m[1]] };
        // Numbers: metal impulse / fire and water aura use half level (min 1), wood impulse = level temp HP, wood aura 1/2/3 temp HP
        if (['impulseJunctionMetal', 'auraJunctionFire', 'auraJunctionWater'].includes(id)) reminder.value = halfLevel;
        if (id === 'impulseJunctionWood') reminder.value = level;
        if (id === 'auraJunctionWood') reminder.value = level >= 15 ? 3 : level >= 10 ? 2 : 1;
        criticalBlasts.push(reminder);
    }
    const conMod = getAbilityModifier(character.abilityScores?.con ?? 10);
    const featReminders = REMINDER_FEATS.filter(r => owned.has(r.name)).map(r => {
        const reminder: KineticistReminder = { id: r.id, featName: r.name };
        if (r.id === 'elementalFamiliar') reminder.value = conMod;
        if (r.id === 'rebirthInLivingStone') reminder.value = level >= 20 ? 50 : 40;
        if (r.id === 'elementalApotheosis') reminder.elements = getKineticistElements(character);
        return reminder;
    });
    return [...criticalBlasts, ...featReminders];
}
