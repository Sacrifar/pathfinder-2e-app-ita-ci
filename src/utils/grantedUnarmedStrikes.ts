/**
 * Unarmed Strikes granted by the character's ancestry, heritage and feats (Foundry `Strike` rule elements):
 * Clawed Catfolk's claw, Strongjaw Kobold's jaws, tusks, tails... They are built-in attacks like the Fist (never
 * stored in `equipment`) and feed the same attack/damage pipeline: unarmed proficiency, handwraps runes, weapon
 * group mastery (brawling), weapon specialization.
 *
 * Stance Strikes (Clawdancer's Claw Stance / Talon Stance) are not rule elements on the feat itself (the Foundry
 * stance effect is a separate item), so they live in `STANCE_STRIKES`. They only exist while the stance is on:
 * the stance is a toggle stored in `character.activeToggles` (`stance:<slug>`), and only one stance can be on.
 */

import type { Character } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getFeatById } from '../data/pf2e-loader';
import { FOURBERIE_STANCE } from './wieldedWeapons';
import { clearOtherStances, endStance, hasStanceCard } from './stanceState';
import { getEffectByName } from '../data/effectLibrary';
import { isHeritageKeyed, luminousSpark } from './featChoiceParsing';
import { isSpriteCharacter } from './originGrants';
import { hasThrowingShieldFitted } from './throwingShield';
import { getUnarmedStrikes as getWerecreatureUnarmedStrikes } from './werecreatureArchetype';
import { getEffectiveFeats } from './featSlotUsage';
import { getAnimalInstinctStrikes } from './barbarianAnimalInstinct';
import { getAnimalFeatureStrikes } from './rangerFeatEffects';
import { getBestialPhysiqueStrikes } from './alchemistPhysicalMutagens';
import { type ActiveRule, buildSheetFacts, evaluateSheetPredicate, factsForRule, foundrySlug, getActiveRules, heritageGrantedStrikeFeatures, resolveSelectionRef, storedChoiceSelections } from './activeRules';
import { applyGrantedStrikeAlterations } from './grantedStrikeAlterations';
import { applyDynamoModular } from './dinamoModular';
import { evaluateFormula, type FormulaContext } from './formulaEvaluator';
import { isPersistentWeaponRule } from './weaponFormula';
import { featRuleAwaitsPick } from './ruleValues';
import { weaponToggledFlatDamage } from './weaponOwnRules';
import { getEffectiveToggles } from './situationalToggles';

export interface StanceStrikeDef {
    /** Toggle id stored in `activeToggles` */
    toggle: string;
    name: string;
    nameIt: string;
    /** Name of the feat that grants the stance */
    grantedBy: string;
    /** AC while the stance is on (Crane +1 circumstance, Mountain +4 item and Dexterity cap 0) */
    ac?: { circumstance?: number; item?: number; status?: number; dexCap?: number };
    /** Feet taken off every Speed while the stance is on (Mountain Stance 5) */
    speedPenalty?: number;
    /**
     * `false`: the stance ADDS its Strike and leaves the others (Stonestrike Stance: «allowing you to make stonestrike attacks», no «only»). Default `true`: the stance's Strikes are the only
     * ones you can make (Monk stances, Claw / Talon Stance: «the only Strikes you can make are…»).
     */
    exclusive?: boolean;
    strike: {
        rangeMax?: number;
        id: string;
        name: string;
        nameIt: string;
        damage: string;
        damageType: string;
        group: string;
        traits: string[];
    };
}

export const STANCE_STRIKES: StanceStrikeDef[] = [
    {
        toggle: 'stance:vitality-manipulating-stance', name: 'Vitality-Manipulating Stance', nameIt: 'Posizione che Manipola la Vitalità',
        grantedBy: 'Vitality-Manipulating Stance', exclusive: false,
        strike: { id: 'stance-vitality-blast', name: 'Vitality Blast', nameIt: 'Esplosione di Vitalità', damage: '1d4', damageType: 'void', group: '', rangeMax: 30, traits: ['unarmed', 'versatile-vitality'] },
    },
    {
        toggle: 'stance:claw-stance', name: 'Claw Stance', nameIt: "Posizione dell'Artiglio", grantedBy: 'Clawdancer Dedication',
        strike: { id: 'stance-frenzied-claw', name: 'Frenzied Claw', nameIt: 'Artiglio Frenetico', damage: '1d6', damageType: 'slashing', group: 'brawling', traits: ['agile', 'finesse', 'grapple', 'unarmed', 'versatile-p'] },
    },
    {
        toggle: 'stance:talon-stance', name: 'Talon Stance', nameIt: 'Posizione del Rapace', grantedBy: 'Clawdancer Dedication',
        strike: { id: 'stance-spinning-talon', name: 'Spinning Talon', nameIt: 'Sperone Rotante', damage: '1d8', damageType: 'slashing', group: 'brawling', traits: ['finesse', 'sweep', 'unarmed'] },
    },
    // Stone Brawler (Dedication): the stance the dedication grants (action Stonestrike Stance; the effect «Stance: Stonestrike Stance» has the Strike rule `slug: stonestrike`):
    // «You enter the stance of unyielding stone … allowing you to make stonestrike attacks. These deal 1d8 bludgeoning damage, are in the brawling group, and have the forceful, magical,
    // and unarmed traits.» (Requirements: you are standing on the ground). The Strike's slug is its name's (`stonestrike`): Stonebane's `stonestrike-damage` and the `item:slug:stonestrike`
    // of Ore Fists / Adamantine Fists read it.
    {
        toggle: 'stance:stonestrike-stance', name: 'Stonestrike Stance', nameIt: 'Posizione del Colpo di Pietra', grantedBy: 'Stone Brawler Dedication', exclusive: false,
        strike: { id: 'stance-stonestrike', name: 'Stonestrike', nameIt: 'Colpo di Pietra', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['forceful', 'magical', 'unarmed'] },
    },
    // Monk stances (Monk class feats, and the 4th-level Additional Feats of the Martial Artist archetype); rules text from the pf2e data
    {
        toggle: 'stance:crane-stance', name: 'Crane Stance', nameIt: 'Posizione della Gru', grantedBy: 'Crane Stance', ac: { circumstance: 1 },
        strike: { id: 'stance-crane-wing', name: 'Crane Wing', nameIt: 'Ala della Gru', damage: '1d6', damageType: 'bludgeoning', group: 'brawling', traits: ['agile', 'finesse', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:dragon-stance', name: 'Dragon Stance', nameIt: 'Posizione del Drago', grantedBy: 'Dragon Stance',
        strike: { id: 'stance-dragon-tail', name: 'Dragon Tail', nameIt: 'Coda del Drago', damage: '1d10', damageType: 'bludgeoning', group: 'brawling', traits: ['backswing', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:mountain-stance', name: 'Mountain Stance', nameIt: 'Posizione della Montagna', grantedBy: 'Mountain Stance', ac: { item: 4, dexCap: 0 }, speedPenalty: 5,
        strike: { id: 'stance-falling-stone', name: 'Falling Stone', nameIt: 'Pietra Cadente', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['forceful', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:stumbling-stance', name: 'Stumbling Stance', nameIt: 'Posizione Barcollante', grantedBy: 'Stumbling Stance',
        strike: { id: 'stance-stumbling-swing', name: 'Stumbling Swing', nameIt: 'Colpo Barcollante', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['agile', 'backstabber', 'finesse', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:tiger-stance', name: 'Tiger Stance', nameIt: 'Posizione della Tigre', grantedBy: 'Tiger Stance',
        strike: { id: 'stance-tiger-claw', name: 'Tiger Claw', nameIt: 'Artiglio della Tigre', damage: '1d8', damageType: 'slashing', group: 'brawling', traits: ['agile', 'finesse', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:wolf-stance', name: 'Wolf Stance', nameIt: 'Posizione del Lupo', grantedBy: 'Wolf Stance',
        strike: { id: 'stance-wolf-jaw', name: 'Wolf Jaw', nameIt: 'Fauci del Lupo', damage: '1d8', damageType: 'piercing', group: 'brawling', traits: ['agile', 'backstabber', 'finesse', 'nonlethal', 'unarmed'] },
    },
    // More Monk stances (rules text from the pf2e feat descriptions). Not modelled: Speed/save/skill bonuses, resistances, size, rider effects.
    {
        toggle: 'stance:flood-stance', name: 'Flood Stance', nameIt: 'Posizione dell\'Inondazione', grantedBy: 'Flood Stance',
        strike: { id: 'stance-flooded-river', name: 'Flooded River', nameIt: 'Fiume in Piena', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['nonlethal', 'trip', 'unarmed', 'water'] },
    },
    {
        toggle: 'stance:gorilla-stance', name: 'Gorilla Stance', nameIt: 'Posizione del Gorilla', grantedBy: 'Gorilla Stance',
        strike: { id: 'stance-gorilla-slam', name: 'Gorilla Slam', nameIt: 'Schianto del Gorilla', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['backswing', 'forceful', 'grapple', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:rain-of-embers-stance', name: 'Rain of Embers Stance', nameIt: 'Posizione della Pioggia di Braci', grantedBy: 'Rain of Embers Stance', ac: { status: 1 },
        strike: { id: 'stance-fire-talon', name: 'Fire Talon', nameIt: 'Artiglio di Fuoco', damage: '1d4', damageType: 'fire', group: 'brawling', traits: ['agile', 'finesse', 'fire', 'nonlethal', 'unarmed'] },
    },
    {
        toggle: 'stance:reflective-ripple-stance', name: 'Reflective Ripple Stance', nameIt: 'Posizione dell\'Onda Riflessa', grantedBy: 'Reflective Ripple Stance',
        strike: { id: 'stance-flowing-wave', name: 'Flowing Wave', nameIt: 'Onda Fluente', damage: '1d6', damageType: 'bludgeoning', group: 'brawling', traits: ['agile', 'disarm', 'finesse', 'nonlethal', 'trip', 'unarmed', 'water'] },
    },
    {
        toggle: 'stance:rushing-goat-stance', name: 'Rushing Goat Stance', nameIt: 'Posizione della Capra Impetuosa', grantedBy: 'Rushing Goat Stance',
        strike: { id: 'stance-ramming-horn', name: 'Ramming Horn', nameIt: 'Corno Cozzante', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['forceful', 'nonlethal', 'shove', 'unarmed'] },
    },
    {
        toggle: 'stance:stoked-flame-stance', name: 'Stoked Flame Stance', nameIt: 'Posizione della Fiamma Alimentata', grantedBy: 'Stoked Flame Stance',
        strike: { id: 'stance-flashing-spark', name: 'Flashing Spark', nameIt: 'Scintilla Lampeggiante', damage: '1d8', damageType: 'slashing', group: 'brawling', traits: ['forceful', 'nonlethal', 'sweep', 'unarmed'] },
    },
    {
        toggle: 'stance:twisting-petal-stance', name: 'Twisting Petal Stance', nameIt: 'Posizione del Petalo Contorto', grantedBy: 'Twisting Petal Stance',
        strike: { id: 'stance-gale-blossom', name: 'Gale Blossom', nameIt: 'Fiore di Tempesta', damage: '1d6', damageType: 'slashing', group: 'brawling', traits: ['agile', 'finesse', 'nonlethal', 'shove', 'unarmed'] },
    },
    {
        toggle: 'stance:cobra-stance', name: 'Cobra Stance', nameIt: 'Posizione del Cobra', grantedBy: 'Cobra Stance',
        strike: { id: 'stance-cobra-fang', name: 'Cobra Fang', nameIt: 'Zanna di Cobra', damage: '1d4', damageType: 'piercing', group: 'brawling', traits: ['agile', 'deadly-d10', 'finesse', 'unarmed', 'venomous'] },
    },
    {
        toggle: 'stance:ironblood-stance', name: 'Ironblood Stance', nameIt: 'Posizione del Sangue di Ferro', grantedBy: 'Ironblood Stance',
        strike: { id: 'stance-iron-sweep', name: 'Iron Sweep', nameIt: 'Falciata di Ferro', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['nonlethal', 'parry', 'sweep', 'unarmed'] },
    },
    {
        toggle: 'stance:jellyfish-stance', name: 'Jellyfish Stance', nameIt: 'Posizione della Medusa', grantedBy: 'Jellyfish Stance',
        strike: { id: 'stance-stinging-lash', name: 'Stinging Lash', nameIt: 'Sferzata Urticante', damage: '1d6', damageType: 'slashing', group: 'brawling', traits: ['finesse', 'nonlethal', 'reach', 'unarmed'] },
    },
    {
        toggle: 'stance:kaiju-stance', name: 'Kaiju Stance', nameIt: 'Posizione Kaiju', grantedBy: 'Kaiju Stance',
        strike: { id: 'stance-shattering-earth', name: 'Shattering Earth', nameIt: 'Terra in Frantumi', damage: '1d8', damageType: 'bludgeoning', group: 'brawling', traits: ['backswing', 'fatal-d12', 'reach', 'unarmed'] },
    },
    {
        toggle: 'stance:tangled-forest-stance', name: 'Tangled Forest Stance', nameIt: 'Posizione della Foresta Intricata', grantedBy: 'Tangled Forest Stance',
        strike: { id: 'stance-lashing-branch', name: 'Lashing Branch', nameIt: 'Ramo Sferzante', damage: '1d8', damageType: 'slashing', group: 'brawling', traits: ['agile', 'finesse', 'nonlethal', 'unarmed'] },
    },
    // Animist: roots and vines as unarmed attacks (no striking runes; handwraps item bonus and property runes apply). Requirement (Forest/Herbalism Lore on the attuned apparition) is not checked.
    {
        toggle: 'stance:forests-heart', name: "Forest's Heart", nameIt: 'Cuore della Foresta', grantedBy: "Forest's Heart",
        strike: { id: 'stance-forest-roots', name: 'Roots and Vines', nameIt: 'Radici e Rampicanti', damage: '4d8', damageType: 'bludgeoning', group: 'brawling', traits: ['finesse', 'grapple', 'reach-30', 'unarmed'] },
    },
];

/** AC changes of the stance that is on: circumstance and item bonus, and the Dexterity cap if it sets one. */
export function getStanceAcEffects(character: Character): { circumstance: number; item: number; status: number; dexCap?: number } {
    const stance = getActiveStrikeStance(character);
    const ac = stance?.ac;
    let dexCap = ac?.dexCap;
    // Mountain Stronghold raises the Mountain Stance Dexterity cap from +0 to +1, Mountain Quake to +2 (Foundry DexterityModifierCap)
    if (stance?.toggle === 'stance:mountain-stance' && dexCap !== undefined) {
        if (hasFeatNamed(character, 'Mountain Quake')) dexCap = 2;
        else if (hasFeatNamed(character, 'Mountain Stronghold')) dexCap = 1;
    }
    return { circumstance: ac?.circumstance ?? 0, item: ac?.item ?? 0, status: ac?.status ?? 0, dexCap };
}

/** Feet the stance that is on takes off every Speed (0 when none). */
export function getStanceSpeedPenalty(character: Character): number {
    return getActiveStrikeStance(character)?.speedPenalty ?? 0;
}

const BASE_TYPE_IT: Record<string, string> = {
    // Lion's Shield Strike (rule slug `lions-head`): «testa di leone» as in the shield's Italian description; the whole name is a proposal to confirm
    'lions-head': 'Testa di Leone',
    claw: 'Artiglio', jaws: 'Fauci', fangs: 'Zanne', fang: 'Zanna', tusk: 'Zanna', tail: 'Coda', horn: 'Corno', horns: 'Corna', beak: 'Becco',
    talon: 'Sperone', antler: 'Palco', tongue: 'Lingua', pincer: 'Chela', hoof: 'Zoccolo', wing: 'Ala', foot: 'Piede', spine: 'Spina', fist: 'Pugno', thorn: 'Spina', branch: 'Ramo',
    // Morphic Strike (Yaoguai): «Tocco Spirituale» (eidolonTemplates.ts), «Radice» (creatures-summon.json); «Superficie d'Urto» is not in the data: proposed name, to confirm
    'spirit-touch': 'Tocco Spirituale', root: 'Radice', 'striking-surface': 'Superficie d\'Urto',
    // Scalding Spit (Goblin 9): the Strike is the feat's «Sputo Bollente» (translations.ts)
    'boiling-spit': 'Sputo Bollente',
    // Sprite's Spark (Spiritello 1): the Strike is the feat's «Scintilla dello Spiritello» (feats.it.json)
    'sprites-spark': 'Scintilla dello Spiritello',
};

/** English name of a Strike whose slug loses a character the title-casing cannot restore (the apostrophe of «Sprite's Spark») */
const STRIKE_NAME_EN: Record<string, string> = { 'sprites-spark': "Sprite's Spark" };

function titleCase(slug: string): string {
    return slug.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
}

export function hasFeatNamed(character: Pick<Character, 'feats' | 'level' | 'variantRules'>, name: string): boolean {
    const wanted = foundrySlug(name);
    return getEffectiveFeats(character).some(f => {
        if (f.level > character.level) return false;
        const feat = getFeatById(f.featId);
        return !!feat && foundrySlug(feat.name) === wanted;
    });
}

/** i18n key of the hint of a stance button: the exclusive ones say «the only Strikes you can make are its own», the others (Stonestrike Stance) that their Strike is added to the others */
export function stanceHintKey(stance: Pick<StanceStrikeDef, 'exclusive'>): 'weapons.strikeStanceHint' | 'weapons.strikeStanceAddsHint' {
    return stance.exclusive === false ? 'weapons.strikeStanceAddsHint' : 'weapons.strikeStanceHint';
}

/** Stances the character has access to (a feat grants them), in table order. */
export function getAvailableStrikeStances(character: Character): StanceStrikeDef[] {
    return STANCE_STRIKES.filter(s => hasFeatNamed(character, s.grantedBy));
}

/** The stance with Strikes currently on, if any. */
export function getActiveStrikeStance(character: Character): StanceStrikeDef | undefined {
    // The effect card also grants resistances. It is the only control for this stance.
    if (hasStanceCard(character, 'sky-and-heaven-stance')) {
        const rule = getEffectByName('Sky and Heaven Stance')?.rules.find(r => r.key === 'Strike');
        const strike = rule && grantedStrikeFromRule(rule, 'sky-and-heaven-stance');
        if (rule && strike) return {
            toggle: 'stance:sky-and-heaven-stance', name: 'Sky and Heaven Stance', nameIt: 'Posizione di Cielo e Paradiso', grantedBy: 'Sky and Heaven Stance',
            exclusive: rule.replaceAll === true,
            strike: { ...strike, id: 'stance-skyward-slash', name: 'Skyward Slash', nameIt: 'Taglio Celeste' },
        };
    }
    const on = new Set(character.activeToggles || []);
    // The Monk modal tracks its stance in `activeMonkStance` (id = slug of the stance): it counts the same as the sheet toggle
    const monkStanceId = character.activeMonkStance?.stanceId;
    if (monkStanceId) on.add(`stance:${monkStanceId}`);
    return getAvailableStrikeStances(character).find(s => on.has(s.toggle));
}

export function isStrikeStanceActive(character: Character): boolean {
    // Bestial Rage (Animal Instinct) also leaves only the granted Strikes (no weapons, no Fist)
    // Only a stance whose Strikes are the only ones (an exclusive one) leaves the weapons and the Fist out: Stonestrike Stance adds its Strike next to them
    const stance = getActiveStrikeStance(character);
    return (!!stance && stance.exclusive !== false) || getAnimalInstinctStrikes(character).length > 0;
}

export { FOURBERIE_STANCE };

/** Switch a stance on (turning any other Strike stance off) or off. */
export function setStrikeStance(character: Character, toggle: string, on: boolean): Character {
    if (!on) return endStance(character, toggle);
    const cleared = clearOtherStances(character, toggle);
    if (cleared.activeToggles?.includes(toggle)) return cleared;
    return { ...cleared, activeToggles: [...(cleared.activeToggles ?? []), toggle] };
}

/**
 * Strike rules without baseType whose Foundry label is a translation key: name, Italian name and the fields the rule
 * leaves out or gets wrong (Wild Witch's Armaments: the quills deal piercing damage and are in the dart group, per the feat text).
 */
const LABEL_STRIKES: Record<string, { key: string; nameIt: string; damageType?: string; group?: string }> = {
    LivingHair: { key: 'hair', nameIt: 'Capelli' },
    PricklyVine: { key: 'prickly-vine', nameIt: 'Liana Spinosa' },
    StrikeLabel: { key: 'quills', nameIt: 'Aculei', damageType: 'piercing', group: 'dart' },
};
/** Hooded Nagaji (and the Venom Spit ancestry feat's own rule): same label tail as the quills, its own Strike (damage and range come from the rule) */
const VENOM_SPIT_STRIKE: { key: string; nameIt: string; damageType?: string; group?: string } = { key: 'venom-spit', nameIt: 'Sputo Velenoso', group: '' }; // the spit is in no weapon group (no critical specialization)

/** Sterling Dynamo Dedication: the dynamo Strike (the four types are four Strike rules, one on at a time, all labelled `SterlingDynamo.Label`) */
const STERLING_DYNAMO_STRIKE: { key: string; nameIt: string; damageType?: string; group?: string } = { key: 'sterling-dynamo', nameIt: 'Dinamo Sterling' };

/** Id of the Strike a rule gives: the source's slug and the Strike's key (`horns-minotaur` + `horns`); the one place the format is written */
export const grantedStrikeId = (sourceSlug: string, key: string): string => `granted-${sourceSlug}-${key}`;

/** Damage type of a Strike rule: a plain type, or the one the player picked (`{item|flags…rulesSelections.objectDamageType}`); an unmade choice is `untyped`, never the raw text */
function strikeDamageType(raw: string, selections: Record<string, unknown>): string {
    const resolved = resolveSelectionRef(raw, selections);
    return typeof resolved === 'string' && resolved !== '' && !resolved.includes('{') ? resolved : 'untyped';
}

/**
 * Strike rules with a range and no `baseType`, `slug` or `label` (Seedpod, Energy Beam, Foxfire, Core Cannon, the Throwing Shield): Foundry names the
 * Strike after its source, so the key is the source's slug. Only for a Strike WITH a range: the unnamed ones without (the Stone Fist Elixir, which is the
 * Fist) stay out, they would double a Strike. The Torch (`otherTags: improvised`, no weapon of the catalogue) is the exception: its two rules (lit, not lit)
 * name its one improvised Strike after the item.
 */
const SOURCE_NAMED_STRIKES_IT: Record<string, string> = {
    seedpod: 'Baccello', 'energy-beam': 'Raggio di Energia', foxfire: 'Fuoco Volpino', 'core-cannon': 'Cannone del Nucleo', 'throwing-shield': 'Scudo da Lancio',
    // Caustic Nectar (Ardande): the Strike is the feat's «Nettare Caustico» / «Nettare Potente» (translations.ts): «Nettare»
    nectar: 'Nettare',
    // The Torch (an improvised weapon): the Italian name of the item (equipment.it.json)
    torch: 'Torcia',
    // The unarmed attack of the library effect Invoke Offense: the Italian name of the feat (feats.it.json)
    'invoke-offense': "Invocare l'Offesa",
};

const THROWING_SHIELD_SLUG = 'throwing-shield';

/** Dice of a Strike rule: a number, or a formula (Core Cannon: `ternary(lt(@actor.level,20),3,4)`) */
function strikeDice(raw: unknown, level: number): number {
    if (typeof raw === 'number') return raw;
    if (typeof raw !== 'string') return NaN;
    const plain = Number(raw);
    if (Number.isFinite(plain)) return plain;
    // Only a formula on the actor's level (Core Cannon): one on the item (`@item.level`: Moon Frenzy) cannot be decided here and gives no Strike, as before
    if (/@item/.test(raw)) return NaN;
    const value = Number(evaluateFormula(raw, { actor: { level } } as FormulaContext));
    return Number.isInteger(value) && value > 0 ? value : NaN;
}

/** The Strike a rule gives, as a weapon (exported for the tests that feed it the real rule of a feat whose predicate the sheet cannot decide). */
export function grantedStrikeFromRule(rule: Record<string, unknown>, sourceSlug: string, selections: Record<string, unknown> = {}, level = 1): LoadedWeapon | null {
    return ruleToWeapon(rule, sourceSlug, selections, level);
}

function ruleToWeapon(rule: Record<string, unknown>, sourceSlug: string, selections: Record<string, unknown> = {}, level = 1): LoadedWeapon | null {
    if (rule.fist === true) return null; // the Fist is always offered already
    const base = (rule.damage as { base?: { dice?: unknown; die?: unknown; damageType?: unknown } } | undefined)?.base;
    const dice = base ? strikeDice(base.dice, level) : NaN;
    if (!base || !Number.isFinite(dice) || typeof base.die !== 'string' || typeof base.damageType !== 'string') return null;
    const labelTail = typeof rule.label === 'string' ? rule.label.split('.').pop() || '' : '';
    // `StrikeLabel` is the tail of two different labels: the Wild Witch's quills and the Hooded Nagaji's Venom Spit (a ranged poison Strike)
    // (`Label` is the tail of several labels, so the Sterling Dynamo is told by its whole label)
    const labelled = typeof rule.label === 'string' && /Nagaji\.VenomSpit\./.test(rule.label) ? VENOM_SPIT_STRIKE
        : typeof rule.label === 'string' && /SterlingDynamo\.Label$/.test(rule.label) ? STERLING_DYNAMO_STRIKE : LABEL_STRIKES[labelTail];
    const rangeRule = rule.range as { increment?: number | null; max?: number | null } | null | undefined;
    const increment = typeof rangeRule?.increment === 'number' ? rangeRule.increment : undefined;
    const max = typeof rangeRule?.max === 'number' ? rangeRule.max : undefined;
    const hasRange = increment !== undefined || max !== undefined;
    const ownKey = String(rule.baseType ?? rule.slug ?? '') || labelled?.key || foundrySlug(labelTail);
    // The Torch (`otherTags: ["improvised"]`): an item that is itself the weapon, named after its source like the Strikes with a range; improvised, so -2 to the attack roll (getWeaponAttackBonus)
    const improvised = Array.isArray(rule.otherTags) && (rule.otherTags as unknown[]).includes('improvised');
    const key = ownKey || (hasRange || improvised ? sourceSlug : '');
    if (!key) return null;
    // Named after its source (Seedpod, Energy Beam, Core Cannon...): the descriptions say these Strikes «do not add critical specialization effects», so with no
    // group of their own they are in NO group (not the unarmed default `brawling`, which gives a level 5 Monk the effect)
    const sourceNamed = !ownKey;
    // `range.increment`: a range increment (the maximum is six of them); `range.max` alone: a MAXIMUM range with no increments (`rangeIsMax`)
    const range = increment ?? max;
    const rangeIsMax = increment === undefined && max !== undefined;
    const name = STRIKE_NAME_EN[key] ?? titleCase(key);
    // A Strike keeps the category its rule states (the Throwing Shield and the Rod of Razors' flechette, the Lion's Shield and the Unholy Plate are MARTIAL weapons,
    // the Necklace of Knives, the Sparkler and the Eternal Torch SIMPLE ones: the proficiency of that category, not the unarmed one); a rule with none
    // (claws, jaws, spit) or `unarmed` stays unarmed
    const ruleCategory = (rule.category === 'simple' || rule.category === 'martial' || rule.category === 'advanced') ? rule.category : 'unarmed';
    return {
        id: grantedStrikeId(sourceSlug, key),
        name,
        nameIt: BASE_TYPE_IT[key] ?? labelled?.nameIt ?? SOURCE_NAMED_STRIKES_IT[key] ?? name,
        category: ruleCategory,
        group: labelled?.group ?? (typeof rule.group === 'string' ? rule.group : sourceNamed ? '' : 'brawling'),
        damage: `${dice}${base.die}`,
        damageType: labelled?.damageType ?? strikeDamageType(base.damageType, selections),
        traits: withSparkWaterTrait(Array.isArray(rule.traits) ? (rule.traits as string[]) : [], sourceSlug, selections),
        rarity: 'common',
        hands: 0,
        bulk: 0,
        priceGp: 0,
        range: typeof range === 'number' ? range : null,
        ...(rangeIsMax ? { rangeIsMax: true } : {}),
        ...(improvised ? { tags: ['improvised'] } : {}),
        reload: '',
        level: 0,
        description: '',
    };
}

/**
 * Trait of the four Tian Xia sparks (Tian Xia Character Guide, «New Sprite Sparks»: «Each has the trait associated with the damage type, except for the
 * leungli's surging splash (bludgeoning), which has the water trait»). The rule is stated ONLY for these four heritages (Dijiang spirit, Gandharva sonic,
 * Kanchil mental, Leungli water); the other sparks (Ancestry Guide, Feybound) get none, and physical damage types have no trait.
 */
const TIAN_XIA_SPARK_TRAIT: Record<string, string> = { Dijiang: 'spirit', Gandharva: 'sonic', Kanchil: 'mental', Leungli: 'water' };

/** Foundry's Strike rule only has `unarmed`: the Tian Xia spark traits are added from the picked heritage option */
function withSparkWaterTrait(traits: string[], sourceSlug: string, selections: Record<string, unknown>): string[] {
    if (sourceSlug !== 'sprites-spark') return traits;
    const pick = selections.spriteSpark as { strikeLabel?: unknown } | undefined;
    const trait = typeof pick?.strikeLabel === 'string' ? TIAN_XIA_SPARK_TRAIT[pick.strikeLabel] : undefined;
    return trait && !traits.includes(trait) ? [...traits, trait] : traits;
}

/** Syu Tak-nwa's Deadly Hair(DamageDice override d6 + ItemAlteration grapple on the living-hair attack). */
function applyDeadlyHair(character: Character, strikes: LoadedWeapon[]): LoadedWeapon[] {
    if (!hasFeatNamed(character, "Syu Tak-nwa's Deadly Hair")) return strikes;
    return strikes.map(w => w.id.endsWith('-hair') && w.id.startsWith('granted-witchs-armaments')
        ? { ...w, damage: '1d6', traits: w.traits.includes('grapple') ? w.traits : [...w.traits, 'grapple'] }
        : w);
}

/**
 * A pick the player has not made, when the feat's ChoiceSet offers options each tied to a predicate (Sprite's Spark: one option per heritage) and exactly
 * one of them holds on this sheet: that option is the default, so the Strike never shows «senza tipo» when the heritage decides the damage type.
 * A saved pick that no longer holds for the current heritage (Draxie, then Firefly) is not read: the heritage's own option is used; the pick stays saved
 * and counts again if the heritage comes back. When several options hold (Foxfire: electricity or fire) the player's pick is the only one read, as long as
 * it is one of them: a saved pick whose own predicate fails (Foxfire «cold» on Earthly Wilds) is discarded before the valid options are counted.
 */
function withHeritageDefault(selections: Record<string, unknown>, rule: Record<string, unknown>, featId: string, facts: ReturnType<typeof buildSheetFacts>, sprite: () => boolean): Record<string, unknown> {
    const damage = (rule.damage as { base?: { damageType?: unknown } } | undefined)?.base?.damageType;
    // `rulesSelections.spriteSpark.damageType` (an object pick) or `rulesSelections.damage` (a plain value: Foxfire)
    const flag = typeof damage === 'string' ? /rulesSelections\.(\w+)/.exec(damage)?.[1] : undefined;
    if (!flag) return selections;
    const set = (getFeatById(featId)?.rules as Array<Record<string, unknown>> | undefined)?.find(r => r.key === 'ChoiceSet' && r.flag === flag);
    const choices = Array.isArray(set?.choices) ? set.choices as Array<{ value?: unknown; predicate?: unknown }> : [];
    if (!choices.some(c => c.predicate !== undefined)) return selections;
    const holding = choices.filter(c => c.value !== undefined && (c.predicate === undefined || evaluateSheetPredicate(c.predicate as never, facts) === 'pass'));
    const picked = selections[flag];
    const made = typeof picked === 'string' ? picked !== '' : typeof picked === 'object' && picked !== null && 'damageType' in picked;
    // A saved pick whose option no longer holds (Foxfire «cold» on Earthly Wilds Kitsune, a Draxie pick on a Firefly Sprite) is discarded BEFORE counting
    // the valid options, so it is never read; the saved character is left untouched
    const pickHolds = made && holding.some(c => JSON.stringify(c.value) === JSON.stringify(picked));
    // A heritage none of the options names (Sprite's Spark with a versatile heritage, or none): any spark can be picked, luminous by default
    if (holding.length === 0 && isHeritageKeyed(choices) && sprite()) {
        const known = made && choices.some(c => JSON.stringify(c.value) === JSON.stringify(picked));
        return known ? selections : { ...selections, [flag]: luminousSpark(choices)?.value };
    }
    if (made && !pickHolds) {
        const { [flag]: _stale, ...rest } = selections;
        if (holding.length !== 1) return rest;
        return { ...rest, [flag]: holding[0].value };
    }
    if (holding.length !== 1) return selections;
    // A pick that still holds for this heritage stays (it is the one default); one that no longer holds (Draxie, then Firefly) is kept saved but not read
    if (made && JSON.stringify(picked) === JSON.stringify(holding[0].value)) return selections;
    return { ...selections, [flag]: holding[0].value };
}

/**
 * The unarmed Strikes of a werecreature in its animal or hybrid shape (Werecreature Dedication:«You gain a movement speed, unarmed attacks...»; Foundry writes them
 * as `Strike` rules of the Change Shape effect, the app keeps them in werecreatureArchetype.ts with the shape the player is in). None in humanoid shape. Brawling
 * group; the slug is the Strike's name (`jaws`: Feeding Frenzy's `jaws-damage`).
 */
function werecreatureStrikes(character: Character): LoadedWeapon[] {
    return getWerecreatureUnarmedStrikes(character).map(s => {
        const key = foundrySlug(s.name);
        const m = /^(\d+)d(\d+)$/.exec(s.damage);
        return {
            id: grantedStrikeId('werecreature-dedication', key), name: s.name, nameIt: BASE_TYPE_IT[key] ?? s.nameIt, ruleSlug: key, category: 'unarmed', group: 'brawling',
            damage: m ? `${m[1]}d${m[2]}` : s.damage, damageType: s.damageType, traits: [...s.traits], rarity: 'common', hands: 0, bulk: 0, priceGp: 0, range: null, reload: '', level: 0, description: '',
        } as LoadedWeapon;
    });
}

/**
 * The heritage's own unarmed attack takes the place of the Fist (Awakened Animal, Howl of the Wild: «a special unarmed attack instead of the fist unarmed
 * attack humanoids typically gain»). With no attack picked yet there is nothing to take its place. The Fist stays when an attack that was chosen IS the fist:
 * a `Strike` rule `fist: true` that holds (the heritage's own «fist» pick, or the second attack of Tooth and Claw).
 */
export function heritageAttackReplacesFist(character: Character): boolean {
    const picked = heritageGrantedStrikeFeatures(character.heritageId)
        .some(f => Object.keys(storedChoiceSelections(f.rules, character.heritageChoices, f.name).selections).length > 0);
    if (!picked) return false;
    const facts = buildSheetFacts(character);
    return !getActiveRules(character, ['Strike']).some(r => r.rule.fist === true && evaluateSheetPredicate(r.rule.predicate, factsForRule(facts, r)) === 'pass');
}

/** Strikes from `Strike` rule elements of ancestry, heritage and feats whose predicate holds (unmade choices excluded). */
export function getRuleGrantedStrikes(character: Character): LoadedWeapon[] {
    const rules = getActiveRules(character, ['Strike', 'ItemAlteration', 'DamageDice', 'FlatModifier']);
    const wereStrikes = werecreatureStrikes(character);
    if (!rules.some(r => r.rule.key === 'Strike') && wereStrikes.length === 0) return [];
    // The extra damage a source writes for its own Strike (`{item|id}-damage`: Core Cannon's 3d6 force and 10 persistent fire on a critical hit): the Strike
    // carries those rules (`rules`), which weaponOwnRules.ts offers as ticks of that Strike
    // (only for a source with ONE Strike rule: with two, which Strike a `{item|id}-damage` rule belongs to is not decidable here)
    // A rule with no predicate and not for a critical hit only (Core Cannon's 3d6 force, Lavasoul's 1 fire) is part of the Strike's damage, ALWAYS applied
    // (`ruleExtraDamage`); only the conditional or critical ones stay as `rules`, offered as ticks
    const ownDamage = new Map<string, Array<Record<string, unknown>>>();
    const fixedDamage = new Map<string, Array<{ amount: string; damageType: string }>>();
    const strikeCount = new Map<string, number>();
    // The improvised item (the Torch: lit / not lit) has two Strike rules of which only one holds: that one is its Strike, so the item's own damage can be attached to it
    const isImprovised = (ar: ActiveRule) => Array.isArray(ar.rule.otherTags) && (ar.rule.otherTags as unknown[]).includes('improvised');
    let improvisedFacts: ReturnType<typeof buildSheetFacts> | undefined;
    const holds = (ar: ActiveRule) => !isImprovised(ar) || evaluateSheetPredicate(ar.rule.predicate, factsForRule(improvisedFacts ??= buildSheetFacts(character), ar)) === 'pass';
    const improvisedItems = new Set<string>();
    for (const ar of rules) {
        if (ar.rule.key !== 'Strike' || !holds(ar)) continue;
        strikeCount.set(ar.source.id, (strikeCount.get(ar.source.id) ?? 0) + 1);
        if (isImprovised(ar)) improvisedItems.add(ar.source.id);
    }
    for (const { rule, source } of rules) {
        if (strikeCount.get(source.id) !== 1) continue;
        // An item that is itself the weapon writes its own damage with the item's `_id` (the Torch's +1 fire when lit): `{item|_id}-damage`
        const ownSelector = rule.selector === '{item|id}-damage' || (improvisedItems.has(source.id) && rule.selector === '{item|_id}-damage');
        if ((rule.key !== 'DamageDice' && rule.key !== 'FlatModifier') || !ownSelector) continue;
        const dice = rule.key === 'DamageDice' ? strikeDice(rule.diceNumber, character.level) : NaN;
        const resolved = rule.key === 'DamageDice' && Number.isFinite(dice) ? { ...rule, diceNumber: dice } : { ...rule };
        const always = rule.predicate === undefined && typeof rule.critical !== 'boolean' && !rule.override && !rule.hasCritical && !rule.alternate
            && !isPersistentWeaponRule(rule, source.slug) && typeof rule.damageType === 'string' && rule.category !== 'splash';
        const amount = !always ? undefined
            : rule.key === 'DamageDice' ? (typeof rule.dieSize === 'string' && /^d\d+$/.test(rule.dieSize) && Number.isFinite(dice) && dice >= 1 ? `${dice}${rule.dieSize}` : undefined)
                : typeof rule.value === 'number' && rule.value !== 0 ? String(rule.value) : undefined;
        if (amount !== undefined) fixedDamage.set(source.id, [...(fixedDamage.get(source.id) ?? []), { amount, damageType: rule.damageType as string }]);
        else ownDamage.set(source.id, [...(ownDamage.get(source.id) ?? []), resolved]);
    }
    // The item's own switch (the Torch's «lit»): with it among the Strike's rules the damage behind it is settled by the switch, never a condition to confirm (weaponOwnRules.ts)
    if (improvisedItems.size > 0) {
        for (const { rule, source } of getActiveRules(character, ['RollOption'])) {
            if (rule.toggleable === true && improvisedItems.has(source.id) && ownDamage.has(source.id)) ownDamage.get(source.id)!.push({ ...rule });
        }
    }
    const facts = buildSheetFacts(character);
    const seen = new Set<string>();
    const out: LoadedWeapon[] = [];
    // The tags a source gives its Strike (`other-tags` ItemAlteration of the same source: Lizardfolk Claws -> `lizardfolk-claws`)
    const sourceTags = new Map<string, Set<string>>();
    for (const { rule, source } of rules) {
        if (rule.key !== 'ItemAlteration' || rule.property !== 'other-tags' || typeof rule.value !== 'string') continue;
        sourceTags.set(source.id, (sourceTags.get(source.id) ?? new Set<string>()).add(rule.value));
    }
    const tagsByStrike = new Map<string, Set<string>>();
    // The Foundry slug of a Strike is the rule's own `slug` when it has one (Razortooth Goblin: `razortooth-jaws`, base type `jaws`): `ruleSlug` on the
    // Strike (below). The id and the name stay as they were (base type first): the ids other code uses (grantedStrikeId: Goring Charge) and the Italian
    // names do not move
    for (const ar of rules) {
        const { rule, source, selections } = ar;
        if (rule.key !== 'Strike') continue;
        // The picks of THIS feat entry (Iruxi Armaments taken twice: Claws, then Fangs), not the shared last-one-wins ones
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, factsForRule(facts, ar)) !== 'pass') continue;
        // The Throwing Shield is a strap-on adjustment (worn): its thrown Strike is the shield, so it exists only with a shield in hand that is not a tower shield
        if (source.kind === 'item' && source.slug === THROWING_SHIELD_SLUG && !hasThrowingShieldFitted(character)) continue;
        const picks = withHeritageDefault(selections, rule as Record<string, unknown>, source.id, factsForRule(facts, ar), () => isSpriteCharacter(character));
        // No Strike before the damage type of the feat's own box is known (neither picked nor decided by the heritage): it would deal «untyped» damage
        if (source.kind === 'feat' && featRuleAwaitsPick(rule.damage, getFeatById(source.id), picks)) continue;
        const base = ruleToWeapon(rule as Record<string, unknown>, source.slug, picks, character.level);
        if (!base || seen.has(base.id)) continue;
        // the Strike carries its rule's `slug` (`ruleSlug`): the alterations and the modifiers' `item:slug:` predicates (weaponPredicateFilter) read it
        const own = ownDamage.get(source.id);
        // The item's own switch settles its extra damage (the lit Torch's +1 fire): part of the Strike's damage, as a catalogue weapon's own switch does (strikeData.deriveRuleExtraDamage)
        const switched = own && improvisedItems.has(source.id)
            ? weaponToggledFlatDamage(own as Array<Record<string, unknown>>, getEffectiveToggles(character), String(base.damageType)).filter(f => f.bonusType === 'untyped').map(({ amount, damageType }) => ({ amount, damageType }))
            : [];
        const fixed = switched.length > 0 ? [...(fixedDamage.get(source.id) ?? []), ...switched] : fixedDamage.get(source.id);
        const withSlug: LoadedWeapon = typeof rule.slug === 'string' && rule.slug ? { ...base, ruleSlug: rule.slug } : base;
        // A Strike an item gives remembers the item: its runes (the Rod of Razors' built-in +2 greater striking) are the Strike's (strikeData.ts)
        const named: LoadedWeapon = source.kind === 'item' ? { ...withSlug, grantedByItem: source.id } : withSlug;
        const tags = sourceTags.get(source.id);
        const w: LoadedWeapon = { ...named, ...(own ? { rules: own } : {}), ...(fixed ? { ruleExtraDamage: fixed } : {}), ...(tags ? { tags: [...tags] } : {}) };
        seen.add(w.id);
        out.push(w);
        if (tags) tagsByStrike.set(w.id, tags);
    }
    for (const w of wereStrikes) if (!seen.has(w.id)) { seen.add(w.id); out.push(w); }
    // The Sterling Dynamo: the configuration of Modular Dynamo that is on (dice, type, traits), before the alterations (silver, magical) read the Strike
    return applyGhostVoid(character, applyDeadlyHair(character, applyGrantedStrikeAlterations(character, out.map(w => applyDynamoModular(character, w)), tagsByStrike, facts)));
}

/** Ghost Dedication: the unarmed attacks deal void damage (DamageDice `override.damageType` on `strike-damage` with the `unarmed` roll option); the Fist is fistStrike.ts (FIST_VOID_SOURCES) */
function applyGhostVoid(character: Character, strikes: LoadedWeapon[]): LoadedWeapon[] {
    if (!hasFeatNamed(character, 'Ghost Dedication')) return strikes;
    return strikes.map(w => w.category === 'unarmed' && w.damageType !== 'void' ? { ...w, damageType: 'void' } : w);
}

/** Strikes of the active stance (empty when no stance is on). */
export function getStanceStrikes(character: Character): LoadedWeapon[] {
    const stance = getActiveStrikeStance(character);
    if (!stance) return [];
    const s = stance.strike;
    return [{
        id: s.id, name: s.name, nameIt: s.nameIt, category: 'unarmed', group: s.group, damage: s.damage, damageType: s.damageType,
        traits: s.traits, rarity: 'common', hands: 0, bulk: 0, priceGp: 0, range: s.rangeMax ?? null,
        ...(s.rangeMax ? { rangeIsMax: true } : {}), reload: '', level: 0, description: '',
    }];
}

/**
 * The unarmed Strikes beyond the Fist. While a stance is on, the only Strikes you can make are the stance's, so the
 * result is just those (the caller leaves out the Fist and wielded weapons: `isStrikeStanceActive`).
 */
export function getGrantedUnarmedStrikes(character: Character): LoadedWeapon[] {
    // Animal Instinct: Bestial Rage replaces every other Strike while raging
    const animal = getAnimalInstinctStrikes(character);
    if (animal.length > 0) return animal;
    const stance = getStanceStrikes(character);
    // An exclusive stance: just its Strikes. Stonestrike Stance (not exclusive): its Strike first, then the others
    if (stance.length > 0 && getActiveStrikeStance(character)?.exclusive !== false) return stance;
    // Animal Feature (Ranger spell): the claws / jaws that are on are extra Strikes next to the others
    return [...stance, ...getRuleGrantedStrikes(character), ...getAnimalFeatureStrikes(character), ...getBestialPhysiqueStrikes(character)];
}
