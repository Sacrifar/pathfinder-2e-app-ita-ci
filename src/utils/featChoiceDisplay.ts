import { formatMessage } from './formatMessage';
import { FUSE_ID } from './fuseStance';
import type { Character } from '../types';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { getSpellBySlug } from './spellSlug';
import { skills } from '../data/skills';
import { getFeatPlanChoices, petRules, proficiencyRankOptionLabel } from './featPlanChoices';
import { isAssurancePreset } from './featChoiceMigration';
import type { PlanChoice, PlanChoiceLabels } from './planChoiceTypes';
import { traitNameIt } from './traitLabel';
import { DRAGON_TYPES } from './dragonDisciple';
import { isChoiceOpen, parseFeatChoices } from './featChoiceParsing';
import { knownFoundryChoiceLabel } from './featChoiceLabels';
import { getLoreNameIt, loreSubtypeTranslations } from '../data/translations';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';
import { hasConditionalSkillPicks, storedGrantPicks } from './featSkillEffects';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { loreDisplayName } from './loreSuggestions';
import { loreWithSubject } from './oracleMystery';
import { isVerdantWeaponFeatId } from './druidGaps';
import { crossoverPicks } from './kreightonCrossover';
import { getApparitionById } from './animistApparitions';

/** A stored choice that is worth showing: not a Foundry id, not a system path, not empty. */
export function isReadableFeatChoice(choice: string): boolean {
    if (/^[A-Za-z0-9]{16,}$/.test(choice)) return false;
    if (choice.includes('.')) return false;
    return !!choice.trim();
}

/**
 * Best-effort label of a stored choice with no matching plan slot (older saves, bespoke slots).
 * Tolerates object-valued choices saved as JSON ({"name":"occultism","value":"occultism"}).
 */
export function fallbackFeatChoiceLabel(raw: string, labels: PlanChoiceLabels, isLore = false): string {
    let value = raw.trim();
    // A Lore subject is not the trait or damage type of the same name: «Devil» is «Diavoli», not «Diavolo»
    if (isLore && labels.language === 'it') {
        const whole = /\slore$/i.test(value);
        const capital = value.charAt(0).toUpperCase() + value.slice(1);
        const named = getLoreNameIt(whole ? capital : `${capital} Lore`);
        if (named) return whole ? named : named.replace(/^Sapienza \((.*)\)$/, '$1');
    }
    if (value.startsWith('{')) {
        try {
            const parsed = JSON.parse(value) as Record<string, unknown>;
            const pick = [parsed.name, parsed.value, ...Object.values(parsed)].find(v => typeof v === 'string' && v.trim());
            if (typeof pick === 'string') value = pick.trim();
        } catch { /* keep the raw text */ }
    }
    // Legacy bespoke slots store "dragonType:black" next to the damage type
    const dragon = /^dragonType:(.+)$/.exec(value)?.[1];
    if (dragon && DRAGON_TYPES[dragon]) return labels.getName(DRAGON_TYPES[dragon]);
    const rank = proficiencyRankOptionLabel(value, undefined, labels);
    if (rank) return rank;
    if (/^[a-z0-9]+(-[a-z0-9]+)+$/.test(value)) {
        const feat = getFeatById(value);
        if (feat) return labels.getName(feat);
        const spell = getSpellById(value) ?? getSpellBySlug(value);
        if (spell) return labels.getName(spell);
    }
    const lower = value.toLowerCase();
    const skill = skills.find(s => s.id === lower || s.name.toLowerCase() === lower);
    if (skill) return labels.getName(skill);
    const damageKey = `damage.${lower}`;
    const damage = labels.t(damageKey);
    if (damage && damage !== damageKey) return damage;
    const trait = labels.language === 'it' ? traitNameIt(lower) : undefined;
    if (trait) return trait;
    // A Lore by its name, or just the subject chosen by name («Warfare»)
    const lore = labels.language !== 'it' ? undefined : /\slore$/i.test(value) ? getLoreNameIt(value) : loreSubtypeTranslations[value];
    if (lore) return lore;
    if (/^[a-z0-9]+(-[a-z0-9]+)+$/.test(value)) return value.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    // Plain lowercase words ("acid", "enigma", "werebat") read better capitalised
    return /^[a-z]+$/.test(value) ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

/**
 * The text of a stored value among the options of the feat's own choices, when the option is a Foundry key the app translates.
 * Needed by a value with no plan slot, such as the one a background or heritage fixes («Terrain Expertise (forest)»). The choice
 * at the same position comes first.
 */
function ownOptionLabel(featId: string, raw: string, index: number, labels: PlanChoiceLabels): string | undefined {
    const feat = getFeatById(featId);
    if (!feat) return undefined;
    const choices = parseFeatChoices(feat);
    for (const choice of [choices[index], ...choices]) {
        const option = choice?.options?.find(o => o.value === raw);
        if (option?.label.startsWith('PF2E.')) return knownFoundryChoiceLabel(option.label, labels.language === 'it' ? 'it' : 'en', labels.t, labels.getName, choice.prompt);
    }
    return undefined;
}

/** Manifold Modifications: la scelta non sta nel talento ma fra le modifiche dell'Inventore (slot 8) */
const isManifoldWithPick = (character: Character, featId: string) =>
    (character.inventorModifications || []).some(m => m.level === 8) && getFeatById(featId)?.id === 'manifold-modifications';

// These choices have no Foundry ChoiceSet and therefore never migrate to positional choices.
function bespokePicks(entry: Character['feats'][number], language: string): string[] {
    if (!entry.choiceMap) return [];
    const id = getFeatById(entry.featId)?.id;
    if (id === "kreighton's-cognitive-crossover") return crossoverPicks(entry, language).picks.map(p => p.label).filter(Boolean);
    if (id === 'animist-dedication') {
        const bond = getApparitionById(entry.choiceMap.apparition);
        if (bond) return [language === 'it' ? bond.nameIt : bond.name];
    }
    return [];
}

// Text-only choices stored by flag. Reuse the plan's localized options, including the free animal type.
function hasTextPicks(entry: Character['feats'][number]): boolean {
    const map = entry.choiceMap;
    if ((map?.stance1 || map?.stance2 || map?.fusedName) && getFeatById(entry.featId)?.id === FUSE_ID) return true;
    if ([map?.tracklessTerrain, map?.camouflageTerrain, map?.secretSociety, map?.petType, map?.petHabitat, map?.petAbility1, map?.petAbility2, map?.petAbility3, map?.petSpeed, map?.quahSkill]
        .some(value => typeof value === 'string' && value.trim())) return true;
    const pet = entry.grantedBy && getFeatById(entry.featId)?.id === 'pet' ? petRules(entry.grantedBy) : undefined;
    return !!(pet?.aquatic || pet?.eagle);
}

/** C'è qualcosa da scrivere accanto a un talento (serve il piano delle scelte) */
export function hasShownFeatChoices(character: Character): boolean {
    // feats-grezzo: come sotto, anche le voci inattive hanno la loro etichetta
    return character.feats.some(f => f.choices?.length || hasTextPicks(f) || bespokePicks(f, 'en').length || isManifoldWithPick(character, f.featId) || isVerdantWeaponFeatId(f.featId));
}

/**
 * Readable, localized labels of every stored choice of each feat entry (key = index in `character.feats`),
 * resolved through the same plan slots as the plan summary so both screens show the same text.
 * `inactive` collects the labels of the saved picks the sheet does not use now, so the panel can dim them.
 */
export function getFeatChoiceDisplayLabels(character: Character, labels: PlanChoiceLabels, plan?: PlanChoice[], inactive?: Set<string>): Map<number, string[]> {
    const result = new Map<number, string[]>();
    // feats-grezzo: la chiave e' l'indice in character.feats (voci complete, anche inattive: le etichette servono alla scheda dei talenti)
    if (!hasShownFeatChoices(character)) return result;
    const slots = plan ?? getFeatPlanChoices(character, labels);
    // feats-grezzo: stessa lista completa, indice = chiave della mappa
    character.feats.forEach((feat, entryIndex) => {
        const bespoke = bespokePicks(feat, labels.language);
        if (bespoke.length) {
            result.set(entryIndex, bespoke);
            return;
        }
        const manifold = isManifoldWithPick(character, feat.featId);
        const verdant = isVerdantWeaponFeatId(feat.featId);
        const textPicks = hasTextPicks(feat);
        if (!feat.choices?.length && !textPicks && !manifold && !verdant) return;
        const mine = slots.filter(s => s.parentId === `feat-${entryIndex}`);
        const out: string[] = [];
        if (textPicks) {
            for (const slot of mine) {
                if (slot.stalePick?.reason === 'unavailable' && getFeatById(feat.featId)?.id === FUSE_ID) {
                    out.push(formatMessage(labels.t('featChoice.staleUnavailable'), { name: slot.stalePick.label }));
                    continue;
                }
                if (slot.value === 'Lore' && slot.id.endsWith('-grantPick_0')) continue;
                const label = slot.valueLabel ?? slot.options.find(o => o.value === slot.value)?.label
                    ?? (slot.text && slot.value ? loreDisplayName(slot.value, labels.language) : undefined);
                if (label) out.push(slot.id.endsWith('-petSpeed') ? `${slot.prompt}: ${label}` : label);
            }
        }
        // Verdant Weapon: the seed's weapon is not in `choices`; what an old sheet kept there answered questions no longer asked
        if (verdant) {
            const box = mine.find(s => s.id.endsWith('-seed'));
            const label = box?.options.find(o => o.value === box.value)?.label;
            if (label) result.set(entryIndex, [label]);
            return;
        }
        // The saved picks of a curated grant («already trained, take another») with no box left: their condition no longer holds
        const def = getFeatById(feat.featId);
        const own = def ? parseFeatChoices(def) : [];
        const picks = def && getFeatSkillGrantByName(def.name) ? storedGrantPicks(feat, own) : [];
        // A saved Lore subject: the answer to a free-text question (Additional Lore, Natural Skill, a grant's box), or a grant pick
        // whose box is gone and that names no skill (a grant only asks for skills and Lores)
        const namesLore = (raw: string, k: number, slot: PlanChoice | undefined) => own[k]?.type === 'text' || !!slot?.text
            || (!slot && picks.includes(raw) && !skills.some(s => s.id === raw.toLowerCase() || s.name.toLowerCase() === raw.toLowerCase()));
        const idle = new Set(picks.filter((v, n) => v && !mine.some(s => s.id === `feat-${entryIndex}-grantPick_${n}`)));
        // …and of a Dedication without one: the choices after its own ones with no box
        if (def && hasConditionalSkillPicks(def)) {
            (feat.choices ?? []).forEach((v, k) => { if (v && k >= own.length && !mine.some(s => s.choiceIndex === k)) idle.add(v); });
        }
        if (manifold) {
            const box = mine.find(s => s.id.endsWith('-modification'));
            const label = box?.options.find(o => o.value === box.value)?.label;
            if (label) out.push(label);
        }
        (feat.choices ?? []).forEach((raw, k) => {
            if (own[k]?.type === 'spell' && (feat.level > character.level || !isChoiceOpen(own[k], character.level))) return;
            if (typeof raw !== 'string' || !raw || (own[k]?.type !== 'spell' && !isReadableFeatChoice(raw))) return;
            if (def?.id === 'assurance' && isAssurancePreset(feat, raw)) return;
            if (textPicks && (!idle.has(raw) || raw === 'Lore')) return;
            // A pick the heritage or level no longer allows: the name of what the box (and the Strike) use instead, nothing while it is still
            // to pick. A pick the data no longer has is said to be not valid, as the plan box says
            const replaced = mine.find(s => s.choiceIndex === k && s.stalePick !== undefined);
            if (replaced?.stalePick) {
                const used = replaced.stalePick.reason === 'unavailable'
                    ? formatMessage(labels.t('featChoice.staleUnavailable'), { name: replaced.stalePick.label })
                    : replaced.options.find(o => o.value === replaced.value)?.label;
                if (used) out.push(used);
                return;
            }
            // A filtered spell slot uses the Foundry ID even if the save still has a one-word slug.
            if (own[k]?.type === 'spell') {
                const spell = getSpellById(raw) ?? getSpellBySlug(raw);
                if (spell) out.push(labels.getName(spell));
                return;
            }
            const slot = mine.find(s => s.choiceIndex === k && s.value === raw) ?? mine.find(s => s.value === raw);
            const label = slot?.options.find(o => o.value === raw)?.label;
            const text = label && !label.startsWith('PF2E.') ? label : ownOptionLabel(feat.featId, raw, k, labels) ?? fallbackFeatChoiceLabel(raw, labels, namesLore(raw, k, slot));
            // (by value: with a hidden conditional choice the saved picks are not at the position of their box)
            if (!idle.has(raw) || mine.some(s => s.choiceIndex === k && s.value === raw)) { out.push(text); return; }
            const note = formatMessage(labels.t('featChoice.inactivePick'), { name: text });
            inactive?.add(note);
            out.push(note);
        });
        // The mystery's Lore and the Sorcerer exemplar are saved apart from `choices` (featPlanChoices)
        for (const slot of mine) {
            if (slot.id.endsWith('-exemplar') && slot.value) out.push(slot.options.find(o => o.value === slot.value)?.label ?? slot.value);
            // The Lore is free text: named as the skill the sheet trains, not as it was typed
            const lore = slot.id.endsWith('-mysteryLore') ? loreWithSubject(normalizeLoreName(slot.value)) : undefined;
            if (lore) out.push((labels.language === 'it' ? getLoreNameIt(lore) : undefined) ?? lore);
        }
        if (out.length) result.set(entryIndex, out);
    });
    return result;
}
