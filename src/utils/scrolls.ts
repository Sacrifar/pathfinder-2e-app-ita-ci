/**
 * Pergamene (lotto I3). GM Core, «Scrolls»: «A scroll contains a single spell that you can cast without having to expend a spell slot ... The exceptions are cantrips, focus spells, and rituals ...
 * The spell on a scroll can be cast only once, and the scroll is destroyed as part of the casting. The spell on the scroll is cast at a particular spell rank, as determined by the scroll.»
 * «The spell must appear on your spell list»: promemoria nel testo, come per le bacchette. Nei dati le pergamene sono generiche («Scroll of 3rd-rank Spell»): l'incantesimo si sceglie sull'oggetto
 * (`EquippedItem.scroll.spellId`), con le stesse ammissioni della Magic Wand.
 */
import { wandSpellOptions, type WandSpellOption } from './wands';

export interface ScrollInfo { rank: number }

const SCROLL_NAME_RE = /^Scroll of (\d+)(?:st|nd|rd|th)-rank Spell$/i;

/** Il rango della pergamena generica dal nome dell'oggetto; `undefined` per ogni altro oggetto */
export function scrollInfo(itemName: string | undefined): ScrollInfo | undefined {
    const m = SCROLL_NAME_RE.exec((itemName ?? '').trim());
    return m ? { rank: parseInt(m[1], 10) } : undefined;
}

/** Gli incantesimi che la pergamena può contenere: non trucchetti, incantesimi di focalizzazione o rituali; rango base non oltre quello della pergamena */
export function scrollSpellOptions(info: ScrollInfo): WandSpellOption[] {
    return wandSpellOptions({ kind: 'magic', rank: info.rank });
}
