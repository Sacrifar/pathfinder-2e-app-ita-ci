import { getFeatById } from '../data/pf2e-loader';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';
import { normalizeLoreName } from './loreNames';

/** The Lores the GrantItem rules of a feat fix on the Additional Lore copies it gives (Hellbreaker: Devil and Hellknight) */
function presetGrantedLores(grantedBy: string | undefined): string[] {
    const fixed = fixedGrantedLore(grantedBy);
    if (fixed) return [fixed];
    const rules = (grantedBy ? getFeatById(grantedBy)?.rules : undefined) as Array<{ key?: string; preselectChoices?: { lore?: string } }> | undefined;
    return (rules ?? []).flatMap(r => (r.key === 'GrantItem' && r.preselectChoices?.lore ? [r.preselectChoices.lore] : []));
}

/** The pick the copy holds is one its source fixes (Hellbreaker: Devil and Hellknight): the player cannot rewrite it */
export function isPresetGrantedLore(grantedBy: string | undefined, lore: string | undefined): boolean {
    const key = (value: string) => normalizeLoreName(value).toLowerCase();
    return !!lore && presetGrantedLores(grantedBy).some(preset => key(preset) === key(lore));
}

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
