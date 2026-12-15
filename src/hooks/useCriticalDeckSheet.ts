/** The open sheet lends its deck of critical cards to the dice window while the table option is on (utils/criticalDeckHost.ts) */
import { useEffect, type MutableRefObject } from 'react';
import type { Character } from '../types/character';
import { setCriticalDeckHost } from '../utils/criticalDeckHost';
import { loadCriticalDeckIt } from '../utils/criticalDeck';
import { classes } from '../data';
import { getClassDC } from '../utils/sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../utils/conditionModifiers';

/** The class DC the sheet shows for the character's own class (the first entry of getClassDC; none without a class) */
function ownClassDc(character: Character | null): number | undefined {
    const cls = character ? classes.find(c => c.id === character.classId) : undefined;
    if (!character || !cls) return undefined;
    return getClassDC(character, cls, calculateConditionPenalties(getEffectiveConditions(character)))[0]?.value;
}

export function useCriticalDeckSheet(
    character: Character | null,
    characterRef: MutableRefObject<Character | null>,
    onCharacterUpdate: (character: Character) => void,
): void {
    const id = character?.id;
    const enabled = !!character?.variantRules?.criticalDeck;
    // «Deadly Variant»: a change registers the host again, so an open dice window sees it at once
    const deadly = !!character?.variantRules?.criticalDeckDeadly;
    useEffect(() => {
        if (!id || !enabled) return;
        // The Italian cards are not in the offline precache (`*.it-*.js`, cached on first use): fetched as soon as the option is on, so that
        // the first card drawn at a table without network is there. A failure is dealt with when a card is shown.
        loadCriticalDeckIt().catch(error => console.warn('Critical deck translation not loaded yet', error));
        return setCriticalDeckHost({
            characterId: id,
            deadly,
            // read when a card is shown: the DC of the effects of a critical hit card (card «The Rules»: a PC's class DC)
            attackerDc: () => ownClassDc(characterRef.current),
            read: () => characterRef.current?.criticalDeck,
            write: deck => {
                const latest = characterRef.current;
                if (!latest || latest.id !== id) return;
                const next: Character = { ...latest, criticalDeck: deck, updatedAt: new Date().toISOString() };
                // two draws before the next render: the second one reads the first
                characterRef.current = next;
                onCharacterUpdate(next);
            },
        });
    }, [id, enabled, deadly, characterRef, onCharacterUpdate]);
}
