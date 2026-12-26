/**
 * Damage / healing numbers of the inventor class feats that deal area damage or heal, computed from the level
 * (Foundry inline @Damage formulas). Shown in the Inventor modal as a reference: the app tracks no targets or
 * squares, so the table plays the roll and the app only gives the dice. Unstable Function variants are listed apart.
 */
import type { Character } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { hasRevolutionaryInnovation } from './inventorInnovation';
import { getEffectiveFeats } from './featSlotUsage';

export interface DamagePart { dice: string; type: string }
export interface InventorActionDamage {
    /** English feat name (also the key for the Italian lookup) */
    feat: string;
    featIt?: string;
    /** Damage or healing of the normal use */
    normal: DamagePart[];
    /** Damage of the unstable use, when it differs */
    unstable?: DamagePart[];
    /** Area and save tokens, e.g. "line20|reflex" (translated in the UI) */
    area?: string;
    unstableArea?: string;
    /** Extra rules figures shown as a translated note */
    extra?: 'oilFire' | 'deepFreeze' | 'electrify' | 'negate' | 'geobukseon' | 'searing';
}

const part = (dice: string, type: string): DamagePart => ({ dice, type });

/** True when the character has the class feat at its level (stored as Foundry _id or slug). */
function owns(character: Character, name: string): boolean {
    const feat = getFeats().find(f => f.name === name);
    if (!feat) return false;
    // getEffectiveFeats (not getEffectiveFeats): the level check below is this function's own
    return getEffectiveFeats(character).some(f => f.level <= character.level && (f.featId === feat.id || f.featId === feat.rawId));
}

export function getInventorActionDamage(character: Character): InventorActionDamage[] {
    const L = Math.max(1, character.level || 1);
    const revolutionary = hasRevolutionaryInnovation(character);
    const out: InventorActionDamage[] = [];
    const add = (name: string, entry: Omit<InventorActionDamage, 'feat' | 'featIt'>) => {
        if (owns(character, name)) out.push({ feat: name, featIt: getFeats().find(f => f.name === name)?.nameIt, ...entry });
    };

    add('Searing Restoration', { normal: [part(`${Math.max(1, Math.ceil(L / 2))}d10`, 'healing')], extra: 'searing' });
    add('Oil Fire', { normal: [part(`${Math.floor(L / 2)}`, 'persistent fire')], extra: 'oilFire' });
    const megavolt = Math.max(3, Math.floor(L / 2));
    add('Megavolt', {
        normal: [part(`${megavolt}d4`, 'electricity')], area: 'line20|reflex',
        unstable: [part(`${megavolt}d12`, 'electricity')], unstableArea: 'line60|reflex',
    });
    add('Xidao Sea Mine Drop', { normal: [part(`${Math.ceil(L / 2)}d4`, 'bludgeoning'), part('1d4', 'piercing')], area: 'emanation5|reflex' });
    const roar = Math.max(2, Math.floor(L / 2) - 2);
    add('Guardian Lion Roar', { normal: [part(`${roar}d8`, 'sonic')], area: 'line20|fortitude', unstableArea: 'line60|fortitude' });
    add('Electrify Armor', {
        normal: [part(revolutionary ? '2d4' : '1d4', 'electricity')],
        unstable: [part(revolutionary ? '2d12' : '1d12', 'electricity')], extra: 'electrify',
    });
    add('Geobukseon Retaliation', { normal: [part('3d4', 'piercing'), part('2', 'persistent fire')], area: 'emanation5|reflex', extra: 'geobukseon' });
    const cac = Math.max(3, Math.floor(L / 2) - 3);
    add('Celestial Cacophony', {
        normal: [part(`${cac}d4`, 'fire'), part(`${cac}d4`, 'sonic')], area: 'cone15|fortitude',
        unstable: [part(`${cac}d8`, 'fire'), part(`${cac}d8`, 'sonic')], unstableArea: 'cone30|fortitude',
    });
    add('Deep Freeze', {
        normal: [part(`${L}`, 'cold')], area: 'target60|reflex',
        unstable: [part(`${2 * L}`, 'cold')], unstableArea: 'cone60|reflex', extra: 'deepFreeze',
    });
    add('Negate Damage', { normal: [part('15', 'reduction')], unstable: [part('50', 'reduction')], extra: 'negate' });
    return out;
}
