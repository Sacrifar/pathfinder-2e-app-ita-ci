/**
 * Class features reached through a class choice instead of the class `items` list, and the roll options
 * those choices set (Foundry ChoiceSet `rollOption`s), so the rules of the chosen features can be evaluated:
 *   - Kineticist gates (initial gate(s) and Fork the Path), `kinetic-gate:*` and `junction:<element>:<kind>`,
 *   - Ranger hunter's edge (Precision...), Magus hybrid study, Inventor innovation,
 *   - Inventor modifications (`character.inventorModifications`), `armor-innovation:<suit>` and the innovation armor.
 *
 * Kept free of activeRules imports (activeRules uses it). Which features have their roll/damage/resistance
 * rules applied by the generic rule pipeline is decided by APPLIED_CLASS_FEATURES: the other class
 * features (Weapon Specialization, Sneak Attack, Armor Expertise...) are applied by dedicated code.
 */

import { isAvenger } from './rogueAvenger';
import type { Character } from '../types';
import { getArmor, getShields } from '../data/pf2e-loader';
import { getClassNameById } from '../data/classMetadata';
import { getSpecializationById } from '../data/classSpecializations';
import { KINETICIST_GATES_THRESHOLD_LEVELS } from '../data/classSpecializationRules';
import { getProgressionValue } from '../data/classAbilityProgressions';
import { getSelectedSpecializationIds } from './specializationKeys';
import { getManifoldEdge } from './rangerFeatEffects';
import { getThaumaturgeImplements, hasImplementAdeptBenefit, getThaumaturgeTierLevels, getAdeptImplementSlots, getParagonImplement, hasParagonBenefit, getThirdAdeptImplement, INTENSE_IMPLEMENT_LEVEL } from './thaumaturgeImplement';
import { getHandsFreeCounts } from './handsFree';
import { isToggleOn } from './situationalToggles';
import { graveSpellSupplementRules } from './graveSpellEffects';
import { hasBlessedSwiftness } from './championBlessingSystem';
import { getReactionBonusDamage, getReactionResistance, getChampionReactionType } from './championReactionSystem';
import { hasChampionFeatSlug } from './championFeatEffects';
import { getMagusStudyData } from './magusSpellcasting';
import { getAlteredWornArmor } from './armorAlterations';
import { getActiveInventorModifications } from './inventorModificationSlots';
import { getShieldAcBonus } from './itemToggleStats';
import { getRaisedShieldAcBonus, isBrokenShieldImplement, isShieldRaised } from './shieldStats';
import { viewForClass } from './classFeatureOf';

/** Classes whose specialization is itself a class feature with rules (gate, hunter's edge, hybrid study, innovation). */
const SPECIALIZATION_FEATURE_CLASSES = new Set(['Kineticist', 'Ranger', 'Magus', 'Inventor', 'Animist']);

/** Innovation armors: the `armor-innovation` ChoiceSet of Armor Innovation picks one of these. */
const INNOVATION_SUITS = new Set(['power-suit', 'subterfuge-suit']);

/** Armor modifications Enhanced Resistance can boost (its ChoiceSet). */
const RESISTANCE_MODIFICATIONS = new Set(['harmonic-oscillator', 'metallic-reactance', 'otherworldly-protection', 'phlogistonic-regulator']);

const slugOf =(name: string): string => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/**
 * Class features whose FlatModifier / DamageDice / Resistance / Weakness / Immunity / RollOption rules the
 * generic pipeline applies (sheet buffs, Strike damage, resistances, situational panel).
 */
export const APPLIED_CLASS_FEATURES = new Set([
    // Swashbuckler
    'precise-strike', 'stylish-combatant',
    // Fighter
    // Battlefield Surveyor (Commander): +2 circumstance to Perception initiative, optional roll modifier (predicate `perception` kept), never an always-on buff
    'battlefield-surveyor',
    // Kineticist gates (resistance and skill junctions while the kinetic aura is up)
    'air-gate', 'earth-gate', 'fire-gate', 'metal-gate', 'water-gate', 'wood-gate',
    // Ranger hunter's edge
    'precision', 'flurry', 'outwit',
    // Ranger Vindicator (Vindication edge): +1/+2 status to spell attacks against the prey
    'vindicator',
    // Guardian: Guardian's Armor (physical resistance with medium/heavy armor)
    'guardians-armor',
    // Hunt Prey (+2 Seek/Track) and Masterful Hunter by edge (level 17)
    'hunt-prey', 'avenger', 'masterful-hunter-flurry', 'masterful-hunter-outwit', 'masterful-hunter-precision',
    // Magus
    'arcane-cascade',
    // Inventor: Overdrive and the armor modifications
    'overdrive', 'harmonic-oscillator', 'metallic-reactance', 'phlogistonic-regulator', 'otherworldly-protection',
    'muscular-exoskeleton', 'subtle-dampeners', 'enhanced-resistance',
    // Inventor breakthrough/revolutionary armor modifications (Resistance rules)
    'dense-plating', 'layered-mesh', 'tensile-absorption', 'energy-barrier', 'incredible-resistance',
    'physical-protections', 'perfect-fortification', 'antimagic-plating', 'multisensory-mask',
    // Investigator: Pursue a Lead investigation bonus (manual toggle), Recall Knowledge when untrained
    'on-the-case', 'keen-recollection',
    // Thaumaturge: +2 Strike damage per weapon damage die while holding an implement
    'implements-empowerment',
    // Thaumaturge initiate benefits with a numeric effect (circumstance bonuses while the implement is held)
    'initiate-benefit-regalia', 'initiate-benefit-tome', 'initiate-benefit-lantern',
    // Thaumaturge: Exploit Vulnerability (Personal Antithesis) and the adept benefits with a numeric effect
    'exploit-vulnerability', 'adept-benefit-shield', 'adept-benefit-regalia', 'adept-benefit-tome',
    // Thaumaturge: Intensify Vulnerability, the implement benefits with a numeric effect (one toggle each)
    'intensify-vulnerability',
    // Necromancer: self buffs of the grave spells (Muscle Barrier, Bind Heroic Spirit, Bony Barrage) behind situational toggles
    'grave-spells',
    // Animist practice: Seer (defence bonus vs spirits/haunts via a toggle, resistance from level 9)
    'seer',
    // Commander: banner aura (+1 status to Will saves vs fear, optional via the banner toggle)
    'commanders-banner',
    // Champion: extra spirit damage of the reaction (Champion's Extra Damage) and Selfish Shield resistance, behind toggles
    'cause',
    // Runesmith: extra Strike damage with a striking rune (and its doubling)
    'runic-optimization', 'greater-runic-optimization',
]);

export interface ChosenClassFeature {
    name: string;
    /** Level the feature is gained at (above the character level it gives nothing: builder-mode invariant) */
    level: number;
}

/** Class features chosen through the class specialization, kineticist thresholds and inventor modifications. */
export function getChosenClassFeatures(character: Character): ChosenClassFeature[] {
    const className = character.classId ? getClassNameById(character.classId) : undefined;
    if (className === 'Thaumaturge') {
        // Each implement owned brings its Initiate Benefit (the implement choice itself lives in the class specialization)
        const implementIds = getThaumaturgeImplements(character);
        const label = (id: string) => `${id.charAt(0).toUpperCase()}${id.slice(1)}`;
        const out = implementIds.map(id => ({
            name: `Initiate Benefit (${label(id)})`,
            level: id === 'censer' ? 7 : 1,
        }));
        // Implement Adept / Second Adept / Implement Paragon: the benefit goes to the implement the player chose (stored on
        // the character; an unchosen slot falls back to the unambiguous case). Levels come from the class features.
        const tiers = getThaumaturgeTierLevels();
        const [adept, secondAdept] = getAdeptImplementSlots(character);
        if (adept) out.push({ name: `Adept Benefit (${label(adept)})`, level: tiers.adept });
        if (secondAdept) out.push({ name: `Adept Benefit (${label(secondAdept)})`, level: tiers.secondAdept });
        const thirdAdept = getThirdAdeptImplement(character);
        if (thirdAdept) out.push({ name: `Adept Benefit (${label(thirdAdept)})`, level: INTENSE_IMPLEMENT_LEVEL });
        const paragon = getParagonImplement(character);
        if (paragon) out.push({ name: `Paragon Benefit (${label(paragon)})`, level: tiers.paragon });
        return out;
    }
    // Champion: Blessed Swiftness (+5 status land Speed) is a chosen blessing, not a class item
    if (className === 'Champion') return hasBlessedSwiftness(character) ? [{ name: 'Blessed Swiftness', level: 3 }] : [];
    // Rogue Avenger racket: only this racket carries rules the sheet needs (the Hunt Prey action); other rackets are handled by dedicated code
    if (className === 'Rogue') return isAvenger(character) ? [{ name: 'Avenger', level: 1 }] : [];
    if (!className || !SPECIALIZATION_FEATURE_CLASSES.has(className)) return [];
    const out: ChosenClassFeature[] = [];
    // Ranger Manifold Edge: the alternate edge replaces the level 1 edge (and its Masterful Hunter benefit, which the alternate does not give)
    const manifold = className === 'Ranger' ? getManifoldEdge(character) : undefined;
    for (const id of getSelectedSpecializationIds(character)) {
        const spec = getSpecializationById(id);
        if (spec && !manifold) out.push({ name: spec.name, level: 1 });
    }
    if (manifold) out.push({ name: manifold.charAt(0).toUpperCase() + manifold.slice(1), level: 1 });
    if (className === 'Ranger' && !manifold) {
        // Masterful Hunter gives a benefit by hunter's edge: one more class feature at level 17
        for (const id of getSelectedSpecializationIds(character)) {
            const edge = getSpecializationById(id)?.name;
            if (edge === 'Flurry' || edge === 'Outwit' || edge === 'Precision') out.push({ name: `Masterful Hunter (${edge})`, level: 17 });
        }
    }
    if (className === 'Kineticist') {
        for (const level of KINETICIST_GATES_THRESHOLD_LEVELS) {
            const threshold = character.kineticistJunctions?.[level];
            if (threshold?.choice !== 'fork_the_path' || !threshold.newElementGateId) continue;
            const spec = getSpecializationById(threshold.newElementGateId);
            if (spec) out.push({ name: spec.name, level });
        }
    }
    if (className === 'Inventor') {
        // Solo quelle che hanno effetto (una non più valida o ripetuta resta salvata e non conta)
        for (const m of getActiveInventorModifications(character)) out.push({ name: m.name, level: m.level });
    }
    return out;
}

/** Element of a gate class feature name ("Air Gate" -> "air"). */
function gateElement(name: string): string | undefined {
    return name.match(/^(air|earth|fire|metal|water|wood) gate$/i)?.[1].toLowerCase();
}

/** `junction:<element>:<kind>` from a junction id (`air_gate_elemental_resistance` -> `junction:air:resistance`). */
function junctionOption(id: string): string | undefined {
    const m = id.match(/^([a-z]+)_(?:gate_)?(impulse_junction|aura_junction|critical_blast|elemental_resistance|skill_junction)$/);
    if (!m) return undefined;
    const kind = ({ impulse_junction: 'impulse', aura_junction: 'aura', critical_blast: 'critical', elemental_resistance: 'resistance', skill_junction: 'skill' } as Record<string, string>)[m[2]];
    return `junction:${m[1]}:${kind}`;
}

export interface ClassChoiceFacts {
    /** Single-valued ChoiceSet roll options: `kinetic-gate:initial` -> `single-gate`, `armor-innovation` -> `power-suit` */
    choiceOptions: Record<string, string>;
    /** Roll options that are on (`junction:air:resistance`, the innovation armor id atom) */
    rollOptions: string[];
}

/**
 * The innovation armor is worn: an Armor Innovation inventor in its innovation armor. The innovation is unique
 * medium armor of level 0 (Foundry allowedDrops: Power Suit, Subterfuge Suit, or other innovation armor statistics
 * the inventor has access to), so ordinary medium armor (breastplate, chain mail...) does not count.
 */
export function wearsInnovationArmor(character: Character): { worn: boolean; suit?: string } {
    // The innovation of the Inventor class, first or (Dual Class) second
    const isArmorInnovation = getChosenClassFeatures(viewForClass(character, 'Inventor')).some(f => slugOf(f.name) === 'armor-innovation');
    const armor = isArmorInnovation && character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
    if (!armor || armor.category !== 'medium') return { worn: false };
    const slug = slugOf(armor.name);
    const known = INNOVATION_SUITS.has(slug);
    if (!known && !(String(armor.rarity).toLowerCase() === 'unique' && (armor.level ?? 0) <= 0)) return { worn: false };
    return { worn: true, suit: known ? slug : undefined };
}

/** Suit of the innovation armor currently equipped (Power Suit / Subterfuge Suit), when known. */
export function getInnovationSuit(character: Character): 'power' | 'subterfuge' | undefined {
    const { suit } = wearsInnovationArmor(character);
    return suit === 'power-suit' ? 'power' : suit === 'subterfuge-suit' ? 'subterfuge' : undefined;
}

export function getClassChoiceFacts(character: Character): ClassChoiceFacts {
    const choiceOptions: Record<string, string> = {};
    const rollOptions: string[] = [];
    const className = character.classId ? getClassNameById(character.classId) : undefined;

    if (className === 'Kineticist') {
        const gates = getSelectedSpecializationIds(character).map(id => getSpecializationById(id)?.name).filter((n): n is string => !!n);
        const dual = character.kineticistGateMode ? character.kineticistGateMode === 'dual' : gates.length > 1;
        choiceOptions['kinetic-gate:initial'] = dual ? 'dual-gate' : 'single-gate';
        if (gates[0]) choiceOptions['kinetic-gate:first-element'] = slugOf(gates[0]);
        if (dual && gates[1]) choiceOptions['kinetic-gate:second-element'] = slugOf(gates[1]);
        // Single Gate: the impulse junction of the element comes with the gate (the gate's own RollOption sets it)
        for (const id of character.kineticistJunctions?.baseJunctions || []) {
            const o = junctionOption(id);
            if (o) rollOptions.push(o);
        }
        for (const level of KINETICIST_GATES_THRESHOLD_LEVELS) {
            if (level > character.level) continue;
            const threshold = character.kineticistJunctions?.[level];
            if (threshold?.choice !== 'expand_the_portal') continue;
            for (const id of threshold.junctionIds || []) {
                const o = junctionOption(id);
                if (o) rollOptions.push(o);
            }
        }
        const first = gates[0] ? gateElement(gates[0]) : undefined;
        if (first && !dual) rollOptions.push(`junction:${first}:impulse`);
    }

    if (className === 'Inventor') {
        const { worn, suit } = wearsInnovationArmor(character);
        if (worn) {
            rollOptions.push('armor:id:{actor|flags.system.innovationId}');
            if (suit) choiceOptions['armor-innovation'] = suit;
        }
        // Enhanced Resistance boosts one resistance modification of the armor: the first one taken
        const owned = getActiveInventorModifications(character).map(m => slugOf(m.name));
        const resistance = owned.find(s => RESISTANCE_MODIFICATIONS.has(s));
        if (resistance) choiceOptions['enhanced-resistance'] = resistance;
    }

    return { choiceOptions, rollOptions: [...new Set(rollOptions)] };
}

/**
 * Hybrid-study effects on the Arcane Cascade extra damage (Foundry text of each study), as extra FlatModifiers on top of
 * the base 1/2/3: the study "increases the extra damage" to a higher tier, so the rule adds the difference.
 * The conditions of the study are toggles/roll options the player confirms (never always on):
 *   - Laughing Shadow: 3/5/7 against an off-guard target with a hand free (Foundry: `gte hands-free:but-really 1`, which also counts a Free-Hand
 *     weapon as held; the number comes from the weapons and shield held, handsFree.ts, minus one with the "object in hand" toggle).
 *   - Aloof Firmament: 4/6/8 on the next Strike after flying or jumping, one-handed sword, other hand free.
 *   - Twofold Tine: 2/4/6 on the other melee weapon after a melee Strike (toggle; applies to the weapon being rolled).
 * Sparkling Targe: the raised shield's circumstance bonus to AC also applies to saves against magic (roll option).
 */
function getMagusStudyCascadeRules(character: Character, base: number, damageType: string): Array<Record<string, unknown>> {
    const slug = getMagusStudyData(character)?.slug;
    const tiers: Record<string, { values: [number, number, number]; predicate: unknown[]; id: string }> = {
        'laughing-shadow': { values: [3, 5, 7], id: 'laughing-shadow', predicate: ['target:condition:off-guard', { gte: ['hands-free:but-really', 1] }] },
        'aloof-firmament': { values: [4, 6, 8], id: 'aloof-firmament', predicate: ['self:effect:aloof-firmament-leap', { gte: ['hands-free:but-really', 1] }, 'item:group:sword'] },
        'twofold-tine': { values: [2, 4, 6], id: 'twofold-tine', predicate: ['self:effect:twofold-tine-intensified'] },
    };
    const out: Array<Record<string, unknown>> = [];
    const tier = slug ? tiers[slug] : undefined;
    if (tier) {
        const target = tier.values[Math.min(2, Math.max(0, base - 1))];
        if (target > base) {
            out.push({
                key: 'FlatModifier', selector: 'melee-strike-damage', slug: `${tier.id}-cascade-extra-damage`,
                ...(damageType === 'weapon-damage' ? {} : { damageType }),
                value: target - base,
                predicate: ['self:effect:arcane-cascade', ...tier.predicate],
            });
        }
    }
    if (slug === 'sparkling-targe' && isShieldRaised(character)) {
        const shield = character.equippedShield ? getShields().find(sh => sh.id === character.equippedShield) : undefined;
        out.push({
            key: 'FlatModifier', selector: 'saving-throw', type: 'circumstance', slug: 'sparkling-targe-shield-saves',
            // Dual Class with a Thaumaturge: the broken shield implement is still raised, with one less
            value: Math.max(0, getShieldAcBonus(character, shield) - (isBrokenShieldImplement(character) ? 1 : 0)),
            predicate: ['self:effect:arcane-cascade', 'self:shield:raised', 'defend-against-magic'],
        });
    }
    return out;
}

/**
 * Rules added to a class feature where the Foundry item misses them or keeps them on an effect item the sheet
 * does not load: keyed by class feature slug, built for the character (level-based values from the progressions).
 *   (Precise Strike needs no panache: Foundry's own rules apply as they are; the requirement was the Legacy APG text.)
 *   - Arcane Cascade: the stance's extra melee Strike damage (Stance: Arcane Cascade), 1/2/3 by level. Its type is
 *     force by default (the Remaster stance); the player can choose another one (`arcaneCascadeDamageType`:
 *     the type of the last spell cast, or `weapon-damage` for the weapon's own type).
 *   - Overdrive: extra Strike damage (Effect: Overdrive): half Int on a success, Int on a critical success,
 *     +1/+2/+3 with expert/master/legendary overdrive.
 */
const RANK_OF: Record<string, number> = { untrained: 0, trained: 1, expert: 2, master: 3, legendary: 4 };

/** Proficiency rank (0 untrained .. 4 legendary) of a skill by slug, 'perception' included. */
function skillRankOf(character: Character, skill: string): number {
    if (skill === 'perception') return RANK_OF[character.perception] ?? 0;
    return RANK_OF[character.skills?.find(s => slugOf(s.name) === skill)?.proficiency ?? 'untrained'] ?? 0;
}

/**
 * Rank with the worn armor (unarmored when none): Masterful Hunter (Outwit). A rule can give a rank with ONE armor (armorItemProficiency.ts):
 * it is read from the AC proficiency the recalculation stored. Asking that module here would loop: it builds the sheet facts, which read these rules.
 */
function wornArmorRank(character: Character): number {
    const armor = getAlteredWornArmor(character);
    const ofCategory = RANK_OF[character.armorProficiencies?.find(p => p.category === (armor?.category || 'unarmored'))?.proficiency ?? 'untrained'] ?? 0;
    return armor ? Math.max(ofCategory, RANK_OF[character.armorClass?.proficiency ?? 'untrained'] ?? 0) : ofCategory;
}

/**
 * Class features whose Foundry rules the sheet replaces by supplement rules: Hunt Prey (the Foundry item only grants
 * the action) and Masterful Hunter (Outwit / Precision), whose AdjustModifier / DamageAlteration the pipeline does not read.
 */
const SUPPLEMENT_ONLY = new Set(['hunt-prey', 'avenger', 'masterful-hunter-outwit', 'masterful-hunter-precision', 'vindicator']);

/** The Foundry rule of this class feature is not used (replaced by getClassFeatureSupplementRules). */
export function isClassFeatureRuleReplaced(slug: string, rule: { key?: unknown; value?: unknown }, character: Character): boolean {
    if (SUPPLEMENT_ONLY.has(slug)) return true;
    if (slug === 'implements-empowerment' && rule.key === 'FlatModifier') {
        // Exclude the shield implement itself. The actual grip (including weapons
        // requiring both hands) and the other wielded copies come from the sheet.
        const shield = character.equippedShield && getThaumaturgeImplements(character).includes('shield');
        const hands = getHandsFreeCounts(shield ? { ...character, equippedShield: undefined } : character);
        return hands.free < 1 || character.activeToggles?.includes('held-object') === true;
    }
    // Both save bonuses already use the shield actually raised on the sheet, including a broken implement.
    if ((slug === 'adept-benefit-shield' || slug === 'sparkling-targe') && rule.key === 'FlatModifier'
        && rule.value === '@actor.system.attributes.shield.ac') return true;
    // Outwit: its +2 / +1 are rebuilt by Masterful Hunter (Outwit) from level 17 (+4 / +2 by rank)
    // (Manifold Edge's Outwit has no Masterful Hunter: its own rules stay)
    return slug === 'outwit' && rule.key === 'FlatModifier' && character.level >= 17 && !getManifoldEdge(character);
}

const HUNTED = ['self:effect:hunt-prey'];
const OUTWIT_RK_SKILLS = ['arcana', 'crafting', 'medicine', 'nature', 'occultism', 'religion', 'society'];

export function getClassFeatureSupplementRules(slug: string, character: Character): Array<Record<string, unknown>> {
    switch (slug) {
        case 'cause': {
            // Extra spirit damage on Strikes against the creature that triggered the reaction (Selfish Shield / Iron Command: 1/2/3, Destructive
            // Vengeance doubled), until the end of your next turn. Gruesome Strike (12) doubles it once. The trigger is at the table: toggle manuale.
            const rules: Array<Record<string, unknown>> = [];
            const extra = getReactionBonusDamage(character);
            if (extra > 0) {
                const gruesome = character.level >= 12 && hasChampionFeatSlug(character, 'gruesome-strike');
                rules.push({ key: 'FlatModifier', selector: 'strike-damage', damageType: 'spirit', slug: 'champions-extra-damage', value: extra, predicate: ['self:effect:champions-extra-damage', ...(gruesome ? [{ not: 'self:effect:gruesome-strike' }] : [])] });
                if (gruesome) rules.push({ key: 'FlatModifier', selector: 'strike-damage', damageType: 'spirit', slug: 'champions-extra-damage', value: extra * 2, predicate: ['self:effect:champions-extra-damage', 'self:effect:gruesome-strike'] });
            }
            // Selfish Shield: resistance to the triggering damage (2 + half level, or Cha + half level with Relentless Reaction)
            if (getChampionReactionType(character) === 'selfish-shield') {
                rules.push({ key: 'Resistance', type: 'all-damage', value: getReactionResistance(character), predicate: ['self:effect:selfish-shield'] });
            }
            return rules;
        }
        case 'arcane-cascade': {
            // 'weapon-damage': no damageType, the breakdown line then uses the weapon's own type
            const chosen = character.arcaneCascadeDamageType || 'force';
            const base = getProgressionValue<number>('arcane-cascade-damage', character.level) ?? 1;
            const rules: Array<Record<string, unknown>> = [{
                key: 'FlatModifier', selector: 'melee-strike-damage', slug: 'arcane-cascade-extra-damage',
                ...(chosen === 'weapon-damage' ? {} : { damageType: chosen }),
                value: base,
                predicate: ['self:effect:arcane-cascade'],
            }];
            // Resistance to spell damage equal to the extra damage (1/2/3). Custom types are always conditional on the sheet.
            rules.push({
                key: 'Resistance', type: 'custom', label: 'PF2E.IWR.Custom.SpellDamage', value: base,
                predicate: ['self:effect:arcane-cascade'],
            });
            rules.push(...getMagusStudyCascadeRules(character, base, chosen));
            return rules;
        }
        case 'overdrive': {
            const tier = 'ternary(gte(@actor.level,15),3,ternary(gte(@actor.level,7),2,ternary(gte(@actor.level,3),1,0)))';
            return [
                { key: 'FlatModifier', selector: 'strike-damage', slug: 'overdrive', value: `floor(@actor.abilities.int.mod/2) + ${tier}`, predicate: ['self:effect:overdrive-success', { not: 'self:effect:overdrive-critical-success' }] },
                { key: 'FlatModifier', selector: 'strike-damage', slug: 'overdrive', value: `@actor.abilities.int.mod + ${tier}`, predicate: ['self:effect:overdrive-critical-success'] },
            ];
        }
        case 'on-the-case':
            // Pursue a Lead: +1 circumstance (+2 with Investigator Expertise, level 9) to Perception and skill checks
            // that advance an active investigation. The GM decides which checks qualify: the player ticks the toggle.
            return [{
                key: 'FlatModifier', selector: ['perception', 'skill-check'], type: 'circumstance', slug: 'pursue-a-lead',
                value: 'ternary(gte(@actor.level,9),2,1)', predicate: ['self:effect:pursue-a-lead'],
            }];
        // Aura Junction (Air / Water): la regola `Aura` di Foundry da' l'effetto anche al cineticista; la legge in generale auraSelfEffects.ts
        // (activeRules.ts), col predicato della regola (aura cinetica accesa + giunzione scelta): niente caso speciale qui.
        case 'hunt-prey': {
            // Hunt Prey action: +2 circumstance to Perception when you Seek and to Survival when you Track your prey;
            // Masterful Hunter (level 17): +4 with master proficiency in that skill
            const masterful = character.level >= 17;
            const bonus = (skill: string) => (masterful && skillRankOf(character, skill) >= 3 ? 4 : 2);
            return [
                { key: 'FlatModifier', selector: 'perception', slug: 'hunt-prey-seek', type: 'circumstance', value: bonus('perception'), predicate: [...HUNTED, 'action:seek', 'target:mark:hunted-prey'] },
                { key: 'FlatModifier', selector: 'survival', slug: 'hunt-prey-track', type: 'circumstance', value: bonus('survival'), predicate: [...HUNTED, 'action:track', 'target:mark:hunted-prey'] },
            ];
        }
        case 'avenger': {
            // Avenger racket gives the Hunt Prey action instead of Surprise Attack: +2 circumstance to Seek / Track your prey
            // (no Masterful Hunter for the Rogue)
            return [
                { key: 'FlatModifier', selector: 'perception', slug: 'hunt-prey-seek', type: 'circumstance', value: 2, predicate: [...HUNTED, 'action:seek', 'target:mark:hunted-prey'] },
                { key: 'FlatModifier', selector: 'survival', slug: 'hunt-prey-track', type: 'circumstance', value: 2, predicate: [...HUNTED, 'action:track', 'target:mark:hunted-prey'] },
            ];
        }
        case 'vindicator':
            // Vindication edge: +1 status (+2 with Masterful Hunter, level 17) to spell attack rolls against the hunted prey.
            // The prey is not tracked: optional modifier with Hunt Prey active. The saves penalty of the prey is a reminder.
            return [{ key: 'FlatModifier', selector: 'spell-attack', slug: 'vindication-spell-attack', type: 'status', value: character.level >= 17 ? 2 : 1, predicate: [...HUNTED, 'target:mark:hunted-prey'] }];
        case 'masterful-hunter-outwit': {
            // +2 -> +4 per skill with master proficiency (Recall Knowledge: the skill used); AC +1 -> +2 with master armor
            const prey = [...HUNTED, 'target:mark:hunted-prey'];
            const rules: Array<Record<string, unknown>> = [];
            for (const skill of ['deception', 'intimidation', 'stealth']) {
                rules.push({ key: 'FlatModifier', selector: skill, slug: 'outwit', type: 'circumstance', value: skillRankOf(character, skill) >= 3 ? 4 : 2, predicate: prey });
            }
            for (const skill of OUTWIT_RK_SKILLS) {
                rules.push({ key: 'FlatModifier', selector: skill, slug: 'outwit', type: 'circumstance', value: skillRankOf(character, skill) >= 3 ? 4 : 2, predicate: [...prey, 'action:recall-knowledge'] });
            }
            // Lore skills: the rank of each Lore is not known per roll, so +2
            rules.push({ key: 'FlatModifier', selector: 'lore-skill-check', slug: 'outwit', type: 'circumstance', value: 2, predicate: [...prey, 'action:recall-knowledge'] });
            rules.push({ key: 'FlatModifier', selector: 'ac', slug: 'outwit', type: 'circumstance', value: wornArmorRank(character) >= 3 ? 2 : 1, predicate: [...HUNTED, 'origin:mark:hunted-prey'] });
            return rules;
        }
        case 'masterful-hunter-precision': {
            // Second hit of the round on the prey: 1d8 precision (2d8 at 19); third hit from level 19: 1d8
            const prey = [...HUNTED, 'target:mark:hunted-prey'];
            const rules: Array<Record<string, unknown>> = [
                { key: 'DamageDice', selector: 'strike-damage', category: 'precision', diceNumber: character.level >= 19 ? 2 : 1, dieSize: 'd8', slug: 'precision-second-hit', predicate: [...prey, 'hit:second-in-round'] },
            ];
            if (character.level >= 19) rules.push({ key: 'DamageDice', selector: 'strike-damage', category: 'precision', diceNumber: 1, dieSize: 'd8', slug: 'precision-third-hit', predicate: [...prey, 'hit:third-in-round'] });
            return rules;
        }
        case 'initiate-benefit-lantern': {
            // Lantern aura: +1 status to visual Perception checks and to Recall Knowledge against creatures in the aura.
            // The aura/position is not modelled: the player turns it on at the table (situational toggle).
            const p = ['implement:lantern:equipped', 'self:effect:lantern-aura'];
            return [
                { key: 'FlatModifier', selector: 'perception', slug: 'lantern-aura-perception', type: 'status', value: 1, predicate: [...p, 'item:trait:visual'] },
                { key: 'FlatModifier', selector: 'skill-check', slug: 'lantern-aura-recall-knowledge', type: 'status', value: 1, predicate: [...p, 'action:recall-knowledge'] },
            ];
        }
        case 'exploit-vulnerability': {
            // Personal Antithesis: the target gains weakness 2 + half your level against your unarmed and weapon Strikes.
            // The target and its weakness are not modelled: the player turns it on at the table (situational toggle).
            // (The mortal weakness amount depends on the creature, so it has no toggle.)
            return [{
                key: 'FlatModifier', selector: 'strike-damage', slug: 'personal-antithesis',
                value: '2 + floor(@actor.level/2)', predicate: ['self:effect:personal-antithesis'],
            }];
        }
        case 'intensify-vulnerability': {
            // «You gain the intensified vulnerability benefit from one of the implements you're holding, which lasts until the beginning of
            // your next turn» (Dark Archive). The target is not modelled: one toggle per implement owned, off again at your turn start
            // (turnEffects.ts). Only the benefits that change a number of the sheet; the others stay text in the Thaumaturge window.
            const implement = new Set(getThaumaturgeImplements(character));
            const toggled = (id: string) => [`implement:${id}:equipped`, `self:effect:intensify-${id}`];
            const rules: Array<Record<string, unknown>> = [];
            if (implement.has('amulet')) rules.push({ key: 'FlatModifier', selector: ['ac', 'saving-throw'], slug: 'intensify-amulet', type: 'status', value: 2, predicate: toggled('amulet') });
            if (implement.has('weapon')) rules.push({ key: 'FlatModifier', selector: 'attack', slug: 'intensify-weapon', type: 'status', value: 2, predicate: toggled('weapon') });
            // «the status bonuses from the lantern's initiate benefit increase to +2»: with its aura off there is nothing to raise. The aura
            // is checked here and not in the predicate, where its atom would repeat the +2 under the aura's own row of the panel
            if (implement.has('lantern') && isToggleOn(character, 'self:effect:lantern-aura')) {
                rules.push({ key: 'FlatModifier', selector: 'perception', slug: 'intensify-lantern-perception', type: 'status', value: 2, predicate: [...toggled('lantern'), 'item:trait:visual'] });
                rules.push({ key: 'FlatModifier', selector: 'skill-check', slug: 'intensify-lantern-recall-knowledge', type: 'status', value: 2, predicate: [...toggled('lantern'), 'action:recall-knowledge'] });
            }
            // «1d6 persistent poison damage (or 2d6 on a critical hit)»: persistent damage doubles on a critical hit
            if (implement.has('censer')) rules.push({ key: 'DamageDice', selector: 'strike-damage', slug: 'intensify-censer', category: 'persistent', damageType: 'poison', diceNumber: 1, dieSize: 'd6', predicate: toggled('censer') });
            return rules;
        }
        case 'adept-benefit-shield': {
            // Shield adept: while the shield implement is raised, status bonus to saves against spells and magic effects
            // equal to the shield's circumstance bonus to AC (Shield Raised comes from the sheet; "magical" is the roll's).
            const shield = character.equippedShield ? getShields().find(s => s.id === character.equippedShield) : undefined;
            // the AC's own number: one less while the implement is broken, down to nothing
            const value = shield ? getRaisedShieldAcBonus(character, shield) : 0;
            if (!value) return [];
            return [{
                key: 'FlatModifier', selector: 'saving-throw', slug: 'shield-adept-magic-saves', type: 'status',
                value, predicate: ['implement:shield:equipped', 'self:shield:raised', 'item:magical'],
            }];
        }
        case 'initiate-benefit-regalia':
            // Adept replaces the fear check with a mental check on the same aura.
            if (hasImplementAdeptBenefit(character, 'regalia')) return [];
            return [{
                key: 'FlatModifier', selector: 'saving-throw', slug: 'regalia-fear-saves', type: 'status', value: 1,
                predicate: ['implement:regalia:equipped', 'self:effect:regalia-aura', 'item:trait:fear'],
            }];
        case 'adept-benefit-regalia': {
            // Regalia adept: the courage aura gives you and your allies in it a status bonus to damage rolls (+2, +3 from 11th, +4 from 17th)
            // The initiate +1 circumstance to Deception/Diplomacy/Intimidation becomes +2 in each skill with master proficiency
            // (same type: the higher one applies); the +1 status of the aura now covers every save against mental effects.
            const rules: Array<Record<string, unknown>> = [{
                key: 'FlatModifier', selector: 'strike-damage', slug: 'regalia-adept-courage', type: 'status',
                value: 'ternary(gte(@actor.level,17),4,ternary(gte(@actor.level,11),3,2))',
                predicate: ['implement:regalia:equipped', 'self:effect:regalia-aura'],
            }, {
                key: 'FlatModifier', selector: 'saving-throw', slug: 'regalia-adept-mental-saves', type: 'status', value: 1,
                predicate: ['implement:regalia:equipped', 'self:effect:regalia-aura', 'item:trait:mental'],
            }];
            for (const skill of ['deception', 'diplomacy', 'intimidation']) {
                rules.push({
                    key: 'FlatModifier', selector: `skill-${skill}`, slug: `regalia-adept-${skill}`, type: 'circumstance', value: 2,
                    predicate: ['implement:regalia:equipped', `skill:${skill}:rank:3`],
                });
            }
            return rules;
        }
        case 'adept-benefit-tome': {
            // Tome adept: after a successful Recall Knowledge at the start of the turn, +1 circumstance to the next attack roll
            // against that creature (Paragon: to all attack rolls until the start of your next turn). The check and the target
            // are played at the table: situational toggle.
            return [{
                key: 'FlatModifier', selector: 'attack', slug: 'tome-adept-attack', type: 'circumstance',
                value: 1, predicate: ['implement:tome:equipped', 'self:effect:tome-adept'],
            }];
        }
        case 'grave-spells':
            return graveSpellSupplementRules(character);
        case 'seer':
            // +1/+2/+3 status to AC and saves against haunts, spirits and incorporeal undead (level 9 / 17): the player ticks it when it applies
            return [{
                key: 'FlatModifier', selector: ['ac', 'saving-throw'], type: 'status', slug: 'seer-defense-bonus-manual',
                value: 'ternary(gte(@actor.level,17),3,ternary(gte(@actor.level,9),2,1))',
                predicate: ['self:effect:seer-defense'],
            }];
        case 'commanders-banner':
            // Aura 30 ft: +1 status bonus to Will saves and DCs against fear effects (Foundry has only the Aura/effect UUID).
            // Optional on the roll (item:trait:fear), and only while the banner toggle (the Foundry RollOption) is on.
            return [{
                key: 'FlatModifier', selector: 'will', type: 'status', value: 1, slug: 'commanders-banner-fear',
                predicate: ['commanders-banner', 'item:trait:fear', { not: 'feat:glorious-banner' }],
            }];
        default:
            return [];
    }
}

/** Extra predicate atoms required by some Foundry class-feature rules (by class feature slug and rule key). */
const EXTRA_PREDICATES: Record<string, Partial<Record<string, string[]>>> = {
    // Hunter's edges: Foundry only keys them on the target (`target:mark:hunted-prey`); the sheet adds Hunt Prey itself
    'flurry': { MultipleAttackPenalty: ['self:effect:hunt-prey'] },
    'masterful-hunter-flurry': { MultipleAttackPenalty: ['self:effect:hunt-prey'] },
    'outwit': { FlatModifier: ['self:effect:hunt-prey'] },
};

/** The rule with the extra atoms of EXTRA_PREDICATES added to its predicate (same object when nothing to add). */
export function patchClassFeatureRule<T extends { key?: unknown; predicate?: unknown; value?: unknown; slug?: unknown }>(slug: string, rule: T, character?: Character): T {
    // Paragon Benefit (Tome): the Recall Knowledge bonus of holding the tome goes from +1 to +2 (Foundry AdjustModifier upgrade)
    if (slug === 'initiate-benefit-tome' && rule.key === 'FlatModifier' && rule.slug === 'tome-recall-knowledge' && character && hasParagonBenefit(character, 'tome')) {
        return { ...rule, value: 2 };
    }
    // Enhanced Resistance: "adds your full level, instead of half your level" to the resistance, so Harmonic Oscillator
    // and Metallic Reactance (3 + half level) become 3 + level; the Foundry formulas drop the +3 (`@actor.level`).
    // Phlogistonic Regulator (half level -> level) and Otherworldly Protection (`@actor.level + 3`) are already right.
    if (slug === 'enhanced-resistance' && rule.key === 'Resistance' && typeof rule.value === 'string' && /^@actor\.level(?!\s*\+\s*3)/.test(rule.value)) {
        const preds = JSON.stringify(rule.predicate ?? []);
        if (preds.includes('enhanced-resistance:harmonic-oscillator') || preds.includes('enhanced-resistance:metallic-reactance')) {
            return { ...rule, value: rule.value.replace('@actor.level', '3 + @actor.level') };
        }
    }
    const extra = EXTRA_PREDICATES[slug]?.[String(rule.key)];
    if (!extra) return rule;
    const base = rule.predicate === undefined ? [] : Array.isArray(rule.predicate) ? rule.predicate : [rule.predicate];
    return { ...rule, predicate: [...base, ...extra] };
}

/**
 * Level-dependent value of a class-feature rule that Foundry expresses with a second feature:
 * Swashbuckler Expertise (level 9) raises the Stylish Combatant skill bonus (AdjustModifier upgrade) from +1 to +2.
 */
export function adjustClassFeatureRuleValue<T extends { key?: unknown; slug?: unknown; value?: unknown }>(slug: string, rule: T, character: Character): T {
    if (slug === 'stylish-combatant' && rule.key === 'FlatModifier' && rule.slug === 'stylish-combatant-skill' && character.level >= 9) {
        return { ...rule, value: 2 };
    }
    return rule;
}
