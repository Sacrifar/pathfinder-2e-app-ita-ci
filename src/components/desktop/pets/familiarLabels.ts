/** Etichette dei valori che compaiono nelle scelte e nelle righe delle abilità del famiglio */
import { getDamageType, OTHER_DAMAGE_TYPE_IT } from '../../../data/damageTypes';
import { skills } from '../../../data/skills';
import type { FamiliarChoice, FamiliarResistance } from '../../../utils/familiarEffects';

type Translate = (key: string) => string;
type Language = 'en' | 'it';

function damageLabel(slug: string, language: Language): string {
    return language === 'it' ? getDamageType(slug)?.it ?? OTHER_DAMAGE_TYPE_IT[slug] ?? slug : slug;
}

export function familiarSkillLabel(id: string, language: Language): string {
    const skill = skills.find(s => s.id === id);
    return skill ? (language === 'it' ? skill.nameIt : skill.name) : id;
}

export function familiarChoiceLabel(kind: FamiliarChoice['kind'], value: string, language: Language, t: Translate): string {
    switch (kind) {
        case 'skill': return familiarSkillLabel(value, language);
        case 'damage': return damageLabel(value, language);
        case 'speed': return t(`pets.familiar.speed.${value}`);
        case 'element': return t(`pets.familiar.element.${value}`);
        case 'save': return t(`pets.${value}`);
    }
}

export function familiarImmunityLabel(slug: string, language: Language, t: Translate): string {
    if (slug === 'paralyzed' || slug === 'sleep') return t(`pets.familiar.immunity.${slug}`);
    if (slug === 'air' || slug === 'earth' || slug === 'fire' || slug === 'metal' || slug === 'water' || slug === 'wood') return t(`pets.familiar.element.${slug}`);
    return damageLabel(slug, language);
}

export function familiarResistanceLabel(resistance: FamiliarResistance, language: Language, t: Translate): string {
    const label = `${damageLabel(resistance.type, language)} ${resistance.value}`;
    return resistance.qualifier ? `${label} (${t(`pets.familiar.resistance.${resistance.qualifier}`)})` : label;
}
