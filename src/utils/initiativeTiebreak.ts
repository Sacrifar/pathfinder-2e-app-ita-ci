/**
 * Priorità nei pareggi d'iniziativa (Foundry `system.initiative.tiebreakPriority` = 0): Elven Instincts, Ambush Awareness e Chronoskimmer
 * Dedication dicono "se il tuo risultato d'iniziativa è pari a quello di un avversario, agisci per primo". Il valore viaggia nel documento
 * pubblico del membro della sessione (`tiebreakFirst`) e lo ordina `sortInitiative` (services/gmSessionLogic.ts).
 * Modulo foglia: nessun import dai servizi, cosi' lo possono usare sia la pubblicazione della scheda sia i test.
 */
import type { Character } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';

/** Slug dei talenti che fanno agire per primi nei pareggi d'iniziativa contro un avversario */
export const INITIATIVE_TIEBREAK_FEAT_SLUGS = ['elven-instincts', 'ambush-awareness', 'chronoskimmer-dedication'] as const;

/** Il personaggio vince i pareggi d'iniziativa contro gli avversari? (talento in effetto al livello attuale; slug e _id Foundry) */
export function hasInitiativeTiebreak(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules' | 'equipment'>>): boolean {
    return getEffectiveFeats(character).some(owned => {
        if (owned.level > (character.level || 1)) return false;
        const slug = getFeatById(owned.featId)?.id;
        if (slug === "pilgrim's-token") return hasPilgrimsTokenOrSymbol(character.equipment);
        return !!slug && (INITIATIVE_TIEBREAK_FEAT_SLUGS as readonly string[]).includes(slug);
    });
}

/**
 * Pilgrim's Token (skill feat): the priority holds while the character has the token (`has-pilgrims-token`, `requiresEquipped: false`: it only has to be owned)
 * or a religious symbol (`has-religious-symbol`). Read from the inventory by name, in English or in the translated name.
 */
export function hasPilgrimsTokenOrSymbol(equipment: ReadonlyArray<{ name?: string }> | undefined): boolean {
    return (equipment ?? []).some(e => /^(?:pilgrim'?s token|religious symbol)/i.test((e.name ?? '').trim()));
}
