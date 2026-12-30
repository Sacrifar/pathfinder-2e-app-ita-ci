/**
 * Localized one-line summaries of what a library effect does on this sheet ("Resistenza: Fuoco 10", "+1 stato CA"),
 * read from the same rules the recalculation applies (getActiveRules kind 'effect'): the effect list and the
 * picker show the numbers the sheet really uses, for the chosen rank and picks.
 */

import { formatMessage } from './formatMessage';
import type { ActiveEffect, Character } from '../types';
import { getSheetLoreSkills } from './sheetSkillDefinitions';
import { skills as skillsData } from '../data';
import { getAllyBuffEntry } from '../data/allyBuffCatalog';
import { getEffectById } from '../data/effectLibrary';
import { buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules, resolveSelectionRef } from './activeRules';
import { ruleTypes } from './recalcDefenses';
import { getRuleSelectors, mapFlatModifierSelector } from './recalcModifiers';
import { localizeDefenseType, regenerationDeactivatedText } from './defenseTypeLabel';
import { formatDistance } from './formatDistance';
import { describeSpeedEffect } from './speedLabel';
import { adjustEffectValue, listEffectAdjustments } from './featAdjustModifiers';
import { formatSelectors } from './selectorLabel';
import { rollTwiceNote } from './rollTwice';
import { degreeRollSelector } from './situationalEffects';
import { effectProficiencyValue, isMeleeExtraDamageRule, isSingleRollRule } from './recalcEffects';
import { weaponPickLabel } from './weaponChoiceEffects';
import { effectShieldHardness } from './effectShieldHardness';
import { effectLevelOnSheet, substituteFormula } from './effectInstances';
import { getTargeBonus, shieldEnergyResistance } from './emblazonShield';
import { getShields } from '../data/pf2e-loader';
import { mutagenNoteKeys } from './mutagenRules';

type Translate = (key: string) => string;

const SELECTOR_KEYS: Record<string, string> = {
    ac: 'buff.selector.ac', fortitude: 'buff.selector.fortitude', reflex: 'buff.selector.reflex', will: 'buff.selector.will',
    'all-saves': 'buff.selector.allSaves', perception: 'buff.selector.perception', attack: 'buff.selector.attack',
    damage: 'buff.selector.damage', speed: 'buff.selector.speed', 'skill-*': 'buff.selector.allSkills',
    initiative: 'dice.initiative', 'melee-damage': 'buff.selector.meleeDamage',
};

function selectorLabel(raw: string, t: Translate, language: string, character: Character): string {
    const mapped = mapFlatModifierSelector(raw.toLowerCase()) ?? raw;
    const key = SELECTOR_KEYS[mapped];
    if (key) return t(key);
    if (mapped.startsWith('skill-')) {
        const slug = mapped.slice('skill-'.length);
        const def = skillsData.find(skill => skill.name.toLowerCase().replace(/\s+/g, '-') === slug)
            ?? getSheetLoreSkills(character).find(s => s.id === slug);
        if (def) return language === 'it' && def.nameIt ? def.nameIt : def.name;
        // A skill that is not on the list (`skill-mutagen-lore`, the Lore of the Cognitive Mutagen): its name in the dictionary
        const own = `situational.selector.${mapped}`;
        if (t(own) !== own) return t(own);
        return slug.replace(/(^|-)([a-z])/g, (_, sep: string, c: string) => (sep ? ' ' : '') + c.toUpperCase());
    }
    // Speed selectors ('all-speeds', 'land-speed', 'fly-speed'...): in words, never the Foundry slug
    if (/^(?:all-speeds|[a-z]+-speed)$/.test(mapped)) {
        const inline = mapped === 'all-speeds' ? t('buff.selector.allSpeeds') : t(`situational.selector.${mapped}`);
        const missing = mapped === 'all-speeds' ? 'buff.selector.allSpeeds' : `situational.selector.${mapped}`;
        if (inline && inline !== missing) return inline;
        return mapped.replace(/(^|-)([a-z])/g, (_, sep: string, c: string) => (sep ? ' ' : '') + c.toUpperCase());
    }
    // The roll selectors of the situational panel ('strike-attack', 'lore-skill-check', 'dex-attack'...), never the Foundry slug
    const rollKey = `situational.selector.${mapped}`;
    return t(rollKey) !== rollKey ? t(rollKey) : mapped;
}

const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));

/** Lines describing the effect `effect` as it applies to `character` (which must already list it in `activeEffects`) */
export function describeActiveEffect(character: Character, effect: ActiveEffect, t: Translate, language: string): string[] {
    const facts = buildSheetFacts(character);
    const lines: string[] = [];
    const speeds = { land: character.speed?.land ?? 25 };
    const adjustments = listEffectAdjustments(character);
    const situational = ` (${t('defense.situational').toLowerCase()})`;
    for (const { rule, source, selections } of getActiveRules(character)) {
        if (source.kind !== 'effect' || source.id !== effect.id) continue;
        const outcome = evaluateSheetPredicate(rule.predicate, facts);
        if (outcome === 'fail') continue;
        // A modifier of Recall Knowledge checks only (Cognitive and Drakeheart Mutagens): «(situational)» didn't say when it counts
        const recallOnly = Array.isArray(rule.predicate) && rule.predicate.length === 1 && rule.predicate[0] === 'action:recall-knowledge';
        const suffix = outcome !== 'conditional' ? '' : recallOnly ? ` (${t('effects.onlyRecallKnowledge')})` : situational;
        const rawValue = rule.key === 'Immunity' ? undefined : evaluateRuleNumber(rule.value, character, selections, { speeds });
        const value = rawValue;
        switch (rule.key) {
            case 'Resistance':
            case 'Weakness': {
                if (!value || value <= 0) break;
                const types = ruleTypes(rule.type, selections, rule.label, {}, rule.definition).map(type => localizeDefenseType(type, t, language));
                const exceptions = Array.isArray(rule.exceptions) ? (rule.exceptions as string[]).map(e => localizeDefenseType(e, t, language)) : [];
                const label = rule.key === 'Resistance' ? t('buff.resistanceLabel') : t('defense.weakness');
                if (types.length > 0) lines.push(`${label}: ${types.join(', ')} ${value}${exceptions.length ? ` (${t('defense.except')} ${exceptions.join(', ')})` : ''}${suffix}`);
                break;
            }
            // B730 (Aura of Faith): the trait an ally's aura adds to the Strikes (allyStrikeTraits.ts applies it)
            case 'AdjustStrike': {
                if (rule.property !== 'traits' || rule.mode !== 'add' || typeof rule.value !== 'string' || !rule.value) break;
                const key = `allyOffer.trait.${rule.value}`;
                lines.push(t('allyOffer.strikeTrait').replace('{trait}', t(key) !== key ? t(key) : rule.value));
                break;
            }
            case 'Immunity': {
                const types = ruleTypes(rule.type, selections, rule.label).map(type => localizeDefenseType(type, t, language));
                if (types.length > 0) lines.push(`${t('defense.immunityTo')} ${types.join(', ')}${suffix}`);
                break;
            }
            case 'FastHealing': {
                if (!value || value <= 0) break;
                if (rule.type === 'regeneration') {
                    const deactivated = regenerationDeactivatedText(Array.isArray(rule.deactivatedBy) ? (rule.deactivatedBy as string[]) : undefined, t, language);
                    lines.push(`${t('defense.regeneration')} ${value}${deactivated ? ` ${deactivated}` : ''}${suffix}`);
                } else {
                    lines.push(`${t('defense.fastHealing')} ${value}${suffix}`);
                }
                break;
            }
            case 'FlatModifier': {
                // The number the sheet really applies: the AdjustModifier of the character's feats / items that point at this modifier's slug come first
                // (Parry +1 -> +2 with Defensive Armaments and its «yes»; Scout +1 -> +2), as processEffectBonuses does
                const value = effectProficiencyValue(rule, character, selections) ?? adjustEffectValue(rawValue ?? 0, rule, adjustments);
                if (!value) break;
                if (isMeleeExtraDamageRule(rule)) {
                    lines.push(`${t('effects.meleeExtraDamage').replace('{value}', String(value)).replace('{type}', t(`damage.${String(rule.damageType)}`).toLowerCase())}${suffix}`);
                    break;
                }
                const typeKey = typeof rule.type === 'string' && rule.type !== 'untyped' ? `buff.type.${rule.type}` : '';
                const typeText = typeKey && t(typeKey) !== typeKey ? t(typeKey) : '';
                for (const raw of getRuleSelectors(rule.selector)) {
                    const resolved = resolveSelectionRef(raw, selections);
                    if (typeof resolved !== 'string') continue;
                    // A speed the character doesn't have gets no line (Air aura junction names fly-speed for everyone, only fliers gain it)
                    const movement = /^(swim|climb|fly|burrow)-speed$/.exec(resolved.toLowerCase())?.[1] as keyof Character['speed'] | undefined;
                    if (movement && character.speed?.[movement] === undefined) continue;
                    const isSpeed = mapFlatModifierSelector(resolved.toLowerCase()) === 'speed' || /speed/.test(resolved);
                    const shown = isSpeed ? `${value < 0 ? '-' : '+'}${formatDistance(Math.abs(value), language)}` : signed(value);
                    // A modifier of a single roll is a tick on its roll, which switches the effect off (recalcEffects.ts `isSingleRollModifier`)
                    const oneRoll = isSingleRollRule(rule, selections) ? ` (${t('effects.rollTwiceOneRoll')})` : '';
                    lines.push(`${shown} ${typeText} ${selectorLabel(resolved, t, language, character)}${suffix}${oneRoll}`.replace(/\s+/g, ' ').trim());
                }
                break;
            }
            case 'BaseSpeed': {
                const type = typeof rule.selector === 'string' ? rule.selector : '';
                if (value && value > 0) lines.push(`${describeSpeedEffect(type, value, t, language)}${suffix}`);
                break;
            }
            case 'TempHP': {
                if (value && value > 0) {
                    lines.push(`${t('hp.tempHP')} ${value}`);
                    // The sheet sets temporary HP once, when the effect is switched on: an aura that gives them every turn says how to renew them
                    if (effect.fromAlly && getAllyBuffEntry(effect.fromAlly.key)?.renewTempHpEachTurn) lines.push(t('effects.allyTempHpRenew'));
                }
                break;
            }
            case 'ActiveEffectLike': {
                // A longer reach (Bendy-Arm Mutagen); the other paths have their own lines or none
                if (rule.path === 'system.attributes.reach.base' && rule.mode === 'add' && value && value > 0) {
                    lines.push(`${t('effects.reachBonus').replace('{distance}', formatDistance(value, language))}${suffix}`);
                }
                break;
            }
            case 'DexterityModifierCap': {
                // Drakeheart Mutagen: without the line the card says +4 AC while the sheet moves less
                if (value !== undefined) lines.push(t('effects.dexCap').replace('{value}', String(value)));
                break;
            }
            case 'LoseHitPoints': {
                // Paid once, at the drink (mutagenDrink.ts): the card says how much cannot be recovered
                if (value && value > 0) lines.push(t('effects.loseHitPoints').replace('{value}', String(value)));
                break;
            }
            case 'RollTwice': {
                // Fortune / misfortune: a tick on the roll of its selector (situationalEffects.ts), switched off by the roll when the effect is of a single roll
                const keep = rule.keep === 'lower' ? 'lower' : 'higher';
                const rolls = getRuleSelectors(rule.selector).map(raw => resolveSelectionRef(raw, selections)).filter((s): s is string => typeof s === 'string' && !!degreeRollSelector(s.toLowerCase()));
                if (rolls.length === 0) break;
                const skillName = (slug: string): string | undefined => {
                    const def = skillsData.find(skill => skill.name.toLowerCase().replace(/\s+/g, '-') === slug);
                    return def ? (language === 'it' && def.nameIt ? def.nameIt : def.name) : undefined;
                };
                lines.push(`${rollTwiceNote(keep, language)} – ${formatSelectors(rolls, { t, skillName })}${suffix}${rule.removeAfterRoll === true ? ` (${t('effects.rollTwiceOneRoll')})` : ''}`);
                break;
            }
            case 'Sense': {
                const type = typeof rule.selector === 'string' ? rule.selector : '';
                const label = t(`senses.${type}`);
                lines.push(`${t('effects.sense')}: ${label !== `senses.${type}` ? label : type}${suffix}`);
                break;
            }
        }
    }
    const def = getEffectById(effect.effectId);
    if (def?.name === 'Aquatic Combat') lines.push(t(`effects.choiceValue.${effect.choices?.aquaticPosition ?? 'submerged'}`));
    // An effect on a picked weapon: its numbers are on that weapon's Strike (weaponChoiceEffects.ts), here the weapon is named
    for (const c of def?.choices ?? []) {
        const pick = c.weapon ? effect.choices?.[c.flag] : undefined;
        if (!pick) continue;
        const name = weaponPickLabel(character, pick, language === 'it' ? 'it' : 'en', t('effects.weaponGone'));
        // A shield has no Strike here: what the effect gives it is Hardness, or its bonus on the saves (Emblazon Antimagic: magic; Emblazon Energy: the picked damage type)
        const entry = c.weapon?.shields ? (character.equipment ?? []).find(e => e.instanceId === pick) : undefined;
        const shield = entry && getShields().some(s => s.id === entry.id) ? entry : undefined;
        const hardness = shield ? effectShieldHardness({ ...character, activeEffects: [effect] }, shield) : 0;
        const energy = shield && def?.name === 'Emblazon Energy' ? effect.choices?.damageType : undefined;
        if (energy && def) {
            const { level, active } = effectLevelOnSheet(def, effect, character);
            const resistance = active ? shieldEnergyResistance(def, effect, level, character) : 0;
            lines.push(formatMessage(t(resistance ? 'effects.onShieldEnergyResistance' : 'effects.onShieldEnergy'), { name, type: t(`damage.${energy}`).toLowerCase(), value: resistance }));
            continue;
        }
        lines.push(hardness > 0
            ? formatMessage(t('effects.onShield'), { name, value: hardness })
            : formatMessage(t(shield ? 'effects.onShieldSaves' : 'effects.onWeapon'), { name }));
    }
    // A shield spell is no item of the inventory: what Shield Block does with it is written here, with the numbers of the picked rank
    const magic = def?.rules.find(r => r.key === 'SpellShield');
    if (def && magic) {
        const { level } = effectLevelOnSheet(def, effect, character);
        const num = (formula: unknown): number => evaluateRuleNumber(substituteFormula(formula, level, {}), character) ?? 0;
        const hardness = num(magic.value);
        lines.push(t(String(magic.noteKey)).replace('{hardness}', String(hardness))
            .replace('{hp}', String(num(magic.hp))).replace('{dice}', String(num(magic.dice))));
        const targe = getTargeBonus(character);
        if (targe !== undefined) lines.push(t('effects.spellShieldTarge').replace('{value}', String(hardness + targe)));
    }
    // Rules texts the Foundry effect omits (Sea Touch Elixir: breathe underwater)
    for (const key of def?.noteKeys ?? []) lines.push(t(key));
    // Mutagens: Perfect Mutagen (no drawback) and the reminder when more are on than the character can benefit from
    for (const key of mutagenNoteKeys(character, effect)) lines.push(t(key));
    return lines;
}

/** What the effect would do if switched on now (nothing is changed: the character is only read) */
export function previewEffect(character: Character, effect: ActiveEffect, t: Translate, language: string): string[] {
    const without = (character.activeEffects ?? []).filter(e => e.id !== effect.id);
    return describeActiveEffect({ ...character, activeEffects: [...without, effect] }, effect, t, language);
}
