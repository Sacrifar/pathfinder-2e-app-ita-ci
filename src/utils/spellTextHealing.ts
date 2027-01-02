/**
 * Cure scritte nel testo degli incantesimi. Modulo senza dipendenze: lo usa il loader (`healingOnly`) e chi costruisce il tiro.
 */

/** Vero se ogni parte di ogni `@Damage[...]` della descrizione è di tipo `healing` (e ce n'è almeno una). */
export function descriptionRollsOnlyHealing(description: string): boolean {
    const tags = [...description.matchAll(/@Damage\[((?:[^[\]]|\[(?:[^[\]]|\[[^\]]*\])*\])+)\]/g)];
    return tags.length > 0 && tags.every(tag => {
        // Le parti di un tag sono separate da virgole di primo livello (non quelle dei tipi o delle formule)
        let depth = 0;
        const parts = [''];
        for (const ch of tag[1].split('|')[0]) {
            if (ch === '[' || ch === '(') depth++;
            else if (ch === ']' || ch === ')') depth--;
            if (ch === ',' && depth === 0) parts.push('');
            else parts[parts.length - 1] += ch;
        }
        return parts.every(part => /\[[^[\]]*\bhealing\b[^[\]]*\]\s*$/.test(part.trim()));
    });
}

/**
 * Cure alternative, una per uso, a dadi decrescenti. Vital Beacon: «It restores (rank)d10 Hit Points to the first creature,
 * (rank)d8 to the second, (rank)d6 to the third, and (rank)d4 to the fourth, after which the spell ends»; «Heightened (+1) The beacon
 * restores one additional die of Hit Points each time it heals». Mai sommate: il giocatore tira quella dell'uso in corso.
 */
const SPELL_HEALING_STEPS: Readonly<Record<string, { dice: readonly number[]; type: string; noteKey?: string }>> = {
    // `noteKey`: the note under the buttons says what holds for THIS spell («the spell ends after the fourth»), never for the table in general
    'Vital Beacon': { dice: [10, 8, 6, 4], type: 'vitality', noteKey: 'spell.healingStepsNote' },
};

/** La nota sotto i pulsanti delle cure alternative di quell'incantesimo (chiave del dizionario), se ne ha una. */
export function getSpellHealingStepsNoteKey(spellName: string): string | undefined {
    return SPELL_HEALING_STEPS[spellName]?.noteKey;
}

/** Le formule delle cure alternative al rango del lancio, nell'ordine d'uso; `undefined` per gli altri incantesimi. */
export function getSpellHealingSteps(spellName: string, castRank: number): string[] | undefined {
    const steps = SPELL_HEALING_STEPS[spellName];
    return steps?.dice.map(die => `${castRank}d${die} ${steps.type}`);
}
