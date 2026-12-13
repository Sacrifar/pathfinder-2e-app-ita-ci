/**
 * Inventor Class Management Modal
 * Provides UI for managing innovation, overdrive, and Inventor-specific features
 */

import { Icon } from '../common/Icon';
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { DamageFormula, DamageTypeIcon } from '../common/DamageFormula';
import { PetAttackRolls } from '../common/PetAttackRolls';
import { runeDamageTypeLabel } from '../../utils/runeLabels';
import { formatDistance } from '../../utils/formatDistance';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import '../../styles/inventor-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getInventorModificationOptions, modSlug, type InventorModificationOption } from '../../data/classFeatures';
import { featIdMatches } from '../../utils/featIdMatch';
import { hasBoostModulation, hasFullAutomation } from '../../utils/inventorSimpleFeats';
import { getFeatDisplayName } from '../../utils/featDisplayName';
import { localizeTrait, traitNameIt } from '../../utils/traitLabel';
import { getInventorActionDamage } from '../../utils/inventorActionDamage';
import { LIGHT_MORTAR_MODIFICATIONS, getLightMortarStats, isLightMortarInnovation } from '../../utils/inventorLightMortar';
import {
    getUnstableFlatDC, getUnstableFailureDamage, isInnovationMalfunctioning, setInnovationMalfunctioning,
} from '../../utils/inventorUnstable';
import { getInnovationSuit } from '../../utils/classFeatureChoices';
import { getClassFeatureNameIt } from '../../data/classFeatureNamesIt';
import {
    getInventorInnovation,
    getOverdriveTier,
    getOverdriveDamageText,
    canUseOverdrive,
    hasBreakthroughInnovation,
    hasRevolutionaryInnovation,
    getExplodeDamage,
    getExplodeArea,
    INVENTOR_INNOVATIONS,
    InventorInnovation,
} from '../../utils/inventorInnovation';
import {
    getInventorFeats,
    hasDistractingExplosion,
} from '../../utils/inventorSimpleFeats';
import {
    COMPLEX_SIMPLICITY_TRAITS,
    DEADLY_STRIKE_TRAITS,
    OFFENSIVE_BOOST_TYPES,
    getActiveWeaponModifications,
    getInnovationWeaponItem,
    getInnovationWeaponOptions,
    isWeaponInnovation,
    getSelectableBoostTypes,
    getBoostedMeleeStrikeEntries,
    getArmorBoostWeaponEntry,
    getArmorBoostWeaponOptions,
    type InventorWeaponChoices,
} from '../../utils/inventorWeapon';
import { generateInstanceId, itemKey } from '../../utils/equipmentInstance';
import { getRecomposedItemName } from '../../utils/inventoryData';
import { calculateConstructStats, constructRollDamage, getConstructCondition, type InventorConstructState } from '../../utils/inventorConstruct';

// The construct's names in Italian (senses, stage, attacks): shared with the printed sheet
import { CONSTRUCT_ATTACK_IT, CONSTRUCT_COMPANION_NAME, CONSTRUCT_SENSE_IT, CONSTRUCT_STAGE_IT, constructImmunityTexts, constructSkillName, ownConstructResistances } from '../../utils/inventorConstructLabels';
import { InventorConstructOptions } from './InventorConstructOptions';
import { MinionEffects } from './MinionEffects';
import { getConstructNature, getMinionNumbers } from '../../utils/minionModifiers';
import { constructView } from '../../utils/minionView';
import { defenseText, mergeDefenses, noDefenses, type MinionDefense } from '../../utils/minionDefenses';
import { PersistentStrikeButtons } from '../common/PersistentStrikeButtons';
import { parsePetDamage } from '../../utils/petDamageRoll';

interface InventorModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /** Tab shown on open (default: overview) */
    initialTab?: ModalTab;
}

type ModalTab = 'overview' | 'innovation' | 'overdrive' | 'feats';

export const InventorModal: React.FC<InventorModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
    initialTab = 'overview',
}) => {
    const { language, t } = useLanguage();
    const [activeTab, setActiveTab] = useState<ModalTab>(initialTab);

    // Get innovation info
    const innovation = useMemo(() => getInventorInnovation(character), [character]);
    const allInnovations = useMemo(() => {
        return (Object.keys(INVENTOR_INNOVATIONS) as InventorInnovation[]).map(key => INVENTOR_INNOVATIONS[key]);
    }, []);

    // Get overdrive info
    const overdriveTier = useMemo(() => getOverdriveTier(character), [character]);
    const overdriveDamage = useMemo(() => getOverdriveDamageText(character, language), [character, language]);
    const canUse = useMemo(() => canUseOverdrive(character), [character]);
    const hasBreakthrough = useMemo(() => hasBreakthroughInnovation(character), [character]);
    const hasRevolutionary = useMemo(() => hasRevolutionaryInnovation(character), [character]);

    // Get explode info
    const explodeDamage = useMemo(() => getExplodeDamage(character), [character]);
    const explodeArea = useMemo(() => getExplodeArea(character, language), [character, language]);

    // Get feat info
    const inventorFeats = useMemo(() => getInventorFeats(character), [character]);
    const featCount = inventorFeats.length;
    // Talenti con effetto: attivi (Archetipo Gratuito spento: quelli in slot d'archetipo non contano) e presi fino al livello attuale
    const activeFeats = useMemo(() => getEffectiveFeats(character), [character]);

    const modKind = innovation?.id;
    const modSlots = [
        { level: 1, label: language === 'it' ? 'Modifica iniziale' : 'Initial modification' },
        { level: 7, label: language === 'it' ? 'Innovazione Radicale (liv. 7)' : 'Breakthrough Innovation (level 7)' },
        { level: 15, label: language === 'it' ? 'Innovazione Rivoluzionaria (liv. 15)' : 'Revolutionary Innovation (level 15)' },
        // Manifold Modifications (level 8 feat): one more initial modification
        ...(activeFeats.some(f => featIdMatches(f.featId, 'manifold-modifications'))
            ? [{ level: 8, label: language === 'it' ? 'Modifica iniziale aggiuntiva (Modifiche Multiple)' : 'Extra initial modification (Manifold Modifications)' }]
            : []),
    ];
    const modOptions = useMemo(() => {
        if (!modKind) return [];
        if (modKind === 'light-mortar') return LIGHT_MORTAR_MODIFICATIONS.map((m): InventorModificationOption => ({ name: m.name, level: m.level, suit: null }));
        return getInventorModificationOptions(modKind, 15);
    }, [modKind]);
    const innovationSuit = useMemo(() => getInnovationSuit(character), [character]);
    const actionDamage = useMemo(() => getInventorActionDamage(character), [character]);
    const lightMortar = isLightMortarInnovation(character);
    const mortarStats = useMemo(() => (lightMortar ? getLightMortarStats(character) : undefined), [lightMortar, character]);
    const hasMunitionsMaster = activeFeats.some(f => featIdMatches(f.featId, 'WPGT9wBqwOFlvKbV'));
    const modName = (name: string) => (language === 'it' ? LIGHT_MORTAR_MODIFICATIONS.find(m => m.name === name)?.nameIt ?? getClassFeatureNameIt(name) : undefined) || name;

    const handleModificationChange = (slotLevel: number, name: string) => {
        const others = (character.inventorModifications || []).filter(m => m.level !== slotLevel);
        const next = name ? [...others, { name, level: slotLevel }] : others;
        onCharacterUpdate(recalculateCharacter({ ...character, inventorModifications: next }));
    };

    const weaponInnovation = isWeaponInnovation(character);
    const activeWeaponMods = useMemo(() => getActiveWeaponModifications(character), [character]);
    const innovationWeaponItem = getInnovationWeaponItem(character);
    const weaponOptions = useMemo(() => (weaponInnovation ? getInnovationWeaponOptions(character) : []), [weaponInnovation, character]);
    const weaponChoices: InventorWeaponChoices = character.inventorWeaponChoices || {};

    const handleInnovationWeaponChange = (weaponId: string) => {
        const rest = (character.equipment || []).filter(e => e.innovation !== 'weapon');
        const weapon = weaponOptions.find(w => w.id === weaponId);
        const equipment = weapon
            ? [...rest, {
                id: weapon.id, instanceId: generateInstanceId(), name: weapon.name, bulk: weapon.bulk,
                invested: false, worn: false, wielded: { hands: (weapon.hands >= 2 ? 2 : 1) as 1 | 2 },
                innovation: 'weapon' as const,
            }]
            : rest;
        onCharacterUpdate(recalculateCharacter({ ...character, equipment }));
    };
    const handleWeaponChoice = (patch: Partial<InventorWeaponChoices>) => {
        onCharacterUpdate(recalculateCharacter({ ...character, inventorWeaponChoices: { ...weaponChoices, ...patch } }));
    };
    const traitLabel = (slug: string) => localizeTrait(slug, language, t);
    const constructStats = useMemo(() => calculateConstructStats(character), [character]);
    const constructCondition = constructStats ? getConstructCondition(character.inventorConstruct, constructStats.hp) : 'ok';
    // The construct is a minion: effects, conditions and the inventor's auras change the numbers shown
    const constructNature = constructStats ? getConstructNature(character, constructStats) : undefined;
    const constructNumbers = constructNature ? getMinionNumbers(character, 'construct', constructNature) : undefined;
    const shownConstruct = constructStats && constructNumbers ? constructView(constructStats, constructNumbers) : constructStats;
    // Resistances, weaknesses and immunities the effects give it, joined to its own: for the same type the highest
    const constructDefenses = (): string[] => {
        const gained = constructNumbers?.defenses ?? noDefenses();
        const text = (label: string) => (d: MinionDefense) => `${label} ${defenseText(d, t, language)}`;
        const immunities = constructImmunityTexts(constructStats?.immunities ?? [], gained.immunities, t, language);
        return [
            ...mergeDefenses(ownConstructResistances(constructStats?.resistances ?? [], t), gained.resistances, text(t('buff.resistanceLabel'))),
            ...mergeDefenses([], gained.weaknesses, text(t('defense.weakness'))),
            ...(immunities.length ? [`${t('defense.immunityTo')} ${immunities.join(', ')}`] : []),
        ];
    };
    const handleConstructChange = (patch: Partial<InventorConstructState>) => {
        onCharacterUpdate(recalculateCharacter({ ...character, inventorConstruct: { ...(character.inventorConstruct || {}), ...patch } }));
    };
    const sgn = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Inventore' : 'Inventor Management'}
            subtitle={
                activeTab === 'overview'
                    ? (innovation
                        ? (language === 'it' ? innovation.nameIt : undefined) || innovation.name
                        : language === 'it' ? 'Seleziona Innovazione' : 'Select Innovation')
                    : activeTab === 'innovation'
                        ? language === 'it' ? 'Innovazione & Modifiche' : 'Innovation & Modifications'
                        : activeTab === 'overdrive'
                            ? language === 'it' ? 'Stato Sovraccarico' : 'Overdrive State'
                            : `${language === 'it' ? 'Talenti Inventore' : 'Inventor Feats'} (${featCount})`
            }
            actions={
                <div className="modal-actions">
                    <button className="btn-primary" onClick={onClose}>
                        {language === 'it' ? 'Chiudi' : 'Close'}
                    </button>
                </div>
            }
        >
            <div className="inventor-modal-content">
                {/* Tab Navigation */}
                <div className="inventor-tabs">
                    <button
                        className={`inventor-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="overview" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`inventor-tab ${activeTab === 'innovation' ? 'active' : ''}`}
                        onClick={() => setActiveTab('innovation')}
                    >
                        <Icon name="configuration" /> {language === 'it' ? 'Innovazione' : 'Innovation'}
                        {innovation && <span className="badge">({(language === 'it' ? innovation.nameIt : undefined) || innovation.name})</span>}
                    </button>
                    <button
                        className={`inventor-tab ${activeTab === 'overdrive' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overdrive')}
                    >
                        <Icon name="overdrive" /> {language === 'it' ? 'Sovraccarico' : 'Overdrive'}
                        {canUse && <span className="badge active"><Icon name="check" /></span>}
                    </button>
                    <button
                        className={`inventor-tab ${activeTab === 'feats' ? 'active' : ''}`}
                        onClick={() => setActiveTab('feats')}
                    >
                        <Icon name="feats" /> {language === 'it' ? 'Talenti' : 'Feats'}
                        <span className="badge">({featCount})</span>
                    </button>
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="class-info">
                        <h2 className="section-title">
                            {language === 'it' ? 'Inventore' : 'Inventor'}
                        </h2>
                        <p className="class-description">
                            {language === 'it'
                                ? 'Qualsiasi artigiano può seguire un diagramma per costruire un dispositivo, ma tu inventi l\'impossibile! Ogni strana invenzione che sogni è un esperimento unico che spinge i limiti del possibile.'
                                : 'Any tinkerer can follow a diagram to make a device, but you invent the impossible! Every strange contraption you dream up is a unique experiment pushing the edge of possibility.'
                            }
                        </p>

                        {innovation && (
                            <div className="innovation-display">
                                <h3 className="subsection-title">
                                    {language === 'it' ? 'Tua Innovazione' : 'Your Innovation'}: {(language === 'it' ? innovation.nameIt : undefined) || innovation.name}
                                </h3>
                                <p className="innovation-description">{(language === 'it' ? innovation.descriptionIt : undefined) || innovation.description}</p>
                                <div className="innovation-modifications">
                                    <h5>{language === 'it' ? 'Modifiche Iniziali' : 'Initial Modifications'}:</h5>
                                    <ul>
                                        {innovation.modifications.map(mod => (
                                            <li key={mod}>{modName(mod)}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        <div className="overdrive-display">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Sovraccarico' : 'Overdrive'}
                            </h3>
                            <p>
                                {language === 'it' ? 'Livello' : 'Tier'}: {overdriveTier}
                            </p>
                            <p>
                                {language === 'it' ? 'Danno Extra (successo / critico)' : 'Extra Damage (success / critical)'}: {overdriveDamage.success} / {overdriveDamage.critical}
                            </p>
                            {hasBreakthrough && (
                                <p>
                                    {language === 'it' ? 'Innovazione Radicale' : 'Breakthrough Innovation'}: <Icon name="check" />
                                </p>
                            )}
                            {hasRevolutionary && (
                                <p>
                                    {language === 'it' ? 'Innovazione Rivoluzionaria' : 'Revolutionary Innovation'}: <Icon name="check" />
                                </p>
                            )}
                        </div>

                        <div className="explode-display">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Esplodi' : 'Explode'}
                            </h3>
                            <p>
                                {language === 'it' ? 'Danno' : 'Damage'}: {explodeDamage}
                            </p>
                            <p>
                                {language === 'it' ? 'Area' : 'Area'}: {explodeArea}
                            </p>
                            <p className="inventor-mod-slot-note">{t('invUnstable.explodeNote')}</p>
                        </div>

                        {innovationSuit === 'power' && character.level >= 15 && (
                            <p className="inventor-mod-slot-note">{t('invArmor.perfectFortification')}</p>
                        )}

                        <div className="unstable-display">
                            <h3 className="subsection-title">{t('invUnstable.title')}</h3>
                            <p className="inventor-mod-slot-note">
                                {t('invUnstable.rule')
                                    .replace('{dc}', String(getUnstableFlatDC(character)))
                                    .replace('{dmg}', (() => { const n = getUnstableFailureDamage(character); return n === 1 ? t('invUnstable.dmgOne') : t('invUnstable.dmgMany').replace('{n}', String(n)); })())}
                            </p>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={isInnovationMalfunctioning(character)}
                                    onChange={e => onCharacterUpdate(recalculateCharacter(setInnovationMalfunctioning(character, e.target.checked)))}
                                />{' '}
                                {t('invUnstable.malfunction')}
                            </label>
                            {isInnovationMalfunctioning(character) && (
                                <p className="inventor-mod-slot-note">{t('invUnstable.malfunctionNote')}</p>
                            )}
                        </div>
                    </div>
                )}

                {/* Innovation Tab */}
                {activeTab === 'innovation' && (
                    <div className="innovation-details">
                        <h2 className="section-title">
                            {language === 'it' ? 'Dettagli Innovazione' : 'Innovation Details'}
                        </h2>
                        {innovation ? (
                            <>
                                <p className="innovation-description-full">{(language === 'it' ? innovation.descriptionIt : undefined) || innovation.description}</p>

                                <div className="inventor-mod-slots">
                                    <h5>{language === 'it' ? 'Modifiche scelte' : 'Chosen Modifications'}:</h5>
                                    {modSlots.map(slot => {
                                        const locked = slot.level > character.level;
                                        const current = (character.inventorModifications || []).find(m => m.level === slot.level)?.name || '';
                                        // Not taken in another slot, prerequisites met by the other slots, suit of the worn innovation armor
                                        const takenElsewhere = (character.inventorModifications || []).filter(m => m.level !== slot.level);
                                        const takenSlugs = new Set(takenElsewhere.map(m => modSlug(m.name)));
                                        const options = modOptions.filter(o => (slot.level === 8 ? o.level === 1 : o.level <= slot.level) && (o.name === current || (
                                            !takenSlugs.has(modSlug(o.name))
                                            && (!o.requires || o.requires.some(r => takenSlugs.has(r)))
                                            && (!o.suit || !innovationSuit || o.suit === innovationSuit)
                                        )));
                                        return (
                                            <label key={slot.level} className={`inventor-mod-slot ${locked ? 'locked' : ''}`}>
                                                <span className="inventor-mod-slot-label">{slot.label}</span>
                                                <select
                                                    value={current}
                                                    disabled={locked}
                                                    onChange={e => handleModificationChange(slot.level, e.target.value)}
                                                >
                                                    <option value="">{language === 'it' ? '— Nessuna —' : '— None —'}</option>
                                                    {options.map(o => (
                                                        <option key={o.name} value={o.name}>
                                                            {modName(o.name)}
                                                            {o.level > 1 ? ` (${language === 'it' ? 'liv.' : 'lvl'} ${o.level})` : ''}
                                                            {o.suit === 'power' ? (language === 'it' ? ' [solo Tuta Potenziata]' : ' [Power Suit only]') : ''}
                                                            {o.suit === 'subterfuge' ? (language === 'it' ? ' [solo Tuta Furtiva]' : ' [Subterfuge Suit only]') : ''}
                                                        </option>
                                                    ))}
                                                </select>
                                                {locked && (
                                                    <span className="inventor-mod-slot-note">
                                                        {language === 'it' ? `Sbloccato al livello ${slot.level}` : `Unlocks at level ${slot.level}`}
                                                    </span>
                                                )}
                                            </label>
                                        );
                                    })}
                                </div>
                                {(activeWeaponMods.includes('Multisensory Mask') || hasFullAutomation(character)) && (
                                    <div className="inventor-situational">
                                        {activeWeaponMods.includes('Multisensory Mask') && (
                                            <label className="inventor-mod-slot">
                                                <input type="checkbox" checked={!!character.activeToggles?.includes('multisensory-mask')}
                                                    onChange={e => {
                                                        const rest = (character.activeToggles || []).filter(t => t !== 'multisensory-mask');
                                                        onCharacterUpdate(recalculateCharacter({ ...character, activeToggles: e.target.checked ? [...rest, 'multisensory-mask'] : rest }));
                                                    }} />
                                                <span className="inventor-mod-slot-label">{language === 'it'
                                                    ? `Maschera multisensoriale attiva: occultamento contro tutte le creature (finisce dopo un'azione ostile; ripristino con 1 azione)`
                                                    : `Multisensory Mask active: concealed from all creatures (ends on a hostile action; restore with 1 action)`}</span>
                                            </label>
                                        )}
                                        {hasFullAutomation(character) && (
                                            <p className="inventor-mod-slot-note">{language === 'it'
                                                ? `Automazione Completa: sei permanentemente Veloce. Usa l'azione extra per Falcata/Passo o il movimento dell'armatura (Armatura), per Comandare il costrutto (Costrutto) o per Colpire con l'arma (Arma).`
                                                : `Full Automation: you are permanently Quickened. Use the extra action to Stride/Step or your armor's movement (Armor), to Command your construct (Construct), or to Strike with your weapon (Weapon).`}</p>
                                        )}
                                    </div>
                                )}

                                {weaponInnovation && (
                                    <div className="inventor-weapon-innovation">
                                        <h5>{language === 'it' ? 'Arma innovazione' : 'Weapon innovation'}:</h5>
                                        <label className="inventor-mod-slot">
                                            <span className="inventor-mod-slot-label">{language === 'it' ? 'Arma base (livello 0)' : 'Base weapon (level 0)'}</span>
                                            <select value={innovationWeaponItem?.id || ''} onChange={e => handleInnovationWeaponChange(e.target.value)}>
                                                <option value="">{language === 'it' ? '— Nessuna —' : '— None —'}</option>
                                                {weaponOptions.map(w => (
                                                    <option key={w.id} value={w.id}>{(language === 'it' ? w.nameIt : undefined) || w.name} ({t(`weaponProficiency.${w.category}`)})</option>
                                                ))}
                                            </select>
                                        </label>
                                        <p className="inventor-mod-slot-note">
                                            {language === 'it'
                                                ? "L'arma compare tra le armi impugnate con le modifiche applicate (tratti, dado di danno, gittata). Nessun altro è addestrato nella tua arma."
                                                : 'The weapon shows up among the wielded weapons with the modifications applied (traits, damage die, range). Nobody else is trained in your innovation.'}
                                        </p>
                                        {activeWeaponMods.includes('Complex Simplicity') && (
                                            <div className="inventor-mod-slot">
                                                <span className="inventor-mod-slot-label">{modName('Complex Simplicity')} ({language === 'it' ? 'due tratti' : 'two traits'})</span>
                                                {[0, 1].map(i => (
                                                    <select key={i} value={(weaponChoices.complexSimplicity || [])[i] || ''}
                                                        onChange={e => {
                                                            const next = [...(weaponChoices.complexSimplicity || ['', ''])];
                                                            next[i] = e.target.value;
                                                            handleWeaponChoice({ complexSimplicity: next.filter(Boolean) });
                                                        }}>
                                                        <option value="">—</option>
                                                        {COMPLEX_SIMPLICITY_TRAITS.map(t => (
                                                            <option key={t} value={t} disabled={(weaponChoices.complexSimplicity || [])[1 - i] === t}>{traitLabel(t)}</option>
                                                        ))}
                                                    </select>
                                                ))}
                                            </div>
                                        )}
                                        {([['Modular Head', 'nonlethal-modular-head', 'Nonlethal'], ['Pacification Tools', 'nonlethal-pacification-tools', 'Nonlethal'], ['Segmented Frame', 'innovation-collapsed', language === 'it' ? 'Ripiegata (occultabile)' : 'Collapsed (concealable)']] as const)
                                            .filter(([mod]) => activeWeaponMods.includes(mod)).map(([mod, key, label]) => (
                                                <label key={key} className="inventor-mod-slot">
                                                    <input type="checkbox" checked={!!weaponChoices.toggles?.[key]}
                                                        onChange={e => handleWeaponChoice({ toggles: { ...(weaponChoices.toggles || {}), [key]: e.target.checked } })} />
                                                    <span className="inventor-mod-slot-label">{modName(mod)}: {label === 'Nonlethal' && language === 'it' ? traitNameIt('nonlethal') ?? label : label}</span>
                                                </label>
                                            ))}
                                        {activeWeaponMods.includes('Deadly Strike') && (
                                            <label className="inventor-mod-slot">
                                                <span className="inventor-mod-slot-label">{modName('Deadly Strike')}</span>
                                                <select value={weaponChoices.deadlyStrike || ''} onChange={e => handleWeaponChoice({ deadlyStrike: e.target.value || undefined })}>
                                                    <option value="">—</option>
                                                    {DEADLY_STRIKE_TRAITS.map(t => <option key={t} value={t}>{traitLabel(t)}</option>)}
                                                </select>
                                            </label>
                                        )}
                                    </div>
                                )}
                                {character.level >= 9 && (weaponInnovation || lightMortar || modKind === 'armor' || modKind === 'construct') && (
                                    <label className="inventor-mod-slot">
                                        <span className="inventor-mod-slot-label">{t('lightMortar.boost')} ({language === 'it' ? 'tipo di danno 1d6' : '1d6 damage type'})</span>
                                        <select value={weaponChoices.offensiveBoost || ''} onChange={e => handleWeaponChoice({ offensiveBoost: e.target.value || undefined })}>
                                            <option value="">—</option>
                                            {OFFENSIVE_BOOST_TYPES.map(type => <option key={type} value={type}>{runeDamageTypeLabel(t, type)}</option>)}
                                        </select>
                                    </label>
                                )}
                                {character.level >= 9 && modKind === 'armor' && (() => {
                                    // la scelta è la voce dello zaino (getArmorBoostWeaponEntry, la stessa del Colpo e dell'Esplosione distraente); le etichette sono i nomi ricomposti
                                    const chosen = getArmorBoostWeaponEntry(character);
                                    const options = getArmorBoostWeaponOptions(character).map(e => ({ key: itemKey(e), label: getRecomposedItemName(e, language === 'it' ? 'it' : 'en') }));
                                    // due copie con lo stesso nome si numerano, per poterle distinguere
                                    const labelOf = (option: { key: string; label: string }) => {
                                        const same = options.filter(o => o.label === option.label);
                                        return same.length > 1 ? `${option.label} · ${same.indexOf(option) + 1}` : option.label;
                                    };
                                    const saved = weaponChoices.armorBoostWeapon;
                                    return (
                                        <label className="inventor-mod-slot">
                                            <span className="inventor-mod-slot-label">{t('invBoost.armorWeapon')}</span>
                                            <select className="inventor-armor-boost-weapon" value={chosen ? itemKey(chosen) : saved || ''} onChange={e => handleWeaponChoice({ armorBoostWeapon: e.target.value || undefined })}>
                                                <option value="">—</option>
                                                {saved && !chosen && <option value={saved}>{t('designated.none')}</option>}
                                                {options.map(o => <option key={o.key} value={o.key}>{labelOf(o)}</option>)}
                                            </select>
                                        </label>
                                    );
                                })()}
                                {character.level >= 12 && weaponInnovation && hasBoostModulation(character) && (
                                    <div className="inventor-mod-slot">
                                        {[0, 1].map(i => (
                                            <label key={i}>
                                                <span className="inventor-mod-slot-label">{language === 'it' ? 'Modulazione Potenziata' : 'Boost Modulation'} {i + 1}</span>
                                                <select value={(weaponChoices.boostModulation || [])[i] || ''}
                                                    onChange={e => {
                                                        const next = [...(weaponChoices.boostModulation || ['', ''])];
                                                        next[i] = e.target.value;
                                                        handleWeaponChoice({ boostModulation: next.filter(Boolean) });
                                                    }}>
                                                    <option value="">—</option>
                                                    {OFFENSIVE_BOOST_TYPES.map(type => <option key={type} value={type} disabled={type === weaponChoices.offensiveBoost || (weaponChoices.boostModulation || [])[1 - i] === type}>{runeDamageTypeLabel(t, type)}</option>)}
                                                </select>
                                            </label>
                                        ))}
                                        <span className="inventor-mod-slot-label">{language === 'it' ? 'Tipo attivo: scegli tra Potenziamento Offensivo e questi due (azione Interagire)' : 'Active type: switch between Offensive Boost and these two (Interact action)'}</span>
                                    </div>
                                )}
                                {getSelectableBoostTypes(character).length > 1 && (
                                    <label className="inventor-mod-slot">
                                        <span className="inventor-mod-slot-label">{language === 'it' ? 'Boost attivo' : 'Active boost'}</span>
                                        <select value={weaponChoices.activeBoost || getSelectableBoostTypes(character)[0]} onChange={e => handleWeaponChoice({ activeBoost: e.target.value })}>
                                            {getSelectableBoostTypes(character).map(type => <option key={type} value={type}>{runeDamageTypeLabel(t, type)}</option>)}
                                        </select>
                                    </label>
                                )}


                                {mortarStats && (
                                    <div className="inventor-light-mortar">
                                        <h5>{t('lightMortar.title')}</h5>
                                        <ul>
                                            <li>{t('lightMortar.hp')} {mortarStats.hp} ({t('lightMortar.bt')} {mortarStats.brokenThreshold}) · {t('lightMortar.hardness')} {mortarStats.hardness} · {t('lightMortar.ac')} {mortarStats.ac}</li>
                                            <li>{t('lightMortar.fort')} {sgn(mortarStats.fortitude)} · {t('lightMortar.ref')} {sgn(mortarStats.reflex)} ({t(`lightMortar.saves.${mortarStats.saveRank}`)})</li>
                                            <li>{t('lightMortar.launch')}: {mortarStats.launchDice}d6 <DamageFormula text={t('lightMortar.launchText')} language={language} /> (CD {mortarStats.launchDc})
                                                {mortarStats.launchBoost && <> + {mortarStats.launchBoost.dice} <DamageTypeIcon type={mortarStats.launchBoost.damageType} language={language} label={runeDamageTypeLabel(t, mortarStats.launchBoost.damageType)} /> ({t('lightMortar.boost')})</>}</li>
                                        </ul>
                                        <p className="inventor-mod-slot-note">{t('lightMortar.deploy')} {t('lightMortar.ammo')}</p>
                                        <p className="inventor-mod-slot-note">{t('lightMortar.overdrive')}</p>
                                        <p className="inventor-mod-slot-note">{hasMunitionsMaster ? t('lightMortar.dedicationOk') : t('lightMortar.dedication')}</p>
                                        <ul>
                                            {LIGHT_MORTAR_MODIFICATIONS.filter(m => (character.inventorModifications || []).some(c => c.name === m.name && c.level <= character.level)).map(m => (
                                                <li key={m.name}><strong>{modName(m.name)}</strong>: {language === 'it' ? m.summaryIt : m.summary}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {constructStats && shownConstruct && constructNature && (
                                    <div className="inventor-construct">
                                        <h5>{language === 'it' ? 'Compagno costrutto' : 'Construct companion'} ({(language === 'it' && CONSTRUCT_STAGE_IT[constructStats.stage]) || constructStats.stage})</h5>
                                        <div className="inventor-mod-slot">
                                            <label>
                                                <span className="inventor-mod-slot-label">{language === 'it' ? 'Taglia' : 'Size'}</span>
                                                <select value={constructStats.size} disabled={constructStats.size === 'large' && constructStats.stage === 'prototype'}
                                                    onChange={e => handleConstructChange({ size: e.target.value as 'small' | 'medium' | 'large' })}>
                                                    <option value="small">{language === 'it' ? 'Piccola' : 'Small'}</option>
                                                    <option value="medium">{language === 'it' ? 'Media' : 'Medium'}</option>
                                                    {(constructStats.stage !== 'prototype' || constructStats.size === 'large') && <option value="large">{language === 'it' ? 'Grande' : 'Large'}</option>}
                                                </select>
                                            </label>
                                            <label>
                                                <span className="inventor-mod-slot-label">{language === 'it' ? 'Secondo attacco' : 'Second attack'}</span>
                                                <select value={character.inventorConstruct?.secondAttackType || 'slashing'}
                                                    onChange={e => handleConstructChange({ secondAttackType: e.target.value as 'slashing' | 'piercing' })}>
                                                    <option value="slashing">{language === 'it' ? 'Tagliente' : 'Slashing'}</option>
                                                    <option value="piercing">{language === 'it' ? 'Perforante' : 'Piercing'}</option>
                                                </select>
                                            </label>
                                            {/* Projectile Launcher: «1d4 bludgeoning or piercing damage (you choose when you pick this modification)» */}
                                            {constructStats.attacks.some(a => a.name === 'Launcher') && (
                                                <label>
                                                    <span className="inventor-mod-slot-label">{t('invConstruct.launcherType')}</span>
                                                    <select data-construct-choice="launcher" value={character.inventorConstruct?.launcherDamageType === 'piercing' ? 'piercing' : 'bludgeoning'}
                                                        onChange={e => handleConstructChange({ launcherDamageType: e.target.value as 'bludgeoning' | 'piercing' })}>
                                                        <option value="bludgeoning">{t('invConstruct.typeBludgeoning')}</option>
                                                        <option value="piercing">{t('invConstruct.typePiercing')}</option>
                                                    </select>
                                                </label>
                                            )}
                                        </div>
                                        {constructStats.turret && (
                                            <label className="inventor-mod-slot">
                                                <input type="checkbox" data-construct-choice="turret" checked={constructStats.turret.active}
                                                    onChange={e => handleConstructChange({ turretMode: e.target.checked, ...(e.target.checked ? { wallMode: false } : {}) })} />
                                                <span className="inventor-mod-slot-label">{t('invConstruct.turretMode')}</span>
                                            </label>
                                        )}
                                        <InventorConstructOptions character={character} stats={constructStats} onChange={handleConstructChange} />
                                        <ul>
                                            <li className="inventor-mod-slot-note">{t('invConstruct.command')}</li>
                                            <li>
                                                <label>
                                                    {t('invConstruct.currentHp')}{' '}
                                                    <input type="number" min={0} max={constructStats.hp} style={{ width: '4.5em' }}
                                                        value={Math.min(character.inventorConstruct?.currentHp ?? constructStats.hp, constructStats.hp)}
                                                        onChange={e => handleConstructChange({ currentHp: Math.max(0, Math.min(constructStats.hp, parseInt(e.target.value, 10) || 0)) })} />
                                                    {' / '}{constructStats.hp}
                                                </label>
                                                {constructCondition === 'broken' && <> · <strong>{t('invConstruct.broken')}</strong></>}
                                                {constructCondition === 'destroyed' && <> · <strong>{t('invConstruct.destroyed')}</strong></>}
                                            </li>
                                            <li>
                                                <label>
                                                    {t('invConstruct.brokenCount')}{' '}
                                                    <input type="number" min={0} max={9} style={{ width: '3.5em' }}
                                                        value={character.inventorConstruct?.brokenCount ?? 0}
                                                        onChange={e => handleConstructChange({ brokenCount: Math.max(0, parseInt(e.target.value, 10) || 0) })} />
                                                </label>{' '}
                                                <button type="button" onClick={() => handleConstructChange({ currentHp: constructStats.hp, brokenCount: 0 })}>{t('invConstruct.repaired')}</button>
                                            </li>
                                            {constructCondition !== 'ok' && <li className="inventor-mod-slot-note">{t('invConstruct.repairNote')}</li>}
                                            <li>{t('stats.hpShort')} {constructStats.hp} · {t('stats.acShort')} {shownConstruct.ac} · {language === 'it' ? 'Percezione' : 'Perception'} {sgn(shownConstruct.perception)}</li>
                                            <li>{language === 'it' ? 'Tempra' : 'Fort'} {sgn(shownConstruct.saves.fortitude)} · {language === 'it' ? 'Riflessi' : 'Ref'} {sgn(shownConstruct.saves.reflex)} · {language === 'it' ? 'Volontà' : 'Will'} {sgn(shownConstruct.saves.will)}</li>
                                            <li>{language === 'it' ? 'Velocità' : 'Speed'} {formatDistance(constructStats.speeds.land, language)}{(['climb', 'fly', 'swim'] as const).filter(kind => constructStats.speeds[kind] !== undefined).map(kind => `, ${t(`pets.speed.${kind}`)} ${formatDistance(constructStats.speeds[kind]!, language)}`).join('')}{constructStats.immobilized ? ` (${t('invConstruct.immobilized')})` : constructStats.wall?.active ? ` (${t('invConstruct.wallSpeed')})` : ''}</li>
                                            {constructDefenses().map(line => <li key={line}>{line}</li>)}
                                            {constructStats.wall?.active && <li className="inventor-mod-slot-note">{t('invConstruct.wallNote')}</li>}
                                            <li>{(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map(a => `${t(`stats.${a}`)} ${sgn(constructStats.modifiers[a])}`).join(' ')}</li>
                                            {/* the rules util keeps English names: the card writes traits, skills and senses in the sheet language */}
                                            {shownConstruct.attacks.map(a => (
                                                <li key={a.name}>{(language === 'it' && CONSTRUCT_ATTACK_IT[a.name]) || a.name} {sgn(a.attackBonus)} ({a.traits.map(trait => localizeTrait(trait, language, t)).join(', ') || '—'}{a.range ? `, ${localizeTrait(`range-increment-${a.range}`, language, t, true)}` : ''}) {parsePetDamage(a.damage)?.base ?? a.damage} <DamageTypeIcon type={a.damageType} language={language} label={runeDamageTypeLabel(t, a.damageType)} />{parsePetDamage(a.damage)?.extras.map((x, i) => <React.Fragment key={i}> + {x.dice} <DamageTypeIcon type={x.damageType} language={language} label={runeDamageTypeLabel(t, x.damageType)} /></React.Fragment>)}{a.boost ? <> + {a.boost.dice} <DamageTypeIcon type={a.boost.damageType} language={language} label={runeDamageTypeLabel(t, a.boost.damageType)} /></> : ''}{constructStats.magical ? ` (${localizeTrait('magical', language, t).toLocaleLowerCase(language)})` : ''}
                                                    {/* as a wall the construct takes no action but turning back: no Strike to roll */}
                                                    {!constructStats.wall?.active && <PetAttackRolls pet={CONSTRUCT_COMPANION_NAME} outcomeNotes={constructStats.runeStrikeNotes} attack={{ ...a, damage: constructRollDamage(a), nameIt: CONSTRUCT_ATTACK_IT[a.name] }} level={character.level} />}
                                                    {/* Runic Keystone: the rune's persistent damage on a critical hit, a roll of its own like on the character's weapons */}
                                                    {!constructStats.wall?.active && <PersistentStrikeButtons compact mods={constructStats.runeStrikeModifiers ?? []}
                                                        strikeName={`${language === 'it' ? CONSTRUCT_COMPANION_NAME.nameIt : CONSTRUCT_COMPANION_NAME.name} - ${(language === 'it' && CONSTRUCT_ATTACK_IT[a.name]) || a.name}`} />}
                                                </li>
                                            ))}
                                            <li>{shownConstruct.skills.filter(sk => sk.rank !== 'untrained').map(sk => `${constructSkillName(sk.name, language)} ${sgn(sk.bonus)}`).join(', ')}</li>
                                            <li>{constructStats.senses.map(sense => (language === 'it' && CONSTRUCT_SENSE_IT[sense]) || sense).join(', ')}</li>
                                        </ul>
                                        <MinionEffects character={character} onCharacterUpdate={onCharacterUpdate} minionId="construct" nature={constructNature}
                                            name={language === 'it' ? 'Compagno costrutto' : 'Construct companion'} />
                                    </div>
                                )}

                                <div className="innovation-benefits">
                                    <div className="innovation-modification-list">
                                        <h5>{language === 'it' ? 'Modifiche Disponibili' : 'Available Modifications'}:</h5>
                                        <ul>
                                            {innovation.modifications.map(mod => (
                                                <li key={mod}>{modName(mod)}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                <div className="innovation-overdrive">
                                    <h5>{language === 'it' ? 'Beneficio Sovraccarico' : 'Overdrive Benefit'}:</h5>
                                    <p>{(language === 'it' ? innovation.overdriveBenefitIt : undefined) || innovation.overdriveBenefit}</p>
                                </div>
                            </>
                        ) : (
                            <p className="no-innovation">
                                {language === 'it'
                                    ? 'Nessuna innovazione selezionata. Seleziona un\'innovazione dalle opzioni della classe.'
                                    : 'No innovation selected. Select an innovation from your class options.'
                                }
                            </p>
                        )}

                        <div className="all-innovations">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Tutte le Innovazioni' : 'All Innovations'}
                            </h3>
                            <div className="innovation-grid">
                                {allInnovations.map(inv => (
                                    <div key={inv.id} className={`innovation-card ${innovation?.id === inv.id ? 'selected' : ''}`}>
                                        <h4 className="innovation-name">{(language === 'it' ? inv.nameIt : undefined) || inv.name}</h4>
                                        <p className="innovation-desc">{(language === 'it' ? inv.descriptionIt : undefined) || inv.description}</p>
                                        <p className="innovation-overdrive">
                                            <strong>{language === 'it' ? 'Sovraccarico' : 'Overdrive'}:</strong> {(language === 'it' ? inv.overdriveBenefitIt : undefined) || inv.overdriveBenefit}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Overdrive Tab */}
                {activeTab === 'overdrive' && (
                    <div className="overdrive-state">
                        <h2 className="section-title">
                            {language === 'it' ? 'Stato Sovraccarico' : 'Overdrive State'}
                        </h2>

                        <div className={`overdrive-status ${canUse ? 'active' : ''}`}>
                            {canUse ? (
                                <div className="overdrive-available">
                                    <h3 className="overdrive-title">
                                        <Icon name="check" /> {language === 'it' ? 'Sovraccarico Disponibile' : 'Overdrive Available'}
                                    </h3>
                                    <p>
                                        {language === 'it' ? 'Livello' : 'Tier'}: {overdriveTier}
                                    </p>
                                    <p>
                                        {language === 'it' ? 'Danno (successo / critico)' : 'Damage (success / critical)'}: {overdriveDamage.success} / {overdriveDamage.critical}
                                    </p>
                                    <p>
                                        {language === 'it' ? 'Costo' : 'Cost'}: {language === 'it' ? '1 Azione' : '1 Action'}
                                    </p>
                                </div>
                            ) : (
                                <div className="overdrive-unavailable">
                                    <h3 className="overdrive-title">
                                        <Icon name="negative" /> {language === 'it' ? 'Sovraccarico Non Disponibile' : 'Overdrive Unavailable'}
                                    </h3>
                                    <p className="overdrive-hint">
                                        {language === 'it'
                                            ? 'Devi essere un Inventore di livello 1+ per usare Sovraccarico.'
                                            : 'You must be a level 1+ Inventor to use Overdrive.'
                                        }
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="overdrive-features">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Abilità Sovraccarico' : 'Overdrive Abilities'}
                            </h3>
                            <ul>
                                {hasBreakthrough && (
                                    <li>
                                        {language === 'it' ? 'Innovazione Radicale (liv. 7)' : 'Breakthrough Innovation (level 7)'}
                                    </li>
                                )}
                                {hasRevolutionary && (
                                    <li>
                                        {language === 'it' ? 'Innovazione Rivoluzionaria (liv. 15)' : 'Revolutionary Innovation (level 15)'}
                                    </li>
                                )}
                            </ul>
                        </div>

                        <div className="overdrive-info">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Informazioni Sovraccarico' : 'Overdrive Information'}
                            </h3>
                            <ul>
                                <li>
                                    {language === 'it'
                                        ? 'Sovraccarico concede danno extra ai tuoi attacchi'
                                        : 'Overdrive grants extra damage on your attacks'
                                    }
                                </li>
                                <li>
                                    {language === 'it'
                                        ? 'Danno extra: metà del mod. Int (successo) o mod. Int (critico), +1/+2/+3 ai livelli 3/7/15'
                                        : 'Extra damage: half Int (success) or Int (critical success), +1/+2/+3 at levels 3/7/15'
                                    }
                                </li>
                                <li>
                                    {language === 'it'
                                        ? 'Sovraccarico è instabile: fallimento critico infligge danno di fuoco'
                                        : 'Overdrive is unstable: critical failure deals fire damage'
                                    }
                                </li>
                            </ul>
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-tab">
                        <h2 className="section-title">
                            {language === 'it' ? 'Talenti Inventore' : 'Inventor Feats'}
                            <span className="feat-count">({featCount})</span>
                        </h2>

                        {hasDistractingExplosion(character) && (
                            <div className="inventor-action-damage">
                                <h5>{t('invDistract.title')}</h5>
                                <p className="inventor-mod-slot-note">{t('invDistract.text')}</p>
                                {(() => {
                                    const b = getBoostedMeleeStrikeEntries(character);
                                    const names = [...(b.unarmed ? [t('invDistract.unarmed')] : []), ...b.weapons.map(e => getRecomposedItemName(e, language === 'it' ? 'it' : 'en'))];
                                    return <p className="inventor-mod-slot-note">{names.length ? `${t('invDistract.boosted')}: ${names.join(', ')}` : t('invDistract.noBoost')}{isInnovationMalfunctioning(character) ? ` · ${t('invDistract.noUnstable')}` : ''}</p>;
                                })()}
                            </div>
                        )}

                        {actionDamage.length > 0 && (
                            <div className="inventor-action-damage">
                                <h5>{t('invAct.title')}</h5>
                                <p className="inventor-mod-slot-note">{t('invAct.hint')}</p>
                                <ul>
                                    {actionDamage.map(a => {
                                        const fmt = (parts: { dice: string; type: string }[]) => parts.map(p => `${p.dice} ${t(`invAct.type.${p.type}`)}`).join(' + ');
                                        const where = (token?: string) => {
                                            if (!token) return '';
                                            const [shape, save] = token.split('|');
                                            return ` (${t(`invAct.area.${shape}`)}, ${t(`invAct.save.${save}`)})`;
                                        };
                                        return (
                                            <li key={a.feat}>
                                                <strong>{(language === 'it' ? a.featIt : undefined) || a.feat}</strong>: {fmt(a.normal)}{where(a.area)}
                                                {a.unstable && <> · {t('invAct.unstable')}: {fmt(a.unstable)}{where(a.unstableArea)}</>}
                                                {!a.unstable && a.unstableArea && <> · {t('invAct.unstable')}:{where(a.unstableArea)}</>}
                                                {a.extra && <div className="inventor-mod-slot-note">{t(`invAct.extra.${a.extra}`)}</div>}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}

                        {featCount > 0 ? (
                            <div className="feat-grid">
                                {inventorFeats.map((featId, i) => (
                                    <div key={`${featId}-${i}`} className="feat-card">
                                        <span className="feat-name">{getFeatDisplayName(featId, language === 'it' ? 'it' : 'en')}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento Inventore selezionato.'
                                    : 'No Inventor feats selected.'
                                }
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
