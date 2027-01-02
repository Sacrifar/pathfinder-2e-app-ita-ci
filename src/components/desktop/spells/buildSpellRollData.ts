import type { AbilityName, Character, InnateSpell } from '../../../types';
import type { SpellRollData } from '../../../types/dice';
import type { LoadedSpell } from '../../../data/pf2e-loader';
import { getDisplayedSpellDamage } from '../../../utils/spellDisplayDamage';
import { getSpellPersistentRolls } from '../../../utils/spellFailurePersistent';
import { addPersistentBonusToDamageText, withPersistentBonuses } from '../../../utils/persistentDamageBonus';
import { localizeTrait } from '../../../utils/traitLabel';
import { localizeSpellDamage, applySpellcastingModifier } from '../../../utils/spellText';
import { getElementalFuryModifier } from '../../../utils/sorcererPotency';
import { getCourageousAnthemScopedRollModifiers } from '../../../utils/bardComposition';
import { getBloodMagicDamageModifiers } from '../../../utils/sorcererBloodMagic';
import { getBloodRageSpellModifiers } from '../../../utils/bloodragerSpellFeatures';
import { getSpellcastingStats } from '../../../utils/spellStats';
import { calculateClassDCWithConditions } from '../../../utils/classProficiency';
import { battleAuras, isBattleCreed } from '../../../utils/clericBattleCreed';
import { getFocusSpellStats, getItemRowStats } from '../../../utils/spellPanelStats';
import { meddlingSage } from '../../../utils/oraclePsychicRolls';
import { channelerTicks } from '../../../utils/animistEffects';
import { APPARITION_ENTRY_SLUG } from '../../../utils/animistApparitionCasting';
import { getSpellHealingBonusModifiers } from '../../../utils/spellHealingBonus';
import { getSpellFlatDamageModifiers } from '../../../utils/spellFlatDamage';
import { aquaticSpellAttackTicks } from '../../../utils/aquaticAttack';
import { getSpellOffGuardTicks } from '../../../utils/strikeActionTicks';
import { applySpellDamageRestrictions, getSpellAttackExistingBonuses, getSpellDamageRank, getSpellPotencyModifiers, resolveSpellDamage } from '../../../utils/spellRollModifiers';
import { getMagicalTricksterSpellModifiers } from '../../../utils/rogueSneakAttack';
import { listOptionalRollModifiers, staticDegreeRulesFor } from '../../../utils/situationalEffects';
import { filterOptionalModifiers } from '../../../utils/optionalRollStore';
import { getSpellTextRolls } from '../../../utils/spellTextRolls';
import { isSecondaryDamage } from '../../../data/spellProseDamage';
import { getSpellTextRollFormulas } from './spellTextRollFormulas';
import { hasHealMount } from '../../../utils/championSimpleFeats';
import { getRowSpellVariant, spellVariantKey, type SpellCastSource } from '../../../utils/spellVariantKey';
import { getVariantCastRank, hasActionVariants } from '../../../utils/spellVariants';
import { getQiSpellDamageTypes, getChosenQiDamageType, applyQiDamageType } from '../../../utils/qiSpellDamageTypes';
import { getSorcererBloodlineFocusSpells } from '../../../utils/sorcererBloodlineSpells';
import { sorcererGiftRanks } from '../../../utils/sorcererCrossblood';
import { isSorcerer, triggersAncestralBloodMagic } from '../../../utils/sorcererEvolutions';
import { getArchetypeFeatFocusGrants } from '../../../utils/archetypeSpellFeats';
import { getAvailableBarSpellshapes, getCastSpellshape, type SpellshapeOrigin } from '../../../utils/spellshapeBar';
import { applySpellshapeDamageType, getActiveSpellshape, getSpellshapeDisplay, spellshapeAddedTraits, spellshapeExtraNote } from '../../../utils/spellshapeEffects';
import { getActiveSpellModification } from '../../../utils/spellModifications';
import { isHealingOnlySpell, stripHealingUntyped } from '../../../utils/spellHealingLabel';
import { getSpellDamageMaterial } from '../../../utils/spellDamageMaterial';
import { getSpellHealingSteps, getSpellHealingStepsNoteKey } from '../../../utils/spellTextHealing';

type InnateEntry = Partial<Pick<InnateSpell, 'keyAbility' | 'mythicProficiency' | 'tradition' | 'sourceType' | 'sourceKey' | 'source' | 'itemGrantKey'>>;

/** Extract element from spell traits for dice coloring */
export function extractElementFromTraits(traits: string[]): string | undefined {
    const elementalTraits = [
        'air', 'fire', 'earth', 'metal', 'water', 'wood',  // Kineticist elements
        'electricity', 'cold', 'acid', 'poison', 'sonic',    // Spell damage traits
        'force', 'vitality', 'void', 'chaos'                 // Other spell traits
    ];
    return traits.find(t => elementalTraits.includes(t.toLowerCase()));
}

/** Tutto cio' che la finestra dei dadi di un incantesimo legge dal pannello (lotto C5: prima erano variabili del componente) */
export interface SpellRollContext {
    /** Il personaggio da cui si costruisce la finestra: dopo il lancio da un oggetto e' quello GIA' modificato dal lancio */
    character: Character;
    spell: LoadedSpell;
    heightenedLevel?: number;
    castSource: SpellCastSource;
    innateEntry?: InnateEntry;
    variantSourceKey?: string;
    variantActions: Record<string, number>;
    focusSpellIdSet: ReadonlySet<string>;
    /** Numeri propri di questo lancio (Trick Magic Item su un bastone: livello come bonus e la caratteristica più alta tra Int, Sag e Car): vincono su ogni altra fonte */
    statsOverride?: { keyMod: number; spellAttack: number; spellDC: number };
    /** Statistiche della tabella principale dell'incantatore (fallback quando la riga non ha le sue) */
    mainStats: { keyAbility: AbilityName; keyMod: number; spellAttack: number; spellDC: number };
    language: string;
    t: (key: string) => string;
    getName: (spell: LoadedSpell) => string;
    /** Vero se l'incantesimo ha un tiro per colpire (anche per una modifica dello Spell Trickster): usa il personaggio del pannello, non quello della finestra, come prima */
    spellRequiresAttackRoll: (spell: LoadedSpell, castRank?: number) => boolean;
    /** Drained del Furiosangue quando l'incantesimo e' appena stato lanciato (consumato una sola volta) */
    bloodragerCastDrained: (spellId: string) => number | undefined;
}

/** I dati della finestra dei dadi di un incantesimo, e il materiale scelto che il tiro consuma (Golden Dragon's Bounty) */
export function buildSpellRollData(ctx: SpellRollContext): { spellData: SpellRollData; damageMaterial: ReturnType<typeof getSpellDamageMaterial> } {
    const { character, spell, heightenedLevel, castSource, innateEntry, variantSourceKey, variantActions, focusSpellIdSet, language, t, getName, spellRequiresAttackRoll, bloodragerCastDrained } = ctx;
    const { keyMod, spellAttack, spellDC, keyAbility: mainKeyAbility } = ctx.mainStats;
    // An innate row rolls with the innate stats (Charisma unless the source says otherwise, highest proficiency): the same numbers as its
    // strip, also for a focus-only class (Monk, Champion) whose spellcasting header holds the class attribute (Wisdom).
    // (SR17) it also passes the tradition of the row: Perfect Ki raises only the occult innate spells, as in its strip.
    const innateStats = innateEntry ? getSpellcastingStats(character, { kind: 'innate', keyAbility: innateEntry.keyAbility, tradition: innateEntry.tradition, mythicProficiency: innateEntry.mythicProficiency }) : undefined;
    // A focus spell rolls with the numbers of the source that grants it (devotion, focus feat, class), the same function as its strip.
    const focusStats = !innateEntry && castSource === 'slot' && focusSpellIdSet.has(spell.id) ? getFocusSpellStats(character, spell.id) : undefined;
    const ownStats = innateStats ?? focusStats;
    // An item row (`item:<itemId>`, or `item:<itemId>:<useKey>`) whose item prints its own numbers, or calls the spell innate, rolls with those: the ones written on its row
    const itemStats = variantSourceKey?.startsWith('item:') ? getItemRowStats(character, variantSourceKey.split(':')[1], spell.id) : undefined;
    const rollKeyMod = ctx.statsOverride?.keyMod ?? itemStats?.keyMod ?? (ownStats ? ownStats.keyMod : keyMod);
    const rollSpellAttack = ctx.statsOverride?.spellAttack ?? itemStats?.attack ?? (ownStats ? ownStats.spellAttack : spellAttack);
    // Battle auras use the class DC from regular slots as well as from the battle font.
    const battleDC = castSource === 'slot' && !innateEntry && isBattleCreed(character)
        && battleAuras(character).some(slug => spell.name.toLowerCase() === slug)
        ? calculateClassDCWithConditions(character, ['wis'])?.value : undefined;
    const rollSpellDC = ctx.statsOverride?.spellDC ?? itemStats?.dc ?? battleDC ?? (ownStats ? ownStats.spellDC : spellDC);

    const element = extractElementFromTraits(spell.traits);
    // Use spell.damage directly (already contains formula and type like "2d4 cold")
    // If spell.damage is not available, try extracting from description
    const autoDamage = getDisplayedSpellDamage(spell, character.level || 1, heightenedLevel);
    let damageFormula = autoDamage || undefined;
    // Heal / Harm at 2 actions restore 8 more Hit Points per rank: that goes to the healing roll only, never to the damage
    let variantExtraHealing = 0;
    // The innate / item row has its own actions state: it must not follow the class row of the same spell
    const rowVariant = getRowSpellVariant(spell, variantActions, castSource, getVariantCastRank(spell, character.level || 1, heightenedLevel), variantSourceKey);
    if (rowVariant) {
        const variant = rowVariant;
        damageFormula = variant.damage || damageFormula;
        variantExtraHealing = variant.extraHealing ?? 0;
    }
    // A "0" initial partial is damage equal to the spellcasting modifier (Foundry applyMod, e.g. Ancient Dust)
    if (damageFormula) damageFormula = applySpellcastingModifier(damageFormula, rollKeyMod) ?? damageFormula;
    // Monk qi spells: the damage type picked in the row (Entwined Energy Ki, Elemental Fist)
    const qiType = damageFormula && getQiSpellDamageTypes(character, spell.name).length > 1 ? getChosenQiDamageType(character, spell.name) : undefined;
    if (damageFormula && qiType) damageFormula = applyQiDamageType(damageFormula, qiType);
    // A spell with no initial damage in the data (B250): the plain @Damage tags of the description are still its base roll, but the
    // [persistent,...] ones are the outcomes of the persistent damage (own buttons), never part of it. Elemental Confluence has one
    // damage per elemental (not a sum): no base roll.
    // Alternative heals of one cast, one per use (Vital Beacon): never summed; `damage` holds the first one and the window shows one button each
    const castRank = getSpellDamageRank(character, spell, heightenedLevel);
    const healingSteps = getSpellHealingSteps(spell.name, castRank);
    if (healingSteps) damageFormula = healingSteps[0];
    // Different tags of the description are alternatives (colours, outcomes, stages, heal or damage): one roll each, never summed.
    // `@item.rank` / `@item.level` in them is the rank the spell is cast at
    const textRolls = damageFormula ? [] : getSpellTextRolls(character, spell, castRank);
    // All alternatives of a prose spell share the same timing, including the first formula kept in damage.
    const kind = textRolls[0]?.kind;
    const initialDamage = !isSecondaryDamage(kind);
    if (textRolls.length) damageFormula = (textRolls.find(roll => !roll.healing) ?? textRolls[0]).damage;

    // For signature spells, use baseRank if available, otherwise use spell.rank
    const baseRank = spell.baseRank ?? spell.rank;
    const effectiveHeightenedLevel = heightenedLevel || spell.heightenedLevel;

    // Psychic with the Psyche unleashed: status bonus of 2 x spell rank to the initial damage. It is a status bonus like the
    // status damage buffs (Courageous Anthem...): they share one pool, the highest wins (no sum).
    // Same function as the rows and the detail views (resolveSpellDamage): damage buffs (one per type) + Unleash Psyche.
    // A "damage + healing" spell (Heal, Harm...) keeps its healing formula apart, without the damage bonuses.
    const classSpell = castSource === 'slot' && !innateEntry;
    const usesSpellSlot = (classSpell || castSource === 'archetype') && spell.rank > 0
        && !spell.traits.includes('focus') && !spell.traits.includes('cantrip');
    const origin: SpellshapeOrigin = castSource === 'archetype' ? 'archetype'
        : classSpell ? 'class' : innateEntry && !variantSourceKey ? 'innate' : 'item';
    // Spellshape of the bar (lot 4), armed (about to be cast) or the one this spell was just cast with: Spiritual Secret makes a Witch's class spell deal spirit damage, and every
    // spellshape adds its traits to the title and to the colour of the dice. The old damage trait no longer colours the dice when the type changed.
    // (an armed spellshape of any bar, even one outside the table, replaces the chip of the last cast: getActiveSpellshape; the chip is bound to name + origin)
    // (the actions of the row and the rank the spell is cast at: the data condition some spellshapes put on their traits, spellshapeEffects.ts)
    const shapeOpts = {
        armed: true, classSpell, origin,
        actions: hasActionVariants(spell) ? variantActions[spellVariantKey(spell.id, castSource, variantSourceKey)] || 1 : undefined,
        castRank,
    };
    const shapeSlug = getActiveSpellshape(character, spell, shapeOpts);
    // Only the final damage type determines whether water suppresses this part.
    let retyped = false;
    const convert = (formula: string | undefined) => {
        const shaped = applySpellshapeDamageType(character, spell, formula, shapeOpts);
        retyped = shaped !== formula;
        return shaped;
    };
    const resolvedDamage = resolveSpellDamage(character, spell, kind === 'secondary' ? undefined : damageFormula,
        castRank, variantExtraHealing, origin, initialDamage, convert);
    // Burn It!: +1 status to the persistent fire written in the formula itself (Heat Metal, Sticky Fire, Searing Rain: «… + 2d6 persistent fire»)
    if (damageFormula) damageFormula = kind === 'secondary'
        ? applySpellDamageRestrictions(character, convert(damageFormula))
        : withPersistentBonuses(character, resolvedDamage.damage ?? damageFormula);
    // Alternative or labelled rolls: each damage gets the same treatment as a single formula, a heal gets none
    // (the same function as the damage cell of the rows)
    const alternatives: SpellRollData['textRolls'] = textRolls.length > 1 || textRolls[0]?.targetKey
        ? getSpellTextRollFormulas(character, spell, castRank, shapeOpts)
        : undefined;
    const textHealing = alternatives?.find(roll => roll.healing)?.damage;
    // Heal Mount: Lay on Hands on the champion's mount restores 10 HP per spell rank instead of the normal amount
    const mountHealing = spell.name === 'Lay on Hands' && hasHealMount(character)
        ? `${10 * Math.max(1, castRank)} vitality`
        : undefined;
    const addedTraits = spellshapeAddedTraits(character, spell, shapeOpts);
    const shapeFeat = shapeSlug ? getAvailableBarSpellshapes(character).find(s => s.id === shapeSlug) ?? getCastSpellshape(character) ?? getSpellshapeDisplay(character, shapeSlug) : undefined;
    const shapedElement = extractElementFromTraits([...(retyped ? spell.traits.filter(tr => !extractElementFromTraits([tr])) : spell.traits), ...addedTraits]);
    // Status bonus really in the formula: a ticked status optional modifier (Sorcerous Potency) only adds the excess
    const alwaysOnStatusDamage = resolvedDamage.alwaysOnStatus;

    // Add heightened level to spell name if heightened (and different from base rank)
    // Spell Trickster: the modification the player casts this spell with is part of the title; its numbers are already in `damageFormula` (resolveSpellDamage) and in
    // `requiresAttackRoll`, so no «different dice» marker any more.
    // (a modification with a minimum rank, Smoldering Explosion 4+ / Choking Smoke 6+, reads «Normal» under it: the rank the spell is cast at)
    const persistent = getSpellPersistentRolls(spell, castRank, character);
    // Ancestral Blood Magic also accepts a non-cantrip from this specific innate row.
    // The last point may already have been spent when the window opens.
    const bloodMagic = damageFormula && !spell.healingOnly && !spell.traits.includes('cantrip')
        && (innateEntry ? triggersAncestralBloodMagic(character, innateEntry)
            : usesSpellSlot ? sorcererGiftRanks(character).has(spell.id) || triggersAncestralBloodMagic(character, spell.id)
            : classSpell && focusSpellIdSet.has(spell.id) && spell.traits.includes('focus')
                && ((isSorcerer(character) && getSorcererBloodlineFocusSpells(character).includes(spell.id))
                    || getArchetypeFeatFocusGrants(character).some(g => g.archetype === 'sorcerer' && g.spellId === spell.id)));
    const modification = getActiveSpellModification(character, spell, castRank);
    const hasAttackRoll = spellRequiresAttackRoll(spell, castRank);
    // (Divine Castigation: the title also names the trait the spell gets, holy or unholy)
    const modificationLabel = modification ? ` (${language === 'it' ? modification.nameIt : modification.name}${modification.addsTrait ? `, ${t(`deity.sanct.${modification.addsTrait}`)}` : ''})` : '';
    // (lot 4: the spellshape of the bar and the traits it adds, in the title as for Divine Castigation)
    const shapeTraitsLabel = (lang: 'en' | 'it') => addedTraits.map(tr => localizeTrait(tr, lang, lang === language ? t : undefined)).join(', ');
    // The number a spellshape adds only in its text (Burning Spell: persistent fire = the rank; Reverberating Spell: 1d8 sonic) is written in the title at the rank of the cast
    const shapeNumber = spellshapeExtraNote(character, spell, castRank, shapeOpts);
    const shapeNumberLabel = (lang: 'en' | 'it') => (shapeNumber ? `+${stripHealingUntyped(spell, localizeSpellDamage(shapeNumber, lang))}` : '');
    const shapeLabel = shapeFeat
        ? ` (${language === 'it' ? shapeFeat.nameIt : shapeFeat.name}${addedTraits.length ? `, ${shapeTraitsLabel(language === 'it' ? 'it' : 'en')}` : ''}${shapeNumber ? `, ${shapeNumberLabel(language === 'it' ? 'it' : 'en')}` : ''})`
        : '';
    const displayName = ((effectiveHeightenedLevel && effectiveHeightenedLevel !== baseRank)
        ? `${getName(spell)} (Rank ${effectiveHeightenedLevel})`
        : getName(spell)) + modificationLabel + shapeLabel;

    const damageMaterial = getSpellDamageMaterial(character, damageFormula);

    // Inno di Coraggio del Bardo: spunte legate a questa finestra e al bonus di stato già nel tiro (pool di stato unico, niente somma con spunte armate altrove)
    const optional = kind === 'secondary' ? [] : listOptionalRollModifiers(character);
    const anthem = getCourageousAnthemScopedRollModifiers(character, 'spell', `spell:${spell.id}`, alwaysOnStatusDamage);
    const spellData: SpellRollData = {
        scopeKey: anthem.scopeKey,
        spellId: spell.id,
        spellName: displayName,
        nameParts: [{ en: spell.name, it: spell.nameIt || spell.name }, ...(effectiveHeightenedLevel && effectiveHeightenedLevel !== baseRank ? [{ s: ' (' }, { k: 'spell.rank' }, { s: ` ${effectiveHeightenedLevel})` }] : []),
            // Golden Dragon's Bounty: the picked metal is the material of the spell's physical damage
            ...(damageMaterial ? [{ s: ' (' }, { k: `situational.pickOption.${damageMaterial}` }, { s: ')' }] : []),
            ...(modification ? [{ s: ' (' }, { en: modification.name, it: modification.nameIt },
                ...(modification.addsTrait ? [{ s: ', ' }, { k: `deity.sanct.${modification.addsTrait}` }] : []), { s: ')' }] : []),
            ...(shapeFeat ? [{ s: ' (' }, { en: shapeFeat.name, it: shapeFeat.nameIt }, ...(addedTraits.length ? [{ s: ', ' }, { en: shapeTraitsLabel('en'), it: shapeTraitsLabel('it') }] : []),
                ...(shapeNumber ? [{ s: ', ' }, { en: shapeNumberLabel('en'), it: shapeNumberLabel('it') }] : []), { s: ')' }] : [])],
        rank: baseRank,  // Use base rank for correct slot calculation
        heightenedLevel: effectiveHeightenedLevel,
        damage: damageFormula,
        ...(isHealingOnlySpell(spell) ? { healingOnly: true } : {}),
        ...(healingSteps ? { healingSteps, healingStepsNoteKey: getSpellHealingStepsNoteKey(spell.name) } : {}),
        ...(alternatives ? { textRolls: alternatives } : {}),
        ...(mountHealing ? { mountHealing } : {}),
        healing: resolvedDamage.healing,
        // Burn It!: +1 status to persistent fire damage, in the dice of each persistent roll
        ...(persistent.length > 0 ? { conditionalPersistent: persistent.map(p => ({ ...p, damage: addPersistentBonusToDamageText(character, p.damage) })) } : {}),
        element: retyped || addedTraits.length ? shapedElement : element,
        spellAttack: rollSpellAttack,
        // The typed bonuses already in that attack bonus: a ticked one of the same type keeps only the highest
        existingAttackBonuses: itemStats?.attack !== undefined ? itemStats.existingAttackBonuses : getSpellAttackExistingBonuses(character, ownStats ? ownStats.keyAbility : mainKeyAbility),
        spellDC: rollSpellDC,
        castTime: spell.castTime,
        requiresAttackRoll: hasAttackRoll,
        // Fortune / misfortune of an effect that is on and applies to every attack roll (Ill Omen «Critical Failure»): the roll doubles by itself; only for a spell with an attack roll
        ...(hasAttackRoll ? { degreeStatics: staticDegreeRulesFor(character, 'spell-attack').filter(r => r.rollTwice) } : {}),
        optionalModifiers: kind === 'secondary' ? [] : [
            ...filterOptionalModifiers(optional, ['spell-attack']),
            // Inno di Coraggio del Bardo: +1 di stato opzionale all'attacco e ai danni dell'incantesimo (stesso pool di stato dei buff attivi)
            ...anthem.modifiers.filter(m => (m.selectors[0] === 'spell-attack'
                ? hasAttackRoll
                : !!damageFormula && !spell.healingOnly)),
            // The ticks that only this window shows end with it (`castBound`): armed and left behind, they would reach a later roll with no checkbox
            ...endingWithTheWindow([
            ...(damageFormula && !spell.healingOnly && initialDamage ? optional.filter(m => m.id === 'class:scan-damage') : []),
            ...channelerTicks(character, spell, castRank, damageFormula, alwaysOnStatusDamage,
                variantSourceKey === APPARITION_ENTRY_SLUG || (!!focusStats && spell.traits.includes('animist')), initialDamage && (resolvedDamage.healing !== undefined || textHealing !== undefined || !!spell.healingOnly)),
            ...(damageFormula && initialDamage ? meddlingSage(character, castRank, alwaysOnStatusDamage,
                resolvedDamage.healing !== undefined || textHealing !== undefined) : []),
            // Bonus alla guarigione (Staff of Healing, Ceremony of Sun's Gift): spunta sul tiro di cura dell'incantesimo
            ...((spell.healingOnly || resolvedDamage.healing !== undefined || textHealing !== undefined) ? getSpellHealingBonusModifiers(character, spell) : []),
            // Off-guard target on the first round (Surprise Attack, Solo Dancer, Voice of Authority, Eagle Knight, Callow May): +2 equivalent on the spell attack roll (lotto F3)
            ...(hasAttackRoll ? getSpellOffGuardTicks(character) : []),
            ...(hasAttackRoll && !spell.healingOnly ? aquaticSpellAttackTicks(character, spell.name, damageFormula, spell.range !== 'touch') : []),
            // FlatModifier `spell-damage` (Burn It!, Oath of the Slayer, Psychic Duelist, Infuse Void...): spunte sul tiro dei danni, al rango del lancio (lotto F3)
            ...(damageFormula ? getSpellFlatDamageModifiers(character, { name: spell.name, traits: spell.traits, healingOnly: spell.healingOnly, damage: damageFormula, shapeId: shapeSlug }, castRank) : []),
            // Sorcerous Potency: solo incantesimi con danni lanciati da slot (non trucchetti/focus)
            // (anche la guarigione: Heal & co. passano dallo stesso tiro 'spell-damage'); non per innati/oggetti
            // The reduction by an always-on status bonus only counts when that bonus really entered the formula (resolveSpellDamage)
            ...(damageFormula && usesSpellSlot && initialDamage
                ? getSpellPotencyModifiers(character, effectiveHeightenedLevel || baseRank, textHealing !== undefined ? { ...resolvedDamage, healing: textHealing } : resolvedDamage)
                : []),
            ...(bloodMagic ? [getElementalFuryModifier(character, castRank), ...getBloodMagicDamageModifiers(character, castRank)]
                .filter((m): m is NonNullable<typeof m> => !!m) : []),
            // (an attack added by a modification with no damage, Forceful Push / Animate Net, has no damage roll for the sneak attack dice)
            ...(hasAttackRoll && (!!damageFormula || spell.traits.includes('attack')) ? getMagicalTricksterSpellModifiers(character) : []),
            // Bloodrager (Blood Rage + Rising/Surging/Exultant Blood Magic): extra Rage damage on spell attacks, Drained as it was when casting
            ...(damageFormula ? getBloodRageSpellModifiers(character, spell, bloodragerCastDrained(spell.id)) : []),
            ]),
        ],
    };
    return { spellData, damageMaterial };
}

const endingWithTheWindow = <T extends object>(ticks: T[]): Array<T & { castBound: true }> => ticks.map(tick => ({ ...tick, castBound: true as const }));
