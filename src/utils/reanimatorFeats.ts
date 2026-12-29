/**
 * Archetipo Rianimatore (Book of the Dead pp. 34-35, non ripubblicato nel remaster): talenti posseduti e firma di Evoca Non Morto.
 * L'«animate dead» del manuale nel remaster si chiama Summon Undead (i dati usano gia' quel nome).
 *
 * «If you're a spontaneous spellcaster with Summon Undead in your repertoire, it becomes a signature spell in addition to your usual
 * signature spells.» La firma non si scrive in `signatureSpells`: si deduce, cosi' non occupa posti e sparisce se si toglie il talento
 * o si scende di livello.
 *
 * Modulo foglia (importato da spellHeightening): niente import di altre regole degli incantesimi.
 */
import type { ArchetypeSpellcastingEntry, Character } from '../types/character';
import { getSpellById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';

export const REANIMATOR_DEDICATION_FEAT = { slug: 'reanimator-dedication', rawId: '5Cm2TYHzoO2DbQNM' } as const;
export const MACABRE_VIRTUOSO_FEAT = { slug: 'macabre-virtuoso', rawId: 'reoylyGMDPl7H6L5' } as const;
export const BONDS_OF_DEATH_FEAT = { slug: 'bonds-of-death', rawId: '8cq6NO087Te3P9yw' } as const;

export const REANIMATOR_SUMMON_SPELL = 'Summon Undead';

type FeatCharacter = Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>;

export function hasReanimatorFeat(character: FeatCharacter, ids: { slug: string; rawId: string }): boolean {
    return getEffectiveFeats(character).some(f => f.featId === ids.slug || f.featId === ids.rawId);
}

export function isSummonUndeadSpell(spellId: string): boolean {
    return getSpellById(spellId)?.name === REANIMATOR_SUMMON_SPELL;
}

/** L'incantesimo e' la firma in piu' del Rianimatore (blocco principale, spontaneo, nel repertorio e non solo da un oggetto). */
export function isReanimatorSignature(character: Character, spellId: string): boolean {
    const casting = character.spellcasting;
    if (casting?.spellcastingType !== 'spontaneous' || !casting.knownSpells?.includes(spellId)) return false;
    if (casting.itemGrantedSpells?.includes(spellId)) return false;
    return isSummonUndeadSpell(spellId) && hasReanimatorFeat(character, REANIMATOR_DEDICATION_FEAT);
}

/** La stessa firma per un repertorio spontaneo di archetipo tenuto a parte (secondo blocco di incantesimi). */
export function isReanimatorArchetypeSignature(character: Character, entry: ArchetypeSpellcastingEntry, spellId: string): boolean {
    if (entry.spellcastingType !== 'spontaneous' || !entry.knownSpells?.includes(spellId)) return false;
    return isSummonUndeadSpell(spellId) && hasReanimatorFeat(character, REANIMATOR_DEDICATION_FEAT);
}

/** Incantesimi distintivi che contano per il limite: la firma del Rianimatore e' in piu', anche se il giocatore l'aveva gia' spuntata. */
export function getCountedSignatureSpells(character: Character): string[] {
    return (character.spellcasting?.signatureSpells ?? []).filter(id => !isReanimatorSignature(character, id));
}
