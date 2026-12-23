/**
 * Spunte facoltative che danno un bonus di COMPETENZA a un'abilita' (Ombre al Chiaro di Luna: il livello a chi non e' addestrato). Di bonus di competenza
 * ne vale uno solo: la spunta porta nel tiro la sola parte che supera quello gia' nel totale della scheda (grado, Abilita' Eclettica, effetti attivi,
 * Improvvisazione da Non Addestrato: gli stessi di `calculateSkills`), e sparisce se non supera nulla. Con la competenza senza livello il livello non si da'.
 */
import type { Character } from '../types/character';
import { hasEclecticSkill } from './bardSkills';
import { isEffectProficiencyBuff } from './recalcEffects';
import type { OptionalRollModifier } from './situationalEffects';
import { localizeSourceName } from './sourceNameLabel';
import { getProficiencyBonusForRank } from './proficiencyBonus';

function sheetProficiencyBonus(character: Character, skillSelector: string): number {
    const skill = skillSelector.slice('skill-'.length);
    const level = character.level || 1;
    // Chi chiama ha gia' escluso la competenza senza livello
    const fromRank = getProficiencyBonusForRank(character.skills.find(s => s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === skill)?.proficiency, level);
    const buffs = character.buffs ?? [];
    return Math.max(
        fromRank,
        fromRank === 0 && hasEclecticSkill(character) ? level : 0,
        ...buffs.filter(b => isEffectProficiencyBuff(b) && b.selector === skillSelector).map(b => b.bonus),
        ...(fromRank === 0 ? buffs.filter(b => b.source === 'feat:Untrained Improvisation' && b.selector === 'skill-*').map(b => b.bonus) : []),
    );
}

export function fitProficiencyTicks(character: Character, ticks: OptionalRollModifier[]): OptionalRollModifier[] {
    return ticks.flatMap(tick => {
        if (tick.bonusType !== 'proficiency' || !tick.selectors.every(s => s.startsWith('skill-'))) return [tick];
        if (character.variantRules?.proficiencyWithoutLevel) return [];
        const bonus = tick.bonus - Math.min(...tick.selectors.map(s => sheetProficiencyBonus(character, s)));
        if (bonus <= 0) return [];
        // Accanto alla spunta di circostanza della stessa fonte le etichette sarebbero uguali
        if (!ticks.some(o => o !== tick && o.source === tick.source)) return [{ ...tick, bonus }];
        const source = `${tick.source} (proficiency)`, sourceIt = `${tick.sourceIt ?? localizeSourceName(tick.source, 'it')} (competenza)`;
        return [{ ...tick, bonus, name: source, nameIt: sourceIt, source, sourceIt }];
    });
}
