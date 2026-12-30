/**
 * Hybrid-study effects on weapon Strikes (pure functions): Twisting Tree (staff), Unfurling Brocade (qi-infused fabric as
 * bladed scarf), Resurgent Maelstrom (improvised weapons, flag in the weapon customization).
 * Hands held: 1 or 2 (the 1H/2H toggle of the weapon card). Arcane Cascade = situational toggle `self:effect:arcane-cascade`.
 */
import type { Character } from '../types/character';
import { getMagusStudyData } from './magusSpellcasting';
import { isToggleOn } from './situationalToggles';

export interface StudyStrikeContext {
    /** 1 or 2 hands holding the weapon */
    hands?: 1 | 2;
    /** WeaponCustomization.improvised */
    improvised?: boolean;
}

interface WeaponNameRef { name?: string; traits?: string[]; damageType?: string; range?: number | null }

const norm = (s?: string) => (s ?? '').trim().toLowerCase();
const isStaff = (w: WeaponNameRef) => norm(w.name) === 'staff';
const isBladedScarf = (w: WeaponNameRef) => norm(w.name) === 'bladed scarf';

function studySlug(character: Character): string | undefined {
    if (character.level < 1) return undefined;
    return getMagusStudyData(character)?.slug;
}

const add = (traits: string[], ...extra: string[]) => [...traits, ...extra.filter(t => !traits.includes(t))];

/** The Magus studies Resurgent Maelstrom: «improvised weapons: no -2 item penalty» (the other readers of the penalty are in improvisedPenalty.ts) */
export function hasResurgentMaelstrom(character: Character): boolean {
    return studySlug(character) === 'resurgent-maelstrom';
}

/** Extra Strike traits granted by the hybrid study (the stored weapon is not modified). */
export function getMagusStudyStrikeTraits(traits: string[], character: Character, weapon: WeaponNameRef, ctx: StudyStrikeContext = {}): string[] {
    const slug = studySlug(character);
    if (!slug) return traits;
    // Arcane Cascade: melee Strikes gain the arcane trait (and so count as magical)
    if (isToggleOn(character, 'self:effect:arcane-cascade') && !(weapon.traits ?? []).some(t => t === 'ranged' || t.startsWith('thrown'))
        && (weapon.range ?? 0) === 0) {
        traits = add(traits, 'arcane', 'magical');
    }
    if (slug === 'twisting-tree' && isStaff(weapon)) {
        return ctx.hands === 2 ? add(traits, 'parry', 'reach', 'trip') : add(traits, 'agile');
    }
    if (slug === 'unfurling-brocade' && isBladedScarf(weapon) && isToggleOn(character, 'self:effect:arcane-cascade')) {
        return add(traits, 'grapple');
    }
    if (slug === 'resurgent-maelstrom' && ctx.improvised) {
        let out = add(traits, 'water', ctx.hands === 2 ? 'forceful' : 'backstabber');
        if (isToggleOn(character, 'self:effect:arcane-cascade')) {
            const dt = norm(weapon.damageType);
            const versatile = ['bludgeoning', 'piercing', 'slashing'].filter(d => d !== dt).map(d => `versatile-${d[0]}`);
            out = add(out, ...versatile);
        }
        return out;
    }
    return traits;
}

/**
 * Damage die size after the study: Twisting Tree staff in one hand d4 -> d6; Unfurling Brocade fabric in one hand d4;
 * Resurgent Maelstrom improvised weapons at least d6 (d4 if agile).
 */
export function getMagusStudyDamageDie(character: Character, weapon: WeaponNameRef, dieSize: number, ctx: StudyStrikeContext = {}): number {
    const slug = studySlug(character);
    if (!slug) return dieSize;
    if (slug === 'twisting-tree' && isStaff(weapon) && ctx.hands !== 2 && dieSize === 4) return 6;
    if (slug === 'unfurling-brocade' && isBladedScarf(weapon) && ctx.hands === 1) return 4;
    if (slug === 'resurgent-maelstrom' && ctx.improvised) {
        const min = (weapon.traits ?? []).includes('agile') ? 4 : 6;
        return Math.max(dieSize, min);
    }
    return dieSize;
}
