/**
 * Spunte facoltative che danno un bonus di COMPETENZA a un'abilita' (Ombre al Chiaro di Luna: il livello a chi non e' addestrato). Di bonus di competenza
 * ne vale uno solo: la spunta porta nel tiro la sola parte che supera quello gia' nel totale della scheda (grado, Abilita' Eclettica, effetti attivi,
 * Improvvisazione da Non Addestrato: gli stessi di `calculateSkills`), e sparisce se non supera nulla. Con la competenza senza livello il livello non si da'.
 */
import type { Character } from '../types/character';
import { foundrySlug } from './foundrySlug';
import { getSheetLoreSkills } from './sheetSkillDefinitions';
import { skillProficiency } from './skillProficiency';
import type { OptionalRollModifier } from './situationalEffects';
import { localizeSourceName } from './sourceNameLabel';

const LORE_SELECTOR = 'lore-skill-check';

/** Il bonus di competenza sulla scheda dell'abilita' con questo slug; senza slug, di un'abilita' non addestrata che la scheda non elenca */
function sheetProficiencyBonus(character: Character, slug = ''): number {
    const skill = character.skills.find(s => foundrySlug(s.name) === slug);
    const { bonus, improvisation } = skillProficiency(character, skill?.proficiency ?? 'untrained', skill?.name.toLowerCase() ?? slug, slug);
    return improvisation?.bonus ?? bonus;
}

/** Tales of the Road vale per ogni Sapienza non addestrata: toglie cio' che la scheda da' gia' a tutte, e lascia fuori quelle che hanno gia' almeno il suo bonus */
function fitLoreTick(character: Character, tick: OptionalRollModifier): OptionalRollModifier {
    const covered = getSheetLoreSkills(character).filter(lore => sheetProficiencyBonus(character, foundrySlug(lore.name)) >= tick.bonus)
        // Il selettore con cui si tira l'abilita' (CombatColumn, MobileCharacterSheet) tiene l'apostrofo
        .map(lore => `skill-${lore.name.toLowerCase().replace(/\s+/g, '-')}`);
    return {
        ...tick, bonus: tick.bonus - sheetProficiencyBonus(character),
        ...(covered.length ? { excludeSelectors: [...(tick.excludeSelectors ?? []), ...covered] } : {}),
    };
}

export function fitProficiencyTicks(character: Character, ticks: OptionalRollModifier[]): OptionalRollModifier[] {
    return ticks.flatMap(tick => {
        if (tick.bonusType !== 'proficiency') return [tick];
        const isLoreTick = tick.selectors.every(s => s === LORE_SELECTOR);
        if (!isLoreTick && !tick.selectors.every(s => s.startsWith('skill-'))) return [tick];
        if (character.variantRules?.proficiencyWithoutLevel) return [];
        const fitted = isLoreTick ? fitLoreTick(character, tick)
            : { ...tick, bonus: tick.bonus - Math.min(...tick.selectors.map(s => sheetProficiencyBonus(character, s.slice('skill-'.length)))) };
        if (fitted.bonus <= 0) return [];
        // Accanto alla spunta di circostanza della stessa fonte le etichette sarebbero uguali
        if (!ticks.some(o => o !== tick && o.source === tick.source)) return [fitted];
        const source = `${tick.source} (proficiency)`, sourceIt = `${tick.sourceIt ?? localizeSourceName(tick.source, 'it')} (competenza)`;
        return [{ ...fitted, name: source, nameIt: sourceIt, source, sourceIt }];
    });
}
