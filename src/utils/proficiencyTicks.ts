/**
 * Spunte facoltative che danno un bonus di COMPETENZA a un'abilita' (Ombre al Chiaro di Luna: il livello a chi non e' addestrato). Di bonus di competenza
 * ne vale uno solo: la spunta porta nel tiro la sola parte che supera quello gia' nel totale della scheda (grado, Abilita' Eclettica, effetti attivi,
 * Improvvisazione da Non Addestrato: gli stessi di `calculateSkills`), e sparisce se non supera nulla. Con la competenza senza livello il livello non si da'.
 */
import type { Character } from '../types/character';
import { isAgentProficiency, skillProficiency } from './skillProficiency';
import type { OptionalRollModifier } from './situationalEffects';
import { localizeSourceName } from './sourceNameLabel';

function sheetProficiencyBonus(character: Character, skillSelector: string): number {
    const slug = skillSelector.slice('skill-'.length);
    const skill = character.skills.find(s => s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === slug);
    const { bonus, improvisation } = skillProficiency(character, skill?.proficiency ?? 'untrained', skill?.name.toLowerCase() ?? slug, slug);
    return improvisation?.bonus ?? bonus;
}

export function fitProficiencyTicks(character: Character, ticks: OptionalRollModifier[]): OptionalRollModifier[] {
    return ticks.flatMap(tick => {
        if (tick.bonusType !== 'proficiency') return [tick];
        // Tales of the Road targets any untrained Lore. The Agent already covers all of them.
        if (tick.selectors.includes('lore-skill-check') && character.buffs?.some(isAgentProficiency)) return [];
        if (!tick.selectors.every(s => s.startsWith('skill-'))) return [tick];
        if (character.variantRules?.proficiencyWithoutLevel) return [];
        const bonus = tick.bonus - Math.min(...tick.selectors.map(s => sheetProficiencyBonus(character, s)));
        if (bonus <= 0) return [];
        // Accanto alla spunta di circostanza della stessa fonte le etichette sarebbero uguali
        if (!ticks.some(o => o !== tick && o.source === tick.source)) return [{ ...tick, bonus }];
        const source = `${tick.source} (proficiency)`, sourceIt = `${tick.sourceIt ?? localizeSourceName(tick.source, 'it')} (competenza)`;
        return [{ ...tick, bonus, name: source, nameIt: sourceIt, source, sourceIt }];
    });
}
