/**
 * «Your class DC or spell DC, whichever is higher» (Dragonet Breath, Celestial Armaments).
 */
import type { Character } from '../types/character';
import { classes } from '../data';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { calculateClassDCWithConditions, normalizeKeyAbilityOptions } from './classProficiency';
import { classViews } from './classFeatureOf';
import { getSpellcastingStats } from './spellStats';
import { getSpellSources } from './spellSources';

/** Senza incantesimi vale la CD di classe. Con la Classe Doppia contano le CD di tutte e due le classi, ciascuna sulla vista della sua classe (classFeatureOf.ts). */
export function getHigherClassOrSpellDC(character: Character): number {
    const classDcs: number[] = [];
    const spellDcs: number[] = [];
    for (const view of classViews(character)) {
        const keyOptions = normalizeKeyAbilityOptions(classes.find(c => c.id === view.classId)?.keyAbility);
        classDcs.push(calculateClassDCWithConditions(view, keyOptions)?.value ?? 0);
        // Un non incantatore ha comunque un blocco `spellcasting` vuoto: conta solo se la classe lancia o se c'è una voce di dedica
        if (view.spellcasting && view.classId && isSpellcasterClass(view.classId)) spellDcs.push(getSpellcastingStats(view).spellDC);
    }
    const classDc = Math.max(...classDcs);
    const sc = character.spellcasting;
    for (const entry of [sc?.archetypeEntry, ...(sc?.archetypeEntries ?? [])]) {
        if (entry) spellDcs.push(getSpellcastingStats(character, { kind: 'archetype', entry }).spellDC);
    }
    // Le altre fonti che la scheda mostra (devozione, talenti focus, innati, apparizioni): la stessa lista e la stessa funzione delle intestazioni di
    // FocusSpellsTab / InnateSpellsTab (spellPanelStats), così «your spell DC» è la più alta tra tutte le CD degli incantesimi visibili
    // (anche la fonte di classe dei non incantatori puri: la Riserva di Focalizzazione del Campione, Lay on Hands, Car)
    for (const source of getSpellSources(character)) {
        spellDcs.push(getSpellcastingStats(character, { kind: 'source', source }).spellDC);
    }
    return Math.max(classDc, ...spellDcs);
}
