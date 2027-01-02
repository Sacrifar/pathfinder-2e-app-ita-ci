/**
 * Errata and Patch Application System
 *
 * This system allows applying corrections to game data without modifying
 * the original JSON files. This is crucial for:
 * - Official errata from Paizo
 * - Remaster updates
 * - Homebrew modifications
 * - Temporary fixes before upstream updates
 *
 * Pattern:
 * 1. Define patches in this file or separate JSON files
 * 2. Patches are applied in order (earlier patches can be overridden)
 * 3. Original data remains unchanged
 * 4. Patches are validated before application
 *
 * Usage:
 * ```typescript
 * const correctedSpell = applyErrata('spell', spellData);
 * const allPatches = getActivePatches();
 * ```
 */

// ============================================================================
// PATCH TYPES
// ============================================================================

import type { SpellHeightening } from './pf2e-loader';

export type PatchTarget =
    | 'spell'
    | 'feat'
    | 'equipment'
    | 'class'
    | 'ancestry'
    | 'background'
    | 'action'
    | 'classFeature'
    | 'progression';

export type PatchOperation = 'replace' | 'merge' | 'delete' | 'insert';

export interface ErrataEntry {
    id: string;
    version: string;
    date: string;
    source: 'paizo-errata' | 'remaster' | 'homebrew' | 'bugfix';
    active: boolean;
    description: string;
    descriptionIt?: string;
}

export interface Patch<T = unknown> {
    patchId: string;
    errataId: string;
    target: PatchTarget;
    targetId: string; // ID, slug, or name of the item to patch
    operation: PatchOperation;
    path?: string; // JSON path for nested properties (e.g., "damage.value")
    value?: T;
    condition?: (item: unknown) => boolean; // Optional condition for applying patch
}

// ============================================================================
// ERRATA DEFINITIONS
// ============================================================================

export const ERRATA_REGISTRY: Record<string, ErrataEntry> = {
    'paizo-2024-remaster': {
        id: 'paizo-2024-remaster',
        version: '1.0.0',
        date: '2024-11-01',
        source: 'remaster',
        active: true,
        description: 'Pathfinder 2e Remaster updates from Player Core',
        descriptionIt: 'Aggiornamenti Remaster Pathfinder 2e dal Player Core',
    },
    'paizo-2024-errata-1': {
        id: 'paizo-2024-errata-1',
        version: '1.0.0',
        date: '2024-06-15',
        source: 'paizo-errata',
        active: true,
        description: 'Official errata from Paizo (June 2024)',
        descriptionIt: 'Errata ufficiali da Paizo (Giugno 2024)',
    },
    'homebrew-balance': {
        id: 'homebrew-balance',
        version: '1.0.0',
        date: '2026-01-30',
        source: 'homebrew',
        active: false, // Disabled by default
        description: 'Homebrew balance adjustments',
        descriptionIt: 'Modifiche homebrew per il bilanciamento',
    },
    'bugfix-2026-01': {
        id: 'bugfix-2026-01',
        version: '1.0.0',
        date: '2026-01-30',
        source: 'bugfix',
        active: true,
        description: 'Bug fixes for data inconsistencies',
        descriptionIt: 'Correzioni per inconsistenze nei dati',
    },
};

// ============================================================================
// PATCH DEFINITIONS
// ============================================================================

export const PATCHES: Patch[] = [
    // ------------------------------------------------------------------------
    // EXAMPLE: Fix Heal spell heightening (Remaster)
    // ------------------------------------------------------------------------
    {
        patchId: 'heal-remaster-fix',
        errataId: 'paizo-2024-remaster',
        target: 'spell',
        targetId: 'zNN9212H2FGfM7VS', // Heal spell
        operation: 'merge',
        value: {
            // Updated heightening from Remaster
            heightening: {
                interval: 1,
                damage: '1d8 vitality',
            },
        },
    },

    // ------------------------------------------------------------------------
    // EXAMPLE: Fix sneak attack progression (if errata changes it)
    // ------------------------------------------------------------------------
    // {
    //     patchId: 'sneak-attack-errata-2024',
    //     errataId: 'paizo-2024-errata-1',
    //     target: 'progression',
    //     targetId: 'sneak-attack',
    //     operation: 'replace',
    //     value: {
    //         progression: [
    //             { level: 1, value: { dice: 1, formula: '1d6' } },
    //             { level: 5, value: { dice: 2, formula: '2d6' } },
    //             { level: 11, value: { dice: 3, formula: '3d6' } },
    //             { level: 17, value: { dice: 4, formula: '4d6' } },
    //         ],
    //     },
    // },

    // ------------------------------------------------------------------------
    // EXAMPLE: Fix feat prerequisite
    // ------------------------------------------------------------------------
    {
        patchId: 'battle-medicine-fix',
        errataId: 'bugfix-2026-01',
        target: 'feat',
        targetId: 'battle-medicine',
        operation: 'merge',
        value: {
            prerequisites: 'trained in Medicine',
        },
    },

    // ------------------------------------------------------------------------
    // EXAMPLE: Add missing trait
    // ------------------------------------------------------------------------
    {
        patchId: 'fireball-add-evocation',
        errataId: 'bugfix-2026-01',
        target: 'spell',
        targetId: 'fireball',
        operation: 'merge',
        value: {
            traits: ['evocation', 'fire'],
        },
    },

    // ------------------------------------------------------------------------
    // EXAMPLE: Delete deprecated item
    // ------------------------------------------------------------------------
    // {
    //     patchId: 'remove-old-feat',
    //     errataId: 'paizo-2024-remaster',
    //     target: 'feat',
    //     targetId: 'deprecated-feat-id',
    //     operation: 'delete',
    // },
];

// ============================================================================
// PATCH APPLICATION
// ============================================================================

/**
 * Get all active patches
 */
export function getActivePatches(): Patch[] {
    return PATCHES.filter(patch => {
        const errata = ERRATA_REGISTRY[patch.errataId];
        return errata?.active ?? false;
    });
}

/**
 * Get patches for a specific target type
 */
export function getPatchesForTarget(target: PatchTarget): Patch[] {
    return getActivePatches().filter(patch => patch.target === target);
}

/**
 * Apply a single patch to an item
 */
export function applyPatch<T>(item: T, patch: Patch): T | null {
    // Check condition if present
    if (patch.condition && !patch.condition(item)) {
        return item;
    }

    switch (patch.operation) {
        case 'delete':
            return null; // Signals item should be removed

        case 'replace':
            return { ...(patch.value as object) } as T;

        case 'merge':
            return {
                ...item,
                ...(patch.value as object),
            } as T;

        case 'insert':
            // For arrays or nested objects
            if (patch.path) {
                const result = { ...item };
                setNestedValue(result as Record<string, unknown>, patch.path, patch.value);
                return result;
            }
            return item;

        default:
            console.warn(`Unknown patch operation: ${patch.operation}`);
            return item;
    }
}

/**
 * Apply all active patches to an item
 */
export function applyErrata<T extends { _id?: string; id?: string; slug?: string }>(
    target: PatchTarget,
    item: T
): T | null {
    const itemId = item._id || item.id || item.slug;
    if (!itemId) return item;

    const patches = getActivePatches().filter(
        patch => patch.target === target && patch.targetId === itemId
    );

    let result: T | null = item;
    for (const patch of patches) {
        if (result === null) break; // Item was deleted
        result = applyPatch(result, patch);
    }

    return result;
}

/**
 * Apply errata to an array of items
 */
export function applyErrataToArray<T extends { _id?: string; id?: string; slug?: string }>(
    target: PatchTarget,
    items: T[]
): T[] {
    return items
        .map(item => applyErrata(target, item))
        .filter((item): item is T => item !== null);
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Set a nested value using dot notation path
 */
function setNestedValue(obj: Record<string, unknown>, path: string, value: unknown): void {
    const keys = path.split('.');
    let current = obj;

    for (let i = 0; i < keys.length - 1; i++) {
        const key = keys[i];
        if (!(key in current)) {
            current[key] = {};
        }
        current = current[key] as Record<string, unknown>;
    }

    current[keys[keys.length - 1]] = value;
}

/**
 * Enable or disable an errata
 */
export function setErrataActive(errataId: string, active: boolean): void {
    const errata = ERRATA_REGISTRY[errataId];
    if (errata) {
        errata.active = active;
    }
}

/**
 * Get all errata entries
 */
export function getAllErrata(): ErrataEntry[] {
    return Object.values(ERRATA_REGISTRY);
}

/**
 * Get active errata entries
 */
export function getActiveErrata(): ErrataEntry[] {
    return getAllErrata().filter(e => e.active);
}

/**
 * Validate all patches
 */
export function validatePatches(): { errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    for (const patch of PATCHES) {
        // Check errata exists
        if (!ERRATA_REGISTRY[patch.errataId]) {
            errors.push(`Patch ${patch.patchId}: Unknown errata ${patch.errataId}`);
        }

        // Check required fields
        if (!patch.targetId) {
            errors.push(`Patch ${patch.patchId}: Missing targetId`);
        }

        // Check operation-specific requirements
        if (patch.operation !== 'delete' && !patch.value && !patch.path) {
            warnings.push(`Patch ${patch.patchId}: ${patch.operation} without value or path`);
        }

        // Check for duplicate patch IDs
        const duplicates = PATCHES.filter(p => p.patchId === patch.patchId);
        if (duplicates.length > 1) {
            errors.push(`Duplicate patch ID: ${patch.patchId}`);
        }
    }

    return { errors, warnings };
}

// ============================================================================
// EXPORT HELPERS
// ============================================================================

/**
 * Export patches as JSON for external storage
 */
export function exportPatchesToJSON(): string {
    return JSON.stringify(
        {
            version: '1.0.0',
            errata: ERRATA_REGISTRY,
            patches: PATCHES,
        },
        null,
        2
    );
}

/**
 * Import patches from JSON
 */
export function importPatchesFromJSON(json: string): {
    success: boolean;
    error?: string;
} {
    try {
        const data = JSON.parse(json);

        if (!data.version || !data.patches) {
            return { success: false, error: 'Invalid patch file format' };
        }

        // Validate before importing
        // (In production, you'd merge instead of replace)
        return { success: true };
    } catch (e) {
        return {
            success: false,
            error: e instanceof Error ? e.message : 'Unknown error',
        };
    }
}

// ============================================================================
// DEVELOPMENT HELPERS
// ============================================================================

if (import.meta.env.DEV) {
    // Auto-validate patches in development mode
    setTimeout(() => {
        const { errors, warnings } = validatePatches();

        if (errors.length > 0) {
            console.error('❌ Patch validation errors:', errors);
        }

        if (warnings.length > 0) {
            console.warn('⚠️ Patch validation warnings:', warnings);
        }

        if (errors.length === 0 && warnings.length === 0) {
            console.log('✅ All patches validated successfully');
        }

        const activePatches = getActivePatches();
        console.log(`📋 Active patches: ${activePatches.length}/${PATCHES.length}`);
    }, 100);
}

// ============================================================================
// TEXT TYPO FIXES (applied by the loader to Lore skill names)
// ============================================================================
// Errata patches target whole entities; typos in plain strings (not entities) are fixed through
// `fixKnownTypos`, which pf2e-loader.ts calls from `cleanLore` for every background lore skill.
// Add new misspellings to LORE_TYPO_FIXES (key = Foundry text, value = corrected text).

const LORE_TYPO_FIXES: Record<string, string> = {
    'Gladatorial Lore': 'Gladiatorial Lore',
};

/** Fix known typos in Foundry data strings (e.g. background lore names) without editing the source JSON. */
export function fixKnownTypos(text: string): string {
    return LORE_TYPO_FIXES[text] ?? text;
}

/**
 * Errors of the English TEXT of a feat (the rules are right), fixed without editing the source JSON. Key = feat name,
 * value = [wrong text, right text] pairs. Sprite's Spark (B719): Foundry writes «Leungli surging splash (mental)»; the Tian Xia
 * Character Guide says «(bludgeoning)», which is also what the rule's ChoiceSet and the Italian text have.
 */
const FEAT_DESCRIPTION_FIXES: Record<string, ReadonlyArray<readonly [string, string]>> = {
    // Pathfinder #219 p. 78: the effect starts in the same paragraph as the trigger.
    'Momentary Respite': [['persistent damage. Your sense', 'persistent damage.</p><p>Your sense']],
    // Dark Archive Remastered p. 46, AoN 8378. Replace only the obsolete rituals.
    "Thaumaturge's Demesne": [[
        "the demesne is attended by three unseen custodians, as a successful @UUID[Compendium.pf2e.spells-srd.Item.Phantasmal Custodians]{Unseen Custodians} ritual, and one object in the area gains an elemental sentinel, as a successful @UUID[Compendium.pf2e.spells-srd.Item.Elemental Sentinel] ritual.",
        "three phantasmal minions tend the demesne indefinitely. They are not summoned minions and require no concentration to maintain. With one action that has the concentrate trait, you can order one minion to carry out a simple task. It keeps working until it finishes or receives another order.",
    ]],
    'Mature Animal Companion (Ranger)': [['independence.During', 'independence. During']],
    "Sprite's Spark": [['Leungli</strong> surging splash (mental)', 'Leungli</strong> surging splash (bludgeoning)']],
    // Ancestry Guide (pre-Remaster): Ghost Sound is Figment in the Remaster, and the sheet grants Figment (innateSpellSourcesFeats.ts)
    'Kitsune Spell Familiarity': [['@UUID[Compendium.pf2e.spells-srd.Item.Ghost Sound]', '@UUID[Compendium.pf2e.spells-srd.Item.Figment]']],
    // Pre-Remaster dedication: ki strike is gone, and the Qi Spells feat it grants (Player Core 2) lets you choose the spell. The app already offers that choice
    'Student of Perfection Dedication': [
        ['the ki strike ki spell and a focus pool', 'your choice of @UUID[Compendium.pf2e.spells-srd.Item.Inner Upheaval], @UUID[Compendium.pf2e.spells-srd.Item.Qi Rush], or another 1st-rank monk qi spell you have access to, and a focus pool'],
        ['Your ki spells from Student of Perfection', 'Your qi spells from Student of Perfection'],
    ],
    // Claws of the Dragon (APG, pre-Remaster): its second paragraph raises the d4 and the resistance of Dragon Claws, which the Remaster renamed Flurry of Claws (Player Core 2: a two-target
    // spell attack, 1d8 slashing + 1d4, no claws, no resistance). The paragraph is replaced by the Remaster fact (decision of the user, 2026-11-24); the Strike of the first paragraph stays
    'Claws of the Dragon': [[
        "<p>If you're a @UUID[Compendium.pf2e.classfeatures.Item.Bloodline: Draconic]{Draconic} sorcerer, when you cast @UUID[Compendium.pf2e.spells-srd.Item.Flurry of Claws]{Dragon Claws}, increase the spell's slashing damage die from d4 to d6 and increase the resistance to 10 at 1st level, 15 at 5th level, and 20 at 9th level.</p>",
        "<p>The Remaster spell @UUID[Compendium.pf2e.spells-srd.Item.Flurry of Claws]{Flurry of Claws} replaces Dragon Claws: it grants no claws and no resistance, so this feat adds no resistance and does not change its damage dice.</p>",
    ]],
    // The link to the journal page «Quick Alchemy» (anchor only, no label) is followed by «benefits»: it would read «the quick alchemy benefits benefits»
    'Munitions Machinist': [['#quick-alchemy-benefits] benefits', '#quick-alchemy-benefits]{Quick Alchemy} benefits']],
    'Pristine Weapon': [['@Damage[1d6[bleed]]', '@Damage[1d6[persistent,bleed]]']],
};

/** Apply before both the plain text and the annotated spell description are exposed. */
export function fixKnownSpellDescription(name: string, html: string): string {
    return name === 'Ignite Ambition' ? html.replace('ambitions.The target', 'ambitions. The target') : html;
}

/** The feat description (raw Foundry HTML) with the known text errors of `FEAT_DESCRIPTION_FIXES` corrected. */
export function fixKnownFeatDescription(featName: string, html: string): string {
    return applyTextFixes(html, FEAT_DESCRIPTION_FIXES[featName]);
}

/** Match the raw Italian catalog to Foundry, then apply the same Remaster erratum as in English. */
export function fixKnownFeatDescriptionIt(rawId: string, html: string): string {
    if (rawId === 'IyWtJ1KSd6TTvfYQ') return html.replace('danni persistenti. Il tuo senso', 'danni persistenti.</p><p>Il tuo senso');
    if (rawId !== 'rHV8GUqqt8WLgTJp') return html; // Thaumaturge's Demesne, Dark Archive Remastered p. 46
    return html.replace(
        "il dominio è sorvegliato da tre custodi invisibili, come per un rituale riuscito di @UUID[Compendium.pf2e.spells-srd.Item.Phantasmal Custodians]{Custodi Fantasmatici}, e un oggetto nell'area ottiene una sentinella elementale, come per un rituale riuscito di @UUID[Compendium.pf2e.spells-srd.Item.Elemental Sentinel].",
        "tre servitori fantasma si occupano del dominio per una durata illimitata. Non sono servitori evocati e non devi concentrarti per mantenerli. Con un'azione che ha il tratto concentrazione puoi ordinare a uno di loro di svolgere un compito semplice. Il servitore prosegue finché non termina il compito o riceve un nuovo ordine.",
    );
}

/** Same, for the class features: words stuck together in Foundry («1spirit», Impossible Magic has the space; two sentences of the summoner's «Eidolon») and the stray «(Ad)» of the Undead Eidolon. */
const CLASS_FEATURE_DESCRIPTION_FIXES: Record<string, ReadonlyArray<readonly [string, string]>> = {
    // Player Core p. 185 and Archives of Nethys, Lesson of the Elements
    'Lesson of Elements': [['Item.Air Bubble]', 'Item.Gust of Wind]']],
    'School of Shadow Veils': [['feats-srd.Item.Slither]', 'spells-srd.Item.Slither]']],
    'Demon Eidolon': [['additional 1spirit damage', 'additional 1 spirit damage']],
    'Eidolon': [['your actions.You and your', 'your actions. You and your']],
    // Rival Academies p. 115: the 6th-rank sin spells of sloth are collective transposition AND teleport (the data lacks the second)
    'Sloth': [['@UUID[Compendium.pf2e.spells-srd.Item.Collective Transposition]</li>', '@UUID[Compendium.pf2e.spells-srd.Item.Collective Transposition], @UUID[Compendium.pf2e.spells-srd.Item.Teleport]</li>']],
    'Undead Eidolon': [['your level (Ad)and wake up', 'your level and wake up']],
};

// Foundry ships only localization keys for this feature. Keep the class headings and paragraph boundaries
// so filterSharedClassParagraphs can select the right section, including in a dual-class plan.
const repertoire: Record<string, [string, string, string?]> = {
    bard: ['Choose two 1st-rank occult spells and five occult cantrips.', 'At level 3, choose two 2nd-rank spells.'],
    oracle: ['Choose two 1st-rank divine spells and five divine cantrips.', 'At level 3, choose two 2nd-rank spells.'],
    psychic: [
        'Choose one 1st-rank occult spell and three occult cantrips. Your conscious mind adds another 1st-rank spell and two psi cantrips.',
        'At level 3, choose one 2nd-rank spell. Your conscious mind also grants spells as you unlock higher ranks.',
    ],
    sorcerer: [
        'Choose two 1st-rank spells and four cantrips from your bloodline’s tradition. Your bloodline adds a spell and a cantrip.',
        'The first spell of each new rank is the sorcerous gift listed for your bloodline. At level 3 you gain that gift and choose two other 2nd-rank spells.',
        'Bloodline spells cannot be swapped.',
    ],
    summoner: [
        'Choose one 1st-rank spell and five cantrips from your eidolon’s tradition.',
        'Choose your first 2nd-rank spell at level 3 and your second at level 4.',
        'Link spells cannot be swapped.',
    ],
};

function expandRepertoire(html: string): string {
    return html.replace(/@Localize\[PF2E\.SpecificRule\.ClassFeatures\.SpellRepertoire\.(\w+)\.(\w+)\]/g, (key, cls, part) => {
        const entry = repertoire[cls];
        if (!entry) return key;
        const [initial, progression, exception] = entry;
        switch (part) {
            case 'PartOne': return `Your repertoire lists the spells you can cast. At level 1, pick common spells or others you have access to. ${initial} To cast a ranked spell, spend a slot of the appropriate rank.`;
            case 'PartTwo': return `As you level up, add one spell of the same rank for each new slot. At level 2, choose another 1st-rank spell. ${progression} You can learn a spell you already know at a higher rank to cast it heightened.`;
            case 'PartThree': return 'A feat or ability that adds a spell to your repertoire gives no extra slot. An extra slot from such an ability grants no extra spell.';
            case 'SpellSwapping': return `When you level up and learn new spells, you may replace one old spell with another of the same rank, including a cantrip. You can also retrain spells during downtime.${exception ? ' ' + exception : ''}`;
            default: return key;
        }
    });
}

/** The class-feature description (raw Foundry HTML) with the known text errors of `CLASS_FEATURE_DESCRIPTION_FIXES` corrected. */
export function fixKnownClassFeatureDescription(featureName: string, html: string): string {
    if (featureName === 'Spell Repertoire') return expandRepertoire(html);
    return applyTextFixes(html, CLASS_FEATURE_DESCRIPTION_FIXES[featureName]);
}

function applyTextFixes(html: string, fixes: ReadonlyArray<readonly [string, string]> | undefined): string {
    let out = html;
    for (const [wrong, right] of fixes ?? []) out = out.split(wrong).join(right);
    return out;
}

/**
 * Fix known typos in Foundry rule elements without editing the source JSON.
 * Dwarven Thrower writes its DamageDice die as `diceSize`; the rule element key is `dieSize`
 * (the only reader, readDamageDice, ignores the rule otherwise).
 */
export function fixKnownRuleTypos<R extends Record<string, unknown>>(rules: R[] | undefined): R[] | undefined {
    if (!rules) return rules;
    let changed = false;
    // Golden Greaves: the book gives +1 to the Fortitude DC against forced movement and to the Reflex DC against effects that knock you prone, never
    // always. Foundry adds a manual toggle (`golden-greaves`) that makes both bonuses unconditional: dropped, so the bonuses keep only their forced-movement / prone predicates.
    const noGreavesToggle = rules.filter(rule => !(rule.key === 'RollOption' && rule.option === 'golden-greaves'));
    if (noGreavesToggle.length !== rules.length) { rules = noGreavesToggle; changed = true; }
    const fixed = rules.flatMap<R>((rule): R | R[] => {
        // Supramarine Chair and Land-delver's Chair (Howl of the Wild): «You increase your Speed to 20 feet or your swim Speed, whichever is lower». The data put `force`
        // on their land BaseSpeed, which REPLACES the Speed (recalculateSpeed, the shapes of a werecreature): it would lower a faster character, to 0 with no swim Speed.
        // It is an increase: no `force`. Matched by what the rule is
        if (rule.key === 'BaseSpeed' && rule.force === true && Array.isArray(rule.predicate) && rule.predicate.length === 1 && rule.predicate[0] === 'in-the-chair') {
            changed = true;
            const { force: _force, ...increase } = rule;
            return increase as unknown as R;
        }
        if (rule.key === 'FlatModifier' && Array.isArray(rule.predicate) && JSON.stringify(rule.predicate).includes('golden-greaves')) {
            changed = true;
            const predicate = (rule.predicate as unknown[]).map(p => {
                const or = (p as { or?: unknown[] } | null)?.or;
                if (!Array.isArray(or)) return p;
                const rest = or.filter(a => a !== 'golden-greaves');
                return rest.length === 1 ? rest[0] : { or: rest };
            });
            return { ...rule, predicate } as unknown as R;
        }
        // Berserker's Cloak (and Greater): Foundry gives the jaws and claws to a raging Barbarian with no animal instinct (`not feature:animal-instinct`). Player Core 2: «If you have an
        // animal instinct and the bestial rage instinct ability, instead of gaining these unarmed attacks, your unarmed attacks from the bestial rage instinct ability gain…»: they are lost
        // only with an animal instinct AND Bestial Rage (the Barbarian Dedication gives the instinct but not its ability: Instinct Ability does). `feature:bestial-rage` is decided by the sheet
        // (SheetFacts.bestialRage). Matched by what the rule is: a Strike that waits for the rage and for NOT having the animal instinct.
        if (rule.key === 'Strike' && Array.isArray(rule.predicate) && rule.predicate.includes('self:effect:rage') && rule.predicate.some(p => (p as { not?: unknown } | null)?.not === 'feature:animal-instinct')) {
            changed = true;
            return { ...rule, predicate: (rule.predicate as unknown[]).map(p => ((p as { not?: unknown } | null)?.not === 'feature:animal-instinct' ? { not: { and: ['feature:animal-instinct', 'feature:bestial-rage'] } } : p)) } as unknown as R;
        }
        // Skysunder (relic dagger, «Divine Retribution», minor relic gift). Its own item adds «Strikes made with Skysunder gain the deadly d4 trait» (Archives of Nethys, Equipment 2660: the
        // ItemAlteration of Foundry, kept); the generic gift (GM Core) is an activation that Strikes «dealing an additional damage die on a hit», which Foundry's item does not have: one die of
        // the weapon's own damage is added. The activation is a switch of the weapon (`divine-retribution`, spent by the Strike: strikeTraitToggles.ts). Matched by what the rule is (lotto H5)
        if (rule.key === 'ItemAlteration' && rule.property === 'traits' && rule.value === 'deadly-d4' && Array.isArray(rule.predicate) && rule.predicate.length === 1 && rule.predicate[0] === 'divine-retribution'
            && !rules.some(r => r.key === 'RollOption' && r.option === 'divine-retribution')) {
            changed = true;
            return [
                rule,
                { key: 'RollOption', option: 'divine-retribution', toggleable: true } as unknown as R,
                { key: 'DamageDice', diceNumber: 1, selector: '{item|_id}-damage', predicate: ['divine-retribution'] } as unknown as R,
            ];
        }
        // Mageslayer (Battlecry!, p. 8982-8990, and its own description): «deals an additional 1d6 spirit damage to any creature ... capable of casting spells from the arcane tradition».
        // Foundry writes `damageType: "mental"` on the die (the `mageslayer` switch): the damage is spirit. Matched by what the rule is.
        if (rule.key === 'DamageDice' && rule.damageType === 'mental' && Array.isArray(rule.predicate) && rule.predicate.length === 1 && rule.predicate[0] === 'mageslayer') {
            changed = true;
            return { ...rule, damageType: 'spirit' } as unknown as R;
        }
        if (rule.key === 'DamageDice' && 'diceSize' in rule && !('dieSize' in rule)) {
            changed = true;
            const { diceSize, ...rest } = rule;
            return { ...rest, dieSize: diceSize } as unknown as R;
        }
        return rule;
    });
    return changed ? fixed : rules;
}

// ============================================================================
// EFFECT LIBRARY RULE FIXES (applied by getEffectLibrary; the Foundry effect JSON is left untouched)
// ============================================================================
// key = effect name (spell-effect-* items), value = a corrector of that effect's rule list. Idempotent.

type EffectRuleFix = (rule: Record<string, unknown>) => Record<string, unknown> | Array<Record<string, unknown>>;

/**
 * Theatrical Mutagen: "if you're untrained in any of these skills, your proficiency bonus is equal to your level". Foundry writes it as
 * one `proficiency` FlatModifier (value = level) on all three skills, which the sheet would sum for a trained character too: one rule
 * per skill, held only while that skill is untrained (not `skill:<slug>:rank:1`).
 */
const untrainedProficiencyPerSkill: EffectRuleFix = rule => {
    if (rule.key !== 'FlatModifier' || rule.type !== 'proficiency' || !Array.isArray(rule.selector)) return rule;
    return (rule.selector as string[]).map(skill => ({ ...rule, selector: skill, slug: `${String(rule.slug ?? 'proficiency')}-${skill}`, predicate: [{ not: `skill:${skill}:rank:1` }] }));
};

/**
 * Cognitive Mutagen (Greater and Major): «You become trained in one Intelligence-based skill [Arcana, Crafting, Lore, Occultism, Society], chosen at creation»
 * (Major: «one skill»). Foundry writes no rule: a pick on the effect and, for the picked skill while untrained, the trained proficiency bonus (level + 2,
 * +2 without level: `trainedProficiency`, recalcEffects.ts). Added next to the bonus of the Benefit. «Lore» is `mutagen-lore`: the player's Lore
 * skills are their own, so the sheet shows a row of its own while the card is on (calculateSkills).
 */
function cognitiveTrainedSkill(skills: readonly string[]): EffectRuleFix {
    return rule => (rule.key === 'FlatModifier' && rule.type === 'item' && !rule.predicate
        ? [
            rule,
            { key: 'ChoiceSet', flag: 'mutagen-skill', rollOption: 'mutagen-skill', choices: skills.map(value => ({ value })) },
            ...skills.map(skill => ({
                key: 'FlatModifier', type: 'proficiency', selector: skill, value: '@actor.level+2', trainedProficiency: true,
                slug: `mutagen-trained-${skill}`, predicate: [`mutagen-skill:${skill}`, { not: `skill:${skill}:rank:1` }],
            })),
        ]
        : rule);
}
const INT_SKILLS = ['arcana', 'crafting', 'occultism', 'society', 'mutagen-lore'];
const ALL_SKILLS = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery', 'mutagen-lore'];

/** Cognitive Mutagen (Major): Foundry writes `encumberedAfterAddend` twice (2 and 4); «the maximum Bulk you can carry is reduced by 4» is `maxAddend` */
const cognitiveMajorRules: EffectRuleFix = rule => (rule.key === 'ActiveEffectLike' && rule.path === 'inventory.bulk.encumberedAfterAddend' && rule.value === 4
    ? { ...rule, path: 'inventory.bulk.maxAddend' } : cognitiveTrainedSkill(ALL_SKILLS)(rule));

/**
 * Serene Mutagen: the bonus "improves to +2 (+3) when you attempt Will saves against mental effects". Foundry writes it as an
 * AdjustModifier (upgrade) on the bonus; the effect library applies FlatModifiers only, so it becomes a second, higher item bonus to
 * Will held by the same predicate (like the Sanguine Mutagen save bonus): item bonuses do not stack, the higher one counts.
 */
const sereneMentalUpgrade: EffectRuleFix = rule => (rule.key === 'AdjustModifier' && rule.mode === 'upgrade' && rule.selector === 'will'
    ? { key: 'FlatModifier', selector: 'will', type: 'item', value: rule.value, predicate: rule.predicate, ...(rule.slug ? { slug: `${String(rule.slug)}-mental` } : {}) } : rule);

/**
 * Deadweight Mutagen: «+1 item bonus … to saving throws against effects that attempt to force you to move or knock you Prone». Foundry
 * writes it on the Fortitude and Reflex DCs only, which the player's sheet does not show: the same bonus is also a tick on the saves.
 */
const deadweightSaves: EffectRuleFix = rule => (rule.key === 'FlatModifier' && Array.isArray(rule.selector) && rule.selector.includes('fortitude-dc')
    ? [rule, { key: 'FlatModifier', selector: 'saving-throw', type: 'item', value: rule.value, predicate: [{ or: ['forced-movement', 'inflicts:prone'] }] }]
    : rule);

/**
 * Hydra Mutagen: «Once during the mutagen's effect, if you fail or critically fail a Will saving throw against a mental effect, you can
 * treat the result as one degree of success better.» Foundry writes no rule: a tick on the Will save.
 */
const hydraWillSave: EffectRuleFix = rule => (rule.key === 'FlatModifier' && Array.isArray(rule.selector) && rule.selector.includes('wis-skill-check')
    ? [rule, { key: 'AdjustDegreeOfSuccess', selector: 'will', adjustment: { failure: 'one-degree-better', criticalFailure: 'one-degree-better' }, predicate: ['item:trait:mental'] }]
    : rule);

/**
 * Prey Mutagen, Timely Dodge (reaction, one Strike): «a +1 circumstance bonus to AC» (+2, +3, +4 with the higher grades). Foundry only
 * describes it on the granted action: a switch of the situational panel that raises the AC.
 */
const timelyDodge = (bonus: number, variety?: string): Record<string, unknown> =>
    ({ key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: bonus, predicate: [...(variety ? [variety] : []), 'self:timely-dodge'], slug: `timely-dodge-${bonus}` });

const preyDodge = (bonus: number): EffectRuleFix => rule => (rule.key === 'FlatModifier' && rule.selector === 'land-speed' ? [rule, timelyDodge(bonus)] : rule);

/**
 * Prey Mutagen (Greater and Major) is one Foundry effect with the version asked (Compendium UUIDs, with predicates on the item it was
 * dropped from) and an AdjustModifier that raises the Speed of the major one: here two plain picks, each with its Speed and its AC.
 */
const preyVarieties: EffectRuleFix = rule => {
    const versions = [{ value: 'prey-mutagen-greater', label: 'Prey Mutagen (Greater)', speed: 30, ac: 3 }, { value: 'prey-mutagen-major', label: 'Prey Mutagen (Major)', speed: 40, ac: 4 }];
    if (rule.key === 'ChoiceSet') return { ...rule, choices: versions.map(({ value, label }) => ({ value, label })) };
    if (rule.key === 'AdjustModifier' || rule.key === 'ItemAlteration') return [];
    if (rule.key !== 'FlatModifier' || rule.selector !== 'land-speed') return rule;
    return versions.flatMap(v => [{ ...rule, value: v.speed, predicate: [`prey-mutagen:${v.value}`] }, timelyDodge(v.ac, `prey-mutagen:${v.value}`)]);
};

/**
 * Soothing Tonic: the four qualities are Compendium UUIDs in Foundry; as slugs they match the `soothing-tonic:<slug>` predicates of the FastHealing rules.
 * The Foundry choices carry `predicate: [{ not: 'parent:origin:item' }]` (the pick is offered only when the effect was not dropped from the
 * tonic itself, which fixes the quality): it is dropped on purpose, here the player always picks the quality. `label` is the English name
 * only; the picker shows the localized `effects.choiceValue.<slug>` strings (EffectLibraryPicker.optionLabel), never this label.
 */
const soothingTonicVariants: EffectRuleFix = rule => {
    if (rule.key !== 'ChoiceSet' || !Array.isArray(rule.choices)) return rule;
    const choices = (rule.choices as Array<Record<string, unknown>>).map(c => {
        const m = typeof c.value === 'string' ? c.value.match(/^Compendium\.pf2e\.equipment-srd\.Item\.(Soothing Tonic \(\w+\))$/) : null;
        if (!m) return c;
        return { value: m[1].toLowerCase().replace(/[()]/g, '').replace(/\s+/g, '-'), label: m[1] };
    });
    return { ...rule, choices };
};

/**
 * Effect: Cover (L-E3). Foundry's ChoiceSet carries objects as values ({bonus, level}) and the modifiers read them through
 * `@item.flags.pf2e.rulesSelections.cover.bonus`: neither is something the library can pick or resolve. Rewritten as a plain pick
 * (cover-lesser / cover-standard / cover-greater: prefixed because the picker's `effects.choiceValue.<value>` keys are global; roll option `cover-level`) and one rule per level with the bonus of the book (Player Core: +1 / +2 / +4):
 * lesser cover only helps AC, standard and greater also Reflex against area effects, Stealth to Hide / Sneak / avoid detection and the
 * Avoid Notice initiative. The prone variant (Take Cover while prone: greater cover against ranged attacks only, Archives of Nethys Actions 2307) is a fourth pick,
 * `cover-greater-prone`: AC only, and only with the «against ranged attacks» switch of the situational panel (Foundry reads `item:ranged` from the incoming
 * attack, which the sheet does not know).
 */
const COVER_BONUS: Array<[string, number]> = [['lesser', 1], ['standard', 2], ['greater', 4]];
const COVER_PRONE = 'greater-prone';
const coverRules: EffectRuleFix = rule => {
    if (rule.key === 'RollOption') return [];
    if (rule.key === 'ChoiceSet') {
        const levels = [...COVER_BONUS.map(([level]) => level), COVER_PRONE];
        return { key: 'ChoiceSet', flag: 'cover', rollOption: 'cover-level', prompt: rule.prompt, choices: levels.map(level => ({ value: `cover-${level}`, label: `${level} cover` })) };
    }
    if (rule.key !== 'FlatModifier' || typeof rule.selector !== 'string') return rule;
    const selector = rule.selector;
    const extra: unknown[] = Array.isArray(rule.predicate) ? rule.predicate.filter(p => !JSON.stringify(p).includes('cover-level') && !JSON.stringify(p).includes('prone')) : [];
    const modifier = (level: string, bonus: number, when: string[] = []) => ({ key: 'FlatModifier', selector, type: 'circumstance', value: bonus, slug: `cover-${selector}-${level}`, predicate: [...extra, `cover-level:cover-${level}`, ...when] });
    const modifiers = COVER_BONUS
        .filter(([level]) => selector === 'ac' || level !== 'lesser')
        .map(([level, bonus]) => modifier(level, bonus));
    return selector === 'ac' ? [...modifiers, modifier(COVER_PRONE, 4, ['self:effect:cover-vs-ranged'])] : modifiers;
};

/**
 * Effect: Follow The Expert (L-E3). The circumstance bonus is the ally's proficiency (+2 expert, +3 master, +4 legendary); Foundry
 * stores the rank as 2/3/4 and the bonus as `@item.flags.pf2e.rulesSelections.followTheExpertProficiency`. The pick becomes
 * fte-expert / fte-master / fte-legendary (prefixed: the picker's `effects.choiceValue.<value>` keys are global, so a plain "expert" would
 * name every effect's pick) and the bonus one rule per rank, held by the roll option the pick sets.
 * The sheet replaces the generic Lore selector (all Lores) with the actual subjects of this character in withFollowExpertLores.
 * The level as a proficiency bonus (any skill, "even if untrained") needs nothing more: a trained character already has more.
 */
const FOLLOW_EXPERT_RANKS: Array<[string, number]> = [['expert', 2], ['master', 3], ['legendary', 4]];
const followTheExpert: EffectRuleFix = rule => {
    if (rule.key === 'ChoiceSet' && rule.flag === 'followTheExpertSkill' && Array.isArray(rule.choices)) {
        return { ...rule, choices: (rule.choices as Array<Record<string, unknown>>).filter(c => c.value !== 'lore') };
    }
    if (rule.key === 'ChoiceSet' && rule.flag === 'followTheExpertProficiency') {
        return { ...rule, choices: FOLLOW_EXPERT_RANKS.map(([rank, bonus]) => ({ value: `fte-${rank}`, label: rank })) }; // no number in the label: with Keen Follower the same ranks give +3 / +4 (the preview shows the real one)
    }
    if (rule.key === 'FlatModifier' && rule.type === 'circumstance' && rule.slug === 'follow-the-expert-circumstance') {
        // Keen Follower (general feat, level 3): «+3 circumstance bonus if the ally you are following is an expert and +4 if your ally is a master». Foundry writes it
        // as an AdjustModifier (upgrade, +1) of the feat on this rule's slug, valued `@actor.flags.system.followTheExpertProficiency + 1` for ranks 2 and 3 (the flag
        // is the pick of this effect's `actorFlag` ChoiceSet): the sheet reads no actor flag, so the effect itself carries both numbers, chosen by owning the feat
        // (`feat:keen-follower`, level and builder rules of the feat apply). The two rules per rank exclude each other; a legendary ally stays +4 (rank 4 has no upgrade).
        return FOLLOW_EXPERT_RANKS.flatMap(([rank, bonus]) => {
            const rankAtom = `follow-the-expert:proficiency:rank:fte-${rank}`;
            const base = { ...rule, value: bonus, slug: `follow-the-expert-circumstance-${rank}`, predicate: [rankAtom] };
            if (rank === 'legendary') return [base];
            return [
                { ...base, predicate: [rankAtom, { not: KEEN_FOLLOWER_ATOM }] },
                { ...rule, value: bonus + 1, slug: `follow-the-expert-circumstance-${rank}-keen-follower`, predicate: [rankAtom, KEEN_FOLLOWER_ATOM] },
            ];
        });
    }
    return rule;
};
const KEEN_FOLLOWER_ATOM = 'feat:keen-follower';

/**
 * Thermal Nimbus (Lotto 2 impulsi): Foundry reads the damage type (cold or fire) from the kineticist's own flag
 * (`{item|origin.flags.pf2e.kineticist.thermalNimbus}`), which the sheet has no way to read: the type becomes an explicit ChoiceSet
 * (cold / fire) stored on the effect, and the resistance reads it like any other pick. The value (`@item.level`) is the kineticist's
 * level (`rankIsLevel`). The second rule (fire resistance junction while the kinetic aura is on: the junction's resistance is cumulative
 * with Nimbus, "+ the actor's level") keeps its predicate and also needs the pick to be fire: a junction of fire resistance adds
 * nothing to a cold Nimbus (Foundry's rule has no such condition).
 */
const THERMAL_NIMBUS_TYPE = '{item|origin.flags.pf2e.kineticist.thermalNimbus}';
const thermalNimbus: EffectRuleFix = rule => {
    if (rule.key !== 'Resistance' || rule.type !== THERMAL_NIMBUS_TYPE) return rule;
    const resistance = { ...rule, type: '{item|flags.pf2e.rulesSelections.thermalNimbus}' };
    // The ChoiceSet goes right before the first rule (the one without a predicate)
    return rule.predicate === undefined
        ? [{ key: 'ChoiceSet', flag: 'thermalNimbus', rollOption: 'thermal-nimbus', choices: [{ value: 'cold', label: 'Cold' }, { value: 'fire', label: 'Fire' }] }, resistance]
        : { ...resistance, predicate: [...(Array.isArray(rule.predicate) ? rule.predicate : [rule.predicate]), 'thermal-nimbus:fire'] };
};

/**
 * Body of Air (Lotto 2 impulsi): the impulse applies Spell Effect: Vapor Form, whose resistance is 8; "Level (+1) The resistance
 * increases by 1" makes it 8 + (kineticist level - 14). The value is written for the effect's own level range (14 to 20).
 */
const bodyOfAir: EffectRuleFix = rule =>
    (rule.key === 'Resistance' && rule.type === 'physical' && rule.value === 8 ? { ...rule, value: '8 + (@item.origin.level - 14)' } : rule);

/**
 * Spike Skin: the text says «resistance 4 to all physical damage ... Level (+2) The resistance and damage each increase by 2»;
 * Foundry's effect has `max(4, floor(level / 2))` (L8 4, L10 5, L14 7), which contradicts it (and the damage formula of the feat itself,
 * `floor((level - 8)/2)*2 + 2`). The resistance is 4 + 2 per two levels above 8: L8 4, L10 6, L14 10, L20 16.
 */
const spikeSkin: EffectRuleFix = rule =>
    (rule.key === 'Resistance' && rule.type === 'physical' && rule.value === 'max(4,floor(@item.origin.level / 2))'
        ? { ...rule, value: '4 + 2 * floor((@item.origin.level - 8) / 2)' } : rule);

/**
 * Fortune / misfortune effects of a SINGLE roll (lot «effetti di fortuna»): the roll that uses them ends them. Foundry marks only some of them
 * (`removeAfterRoll` on the RollTwice rule) and leaves it out where the granting spell / feat text says «the next ...»: the rule gets the flag here,
 * the sheet switches the effect off when the roll consumes its tick (spentEffects.ts). Idempotent.
 */
const singleRollTwice: EffectRuleFix = rule => (rule.key === 'RollTwice' ? { ...rule, removeAfterRoll: true } : rule);
/**
 * Same, for an effect whose RollTwice names the effect's OWN toggle (Bit of Luck: `bit-of-luck`, set by its RollOption; Bottled Omen: `bottled-omen`):
 * the sheet does not keep an effect's RollOption (instantiateEffect), and the effect being on already says «you can roll twice», so the predicate goes.
 */
const singleRollTwiceOwnOption = (option: string): EffectRuleFix => rule => {
    if (rule.key !== 'RollTwice') return rule;
    const { predicate: _predicate, ...rest } = rule;
    const own = Array.isArray(rule.predicate) && rule.predicate.length === 1 && rule.predicate[0] === option;
    return { ...(own ? rest : rule), removeAfterRoll: true };
};
/** Ill Omen: «the first time» on a Failure ends after one roll; on a Critical Failure it lasts «every time» */
const illOmenRolls: EffectRuleFix = rule => (rule.key === 'RollTwice' && JSON.stringify(rule.predicate) === '["ill-omen:failure"]' ? { ...rule, removeAfterRoll: true } : rule);

/**
 * Enlarge (spell effect, L14 of the H4 batch): Foundry offers Large / Huge as ChoiceSet values that are OBJECTS ({ size, reach, damage }) with a `parent:level` predicate (the spell's
 * rank), which the effect pipeline cannot read (string choices only; no rank). The sheet shows both sizes as plain choices that set the roll option `enlarge:<size>` (the player knows the
 * rank he cast it at), and each size is its own rule: Large = size Large, reach 10 (Huge for a Tiny start: «by 10 feet if you started out Tiny»), +2 status to melee damage; Huge = size Huge,
 * reach 15, +4. The Clumsy 1 GrantItem is read as it was (grantedConditions.ts). Description: «You grow to size Large and are clumsy 1. Your reach increases by 5 feet (or by 10 feet if you
 * started out Tiny), and you gain a +2 status bonus to melee damage. Heightened (4th) You grow to size Huge. The status bonus to melee damage is +4 and your reach increases by 10 feet…».
 * A target already that big or bigger ignores the entire card (applicableEffects in activeRules.ts).
 */
const enlarge: EffectRuleFix = rule => {
    if (rule.key === 'ChoiceSet' && rule.flag === 'enlarge') {
        return { key: 'ChoiceSet', flag: 'enlarge', rollOption: 'enlarge', prompt: rule.prompt, choices: [{ value: 'large', label: 'PF2E.ActorSizeLarge' }, { value: 'huge', label: 'PF2E.ActorSizeHuge' }] };
    }
    if (rule.key === 'CreatureSize') {
        return [
            { ...rule, value: 'large', reach: { override: 10 }, predicate: ['enlarge:large'] },
            { ...rule, value: 'huge', reach: { override: 15 }, predicate: ['enlarge:huge'] },
        ];
    }
    if (rule.key === 'FlatModifier' && rule.selector === 'melee-damage') {
        return [{ ...rule, value: 2, predicate: ['enlarge:large'] }, { ...rule, value: 4, predicate: ['enlarge:huge'] }];
    }
    return rule;
};

/**
 * Bonuses of ONE roll whose Foundry effect has no `removeAfterRoll` (the other 13 carry it): the spell or item text says «the next ... check», «the triggering
 * save / check». The FlatModifier gets the flag here, so the sheet gives it as a tick on the roll that switches the effect off (recalcEffects.ts `isSingleRollModifier`). Idempotent.
 * Physical Boost: «+2 status bonus to the next Acrobatics check, Athletics check, Fortitude save, or Reflex save»; Battlefield Persistence: «+2 status bonus to the triggering save»;
 * Orchestral Brooch: «+1 status bonus to your Performance check» (trigger: you attempt a Performance check); Skinstitch Salve (Stitch Wounds): «+2 item bonus to the triggering Medicine check».
 */
const singleRollModifier: EffectRuleFix = rule => (rule.key === 'FlatModifier' ? { ...rule, removeAfterRoll: true } : rule);

/**
 * Ancestral Form (Player Core 2 p. 258): «resistance 10 to all damage (except force, spirit, and damage from Strikes with the ghost touch property rune)».
 * Foundry's effect lists force and ghost touch only. Idempotent.
 */
const ancestralForm: EffectRuleFix = rule => {
    const exceptions = rule.key === 'Resistance' && Array.isArray(rule.exceptions) ? rule.exceptions as string[] : undefined;
    return exceptions && !exceptions.includes('spirit') ? { ...rule, exceptions: [...exceptions, 'spirit'] } : rule;
};

/**
 * Mighty Wings (Dragon Disciple 18): «If you spend 1 Focus Point to cast Dragon Wings, your fly Speed increases to 90 feet for the duration, unless your Speed is faster»; the spell
 * alone gives 60. The rule sits on the spell's effect and reads the feat, so the situational panel gets no second switch for the spell. The Dragon Claws effects the same sentence
 * names belong to a Legacy spell with no Remaster counterpart: nothing to apply
 */
const dragonWings: EffectRuleFix = rule => (rule.key === 'BaseSpeed' && rule.selector === 'fly' && rule.predicate === undefined
    ? [{ ...rule, predicate: [{ not: 'feat:mighty-wings' }] }, { ...rule, value: 'max(90,@actor.system.movement.speeds.land.value)', predicate: ['feat:mighty-wings'] }]
    : rule);

/**
 * Funeral Flames (spell text): «you can Dismiss the spell … to deal 1d6 persistent fire damage … if the target is undead, increase the persistent damage dice to d8s». The
 * effect writes plain dice behind a «dismiss» switch: it is persistent damage, and the player dismisses by rolling it, so no switch is left; the undead die is a roll of its own.
 */
const funeralFlames: EffectRuleFix = rule => {
    if (rule.key === 'DamageAlteration') return [];
    if (rule.key === 'RollOption' && rule.option === 'dismiss-funeral-flames') return [];
    if (rule.key !== 'DamageDice' || rule.slug !== 'funeral-flames') return rule;
    const { predicate: _dismiss, ...dice } = rule;
    // The Dismiss deals it, not the Strike: a critical hit does not multiply it
    const fire = { ...dice, category: 'persistent', notFromStrike: true };
    return [fire, { ...fire, dieSize: 'd8', predicate: ['target:trait:undead'], variant: 'undead' }];
};

/**
 * Emblazon Armament («a weapon or shield»): one question that lists both, instead of Foundry's «weapon or shield?» followed by the pick. A weapon takes the +1 damage,
 * a shield the +1 Hardness (read by shieldStats.ts); the pick keeps the weapon's flag, so an effect already saved stays on its weapon.
 */
const emblazonArmament: EffectRuleFix = rule => {
    if (rule.key === 'ChoiceSet') {
        if (rule.flag !== 'weapon') return [];
        const { predicate: _kind, ...pick } = rule;
        return { ...pick, choices: { ownedItems: true, types: ['weapon', 'shield'] } };
    }
    const { predicate: _kind, ...rest } = rule;
    return rest.key === 'ItemAlteration' ? { ...rest, itemId: '{item|flags.system.rulesSelections.weapon}' } : rest;
};

/** The pick of a damage type the sheet cannot read on someone else (the ally's offensive boost, the energy consumed) */
const damageTypeChoice = (types: readonly string[]) => ({ key: 'ChoiceSet', flag: 'damageType', choices: types.map(value => ({ value })) });
const CHOSEN_TYPE = '{item|flags.pf2e.rulesSelections.damageType}';

/**
 * A text under the outcome of the picked weapon's attack (weaponChoiceEffects.ts). The library drops Foundry's `Note` rules, whose texts are keys without a translation:
 * these are our own words in the two languages.
 */
const strikeNote = (flag: string, outcomes: string[], noteEn: string, noteIt: string) =>
    ({ key: 'StrikeNote', selector: `{item|flags.pf2e.rulesSelections.${flag}}-attack`, outcomes, noteEn, noteIt });

/**
 * Conductive Weapon: «The target becomes a +1 shock weapon. If any target … is wearing metal armor or is primarily made of metal, the electricity damage die from the shock
 * rune is 1d12». The 1d6 of the rune is part of every Strike (not a second time on a weapon that already has the rune); against metal a tick puts 1d12 in its place
 * (`replaces`). The effect's «metal target» switch is not shown by the library, so no switch is left.
 */
const conductiveWeapon: EffectRuleFix = rule => {
    if (rule.key === 'RollOption') return [];
    if (rule.key === 'AdjustStrike') {
        return { key: 'DamageDice', selector: '{item|flags.pf2e.rulesSelections.weapon}-damage', diceNumber: 1, dieSize: 'd6', damageType: 'electricity', predicate: [{ not: 'item:rune:property:shock' }, { not: 'item:rune:property:shockGreater' }] };
    }
    // The critical effect of the shock rune, which the weapon now has, against metal or not (GM Core)
    if (rule.key === 'DamageDice') {
        return [
            { ...rule, replaces: { dice: '1d6', damageType: 'electricity' } },
            strikeNote('weapon', ['criticalSuccess'],
                'Shock rune: on a critical hit the electricity arcs to up to two other creatures within 10 feet, dealing half the rune\'s electricity damage.',
                'Runa Folgorante: con un colpo critico l\'elettricità si propaga fino ad altre due creature entro 3 m, con metà dei danni da elettricità della runa.'),
        ];
    }
    return rule;
};

/** Extract Poison: «On your next successful attack with that weapon … you add 1d6 poison damage per level of the poison»: one Strike (a tick that ends the effect), the level is asked */
const extractPoison: EffectRuleFix = rule => {
    if (rule.key === 'ChoiceSet' && rule.flag === 'level') return { ...rule, choices: Array.from({ length: 25 }, (_, i) => ({ value: i + 1 })) };
    if (rule.key === 'DamageDice') return { ...rule, singleUse: true };
    return rule;
};

/** Mutate Weapon: «Select one unarmed attack you gained with Living Weapon»: the pick is one of those Strikes; the «+1 to attack rolls» of the accuracy pick is a plain bonus */
const mutateWeapon: EffectRuleFix = rule => {
    if (rule.key === 'ChoiceSet' && rule.flag === 'mutateWeaponTarget') return { ...rule, choices: { strikes: true, predicate: ['item:granted-by:living-weapon'] } };
    if (rule.key === 'FlatModifier') return { ...rule, settledByPick: true };
    return rule;
};

/** Drop of Convergent Waters: «Make a Strike with your fist or an unarmed attack from your ancestry»: the pick is one unarmed Strike; that Strike takes no property rune benefit */
const dropOfConvergentWaters: EffectRuleFix = rule => {
    if (rule.key !== 'ChoiceSet') return rule;
    return [
        { ...rule, choices: { strikes: true, predicate: ['item:category:unarmed'] } },
        strikeNote('attack', ['criticalSuccess', 'success', 'failure', 'criticalFailure'],
            'This Strike keeps the fundamental runes but not the property runes, and takes no penalties underwater.',
            'Questo Colpo conserva le rune fondamentali ma non quelle di proprietà e non subisce penalità sott\'acqua.'),
    ];
};

/**
 * Starlit Transformation: «You can fling bolts of starlight from your weapon with a Strike action, using your melee attack modifier … 1d4 force damage»: not a switch but
 * a tick of the damage roll (die d4, force, no Strength), so the same Strike card rolls both the blade and the bolt.
 */
const starlitTransformation: EffectRuleFix = rule => {
    if (rule.key === 'DamageAlteration' && rule.property === 'dice-faces') {
        const { predicate: _bolts, ...mode } = rule;
        return {
            ...mode, selectors: ['{item|flags.pf2e.rulesSelections.weapon}-damage'],
            boltMode: { damageType: 'force', name: 'Bolt of starlight (60 ft, arcane, force)', nameIt: 'Dardo di luce stellare (18 m, arcano, forza)' },
        };
    }
    if (rule.key === 'RollOption' || rule.key === 'DamageAlteration' || rule.key === 'AdjustStrike' || rule.key === 'AdjustModifier') return [];
    if (rule.key === 'ItemAlteration') return [];
    return rule;
};

/** Celestial Armaments: the critical hit's save is a note under the outcome of that weapon's attack; `{dc}` is written by the sheet that has the feat (weaponChoiceEffects.ts) */
const celestialArmaments: EffectRuleFix = rule => (rule.key === 'DamageDice'
    ? [rule, strikeNote('weapon', ['criticalSuccess'],
        'Critical hit: the target must succeed at a Fortitude save against {dc} or be blinded for 1d4 rounds.',
        'Colpo critico: il bersaglio deve superare un tiro salvezza su Tempra contro {dc} o è Accecato per 1d4 round.')]
    : rule);

/**
 * Phantasmal Doorknob (weapon): «If you critically succeed at a Strike with the weapon, the target is dazzled until the end of its next turn»; greater and major blind instead,
 * then 24 hours of temporary immunity.
 */
const phantasmalDoorknob: EffectRuleFix = rule => {
    if (rule.key !== 'ChoiceSet' || rule.flag !== 'effectPhantasmalDoorknobWeapon') return rule;
    const flag = 'effectPhantasmalDoorknobWeapon';
    return [
        rule,
        { ...strikeNote(flag, ['criticalSuccess'],
            'Critical hit: the target is dazzled until the end of its next turn.',
            'Colpo critico: il bersaglio è Abbagliato fino alla fine del suo prossimo turno.'), predicate: ['phantasmal-doorknob:phantasmal-doorknob'] },
        { ...strikeNote(flag, ['criticalSuccess'],
            'Critical hit: the target is blinded until the end of its next turn, then is temporarily immune to being blinded this way for 24 hours.',
            'Colpo critico: il bersaglio è Accecato fino alla fine del suo prossimo turno, poi è temporaneamente immune a questo accecamento per 24 ore.'),
        predicate: [{ or: ['phantasmal-doorknob:phantasmal-doorknob-greater', 'phantasmal-doorknob:phantasmal-doorknob-major'] }] },
    ];
};

/**
 * Emblazon Antimagic: one pick, weapon or shield (as Emblazon Armament). Weapon half: «When the weapon's wielder critically hits with the weapon, they can attempt to
 * counteract a spell on their target, using half their level, rounded up, as the counteract rank»; the shield half depends on the held shield (emblazonShield.ts), so
 * Foundry's FlatModifier is dropped.
 */
const emblazonAntimagic: EffectRuleFix = rule => {
    if (rule.key !== 'ChoiceSet') return [];
    if (rule.flag !== 'weapon') return [];
    const { predicate: _kind, ...pick } = rule;
    return [{ ...pick, choices: { ownedItems: true, types: ['weapon', 'shield'] } }, strikeNote('weapon', ['criticalSuccess'],
        'Critical hit: you can try to counteract a spell on the target (counteract rank {rank}); if you try, the emblazoned symbol disappears.',
        'Colpo critico: puoi tentare di contrastare un incantesimo sul bersaglio (grado di contrasto {rank}); se tenti, il simbolo impresso scompare.')];
};

/**
 * Emblazon Energy: one pick, weapon or shield (as Emblazon Armament), the energy and whether the cleric has a domain spell of that trait (asked for the shield too: the
 * shield's resistance needs it, Foundry asks it for the weapon only). Weapon half: «The weapon deals an extra 1d4 damage of that type. Increase this extra damage to 1d6 if
 * you have a domain spell with a trait matching that type». The shield half depends on the held shield (emblazonShield.ts), so Foundry's FlatModifier is dropped;
 * `ShieldResistance` is the shield's «resistance equal to half your level»: its `@item.level` is what asks an ally the cleric's level.
 */
const emblazonEnergy: EffectRuleFix = rule => {
    if (rule.key === 'ChoiceSet') {
        if (rule.flag === 'item') return { key: 'ChoiceSet', flag: 'weapon', choices: { ownedItems: true, types: ['weapon', 'shield'] } };
        if (rule.flag === 'damage') return { ...rule, flag: 'damageType' };
        if (rule.flag === 'dieSize') return { key: 'ChoiceSet', flag: 'matchingDomain', rollOption: 'emblazon-energy:domain', choices: [{ value: 'no' }, { value: 'yes' }] };
        return [];
    }
    if (rule.key !== 'DamageDice') return [];
    const dice = { ...rule, damageType: CHOSEN_TYPE };
    return [
        { ...dice, dieSize: 'd4', predicate: ['emblazon-energy:domain:no'] },
        { ...dice, dieSize: 'd6', predicate: ['emblazon-energy:domain:yes'] },
        { key: 'ShieldResistance', value: 'floor(@item.level/2)' },
    ];
};

/**
 * The shield spells (Shield, Glass Shield, Fire Shield): Foundry writes a whole shield over the actor (`system.attributes.shield`), which the sheet has no place for.
 * What reaches the sheet is the +1 circumstance bonus to AC; the shield's own numbers are `SpellShield`, written on the active effect (effectDescribe.ts) with the
 * heightened values of the spell. Casting Shield or Glass Shield «counts as using the Raise a Shield action»; the fire shield is raised like a normal shield, so its
 * +1 is a tick of the AC.
 */
const shieldSpell = (block: Record<string, unknown>, raised?: string): EffectRuleFix => rule => {
    if (rule.key === 'Resistance') return { ...rule, type: 'cold' };
    if (rule.key !== 'ActiveEffectLike' || rule.path !== 'system.attributes.shield') return [];
    return [
        { key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: 1, ...(raised ? { predicate: [raised] } : {}) },
        { key: 'SpellShield', ...block, ...(raised ? { raised } : {}) },
    ];
};

/** The raw paths of the three shield spells that `shieldSpell` stands in for (read by the rule coverage audit, K16) */
export const isShieldSpellRawPath = (effectName: string, path: string): boolean =>
    /^(?:Glass |Fire )?Shield$/.test(effectName) && /^(?:system\.attributes\.shield(?:\.|$)|flags\.pf2e\.fireShield\.resistance$)/.test(path);

/** Shining Arms: «When a creature wielding the weapon critically hits a foe, you can Dismiss the Spell as a reaction, causing the foe to be dazzled for 1 round» (then 10 minutes) */
const shiningArms: EffectRuleFix = rule => (rule.key === 'ChoiceSet'
    ? [rule, strikeNote('shiningArms', ['criticalSuccess'],
        'Critical hit: the caster of Light can Dismiss it as a reaction to make the foe dazzled for 1 round (then not again for 10 minutes).',
        'Colpo critico: chi ha lanciato Luce può Interrompere l\'incantesimo come reazione e il nemico è Abbagliato per 1 round (poi non più per 10 minuti).')]
    : rule);

/**
 * Beastmaster's Sigil (ranged weapon): «the target takes 1d6 persistent bleed damage» (greater 2d6, major 3d6: item descriptions and Treasure Vault p. 124).
 * Foundry's effect rolls 1d6 for the first two grades and 2d6 for the major.
 */
const beastmastersSigilRanged: EffectRuleFix = rule => {
    if (rule.key !== 'DamageDice' || !Array.isArray(rule.predicate)) return rule;
    const [adjacent, grade] = rule.predicate;
    const tier = (slug: string, diceNumber: number) => ({ ...rule, diceNumber, predicate: [adjacent, `beastmasters-sigil:${slug}`] });
    return grade === 'beastmasters-sigil:beastmasters-sigil-major'
        ? tier('beastmasters-sigil-major', 3)
        : [tier('beastmasters-sigil', 1), tier('beastmasters-sigil-greater', 2)];
};

/** Consume Energy (augment Strike): the type of the energy consumed is asked */
const consumeEnergy: EffectRuleFix = rule => {
    if (rule.key === 'ChoiceSet') return [rule, damageTypeChoice(['acid', 'cold', 'electricity', 'fire', 'force', 'mental', 'poison', 'sonic', 'spirit', 'vitality', 'void'])];
    return rule.key === 'DamageDice' ? { ...rule, damageType: CHOSEN_TYPE } : rule;
};

/** Helpful Tinkering: the ally's offensive boost is asked (the seven types of Offensive Boost) */
const helpfulTinkering: EffectRuleFix = rule => {
    if (rule.key === 'ChoiceSet') return [rule, damageTypeChoice(['acid', 'bludgeoning', 'cold', 'electricity', 'fire', 'piercing', 'slashing'])];
    return rule.key === 'DamageDice' ? { ...rule, damageType: CHOSEN_TYPE } : rule;
};

/**
 * Invoke Offense: «an unarmed attack […] At 5th level […] a striking rune. At 12th level […] greater striking […] At 20th level […] major striking».
 * Foundry writes the Strike without a slug (its name is a label of its own) and the rune as one `ternary` the sheet's rune reader does not take: one rule per grade.
 */
const invokeOffense: EffectRuleFix = rule => {
    if (rule.key === 'Strike') return { ...rule, slug: 'invoke-offense' };
    if (rule.key !== 'ItemAlteration' || rule.property !== 'runes-striking') return rule;
    return [[5, 1], [12, 2], [20, 3]].map(([level, value]) => ({ ...rule, value, predicate: [{ gte: ['self:level', level] }] }));
};

/**
 * «Whenever you deal damage with a Strike, you can choose to have that Strike deal spirit damage»: Foundry alters the damage of the roll
 * (`DamageAlteration` on `strike-damage`), which the sheet reads for extra dice only. The same choice as an `ItemAlteration` of the weapons: their line follows the toggle.
 */
const oneWithTheSpirits: EffectRuleFix = rule => (rule.key === 'DamageAlteration'
    ? { key: 'ItemAlteration', itemType: 'weapon', mode: 'override', property: 'damage-type', value: rule.value, predicate: rule.predicate }
    : rule);

const EFFECT_RULE_FIXES: Record<string, EffectRuleFix> = {
    // NPC Core, Root Leshy Groundskeeper: set land Speed to zero after all modifiers (recalcMovementSenses).
    'Root in Place': r => r.selector === 'land-speed' ? [] : r,
    // shieldStats.isShieldRaised supplies the effective state to all readers, including the broken shield check.
    'Cenotaph Stance': r => r.path === 'system.attributes.shield.raised' ? [] : r,
    "Paragon's Guard": r => r.path === 'system.attributes.shield.raised' ? [] : r,
    'Buckler Dance': r => r.path === 'system.attributes.shield.raised' ? [] : r,
    // Size and reach are derived from the size before entering the stance, without a second player choice.
    "Assume Earth's Mantle": r => ['ChoiceSet', 'CreatureSize', 'ActiveEffectLike'].includes(String(r.key)) ? [] : r,
    'Stunt Performer Stance': r => r.key !== 'FlatModifier' ? r : [
        { ...r, selector: 'reflex', predicate: [] },
        { ...r, selector: 'skill-check', predicate: ['action:escape'] },
    ],
    // Both benefits of Six Pillars are per-roll choices.
    'Six Pillars Stance': r => r.key === 'RollOption' ? [] : r.selector === 'ac'
        ? { ...r, predicate: ['six-pillars-reaction'] }
        : { ...r, selector: 'damage', predicate: ['item:category:unarmed', 'six-pillars-cast'] },
    'Invoke Offense': invokeOffense,
    'One with the Spirits': oneWithTheSpirits,
    // «Choose a movement type: burrow, climb, fly, or swim»: Foundry takes the options from its own list of Speeds (`config: speedTypes`), which the sheet does not have
    'Invoke Movement': rule => (rule.key === 'ChoiceSet' ? { ...rule, choices: ['burrow', 'climb', 'fly', 'swim'].map(value => ({ value })) } : rule),
    // The critical failure's misfortune is its own library entry (switched on next to this one, see the note): the degree is not asked
    'Expel Maelstrom (Failure or Critical Failure)': rule => (rule.key === 'ChoiceSet' || rule.key === 'GrantItem' ? [] : rule),
    'Funeral Flames': funeralFlames,
    'Emblazon Armament': emblazonArmament,
    'Conductive Weapon': conductiveWeapon,
    'Extract Poison': extractPoison,
    'Mutate Weapon': mutateWeapon,
    'Drop of Convergent Waters': dropOfConvergentWaters,
    'Starlit Transformation': starlitTransformation,
    'Celestial Armaments': celestialArmaments,
    'Phantasmal Doorknob - Weapon': phantasmalDoorknob,
    'Beastmaster\'s Sigil - Ranged Weapon': beastmastersSigilRanged,
    'Emblazon Antimagic': emblazonAntimagic,
    'Emblazon Energy': emblazonEnergy,
    // «The shield has Hardness 5 … Heightened (+2) The shield's Hardness increases by 5»
    'Shield': shieldSpell({ noteKey: 'effects.spellShield.force', value: '5*ceil(@item.level/2)' }),
    // «Heightened (3rd) … Hardness 4 … 3d4», (5th) 7 and 4d4, (7th) 10 and 5d4, (9th) 12 and 6d4
    'Glass Shield': shieldSpell({
        noteKey: 'effects.spellShield.glass',
        value: 'ternary(gte(@item.level,9),12,ternary(gte(@item.level,7),10,ternary(gte(@item.level,5),7,ternary(gte(@item.level,3),4,2))))',
        dice: 'ternary(gte(@item.level,9),6,ternary(gte(@item.level,7),5,ternary(gte(@item.level,5),4,ternary(gte(@item.level,3),3,1))))',
    }),
    // «Hardness 10 … 40 HP … 2d6 fire damage. Heightened (+2) … the HP increase by 10, and the fire damage increases by 1d6»
    'Fire Shield': shieldSpell({ noteKey: 'effects.spellShield.fire', value: 10, hp: '40+10*floor((@item.level-4)/2)', dice: '2+floor((@item.level-4)/2)' }, 'fire-shield-raised'),
    'Shining Arms': shiningArms,
    'Consume Energy (Augment Strike)': consumeEnergy,
    'Helpful Tinkering': helpfulTinkering,
    'Dragon Wings': dragonWings,
    'Ancestral Form': ancestralForm,
    'Physical Boost': singleRollModifier,
    'Battlefield Persistence': singleRollModifier,
    'Orchestral Brooch': singleRollModifier,
    'Skinstitch Salve': singleRollModifier,
    'Enlarge': enlarge,
    'Sure Strike': singleRollTwice,
    'True Target': singleRollTwice,
    'Bit of Luck': singleRollTwiceOwnOption('bit-of-luck'),
    'Bottled Omen': singleRollTwiceOwnOption('bottled-omen'),
    'Albatross Curse (Failure)': singleRollTwice,
    'Albatross Curse (Critical Failure)': singleRollTwice,
    'Ill Omen': illOmenRolls,
    'Bless Ally': singleRollTwice,
    'Fortunate Blow': singleRollTwice,
    'Guiding Words': singleRollTwice,
    'Inspired Stratagem': singleRollTwice,
    'Wish for Luck': singleRollTwice,
    'Spike Skin': spikeSkin,
    'Thermal Nimbus': thermalNimbus,
    'Body of Air': bodyOfAir,
    // Pact Broker (L-E5b-1): the penalty is only against the hex's origin and their allies (Foundry applies it to every attack and
    // damage roll): a roll-context predicate makes it an optional modifier the player ticks on those rolls
    'Pact Broker': rule => (rule.key === 'FlatModifier' && rule.slug === 'pact-broker-penalty' && !rule.predicate ? { ...rule, predicate: ['target:pact-broker-side'] } : rule),
    // Chatterer of Follies (L-E5b-1): Remaster text of the item says "illusion and mental spells"; the effect still says enchantment (legacy trait)
    'Chatterer of Follies': rule => (rule.key === 'FlatModifier' && rule.selector === 'will' && JSON.stringify(rule.predicate) === '[{"or":["enchantment","illusion"]}]'
        ? { ...rule, predicate: [{ or: ['mental', 'illusion'] }] } : rule),
    // Aquatic Combat (environment effect of the library): only the Resistance is a rule of the effect pipeline. The -2 to bludgeoning / slashing attacks and the range
    // halving are read from the active effect by weaponRange.ts (optional tick / increment), the Off-Guard by activeRules.ts (not with a swim Speed: Foundry's GrantItem
    // would give it to everybody); fire suppression is applied to typed damage in the Strike and spell readers
    'Aquatic Combat': rule => (rule.key === 'Resistance' ? rule : []),
    'Cover': coverRules,
    'Follow The Expert': followTheExpert,
    'Theatrical Mutagen (Lesser)': untrainedProficiencyPerSkill,
    'Theatrical Mutagen (Moderate)': untrainedProficiencyPerSkill,
    'Theatrical Mutagen (Greater)': untrainedProficiencyPerSkill,
    'Theatrical Mutagen (Major)': untrainedProficiencyPerSkill,
    'Serene Mutagen (Lesser)': sereneMentalUpgrade,
    'Serene Mutagen (Moderate)': sereneMentalUpgrade,
    'Serene Mutagen (Greater)': sereneMentalUpgrade,
    'Cognitive Mutagen (Greater)': cognitiveTrainedSkill(INT_SKILLS),
    'Cognitive Mutagen (Major)': cognitiveMajorRules,
    // Specializzazione di artigli e fauci: Foundry la scrive su `{item|id}-damage`, che la scheda non legge. La calcola getWeaponDamageParts (pf2e-math.ts)
    'Bestial Mutagen (Major)': rule => (rule.selector === '{item|id}-damage' ? [] : rule),
    'Deadweight Mutagen (Lesser)': deadweightSaves,
    'Deadweight Mutagen (Moderate)': deadweightSaves,
    'Deadweight Mutagen (Greater)': deadweightSaves,
    'Deadweight Mutagen (Major)': deadweightSaves,
    'Hydra Mutagen': hydraWillSave,
    'Prey Mutagen (Lesser)': preyDodge(1),
    'Prey Mutagen (Moderate)': preyDodge(2),
    'Prey Mutagen': preyVarieties,
    'Soothing Tonic': soothingTonicVariants,
    // Musical Accompaniment (Remaster): the -4 to Stealth is a circumstance penalty; Foundry writes it as status
    'Musical Accompaniment': rule => (rule.key === 'FlatModifier' && rule.selector === 'stealth' && rule.type === 'status' && rule.value === -4 ? { ...rule, type: 'circumstance' } : rule),
    // «+2 against mental effects. If you're legendary in Occultism, the bonus against mental effects increases to +3»: Foundry raises the +2 with an
    // AdjustModifier the sheet does not apply to effects; here the +2 steps aside and a +3 takes its place, so one tick shows
    'Daydream Trance': rule => {
        if (rule.key === 'AdjustModifier') return [];
        if (rule.key !== 'FlatModifier' || rule.slug !== 'daydream-trance-mental') return rule;
        return [
            { ...rule, predicate: ['item:trait:mental', { not: 'skill:occultism:rank:4' }] },
            { ...rule, value: 3, predicate: ['item:trait:mental', 'skill:occultism:rank:4'] },
        ];
    },
    // Library entry received by the others in the emanation: the predicate that spares the one in the state does not belong to them, and neither
    // do the rules of the owner (the aura itself, the signature of the effect, Expel Maelstrom)
    'Curse Maelstrom State': rule => {
        if (rule.key !== 'FlatModifier') return [];
        const { predicate: _own, ...others } = rule;
        return others;
    },
    // Dueling Parry (SF2-QA1-B, B01): the +2 is the Parry bonus of the feat; Foundry writes the effect's FlatModifier without the `parry-bonus` slug that the
    // feat's own AdjustModifier ("no hand free: 0", `hands-free:0`) points at, so holding an object never took it away and the "object in hand" row never showed
    'Dueling Parry': rule => (rule.key === 'FlatModifier' && rule.selector === 'ac' && rule.slug === undefined ? { ...rule, slug: 'parry-bonus' } : rule),
    // Adapt Self (Swim): half the Speed, rounded down to a multiple of 5 feet (25 -> 10, 30 -> 15); Foundry's round(x/2) gives 13 for 25
    'Adapt Self (Swim)': rule => (rule.key === 'BaseSpeed' && rule.selector === 'swim' && typeof rule.value === 'string' && rule.value.startsWith('round(')
        ? { ...rule, value: 'floor(@actor.system.movement.speeds.land.value/10)*5' } : rule),
};

/**
 * Rules text that the Foundry effect item leaves out (it is only in the description of the item that grants the effect, never in the
 * effect's own text or rules): appended to the effect description (English) and listed in the effect lines by i18n key.
 * Sea Touch Elixir (Moderate, Greater): "granting you a swim Speed of 20 feet for 1 hour, and you can breathe underwater".
 */
const EFFECT_EXTRA_NOTES: Record<string, { key: string; text?: string }> = {
    // Spirit spells (custom-items/effects): not creatures, the reminder is the whole card
    'Spiritual Armament': { key: 'effects.note.spiritualArmament', text: 'Not a creature: no auras or ally bonuses. It attacks only when you Cast or Sustain it, on your turn, and uses your multiple attack penalty.' },
    'Spiritual Guardian': { key: 'effects.note.spiritualGuardian', text: 'Not a creature: no auras or ally bonuses. It attacks, or picks whom to protect, only when you Cast or Sustain it; the protection lasts until you order something else. Its attack uses your multiple attack penalty. You and your allies can flank with it. While protecting and adjacent, it takes the first 10 damage instead of the ally: subtract it from its Hit Points.' },
    'Spiritual Weapon': { key: 'effects.note.spiritualWeapon', text: 'Not a creature: no auras or ally bonuses, no flanking. It Strikes only when you Cast or Sustain it, on your turn, and uses your multiple attack penalty.' },
    'Sea Touch Elixir (Moderate)': { key: 'effects.note.breatheUnderwater', text: 'You can breathe underwater.' },
    'Sea Touch Elixir (Greater)': { key: 'effects.note.breatheUnderwater', text: 'You can breathe underwater.' },
    // Drowsy Sun Eye Drops: the effect text already says "30 feet", but the Sense rule's range is dropped by the sheet (vision
    // senses keep no range, see senseDetail): only the localized line in the effect lines is added (no `text`: it would duplicate the description)
    'Drowsy Sun Eye Drops': { key: 'effects.note.darkvision30' },
    // Skinstitch Salve: the +2 is for the check that triggered the salve: a tick on that Medicine check that switches the effect off (`singleRollModifier`)
    'Skinstitch Salve': { key: 'effects.note.skinstitchTrigger', text: 'Only for the check that triggered the salve (Treat Wounds, Battle Medicine or Administer First Aid): tick the bonus on that roll and the effect switches off by itself (with physical dice, switch it off by hand).' },
    // A bonus to AC «against the triggering attack» (AC is not rolled: no roll can switch it off): the player switches the effect off after that attack
    'Cutting Eye': { key: 'effects.note.cuttingEyeAc', text: 'With the AC pick, the +2 holds against one attack: switch the effect off after that attack. With a save pick, tick the bonus on that save and the effect switches off by itself.' },
    "Guardian's Deflection": { key: 'effects.note.acOneAttack', text: 'Only against the triggering attack: switch the effect off after that attack.' },
    'Repel Metal': { key: 'effects.note.acOneAttack', text: 'Only against the triggering attack: switch the effect off after that attack.' },
    'Defense of Liberty': { key: 'effects.note.acOneAttack', text: 'Only against the triggering attack: switch the effect off after that attack.' },
    // Ongoing Selfishness (L-E5): the resistance holds only against the enemy that triggered the reaction, until the end of the turn: the sheet
    // cannot tell the enemy, so the effect is a manual switch (on while it applies) and the line says whom it covers
    'Ongoing Selfishness': { key: 'effects.note.ongoingSelfishness', text: 'Only against damage from the enemy that triggered the reaction, until the end of the turn.' },
    // Overwatch Dedication: «When you roll Perception for initiative…»; the effect item says only «initiative rolls» (initiativeSkill.ts leaves it out of a skill initiative)
    'Overwatch Field': { key: 'effects.note.overwatchPerception', text: 'Only when you roll Perception for initiative.' },
    // The trances and the maelstrom: what the action or the Dedication says and the effect item leaves out
    'Daydream Trance': { key: 'effects.note.daydreamTrance', text: 'Dismissing it takes a successful Will save against your own class or spell DC; once it ends you can’t enter it again for 1 minute.' },
    'Enter Spirit Trance': { key: 'effects.note.spiritTrance', text: 'When the trance ends, remove the temporary Hit Points it gave (HP window); you can’t enter it again for 1 minute.' },
    'Curse Maelstrom State': { key: 'effects.note.curseMaelstrom', text: 'From another creature’s curse: only while you are within 10 feet of it (15 feet if it has expanded it).' },
    'Expel Maelstrom (Failure or Critical Failure)': { key: 'effects.note.expelMaelstromCritical', text: 'On a critical failure also switch on «Expel Maelstrom (Misfortune)».' },
    'Invoke Defense': { key: 'effects.note.invokeTrance', text: 'Needs the spirit trance: it lasts as long as the trance and ends with it.' },
    'Invoke Movement': { key: 'effects.note.invokeTrance', text: 'Needs the spirit trance: it lasts as long as the trance and ends with it.' },
    'Invoke Offense': { key: 'effects.note.invokeTrance', text: 'Needs the spirit trance: it lasts as long as the trance and ends with it.' },
    'One with the Spirits': { key: 'effects.note.oneWithTheSpirits', text: 'You can’t use this concealment to Hide. To deal spirit damage with your Strikes, switch it on under Situational effects. If you would be knocked Unconscious or your Dying value would increase, at the start of your next turn you go back to 30 Hit Points and the effect ends. Once per hour' },
    // L-K16-3b-2: effects of a single roll. The sheet does not switch them off after the roll (no removeAfterRoll), so while they stay on they apply to every roll: the note says to switch them off
    'Discord Fulu': { key: 'effects.note.discordFuluFirstFailure', text: 'Only the first failure on a Diplomacy check becomes a critical failure: switch the effect off after that roll.' },
    // Its bonus is a tick on the save that switches the effect off (`removeAfterRoll`, recalcEffects.ts `isSingleRollModifier`); the degree rule holds while the effect is on
    'Tempt Fate': { key: 'effects.note.temptFateOneSave', text: 'Only for the saving throw that triggered the spell: tick the bonus on that roll and the effect switches off by itself (with physical dice, switch it off by hand).' },
    'Orchestral Brooch': { key: 'effects.note.orchestralBroochOneCheck', text: 'Only for one Performance check: tick the bonus on that roll and the effect switches off by itself (with physical dice, switch it off by hand).' },
    // SF-L8 (B-volo): Foundry keeps the PRE-remaster Juvenile Flight effect (Ancestry Guide, level 9 feat: fly Speed = land Speed, +10 status with
    // Fledgling Flight). The Remaster feat (Infernal Inheritance, level 5) only raises the fly Speed of Fledgling Flight's move to 25 feet
    'Juvenile Flight': { key: 'effects.note.juvenileFlightLegacy', text: 'Pre-remaster version (level 9 feat): the Remaster Juvenile Flight (level 5) only raises the fly Speed of Fledgling Flight to 25 feet' },
    // Scout (sf2-protective-sheath): Scout Dedication / Unwavering Guide raise the AdjustModifier `scouting-bonus` to +2, which Foundry reads on the
    // owner's own effect; the books say it is the bonus the scout GRANTS the allies, so when an ally scouted for the player the +2 does not apply
    'Scout': { key: 'effects.note.scoutGrantedBonus', text: 'The +2 of Scout Dedication and Unwavering Guide is the bonus you grant the allies you scout for: if an ally scouted for you, the bonus you receive stays +1.' },
    // L-K16-3b-3: Desperate Swing is for one Strike (the MAP sentence is already in the description; its AdjustModifier is not read: the player picks the MAP by hand)
    'Desperate Swing': { key: 'effects.note.desperateSwingOneStrike', text: 'Only for one Strike: switch the effect off after that Strike' },
    // Mutagens: the parts of Benefit and Drawback that are no number on the sheet (no `text`: the description already has them)
    'Applereed Mutagen (Lesser)': { key: 'effects.note.applereedSize' },
    'Applereed Mutagen (Moderate)': { key: 'effects.note.applereedSize' },
    'Applereed Mutagen (Greater)': { key: 'effects.note.applereedSize' },
    'Deadweight Mutagen (Major)': { key: 'effects.note.deadweightSizes' },
    'Hydra Mutagen': { key: 'effects.note.hydra' },
    'Ichthyosis Mutagen': { key: 'effects.note.ichthyosisTracked' },
    'Ommatophoric Mutagen': { key: 'effects.note.allAroundVision' },
    'Prey Mutagen (Lesser)': { key: 'effects.note.preyHunted' },
    'Prey Mutagen (Moderate)': { key: 'effects.note.preyHunted' },
    'Prey Mutagen': { key: 'effects.note.preyHunted' },
};

/**
 * Library effects that belong to a pre-remaster version of a feat the data now has in its Remaster form: never suggested from the
 * feat of the same name (the player can still switch them on by hand; the effect text says which version they are).
 */
const LEGACY_VERSION_EFFECTS = new Set(['Juvenile Flight']);
export function isLegacyVersionEffect(name: string): boolean {
    return LEGACY_VERSION_EFFECTS.has(name);
}

/** The text the effect's Foundry item omits (see EFFECT_EXTRA_NOTES), if any; `text` is absent when the description already has it */
export function effectExtraNote(name: string): { key: string; text?: string } | undefined {
    return EFFECT_EXTRA_NOTES[name];
}

// ============================================================================
// BATTLE FORM FIXES (fix 1G, N08): numbers the Foundry effect of a battle form gets wrong, checked on the books (Impossible Magic p. 122 Angel Form,
// p. 130-134 Daemon / Demon / Devil / Element Embodied; Player Core: Dinosaur Form, Monstrosity Form p. 344). Rules are corrected IN PLACE (a new one only
// goes at the end): the audit matches the raw rules with the parsed ones by position.
// ============================================================================

interface BattleFormStrikeData {
    damage?: { damageType?: string; dice?: number; die?: string; modifier?: number };
    modifier?: number;
    traits?: string[];
    range?: { increment: number };
    ability?: string;
    baseType?: string;
    category?: string;
}

interface BattleFormValues {
    armorClass?: { modifier: string };
    size?: string;
    senses?: Record<string, object>;
    traits?: string[];
    tempHP?: number;
    speeds?: Record<string, number>;
    skills?: Record<string, { modifier: number }>;
    strikes?: Record<string, BattleFormStrikeData>;
}

interface BattleFormRawRule {
    key?: string;
    predicate?: unknown;
    overrides?: BattleFormValues;
    brackets?: Array<{ start: number; value: BattleFormValues; tempHP?: number }>;
    /** Options of a `ChoiceSet` rule */
    choices?: Array<{ label: string; value: string }>;
    /** Fields of a `FlatModifier` rule */
    type?: string;
    value?: number;
    /** Fields of a `DamageDice` rule */
    selector?: string | string[];
    damageType?: string;
    diceNumber?: number | string;
    dieSize?: string;
    category?: string;
    /** Not a Foundry field: the user of the form takes the same damage as this die, so it has its own roll */
    recoil?: boolean;
}

interface BattleFormRawSystem {
    level?: { value?: number };
    rules?: BattleFormRawRule[];
}

/** The BattleForm rules of the effect; with `variant` only the one of that pick (`angel-form:tennin`) */
function battleFormRules(system: BattleFormRawSystem, variant?: string): BattleFormRawRule[] {
    return (system.rules ?? []).filter(r => r.key === 'BattleForm' && (!variant || JSON.stringify(r.predicate ?? '').includes(`"${variant}"`)));
}

function fixStrikes(rule: BattleFormRawRule, attack: number | undefined, damageBonus: number, slugs?: string[]): void {
    for (const [slug, strike] of Object.entries(rule.overrides?.strikes ?? {})) {
        if (slugs && !slugs.includes(slug)) continue;
        if (attack !== undefined) strike.modifier = attack;
        if (strike.damage) strike.damage.modifier = damageBonus;
    }
}

/** The `DamageDice` rules of the effect whose predicate names the pick (`devil-form:levaloch`) */
function damageDiceRules(system: BattleFormRawSystem, variant: string): BattleFormRawRule[] {
    return (system.rules ?? []).filter(r => r.key === 'DamageDice' && JSON.stringify(r.predicate ?? '').includes(`"${variant}"`));
}

/** One extra die on a Strike of one variant, appended: the positions of the Foundry rules stay */
function addStrikeDie(system: BattleFormRawSystem, variant: string, strike: string, damageType: string): void {
    system.rules!.push({ key: 'DamageDice', predicate: [variant], selector: `${strike}-damage`, diceNumber: 1, dieSize: 'd6', damageType });
}

/**
 * Element Embodied as the Remaster spell writes it (Impossible Magic p. 134): Athletics / Acrobatics +36 (Foundry writes +23), damage bonus +15 on
 * every Strike, and the dice of the ranged one. Foundry keeps the «listed damage» of the older text, a different number for each Strike.
 */
const elementEmbodied = (skill: 'athletics' | 'acrobatics', ranged: string, die: 'd8' | 'd10') => (system: BattleFormRawSystem) => {
    for (const rule of battleFormRules(system)) {
        rule.overrides!.skills![skill]!.modifier = 36;
        fixStrikes(rule, undefined, 15);
        Object.assign(rule.overrides!.strikes![ranged].damage!, { dice: 3, die });
    }
};

const BATTLE_FORM_FIXES: Record<string, (system: BattleFormRawSystem) => void> = {
    // Secrets of Magic, Daemon Form: claw «Damage 2d10+10 piercing plus 1d6 evil and 1d6 persistent bleed» (Foundry drops the +10)
    'Spell Effect: Daemon Form (Piscodaemon)': system => {
        for (const rule of battleFormRules(system)) rule.overrides!.strikes!.claw.damage!.modifier = 10;
    },
    // Impossible Magic, Aberrant Form: «choose chuul, gogiteth, gug, or ofalth» (Foundry keeps the older otyugh and has no ofalth). The jaws of gogiteth
    // and otyugh have no reach in either text (Foundry gives them 10 feet); at 6th rank «the reach of your attacks increases by 5 feet»
    'Spell Effect: Aberrant Form': system => {
        for (const variant of ['aberrant-form:gogiteth', 'aberrant-form:otyugh']) {
            for (const rule of battleFormRules(system, variant)) {
                rule.overrides!.strikes!.jaws.traits = [];
                for (const bracket of rule.brackets ?? []) bracket.value.strikes!.jaws.traits = bracket.start >= 6 ? ['reach-10'] : [];
            }
        }
        const options = system.rules!.find(r => r.key === 'ChoiceSet')!.choices!;
        if (options.some(o => o.value === 'ofalth')) return;
        options.splice(options.findIndex(o => o.value === 'otyugh'), 0, { label: 'PF2E.BattleForm.AberrantForm.ChoiceSet.Ofalth', value: 'ofalth' });
        // «Ofalth Speed 30 feet; +2 circumstance bonus on saves against disease and poison; Melee fist (reach 10 feet), Damage 2d12 bludgeoning»
        const rank = (start: number, ac: number, athletics: number, attack: number, damage: number, reach: number, size: string, tempHP: number) => ({
            start,
            value: {
                armorClass: { modifier: `${ac} + @actor.level` }, size, skills: { athletics: { modifier: athletics } },
                strikes: { fist: { damage: { modifier: damage }, modifier: attack, traits: [`reach-${reach}`] } }, tempHP,
            },
        });
        system.rules!.push({
            key: 'BattleForm',
            predicate: ['aberrant-form:ofalth'],
            brackets: [rank(5, 18, 20, 18, 8, 10, 'lg', 13), rank(6, 21, 23, 22, 13, 15, 'huge', 26)],
            overrides: {
                senses: { darkvision: {} }, speeds: { land: 30 }, traits: ['aberration'],
                strikes: { fist: { ability: 'str', baseType: 'fist', category: 'unarmed', damage: { damageType: 'bludgeoning', dice: 2, die: 'd12' }, traits: ['reach-10'] } },
            },
        }, { key: 'FlatModifier', predicate: ['aberrant-form:ofalth', { or: ['item:trait:disease', 'item:trait:poison'] }], selector: 'saving-throw', type: 'circumstance', value: 2 });
    },
    // «Hezrou … claw (agile, reach 10 feet)»
    'Spell Effect: Demon Form (Hezrou)': system => {
        for (const rule of battleFormRules(system)) rule.overrides!.strikes!.claw.traits = ['unarmed', 'agile', 'reach-10'];
    },
    // «Ceustodaemon … any successful jaws or claw Strike deals an additional 1d6 damage, and you take the same amount of damage»
    'Spell Effect: Daemon Form (Ceustodaemon)': system => {
        if (system.rules!.some(r => r.recoil)) return;
        system.rules!.push({ key: 'DamageDice', selector: ['claw-damage', 'jaws-damage'], diceNumber: 1, dieSize: 'd6', recoil: true });
    },
    'Spell Effect: Angel Form': system => {
        // 9th rank: damage bonus +20 on every Strike (Foundry keeps +12)
        for (const rule of battleFormRules(system)) {
            const slugs = Object.keys(rule.overrides?.strikes ?? {});
            for (const bracket of rule.brackets ?? []) {
                if (bracket.start !== 9) continue;
                bracket.value.strikes = Object.fromEntries(slugs.map(slug => [slug, { ...bracket.value.strikes?.[slug], damage: { modifier: 20 } }]));
            }
        }
        // Tennin: Foundry writes the 40 temporary HP of the 7th rank outside the bracket value, so they are lost
        for (const rule of battleFormRules(system, 'angel-form:tennin')) {
            for (const bracket of rule.brackets ?? []) {
                if (bracket.start === 7) bracket.value.tempHP = 40;
            }
        }
    },
    'Spell Effect: Daemon Form': system => {
        // «A +2 status bonus to all saving throws against death effects» is of every daemon (Foundry gives it to the Meladaemon only); the Leukodaemon adds disease
        for (const rule of system.rules ?? []) {
            if (rule.key !== 'FlatModifier') continue;
            const text = JSON.stringify(rule.predicate ?? '');
            if (text.includes('daemon-form:meladaemon')) rule.predicate = ['item:trait:death'];
            if (text.includes('daemon-form:leukodaemon')) rule.predicate = ['daemon-form:leukodaemon', 'item:trait:disease'];
        }
        for (const rule of battleFormRules(system)) rule.overrides!.tempHP = 20;
        for (const rule of battleFormRules(system, 'daemon-form:meladaemon')) {
            const { jaws, claw } = rule.overrides!.strikes!;
            jaws.damage!.modifier = 12;
            claw.damage = { damageType: 'slashing', dice: 1, die: 'd6', modifier: 12 };
        }
        // Meladaemon (Impossible Magic): «jaws … Damage 2d10 piercing; claw … Damage 1d6 slashing plus 1d6 void», no spirit damage (Foundry adds 1d6 to
        // every Strike). The rule is emptied, not removed, so the positions stay
        for (const rule of damageDiceRules(system, 'daemon-form:meladaemon')) if (rule.damageType === 'spirit') rule.diceNumber = 0;
    },
    'Spell Effect: Demon Form': system => {
        const [rule] = battleFormRules(system);
        fixStrikes(rule, undefined, 12);
        const debris = rule.overrides!.strikes!['hurled debris'];
        debris.damage!.damageType = 'bludgeoning';
        // Ranged 1 hurled debris (range increment 20 feet): Foundry writes a reach trait instead of a range
        debris.traits = ['unholy'];
        debris.range = { increment: 20 };
        // Kithangian: «all melee Strikes deal an additional 2d6 precision damage to animals» (Foundry gives it to the stinger only)
        for (const die of damageDiceRules(system, 'demon-form:kithangian')) die.selector = ['pincer-damage', 'stinger-damage'];
        // Brimorak and Kithangian: Speed 30. Vloriak: «claw (unarmed, unholy), Damage 2d6 piercing», while the claw of the shared rule is the Abrikandilu's
        // (agile, slashing). Both appended, so the positions of the Foundry rules stay
        if (!system.rules!.some(r => r.key === 'BattleForm' && r !== rule)) {
            system.rules!.push(
                { key: 'BattleForm', predicate: [{ or: ['demon-form:brimorak', 'demon-form:kithangian'] }], overrides: { speeds: { land: 30 } } },
                { key: 'BattleForm', predicate: ['demon-form:vloriak'], overrides: { strikes: { claw: { damage: { damageType: 'piercing' }, traits: ['unarmed', 'unholy'] } } } },
            );
        }
    },
    'Spell Effect: Devil Form': system => {
        for (const rule of battleFormRules(system)) fixStrikes(rule, 20, 12);
        // Vordine has only Speed 25 (the climb Speed is the Levaloch's)
        for (const rule of battleFormRules(system, 'devil-form:vordine')) rule.overrides!.speeds = { land: 25 };
        // Levaloch: the precision die is against «clumsy, enfeebled, immobilized, or restrained creatures» (Foundry writes off-guard for clumsy)
        for (const die of damageDiceRules(system, 'devil-form:levaloch')) {
            die.predicate = JSON.parse(JSON.stringify(die.predicate).replace('target:condition:off-guard', 'target:condition:clumsy'));
        }
        // Coarti: «morningstar … Damage 2d6 bludgeoning plus 1d6 spirit; wing … Damage 1d6 bludgeoning plus 1d6 fire» (Foundry has neither die)
        addStrikeDie(system, 'devil-form:coarti', 'morningstar', 'spirit');
        addStrikeDie(system, 'devil-form:coarti', 'wing', 'fire');
    },
    // Elananx: «jaws, Damage 1d6 piercing plus 1d6 fire»; Foundry's die asks for «fey-form:elanax», a pick that does not exist
    'Spell Effect: Fey Form': system => {
        for (const die of damageDiceRules(system, 'fey-form:elanax')) die.predicate = ['fey-form:elananx'];
    },
    // Metal: «blade (versatile piercing), Damage 1d8 slashing» (Foundry writes versatile slashing on a slashing blade)
    'Spell Effect: Elemental Form': system => {
        for (const rule of battleFormRules(system, 'elemental-form:metal')) {
            // The higher ranks write the traits again (reach), with the same slip
            for (const values of [rule.overrides!, ...(rule.brackets ?? []).map(b => b.value)]) {
                const blade = values.strikes!.blade;
                if (blade.traits) blade.traits = blade.traits.map(trait => (trait === 'versatile-s' ? 'versatile-p' : trait));
            }
        }
    },
    // Sacred Form: «The damage dice for Strikes with the weapon are 3d6 bludgeoning damage plus 1d6 spirit damage» (Foundry gives the armament no type)
    'Spell Effect: Sacred Form': system => {
        for (const rule of battleFormRules(system)) rule.overrides!.strikes!['sacred-armament'].damage!.damageType = 'bludgeoning';
    },
    // Player Core, Insect Form: «Mantis … foreleg, Damage 2d8 piercing» (Foundry writes bludgeoning)
    'Spell Effect: Insect Form (Mantis)': system => {
        for (const rule of battleFormRules(system)) rule.overrides!.strikes!.foreleg.damage!.damageType = 'piercing';
    },
    'Spell Effect: Dinosaur Form (Deinonychus)': system => {
        for (const rule of battleFormRules(system)) rule.overrides!.speeds = { land: 40 };
    },
    'Spell Effect: Dinosaur Form (Stegosaurus)': system => {
        for (const rule of battleFormRules(system)) {
            rule.overrides!.speeds = { land: 30 };
            rule.overrides!.strikes!.tail.damage!.damageType = 'piercing';
        }
    },
    'Spell Effect: Element Embodied (Air)': elementEmbodied('acrobatics', 'lightning-lash', 'd10'),
    'Spell Effect: Element Embodied (Fire)': elementEmbodied('acrobatics', 'fire-mote', 'd8'),
    'Spell Effect: Element Embodied (Metal)': elementEmbodied('acrobatics', 'metal-shard', 'd8'),
    'Spell Effect: Element Embodied (Earth)': elementEmbodied('athletics', 'rock', 'd8'),
    'Spell Effect: Element Embodied (Water)': elementEmbodied('athletics', 'water-spout', 'd8'),
    'Spell Effect: Element Embodied (Wood)': elementEmbodied('athletics', 'seed', 'd8'),
    // Heart of the Kaiju (level 20 feat, through Monstrosity Shape): the numbers are those of the 9th-rank spell («the damage values already include the
    // extra die from being a 9th-rank spell»); Foundry gives the effect item level 20, a spell rank that does not exist
    'Spell Effect: Monstrosity Form (Kaiju)': system => { system.level = { ...system.level, value: 9 }; },
};

/** A BattleForm rule with the fields that say what the character can do in the form */
type BattleFormBodyRule = BattleFormRawRule & {
    hasHands?: boolean;
    overrides?: { size?: string; strikes?: Record<string, { ownIfHigher?: boolean }> };
};

const bodyRules = (system: BattleFormRawSystem, variant?: string) => battleFormRules(system, variant) as BattleFormBodyRule[];

// Impossible Magic p. 134, Element Embodied: the text names no hands, and «unless otherwise noted» a battle form has none
const noHands = (system: BattleFormRawSystem) => { for (const rule of bodyRules(system)) delete rule.hasHands; };

/**
 * Hands, size and the own attack modifier as the spell texts write them. Apart from the number errors of `BATTLE_FORM_FIXES` (the same effect can have
 * a fix in both); rules are corrected in place, none is added or removed.
 */
const BATTLE_FORM_BODY_FIXES: Record<string, (system: BattleFormRawSystem) => void> = {
    // Player Core 2 p. 250, Sacred Form: «of the same size as you» (Large only from the 8th rank), «You have hands in this battle form», and the own
    // attack modifier only «with this favored weapon», never with the sacred armament
    'Spell Effect: Sacred Form': system => {
        for (const rule of bodyRules(system)) {
            rule.hasHands = true;
            delete rule.overrides!.size;
            rule.overrides!.strikes!['sacred-armament'].ownIfHigher = false;
        }
    },
    // Player Core, Elemental Form: «You have hands in this battle form» for every element (Foundry: air, earth and wood only)
    'Spell Effect: Elemental Form': system => { for (const rule of bodyRules(system)) rule.hasHands = true; },
    // Impossible Magic, Fey Form: «Unless you choose elananx or unicorn, you have hands» (Foundry leaves the redcap without)
    'Spell Effect: Fey Form': system => { for (const rule of bodyRules(system, 'fey-form:redcap')) rule.hasHands = true; },
    ...Object.fromEntries(['Air', 'Earth', 'Fire', 'Metal', 'Water', 'Wood'].map(element => [`Spell Effect: Element Embodied (${element})`, noHands])),
};

/** The battle-form effect with the known errors corrected, as a copy; the same object when no fix applies. The source JSON is left untouched. */
export function fixKnownBattleForm<F extends { name: string; system: object }>(raw: F): F {
    const fixes = [BATTLE_FORM_FIXES[raw.name], BATTLE_FORM_BODY_FIXES[raw.name]].filter(Boolean);
    if (fixes.length === 0) return raw;
    const copy = JSON.parse(JSON.stringify(raw)) as F;
    for (const fix of fixes) fix(copy.system as BattleFormRawSystem);
    return copy;
}

/** Errors of the English TEXT of a library effect (the rules are fixed apart): [wrong text, right text] pairs, by effect name */
const EFFECT_DESCRIPTION_FIXES: Record<string, ReadonlyArray<readonly [string, string]>> = {
    // Player Core 2 p. 258: the exceptions are force, spirit and ghost touch (see `ancestralForm`)
    'Ancestral Form': [['(except force and damage from Strikes', '(except force, spirit, and damage from Strikes']],
};

/**
 * Wrong links inside a staff's spell list (utils/staves.ts reads the list from the description). Fluid Form Staff (Major):
 * the 6th-rank «Plant Form» points to the familiar ability of the same name; GM Core lists the spell («6th cursed metamorphosis,
 * dragon form, plant form»).
 */
const STAFF_LIST_FIXES: Record<string, Array<[string, string]>> = {
    'Fluid Form Staff (Major)': [['familiar-abilities.Item.Plant Form', 'spells-srd.Item.Plant Form']],
};

export function fixKnownStaffList(name: string, html: string): string {
    let out = html;
    for (const [wrong, right] of STAFF_LIST_FIXES[name] ?? []) out = out.split(wrong).join(right);
    return out;
}

/**
 * Library effects whose duration in the data contradicts the text of what grants them (the counter and the «Duration» line
 * read it): Serrate «until the start of your next turn»; Flamboyant Cruelty, Chatterer of Follies, Prayer-Touched Weapon and
 * the High-Speed Regeneration speed «until the end of your turn»; Staggering Fire «until the end of its turn»; Guiding Words
 * and Hand Chords «before the end of … next turn»; Sulfur Bomb «until the end of its next turn»; Entreat Spirit «Duration
 * 1 minute».
 */
const EFFECT_DURATION_FIXES: Record<string, { value: number; unit: string; expiry: string }> = {
    // Player Core, Stance: an encounter ends the stance even though Foundry says unlimited.
    'Whirlwind Stance': { value: -1, unit: 'encounter', expiry: 'turn-start' },
    'Serrate': { value: 1, unit: 'rounds', expiry: 'turn-start' },
    'Flamboyant Cruelty': { value: 0, unit: 'rounds', expiry: 'turn-end' },
    'Staggering Fire': { value: 0, unit: 'rounds', expiry: 'turn-end' },
    'Chatterer of Follies': { value: 0, unit: 'rounds', expiry: 'turn-end' },
    'Prayer-Touched Weapon': { value: 0, unit: 'rounds', expiry: 'turn-end' },
    'High-Speed Regeneration Speed Boost': { value: 0, unit: 'rounds', expiry: 'turn-end' },
    'Guiding Words': { value: 1, unit: 'rounds', expiry: 'turn-end' },
    'Hand Chords': { value: 1, unit: 'rounds', expiry: 'turn-end' },
    'Sulfur Bomb': { value: 1, unit: 'rounds', expiry: 'turn-end' },
    'Entreat Spirit': { value: 1, unit: 'minutes', expiry: 'turn-start' },
};

export function fixKnownEffectDuration<D>(name: string, duration: D): D {
    const fix = EFFECT_DURATION_FIXES[name];
    return fix ? { ...duration, ...fix } as D : duration;
}

export function fixKnownEffectDescription(name: string, text: string): string {
    let out = name.startsWith('Serene Mutagen (')
        ? text.replace('all weapon and unarmed attack damage', 'all weapon, unarmed attack, and spell damage') : text;
    for (const [wrong, right] of EFFECT_DESCRIPTION_FIXES[name] ?? []) out = out.split(wrong).join(right);
    return out;
}

/** Corrected rules of a library effect (by name). Returns the same array when no fix applies. */
export function fixKnownEffectRules<R extends Record<string, unknown>>(name: string, rules: R[]): R[] {
    const fix = EFFECT_RULE_FIXES[name];
    return fix ? rules.flatMap(r => fix(r) as R | R[]) as R[] : rules;
}

// ============================================================================
// FEAT RULE FIXES (applied by the loader to the Foundry rules of a feat)
// ============================================================================
// Foundry's match() returns the FIRST true case. Operatic Adventurer lists `when(gte(level, 1), 3)` before
// `when(gte(level, 15), 4)`, so the legendary rank at level 15 would never apply: the cases are swapped here.
// key = feat slug, value = Foundry formula (rule `value`) -> corrected formula. Idempotent.

const FEAT_RULE_VALUE_FIXES: Record<string, Record<string, string>> = {
    // «+1 item bonus to AC … increases to +2 at 5th level»: Foundry writes the FlatModifier's number as an actor flag, which the sheet
    // does not read (no bonus at all); the flag's own formula, the one of Scales of Steel, goes on the rule
    'scaly-hide': {
        '@actor.flags.system.scalyHideBonus': 'ternary(gte(@actor.level,5),2,1)',
    },
    'operatic-adventurer': {
        'match(when(gte(@actor.level, 1), 3), when(gte(@actor.level, 15), 4))':
            'match(when(gte(@actor.level, 15), 4), when(gte(@actor.level, 1), 3))',
    },
};

/**
 * Rule-shaped fixes (a missing predicate…), key = feat slug. Each fix returns the same rule when it does not apply (idempotent).
 * Arcane Locomotion (Automaton, level 13): the +5 ft to the land Speed is the effect of the ENHANCEMENT only ("you can increase your
 * land Speed by 5 feet", description), but Foundry writes the FlatModifier without a predicate, so it applied to everyone with the feat.
 * The BaseSpeed rule right after it already reads `enhancement:arcane-locomotion:increase`.
 */
/** Writes `type` on the FlatModifier rules that have none (D3). */
function withDefaultType(type: 'circumstance' | 'item') {
    return (rule: FeatRuleShape): FeatRuleShape => (rule.key === 'FlatModifier' && rule.type === undefined ? { ...rule, type } : rule);
}
/** A FEAT_RULE_SHAPE_FIXES entry returns `dropRule(rule)` to have `fixKnownFeatRules` remove the rule */
const dropRule = (rule: FeatRuleShape): FeatRuleShape => ({ ...rule, __dropRule: true });
type FeatRuleShape = { __dropRule?: boolean; key?: unknown; dieSize?: unknown; selector?: unknown; predicate?: unknown; type?: unknown; toggleable?: unknown; disabledIf?: unknown; disabledValue?: unknown; definition?: unknown; label?: unknown; uuid?: unknown; flag?: unknown; value?: unknown; choices?: unknown };
/**
 * «Trained; if already trained, expert instead» (Dandy, Linguist, Red Mantis Assassin, Animal Actor) is written as a ChoiceSet of ranks that only one
 * option passes in Foundry: here it was an empty box, or let the player take expert while untrained. The curated grant (featSkillGrants)
 * gives the rank, so the choice and the rule that reads it leave the feat. Picks saved by it are dropped by `normalizeFeatEntries`.
 */
const dropRankChoices = (...flags: string[]) => (rule: FeatRuleShape): FeatRuleShape => {
    const asks = rule.key === 'ChoiceSet' && flags.includes(String(rule.flag));
    const reads = rule.key === 'ActiveEffectLike' && flags.some(flag => String(rule.value).includes(`rulesSelections.${flag}`));
    return asks || reads ? dropRule(rule) : rule;
};
/** Hellbreaker: «You gain the Additional Lore general feat for both Devil Lore and Hellknight Lore» (the two grants are identical) */
const HELLBREAKER_LORES = ['Devil', 'Hellknight'];

// Only the first Jotunborn grant is fixed. Sage Jotunborn leaves the second subject open.
const ADDITIONAL_LORE_SUBJECT: Record<string, string> = {
    'athamaru-lore': 'Athamaru',
    'awakened-animal-lore': 'Awakened Animal',
    'bugbear-lore': 'Bugbear',
    'catfolk-lore': 'Catfolk',
    'centaur-lore': 'Centaur',
    'dwarven-lore': 'Dwarf',
    'elven-lore': 'Elf',
    'fetchling-lore': 'Netherworld',
    'goblin-lore': 'Goblin',
    'gremlin-lore': 'Gremlin',
    'halfling-lore': 'Halfling',
    'hobgoblin-lore': 'Hobgoblin',
    'jotunborn-lore': 'Jotunborn',
    'kholo-lore': 'Kholo',
    'dragonscaled-lore': 'Dragon',
    'kobold-lore': 'Kobold',
    'leshy-lore': 'Leshy',
    'merfolk-lore': 'Merfolk',
    'minotaur-lore': 'Minotaur',
    'nymph-lore': 'Nymph',
    'orc-lore': 'Orc',
    'ratfolk-lore': 'Ratfolk',
    'samsaran-lore': 'Samsaran',
    'sarangay-lore': 'Sarangay',
    'sprite-lore': 'Sprite',
    'strix-lore': 'Strix',
    'surki-lore': 'Surki',
    'tanuki-lore': 'Tanuki',
    'tengu-lore': 'Tengu',
    'tripkee-lore': 'Tripkee',
    'changeling-lore': 'Hag',
    'vampire-lore': 'Vampire',
    'dragon-lore': 'Dragon',
    'duskwalker-lore': 'Boneyard',
    'wayang-lore': 'Wayang',
    'sage-of-scattered-leaves': 'Yaksha',
    'yaoguai-historian': 'Yaoguai',
    'heroic-scion-dedication': 'Incarnation',
};
const dropDomainInitiateGrant = (rule: FeatRuleShape): FeatRuleShape =>
    (rule.key === 'GrantItem' && String(rule.uuid).endsWith('Item.Domain Initiate') ? dropRule(rule) : rule);
/** Complete the weapon lists in both proficiency and critical specialization, keeping
 * level/category gates and any alternatives that are not base weapons. */
function weaponBases(additions: Record<string, string>, replacements: Record<string, string> = {}) {
    function visit(node: unknown): unknown {
        if (Array.isArray(node)) return node.map(visit);
        if (!node || typeof node !== 'object' || !('or' in node) || !Array.isArray(node.or)) return node;
        const options = new Set(node.or.map(option => typeof option === 'string' ? replacements[option] ?? option : option));
        for (const [base, extra] of Object.entries(additions)) if (options.has(base)) options.add(extra);
        return { ...node, or: [...options] };
    }
    return (rule: FeatRuleShape): FeatRuleShape => {
        if (rule.key === 'MartialProficiency') return { ...rule, definition: visit(rule.definition) };
        if (rule.key === 'CriticalSpecialization') return { ...rule, predicate: visit(rule.predicate) };
        return rule;
    };
}

// Player Core, Composite Longbow / Shortbow: restrictions to the ordinary bow include its composite version.
const includeCompositeBows = weaponBases({
    'item:base:longbow': 'item:base:composite-longbow',
    'item:base:shortbow': 'item:base:composite-shortbow',
});

const meleeStrikeDice = (rule: FeatRuleShape): FeatRuleShape =>
    rule.key === 'DamageDice' && rule.selector === 'strike-damage' ? { ...rule, selector: 'melee-strike-damage' } : rule;

const FEAT_RULE_SHAPE_FIXES: Record<string, (rule: FeatRuleShape) => FeatRuleShape> = {
    'proud-nail': meleeStrikeDice,
    'demolish-defenses': meleeStrikeDice,
    'clobber': rule => rule.key === 'DamageDice' ? {
        ...rule, predicate: ['clobber', { or: ['armor:category:medium', 'armor:category:heavy'] }],
    } : rule,
    // Battlecry! p. 45: the level check belongs to the formula, not to
    // the player confirming the Reposition after Shield Block.
    'repositioning-block': rule => rule.key === 'FlatModifier' ? {
        ...rule, predicate: ['action:reposition', 'self:shield:equipped'],
        value: 'min(3,floor((@actor.heldShield.system.level.value + 2) / 6))',
    } : rule,
    'elven-weapon-familiarity': includeCompositeBows,
    'warrior-fadrim': includeCompositeBows,
    'conrasu-weapon-understanding': includeCompositeBows,
    'centaur-weapon-familiarity': includeCompositeBows,
    'monastic-archer-stance': includeCompositeBows,
    'wayang-weapon-familiarity': weaponBases({ 'item:base:sai': 'item:base:kris' }),
    // Passive benefits follow the Strike stance itself, including either half of Fuse Stance.
    // The actions whose RollOption only checks a stance in disabledIf remain independent.
    'inner-fire-monk': rule => rule.key === 'Resistance' ? { ...rule, predicate: ['stance:stoked-flame-stance'] } : rule,
    'gorilla-pound': rule => rule.key === 'BaseSpeed' ? { ...rule, predicate: ['stance:gorilla-stance'] } : rule,
    /**
     * «You gain the cleric's Domain Initiate feat but must select …»: the domain is picked on the feat itself (archetypeDomainFeats,
     * ensureDomainInitiateGrants), so the generic grant of Domain Initiate, with a second and unrestricted domain pick, leaves the
     * feat. Only that grant: Unholy Pact also gives actions.
     */
    'dedication-to-the-five': dropDomainInitiateGrant,
    /**
     * «trained in Acrobatics or the skill associated with your style»: the data lists the skills of four styles only, without Battledancer
     * (Performance) and Rascal (Thievery).
     */
    'swashbuckler-dedication': rule => {
        const r = rule as FeatRuleShape & { flag?: string; choices?: Array<{ value?: string }> };
        if (r.flag !== 'skill' || !Array.isArray(r.choices) || r.choices.some(c => c.value === 'thievery')) return rule;
        const added = [['Performance', 'battledancer'], ['Thievery', 'rascal']]
            .map(([skill, style]) => ({ label: `PF2E.Skill.${skill}`, predicate: [`feature:${style}`], value: skill.toLowerCase() }));
        return { ...r, choices: [...r.choices, ...added] } as FeatRuleShape;
    },
    'diabolic-usurpation': dropDomainInitiateGrant,
    "liberty's-promise": dropDomainInitiateGrant,
    'seeker-of-truths': dropDomainInitiateGrant,
    'unholy-pact': dropDomainInitiateGrant,
    /**
     * Loremaster Lore is expert for who is legendary «in a skill used to Decipher Writing»: Arcana, Occultism, Religion, Society (Player
     * Core, Decipher Writing). The data has Nature in the place of Society.
     */
    'loremaster-dedication': rule => {
        const r = rule as FeatRuleShape & { path?: string; value?: { rank?: unknown } };
        if (r.path !== 'system.skills.loremaster-lore' || typeof r.value?.rank !== 'string') return rule;
        return { ...r, value: { ...r.value, rank: r.value.rank.replace('skills.nature.rank', 'skills.society.rank') } } as FeatRuleShape;
    },
    'dandy-dedication': dropRankChoices('deceptionRank', 'societyRank'),
    'linguist-dedication': dropRankChoices('rank'),
    'red-mantis-assassin-dedication': dropRankChoices('rank'),
    'animal-actor': dropRankChoices('rank'),
    /**
     * The data writes the value of «Intimidation, trained» as `imtimidation-trained`: its rule asks for `intimidation-trained`, so the pick
     * trained nothing. The option gets the right value; picks already saved are renamed by `normalizeFeatEntries`.
     */
    'marshal-dedication': rule => (rule.key === 'ChoiceSet' && Array.isArray(rule.choices)
        ? { ...rule, choices: rule.choices.map((c: { value?: unknown }) => (c.value === 'imtimidation-trained' ? { ...c, value: 'intimidation-trained' } : c)) }
        : rule),
    /**
     * «Choose two cantrips from the occult list»: the data asks for `item:level:1` only, which in Foundry also lists the 1st-rank
     * spells. The two questions require distinct cantrips.
     */
    'captivator-dedication': rule => {
        const r = rule as FeatRuleShape & { choices?: { itemType?: string; filter?: unknown[] }; distinctFromFlags?: string[] };
        if (r.key !== 'ChoiceSet' || r.choices?.itemType !== 'spell') return rule;
        const filter = r.choices.filter ?? [];
        const other = r.flag === 'cantrip1' ? 'cantrip2' : 'cantrip1';
        const hasCantrip = filter.includes('item:trait:cantrip');
        if (hasCantrip && r.distinctFromFlags?.includes(other)) return rule;
        return {
            ...r, distinctFromFlags: [other],
            choices: { ...r.choices, filter: hasCantrip ? filter : [...filter, 'item:trait:cantrip'] },
        };
    },
    /**
     * Elemental Existence (Stonebound): the grant of Adopted Ancestry reads `preselectCoices: { ancestry: "oread" }` (a typo of the data: the field is `preselectChoices`,
     * which not even Foundry reads then). The text makes the adopted ancestry oread: «you can select oread feats in addition to feats allowed by your ancestry and heritage».
     */
    'elemental-existence': rule => {
        const { preselectCoices, ...rest } = rule as FeatRuleShape & { preselectCoices?: Record<string, string> };
        return rule.key === 'GrantItem' && preselectCoices ? { ...rest, preselectChoices: preselectCoices } as FeatRuleShape : rule;
    },
    /**
     * «+2 item bonus to AC … cumulative with armor potency runes, mage armor, and bracers of armor»: Foundry also writes the sum as an
     * AdjustModifier (+2 on the Bands of Force, explorer's clothing and mage armor bonuses). The app adds the scales to those itself
     * (acItemBonus.ts): with the rule kept, the Bands counted the scales a second time.
     */
    'scales-of-the-dragon': rule => (rule.key === 'AdjustModifier' ? dropRule(rule) : rule),
    /** Scaly Hide: the same three AdjustModifier rules, the same double count */
    'scaly-hide': rule => (rule.key === 'AdjustModifier' ? dropRule(rule) : rule),
    /** Swamp Gas Form: «You also gain weakness to fire equal to your level». Foundry writes the weakness with the type "type" (a placeholder) */
    'swamp-gas-form': rule => (rule.key === 'Weakness' && rule.type === 'type' ? { ...rule, type: 'fire' } : rule),
    /**
     * Ironblood Surge (Monk 14, requirement: in Ironblood Stance): the toggle exists only while the stance is on. Foundry writes that as
     * `disabledIf: [{ not: 'self:effect:ironblood-stance' }]`, which the sheet only reads for class features; as the RollOption's own predicate it
     * goes through the same machinery as Guard's Fury (the toggle needs the stance, goes off with it, and its AC +1 / Strength resistance sit under it).
     * The atom is `stance:ironblood-stance` (what the Ironblood Stance rules already read): derived from the active monk stance AND set by the weapons
     * panel's stance button (setStrikeStance), so turning the Surge on turns on the real stance and leaving it from either place turns the Surge off.
     */
    'ironblood-surge': rule => {
        if (rule.key !== 'RollOption' || rule.toggleable !== true || !Array.isArray(rule.disabledIf)) return rule;
        const { disabledIf: _disabledIf, disabledValue: _disabledValue, ...rest } = rule;
        return { ...rest, predicate: ['stance:ironblood-stance'] };
    },
    /**
     * Follow-Up Assault (Barbarian 8, trait rage): usable only while raging. Foundry's RollOption has no predicate; with `self:effect:rage` it goes
     * through the same machinery as Guard's Fury (turning the toggle on starts the Rage, ending the Rage turns the toggle off).
     */
    'follow-up-assault': rule => {
        if (rule.key !== 'RollOption' || rule.toggleable !== true || rule.predicate !== undefined) return rule;
        return { ...rule, predicate: ['self:effect:rage'] };
    },
    /**
     * Wolf Drag (Monk 6, requirement: in Wolf Stance): same shape as Ironblood Surge, `disabledIf: [{ not: 'self:effect:wolf-stance' }]` becomes the
     * RollOption's predicate on `stance:wolf-stance` (derived from the active monk stance and set by the weapons panel's stance button).
     */
    /**
     * Stonebane (Stone Brawler 10): «Your stonestrike attacks deal 1d6 additional damage against constructs, creatures with the earth trait, and earthen objects». Foundry writes the
     * predicate `target:trait:contruct` (typo): the confirmation the player ticks would name a trait that does not exist.
     */
    'stonebane': rule => {
        const text = rule.predicate === undefined ? '' : JSON.stringify(rule.predicate);
        return text.includes('target:trait:contruct') ? { ...rule, predicate: JSON.parse(text.replace('target:trait:contruct', 'target:trait:construct')) } : rule;
    },
    'wolf-drag': rule => {
        if (rule.key !== 'RollOption' || rule.toggleable !== true || !Array.isArray(rule.disabledIf)) return rule;
        const { disabledIf: _disabledIf, disabledValue: _disabledValue, ...rest } = rule;
        return { ...rest, predicate: ['stance:wolf-stance'] };
    },
    /**
     * Claws of the Dragon (Dragon Disciple 4): «Your claws are agile, finesse unarmed attacks that deal 1d6 slashing damage and are in the brawling weapon group» (description). Foundry gives
     * the Strike with `nand: [self:effect:dragon-claws, or(draconic bloodline)]`: the claws exist unless the Dragon Claws effect is on for a draconic bloodline (then the old spell's own claws
     * replace them). The sheet's predicate reader has no `nand` (it read it as undecided and the claws never reached the Strikes). Dragon Claws no longer exists in the Remaster (Flurry of
     * Claws: no claws, no resistance; decision of the user, 2026-11-24), so the predicate goes and the claws always apply (a saved character with the old `dragon-claws` switch on keeps them);
     * the DamageDice and the Resistance tied to that effect leave the feat. Evaluator-wide `nand` support would also change Precision, Flurry, Outwit and Crossbow Crack Shot (lotto R1).
     */
    'claws-of-the-dragon': rule => {
        if ((rule.key === 'DamageDice' && rule.selector === 'dragon-claw-damage') || (rule.key === 'Resistance' && JSON.stringify(rule.predicate).includes('self:effect:dragon-claws'))) return dropRule(rule);
        if (rule.key !== 'Strike' || rule.predicate === undefined) return rule;
        const { predicate: _predicate, ...rest } = rule;
        return rest;
    },
    /**
     * Battle Scars (Hellbreaker 10): "resistance to bludgeoning and slashing damage from devils and creatures allied with the Chelaxian government
     * (as determined by the GM)". Foundry writes a `custom` Resistance whose `definition` is (`self:battle-scars` or `origin:trait:devil`) and
     * bludgeoning/slashing, which the sheet showed as one always-situational text entry; the toggle (the GM-determined allies) never applied it.
     * As a plain Resistance on the two damage types with that `or` as predicate, the toggle applies bludgeoning and slashing resistance (half the
     * level), and without it the entries stay situational (devils).
     */
    'battle-scars': rule => {
        if (rule.key !== 'Resistance' || rule.type !== 'custom') return rule;
        const { definition: _definition, label: _label, ...rest } = rule;
        return { ...rest, type: ['bludgeoning', 'slashing'], predicate: [{ or: ['self:battle-scars', 'origin:trait:devil'] }] };
    },
    /**
     * Core Cannon (Automaton 17, Guns & Gears): the book says «3d8 fire damage and 3d6 force damage, which increases to 4d8 fire damage and 3d6 force damage at
     * level 20»: only the FIRE dice grow. Foundry's force DamageDice has `ternary(lt(@actor.level,20),3,4)` (4d6 force at 20): the force dice are always 3.
     */
    /**
     * Exude Demonic Corruption (Living Vessel 8): «your melee Strikes deal an additional 1d6 poison damage» (the description); Foundry's DamageDice is on the generic `damage`
     * selector, which also reached ranged Strikes. `melee-strike-damage` is the selector of the melee Strikes only (lotto H5).
     */
    /**
     * Death from Above (Verduran Shadow 8; Pathfinder #201, the description of the feat): «Critical Success ... You then can make a melee Strike against the target. The Strike gains
     * the deadly d8 weapon property and deals an additional 1d6 bludgeoning damage. This additional damage increases to 2d6 if you are a master in Athletics, and to 3d6 if you are
     * legendary». Foundry's extra dice are d8 (the text says d6) and sit on the PICK `death-from-above:critical-success` alone, so they were on every melee Strike all day; they are due
     * only while the player is making that Strike (the toggle `death-from-above`, with the outcome picked as for Draining Strike), and the die is the d6 of the text (lotto H5).
     */
    'death-from-above': rule => {
        const predicate = (rule as { predicate?: unknown }).predicate;
        if (rule.key !== 'DamageDice' || !Array.isArray(predicate) || !predicate.includes('death-from-above:critical-success')) return rule;
        return { ...rule, dieSize: 'd6', predicate: ['death-from-above', 'death-from-above:critical-success'] };
    },
    'exude-demonic-corruption': rule => (rule.key === 'DamageDice' && rule.selector === 'damage' ? { ...rule, selector: 'melee-strike-damage' } : rule),
    'core-cannon': rule => (rule.key === 'DamageDice' && (rule as { damageType?: unknown }).damageType === 'force' ? { ...rule, diceNumber: 3 } as FeatRuleShape : rule),
    // Sprite's Spark, Leungli: NO rule fix. Tian Xia Character Guide («Leungli surging splash (bludgeoning)», water trait) agrees with Foundry's ChoiceSet.
    /**
     * Sister of the Golden Erinys Dedication: "If you're unholy, your Strikes using those weapons and your unarmed Strikes gain the unholy trait". Foundry writes
     * the AdjustStrike without a predicate, so it would give the trait to a character who did not choose to be sanctified as unholy (the ActorTraits rule
     * before it already waits for `sanctification:unholy`, which makes the character `self:trait:unholy`).
     */
    'sister-of-the-golden-erinys-dedication': rule => {
        const noPredicate = !Array.isArray(rule.predicate) || rule.predicate.length === 0;
        return rule.key === 'AdjustStrike' && noPredicate ? { ...rule, predicate: ['self:trait:unholy'] } : rule;
    },
    /**
     * Tengu Weapon Familiarity: the Foundry rules name the base item `wakazashi` (one MartialProficiency definition and the CriticalSpecialization), a typo: the weapon is the
     * Wakizashi (base item `wakizashi`), so the familiarity and the critical specialization never matched it (the book says «the katana, khakkara, temple sword, and wakizashi»).
     */
    'tengu-weapon-familiarity': weaponBases({}, {
        'item:base:wakazashi': 'item:base:wakizashi',
        'item:base:khakkara': 'item:base:khakkhara',
    }),
    'arcane-locomotion': rule => {
        const selectors = Array.isArray(rule.selector) ? rule.selector : [rule.selector];
        const noPredicate = !Array.isArray(rule.predicate) || rule.predicate.length === 0;
        return rule.key === 'FlatModifier' && selectors.includes('land-speed') && noPredicate
            ? { ...rule, predicate: ['enhancement:arcane-locomotion:increase'] } : rule;
    },
    // D3 (lotto K2): a FlatModifier with no type is UNTYPED (it stacks); these feats' own text names the type Foundry left out, so it is written here
    // (Body Shield «+2 circumstance bonus to AC», Chemical Trail / Crown of the Saumen Kar / Monumental Maestro «+N circumstance bonus».
    // Mighty Bulwark stays untyped: neither the feat nor the bulwark trait names a type, it is a modifier instead of Dexterity)
    'body-shield': withDefaultType('circumstance'),
    'chemical-trail': withDefaultType('circumstance'),
    'crown-of-the-saumen-kar': withDefaultType('circumstance'),
    'monumental-maestro': withDefaultType('circumstance'),
};

/** Gear whose text names the bonus type its FlatModifier lacks (D3), by name: Everair Mask «+1 item bonus to Fortitude», Token of Salt and Earth «+1 item bonus to Stealth», Trusty Helmet «+1 circumstance bonus to your AC», Bands of Force (its Athletics +14 is a fixed total of the activation: `item` as before). */
const GEAR_RULE_TYPE_FIXES: Record<string, 'item' | 'circumstance'> = {
    'Everair Mask (Lesser)': 'item', 'Everair Mask (Moderate)': 'item', 'Everair Mask (Greater)': 'item', 'Everair Mask (Major)': 'item',
    'Token of Salt and Earth': 'item', 'Trusty Helmet': 'circumstance',
    'Bands of Force': 'item', 'Bands of Force (Greater)': 'item', 'Bands of Force (Major)': 'item',
};

/** Gear whose FlatModifier reaches more rolls than its text, by name: The Beating «your melee Strikes gain a +2 item bonus to damage», Foundry says every Strike */
const GEAR_RULE_SELECTOR_FIXES: Record<string, { from: string; to: string }> = {
    'The Beating': { from: 'strike-damage', to: 'melee-strike-damage' },
};

/** Heritages whose text names «circumstance bonus» for a FlatModifier the Foundry data leaves untyped (D3): Ascetic Tanuki «+2 circumstance bonus to Perception checks» to locate food, Deny the Traitor's Rebirth «+1 circumstance bonus to Perception checks», Waxing Moon Sarangay «+2 circumstance bonus to Athletics checks». Gourd Leshy (+4 to the DC to Steal) names no type: stays untyped. */
const HERITAGE_CIRCUMSTANCE_FIXES = new Set(['Ascetic Tanuki', "Deny the Traitor's Rebirth", 'Waxing Moon Sarangay']);

/**
 * Beastkin: its natural hybrid form is its own tick (`change-shape:natural-hybrid`, utils/werecreatureArchetype.ts), not the Werecreature's
 * `change-shape:hybrid`, which Foundry shares. Werecreature Dedication, Special: «you can use unarmed attacks from your hybrid shape while you're in your
 * werecreature hybrid shape. These forms are otherwise separate»: the Strikes work in both, every other Beastkin rule only in the natural one.
 */
const BEASTKIN_HYBRID_ATOM = 'change-shape:natural-hybrid';
/** The Beastkin feats whose rules read the hybrid shape, by the slug the loader gives `fixKnownFeatRules` */
const BEASTKIN_HYBRID_FEATS = new Set(['animal-swiftness', 'dire-form']);

function toBeastkinShape<R extends Record<string, unknown>>(rule: R): R {
    if (!Array.isArray(rule.predicate) || !rule.predicate.includes('change-shape:hybrid')) return rule;
    const natural = rule.key === 'Strike' ? { or: ['change-shape:hybrid', BEASTKIN_HYBRID_ATOM] } : BEASTKIN_HYBRID_ATOM;
    return { ...rule, predicate: rule.predicate.map(atom => (atom === 'change-shape:hybrid' ? natural : atom)) };
}

/**
 * Kanchil: «+1 circumstance bonus to Deception checks to Lie when specifically attempting to avoid danger or punishment […] and to initiative rolls when
 * you roll Deception for initiative». Foundry writes one rule with an `or` of the two; split like Ant Kholo, so that the initiative half has no condition
 * but the statistic (applied by itself, initiativeStatistic.ts) and the Lie half stays a tick of an action. The initiative rule goes last: the ids of the
 * other rules follow their position.
 */
function splitKanchilInitiative<R extends Record<string, unknown>>(rules: R[]): R[] {
    const isJoined = (atom: unknown): atom is { or: unknown[] } => Array.isArray((atom as { or?: unknown } | null)?.or) && (atom as { or: unknown[] }).or.includes('initiative');
    const index = rules.findIndex(r => r.key === 'FlatModifier' && r.selector === 'deception' && Array.isArray(r.predicate) && r.predicate.some(isJoined));
    if (index < 0) return rules;
    const joined = (rules[index].predicate as unknown[]).find(isJoined)!;
    // `{ or: [{ and: [...] }, 'initiative'] }`: what is left of it is the Lie half
    const lie = joined.or.filter(a => a !== 'initiative').flatMap(a => (a as { and?: unknown[] }).and ?? [a]);
    return [
        ...rules.map((r, i) => (i === index ? { ...r, predicate: lie } : r)),
        { ...rules[index], selector: 'initiative', predicate: ['deception'] },
    ];
}

/**
 * Chrysanthemum Leshy: «a +1 circumstance bonus to saving throws against poison». Foundry writes the predicate `item:trait:posion`, a trait
 * that does not exist: the confirmation the player ticks read «Posion».
 */
function fixChrysanthemumPoison<R extends Record<string, unknown>>(rule: R): R {
    if (!Array.isArray(rule.predicate) || !rule.predicate.includes('item:trait:posion')) return rule;
    return { ...rule, predicate: rule.predicate.map(p => (p === 'item:trait:posion' ? 'item:trait:poison' : p)) };
}

/** The rules of a heritage with the missing FlatModifier type written (see HERITAGE_CIRCUMSTANCE_FIXES); the source JSON is left untouched. */
export function fixKnownHeritageRuleTypes<R extends Record<string, unknown>>(name: string, rules: R[] | undefined): R[] | undefined {
    if (!rules) return rules;
    const fixed = rules.map(rule => fixPreselectKeys(rule as R & { key?: string }) as R).map(fixChrysanthemumPoison).map(rule => (name === 'Beastkin' ? toBeastkinShape(rule) : rule));
    // Irongut's +2 covers all saves, but only a successful Fortitude save becomes critical.
    if (name === 'Irongut Goblin') return fixed.map(rule => rule.key === 'AdjustDegreeOfSuccess' && rule.selector === 'saving-throw'
        ? { ...rule, selector: 'fortitude' } : rule);
    const keyed = name === 'Kanchil' ? splitKanchilInitiative(fixed) : fixed;
    if (!HERITAGE_CIRCUMSTANCE_FIXES.has(name)) return keyed;
    return keyed.map(rule => (rule.key === 'FlatModifier' && rule.type === undefined ? { ...rule, type: 'circumstance' } : rule));
}

/**
 * Backgrounds whose ChoiceSets share a flag: the sheet stores one value per flag, so each pick wiped the one before. The later
 * ones get their own flag, found by their roll option: Season of Ghosts (six backgrounds, three sets on «variant») and Magical
 * Experiment (the sense set has no flag, so it took the default one, equal to the first). Sheets saved with the shared flag are
 * moved by utils/backgroundChoiceMigration.ts.
 */
const BACKGROUND_CHOICE_FLAGS: Record<string, string> = {
    'background-variant:family': 'variantFamily',
    'background-variant:foundling': 'variantFoundling',
    'background:magical-experiment:enhanced-senses': 'magicalExperimentSense',
};

/**
 * Season of Ghosts, the grant of the background's own skill feat. The adjustment is optional («You can add one of the following two
 * adjustments»), but Foundry asks for «none» or «Typical» before granting it: with no pick the sheet gave no feat. The feat goes only
 * with a pick that replaces it.
 */
const SEASON_OF_GHOSTS_BASE_FEAT = JSON.stringify([{ or: ['background-variant:none', 'background-variant:family:typical'] }]);
const SEASON_OF_GHOSTS_KEEPS_FEAT = [{ nor: ['background-variant:foundling', 'background-variant:family:bickering', 'background-variant:family:close-knit'] }];

/**
 * Season of Ghosts «Bickering»: «you gain a +1 status bonus to your saving throws until the end of your next turn» when you see your
 * sibling critically fail. Foundry leaves it to the effect item campaign-effects/season-of-ghosts/effect-bickering-family.json, which the
 * effect library does not carry: its FlatModifier becomes a switch of the situational panel (`self:effect:…`), only with that pick.
 */
const BICKERING_FAMILY_RULE = {
    key: 'FlatModifier', selector: 'saving-throw', type: 'status', value: 1, slug: 'bickering-family', label: 'Bickering Family',
    predicate: ['background-variant:family:bickering', 'self:effect:bickering-family'],
};

/**
 * GrantItem `preselectChoices` whose key is not the flag of the granted feat's choice, so the fixed pick reached nothing:
 * Dedicated Delver «Terrain Expertise (Underground)» (key `assurance`, the feat asks `terrain`), Clown «Virtuosic Performer
 * (Comedy)» (key `performance`, the feat asks `performanceType`), Woodstalker Lizardfolk «underbrush» (key `terrain-stalker`, the
 * flag of Terrain Stalker is `terrainStalker`).
 */
const PRESELECT_KEY_FIXES: Record<string, Record<string, string>> = {
    '{"assurance":"underground"}': { terrain: 'underground' },
    '{"performance":"comedy"}': { performanceType: 'comedy' },
    '{"terrain-stalker":"underbrush"}': { terrainStalker: 'underbrush' },
};

/**
 * Magical Experiment: the data give its first set the generic question and none to the others, so the boxes were all «Choice».
 * Keys of our own (translated in featChoiceLabels.ts / translations.ts), by the set's flag.
 */
const MAGICAL_EXPERIMENT_PROMPTS: Record<string, string> = {
    magicalExperiment: 'PF2E.SpecificRule.MagicalExperiment.BenefitPrompt',
    magicalExperimentSense: 'PF2E.SpecificRule.MagicalExperiment.SensePrompt',
    energy1: 'PF2E.SpecificRule.MagicalExperiment.FirstEnergyPrompt',
    energy2: 'PF2E.SpecificRule.MagicalExperiment.SecondEnergyPrompt',
};

function fixPreselectKeys<R extends { key?: string }>(rule: R): R {
    const preset = (rule as { preselectChoices?: unknown }).preselectChoices;
    const fixed = rule.key === 'GrantItem' && preset ? PRESELECT_KEY_FIXES[JSON.stringify(preset)] : undefined;
    return fixed ? { ...rule, preselectChoices: fixed } : rule;
}

/** The Hunted: its GrantItem reads the pick as `rulesselections` (all lower case), a reference nothing resolves: the chosen feat never arrived. */
function fixSelectionRefCase<R extends { key?: string }>(rule: R): R {
    const uuid = (rule as { uuid?: unknown }).uuid;
    return rule.key === 'GrantItem' && typeof uuid === 'string' && uuid.includes('.rulesselections.')
        ? { ...rule, uuid: uuid.replace('.rulesselections.', '.rulesSelections.') }
        : rule;
}

/**
 * Student of Archery: the data say «the chosen weapon OR any martial weapon» (and «OR any advanced»), so without a pick every martial
 * weapon was treated as simple. The text speaks of the chosen weapon only: «if your choice is a martial weapon, you treat it as a
 * simple weapon; if it's an advanced weapon, you treat it as a martial weapon». The advanced rule also says `sameAs: advanced`.
 */
function fixStudentOfArcheryDefinition<R extends { key?: string }>(rule: R): R {
    const { slug, definition } = rule as { slug?: unknown; definition?: unknown };
    if (rule.key !== 'MartialProficiency' || typeof slug !== 'string' || !slug.endsWith('student-of-archery-weapon') || !Array.isArray(definition)) return rule;
    const [only] = definition as Array<{ or?: unknown }>;
    if (definition.length !== 1 || !Array.isArray(only?.or)) return rule;
    return { ...rule, definition: only.or, ...(slug.startsWith('advanced-') ? { sameAs: 'martial' } : {}) };
}

/** The rules of a background with the known corrections (shared ChoiceSet flags, Season of Ghosts, fixed picks); the source JSON is left untouched. */
export function fixKnownBackgroundRules<R extends { key?: string }>(rules: R[]): R[] {
    let seasonOfGhosts = false;
    const magicalExperiment = rules.some(r => r.key === 'ChoiceSet' && (r as { rollOption?: unknown }).rollOption === 'background:magical-experiment');
    const fixed = rules.map(fixPreselectKeys).map(fixSelectionRefCase).map(fixStudentOfArcheryDefinition).map(rule => {
        const { rollOption, predicate } = rule as { rollOption?: unknown; predicate?: unknown };
        if (rule.key === 'GrantItem' && JSON.stringify(predicate) === SEASON_OF_GHOSTS_BASE_FEAT) return { ...rule, predicate: SEASON_OF_GHOSTS_KEEPS_FEAT };
        if (rollOption === 'background-variant:family') seasonOfGhosts = true;
        const flag = rule.key === 'ChoiceSet' && typeof rollOption === 'string' ? BACKGROUND_CHOICE_FLAGS[rollOption] : undefined;
        const flagged = flag ? { ...rule, flag } : rule;
        const prompt = magicalExperiment && rule.key === 'ChoiceSet' ? MAGICAL_EXPERIMENT_PROMPTS[(flagged as { flag?: string }).flag ?? ''] : undefined;
        return prompt ? { ...flagged, prompt } : flagged;
    });
    return seasonOfGhosts ? [...fixed, BICKERING_FAMILY_RULE as unknown as R] : fixed;
}

/**
 * FlatModifiers of a weapon that its own text does not give. Whisperer of Souls (Treasure Vault): the data carries a constant +2 item
 * bonus to Crafting and Performance (the Glaive of the Artist's), but neither the item's description nor the book has it: its only
 * bonus is the +4 of an activation. Value: the rule's selectors, joined.
 */
const WEAPON_RULES_NOT_IN_TEXT: Record<string, string> = { 'Whisperer of Souls': 'crafting,performance' };

/**
 * One selector too many in a weapon's FlatModifier, by the slug of the rule. Boastful Hunter, insulted (Guns & Gears Remastered; same text on Archives of
 * Nethys): «imposing a –1 item penalty to Deception, Diplomacy, and Intimidation skill checks, and all attacks with it incur a misfire chance». The data gives
 * the -1 to those attacks too.
 */
const WEAPON_SELECTORS_NOT_IN_TEXT: Record<string, { slug: string; selector: string }> = { 'Boastful Hunter': { slug: 'insulted', selector: '{item|_id}-attack' } };

/**
 * Oathbow: «you gain a +2 circumstance bonus to Survival checks to Track that creature». The data stops at the switch of the sworn
 * target (which the extra damage needs too), so the +2 went to every Survival check: it also waits for the action, as Hunt Prey does.
 */
const WEAPON_BONUS_ACTIONS: Record<string, { toggle: string; action: string }> = { Oathbow: { toggle: 'target:oathbow', action: 'action:track' } };

/**
 * Reactions whose bonus is for one spell or one attack («against the effect», «against the triggering attack»). The data makes it a
 * switch, which stays on until someone turns it off: no switch here, the bonus is a tick for that roll. The condition has a name of its
 * own, so a sheet saved with the old switch on changes nothing (and the name is not the weapon's, which `formatRollAtoms` drops).
 */
const WEAPON_SINGLE_ROLL_REACTIONS: Record<string, { toggle: string; condition: string }> = {
    'Spellcutter': { toggle: 'spellcutter', condition: 'absorb-triggering-spell' },
    'Deflecting Branch': { toggle: 'deflecting-branch', condition: 'knock-away-ranged-attack' },
};

/** Staff of the Dreamlands: the text gives the +1 «to checks to Recall Knowledge about creatures with the dream trait» too; the data only has the Survival one. */
const DREAMLANDS_RECALL_RULE = { key: 'FlatModifier', selector: 'skill-check', type: 'circumstance', value: 1, predicate: ['action:recall-knowledge', 'target:trait:dream'] };
const WEAPON_RULES_MISSING: Record<string, Record<string, unknown>> = {
    'Staff of the Dreamlands': DREAMLANDS_RECALL_RULE,
    'Staff of the Dreamlands (Greater)': DREAMLANDS_RECALL_RULE,
    'Staff of the Dreamlands (Major)': DREAMLANDS_RECALL_RULE,
};

/**
 * Rules whose own text does not ask to wield the weapon (read by `activeRules`, `sheetCarry`): `carried` works as long as the sheet has
 * the weapon, stowed included («in your possession», «while you carry», «carry or wield»); `worn` also while worn («wearing or
 * wielding»). Only the rules listed: the rest of the weapon still needs it in hand. A weapon made to be worn (usage `worn…`) needs no
 * entry. The invested trait still asks for the investiture. Fearcutter («while you carry it unsheathed») stays with the wielded ones.
 */
type WeaponCarryRule = { sheetCarry: 'carried' | 'worn'; keys: string[]; selector?: string };
const carried = (...keys: string[]): WeaponCarryRule => ({ sheetCarry: 'carried', keys });
const whileWorn = (key: string): WeaponCarryRule => ({ sheetCarry: 'worn', keys: [key] });
const WEAPON_CARRY_RULES: Record<string, WeaponCarryRule[]> = {
    'Spiral Athame': [carried('FlatModifier')],
    'Axe of the Dwarven Lords': [carried('FlatModifier')],
    'Boughshatter': [carried('FlatModifier')],
    "Gravedigger's Call": [carried('FlatModifier')],
    "Lumber Lord's Axe": [carried('FlatModifier')],
    'Staff of the Black Desert': [carried('FlatModifier')],
    'Staff of the Black Desert (Greater)': [carried('FlatModifier')],
    'Soulcutter': [carried('FlatModifier', 'AdjustModifier')],
    // only the saves: its +4 to a chosen skill is not in that sentence
    'Soulcutter (Heroic)': [{ sheetCarry: 'carried', keys: ['FlatModifier', 'AdjustModifier'], selector: 'saving-throw' }],
    // «If you are a worshipper of Zon-Kuthon, you are Drained 4 and Enfeebled 4 while carrying or wielding Shadowpiercer»
    'Shadowpiercer': [carried('GrantItem')],
    'Mageslayer': [whileWorn('Resistance')],
    'Scalding Gauntlets': [whileWorn('Note')],
    'Scalding Gauntlets (Greater)': [whileWorn('Note')],
    'Scalding Gauntlets (Major)': [whileWorn('Note')],
    'Scalding Gauntlets (True)': [whileWorn('Note')],
};

const hasAtom = (rule: Record<string, unknown>, atom: string): boolean => Array.isArray(rule.predicate) && rule.predicate.includes(atom);
const isPredicateOf = (rule: Record<string, unknown>, atom: string): boolean => Array.isArray(rule.predicate) && rule.predicate.length === 1 && rule.predicate[0] === atom;

/**
 * The rules of a weapon as its text gives them: without those it does not give (WEAPON_RULES_NOT_IN_TEXT, WEAPON_SELECTORS_NOT_IN_TEXT), with the missing one
 * (WEAPON_RULES_MISSING), with the conditions of the bonuses the data makes too wide (Oathbow, the one-roll reactions) and with the
 * carrying position each rule needs (WEAPON_CARRY_RULES). Idempotent; the source JSON is left untouched.
 */
export function fixKnownWeaponRules<R extends Record<string, unknown>>(name: string, rules: R[] | undefined): R[] | undefined {
    if (!rules) return rules;
    let out: R[] = rules;

    const wrong = WEAPON_RULES_NOT_IN_TEXT[name];
    if (wrong) out = out.filter(rule => !(rule.key === 'FlatModifier' && String(rule.selector) === wrong));

    const extra = WEAPON_SELECTORS_NOT_IN_TEXT[name];
    if (extra) out = out.map(rule => (rule.slug === extra.slug && Array.isArray(rule.selector) ? { ...rule, selector: rule.selector.filter(s => s !== extra.selector) } : rule));

    const action = WEAPON_BONUS_ACTIONS[name];
    if (action) {
        out = out.map(rule => (rule.key === 'FlatModifier' && isPredicateOf(rule, action.toggle) ? { ...rule, predicate: [action.toggle, action.action] } : rule));
    }

    const reaction = WEAPON_SINGLE_ROLL_REACTIONS[name];
    if (reaction) {
        out = out
            .filter(rule => !(rule.key === 'RollOption' && rule.option === reaction.toggle))
            .map(rule => (rule.key === 'FlatModifier' && isPredicateOf(rule, reaction.toggle) ? { ...rule, predicate: [reaction.condition] } : rule));
    }

    const missing = WEAPON_RULES_MISSING[name];
    if (missing && !out.some(rule => rule.key === 'FlatModifier' && hasAtom(rule, 'target:trait:dream'))) out = [...out, { ...missing } as unknown as R];

    const carry = WEAPON_CARRY_RULES[name];
    if (carry) {
        out = out.map(rule => {
            const match = carry.find(c => c.keys.includes(String(rule.key)) && (c.selector === undefined || rule.selector === c.selector));
            return match ? { ...rule, sheetCarry: match.sheetCarry } : rule;
        });
    }
    return out;
}

/**
 * Gear whose own text asks no more than to have it («as long as you carry», «on your person», «in your possession», usage «carried»): the rules of
 * those keys work stowed too (`sheetCarry: 'carried'`, read by `gearRulesWhereItIs`); its other rules still need it in use (the «Worn» position,
 * the sheet's only «in use» for gear). Redsand Hourglass: only the immunity; the +4 is the reroll of an activation.
 */
const GEAR_CARRY_RULES: Record<string, string[]> = {
    'Dreamstone': ['FlatModifier'],
    'Fortune Cord': ['FlatModifier'],
    'Lucky Keepsake': ['FlatModifier'],
    'Nostalgic Pot': ['FlatModifier'],
    'Redsand Hourglass': ['Immunity'],
    'Standard of the Primeval Howl': ['FlatModifier', 'Aura'],
};

/**
 * Gear whose bonus is written only in its text (no rule element). Each rule waits for something the sheet cannot know (a confirmation atom), so it is
 * a tick on the roll and never applies by itself; `sheetCarry: 'carried'`: having it is enough.
 * Lookout's Spyglass, Seek Significance: «the next time within the next hour that you roll Perception for initiative, you gain a +1 item bonus on the
 * roll if you're still carrying the lookout's spyglass on your person» (so the tick goes when the item does). A drug is not here: what it does outlasts
 * the dose, so its stages are effects of the library (Zerk: custom-items/effects).
 */
const GEAR_RULES_ONLY_IN_TEXT: Record<string, Array<Record<string, unknown>>> = {
    "Lookout's Spyglass": [
        { key: 'FlatModifier', selector: 'initiative', type: 'item', value: 1, predicate: ['perception', 'lookouts-spyglass:seek-significance'], sheetCarry: 'carried' },
    ],
};

/** The rules of a piece of gear with those written only in its text added (see GEAR_RULES_ONLY_IN_TEXT); the source JSON is left untouched. */
export function withGearRulesOnlyInText<R extends Record<string, unknown>>(name: string, rules: R[] | undefined): R[] | undefined {
    const extra = GEAR_RULES_ONLY_IN_TEXT[name];
    return extra ? [...(rules ?? []), ...(extra as R[])] : rules;
}

/** Guns & Gears p.154 prices beast gun rounds as a pack of ten, including the spike launcher. */
export function fixKnownGearPrice(name: string, priceGp: number): number {
    return name === 'Rounds (Spike Launcher)' && !priceGp ? 0.1 : priceGp;
}

/** Player Core p.291 and Pathfinder Society Guide p.34 list the Bulk of each complete kit. */
export function fixKnownGearBulk(name: string, bulk: number): number {
    if (name === "Adventurer's Pack" || name === "Cartographer's Kit") return 1;
    return bulk;
}

/** Player Core pp.287, 293–294 and Pathfinder Society Guide p.34. Chair storage uses
 * the character's carrying limits and has no separate capacity in the rules. */
export function fixKnownBackpack(name: string) {
    if (name === 'Chair Storage') return { isContainer: true, bulkReduction: 2, capacity: undefined, sharesBackpackLimit: true };
    if (name === 'Backpack' || name === 'Sturdy Satchel') return { sharesBackpackLimit: true };
    return {};
}

/** The rules of a piece of gear with those that only ask to carry it marked (see GEAR_CARRY_RULES); the source JSON is left untouched. */
export function fixKnownGearCarry<R extends Record<string, unknown>>(name: string, rules: R[] | undefined): R[] | undefined {
    const keys = GEAR_CARRY_RULES[name];
    if (!rules || !keys) return rules;
    return rules.map(rule => (keys.includes(String(rule.key)) ? { ...rule, sheetCarry: 'carried' } : rule));
}

/** The rules of a piece of gear with the missing FlatModifier type written (see GEAR_RULE_TYPE_FIXES); the source JSON is left untouched. */
export function fixKnownGearRuleTypes<R extends Record<string, unknown>>(name: string, rules: R[] | undefined): R[] | undefined {
    const type = GEAR_RULE_TYPE_FIXES[name];
    if (!rules || !type) return rules;
    return rules.map(rule => (rule.key === 'FlatModifier' && rule.type === undefined ? { ...rule, type } : rule));
}

interface ShieldStats { hardness: number; hp: number; reinforcingRune?: 1 | 2 | 3 | 4 | 5 | 6 }

/**
 * Shields whose Hardness and Hit Points in the Foundry data are not those of their text, by _id (the Broken Threshold is half the HP, as for every
 * shield). `before`: what the data gave, to recognize a whole shield on a sheet saved before the correction (`restoreCorrectedShields`).
 */
const SHIELD_STAT_FIXES: Record<string, ShieldStats & { before: ShieldStats }> = {
    // Worldscale Shield, Pathfinder #218: Titanbane: «(Hardness 9, HP 60, BT 30)», the data have zeros
    EwZS3HoywMMJwnBZ: { hardness: 9, hp: 60, before: { hardness: 0, hp: 0 } },
    // Forge Warden, GM Core p. 234: «lesser reinforcing steel shield (Hardness 8, HP 72, BT 36)»: a steel shield (5, 20) with the rune (+3, +52).
    // The data keep the Core Rulebook numbers (10, 40) and no rune. Archives of Nethys, Equipment 2821, agrees with the text
    NoTUhKkiTY5BQU5T: { hardness: 5, hp: 20, reinforcingRune: 2, before: { hardness: 10, hp: 40 } },
    // Vambrace of Gorum, Battlecry! p. 125: «supreme reinforcing high-grade adamantine shield (Hardness 20, HP 160, BT 80)»: high-grade adamantine is
    // (13, 52) in GM Core p. 233, plus the rune (+7, +108). The data have the rune on a steel shield. Archives of Nethys, Equipment 3834, agrees with the text
    wAeG3XWvDZz5eP50: { hardness: 13, hp: 52, reinforcingRune: 6, before: { hardness: 5, hp: 20, reinforcingRune: 6 } },
};

/** Hardness, HP and built-in reinforcing rune (its increases not counted in the first two) that a shield's text gives when the data disagree; undefined for every other shield. */
export function fixKnownShieldStats(rawId: string): ShieldStats | undefined {
    return SHIELD_STAT_FIXES[rawId];
}

export const shieldStatsBeforeFix = (rawId: string): ShieldStats | undefined => SHIELD_STAT_FIXES[rawId]?.before;

/** The rules of a piece of gear with the selector its text asks for (see GEAR_RULE_SELECTOR_FIXES); the source JSON is left untouched. */
export function fixKnownGearRuleSelectors<R extends Record<string, unknown>>(name: string, rules: R[] | undefined): R[] | undefined {
    const fix = GEAR_RULE_SELECTOR_FIXES[name];
    if (!rules || !fix) return rules;
    return rules.map(rule => (rule.key === 'FlatModifier' && rule.selector === fix.from ? { ...rule, selector: fix.to } : rule));
}

/**
 * Rules of an ancestry feature (by name) that disagree with the rulebook; the source JSON is left untouched.
 * Unusual Anatomy (Fleshwarp), Ancestry Guide: «a +1 circumstance bonus to saves against diseases and poisons»: every save, Foundry says Fortitude only.
 */
export function fixKnownAncestryFeatureRules<R extends Record<string, unknown>>(name: string, rules: R[]): R[] {
    if (name !== 'Unusual Anatomy') return rules;
    return rules.map(rule => (rule.key === 'FlatModifier' && rule.selector === 'fortitude' ? { ...rule, selector: 'saving-throw' } : rule));
}

/**
 * Rules of a class feature (by name) that name something by a wrong slug; the source JSON is left untouched.
 * The Oscillating Wave, damage type of the granted spells and standard psi cantrips: its own description grants «Falling Stars» (9th), whose slug is
 * `falling-stars`; the rule says `falling-star`. Today no reader of the sheet evaluates that DamageAlteration: the fix keeps the data right for one.
 */
export function fixKnownClassFeatureRules<R>(name: string, rules: R[] | undefined): R[] | undefined {
    if (name !== 'The Oscillating Wave' || !rules) return rules;
    return JSON.parse(JSON.stringify(rules).replaceAll('"item:slug:falling-star"', '"item:slug:falling-stars"')) as R[];
}

/** Foundry rules of a feat (by slug) with the known formula errors corrected; the source JSON is left untouched. */
export function fixKnownFeatRules<R>(slug: string | undefined, rules: R[] | undefined): R[] | undefined {
    const fixes = slug ? FEAT_RULE_VALUE_FIXES[slug] : undefined;
    const shapeFix = slug ? FEAT_RULE_SHAPE_FIXES[slug] : undefined;
    if (slug && rules && BEASTKIN_HYBRID_FEATS.has(slug)) return rules.map(rule => toBeastkinShape(rule as Record<string, unknown>) as R);
    if (slug && rules && ADDITIONAL_LORE_SUBJECT[slug]) {
        return rules.map(rule => {
            const r = rule as FeatRuleShape & { path?: string };
            if (r.path === 'system.skills.changeling-lore') return { ...rule, path: 'system.skills.hag-lore' };
            if (String(r.uuid).endsWith('Item.Additional Lore') && !('predicate' in r)) {
                return { ...rule, preselectChoices: { lore: ADDITIONAL_LORE_SUBJECT[slug] } };
            }
            return rule;
        });
    }
    if (slug === 'woodworker' && rules) {
        return rules.map(rule => String((rule as FeatRuleShape).uuid).endsWith('Item.Specialty Crafting')
            ? { ...rule, preselectChoices: { specialtyCrafting: 'woodworking' } } : rule);
    }
    if (slug === 'hellbreaker-dedication' && rules) {
        let grant = 0;
        return rules.map(rule => (String((rule as FeatRuleShape).uuid).endsWith('Item.Additional Lore')
            ? { ...rule, preselectChoices: { lore: HELLBREAKER_LORES[grant++] } }
            : rule));
    }
    if (!rules || (!fixes && !shapeFix)) return rules;
    let changed = false;
    const fixed = rules.map(rule => {
        let out = rule;
        const value = (rule as { value?: unknown }).value;
        const replacement = fixes && typeof value === 'string' ? fixes[value] : undefined;
        if (replacement !== undefined) out = { ...out, value: replacement } as R;
        if (shapeFix) out = shapeFix(out as FeatRuleShape) as R;
        if (out !== rule) changed = true;
        return out;
    });
    // A shape fix can drop a rule (`dropRule`): the rule leaves the feat altogether
    return changed ? fixed.filter(r => !(r as { __dropRule?: boolean }).__dropRule) : rules;
}

// ============================================================================
// FEAT PREREQUISITE FIXES (applied by checkPrerequisites and, when wired, by the loader)
// ============================================================================
// Foundry rewrote some APG prerequisites to the Remaster name of the Swashbuckler feat. The APG Swashbuckler feat was
// named like the Fighter one ("Dueling Parry"), so a character that owns either one must still qualify.
// key = feat slug, value = prerequisite text in Foundry -> corrected text (an "A or B" list the validator understands).

const FEAT_PREREQUISITE_FIXES: Record<string, Record<string, string>> = {
    'signifer-armor-expertise': { 'Hellknight Signifer Dedication': 'Hellknight Signifer Preferment' },
    // Dueling Dance (Swashbuckler, Legacy APG): "Dueling Parry" in the book
    'dueling-dance-swashbuckler': { 'Extravagant Parry': 'Extravagant Parry or Dueling Parry' },
    // Snarecrafter Dedication (Player Core 2): the book asks only "trained in Crafting"; the Dedication itself gives Snare Crafting
    'snarecrafter-dedication': { 'Snare Crafting': '' },
};

/**
 * Feats with a missing or incorrect action symbol in Foundry, by _id (symbols checked on Archives of Nethys).
 * No general rule on the word «Trigger»: Shadow Self, Reanimating Spark, Agent of all Holds and Blessed Medicine have one and no symbol.
 */
const FEAT_ACTION_TYPE_FIXES: Record<string, 'reaction' | 'free'> = {
    NNeRv9Gcua1kMp4s: 'free', // Forestall Curse, Player Core 2 p. 142, AoN 6077
    xdv75qkv5TOFlHmM: 'reaction', // Keep up the Good Fight, Knights of Lastwall p. 75 (the Guardian feat has the same slug but a different trigger)
    ZPJbjH5XCp39TVu7: 'reaction', // Ragdya's Dance, Impossible Lands p. 56
    '8d3QxoKmqSkB9Mcj': 'reaction', // Endure Death's Touch, Character Guide p. 94
    q9ssy4PN38l0930m: 'reaction', // Defy Chains, Hellfire Dispatches p. 121
    '49TMxb8OA1Pp7AiF': 'reaction', // Scholar's Hunch, Gatewalkers p. 238
    moJh856BHCXtPCJm: 'reaction', // Soul Oubliette, Shining Kingdoms p. 125
    mdc30s4CuxR7HL3k: 'reaction', // Not This Time, Pathfinder #219 p. 83
    xduV7Kyoi5OWvMEK: 'reaction', // We're on the List, Firebrands
    IyWtJ1KSd6TTvfYQ: 'free', // Momentary Respite, Pathfinder #219 p. 78
    dwloLQzWgwjJWzXt: 'free', // Banishing Blow, Pathfinder #156 p. 72
};

export function fixKnownFeatActionType(rawId: string, type: string): string {
    return FEAT_ACTION_TYPE_FIXES[rawId] ?? type;
}

/** High Seas, Marine Marauder: Surface Rush is printed with the Archetype trait. */
export function fixKnownFeatTraits(slug: string, traits: string[]): string[] {
    return slug === 'surface-rush' && !traits.includes('archetype') ? [...traits, 'archetype'] : traits;
}

/** Battlecry! pp. 26–28. Fix at load time so the folio and individual actions agree. */
export function fixKnownTacticTraits(rawId: string, traits: string[], tags: string[]) {
    if (rawId === 'zt5fgBBOQpr84CGE') { // Bloody Guillotine
        return { traits, tags: tags.map(t => t === 'commander-master-tactic' ? 'commander-legendary-tactic' : t) };
    }
    if (rawId === 'Kp325Qf0qpF6RCDE') { // Coordinating Maneuvers
        return { traits, tags: tags.map(t => t === 'commander-mobility-tactic' ? 'commander-offensive-tactic' : t) };
    }
    if (rawId === '7HRhXh46dJVb241Y' && !traits.includes('brandish')) { // Stupefying Raid
        return { traits: ['brandish', ...traits], tags };
    }
    return { traits, tags };
}

/** Nudging Whisper: Tian Xia Character Guide p. 50, Archives of Nethys action 2902. */
export function fixKnownActionCost(rawId: string, type: string, actions: number | null) {
    if (rawId === 'rlGVQku78DGoOl9V') return { type: 'action', actions: 1 };
    return { type, actions };
}

/** Corrected prerequisites of a feat (by slug; '' removes one); the Foundry data is left untouched. Idempotent. */
export function fixKnownFeatPrerequisites(slug: string | undefined, prerequisites: string[]): string[] {
    const fixes = slug ? FEAT_PREREQUISITE_FIXES[slug] : undefined;
    if (!fixes) return prerequisites;
    return prerequisites.map(p => fixes[p.trim()] ?? p).filter(Boolean);
}

// Single-part spells whose Heightened paragraph and printed rule agree.
// The loader has already re-keyed the increment by partial position.
const SPELL_HEIGHTENING_FIXES: Record<string, [number, string]> = {
    'Breath of Life': [2, '1d8'], // Player Core
    'Wall of Ice': [2, '1d6'], // Player Core
    'Gluttonous Growth': [1, '2d6'], // Howl of the Wild
    'Theatrical Throwdown': [1, '1d6'], // Feybound
    'Lost Things Returned': [1, '1d10'], // Feybound
    'Tacky Pine Sap': [2, '1d6'], // Impossible Magic
};

/** Feybound p. 75. The referenced feature is absent from the pack. Keep the rule on the ancestry itself. */
export function fixKnownAncestrySystem(name: string, system: Record<string, unknown>): Record<string, unknown> {
    if (name !== 'Nymph') return system;
    const items = Object.entries((system.items ?? {}) as Record<string, { uuid?: string }>);
    const kept = items.filter(([, item]) => item.uuid !== 'Compendium.pf2e.ancestryfeatures.Item.Bonded Item');
    if (items.length === kept.length) return system;
    const description = system.description as { value: string };
    const rule = '<p><strong>Bonded Item</strong> To travel comfortably away from home, carry a magically enhanced fragment of your native terrain. Losing it or having it destroyed makes you drained 1. Only a 24-hour ritual to create a replacement can remove this condition.</p>';
    return { ...system, items: Object.fromEntries(kept), description: { ...description, value: description.value + rule } };
}

export function fixKnownSpellHeightening(name: string, data?: SpellHeightening): SpellHeightening | undefined {
    // Foundry lists fire first, then bludgeoning. The Heightened paragraph lists them in reverse.
    if (name === 'Elemental Annihilation Wave') {
        return { ...data, type: 'interval', interval: 2, damage: { 0: '1d6', 1: '3d6' } };
    }
    const fix = SPELL_HEIGHTENING_FIXES[name];
    if (!fix) return data;
    const [interval, increment] = fix;
    return { ...data, type: 'interval', interval, damage: { ...data?.damage, 0: increment } };
}
