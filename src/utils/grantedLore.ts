import { getFeatById } from '../data/pf2e-loader';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';

/**
 * Lore fixed by the feat that granted an Additional Lore bonus feat ("You gain the Additional Lore skill feat for
 * Politics Lore": Eagle Knight, Draconic Acolyte, Golden Legionnaire, Twilight Talon...). Stored the way the Additional
 * Lore choice is ("Politics", no "Lore" suffix). Undefined when the granting feat leaves the Lore to the player.
 */
export function fixedGrantedLore(grantedBy: string | undefined): string | undefined {
    if (!grantedBy) return undefined;
    const parent = getFeatById(grantedBy);
    const step = getFeatSkillGrantByName(parent?.name)?.steps.find(s => s.granted && s.skill);
    return step?.skill?.replace(/\s+Lore$/i, '');
}
