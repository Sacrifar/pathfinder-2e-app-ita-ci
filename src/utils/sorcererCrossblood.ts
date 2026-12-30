/**
 * Crossblooded Evolution (liv 8) e Greater Crossblooded Evolution (liv 18) dello Stregone.
 * - Crossblooded: secondo lignaggio scelto nel planner (ChoiceSet generico 'bloodline' del talento, salvato in choiceMap);
 *   se ha una scelta variabile (esemplare draconico, tipo di genio, influenza elementale) si sceglie in 'secondaryExemplar'.
 *   Se ne conosce il Blood Magic (modificatori opzionali in sorcererBloodMagic.ts).
 * - Greater Crossblooded: fino a 3 Doni del lignaggio secondario aggiunti al repertorio (choiceMap 'crossGift0..2'),
 *   lanciati con la tradizione del lignaggio primario (il repertorio e' gia' della tradizione primaria).
 * Funzioni pure; i valori stanno nelle scelte del talento, quindi cambiare/togliere il talento ripulisce tutto (builder-mode).
 */
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { SORCERER_BLOODLINE_SLUGS } from './sorcererBloodline';
import { getGiftSpellsForBloodline, getSorcererGiftSpells } from './sorcererBloodlineSpells';
import { getMaxSlotRank } from './spellRanks';
import { getEffectiveFeats } from './featSlotUsage';
import { getDragonbloodLineageTradition } from './bloodlineSkills';

export const CROSSBLOOD_GIFT_SLOTS = 3;
export const EXEMPLAR_BLOODLINES = ['draconic', 'genie', 'elemental'] as const;

export function exemplarValuesFor(bloodline: string): string[] {
    return bloodline === 'draconic' ? ['arcane', 'divine', 'occult', 'primal']
        : bloodline === 'elemental' ? ['air', 'earth', 'fire', 'metal', 'water', 'wood']
        : bloodline === 'genie' ? ['janni', 'jaathoom', 'ifrit', 'faydhaan', 'jabali'] : [];
}

function findFeat(character: Character, slug: string): { entry: NonNullable<Character['feats']>[number]; index: number } | undefined {
    const level = character.level || 1;
    const entry = getEffectiveFeats(character).find(f => (f.level ?? 1) <= level && getFeatById(f.featId)?.id === slug);
    // feats-grezzo: l'indice punta alla lista completa (le scelte del piano sono indicizzate su character.feats); la voce e' gia' filtrata da getEffectiveFeats
    const index = entry ? (character.feats || []).indexOf(entry) : -1;
    return entry && index >= 0 ? { entry, index } : undefined;
}

function isSorcerer(character: Character): boolean {
    const id = getClassIdByName('Sorcerer');
    return !!id && character.classId === id;
}

/** Slug del lignaggio secondario (Crossblooded Evolution), o undefined. */
export function getSecondaryBloodline(character: Character): string | undefined {
    // Stregone di classe, oppure d'archetipo (Sorcerer Dedication attiva: con Advanced Blood Potency si puo' prendere Crossblooded Evolution)
    const dedication = isSorcerer(character) ? undefined : findFeat(character, 'sorcerer-dedication');
    if (!isSorcerer(character) && !dedication) return undefined;
    const found = findFeat(character, 'crossblooded-evolution');
    if (!found) return undefined;
    const slug = bloodlineOfChoices(found.entry.choiceMap);
    // "Choose another bloodline": per l'archetipo, lo stesso lignaggio della Dedizione non vale (nessun secondo effetto)
    if (slug && dedication && bloodlineOfChoices(dedication.entry.choiceMap) === slug) return undefined;
    return slug;
}

/** Il lignaggio scelto da un ChoiceSet di talento (choiceMap `bloodline` o chiave `..._bloodline[_N]`), come slug valido. */
function bloodlineOfChoices(map: Record<string, string> | undefined): string | undefined {
    const raw = map?.bloodline ?? (map ? Object.entries(map).find(([k]) => /_bloodline(_\d+)?$/.test(k))?.[1] : undefined);
    const slug = typeof raw === 'string' ? raw.toLowerCase().replace(/^bloodline[_-]/, '') : undefined;
    return slug && (SORCERER_BLOODLINE_SLUGS as readonly string[]).includes(slug) ? slug : undefined;
}

/** Scelta variabile del lignaggio secondario (esemplare / tipo di genio / elemento), se richiesta e valida. */
export function getSecondaryExemplar(character: Character): string | undefined {
    const slug = getSecondaryBloodline(character);
    const found = findFeat(character, 'crossblooded-evolution');
    const v = found?.entry.choiceMap?.secondaryExemplar;
    if (!slug || !v || !exemplarValuesFor(slug).includes(v)) return undefined;
    // A Dragonblood lineage binds this draconic exemplar too: a forbidden one stays saved and counts as not chosen
    const lineage = slug === 'draconic' ? getDragonbloodLineageTradition(character) : undefined;
    return lineage && lineage !== v ? undefined : v;
}

/** Indice (in character.feats) di Crossblooded / Greater Crossblooded, per agganciare le scelte del planner. */
export function getCrossbloodFeatIndex(character: Character, which: 'crossblooded' | 'greater'): number {
    return findFeat(character, which === 'crossblooded' ? 'crossblooded-evolution' : 'greater-crossblooded-evolution')?.index ?? -1;
}

/** Doni del lignaggio secondario tra cui scegliere (rango 0 = trucchetto, escluso dal repertorio se rango piu' alto del livello). */
export function getCrossbloodGiftOptions(character: Character): Array<{ spellId: string; rank: number }> {
    const slug = getSecondaryBloodline(character);
    if (!slug) return [];
    return getGiftSpellsForBloodline(slug, getSecondaryExemplar(character), character.level || 1);
}

/** Doni scelti con Greater Crossblooded (id incantesimo, validi tra le opzioni, senza duplicati). */
export function getCrossbloodGiftPicks(character: Character): Array<{ spellId: string; rank: number }> {
    if (!isSorcerer(character)) return [];
    const found = findFeat(character, 'greater-crossblooded-evolution');
    if (!found || !getSecondaryBloodline(character)) return [];
    const options = getCrossbloodGiftOptions(character);
    const top = getMaxSlotRank(character);
    const out: Array<{ spellId: string; rank: number }> = [];
    for (let i = 0; i < CROSSBLOOD_GIFT_SLOTS; i++) {
        const id = found.entry.choiceMap?.[`crossGift${i}`];
        const opt = options.find(o => o.spellId === id);
        // Any slotted spell can be heightened, even without an additional effect at that rank.
        if (opt && !out.some(o => o.spellId === opt.spellId)) out.push({ ...opt, rank: opt.rank ? Math.max(top, opt.rank) : 0 });
    }
    return out;
}

/** Rebuild gift ranks without overwriting a player's own placement of the same spell. */
export function sorcererGiftRanks(character: Character): Map<string, number[]> {
    const ranks = new Map<string, number[]>();
    if (!isSorcerer(character) || character.spellcasting?.archetypeCasting) return ranks;
    for (const { spellId, rank } of [...getSorcererGiftSpells(character), ...getCrossbloodGiftPicks(character)]) {
        if (rank > 0) ranks.set(spellId, [...(ranks.get(spellId) ?? []), rank]);
    }
    return ranks;
}
