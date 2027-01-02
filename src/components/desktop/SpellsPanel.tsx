import { formatMessage } from '../../utils/formatMessage';
import { RichDescription } from '../common/RichDescription';
import { getDisplayedSpellDamage } from '../../utils/spellDisplayDamage';
import { getSpellPersistentRolls, persistentRollText } from '../../utils/spellFailurePersistent';
import React, { useState, useMemo, useCallback, useRef } from 'react';
import '../../styles/mobile-item-browsers.css';
import { useResetScrollOnChange } from '../../hooks/useResetScrollOnChange';
import { useLanguage, useLocalizedName, useLocalizedRawDescription } from '../../hooks/useLanguage';
import { useFormerNames } from '../../hooks/useFormerNames';
import { useBackToClose } from '../../hooks/useBackToClose';
import { showActionNotice } from '../../utils/actionNotice';
import { applyDedicationToFiveTempHp, getDedicationToFiveTempHp } from '../../utils/hellknightOrderBenefits';
import { hasRitualsTab } from '../../utils/sheetTabs';
import { hasItemSpellContent } from '../../utils/spellsTabVisibility';
import { localizeTrait } from '../../utils/traitLabel';
import { customTraitLabel } from '../../utils/customTerms';
import { archetypeCastingLabel } from '../../utils/archetypeSpellFlags';
import { localizeArchetypeName } from '../../utils/archetypeDedication';
import { localizeSpellRange, localizeSpellSave, localizeSpellDamage, applySpellcastingModifier, localizeRankBadge, localizeSpellDuration } from '../../utils/spellText';
import { applyBloodragerCast, getDrainedValue, isBloodragerRepertoireSpell } from '../../utils/bloodragerSpellFeatures';
import { BloodragerSpellBox } from './BloodragerSpellBox';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { Character, Proficiency, InnateSpell } from '../../types';
import { getSpellcastingStats } from '../../utils/spellStats';
import { proficiencyLevel } from '../../utils/proficiencyBonus';
import { getFocusSpellStats } from '../../utils/spellPanelStats';
import { formatResolvedSpellDamage, getSpellDamageRank, resolveSpellDamage } from '../../utils/spellRollModifiers';
import type { SpellCastSource } from '../../utils/spellVariantKey';
import { getSpells, LoadedSpell } from '../../data/pf2e-loader';
import { isSpellcasterClass } from '../../data/spellSlotProgression';
import { getClassIdByName, getClassNameById } from '../../data/classSpecializations';
import { applySecondaryClassViewUpdate, secondaryClassView } from '../../utils/secondaryClassView';
import { classes } from '../../data';
import { getEmptySpellCount, getOfferedSpells, getRankSpellLimit, getSpellBrowserState } from '../../utils/spellOffers';
import { mainSpellRepertoire } from '../../utils/mainSpellRepertoire';
import {
    buildSpellSlugIndex, resolveSpellSlug, getValidKnownSpellIds, getSpellsKnownLimits, getCantripsKnownLimit,
    getFocusSpellList, splitFocusSpells, getRitualList, getInnateSpellList, getItemSpellList,
    getArchetypeEntries, dirgeCantrips, setDirgeCantrip, repertoireView,
    type InnateSpellRow,
} from '../../utils/spellListData';
import { innateRowKey, spendInnateUse, usesOnSheet } from '../../utils/innateRows';
import { innateStatsMatchHeader } from '../../utils/innateSpellStats';
import type { InnateSummonLaunch } from '../../utils/summonRules';
import { spendCustomItemSpell, getCustomItemInnateSpells } from '../../utils/customItems';
import {
    getAutoHeightenRank,
    getHeightenedSpellData,
    getSignatureSpellBreakdown,
} from '../../utils/spellHeightening';
import { getSignatureSpellState } from '../../utils/signatureSpellRules';
import { hasEsotericPolymath, getEsotericPolymathAvailableSpells } from '../../utils/esotericPolymath';
import { hasDeepLore, getDeepLoreExtraSpells, getMaxSpellRank } from '../../utils/deepLore';
import { isPreparedCaster, canRepeatLastPreparation } from '../../utils/preparedSlots';
import { applySpellshapesOnCast, consumeArmedSpellshape, getCastSpellshape } from '../../utils/spellshapeBar';
import { applySpellshapeDamageType, spellshapeAddedTraits, spellshapeExtraNote } from '../../utils/spellshapeEffects';
import { renderShapedArea } from './spellshapeAreaCell';
import { EsotericPolymathModal } from './EsotericPolymathModal';
import { SpellRow, SpellRowHandlers } from './SpellRow';
import { getActiveSpellModification, getSpellSave, spellHasAttackRoll as spellHasAttackRollWithModification } from '../../utils/spellModifications';
import { renderSpellActionIcon } from './spellActionIcon';
import { Icon } from '../common/Icon';
import { SpellSlotIcons } from './SpellSlotIcons';
import { isHealingSpell, stripHealingUntyped } from '../../utils/spellHealingLabel';
import { getSpellTextRolls } from '../../utils/spellTextRolls';
import { spellTargetLabelParts } from '../../utils/rollLabel';
import { getSpellTextCell } from './spells/spellTextRollFormulas';
import { useStableHandlers } from '../../hooks/useStableHandlers';
import { DeepLoreModal } from './DeepLoreModal';
import { clearSpellDamageMaterial } from '../../utils/spellDamageMaterial';
import { RestrictedSlots } from './spells/RestrictedSlots';
import { FocusSpellsTab } from './spells/FocusSpellsTab';
import { InnateSpellsTab } from './spells/InnateSpellsTab';
import { buildSpellRollData } from './spells/buildSpellRollData';
import { PreparedSlotGroup, type PreparedSlotBrowserMode } from './spells/PreparedSlotGroup';
import { RitualsTab } from './spells/RitualsTab';
import { SpellBrowserModal } from './spells/SpellBrowserModal';
import { RepertoireSection } from './spells/RepertoireSection';
import { WizardSpellshapeBar, DruidSpellshapeBar, GenericSpellshapeBar, TerrainAttunementBar } from './spells/SpellshapeBars';
import { ArchetypeSpellEntry, DirgeControls } from './spells/ArchetypeSpellEntry';
import { abilityAbbrev, formatModifier } from './spells/spellFormat';
import {
    readRankChoices, writeRankChoices, defaultRankOpen, canMakeSignatureSpell, toggleSignatureSpellOf, addHeightenedVersionOf, fullDeepLoreRanks,
    removeHeightenedVersionOf, repeatPreparationOf, readVariantActions, writeVariantActions, withoutDedicationSpell, withoutRepertoireBase,
    type RankOpenChoices, type VariantActions,
} from '../../utils/spellsPanelState';

interface SpellsPanelProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /**
     * Dual Class: the panel draws only the class spells of the character it receives (the projection of the second class,
     * secondaryClassView.ts), without sub-tabs: focus, rituals, innate spells and the generic spellshape bar are the outer panel's.
     */
    classOnly?: boolean;
}

type SpellSubTab = 'class' | 'secondary' | 'focus' | 'rituals' | 'innate';


const EMPTY_SPELLCASTING: NonNullable<Character['spellcasting']> = {
    tradition: 'arcane',
    spellcastingType: 'prepared',
    keyAbility: 'int',
    proficiency: 'untrained',
    spellSlots: {},
    knownSpells: [],
};

export const SpellsPanel: React.FC<SpellsPanelProps> = React.memo(({
    character,
    onCharacterUpdate,
    classOnly = false,
}) => {
    const { t, language } = useLanguage();
    // Dual Class (Gamemastery Guide p. 192): the second spellcasting class has a sub-tab of its own, drawn by this same panel on the
    // projection of the character (second class as its class); its changes are split back between the two blocks
    const secondView = useMemo(() => (classOnly ? undefined : secondaryClassView(character)), [classOnly, character]);
    const handleSecondaryUpdate = useCallback(
        (updatedView: Character) => onCharacterUpdate(applySecondaryClassViewUpdate(character, updatedView)),
        [character, onCharacterUpdate],
    );
    // The notice lives only while the preparation (and level) it was made for is unchanged
    const [repeatNotice, setRepeatSkipped] = useState<{ names: string[]; slots: unknown; level: number } | null>(null);
    const repeatSkipped = repeatNotice && repeatNotice.slots === character.spellcasting?.preparedSlots && repeatNotice.level === character.level ? repeatNotice.names : null;
    const getName = useLocalizedName();
    const lrd = useLocalizedRawDescription();
    const { openDiceBoxWithSpell, rollDice } = useDiceRoller();

    // Check if character has class spellcasting
    const hasClassSpellcasting = useMemo(() => {
        if (character.spellcasting?.archetypeCasting) return true;
        return character.classId ? isSpellcasterClass(character.classId) : false;
    }, [character.classId, character.spellcasting?.archetypeCasting]);

    // Determines default tab: 'class' (if spellcaster) -> 'innate' (if has innate) -> 'focus' (if has focus)
    const getInitialTab = (): SpellSubTab => {
        if (hasClassSpellcasting || classOnly) return 'class';
        if (secondView) return 'secondary'; // Dual Class: a non-caster first class with a spellcasting second class
        if (character.spellcasting?.innateSpells && character.spellcasting.innateSpells.length > 0) return 'innate';
        if (character.spellcasting?.focusSpells && character.spellcasting.focusSpells.length > 0) return 'focus';
        // Bastoni, bacchette e pergamene stanno negli Innati (DIF-1): chi non incanta e ha solo quelli parte da lì, non dai Rituali vuoti
        if (hasItemSpellContent(character)) return 'innate';
        // Chi non incanta ma sa fare i riti (sul telefono la scheda Incantesimi gli serve solo per questo, FL-2) non parte da una scheda vuota
        return hasRitualsTab(character) ? 'rituals' : 'innate'; // Fallback
    };

    const [selectedSubTab, setActiveSubTab] = useState<SpellSubTab>(getInitialTab());
    // The second class's sub-tab disappears with it (Dual Class switched off, non-caster second class): back to the default tab, never empty
    const activeSubTab: SpellSubTab = selectedSubTab === 'secondary' && !secondView ? getInitialTab() : selectedSubTab;
    const [showBrowser, setShowBrowser] = useState(false);
    // Generic spellshape bar: the armed spellshape's long text, shortened or whole
    const [spellshapeTextOpen, setSpellshapeTextOpen] = useState(false);
    // The pills of the generic spellshape bar by feat slug: «Available again» disappears when used, so the focus moves to the pill of that spellshape (never to the body)
    const spellshapePillRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    // "Summon…" opened from an innate row: the row's own spell, rank and (feat-fixed) element
    const [innateSummon, setInnateSummon] = useState<InnateSummonLaunch | null>(null);
    // Which spell list the browser adds to: the class entry or the caster-archetype entry
    const [browserTarget, setBrowserTarget] = useState<'class' | 'archetype'>('class');
    // Which caster-dedication entry the browser adds to (archetypeSlug) when browserTarget is 'archetype'
    const [browserArchetypeSlug, setBrowserArchetypeSlug] = useState<string | null>(null);
    const [showEsotericPolymathModal, setShowEsotericPolymathModal] = useState(false);
    // Geomancer terrain attunement: rank of the spell that switches the effect on (Mountain / Plains resistance and temp HP = rank)
    const [attunementRank, setAttunementRank] = useState(1);
    const [showDeepLoreModal, setShowDeepLoreModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [rankFilter, setRankFilter] = useState<number | 'all'>('all');
    const [traditionFilter, setTraditionFilter] = useState<string>('mine');
    const [selectedSpell, setSelectedSpell] = useState<LoadedSpell | null>(null);
    const [viewingSpell, setViewingSpell] = useState<LoadedSpell | null>(null);  // For spell description modal
    useBackToClose(viewingSpell !== null, () => setViewingSpell(null));
    useBackToClose(showBrowser, () => closeBrowser());
    const [, setSelectedHeightenedLevel] = useState<number | null>(null);  // For heightening selection
    // Actions spent per spell (Force Barrage, Heal, Harm scale with the 1-3 action cast); UI-only state, remembered per character (on mobile the panel unmounts with the tab)
    const [variantState, setVariantState] = useState<{ id: string; map: VariantActions }>(() => ({ id: character.id, map: readVariantActions(character.id) }));
    const variantActions = useMemo(
        () => (variantState.id === character.id ? variantState.map : readVariantActions(character.id)),
        [variantState, character.id],
    );
    const setVariantActions = useCallback((update: React.SetStateAction<VariantActions>) => {
        setVariantState(s => {
            const base = s.id === character.id ? s.map : readVariantActions(character.id);
            const next = typeof update === 'function' ? update(base) : update;
            writeVariantActions(character.id, next);
            return { id: character.id, map: next };
        });
    }, [character.id]);
    // Rank group whose empty slot opened the browser (prepared casters can fill a slot with a lower-rank spell, heightened)
    const [browserSlotRank, setBrowserSlotRank] = useState<number | null>(null);
    // Prepared casters: index of the slot being filled, and whether the browser shows the full tradition list instead of the repertoire
    const [browserSlotIndex, setBrowserSlotIndex] = useState<number | null>(null);
    // Miraculous Possibility: the browser picks the spell cast from the designated slot (rank <= slot rank - 2)
    const [browserMiraculous, setBrowserMiraculous] = useState(false);
    // Wizard Split Slot / Spell Combination: the browser is filling the slot's second spell
    const [browserSlotAlt, setBrowserSlotAlt] = useState(false);
    const [showFullList, setShowFullList] = useState(false);
    const [repertoireOpen, setRepertoireOpen] = useState(false);
    // Ranghi aperti/chiusi scelti dall'utente (S11): ricaricati dallo storage quando cambia il personaggio
    // Dual Class: the second class's panel keeps its own choices (its rank 1 is not the first class's rank 1)
    const rankStoreId = classOnly ? `${character.id}#second-class` : character.id;
    const [rankChoices, setRankChoices] = useState<{ id: string; map: RankOpenChoices }>(() => ({ id: rankStoreId, map: readRankChoices(rankStoreId) }));
    // Letto (e interpretato) solo quando lo stato non e' del personaggio corrente (cambio personaggio), non al primo mount ne' a ogni render
    const storedRankChoices = useMemo(() => (rankChoices.id === rankStoreId ? null : readRankChoices(rankStoreId)), [rankStoreId, rankChoices.id]);
    // Bloodrager: Drained at the moment of the cast (the Blood Magic damage tiers read it before this cast's Drained 1)
    const bloodragerCastRef = useRef<{ spellId: string; drainedBefore: number } | null>(null);
    const spellDetailRef = useRef<HTMLDivElement | null>(null);
    useResetScrollOnChange(spellDetailRef, selectedSpell?.id);

    // Check if character has Esoteric Polymath feat
    // Bard feats (Esoteric Polymath, Deep Lore) work on the Bard's repertoire: with Dual Class their buttons sit only in the Bard's
    // panel (the second class's inner panel when the Bard is the second class), never in the other class's
    const isBardFeatPanel = useMemo(() => {
        const bardId = getClassIdByName('Bard');
        if (classOnly) return character.classId === bardId;
        return !secondView || secondView.classId !== bardId || character.classId === bardId;
    }, [classOnly, character.classId, secondView]);

    const hasEsotericPolymathFeat = useMemo(() => {
        return isBardFeatPanel && hasEsotericPolymath(character);
    }, [character, isBardFeatPanel]);

    // Check if character has Deep Lore feat
    const hasDeepLoreFeat = useMemo(() => {
        return isBardFeatPanel && hasDeepLore(character);
    }, [character, isBardFeatPanel]);

    // Get Esoteric Polymath daily preparation info
    const esotericPolymathInfo = useMemo(() => {
        if (!hasEsotericPolymathFeat) return null;
        const availableSpells = getEsotericPolymathAvailableSpells(character);
        const currentPrep = character.spellbook?.esotericPolymath?.dailyPreparation;
        const currentSpell = currentPrep
            ? availableSpells.find(s => s.spell.id === currentPrep)
            : null;
        return { availableSpells, currentSpell };
    }, [hasEsotericPolymathFeat, character]);

    // Get Deep Lore extra spells info
    const deepLoreInfo = useMemo(() => {
        if (!hasDeepLoreFeat) return null;
        const extraSpells = getDeepLoreExtraSpells(character);
        const maxRank = getMaxSpellRank(character);
        const selectedCount = Object.keys(extraSpells).length;
        return { extraSpells, maxRank, selectedCount };
    }, [hasDeepLoreFeat, character]);

    // Un distintivo per rango, più i 2 di Signature Spell Expansion (`signatureSpellRules`)
    const canMakeSignature = (spellId: string): boolean => canMakeSignatureSpell(character, spellId);
    const signatureState = useMemo(() => getSignatureSpellState(character), [character]);

    // Calculate signature spell breakdown (base + extra): gli stessi numeri del limite
    const signatureSpellBreakdown = useMemo(() => getSignatureSpellBreakdown(character), [character]);

    // Get known heightened levels for a specific spell
    const getKnownHeightenedLevels = (spellId: string): number[] => {
        const heightenedSpells = repertoire.spellcasting?.heightenedSpells || [];
        return heightenedSpells
            .filter(h => h.spellId === spellId)
            .map(h => h.heightenedLevel);
    };

    // Handle toggling signature spell status
    const handleToggleSignatureSpell = (spellId: string, event: React.MouseEvent | React.ChangeEvent<HTMLInputElement>) => {
        event.stopPropagation();
        // Toglie la firma, o la aggiunge se il limite lo permette
        const updatedCharacter = toggleSignatureSpellOf(character, spellId);
        if (updatedCharacter) onCharacterUpdate(updatedCharacter);
    };

    // Handle adding a heightened version of a spell
    const handleAddHeightenedVersion = (spellId: string, heightenedLevel: number) => {
        // Già presente: nessun cambiamento
        const updatedCharacter = addHeightenedVersionOf(character, spellId, heightenedLevel);
        if (!updatedCharacter) return;
        onCharacterUpdate(updatedCharacter);
        setSelectedHeightenedLevel(null);
    };

    // Handle removing a heightened version
    const handleRemoveHeightenedVersion = (spellId: string, heightenedLevel: number, event: React.MouseEvent) => {
        if (spellcasting.spellRanks?.[spellId] === heightenedLevel) return handleRemoveSpell(spellId, event);
        event.stopPropagation();
        onCharacterUpdate(removeHeightenedVersionOf(character, spellId, heightenedLevel));
    };

    // Load all spells from pf2e data
    const allSpells = useMemo(() => getSpells(), []);

    // Get class name for display
    const className = useMemo(() => {
        const raw = character.spellcasting?.archetypeCasting || getClassNameById(character.classId) || 'Spellcaster';
        const localizeClass = (n: string) => {
            const cls = classes.find(c => c.name.toLowerCase() === n.toLowerCase());
            // Class archetypes (Bloodrager -> Furiasangue) are named after their Dedication
            return cls ? getName(cls) : character.spellcasting?.archetypeCasting ? localizeArchetypeName(n.toLowerCase(), getName, language) : undefined;
        };
        return character.spellcasting?.archetypeCasting
            ? archetypeCastingLabel(raw, language, t('label.archetype') || 'Archetype', localizeClass)
            : localizeClass(raw) ?? raw;
    }, [character.classId, character.spellcasting?.archetypeCasting, getName, language, t]);
    // Dual Class: name of the second class's sub-tab (localized class name)
    const secondaryClassName = useMemo(() => {
        if (!secondView) return '';
        const cls = classes.find(c => c.id === secondView.classId);
        return cls ? getName(cls) : getClassNameById(secondView.classId) || '';
    }, [secondView, getName]);

    // What the browser is filling and the spells it offers (utils/spellOffers.ts)
    const browserQuery = useMemo(
        () => ({ character, activeSubTab, browserTarget, browserArchetypeSlug, browserSlotRank, browserSlotIndex, browserSlotAlt, browserMiraculous }),
        [character, activeSubTab, browserTarget, browserArchetypeSlug, browserSlotRank, browserSlotIndex, browserSlotAlt, browserMiraculous],
    );
    const browserState = useMemo(() => getSpellBrowserState(browserQuery), [browserQuery]);
    const { slotMode, altMode, bloodragerCantripMustAttack } = browserState;
    const findFormer = useFormerNames();
    const filteredSpells = useMemo(
        () => getOfferedSpells(allSpells, browserQuery, { rankFilter, traditionFilter, searchQuery, showFullList, findFormer }, browserState),
        [allSpells, browserQuery, browserState, rankFilter, traditionFilter, searchQuery, showFullList, findFormer],
    );

    // Browser list is capped for rendering performance only; the full count is shown to the user
    const BROWSER_RENDER_LIMIT = 300;
    const visibleSpells = useMemo(() => filteredSpells.slice(0, BROWSER_RENDER_LIMIT), [filteredSpells]);

    // Hooks below must run on every render; the non-caster early return lives after them.
    const spellcasting = character.spellcasting ?? EMPTY_SPELLCASTING;

    // Proficiency level helpers
    const getProficiencyLevel = (prof: Proficiency): number => {
        switch (prof) {
            case 'trained': return 1;
            case 'expert': return 2;
            case 'master': return 3;
            case 'legendary': return 4;
            default: return 0;
        }
    };

    // Spell attack and DC: one pure function (spellStats.ts) for every source (class, archetype entries, innate rows). It already
    // applies buffs (attack + spell-attack share one pool per type; spell-dc) and conditions (frightened, sickened, stupefied...)
    const { keyAbility: mainKeyAbility, keyMod, profBonus, spellAttack, spellDC, proficiency: mainProficiency } = getSpellcastingStats(character);
    const levelPart = profBonus ? proficiencyLevel(character.level || 1, character.variantRules?.proficiencyWithoutLevel) : 0;
    // the badges show the rank the numbers use (the one base statistic can be above the stored block: spellStats.ts)
    const profLevel = getProficiencyLevel(mainProficiency);
    // Damage buffs apply to every damage roll, so also to the initial damage of a spell (not pure healing, persistent, splash).
    // One function (resolveSpellDamage) computes the damage for the roll, the detail views and the rows: buffs + Unleash Psyche
    // share the status pool (the highest wins), and a "damage + healing" spell (Heal, Harm...) keeps its healing without the bonus.
    const spellDamageDisplay = (spell: LoadedSpell, damage: string | null | undefined, heightenedLevel?: number, healingNote = '', omitLabel?: 'healing' | 'damage'): string => {
        const rank = getSpellDamageRank(character, spell, heightenedLevel);
        const showFormula = (f: string) => stripHealingUntyped(spell, localizeSpellDamage(f, language));
        // (a spell with no `damage` in the data rolls what its text says: the cell says the same, not «—»)
        const textCell = damage ? undefined : getSpellTextCell(character, spell, rank, { show: showFormula, labels: { damage: t('spell.damage'), healing: t('spell.healingLabel') } });
        if (textCell) return textCell;
        return formatResolvedSpellDamage(
            resolveSpellDamage(character, spell, damage, rank),
            showFormula,
            // The detail names its field «Healing» or «Damage» already: that branch has no second label in the value
            omitLabel === 'damage' ? '' : (t('spell.damage') || 'Damage'),
            healingNote,
            omitLabel === 'healing' ? '' : (t('spell.healingLabel') || 'Healing'),
        );
    };

    // Filter known spells to only include actual spells (not feats/actions); logic in spellListData.ts (shared with the print data)
    const validKnownSpells = useMemo(
        () => getValidKnownSpellIds(character, allSpells),
        [spellcasting.knownSpells, allSpells, character], // eslint-disable-line react-hooks/exhaustive-deps
    );

    const fullRanks = useMemo(() => fullDeepLoreRanks(character), [character]);
    // Calculate spells known limits for spontaneous casters
    const spellsKnownLimits = useMemo(
        () => getSpellsKnownLimits(character, allSpells),
        [character, spellcasting.spellcastingType, spellcasting.archetypeCasting, spellcasting.spellSlots, spellcasting.knownSpells, allSpells], // eslint-disable-line react-hooks/exhaustive-deps
    ); // feats: Muse check; specialization: sorcerous gifts
    const repertoire = useMemo(() => repertoireView(character, validKnownSpells, spellsKnownLimits),
        [character, validKnownSpells, spellsKnownLimits]);

    // Calculate cantrips known limit
    const cantripsKnownLimit = useMemo(
        () => getCantripsKnownLimit(character),
        [character, spellcasting.archetypeCasting], // eslint-disable-line react-hooks/exhaustive-deps
    );

    // Helper to get full spell object from slug
    const spellSlugIndex = useMemo(() => buildSpellSlugIndex(allSpells), [allSpells]);

    const getSpellFromSlug = useCallback(
        // Fall back to the name slug ("thunderstrike"), since knownSpells can hold either form
        (slug: string): LoadedSpell | undefined => resolveSpellSlug(spellSlugIndex, slug),
        [spellSlugIndex],
    );

    // Group known spells by level
    const { byRank: knownSpellsByLevel, extraAtRank, placesAt, entries } = useMemo(
        () => mainSpellRepertoire(repertoire, validKnownSpells, getSpellFromSlug), [repertoire, validKnownSpells, getSpellFromSlug]);

    // Separate focus spells from regular spells
    const focusSpells = useMemo(
        () => getFocusSpellList(character, getSpellFromSlug),
        [character, getSpellFromSlug],
    );

    const focusSpellIdSet = useMemo(() => new Set(focusSpells.map(s => s.id)), [focusSpells]);
    // Modifier of the attribute used by a spell for its numbers: a focus spell reads its own source (not the header block)
    // and a spell opened from an innate or item row carries the one of its row (InnateSpellsTab)
    const keyModForSpell = (spell: { id: string }): number => (spell as { rowKeyMod?: number }).rowKeyMod
        ?? (focusSpellIdSet.has(spell.id) ? getFocusSpellStats(character, spell.id).keyMod : keyMod);

    // Focus cantrips vs focus spells
    // Note: Composition cantrips (like Courageous Anthem) have 'cantrip' and 'composition' traits
    // but not 'focus' trait. They should be treated as focus cantrips.
    const { cantrips: focusCantrips, spells: focusSpellsNonCantrip } = useMemo(() => splitFocusSpells(focusSpells), [focusSpells]);

    // Rituals
    const rituals = useMemo(
        () => getRitualList(character, getSpellFromSlug),
        [spellcasting.rituals, getSpellFromSlug], // eslint-disable-line react-hooks/exhaustive-deps
    );

    // Innate Spells
    const innateSpells = useMemo(
        () => getInnateSpellList(character, getSpellFromSlug),
        [character, getSpellFromSlug],
    );

    // Spells granted by invested items (shown in the Innate tab, also for characters without spellcasting)
    const itemSpellRows = useMemo(
        () => getItemSpellList(character, getSpellFromSlug, innateSpells),
        [character, getSpellFromSlug, innateSpells],
    );

    // Callbacks of the memoized spell rows (assigned below, once the handlers are defined)
    const spellRowHandlersRef = useRef<SpellRowHandlers | null>(null);
    const spellRowHandlers = useStableHandlers(spellRowHandlersRef);

    // Heightened copies of prepared spells, by base spell and slot rank, so the memoized rows get a stable object
    const heightenedDisplayCache = useRef(new WeakMap<LoadedSpell, Map<number, LoadedSpell>>());
    const getHeightenedDisplay = (base: LoadedSpell, level: number): LoadedSpell => {
        let byRank = heightenedDisplayCache.current.get(base);
        if (!byRank) {
            byRank = new Map();
            heightenedDisplayCache.current.set(base, byRank);
        }
        let display = byRank.get(level);
        if (!display) {
            display = { ...base, baseRank: base.rank, rank: level, heightenedLevel: level, ...getHeightenedSpellData(base, level) } as LoadedSpell;
            byRank.set(level, display);
        }
        return display;
    };

    // Copies of Heal / Harm with d10 dice (Healing / Harming Hands), cached so the memoized rows keep a stable object
    const fontHandsCache = useRef(new WeakMap<LoadedSpell, Map<string, LoadedSpell>>());
    const getFontHandsDisplay = (spell: LoadedSpell, damage: string | null): LoadedSpell => {
        let byDamage = fontHandsCache.current.get(spell);
        if (!byDamage) {
            byDamage = new Map();
            fontHandsCache.current.set(spell, byDamage);
        }
        const key = damage ?? '';
        let out = byDamage.get(key);
        if (!out) {
            out = { ...spell, damage } as LoadedSpell;
            byDamage.set(key, out);
        }
        return out;
    };

    // Check if character has spellcasting
    // (chi sa fare i riti senza incantare passa oltre: la scheda ha le sotto-schede e i Rituali, FL-2)
    if (!character.spellcasting && !hasRitualsTab(character)) {
        return (
            <div className="spells-panel pathbuilder-style">
                <div className="panel-header">
                    <h3>{t('tabs.spells') || 'Spells'}</h3>
                    <button className="header-btn" onClick={() => setShowBrowser(true)}>
                        <Icon name="spellbook" /> {t('actions.browseSpells') || 'Browse Spells'}
                    </button>
                </div>
                <div className="empty-state">
                    <div className="empty-state-icon"><Icon name="sparkles" /></div>
                    <p>{t('builder.noSpellcasting') || 'This character is not a spellcaster.'}</p>
                    <button className="add-btn" onClick={() => setShowBrowser(true)}>
                        <Icon name="spellbook" /> {t('actions.browseSpells') || 'Browse Spell Database'}
                    </button>
                </div>

                {/* Spell Browser Modal */}
                {showBrowser && renderSpellBrowser()}
            </div>
        );
    }

    // Handle consuming a spell slot when casting
    // Wizard Elemental Defense / Energy Ablation: armed spellshape applies to the spell actually cast (no-op otherwise)
    const cantripRank = getAutoHeightenRank(character.level);
    const handleConsumeSpellSlot = (spellRank: number, event: React.MouseEvent, spell?: LoadedSpell) => {
        event.stopPropagation();

        // Bloodrager: casting a spell from the repertoire makes you Drained 1 (or +1)
        const markBloodragerCast = (c: Character): Character => {
            if (!spell || !isBloodragerRepertoireSpell(c, spell.id)) return c;
            bloodragerCastRef.current = { spellId: spell.id, drainedBefore: getDrainedValue(c) };
            return applyBloodragerCast(c, spell);
        };

        // Cantrips don't use spell slots (the armed spellshape still applies, at the cantrip's automatic rank)
        if (spellRank === 0) {
            const afterShape = applySpellshapesOnCast(character, spell, cantripRank);
            const afterCast = markBloodragerCast(afterShape);
            if (afterCast !== character) onCharacterUpdate(afterCast);
            return;
        }

        const slotData = spellcasting.spellSlots[spellRank];
        if (!slotData || slotData.used >= slotData.max) return; // No slots available

        // Update spell slots
        const updatedSpellSlots = {
            ...spellcasting.spellSlots,
            [spellRank]: {
                ...slotData,
                used: slotData.used + 1
            }
        };

        const updatedCharacter = {
            ...character,
            spellcasting: {
                ...spellcasting,
                spellSlots: updatedSpellSlots
            }
        };

        onCharacterUpdate(markBloodragerCast(applySpellshapesOnCast(updatedCharacter, spell, spellRank)));
        // Slot spent: say how many are left in that rank (the pips alone change too quietly)
        const left = slotData.max - slotData.used - 1;
        const rank = String(spellRank);
        showActionNotice(left <= 0
            ? t('spells.slotsLeftNone').replace('{rank}', rank)
            : left === 1
                ? t('spells.slotsLeftOne').replace('{rank}', rank)
                : t('spells.slotsLeftMany').replace('{rank}', rank).replace('{count}', String(left)));
    };

    // Handle consuming a Focus Point when casting a focus spell
    const handleConsumeFocusPoint = (event: React.MouseEvent, spell?: LoadedSpell) => {
        event.stopPropagation();

        if (!spellcasting.focusPool || spellcasting.focusPool.current <= 0) return; // No focus points available

        // Update focus pool
        const updatedFocusPool = {
            ...spellcasting.focusPool,
            current: spellcasting.focusPool.current - 1,
        };

        const updatedCharacter = {
            ...character,
            spellcasting: {
                ...spellcasting,
                focusPool: updatedFocusPool,
            },
        };
        // Dedication to the Five: casting its domain spell gives temporary Hit Points
        const tempHp = spell ? getDedicationToFiveTempHp(updatedCharacter, spell.id) : 0;
        const withTempHp = spell ? applyDedicationToFiveTempHp(updatedCharacter, spell.id) : updatedCharacter;
        onCharacterUpdate(applySpellshapesOnCast(withTempHp, spell, spell?.fixedRank ?? cantripRank));
        if (withTempHp !== updatedCharacter) showActionNotice(t('spells.dedicationFiveTempHp').replace('{amount}', String(tempHp)));
    };

    // Handle consuming an innate spell use
    // (an item-granted cast returns the character after the cast: its row opens the dice window from it)
    const handleConsumeInnateSpellUse = (row: InnateSpellRow, event: React.MouseEvent): Character | undefined => {
        event.stopPropagation();
        const { spellId, itemGrantKey } = row;
        // Every cast consumes the armed generic spellshape (spellshapeBar.ts); the class bars keep their own rules for these casts
        if (itemGrantKey && !usesOnSheet(row)) {
            const afterItemCast = consumeArmedSpellshape(spendCustomItemSpell(character, itemGrantKey), getSpellFromSlug(spellId), 'item', getCustomItemInnateSpells(character).find(s => s.itemGrantKey === itemGrantKey)?.heightenedRank);
            onCharacterUpdate(afterItemCast);
            return afterItemCast;
        }

        // Access raw innate spells from spellcasting: the row of this source, not just the first one of this spell
        const rawInnateSpells = spellcasting.innateSpells || [];
        const rowKey = innateRowKey(row);
        const innateSpell = rawInnateSpells.find(is => usesOnSheet(is) && innateRowKey(is) === rowKey);

        if (!innateSpell) {
            return; // Spell not found
        }

        const spell = getSpellFromSlug(innateSpell.spellId);
        // The rank of this casting: the row's own one (picked at each casting when the source says so)
        const castRank = row.heightenedRank;

        // Cantrips (unlimited uses) don't consume uses
        // Also check for effectively infinite uses (>= 999)
        if ((!itemGrantKey && spell?.rank === 0) || innateSpell.maxUses >= 999) {
            // A casting that costs a Mythic Point spends it from the Hero Point counter, whose place Mythic Points take
            const points = character.heroPoints ?? 1;
            if (innateSpell.castCost && points <= 0) return;
            // No use is spent, but it is still a Cast a Spell: the armed spellshape is consumed
            const afterCast = consumeArmedSpellshape(innateSpell.castCost ? { ...character, heroPoints: points - 1 } : character, spell, 'innate', castRank);
            if (afterCast !== character) onCharacterUpdate(afterCast);
            return;
        }

        if (innateSpell.uses <= 0) {
            return; // No uses available
        }

        // Update innate spell uses (with the rows that share this one)
        const updatedCharacter = {
            ...character,
            spellcasting: {
                ...spellcasting,
                innateSpells: spendInnateUse(rawInnateSpells, rowKey),
            },
        };

        const afterCast = consumeArmedSpellshape(updatedCharacter, spell, 'innate', castRank);
        onCharacterUpdate(afterCast);
        return afterCast;
    };

    // Check if spell requires an attack roll (has 'attack' trait and no save), or the modification the character casts it with adds one (Spell Trickster: Forceful Push,
    // Animate Net), at the rank it is cast at
    const spellRequiresAttackRoll = (spell: LoadedSpell, castRank?: number): boolean => spellHasAttackRollWithModification(character, spell, castRank);

    // Spells worth a dice roll when cast from an item (damage or spell attack)
    // Also the rolls written only in the text (Vital Beacon and the other text heals, Chromatic Ray) and the persistent ones
    const spellNeedsRoll = (spell: LoadedSpell, castRank?: number): boolean => {
        const rank = getSpellDamageRank(character, spell, castRank);
        return !!spell.damage || spellRequiresAttackRoll(spell, castRank) || getSpellTextRolls(character, spell, rank).length > 0 || getSpellPersistentRolls(spell, rank).length > 0;
    };

    // Drained of the Bloodrager when the spell was just cast (consumed once); undefined = use the current value
    const bloodragerCastDrained = (spellId: string): number | undefined => {
        const cast = bloodragerCastRef.current;
        if (!cast || cast.spellId !== spellId) return undefined;
        bloodragerCastRef.current = null;
        return cast.drainedBefore;
    };

    // Handle opening the dicebox with spell data (without auto-rolling)
    // `character` here is the character the window is built from: a cast from an item row opens the window right after the cast, in the same handler, so the handler passes the character
    // AFTER the cast (`openDiceBoxForSpellAs`): the one in the component's closure still has the spellshape armed (or the chip just taken away), and the window would read it
    const openDiceBoxForSpellAs = (character: Character, spell: LoadedSpell, event: React.MouseEvent, heightenedLevel?: number, castSource: SpellCastSource = 'slot', innateEntry?: Pick<InnateSpell, 'tradition' | 'keyAbility' | 'mythicProficiency'>, variantSourceKey?: string, statsOverride?: { keyAbility?: typeof mainKeyAbility; keyMod: number; spellAttack: number; spellDC: number }) => {
        event.stopPropagation();
        // I dati della finestra si costruiscono in spells/buildSpellRollData.ts (stesse regole di prima; `spellRequiresAttackRoll` e `bloodragerCastDrained` restano del pannello)
        const { spellData, damageMaterial } = buildSpellRollData({
            character, spell, heightenedLevel, castSource, innateEntry, variantSourceKey, variantActions, focusSpellIdSet, statsOverride,
            mainStats: { keyAbility: statsOverride?.keyAbility ?? mainKeyAbility, keyMod, spellAttack, spellDC },
            language, t, getName, spellRequiresAttackRoll, bloodragerCastDrained,
        });
        openDiceBoxWithSpell(spellData);
        // Golden Dragon's Bounty works on "the next action you use": the metal pick is spent by this spell's roll
        if (damageMaterial) onCharacterUpdate(clearSpellDamageMaterial(character));
    };

    // The window of a spell as the rows open it: from the character as it is now
    const handleOpenDiceBoxForSpell = (spell: LoadedSpell, event: React.MouseEvent, heightenedLevel?: number, castSource: 'slot' | 'other' = 'slot', innateEntry?: Pick<InnateSpell, 'tradition' | 'keyAbility' | 'mythicProficiency'>, variantSourceKey?: string) =>
        openDiceBoxForSpellAs(character, spell, event, heightenedLevel, castSource, innateEntry, variantSourceKey);

    // Handle showing spell description
    const handleViewSpellDetails = (spell: LoadedSpell, event: React.SyntheticEvent) => {
        event.stopPropagation();
        setViewingSpell(spell);
    };

    // Spell slots display
    const slotLevels = Object.keys(spellcasting.spellSlots || {}).map(Number).sort((a, b) => a - b);

    // Ranghi comprimibili (S11): `key` distingue i gruppi (rango della classe «3», rango di un archetipo «a:<slug>:3»)
    const highestSlotRank = slotLevels.length > 0 ? slotLevels[slotLevels.length - 1] : 0;
    const rankMap = storedRankChoices ?? rankChoices.map;
    const isRankOpen = (key: string, rank: number, highest: number = highestSlotRank): boolean =>
        rankMap[key] ?? defaultRankOpen(rank, character.level || 1, highest);
    const toggleRank = (key: string, rank: number, highest: number = highestSlotRank) => {
        const next = { ...rankMap, [key]: !isRankOpen(key, rank, highest) };
        setRankChoices({ id: rankStoreId, map: next });
        writeRankChoices(rankStoreId, next);
    };
    // Titolo del gruppo come pulsante (aria-expanded): il contatore slot N/M resta nell'intestazione anche da compresso
    const renderRankToggle = (key: string, rank: number, title: string, highest: number = highestSlotRank) => {
        const open = isRankOpen(key, rank, highest);
        return (
            <h5>
                <button
                    type="button"
                    className="spell-rank-toggle"
                    aria-expanded={open}
                    aria-controls={open ? `spell-rank-rows-${key}` : undefined}
                    title={open ? t('spells.rankCollapse') : t('spells.rankExpand')}
                    data-testid={`rank-${key}`}
                    onClick={() => toggleRank(key, rank, highest)}
                >
                    <Icon name={open ? 'chevron-down' : 'chevron-right'} />
                    {title}
                </button>
            </h5>
        );
    };

    // Get ability abbreviation
    const getAbilityAbbrev = (ability: string): string => abilityAbbrev(ability, t);

    function closeBrowser() {
        setShowBrowser(false);
        setBrowserSlotRank(null);
        setBrowserSlotIndex(null);
        setBrowserMiraculous(false);
        setBrowserSlotAlt(false);
        setShowFullList(false);
    }

    /** "Repeat last preparation": reapplies the saved preparation, listing what could not be restored */
    function handleRepeatPreparation() {
        const { character: next, names } = repeatPreparationOf(character, getSpellFromSlug, language);
        setRepeatSkipped({ names, slots: next.spellcasting?.preparedSlots, level: next.level });
        onCharacterUpdate(next);
    }

    // Il browser degli incantesimi (spells/SpellBrowserModal): filtri e selezione restano qui (closeBrowser azzera solo slot, lista completa e visibilità, come prima)
    function renderSpellBrowser() {
        return (
            <SpellBrowserModal
                character={character}
                onCharacterUpdate={onCharacterUpdate}
                onClose={closeBrowser}
                addContext={{ activeSubTab, browserTarget, browserArchetypeSlug, slotMode, browserMiraculous, browserSlotRank, browserSlotIndex, browserSlotAlt, altMode }}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                rankFilter={rankFilter}
                onRankFilterChange={setRankFilter}
                traditionFilter={traditionFilter}
                onTraditionFilterChange={setTraditionFilter}
                showFullList={showFullList}
                onShowFullListChange={setShowFullList}
                bloodragerCantripMustAttack={bloodragerCantripMustAttack}
                filteredSpells={filteredSpells}
                visibleSpells={visibleSpells}
                renderLimit={BROWSER_RENDER_LIMIT}
                selectedSpell={selectedSpell}
                onSelectSpell={setSelectedSpell}
                spellDetailRef={spellDetailRef}
                keyMod={keyMod}
                spellDamageDisplay={spellDamageDisplay}
            />
        );
    }

    const dirge = dirgeCantrips(character);

    // Handle removing a learned spell
    const handleRemoveSpell = (spellId: string, event: React.MouseEvent) => {
        event.stopPropagation();

        const slot = dirge?.slots.findIndex(s => s?.id === spellId) ?? -1;
        const next = slot < 0 ? character : setDirgeCantrip(character, slot, null);
        const remaining = spellcasting.spellcastingType === 'spontaneous' && slot < 0
            ? withoutRepertoireBase(character, spellId)
            : spellcasting.archetypeCasting ? withoutDedicationSpell(spellcasting, spellId) : {
            knownSpells: spellcasting.knownSpells.filter(id => id !== spellId && (!dirge || getSpellFromSlug(id)?.id !== spellId)),
            ...(spellcasting.heightenedSpells && { heightenedSpells: spellcasting.heightenedSpells.filter(h => h.spellId !== spellId) }),
        };
        const updatedCharacter = {
            ...next,
            spellcasting: {
                ...next.spellcasting!,
                ...remaining,
            },
        };
        onCharacterUpdate(updatedCharacter);
    };

    // Rituale tolto dai conosciuti (FL-2): la lista tiene id o slug, si confronta con l'id dell'incantesimo risolto
    const handleRemoveRitual = (spellId: string) => {
        onCharacterUpdate({
            ...character,
            spellcasting: { ...spellcasting, rituals: (spellcasting.rituals || []).filter(id => id !== spellId && getSpellFromSlug(id)?.id !== spellId) },
        });
    };

    spellRowHandlersRef.current = {
        handleViewSpellDetails, handleOpenDiceBoxForSpell, handleConsumeFocusPoint, handleConsumeSpellSlot,
        handleRemoveHeightenedVersion, handleRemoveSpell, handleToggleSignatureSpell, handleAddHeightenedVersion,
        getKnownHeightenedLevels, onCharacterUpdate, setVariantActions, setBrowserSlotRank, setRankFilter, setShowBrowser,
    };

    // Render a spell row in Pathbuilder style (memoized SpellRow component)
    const renderSpellRow = (spell: LoadedSpell | null, isPlaceholder = false, key?: string, heightenedLevel?: number, slotRank?: number, prep?: { rank: number; index: number; expended: boolean }, restrictedIndex?: number) => (
        <SpellRow
            key={key}
            fullRanks={fullRanks}
            restrictedIndex={restrictedIndex}
            spell={spell}
            repertoireEntry={spell ? entries.get(spell.id) : undefined}
            isPlaceholder={isPlaceholder}
            heightenedLevel={heightenedLevel}
            slotRank={slotRank}
            prepRank={prep?.rank}
            prepIndex={prep?.index}
            prepExpended={prep?.expended}
            character={character}
            spellcasting={spellcasting}
            focusSpells={focusSpells}
            variantActions={variantActions}
            canMakeSignature={canMakeSignature}
            handlers={spellRowHandlers}
        />
    );

    // Render spell level group with fire icons for slots
    const renderSpellLevelGroup = (level: number, spells: LoadedSpell[], limit: number, extraSpells: LoadedSpell[] = [], places = spells.length) => {
        const slotData = spellcasting.spellSlots[level];
        const slotsAvailable = slotData ? slotData.max - slotData.used : 0;
        const slotsMax = slotData?.max || 0;

        // Calculate empty slots (placeholders) - based only on actual known spells
        const emptySlots = getEmptySpellCount(repertoire, level, limit, places);

        // Combine spells for display
        const displaySpells = [...spells, ...extraSpells];

        return (
            <div key={level} className="spell-level-group">
                <div className="spell-level-header">
                    {renderRankToggle(String(level), level, level === 0 ? (t('spells.cantrips') || 'Cantrips') : `${t('stats.spellRank') || 'Spell Rank'} ${level}`)}
                    <div className="slot-icons">
                        {level > 0 && <SpellSlotIcons max={slotsMax} isAvailable={i => i < slotsAvailable} />}
                        {level === 0 && <span className="cantrip-indicator">∞</span>}
                    </div>
                </div>
                {isRankOpen(String(level), level) && <div className="spell-rows" id={`spell-rank-rows-${level}`}>
                    <div key={`header-${level}`} className="spell-row-header">
                        <span className="spell-row-name">{t('spell.name') || 'Spell'}</span>
                        <span className="spell-row-actions">{t('spell.actions') || 'Actions'}</span>
                        <span className="spell-row-duration">{t('spell.duration') || 'Duration'}</span>
                        <span className="spell-row-range">{t('spell.range') || 'Range'}</span>
                        <span className="spell-row-damage">{t('spell.damage') || 'Damage'}</span>
                        <span className="spell-row-area">{t('spell.area') || 'Area'}</span>
                        <span className="spell-row-cast"></span>
                        <span></span>
                        {spellcasting.spellcastingType === 'spontaneous' && (
                            <>
                                <span key="signature" className="spell-row-signature" title={t('spell.signatureSpell') || 'Signature Spell'}><Icon name="star" label={t('spell.signatureSpell') || 'Signature Spell'} /></span>
                                <span key="heightened" className="spell-row-heightened" title={t('spell.heightenedVersions') || 'Heightened Versions'}>H</span>
                            </>
                        )}
                    </div>
                    {displaySpells.map(spell => {
                        // Check if this is a heightened spell (has baseRank property)
                        // Only set heightenedLevel if the spell is being displayed at a higher level than its base
                        const spellBaseRank = (spell as typeof spell & { baseRank?: number }).baseRank ?? spell.rank;
                        const heightenedLevel = spellBaseRank < level ? level : undefined;
                        const key = `${spell.id}-${level}${spell.spelldrinker ? '-spelldrinker' : ''}`;
                        return renderSpellRow(spell, false, key, heightenedLevel);
                    })}
                    {Array.from({ length: emptySlots }, (_, i) => renderSpellRow(null, true, `empty-${level}-${i}`, undefined, level))}
                </div>}
            </div>
        );
    };

    // Apre il browser degli incantesimi dalla riga di uno slot preparato (stato del browser nel pannello)
    const openBrowserFromSlot = (rank: number, index: number, mode: PreparedSlotBrowserMode) => {
        setBrowserTarget('class');
        setBrowserSlotRank(rank);
        setBrowserSlotIndex(index);
        setBrowserMiraculous(mode === 'miraculous');
        setBrowserSlotAlt(mode === 'alt');
        setRankFilter('all');
        setShowBrowser(true);
    };

    // Caster archetype entries (e.g. Wizard with Cleric Dedication; a second dedication goes to archetypeEntries)
    const archetypeEntries = getArchetypeEntries(spellcasting);
    // «+ Aggiungi incantesimo» di una voce d'archetipo: il browser e il suo stato stanno qui
    const handleAddArchetypeSpell = (archetypeSlug: string) => { setBrowserTarget('archetype'); setBrowserArchetypeSlug(archetypeSlug); setShowBrowser(true); };

    // Render Class spells tab
    const renderSpellStatsHeader = () => (
        <>
            {/* Spell Stats Header */}
            <div className="spell-stats-header">
                <div className="spell-dc-section">
                    <span className="stat-label">{t('stats.spellDC') || 'Spell DC'}</span>
                    <span className="stat-value large">{t('ui.dcShort')} {spellDC}</span>
                </div>
                <div className="spell-attack-section">
                    <span className="stat-label">{t('stats.spellAttack') || 'Spell Attack'}</span>
                    <span className="stat-value large">{formatModifier(spellAttack)}</span>
                </div>
                <div className="proficiency-section">
                    <div className="proficiency-badges">
                        {(['trained', 'expert', 'master', 'legendary'] as const).map((prof, idx) => (
                            <span
                                key={prof}
                                className={`prof-badge ${idx + 1 <= profLevel ? 'active' : ''}`}
                            >
                                {t('prof.short.' + prof)}
                            </span>
                        ))}
                    </div>
                    <div className="stat-breakdown">
                        <span>{getAbilityAbbrev(mainKeyAbility)} {formatModifier(keyMod)}</span>
                        <span className="separator">|</span>
                        <span>{t('ui.profShort')} {formatModifier(profBonus - levelPart)}</span>
                        <span className="separator">|</span>
                        <span>{t('ui.levelShort')} {formatModifier(levelPart)}</span>
                        <span className="separator">|</span>
                        <span>{t('ui.attackOther')} {formatModifier(spellAttack - keyMod - profBonus)}</span>
                    </div>
                </div>
            </div>
        </>
    );

    const renderClassSpellsTab = () => (
        <div className="spells-tab-content">
            {renderSpellStatsHeader()}
            <BloodragerSpellBox character={character} onCharacterUpdate={onCharacterUpdate} />

            {/* Incantesimi distintivi di troppo (schede salvate): sceglie il giocatore quali tenere, nulla si toglie da solo */}
            {spellcasting.spellcastingType === 'spontaneous' && signatureState.conflicts.map(conflict => (
                <p key={conflict.spellIds.join()} className="signature-conflict" data-testid="signature-conflict" role="alert">
                    <Icon name="warning" /> {formatMessage(t(conflict.ranks.length ? 'spell.signatureRankConflict' : 'spell.signatureTooMany'), {
                        ranks: conflict.ranks.join(', '),
                        names: conflict.spellIds.map(id => { const spell = getSpellFromSlug(id); return spell ? getName(spell) : id; }).join(', '),
                        keep: conflict.keep,
                    })}
                </p>
            ))}

            {/* Bonus Spells & Print buttons */}
            <div className="spell-actions-row">
                <button data-testid="learn-spell" className="spell-action-btn" onClick={() => { setBrowserTarget('class'); setShowBrowser(true); }}>
                    + {t('actions.addSpell') || 'Add Spell'}
                </button>
                {spellcasting.spellcastingType === 'spontaneous' && (signatureState.all ? (
                    <div className="signature-spells-badge">
                        <Icon name="star" /> {t('spell.signatureAll')}
                    </div>
                ) : (
                    <div className="signature-spells-badge" title={`${t('spell.signatureBase') || 'Base (1 per rank)'}: ${signatureSpellBreakdown.base}\n${t('spell.signatureExtra') || 'Extra (from class feat)'}: ${signatureSpellBreakdown.extra}`}>
                        <Icon name="star" /> {signatureState.active.length}/{signatureSpellBreakdown.total}
                        <span className="breakdown">
                            ({signatureSpellBreakdown.base} + {signatureSpellBreakdown.extra})
                        </span>
                    </div>
                ))}
                {hasEsotericPolymathFeat && (
                    <button
                        className="spell-action-btn esoteric-polymath-btn"
                        onClick={() => setShowEsotericPolymathModal(true)}
                    >
                        <Icon name="book" /> {t('esotericPolymath.dailyPreparation') || 'Daily Preparation'}
                        {esotericPolymathInfo?.currentSpell && (
                            <span className="current-prep-badge" style={{ marginLeft: '8px' }}>
                                {getName(esotericPolymathInfo.currentSpell.spell)}
                            </span>
                        )}
                    </button>
                )}
                {hasDeepLoreFeat && (
                    <button
                        className="spell-action-btn deep-lore-btn"
                        onClick={() => setShowDeepLoreModal(true)}
                    >
                        <Icon name="spellbook" /> {t('deepLore.title') || 'Deep Lore'}
                        {deepLoreInfo && (
                            <span className="current-prep-badge" style={{ marginLeft: '8px' }}>
                                {deepLoreInfo.selectedCount}/{deepLoreInfo.maxRank}
                            </span>
                        )}
                    </button>
                )}
                {canRepeatLastPreparation(character) && (
                    <button
                        className="spell-action-btn repeat-preparation-btn"
                        data-testid="repeat-preparation-btn"
                        onClick={handleRepeatPreparation}
                    >
                        <Icon name="spellbook" /> {t('spells.repeatPreparation')}
                    </button>
                )}
            </div>
            {repeatSkipped && repeatSkipped.length > 0 && (
                <p className="spell-description" role="status" data-testid="repeat-preparation-skipped">
                    {t('spells.repeatPreparationSkipped')} {repeatSkipped.join(', ')}
                </p>
            )}

            {/* Spell Level Groups */}
            <div className="spell-levels-container">
                {/* Cantrips */}
                {dirge ? <>
                    <DirgeControls character={character} dirge={dirge} onRemove={handleRemoveSpell} onCharacterUpdate={onCharacterUpdate} />
                    {renderSpellLevelGroup(0, dirge.prepared, dirge.prepared.length, dirge.automatic)}
                </> : renderSpellLevelGroup(0, knownSpellsByLevel[0] || [], cantripsKnownLimit)}

                {/* Ranked Spells */}
                {slotLevels.filter(l => l > 0).map(level => {
                    if (isPreparedCaster(character)) {
                        return (
                            <PreparedSlotGroup
                                key={level}
                                character={character}
                                onCharacterUpdate={onCharacterUpdate}
                                level={level}
                                onOpenBrowser={openBrowserFromSlot}
                                isRankOpen={isRankOpen}
                                renderRankToggle={renderRankToggle}
                                getSpellFromSlug={getSpellFromSlug}
                                getHeightenedDisplay={getHeightenedDisplay}
                                getFontHandsDisplay={getFontHandsDisplay}
                                renderSpellRow={renderSpellRow}
                            />
                        );
                    }
                    const limit = getRankSpellLimit(character, level, spellsKnownLimits);

                    return renderSpellLevelGroup(level, knownSpellsByLevel[level] || [], limit, extraAtRank(level), placesAt(level));
                })}
            </div>

            <RestrictedSlots
                character={character}
                onCharacterUpdate={onCharacterUpdate}
                getSpellFromSlug={getSpellFromSlug}
                getHeightenedDisplay={getHeightenedDisplay}
                getFontHandsDisplay={getFontHandsDisplay}
                renderSpellRow={(spell, key, heightenedLevel, restrictedIndex) => renderSpellRow(spell, false, key, heightenedLevel, undefined, undefined, restrictedIndex)}
            />
            <WizardSpellshapeBar character={character} onCharacterUpdate={onCharacterUpdate} />
            <DruidSpellshapeBar character={character} onCharacterUpdate={onCharacterUpdate} />
            <TerrainAttunementBar character={character} onCharacterUpdate={onCharacterUpdate} attunementRank={attunementRank} onAttunementRankChange={setAttunementRank} />
            <RepertoireSection
                character={character}
                onCharacterUpdate={onCharacterUpdate}
                open={repertoireOpen}
                onToggle={() => setRepertoireOpen(o => !o)}
                onAddSpell={() => { setBrowserTarget('class'); setShowBrowser(true); }}
                onViewDetails={handleViewSpellDetails}
                onRemoveSpell={handleRemoveSpell}
                getSpellFromSlug={getSpellFromSlug}
            />
            {archetypeEntries.map(entry => (
                <ArchetypeSpellEntry key={entry.archetypeSlug} character={character} onCharacterUpdate={onCharacterUpdate}
                    variantActions={variantActions} onVariantActionsChange={setVariantActions}
                    archetypeEntry={entry} onAddSpell={handleAddArchetypeSpell} isRankOpen={isRankOpen} renderRankToggle={renderRankToggle}
                    onOpenDiceBox={(spell, event, rank, stats) => {
                        const display = rank && rank > spell.rank ? getHeightenedDisplay(spell, rank) : spell;
                        openDiceBoxForSpellAs(character, display, event, rank, 'archetype', undefined, entry.archetypeSlug, stats);
                    }} />
            ))}
        </div>
    );


    // Render Innate Spells tab
    // Strip with the innate numbers: for class casters, and for characters whose spellcasting header is not the innate one (focus-only Monk / Champion: Wisdom there)
    const showInnateStrip = innateSpells.length > 0 && (hasClassSpellcasting || !innateStatsMatchHeader(character, innateSpells));

    // Dual Class: the inner panel of the second class (`classOnly`) draws only its class spells and its own modals (browser, details)
    return (
        <div className="spells-panel pathbuilder-style" {...(classOnly ? { 'data-testid': 'secondary-class-spells' } : {})}>
            {/* Sub-tabs Navigation */}
            {!classOnly && <div className="spell-subtabs">
                {hasClassSpellcasting && (
                    <button
                        className={`subtab-btn ${activeSubTab === 'class' ? 'active' : ''}`}
                        onClick={() => setActiveSubTab('class')}
                    >
                        {className}
                    </button>
                )}
                {secondView && (
                    <button
                        className={`subtab-btn ${activeSubTab === 'secondary' ? 'active' : ''}`}
                        onClick={() => setActiveSubTab('secondary')}
                        data-testid="secondary-class-subtab"
                    >
                        {secondaryClassName}
                    </button>
                )}
                <button
                    className={`subtab-btn ${activeSubTab === 'focus' ? 'active' : ''}`}
                    onClick={() => setActiveSubTab('focus')}
                >
                    {t('tabs.focusSpells') || 'Focus Spells'}
                </button>
                <button
                    className={`subtab-btn ${activeSubTab === 'rituals' ? 'active' : ''}`}
                    onClick={() => setActiveSubTab('rituals')}
                >
                    {t('tabs.rituals') || 'Rituals'}
                </button>
                <button
                    className={`subtab-btn ${activeSubTab === 'innate' ? 'active' : ''}`}
                    onClick={() => setActiveSubTab('innate')}
                >
                    {t('tabs.innateSpells') || 'Innate Spells'}
                </button>
            </div>}

            {/* Generic «Plasmaggio» bar: above every tab (a spellshape applies to a Cast from the repertoire, the focus pool, an innate spell or an item alike) */}
            {!classOnly && <GenericSpellshapeBar character={character} onCharacterUpdate={onCharacterUpdate} textOpen={spellshapeTextOpen} onToggleText={() => setSpellshapeTextOpen(open => !open)} pillRefs={spellshapePillRefs} />}

            {/* Tab Content */}
            {(activeSubTab === 'class' || classOnly) && hasClassSpellcasting && renderClassSpellsTab()}
            {activeSubTab === 'secondary' && secondView && (
                <SpellsPanel character={secondView} onCharacterUpdate={handleSecondaryUpdate} classOnly />
            )}
            {!classOnly && activeSubTab === 'focus' && <FocusSpellsTab character={character} focusSpells={focusSpells} focusCantrips={focusCantrips} focusSpellsNonCantrip={focusSpellsNonCantrip} renderSpellRow={spell => renderSpellRow(spell)} />}
            {!classOnly && activeSubTab === 'rituals' && <RitualsTab rituals={rituals} onAddRitual={() => setShowBrowser(true)} onRemoveRitual={handleRemoveRitual}
                renderDamage={spell => {
                    // Phantasmal Custodians: the hostile minion's fist does not get the caster's spell bonuses.
                    const [roll] = getSpellTextRolls(character, spell, spell.rank);
                    if (!roll?.targetKey) return null;
                    const condition = t(roll.targetKey);
                    const labelParts = [{ en: spell.name, it: spell.nameIt || spell.name }, ...spellTargetLabelParts(roll.targetKey)];
                    return <button className="spell-action-btn" onClick={() => rollDice(roll.damage, `${getName(spell)} · ${condition}`, { labelParts })}>
                        <Icon name="dice-d20" /> {condition} · {stripHealingUntyped(spell, localizeSpellDamage(roll.damage, language))}
                    </button>;
                }}
            />}
            {!classOnly && activeSubTab === 'innate' && (
                <InnateSpellsTab
                    character={character}
                    onCharacterUpdate={onCharacterUpdate}
                    innateSpells={innateSpells}
                    itemSpellRows={itemSpellRows}
                    hasClassSpellcasting={hasClassSpellcasting}
                    showInnateStrip={showInnateStrip}
                    renderStatsHeader={renderSpellStatsHeader}
                    keyMod={keyMod}
                    variantActions={variantActions}
                    onVariantActionsChange={setVariantActions}
                    getHeightenedDisplay={getHeightenedDisplay}
                    spellDamageDisplay={spellDamageDisplay}
                    spellNeedsRoll={spellNeedsRoll}
                    onViewSpellDetails={handleViewSpellDetails}
                    onOpenDiceBox={handleOpenDiceBoxForSpell}
                    onConsumeInnateUse={handleConsumeInnateSpellUse}
                    openDiceBoxForSpellAs={openDiceBoxForSpellAs}
                    innateSummon={innateSummon}
                    onInnateSummonChange={setInnateSummon}
                />
            )}

            {/* Spell Browser Modal */}
            {showBrowser && renderSpellBrowser()}

            {/* Esoteric Polymath Modal */}
            {hasEsotericPolymathFeat && (
                <EsotericPolymathModal
                    isOpen={showEsotericPolymathModal}
                    onClose={() => setShowEsotericPolymathModal(false)}
                    character={character}
                    onCharacterUpdate={onCharacterUpdate}
                />
            )}

            {/* Deep Lore Modal */}
            {hasDeepLoreFeat && (
                <DeepLoreModal
                    isOpen={showDeepLoreModal}
                    onClose={() => setShowDeepLoreModal(false)}
                    character={character}
                    onCharacterUpdate={onCharacterUpdate}
                />
            )}

            {/* Spell Details Modal */}
            {viewingSpell && (
                <div className="modal-overlay" onClick={() => setViewingSpell(null)}>
                    <div className="spell-detail-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{getName(viewingSpell)}</h3>
                            <button className="modal-close" onClick={() => setViewingSpell(null)} aria-label={t('ui.close')}><Icon name="close" /></button>
                        </div>
                        <div className="spell-detail-content">
                            <div className="spell-detail-header-row">
                                <div className="spell-detail-title-section">
                                    <div className="spell-badges">
                                        <span className="spell-rank-badge">
                                            {localizeRankBadge(viewingSpell.rank, language)}
                                        </span>
                                        {viewingSpell.traditions.map(trad => (
                                            <span key={trad} className={`tradition-tag ${trad}`}>{t('traditions.' + trad)}</span>
                                        ))}
                                    </div>
                                </div>

                                {(() => {
                                    // Lot 4: the traits the spellshape the spell was last cast with gave it, marked with «+» and the spellshape in the title
                                    // (the detail does not know which row opened it: origin `any`; the class spell is assumed)
                                    const added = spellshapeAddedTraits(character, viewingSpell, { origin: 'any', classSpell: true });
                                    const cast = getCastSpellshape(character);
                                    const shapeName = cast ? (language === 'it' ? cast.nameIt : cast.name) : '';
                                    return viewingSpell.traits.length + added.length > 0 && (
                                        <div className="spell-detail-traits">
                                            {viewingSpell.traits.map(trait => (
                                                <span key={trait} className="trait-tag">{customTraitLabel(trait, language, t, viewingSpell.id)}</span>
                                            ))}
                                            {added.map(trait => (
                                                <span key={`+${trait}`} className="trait-tag" data-testid="spellshape-added-trait" title={shapeName}>+{localizeTrait(trait, language, t)}</span>
                                            ))}
                                        </div>
                                    );
                                })()}
                                {(() => {
                                    // The note of the item that casts it, when the detail was opened from its row (InnateSpellsTab)
                                    const { itemNote } = viewingSpell as { itemNote?: { source: string; text: string } };
                                    return itemNote && (
                                        <p className="spell-detail-shape-note" data-testid="spell-detail-item-note">
                                            <strong>{itemNote.source}:</strong> {itemNote.text}
                                        </p>
                                    );
                                })()}
                                {(() => {
                                    // Lot 4: the number a spellshape adds only in its text (Burning Spell, Reverberating Spell), at the rank the detail shows the spell at
                                    const number = spellshapeExtraNote(character, viewingSpell, getSpellDamageRank(character, viewingSpell, viewingSpell.heightenedLevel), { origin: 'any' });
                                    const cast = getCastSpellshape(character);
                                    if (!number || !cast) return null;
                                    return (
                                        <p className="spell-detail-shape-note" data-testid="spellshape-extra-note">
                                            <strong>{language === 'it' ? cast.nameIt : cast.name}:</strong> +{stripHealingUntyped(viewingSpell, localizeSpellDamage(number, language))}
                                        </p>
                                    );
                                })()}
                            </div>

                            <div className="spell-detail-stats-grid">
                                <div className="detail-stat-box">
                                    <span className="stat-label">{t('spell.cast') || 'Cast'}</span>
                                    <div className="stat-value-row">
                                        {renderSpellActionIcon(viewingSpell.castTime, language)}
                                    </div>
                                </div>

                                {viewingSpell.range && (
                                    <div className="detail-stat-box">
                                        <span className="stat-label">{t('spell.range') || 'Range'}</span>
                                        <span className="stat-value">{localizeSpellRange(viewingSpell.range, language)}</span>
                                    </div>
                                )}

                                {viewingSpell.area && (
                                    <div className="detail-stat-box">
                                        <span className="stat-label">{t('spell.area') || 'Area'}</span>
                                        <span className="stat-value">{renderShapedArea(character, viewingSpell, language, t, 'any', undefined, (viewingSpell as { wideningWand?: string }).wideningWand)}</span>
                                    </div>
                                )}

                                {viewingSpell.duration && (
                                    <div className="detail-stat-box">
                                        <span className="stat-label">{t('spell.duration') || 'Duration'}</span>
                                        <span className="stat-value">{localizeSpellDuration(viewingSpell.duration, language)}</span>
                                    </div>
                                )}

                                {(() => {
                                    // A modification that attacks instead (Toppling Tentacles) leaves no save to the target
                                    const save = getSpellSave(character, viewingSpell, getSpellDamageRank(character, viewingSpell, viewingSpell.heightenedLevel));
                                    return save && (
                                        <div className="detail-stat-box">
                                            <span className="stat-label">{t('spell.save') || 'Save'}</span>
                                            <span className="stat-value">{localizeSpellSave(save, language)}</span>
                                        </div>
                                    );
                                })()}

                                {viewingSpell.damage && (
                                    <div className="detail-stat-box full-width">
                                        <span className="stat-label">{isHealingSpell(viewingSpell) ? (t('spell.healingLabel') || 'Healing') : (t('spell.damage') || 'Damage')}</span>
                                        <span className="stat-value damage-text">{spellDamageDisplay(viewingSpell, applySpellshapeDamageType(character, viewingSpell, applySpellcastingModifier(getDisplayedSpellDamage(viewingSpell, character.level || 1), keyModForSpell(viewingSpell)), { classSpell: true, origin: 'any' }), undefined, '', isHealingSpell(viewingSpell) ? 'healing' : 'damage')}</span>
                                    </div>
                                )}
                                {getSpellPersistentRolls(viewingSpell, getSpellDamageRank(character, viewingSpell, viewingSpell.heightenedLevel), character).map((p, i) => (
                                    <div className="detail-stat-box full-width" data-testid="spell-failure-persistent" key={`${p.on}-${i}`}>
                                        <span className="stat-label">{t('spell.persistentDamage')}</span>
                                        <span className="stat-value damage-text">{persistentRollText(viewingSpell, p, language, t)}</span>
                                    </div>
                                ))}
                            </div>

                            {(() => {
                                // Spell Trickster: the modification the player casts this spell with, and the text of its feat
                                // (at the rank the detail shows the spell at: a modification under its minimum rank reads «Normal» here too, as in the row)
                                const mod = getActiveSpellModification(character, viewingSpell, getSpellDamageRank(character, viewingSpell, viewingSpell.heightenedLevel));
                                // Toppling Tentacles replaces all of Slither's effects, including the save and poison.
                                const original = mod?.feat === 'toppling-tentacles' && mod.spell === 'slither' ? null : (
                                    <RichDescription className="spell-description" html={lrd(viewingSpell)} language={language} characterLevel={character.level} itemRank={getSpellDamageRank(character, viewingSpell, viewingSpell.heightenedLevel)} targetRolls={Boolean(viewingSpell.save)} />
                                );
                                if (!mod) return original;
                                return <>
                                    <div className="spell-modification-detail" data-testid="spell-modification-detail">
                                        <strong>{t('spells.modification.detailTitle')}: {language === 'it' ? mod.nameIt : mod.name}</strong>
                                        {mod.addsTrait && <p data-testid="spell-modification-detail-trait">{t('spells.modification.addedTrait').replace('{trait}', t(`deity.sanct.${mod.addsTrait}`))}</p>}
                                        <p>{language === 'it' ? mod.descriptionIt : mod.description}</p>
                                    </div>
                                    {original}
                                </>;
                            })()}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});

export default SpellsPanel;

