/**
 * Il bonus di oggetto alla CA che conta: fra bonus dello stesso tipo vale il più alto, e quello dell'armatura indossata (CA propria più
 * runa di potenza, o potenziamento ABP) è uno di loro.
 *
 * Fanno eccezione le armature naturali (Posizione della Montagna, Pelle Animale, le Scaglie): il loro testo le dice cumulative con le
 * rune di potenza, con Armatura Mistica e con i bracciali dell'armatura («cumulative with armor potency runes on your explorer's clothing,
 * mage armor, and bracers of armor»). Con nient'altro: un mutageno o un altro effetto si confronta con la somma.
 */
import type { Buff } from '../types/character';

/** Le armature naturali che arrivano come buff di un talento; Posizione della Montagna e Pelle Animale le passa getAC */
const NATURAL_ARMOR_SLUGS: ReadonlySet<string> = new Set(['scales-of-steel', 'scaly-hide', 'scales-of-the-dragon']);

/** Armatura Mistica (la voce preimpostata di «+Bonus», l'unica con fonte `Spell`) e Bracciali di Forza: si sommano a un'armatura naturale */
function addsToNaturalArmor(buff: Buff): boolean {
    return buff.slug === 'bands-of-force' || buff.source === 'Spell';
}

export interface ArmorItemSources {
    /** CA propria dell'armatura indossata */
    armor: number;
    /** Runa di potenza o potenziamento ABP */
    potency: number;
    /** La più alta armatura naturale che non arriva come buff (postura, Pelle Animale) */
    natural: number;
}

export function acItemBonus({ armor, potency, natural }: ArmorItemSources, itemBuffs: Buff[]): number {
    const best = (list: Buff[], floor = 0) => Math.max(floor, ...list.map(b => b.bonus));
    const isNatural = (b: Buff) => NATURAL_ARMOR_SLUGS.has(b.slug ?? '');
    const skin = best(itemBuffs.filter(isNatural), natural);
    const others = itemBuffs.filter(b => !isNatural(b));
    const onSkin = best(others.filter(addsToNaturalArmor), potency);
    return Math.max(armor + potency, best(others), skin > 0 ? skin + onSkin : 0);
}
