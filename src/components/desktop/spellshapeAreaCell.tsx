import React from 'react';
import type { Character } from '../../types/character';
import { localizeSpellArea } from '../../utils/spellText';
import { getActiveSpellshape, spellshapeArea } from '../../utils/spellshapeEffects';
import { getCastSpellshape, type SpellshapeOrigin } from '../../utils/spellshapeBar';
import { spellAreaWithRules } from '../../utils/spellAreaRules';
import { getSpellVariantArea } from '../../utils/spellVariants';
import { widenedArea } from '../../utils/wands';

/**
 * The area of a spell as the Area column / the detail show it: changed by the spellshape the spell was last cast with (Widen Spell, Spiritual Expansion Spell,
 * Growth Spell: spellshapeEffects.ts, lot 4 of sf2-spellshape) and by the area rules a toggle of the situational panel switches on (Overwhelming Harm, Folding Drums:
 * spellAreaRules.ts, lotto H3), with a «↑» and a title that names the source and the area it grew from. Unchanged (or no area): the plain localized area, «—» when empty.
 * `actions`: the actions chosen in the row of Heal / Harm (the 3-action version has a 30-foot emanation the data does not carry); `undefined` where the row is not known (the detail).
 */
export function renderShapedArea(
    character: Character,
    spell: { name: string; area?: string | null; duration?: string | null; sustained?: boolean; rank?: number; traits?: string[] },
    language: string,
    t: (key: string) => string,
    /** the row the spell comes from (the chip is bound to name + origin); `any` in the detail, which does not know which row opened it */
    origin: SpellshapeOrigin | 'any' = 'class',
    actions?: number,
    /** The spell is cast from a Wand of Widening (name of the wand): its area grows by the wand (utils/wands.ts, lotto H8) */
    wideningWand?: string,
): React.ReactNode {
    const baseArea = spell.area || getSpellVariantArea(spell, actions);
    const base = baseArea ? { ...spell, area: baseArea } : spell;
    const shapedByBar = spellshapeArea(character, base, { origin });
    const ruled = spellAreaWithRules(character, { ...base, area: shapedByBar }, { actions });
    const widened = wideningWand ? widenedArea(ruled.area) : ruled.area;
    const shaped = widened;
    const sources = widened !== ruled.area && wideningWand ? [...ruled.sources, wideningWand] : ruled.sources;
    const plain = localizeSpellArea(baseArea, language);
    // La cella della riga va a capo (desktop.css «Colonna Area»); l'area intera sta comunque nel title (con la forma di incantesimo il title dice anche da dove viene)
    if (!shaped || shaped === baseArea) return plain ? <span data-testid="spell-area-plain" title={plain}>{plain}</span> : '—';
    const slug = getActiveSpellshape(character, spell, { origin });
    const cast = getCastSpellshape(character);
    const barName = cast && cast.id === slug ? (language === 'it' ? cast.nameIt : cast.name) : '';
    const name = [barName, ...sources].filter(Boolean).join(', ');
    return (
        <span data-testid="spellshape-area" title={`${name ? `${name}: ` : ''}${localizeSpellArea(shaped, language)} (${t('spells.shape.areaFrom')} ${plain})`}>
            {localizeSpellArea(shaped, language)} ↑
        </span>
    );
}
