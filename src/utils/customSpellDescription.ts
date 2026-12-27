/** Generator of the custom spell description (kept apart from customSpells.ts: spellText pulls in the data loader) */

import type { CustomSpell } from '../types/customSpells';
import { customSpellCastTime } from './customSpells';
import { localizeCastTime, localizeSpellArea, localizeSpellDuration, localizeSpellRange, localizeSpellSave } from './spellText';

import { DAMAGE_TYPE_IT_MAP, damageIt, getDamageType } from '../data/damageTypes';

const DAMAGE_TYPES_IT = DAMAGE_TYPE_IT_MAP;

/** Builds the description from the fields (the "Generate description" button), in English or Italian */
export function generateCustomSpellDescription(spell: Omit<CustomSpell, 'id' | 'description'>, language: 'en' | 'it'): string {
    const it = language === 'it';
    const parts: string[] = [];
    const head: string[] = [];
    const rawCast = customSpellCastTime(spell.action);
    // "1" / "2" / "3" are action counts: a bare "Cast: 2" says nothing
    const cast = /^[123]$/.test(rawCast)
        ? (it ? `${rawCast} ${rawCast === '1' ? 'azione' : 'azioni'}` : `${rawCast} ${rawCast === '1' ? 'action' : 'actions'}`)
        : localizeCastTime(rawCast, language);
    if (cast) head.push(`${it ? 'Lancio' : 'Cast'}: ${cast}`);
    if (spell.range) head.push(`${it ? 'Raggio' : 'Range'}: ${localizeSpellRange(spell.range, language)}`);
    if (spell.area) head.push(`${it ? 'Area' : 'Area'}: ${localizeSpellArea(spell.area, language)}`);
    if (spell.target) head.push(`${it ? 'Bersagli' : 'Targets'}: ${spell.target}`);
    if (spell.save) head.push(`${it ? 'Tiro salvezza' : 'Saving Throw'}: ${localizeSpellSave(spell.save, language)}`);
    if (spell.duration) head.push(`${it ? 'Durata' : 'Duration'}: ${localizeSpellDuration(spell.duration, language)}`);
    if (head.length) parts.push(head.join('; '));
    if (spell.damage) {
        const type = it ? (DAMAGE_TYPES_IT[spell.damage.type] ?? spell.damage.type) : spell.damage.type;
        const save = spell.save ? (it ? ` (${localizeSpellSave(spell.save, language)})` : ` (${spell.save})`) : '';
        // Italian: the one form of `damageIt` («2d6 danni mentali», «1 danno da fuoco»); a type the table does not know keeps «danni da <type>»
        const damageSentence = getDamageType(spell.damage.type) ? damageIt(spell.damage.formula, spell.damage.type.toLowerCase()) : `${spell.damage.formula} danni da ${type}`;
        parts.push(it ? `Infligge ${damageSentence}${save}.` : `Deals ${spell.damage.formula} ${type} damage${save}.`);
        if (spell.damage.heightenPerRank) {
            const n = spell.damage.heightenInterval ?? 1;
            parts.push(it
                ? `Potenziato (${n === 1 ? '+1' : `+${n}`}): il danno aumenta di ${spell.damage.heightenPerRank}.`
                : `Heightened (${n === 1 ? '+1' : `+${n}`}): the damage increases by ${spell.damage.heightenPerRank}.`);
        }
    }
    return parts.join('\n\n');
}
