/**
 * Blood Magic dello Stregone (effetto che scatta quando lanci un incantesimo con la tua magia del sangue).
 * Gli effetti numerici a favore di chi lancia diventano modificatori opzionali sul tiro (il giocatore li spunta
 * quando il Blood Magic e' attivo, 1 round); il danno extra "per rango" e' offerto sul tiro di danno dell'incantesimo.
 * Effetti su bersaglio/alleato (malus al bersaglio, PF temporanei, occultamento) restano promemoria nel SorcererModal.
 * Elemental ha il proprio (getElementalFuryModifier). Testo ufficiale: classe "Bloodline: <nome>" in Foundry.
 * Quale effetto e' in uso (lignaggio, lignaggio secondario o un talento "blood magic effect") lo decide sorcererBloodMagicEffects.ts.
 */
import type { Character } from '@/types/character';
import type { OptionalRollModifier } from './situationalEffects';
import { getSecondaryExemplar } from './sorcererCrossblood';
import { ELEMENTAL_FURY_TYPE } from './sorcererPotency';
import { isLineageBloodMagicChosen, knownBloodlines, sorcererBloodline } from './sorcererBloodMagicEffects';

interface SelfBonus { selectors: string[]; bonus: number; label: string; labelIt?: string }

/** Atomo tradotto in `situational.situation.*` (en/it). */
const COND = 'sorcerer:blood-magic-active';

/** Bonus di stato che il Blood Magic da' a chi lancia (alternativo all'effetto sul bersaglio). */
const SELF_BONUSES: Record<string, SelfBonus[]> = {
    bloodline_aberrant: [{ selectors: ['will'], bonus: 2, label: 'Eerie Veil' }],
    bloodline_aesir: [{ selectors: ['reflex'], bonus: 2, label: 'Call the Storm' }],
    bloodline_angelic: [{ selectors: ['all-saves'], bonus: 1, label: 'Divine Aura' }],
    bloodline_demonic: [{ selectors: ['skill-intimidation'], bonus: 2, label: 'Corruption of Sin' }],
    bloodline_diabolic: [{ selectors: ['skill-deception'], bonus: 2, label: 'Tongue of Flame' }],
    bloodline_draconic: [{ selectors: ['ac'], bonus: 1, label: 'Scaly Hide' }],
    bloodline_elemental: [{ selectors: ['skill-intimidation'], bonus: 2, label: 'Elemental Fury', labelIt: 'Furia Elementale' }],
    bloodline_fey: [{ selectors: ['skill-performance'], bonus: 2, label: 'Cloak of Ribbons' }],
    bloodline_genie: [{ selectors: ['skill-deception'], bonus: 1, label: 'Genie Blood Magic' }],
    bloodline_imperial: [
        { selectors: ['ac'], bonus: 1, label: 'Imperious Defense (AC)', labelIt: 'Difesa Imperiosa (CA)' },
        { selectors: ['all-saves'], bonus: 1, label: 'Imperious Defense (saves)', labelIt: 'Difesa Imperiosa (TS)' },
    ],
    bloodline_nymph: [{ selectors: ['skill-diplomacy'], bonus: 1, label: 'Nymph Blood Magic' }],
    bloodline_psychopomp: [{ selectors: ['fortitude'], bonus: 2, label: 'Psychopomp Blood Magic' }],
    bloodline_shadow: [{ selectors: ['skill-stealth'], bonus: 1, label: 'Shadow Blood Magic' }],
    bloodline_wyrmblessed: [{ selectors: ['skill-intimidation'], bonus: 1, label: 'Wyrmblessed Blood Magic' }],
};

/** Danno extra pari al rango dell'incantesimo (tipo secondo il lignaggio). Elemental e' escluso (vedi sorcererPotency). */
const DAMAGE_TYPES: Record<string, string> = {
    bloodline_aesir: 'electricity',
    bloodline_diabolic: 'fire',
    bloodline_phoenix: 'fire',
    bloodline_psychopomp: 'void (vitality se non morto)',
    bloodline_undead: 'void',
};

/**
 * Modificatori opzionali sui tiri di chi lancia (TS, abilita', CA) quando il Blood Magic e' attivo.
 * Il Blood Magic e' un effetto solo: se la scelta e' un altro effetto (talento o altro lignaggio) quelli di questo lignaggio non si offrono.
 */
export function getBloodMagicSelfModifiers(character: Character): OptionalRollModifier[] {
    return knownBloodlines(character).filter(id => isLineageBloodMagicChosen(character, id)).flatMap(id => (SELF_BONUSES[id] || []).map(b => ({
        id: `class:blood-magic:${id}:${b.label}`,
        name: `Blood Magic — ${b.label}`,
        ...(b.labelIt && { nameIt: `Magia del Sangue — ${b.labelIt}` }),
        ...(id === 'bloodline_imperial' && { exclusiveGroup: 'class:blood-magic:imperial-defense' }),
        bonus: b.bonus,
        bonusType: 'status',
        selectors: b.selectors,
        conditions: [COND],
        source: 'Blood Magic',
        sourceIt: 'Magia del Sangue',
    })));
}

/** Danno extra del Blood Magic (1 per rango) sul tiro di danno dell'incantesimo: uno per lignaggio conosciuto. */
export function getBloodMagicDamageModifiers(character: Character, spellRank: number): OptionalRollModifier[] {
    if (!(spellRank >= 1)) return [];
    const out: OptionalRollModifier[] = [];
    const primary = sorcererBloodline(character);
    for (const id of knownBloodlines(character)) {
        if (!isLineageBloodMagicChosen(character, id)) continue;
        let type = DAMAGE_TYPES[id];
        if (id === 'bloodline_elemental') {
            // Il primario e' gia' offerto da getElementalFuryModifier; nel secondario il tipo segue l'influenza scelta con Crossblooded Evolution
            if (id === primary) continue;
            type = ELEMENTAL_FURY_TYPE[(getSecondaryExemplar(character) || '').toLowerCase()];
        }
        if (!type) continue;
        out.push({
            id: `class:blood-magic-damage:${id}`,
            name: `Blood Magic (${type})`,
            bonus: spellRank,
            bonusType: 'untyped',
            selectors: ['spell-damage'],
            conditions: [],
            source: 'Blood Magic',
            sourceIt: 'Magia del Sangue',
        });
    }
    return out;
}

/** Compatibilita': primo danno extra del Blood Magic, o null. */
export function getBloodMagicDamageModifier(character: Character, spellRank: number): OptionalRollModifier | null {
    return getBloodMagicDamageModifiers(character, spellRank)[0] ?? null;
}
