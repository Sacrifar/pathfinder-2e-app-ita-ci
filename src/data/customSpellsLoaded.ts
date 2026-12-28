/** Custom Pack spells converted to LoadedSpell, so getSpells() and every picker / spell list see them like game spells */

import type { LoadedSpell } from './pf2e-loader';
import type { CustomSpell } from '../types/customSpells';
import { CUSTOM_SPELL_TRADITIONS } from '../types/customSpells';
import { getCustomSpells } from '../utils/customPack';
import { customSpellCastTime, customSpellDamageString } from '../utils/customSpells';

export const CUSTOM_SPELL_SOURCE = 'Custom Pack';

const paragraphs = (text: string) => (text.trim() && !/<[a-z][\s\S]*>/i.test(text) ? `<p>${text.trim().replace(/\n+/g, '</p><p>')}</p>` : text);
const plain = (text: string) => text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export function customSpellToLoaded(def: CustomSpell): LoadedSpell {
    const traditions = def.lists.filter(l => (CUSTOM_SPELL_TRADITIONS as readonly string[]).includes(l));
    const traits = [...def.traits];
    if (def.level === 0 && !traits.includes('cantrip')) traits.push('cantrip');
    if (def.lists.includes('focus') && !traits.includes('focus')) traits.push('focus');
    const damage = customSpellDamageString(def.damage);
    const per = def.damage?.heightenPerRank;
    return {
        id: def.id,
        name: def.name,
        ...(def.nameIt ? { nameIt: def.nameIt } : {}),
        rank: def.level,
        traditions,
        traits,
        rarity: 'common',
        castTime: customSpellCastTime(def.action),
        range: def.range,
        area: def.area || null,
        duration: def.duration,
        damage,
        save: def.save || null,
        description: plain(def.description),
        rawDescription: paragraphs(def.description),
        ...(def.descriptionIt ? { descriptionIt: plain(def.descriptionIt), rawDescriptionIt: paragraphs(def.descriptionIt) } : {}),
        source: def.source || CUSTOM_SPELL_SOURCE,
        ...(damage && per
            ? { heightening: { type: 'interval' as const, interval: def.damage?.heightenInterval ?? 1, damage: { '0': per } } }
            : {}),
    };
}

let cache: { source: unknown; list: LoadedSpell[] } | null = null;

/** Converted custom spells; the same array while the pack's spell list is unchanged */
export function getCustomLoadedSpells(): LoadedSpell[] {
    const defs = getCustomSpells();
    if (cache && cache.source === defs) return cache.list;
    cache = { source: defs, list: defs.map(customSpellToLoaded) };
    return cache.list;
}
