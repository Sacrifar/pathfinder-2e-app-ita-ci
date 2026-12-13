import { skills } from '../data/skills';
import { traitNameIt } from './traitLabel';

const titleCase = (slug: string) => slug.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

/**
 * Text of one option of a «daily pick» or «choice of the moment» menu (situational panel) that has no label of its own:
 * a damage type, a skill (`skillName` of the panel, Lores included), the `situational.pickOption.*` entry, a trait, else the prettified slug.
 */
export function dailyPickOptionLabel(option: string, language: string, t: (key: string) => string, skillName?: (slug: string) => string | undefined): string {
    const damageKey = `damage.${option.toLowerCase()}`;
    const damage = t(damageKey);
    if (damage !== damageKey) return damage;
    const own = skillName ? skillName(option) : skills.find(s => s.id === option)?.[language === 'it' ? 'nameIt' : 'name'];
    if (own !== undefined) return own;
    const key = `situational.pickOption.${option}`;
    const picked = t(key);
    // A value that is a trait (Oath of the Defender: aberration / dragon / fiend / undead) shows the trait's Italian name
    return picked !== key ? picked : (language === 'it' && traitNameIt(option)) || titleCase(option);
}
