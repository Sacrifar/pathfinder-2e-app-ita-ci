import type { Character } from '../types/character';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getEffectById, getEffectByName } from '../data/effectLibrary';
import { activeFusion, canEnterFusion, FUSE_ID, FUSE_TOGGLE, fusedStance } from './fuseStance';
import { createActiveEffect } from './effectInstances';

/** Project the two stance cards for rule readers without adding independent effects to the saved sheet. */
export function stanceEffects(character: Character) {
    const saved = character.activeEffects ?? [];
    const fusion = activeFusion(character);
    if (!fusion) return saved;
    return [...saved, ...fusion.parts.flatMap(part => {
        const def = getEffectByName(part.name);
        return def?.stanceSlug === part.id && !saved.some(e => e.effectId === def.id)
            ? [createActiveEffect(def, `fusion-${part.id}`)] : [];
    })];
}

export function hasStanceCard(character: Character, slug: string): boolean {
    return stanceEffects(character).some(e => getEffectById(e.effectId)?.stanceSlug === slug);
}

/** The loader keeps apostrophes in feat ids, Foundry roll options omit them. */
function stanceSlug(atom: string): string {
    const id = atom.replace(/^(?:self:)?(?:stance|effect):/, '');
    return (getFeatById(id)?.id ?? id).replace(/['’]/g, '');
}

let catalog: ReturnType<typeof getFeats> | undefined;
let stanceSlugs: Set<string>;
function isStanceFeat(id: string): boolean {
    const feats = getFeats();
    if (catalog !== feats) {
        catalog = feats;
        stanceSlugs = new Set(feats.filter(f => f.traits.includes('stance')).map(f => stanceSlug(f.id)));
    }
    return stanceSlugs.has(stanceSlug(id));
}

/** Different options can refer to the same stance without granting the same benefits. */
export function isStanceToggle(atom: string): boolean {
    return /^(self:)?stance:|^self:effect:.*-stance$/.test(atom) || atom === 'self:effect:arcane-cascade'
        || isStanceFeat(atom);
}

/** Apply the same decision to class states and manual options. Never synthesize a Strike from a secondary effect. */
function filterStances(character: Character, keep: (slug: string) => boolean): Character {
    const { activeMonkStance, activeFighterStance, guardianTaunt, magusHybridStudy } = character;
    const cascade = keep('arcane-cascade');
    return {
        ...character,
        activeEffects: character.activeEffects?.filter(e => {
            const slug = getEffectById(e.effectId)?.stanceSlug;
            return !slug || keep(slug);
        }),
        activeToggles: character.activeToggles?.filter(t => !isStanceToggle(t) || keep(stanceSlug(t))),
        activeMonkStance: activeMonkStance?.stanceId && keep(stanceSlug(activeMonkStance.stanceId)) ? activeMonkStance : undefined,
        activeFighterStance: activeFighterStance && keep(stanceSlug(activeFighterStance)) ? activeFighterStance : null,
        activeMagusStance: cascade ? character.activeMagusStance : undefined,
        guardianTaunt: guardianTaunt?.activeStance && !keep(stanceSlug(guardianTaunt.activeStance))
            ? { ...guardianTaunt, activeStance: undefined } : guardianTaunt,
        magusHybridStudy: !cascade && magusHybridStudy?.cascadeActive
            ? { ...magusHybridStudy, cascadeActive: false, cascadeStartedAt: undefined } : magusHybridStudy,
    };
}

export function clearOtherStances(character: Character, stance: string): Character {
    const slug = stanceSlug(stance);
    return filterStances(character, id => id === slug);
}

export function endStance(character: Character, stance: string): Character {
    const slug = stanceSlug(stance);
    const part = activeFusion(character)?.parts.some(s => s.id === slug);
    return filterStances(character, id => id !== slug && !(part && id === FUSE_ID));
}

/** Old saves lack a common timestamp. Among usable stances prefer class state, then the last manual option. */
export function reconcileStances(character: Character): Character {
    if (character.activeMonkStance?.stanceId === FUSE_ID || character.activeToggles?.includes(FUSE_TOGGLE)) {
        // Losing equipment ends the stance. A level change only suspends the saved choice.
        const fusion = fusedStance(character);
        if (fusion && !canEnterFusion(character, fusion)) character = endStance(character, FUSE_ID);
    }
    const { activeMonkStance, activeFighterStance, guardianTaunt } = character;
    const cascade = character.magusHybridStudy?.cascadeActive || character.activeMagusStance;
    const candidates = [
        activeMonkStance?.stanceId, activeFighterStance, cascade && 'arcane-cascade', guardianTaunt?.activeStance,
    ].filter((id): id is string => !!id).map(stanceSlug);
    const toggles = character.activeToggles?.filter(isStanceToggle) ?? [];
    candidates.push(...toggles.reverse().map(stanceSlug));
    for (const effect of [...(character.activeEffects ?? [])].reverse()) {
        const slug = getEffectById(effect.effectId)?.stanceSlug;
        if (slug) candidates.push(slug);
    }
    if (new Set(candidates).size <= 1) return character;

    const usable = new Set(getEffectiveFeats(character).map(f => stanceSlug(f.featId)));
    // Dedications grant actions (e.g. Claw Stance), just like the class action Arcane Cascade.
    return clearOtherStances(character, candidates.find(id => usable.has(id) || !isStanceFeat(id)) ?? candidates[0]);
}
