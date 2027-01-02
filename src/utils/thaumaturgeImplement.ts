/**
 * Thaumaturge Implement System
 * Handles the 11 implements with their initiate, adept, intensify, and paragon benefits
 */

import { getSelectedSpecializationIds, specializationKeys } from './specializationKeys';
import { Character } from '@/types/character';
import { getClasses } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { THAUMATURGE_IMPLEMENT_BENEFITS_IT } from '../data/thaumaturgeImplementBenefitsIt';
import { convertFeetInItalianText } from './formatDistance';
import { ensureGrantedFeats } from './ensureGrantedFeat';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { classViewOf, hasClassFeatureOf } from './classFeatureOf';
import { ownedWeaponEntries } from './designatedItems';

// ============================================
// IMPLEMENT DEFINITIONS
// ============================================

export interface ThaumaturgeImplement {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    source: string;
    sourceIt: string;
    implementType: 'amulet' | 'bell' | 'censer' | 'chalice' | 'lantern' | 'mirror' | 'regalia' | 'shield' | 'tome' | 'wand' | 'weapon';
    initiateBenefit: string;
    adeptBenefit: string;
    intensifyVulnerability: string;
    paragonBenefit?: string;
}

// The 11 Thaumaturge Implements
export const THAUMATURGE_IMPLEMENTS: ThaumaturgeImplement[] = [
    {
        id: 'amulet',
        name: 'Amulet',
        nameIt: 'Amuleto',
        description: 'Amulets are items carried for good luck and protection. Your amulet might be a magical diagram, a religious symbol, a preserved body part, or a lucky coin.',
        descriptionIt: 'Gli amuleti sono oggetti portati per fortuna e protezione. Il tuo amuleto potrebbe essere un diagramma magico, un simbolo religioso, una parte del corpo conservata o una moneta fortunata.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'amulet',
        initiateBenefit: 'Gain the Amulet\'s Abeyance reaction.',
        adeptBenefit: 'Amulet\'s Abeyance also grants resistance 5 (10 at level 15) against one damage type of the triggering attack until the start of your next turn.',
        intensifyVulnerability: '+2 status bonus to AC and saves against the target of your Exploit Vulnerability.',
        paragonBenefit: 'Amulet\'s Abeyance targets you and all allies within 15 feet; all gain the lingering resistance.',
    },
    {
        id: 'bell',
        name: 'Bell',
        nameIt: 'Campana',
        description: 'Bells symbolize the power that sounds and emotions hold over others, soothing with one tone and startling with another.',
        descriptionIt: 'Le campane simboleggiano il potere che i suoni e le emozioni hanno sugli altri, calmando con un tono e spaventando con un altro.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'bell',
        initiateBenefit: 'Gain the Ring Bell activity.',
        adeptBenefit: 'Conditions from Ring Bell last 3 rounds instead of 1.',
        intensifyVulnerability: 'When you Strike the target of your Exploit Vulnerability, it takes a -2 status penalty (-3 on a critical hit) to saves against Ring Bell for 1 round.',
        paragonBenefit: 'Ring Bell condition values increase to 2 (3 on a critical failure) and it can trigger off any enemy\'s Strike or spell (until the start of your next turn).',
    },
    {
        id: 'censer',
        name: 'Censer',
        nameIt: 'Incensiere',
        description: 'Censer implements are vessels in which incense is burned, producing a haze of smoke that often carries a potent odor. They represent practices that alter the atmosphere of a place, usually to drive off unwanted forces.',
        descriptionIt: 'Gli implementi incensiere sono recipienti in cui si brucia incenso, producendo una foschia di fumo spesso dall\'odore potente. Rappresentano pratiche che alterano l\'atmosfera di un luogo, di solito per scacciare forze indesiderate.',
        source: 'Dark Archive (Remastered)',
        sourceIt: 'Archivio Oscuro (Rimasterizzato)',
        implementType: 'censer',
        initiateBenefit: '10-foot smoke emanation: creatures take a -1 circumstance penalty to Perception checks and ranged attack rolls against creatures in the smoke. Light/extinguish as a free action. Gain the Swing the Censer action.',
        adeptBenefit: 'Choose smoke size (10, 15 or 20 feet); the first time each round an enemy in the smoke Casts a Spell or uses a linguistic action it must save or become Sickened 1 (2 on a critical failure).',
        intensifyVulnerability: 'When you Strike the target of your Exploit Vulnerability while it is in your smoke, it takes 1d6 persistent poison damage (2d6 on a critical hit).',
        paragonBenefit: 'Enemies in the smoke roll saves to recover from Sickened twice (take the worse); Swing the Censer becomes once per round; creatures failing the adept save are also Slowed 1 while sickened.',
    },
    {
        id: 'chalice',
        name: 'Chalice',
        nameIt: 'Calice',
        description: 'Chalice implements are vessels that fill with liquid, associating them with healing, nourishment, and life.',
        descriptionIt: 'Gli implementi calice sono vasi che si riempiono di liquido, associandoli alla guarigione, al nutrimento e alla vita.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'chalice',
        initiateBenefit: 'Gain the Drink from the Chalice action (sip for temporary Hit Points equal to your level, minimum 3; or drain to heal).',
        adeptBenefit: 'After a foe\'s critical piercing/slashing hit or persistent bleed damage within 30 feet, Drinking from the Chalice grants greater restoration: temporary Hit Points twice your level on a sip, 5 Hit Points per level on a drain.',
        intensifyVulnerability: 'While within 30 feet of the target of your Exploit Vulnerability, Drink from the Chalice adds your level in temp HP (sip) or twice your level in healing (drain).',
        paragonBenefit: 'The drinker reduces Clumsy, Enfeebled, Frightened, Stupefied, Stunned and Drained by 1 and the chalice attempts to counteract poisons, diseases and curses.',
    },
    {
        id: 'lantern',
        name: 'Lantern',
        nameIt: 'Lanterna',
        description: 'Lantern implements represent guidance through darkness, illuminating both literal paths and metaphorical ones.',
        descriptionIt: 'Gli implementi lanterna rappresentano la guida attraverso l\'oscurità, illuminando sia i percorsi letterali che quelli metaforici.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'lantern',
        initiateBenefit: 'Light or extinguish with a free action: 20-foot emanation of bright light that reveals the unseen; you and allies in the aura gain a +1 status bonus to visual Perception checks.',
        adeptBenefit: 'Aura increases to 30 feet and reveals invisible and ethereal creatures (they remain Concealed).',
        intensifyVulnerability: 'The aura doubles in size; status bonuses increase to +2 against the target of your Exploit Vulnerability, and it takes a -2 status penalty to Deception and Stealth in the aura.',
        paragonBenefit: 'Aura increases to 40 feet and reveals illusions, morphs and polymorphs via secret counteract checks.',
    },
    {
        id: 'mirror',
        name: 'Mirror',
        nameIt: 'Specchio',
        description: 'Mirror implements represent misdirection, illusion, and sleight of hand, bending perspective and the way you look at things.',
        descriptionIt: 'Gli implementi specchio rappresentano il depistaggio, l\'illusione e la destrezza di mano, piegando la prospettiva e il modo in cui guardi le cose.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'mirror',
        initiateBenefit: 'Gain the Mirror\'s Reflection action.',
        adeptBenefit: 'When an adjacent enemy damages you while Mirror\'s Reflection is active, free action: your mirror self explodes for 2 + half your level slashing damage in a 5-foot emanation.',
        intensifyVulnerability: 'You become Concealed to the target of your Exploit Vulnerability.',
        paragonBenefit: 'When you use Mirror\'s Reflection, one of your selves can immediately Interact, Seek or Strike.',
    },
    {
        id: 'regalia',
        name: 'Regalia',
        nameIt: 'Regalia',
        description: 'Regalia implements are objects of authority, granting prestige and social influence. Crowns, scepters, and other symbols of power.',
        descriptionIt: 'Gli implementi regalia sono oggetti di autorità, concedendo prestigio e influenza sociale. Corone, scettri e altri simboli di potere.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'regalia',
        initiateBenefit: '+1 circumstance bonus to Deception, Diplomacy and Intimidation; 15-foot inspiring aura grants a +1 status bonus to saves against fear.',
        adeptBenefit: 'Skill bonus increases to +2 (with master proficiency); aura applies to all mental saves and grants a +2 status bonus to damage (+3 at level 11).',
        intensifyVulnerability: 'When you Strike the target of your Exploit Vulnerability, an ally you can see gains +1 circumstance bonus to attack rolls against it (+2 on a critical hit).',
        paragonBenefit: 'Critical failures on Coerce, Make an Impression and Request become failures; allies in the aura aren\'t Off-Guard from flanking unless you are.',
    },
    {
        id: 'shield',
        name: 'Shield',
        nameIt: 'Scudo',
        description: 'Shield implements are defensive tools, providing protection and counter-attack capabilities.',
        descriptionIt: 'Gli implementi scudo sono implementi difensivi, fornendo protezione e capacità di contrattacco.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'shield',
        initiateBenefit: 'Gain the Shield Block general feat; your shield implement drops to 1 HP instead of being destroyed.',
        adeptBenefit: 'Status bonus to saves against magic equal to your shield\'s circumstance bonus to AC; Shield Block can trigger on non-physical damage from magic.',
        intensifyVulnerability: 'When you Strike the target of your Exploit Vulnerability, your shield regains HP equal to half your level (or gains Hardness equal to your Cha modifier if at full HP).',
        paragonBenefit: 'Your shield\'s circumstance bonuses also apply to allies within 15 feet, and you can Shield Block for them.',
    },
    {
        id: 'tome',
        name: 'Tome',
        nameIt: 'Tomo',
        description: 'Tome implements are books, scrolls, and other writings that hold knowledge and magical power.',
        descriptionIt: 'Gli implementi tomo sono libri, pergamene e altri scritti che contengono conoscenza e potere magico.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'tome',
        initiateBenefit: '+1 circumstance bonus to Recall Knowledge; gain temporary trained proficiency in two skills each day (expert/trained at level 3, both expert at level 5).',
        adeptBenefit: 'Recall Knowledge at the start of each turn about a creature you observe; on a success, +1 circumstance bonus to your next attack roll against it. Temporary skills improve to expert and master (both master at level 9).',
        intensifyVulnerability: 'When you Intensify Vulnerability, set aside a d20 roll to use for an attack roll to Strike the target of your Exploit Vulnerability (fortune effect).',
        paragonBenefit: 'Roll Esoteric Lore for initiative with a +3 circumstance bonus; Recall Knowledge bonus from holding the tome becomes +2; the adept attack bonus applies to all your attack rolls until your next turn.',
    },
    {
        id: 'wand',
        name: 'Wand',
        nameIt: 'Bacchetta',
        description: 'Wand implements are magical conduits that channel power through touch and pointing.',
        descriptionIt: 'Gli implementi bacchetta sono condotti magici che incanalano il potere attraverso il tocco e il puntare.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'wand',
        initiateBenefit: 'Choose cold, electricity or fire; gain the Fling Magic activity.',
        adeptBenefit: 'Range 120 feet; choose a second damage type and gain a rider effect for each type (chilled, shocked, burning).',
        intensifyVulnerability: 'Fling Magic against the target of your Exploit Vulnerability gains a status bonus to damage equal to your level.',
        paragonBenefit: 'Range 180 feet; choose among all three damage types each time; can affect a 20-foot burst.',
    },
    {
        id: 'weapon',
        name: 'Weapon',
        nameIt: 'Arma',
        description: 'Weapon implements are offensive tools, channeling power through attacks and strikes.',
        descriptionIt: 'Gli implementi arma sono implementi offensivi, incanalando il potere attraverso attacchi e colpi.',
        source: 'Dark Archive',
        sourceIt: 'Archivio Oscuro',
        implementType: 'weapon',
        initiateBenefit: 'Gain the Implement\'s Interruption reaction; at level 5 also gain the weapon\'s critical specialization effect.',
        adeptBenefit: 'When Implement\'s Interruption Strike fails (not critically), deal 1 damage of the weapon\'s type plus weakness bonus.',
        intensifyVulnerability: '+2 status bonus to attack rolls against the target of your Exploit Vulnerability.',
        paragonBenefit: 'Implement\'s Interruption disrupts the triggering action on a hit, not only a critical hit.',
    },
];

// ============================================
// ADEPT / PARAGON CHOICES
// ============================================

export interface ThaumaturgeTierLevels {
    /** Implement Adept: the first implement gains its adept benefit */
    adept: number;
    /** Second Adept: the second implement gains its adept benefit */
    secondAdept: number;
    /** Implement Paragon: one adept implement gains its paragon benefit */
    paragon: number;
}

/** Level of the Intense Implement feat (third adept benefit) */
export const INTENSE_IMPLEMENT_LEVEL = 18;

const DEFAULT_TIER_LEVELS: ThaumaturgeTierLevels = { adept: 7, secondAdept: 11, paragon: 17 };

/** Levels of Implement Adept / Second Adept / Implement Paragon, read from the Thaumaturge class features. */
export function getThaumaturgeTierLevels(): ThaumaturgeTierLevels {
    const id = getClassIdByName('Thaumaturge');
    const cls = id ? getClasses().find(c => c.id === id) : undefined;
    const levelOf = (name: string, fallback: number) => cls?.classFeatures.find(f => f.name === name)?.level ?? fallback;
    return {
        adept: levelOf('Implement Adept', DEFAULT_TIER_LEVELS.adept),
        secondAdept: levelOf('Second Adept', DEFAULT_TIER_LEVELS.secondAdept),
        paragon: levelOf('Implement Paragon', DEFAULT_TIER_LEVELS.paragon),
    };
}

/**
 * Implements with the adept benefit, by slot ([0] Implement Adept, [1] Second Adept); a slot is undefined while
 * unchosen. Unchosen slots fall back to the unambiguous case (a single implement owned; the one left of two).
 * Choices of implements no longer owned are ignored but kept on the character (builder mode).
 */
export function getAdeptImplementSlots(character: Character): [string | undefined, string | undefined] {
    const owned = getThaumaturgeImplements(character);
    const stored = character.thaumaturgeImplements?.adeptImplements || [];
    const first = stored[0] && owned.includes(stored[0]) ? stored[0] : owned.length === 1 ? owned[0] : undefined;
    const secondStored = stored[1] && owned.includes(stored[1]) && stored[1] !== first ? stored[1] : undefined;
    const second = secondStored ?? (first && owned.length === 2 ? owned.find(id => id !== first) : undefined);
    return [first, second];
}

/**
 * Intense Implement (level 18 feat): adept benefit for the third implement (the one without a first/second adept benefit).
 * Choice stored in adeptImplements[2]; otherwise the only implement left.
 */
export function getThirdAdeptImplement(character: Character): string | undefined {
    if (!characterHasEffectiveFeatId(character, 'intense-implement')) return undefined;
    const owned = getThaumaturgeImplements(character);
    const [first, second] = getAdeptImplementSlots(character);
    const rest = owned.filter(id => id !== first && id !== second);
    const chosen = character.thaumaturgeImplements?.adeptImplements?.[2];
    if (chosen && rest.includes(chosen)) return chosen;
    return rest.length === 1 ? rest[0] : undefined;
}

/** Choose the implement of the Intense Implement adept benefit. */
export function setThirdAdeptImplement(character: Character, implementId: string | undefined): Character {
    const stored = [...(character.thaumaturgeImplements?.adeptImplements || [])];
    while (stored.length < 2) stored.push('');
    stored[2] = implementId ?? '';
    while (stored.length && !stored[stored.length - 1]) stored.pop();
    return withImplementState(character, { adeptImplements: stored });
}

/** Implement with the paragon benefit: the chosen one when it is an adept implement; the only adept one otherwise. */
export function getParagonImplement(character: Character): string | undefined {
    const adepts = [...getAdeptImplementSlots(character), getThirdAdeptImplement(character)].filter((id): id is string => !!id);
    const chosen = character.thaumaturgeImplements?.paragonImplement;
    if (chosen && adepts.includes(chosen)) return chosen;
    return adepts.length === 1 ? adepts[0] : undefined;
}

/** Rank of the adept benefit of an implement being reached (chosen for a slot whose level the character has). */
export function hasImplementAdeptBenefit(character: Character, implementId: string): boolean {
    return hasAdeptBenefitReached(character, implementId);
}

function hasAdeptBenefitReached(character: Character, implementId: string): boolean {
    const tiers = getThaumaturgeTierLevels();
    const [first, second] = getAdeptImplementSlots(character);
    const level = character.level || 0;
    return (first === implementId && level >= tiers.adept) || (second === implementId && level >= tiers.secondAdept)
        || (getThirdAdeptImplement(character) === implementId && level >= INTENSE_IMPLEMENT_LEVEL);
}

/** Choose the Tome skill of a slot (0 = first, 1 = second); empty clears it. The ranks it gives: getTomeSkillRanks (tomeSkillRanks.ts) */
export function setTomeSkill(character: Character, slot: 0 | 1, skill: string | undefined): Character {
    const skills = [...(character.thaumaturgeImplements?.tomeSkills || ['', ''])];
    while (skills.length < 2) skills.push('');
    skills[slot] = skill || '';
    return withImplementState(character, { tomeSkills: skills });
}

function withImplementState(character: Character, patch: Partial<NonNullable<Character['thaumaturgeImplements']>>): Character {
    const current = character.thaumaturgeImplements;
    return {
        ...character,
        thaumaturgeImplements: {
            implements: current?.implements || [],
            esotericaPool: current?.esotericaPool || 0,
            ...current,
            ...patch,
        },
    };
}

export function weaponImplementOptions(character: Character) {
    return ownedWeaponEntries(character).filter(({ weapon }) =>
        weapon.hands === 1 && weapon.usage !== 'held-in-one-plus-hands' && weapon.category !== 'unarmed');
}

/** Old saves have no designation. Only infer the sole eligible copy, never
 * substitute another for a removed copy or an explicit empty selection. */
export function selectedWeaponImplement(character: Character, options = weaponImplementOptions(character)) {
    const saved = character.thaumaturgeImplements?.weaponInstanceId;
    return saved === undefined && options.length === 1 ? options[0].entry
        : options.find(({ entry }) => entry.instanceId === saved)?.entry;
}

export function needsWeaponImplementChoice(character: Character, options?: ReturnType<typeof weaponImplementOptions>): boolean {
    const view = classViewOf(character, 'Thaumaturge');
    if (!view || !hasImplement(view, 'weapon') || view.thaumaturgeImplements?.weaponInstanceId === '') return false;
    const eligible = options ?? weaponImplementOptions(view);
    return eligible.length > 0 && !selectedWeaponImplement(view, eligible);
}

export function setWeaponImplement(character: Character, weaponInstanceId?: string): Character {
    return withImplementState(character, { weaponInstanceId: weaponInstanceId ?? '' });
}

/** The designation follows the copy, even when it is stowed or another identical weapon is drawn. */
export function isWeaponImplement(character: Character, instanceId?: string): boolean {
    if (!instanceId || !hasImplement(character, 'weapon')) return false;
    const selected = selectedWeaponImplement(character);
    return selected?.instanceId === instanceId && !!selected.wielded;
}

/** Choose the implement of an adept slot (0 = Implement Adept, 1 = Second Adept); a repeated implement leaves its other slot. */
export function setAdeptImplement(character: Character, slot: 0 | 1, implementId: string | undefined): Character {
    const [first, second] = getAdeptImplementSlots(character);
    const slots: Array<string | undefined> = [first, second];
    slots[slot] = implementId;
    if (implementId && slots[1 - slot] === implementId) slots[1 - slot] = undefined;
    const adeptImplements = slots.map(id => id ?? '');
    while (adeptImplements.length && !adeptImplements[adeptImplements.length - 1]) adeptImplements.pop();
    return withImplementState(character, { adeptImplements });
}

/** Choose the paragon implement (must be adept to count; the choice is kept if the adept set changes). */
export function setParagonImplement(character: Character, implementId: string | undefined): Character {
    return withImplementState(character, { paragonImplement: implementId });
}

// ============================================
// IMPLEMENT HELPER FUNCTIONS
// ============================================

/**
 * Get the character's selected implements (max 3)
 */
export function getThaumaturgeImplements(character: Character): string[] {
    // The first implement is chosen in the builder (classSpecializationId); Second/Third Implement are stored on the character.
    const ids: string[] = [];
    for (const id of getSelectedSpecializationIds(character)) {
        const impl = specializationKeys(id).find(k => THAUMATURGE_IMPLEMENTS.some(i => i.id === k));
        if (impl && !ids.includes(impl)) ids.push(impl);
    }
    for (const id of character.thaumaturgeImplements?.implements || []) {
        if (THAUMATURGE_IMPLEMENTS.some(i => i.id === id) && !ids.includes(id)) ids.push(id);
    }
    // Builder invariant: implements beyond the level cap stay stored but are ignored until the level is back
    const cap = Math.max(1, getMaxImplements(character));
    return ids.slice(0, cap);
}

/**
 * Check if character has a specific implement
 */
export function hasImplement(character: Character, implementId: string): boolean {
    return getThaumaturgeImplements(character).includes(implementId);
}

/**
 * Get implement by ID
 */
export function getImplementById(implementId: string): ThaumaturgeImplement | null {
    return THAUMATURGE_IMPLEMENTS.find(impl => impl.id === implementId) || null;
}

/**
 * Get the number of implements based on character level
 */
export function getMaxImplements(character: Character): number {
    const level = character.level || 0;
    if (level >= 15) return 3;
    if (level >= 5) return 2;
    if (level >= 1) return 1;
    return 0;
}

/**
 * Get implement name (localized)
 */
export function getImplementName(implementId: string, language: 'en' | 'it' = 'en'): string {
    const impl = getImplementById(implementId);
    if (!impl) return '';
    return language === 'it' ? impl.nameIt : impl.name;
}

/**
 * Check if character can add another implement
 */
export function canAddImplement(character: Character): boolean {
    const currentImplements = getThaumaturgeImplements(character);
    const maxImplements = getMaxImplements(character);
    return currentImplements.length < maxImplements;
}

/**
 * Add an implement to the character
 */
export function addImplement(character: Character, implementId: string): Character {
    if (!canAddImplement(character) || getThaumaturgeImplements(character).includes(implementId)) return character;
    const stored = character.thaumaturgeImplements?.implements || [];
    const newImplements = stored.includes(implementId) ? stored : [...stored, implementId];
    return {
        ...character,
        thaumaturgeImplements: {
            ...character.thaumaturgeImplements,
            implements: newImplements,
            esotericaPool: character.thaumaturgeImplements?.esotericaPool || 0,
        },
    };
}

/**
 * Remove an implement from the character
 */
export function removeImplement(character: Character, implementId: string): Character {
    const newImplements = (character.thaumaturgeImplements?.implements || []).filter(id => id !== implementId);
    return {
        ...character,
        thaumaturgeImplements: {
            ...character.thaumaturgeImplements,
            implements: newImplements,
            esotericaPool: character.thaumaturgeImplements?.esotericaPool || 0,
        },
    };
}

/**
 * Get all implement data
 */
export function getAllImplements(): ThaumaturgeImplement[] {
    return THAUMATURGE_IMPLEMENTS;
}

export type ImplementBenefitTier = 'initiate' | 'adept' | 'intensify' | 'paragon';

/**
 * Short summary of an implement benefit in the requested language (Italian falls back to English if a translation is missing).
 */
export function getImplementBenefitText(implementId: string, tier: ImplementBenefitTier, language: 'en' | 'it' = 'en'): string {
    const impl = getImplementById(implementId);
    if (!impl) return '';
    const en = tier === 'initiate' ? impl.initiateBenefit
        : tier === 'adept' ? impl.adeptBenefit
            : tier === 'intensify' ? impl.intensifyVulnerability
                : impl.paragonBenefit || '';
    if (language !== 'it') return en;
    return convertFeetInItalianText(THAUMATURGE_IMPLEMENT_BENEFITS_IT[implementId]?.[tier]) || en;
}

/**
 * Get the initiate benefit description for an implement
 */
export function getInitiateBenefit(implementId: string, language: 'en' | 'it' = 'en'): string {
    return getImplementBenefitText(implementId, 'initiate', language);
}

/**
 * Get the adept benefit description for an implement
 */
export function getAdeptBenefit(implementId: string, language: 'en' | 'it' = 'en'): string {
    return getImplementBenefitText(implementId, 'adept', language);
}

/**
 * Get the intensify vulnerability description for an implement
 */
export function getIntensifyVulnerability(implementId: string, language: 'en' | 'it' = 'en'): string {
    return getImplementBenefitText(implementId, 'intensify', language);
}

/**
 * Get the paragon benefit description for an implement (if available)
 */
export function getParagonBenefit(implementId: string, language: 'en' | 'it' = 'en'): string {
    return getImplementBenefitText(implementId, 'paragon', language);
}

/**
 * Check if character has paragon benefit for an implement
 */
export function hasParagonBenefit(character: Character, implementId: string): boolean {
    // Implement Paragon (level from the class features) gives the paragon benefit to ONE implement: the chosen one
    return (character.level || 0) >= getThaumaturgeTierLevels().paragon && getParagonImplement(character) === implementId;
}

/**
 * Get implement type by ID
 */
export function getImplementType(implementId: string): string {
    const impl = getImplementById(implementId);
    return impl?.implementType || '';
}

/**
 * Check if character can use implement's action (requires holding implement)
 */
export function canUseImplementAction(character: Character, implementId: string): boolean {
    return hasImplement(character, implementId);
}

/**
 * Get all available implement types the character doesn't have yet
 */
export function getAvailableImplementTypes(character: Character): ThaumaturgeImplement[] {
    const currentImplements = getThaumaturgeImplements(character);
    const currentTypes = currentImplements.map(id => getImplementType(id));

    return THAUMATURGE_IMPLEMENTS.filter(impl => !currentTypes.includes(impl.implementType));
}

/**
 * Swing the Censer (Censer implement, gained with the Initiate benefit).
 * 1 action, manipulate. While holding the censer: creatures within the smoke are concealed and
 * all creatures outside the smoke are concealed to those inside, until the start of your next turn.
 * Frequency once per 10 minutes; becomes once per round with the Paragon benefit.
 */
export interface SwingTheCenserInfo {
    available: boolean;
    frequency: 'once-per-10-minutes' | 'once-per-round';
    emanationFeet: number;
    paragon: boolean;
}

export function getSwingTheCenserInfo(character: Character): SwingTheCenserInfo {
    const available = hasImplement(character, 'censer');
    const paragon = available && hasParagonBenefit(character, 'censer');
    return {
        available,
        frequency: paragon ? 'once-per-round' : 'once-per-10-minutes',
        emanationFeet: 10,
        paragon,
    };
}

/**
 * The character has the initiate benefit of this implement: from the class (first, or second with Dual Class), or from the archetype's
 * Implement Initiate («You gain your implement's initiate benefit»; the Dedication alone gives the implement without its benefits).
 */
export function hasInitiateBenefit(character: Character, implementId: string): boolean {
    const thaumaturge = classViewOf(character, 'Thaumaturge');
    if (thaumaturge && hasImplement(thaumaturge, implementId)) return true;
    return character.thaumaturgeArchetype?.selectedImplement === implementId && characterHasEffectiveFeatId(character, 'implement-initiate');
}

const THAUMATURGE_SHIELD_BLOCK_GRANT = 'class-feature:thaumaturge-shield-implement:shield-block';

/** Initiate Benefit (Shield): the Shield Block general feat comes with the shield implement (idempotent, same object when unchanged). */
export function ensureThaumaturgeShieldBlock(character: Character): Character {
    // feats-grezzo: ensureGrantedFeats riscrive la lista completa (anche le voci inattive o oltre il livello)
    const feats = character.feats || [];
    // The class, first or (Dual Class) second: its view holds the first implement; the grant is written on the whole character
    const thaumaturge = classViewOf(character, 'Thaumaturge');
    const want = !!thaumaturge && hasImplement(thaumaturge, 'shield');
    // The benefit comes with the implement: 1st level (first implement), 5th (Second Implement), 15th (Third Implement)
    const grantLevel = [1, 5, 15][getThaumaturgeImplements(thaumaturge ?? character).indexOf('shield')] ?? 1;
    // slug/_id, copia propria ridondante solo se a livello <= grantLevel, realineamento del livello (implementi riordinati,
    // vecchi salvataggi a livello 1) e rimozione quando l'implemento sparisce: ensureGrantedFeats
    const wanted = want ? [{ slug: 'shield-block', rawIds: ['jM72TjJ965jocBV8'], level: grantLevel, slotType: 'general' as const }] : [];
    const next = ensureGrantedFeats(feats, THAUMATURGE_SHIELD_BLOCK_GRANT, wanted, character);
    return next === feats ? character : { ...character, feats: next };
}

/** Skills allowed for the extra skill increases of Thaumaturgic Expertise / Mastery. */
export const THAUMATURGIC_SKILLS = ['Arcana', 'Nature', 'Occultism', 'Religion'] as const;

/** Levels of Thaumaturgic Expertise / Thaumaturgic Mastery, read from the Thaumaturge class features. */
export function getThaumaturgicIncreaseLevels(): [number, number] {
    const id = getClassIdByName('Thaumaturge');
    const cls = id ? getClasses().find(c => c.id === id) : undefined;
    const levelOf = (name: string, fallback: number) => cls?.classFeatures.find(f => f.name === name)?.level ?? fallback;
    return [levelOf('Thaumaturgic Expertise', 9), levelOf('Thaumaturgic Mastery', 17)];
}

/** Extra skill increases reached at the character's level (stored choices above the level are kept but ignored). */
export function getThaumaturgicSkillIncreases(character: Character): Array<{ skill: string; level: number }> {
    if (!hasClassFeatureOf(character, 'Thaumaturge')) return [];
    const levels = getThaumaturgicIncreaseLevels();
    const chosen = character.thaumaturgeImplements?.extraSkillIncreases || [];
    const out: Array<{ skill: string; level: number }> = [];
    levels.forEach((level, i) => {
        const skill = THAUMATURGIC_SKILLS.find(n => n.toLowerCase() === (chosen[i] || '').toLowerCase());
        if (skill && (character.level || 0) >= level) out.push({ skill, level });
    });
    return out;
}

/** The implements without the extra increases of `level` or above: what the sheet had before the increases of that level */
export function getThaumaturgicPicksBefore(character: Character, level: number): Character['thaumaturgeImplements'] {
    const implement = character.thaumaturgeImplements;
    if (!implement?.extraSkillIncreases) return implement;
    const levels = getThaumaturgicIncreaseLevels();
    return { ...implement, extraSkillIncreases: implement.extraSkillIncreases.map((s, i) => (levels[i] !== undefined && levels[i] < level ? s : '')) };
}

/** Choose the extra skill increase of a slot (0 = Thaumaturgic Expertise, 1 = Thaumaturgic Mastery); empty clears it. */
export function setThaumaturgicSkillIncrease(character: Character, slot: 0 | 1, skill: string | undefined): Character {
    const chosen = [...(character.thaumaturgeImplements?.extraSkillIncreases || ['', ''])];
    while (chosen.length < 2) chosen.push('');
    chosen[slot] = skill || '';
    return withImplementState(character, { extraSkillIncreases: chosen });
}
