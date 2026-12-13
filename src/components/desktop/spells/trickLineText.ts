import { skills } from '../../../data/skills';
import { formatModifier } from './spellFormat';

/** «Ingannare un Oggetto Magico: Arcano +9 contro CD 18»: la prova scritta accanto all'incantesimo (bastone, bacchetta, pergamena) */
export function trickLineText(t: (key: string) => string, language: string, trick: { skillName: string; modifier: number; dc: number }): string {
    const skill = language === 'it' ? skills.find(s => s.id === trick.skillName.toLowerCase())?.nameIt ?? trick.skillName : trick.skillName;
    return t('staff.trickLine').replace('{skill}', skill).replace('{mod}', formatModifier(trick.modifier)).replace('{dc}', String(trick.dc));
}
