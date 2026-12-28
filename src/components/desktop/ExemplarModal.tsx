import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Exemplar Class Management Modal
 * Provides UI for managing ikons, divine spark, and Exemplar-specific features
 */

import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import '../../styles/exemplar-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';

import {
    EXEMPLAR_IKONS,
    getIkonsByType,
    setActiveIkon,
    getIkonName,
    getIkonImmanence,
    getIkonTranscendence,
    getIkonsSummary,
    getMaxIkons,
    getUsableIkonIds,
    type ExemplarIkon,
    type IkonType,
} from '../../utils/exemplarIkons';

import {
    getExemplarFeats,
} from '../../utils/exemplarSimpleFeats';
import {
    getActiveImbues,
    getEligibleImbueIkons,
    getImbuedIkonId,
    getOwnedImbueFeats,
    setIkonWeaponItem,
    setImbue,
    setSparkCastOut,
    setTwinSplit,
    getEnergizedSparkTraits,
    getSanctifiedSoulTrait,
    getActiveEnergizedType,
    setEnergizedType,
    sparkTranscend,
    shiftImmanence,
    setEpithetUsed,
    clearEpithetUsed,
    setEpithetEnergizedChoice,
    getIkonWeaponOptions,
    ikonAdmitsWeapon,
    ikonAdmitsFist,
} from '../../utils/exemplarSpark';
import { FIST_WEAPON_ID } from '../../utils/fistStrike';
import { resolveDesignated } from '../../utils/designatedItems';
import { getInventoryEntryOptions, getInventoryItemName } from '../../utils/inventoryData';
import { getImmanentIkonId } from '../../utils/exemplarImmanence';
import { EPITHET_ENERGIZED_OPTIONS, getActiveEpithets, getEpithetTranscendenceEffects } from '../../utils/exemplarEpithets';
import { getGrantedUnarmedStrikes } from '../../utils/grantedUnarmedStrikes';
import { setIkonDailyChoice } from '../../utils/exemplarIkons';
import { grantTimedTempHp } from '../../utils/tempHpFromEffect';
import { getFeatById } from '../../data/pf2e-loader';
import { getClassFeatureNameIt } from '../../data/classFeatureNamesIt';
import { localizeTrait } from '../../utils/traitLabel';
import { getIkonById } from '../../utils/exemplarIkons';
import type { IconName } from '../../icons/names';
import { Icon } from '../common/Icon';

interface ExemplarModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'ikons' | 'spark' | 'feats';

export const ExemplarModal: React.FC<ExemplarModalProps> = ({
    isOpen,
    onClose,
    character,
    onCharacterUpdate,
}) => {
    const { language, t } = useLanguage();
    const itemTypeLabel = (itemType: string): string => {
        const key = `exemplar.itemType.${itemType}`;
        const label = t(key);
        return label === key ? itemType : label;
    };
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');
    const selectedIkons = character.exemplarIkons?.selectedIkons || [];
    // Ikon utilizzabili ora (il 4o conta solo dal livello della voce di Additional Ikon): scintilla, imprimitura, armi legate
    const usableIkons = useMemo(() => getUsableIkonIds(character), [character]);
    const [filterType, setFilterType] = useState<IkonType | 'all'>('all');

    // Get ikons summary
    const ikonsSummary = useMemo(() => getIkonsSummary(character, language), [character, language]);
    // Ikon con la scintilla salvata, e se e' davvero utilizzabile a questo livello (il 4o conta solo con Additional Ikon)
    const sparkIkon = ikonsSummary.active;
    const sparkIkonUsable = !!sparkIkon && usableIkons.includes(sparkIkon.id);
    // Ikon oltre il massimo (4o senza Ikon Aggiuntivo): «ikon» e' maschile, la «scintilla» femminile, due testi distinti
    const ikonLockedText = t('exemplar.ikonLocked');
    const sparkLockedText = `${t('exemplar.sparkLocked')} (${t('exemplar.ikonLockedReason')})`;
    const exemplarFeats = useMemo(() => getExemplarFeats(character, language), [character, language]);
    const featCount = exemplarFeats.length;
    const maxIkons = useMemo(() => getMaxIkons(character), [character]);

    // Filter ikons based on current filter
    const filteredIkons = useMemo(() => {
        if (filterType === 'all') return EXEMPLAR_IKONS;
        return getIkonsByType(filterType);
    }, [filterType]);


    const ownedImbues = useMemo(() => getOwnedImbueFeats(character), [character]);
    const activeImbues = useMemo(() => getActiveImbues(character), [character]);
    const immanentIkonId = useMemo(() => getImmanentIkonId(character), [character]);
    const epithetEffects = useMemo(() => getEpithetTranscendenceEffects(character), [character]);
    const dominionEnergizedOptions = useMemo(() => {
        const dominion = getActiveEpithets(character).find(e => e.tier === 'dominion');
        return dominion ? EPITHET_ENERGIZED_OPTIONS[dominion.id] : undefined;
    }, [character]);
    // Tratto (fire, cold, sanctified…) in italiano con la stessa funzione degli altri pannelli; in inglese resta lo slug
    const traitText = (slug: string): string => language === 'it' ? localizeTrait(slug, 'it', t).toLowerCase() : slug;
    // Nome del talento (slug) nella lingua dell'interfaccia: nameIt dai dati; senza il dato, lo slug leggibile
    const featLabel = (slug: string): string => {
        const feat = getFeatById(slug);
        if (feat) return language === 'it' && feat.nameIt ? feat.nameIt : feat.name;
        return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    };

    // Check if an ikon is selected
    const isIkonSelected = (ikonId: string): boolean => {
        return selectedIkons.includes(ikonId);
    };

    // Check if an ikon is active (holding Divine Spark)
    const isIkonActive = (ikonId: string): boolean => {
        return character.exemplarIkons?.activeIkon === ikonId && usableIkons.includes(ikonId);
    };

    // Set active ikon (Divine Spark location)
    const handleSetActiveIkon = (ikonId: string): void => {
        const updatedCharacter = setActiveIkon(character, ikonId);
        onCharacterUpdate(updatedCharacter);
    };

    // Get ikon type color
    const getIkonTypeColor = (type: IkonType): string => {
        switch (type) {
            // fondi del distintivo sotto testo bianco: >=4.5:1
            case 'body': return '#2e7d32';
            case 'worn': return '#1565c0';
            case 'weapon': return '#bf360c';
            default: return '#757575';
        }
    };

    // Get ikon type label
    const getIkonTypeLabel = (type: IkonType): string => {
        switch (type) {
            case 'body': return language === 'it' ? 'Corpo' : 'Body';
            case 'worn': return language === 'it' ? 'Indossato' : 'Worn';
            case 'weapon': return language === 'it' ? 'Arma' : 'Weapon';
            default: return type;
        }
    };

    // Catalog icon of the ikon
    const getIkonIcon = (ikon: ExemplarIkon): IconName => {
        switch (ikon.id) {
            case 'GyvVXuL0fDaNsa93': return 'horn-skin'; // Skin Hard as Horn
            case '9mYcuun58wYNL1Ci': return 'scar'; // Scar of the Survivor
            case 'hfn5w8ZuI22vfimn': return 'steel-gaze'; // Gaze Sharp as Steel
            case 'Em5gwwyVHql9cSW2': return 'eye-catching-spot'; // Eye-Catching Spot
            case 'MhM6u4Stl0jV6CF2': return 'wildling-hands'; // Hands of the Wildling
            case 'pHUi7KCh1DH5pxMe': return 'wreath'; // Victor's Wreath
            case '6dtTNqL4SdPFKOrh': return 'sandals'; // Thousand-League Sandals
            case 'iecFmUwSrytQNwoE': return 'belt'; // Skybearer's Belt
            case 'Wy6vSjm588txUFFv': return 'pelt'; // Pelt of the Beast
            case 'lJAQPRT2t8IABR4v': return 'mirrored-aegis'; // Mirrored Aegis
            case 'gjZXHLjezR0mkMnc': return 'cornucopia'; // Horn of Plenty
            case 'xrJ4nGGgejUPf16q': return 'bangles'; // Fetching Bangles
            case 'N1hWQx0IuKWjZ2dn': return 'imprisonment-bands'; // Bands of Imprisonment
            case 'ktgzHtKoeUZ5H8KA': return 'shadow-sheath'; // Shadow Sheath (counts as weapon)
            case 'Jm8L7uSM01pJxSiW': return 'unfailing-bow'; // Unfailing Bow
            case 'jpS7wcMnBXK1rS4J': return 'titan-breaker'; // Titan's Breaker
            case 'ndSCXO9Dg57fmZIY': return 'noble-branch'; // Noble Branch
            case 'HhDQOylStcEVZCNg': return 'scythe'; // Mortal Harvest
            case 'o8Q7wWx2oKvKMi1s': return 'gleaming-blade'; // Gleaming Blade
            case 'LfgeEJgJdA8WAKV8': return 'barrows-edge'; // Barrow's Edge
            default: return 'gem';
        }
    };

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={language === 'it' ? 'Gestione Esemplare' : 'Exemplar Management'}
            subtitle={
                activeTab === 'overview'
                    ? (language === 'it' ? 'Panoramica' : 'Overview')
                    : activeTab === 'ikons'
                        ? `${language === 'it' ? 'Ikon' : 'Ikons'} (${selectedIkons.length}/${maxIkons})`
                        : activeTab === 'spark'
                            ? (language === 'it' ? 'Scintilla Divina' : 'Divine Spark')
                            : `${language === 'it' ? "Talenti dell'Esemplare" : 'Exemplar Feats'} (${featCount})`
            }
            actions={
                <div className="modal-actions">
                    {(
                        <button className="btn-primary" onClick={onClose}>
                            {language === 'it' ? 'Chiudi' : 'Close'}
                        </button>
                    )}
                </div>
            }
        >
            <div className="exemplar-modal-content">
                <PlanChoiceSummary character={character} ids={['exemplar-ikon-']} />
                {/* Tab Navigation */}
                <div className="exemplar-tabs">
                    <button
                        className={`exemplar-tab ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Icon name="statistics" /> {language === 'it' ? 'Panoramica' : 'Overview'}
                    </button>
                    <button
                        className={`exemplar-tab ${activeTab === 'ikons' ? 'active' : ''}`}
                        onClick={() => setActiveTab('ikons')}
                    >
                        <Icon name="gem" /> {language === 'it' ? 'Ikon' : 'Ikons'}
                        <span className="badge">({selectedIkons.length}/{maxIkons})</span>
                    </button>
                    <button
                        className={`exemplar-tab ${activeTab === 'spark' ? 'active' : ''}`}
                        onClick={() => setActiveTab('spark')}
                    >
                        <Icon name="divine-spark" /> {language === 'it' ? 'Scintilla Divina' : 'Divine Spark'}
                    </button>
                    <button
                        className={`exemplar-tab ${activeTab === 'feats' ? 'active' : ''}`}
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
                            {language === 'it' ? 'Esemplare' : 'Exemplar'}
                        </h2>
                        <p className="class-description">
                            {language === 'it'
                                ? 'Sei stato toccato dal divino, un evento che ha dato potere ai tuoi oggetti più preziosi e persino al tuo stesso corpo, creando un\'anima divina che vive attraverso i tuoi ikon. Gli ikon sono oggetti (o parti del tuo corpo) che ospitano la Scintilla Divina. La Scintilla Divina infonde potere all\'ikon in cui risiede, concedendo un effetto passivo noto come Immanenza e un\'abilità attiva chiamata Trascendenza.'
                                : 'You have been touched by the divine, an event that has empowered your most precious objects and even your body itself, creating a divine soul that lives within your ikons. Ikons are objects (or parts of your body) that house the Divine Spark. The Divine Spark empowers the ikon it resides in, granting a passive effect known as Immanence and an active ability called Transcendence.'
                            }
                        </p>

                        <div className="ikons-overview">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Ikon selezionati' : 'Selected Ikons'}
                            </h3>
                            {ikonsSummary.selected.length > 0 ? (
                                <div className="ikons-grid">
                                    {ikonsSummary.selected.map(ikon => {
                                        const isActive = sparkIkonUsable && ikon.id === sparkIkon?.id;
                                        const locked = !usableIkons.includes(ikon.id);
                                        return (
                                            <div
                                                key={ikon.id}
                                                className={`ikon-card ${isActive ? 'active' : ''} ${locked ? 'ikon-locked' : ''}`}
                                                title={locked ? ikonLockedText : undefined}
                                                role={locked ? 'group' : undefined}
                                                aria-label={locked ? getIkonName(ikon, language) : undefined}
                                                aria-disabled={locked ? true : undefined}
                                                aria-describedby={locked ? `exemplar-card-ikon-reason-${ikon.id}` : undefined}
                                                tabIndex={locked ? 0 : undefined}
                                            >
                                                <div className="ikon-header">
                                                    <span className="ikon-icon"><Icon name={getIkonIcon(ikon)} /></span>
                                                    <span className="ikon-name">{getIkonName(ikon, language)}</span>
                                                    <span
                                                        className="ikon-type-badge"
                                                        style={{ backgroundColor: getIkonTypeColor(ikon.type) }}
                                                    >
                                                        {getIkonTypeLabel(ikon.type)}
                                                    </span>
                                                    {isActive && (
                                                        <span className="ikon-active-badge">
                                                            <Icon name="sparkles" /> {language === 'it' ? 'Attiva' : 'Active'}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="ikon-item-type">{itemTypeLabel(ikon.itemType)}</div>
                                                {locked && (
                                                    <div id={`exemplar-card-ikon-reason-${ikon.id}`} className="ikon-locked-reason">{ikonLockedText}</div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="no-ikons">
                                    {language === 'it'
                                        ? `Nessun ikon selezionato. Vai alla scheda Ikon per selezionare i tuoi ${maxIkons} ikon.`
                                        : `No ikons selected. Go to the Ikons tab to select your ${maxIkons} ikons.`}
                                </p>
                            )}
                        </div>

                        <div className="spark-overview">
                            <h3 className="subsection-title">
                                {language === 'it' ? 'Stato della Scintilla Divina' : 'Divine Spark Status'}
                            </h3>
                            <div className={`spark-status ${sparkIkonUsable ? 'active' : 'inactive'}`}>
                                <span className="spark-icon"><Icon name={sparkIkonUsable ? 'sparkles' : 'divine-spark'} /></span>
                                <span className="spark-text">
                                    {sparkIkon && sparkIkonUsable
                                        ? `${language === 'it' ? 'In' : 'In'} ${getIkonName(sparkIkon, language)}`
                                        : sparkIkon
                                            ? `${getIkonName(sparkIkon, language)}: ${sparkLockedText}`
                                            : (language === 'it' ? 'Non collocata' : 'Not placed')}
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Ikons Tab */}
                {activeTab === 'ikons' && (
                    <div className="ikons-management">
                        {/* Filters */}
                        <div className="ikons-filters">
                            <div className="filter-group">
                                <label>{language === 'it' ? 'Tipo:' : 'Type:'}</label>
                                <select
                                    value={filterType}
                                    onChange={(e) => setFilterType(e.target.value as IkonType | 'all')}
                                >
                                    <option value="all">{language === 'it' ? 'Tutti' : 'All'}</option>
                                    {(['body', 'worn', 'weapon'] as const).map(type => (
                                        <option key={type} value={type}>{getIkonTypeLabel(type)} ({getIkonsByType(type).length})</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Selection counter and warning */}
                        <div className="ikons-counter">
                            {language === 'it' ? 'Selezionati' : 'Selected'}: {selectedIkons.length} / {maxIkons}
                        </div>

                        {/* Ikons List */}
                        <div className="ikons-list">
                            {filteredIkons.map(ikon => {
                                // D05: l'ikon selezionato ma oltre il massimo (4° senza Ikon Aggiuntivo) e' attenuato come nella Panoramica
                                const locked = isIkonSelected(ikon.id) && !usableIkons.includes(ikon.id);
                                const reasonId = `exemplar-tab-ikon-reason-${ikon.id}`;
                                return (
                                <div
                                    key={ikon.id}
                                    className={`ikon-item ${isIkonSelected(ikon.id) ? 'selected' : ''} ${isIkonActive(ikon.id) ? 'active' : ''} ${locked ? 'ikon-locked' : ''}`}
                                    role={locked ? 'group' : undefined}
                                    aria-label={locked ? getIkonName(ikon, language) : undefined}
                                    aria-disabled={locked ? true : undefined}
                                    aria-describedby={locked ? reasonId : undefined}
                                    tabIndex={locked ? 0 : undefined}
                                    title={locked ? ikonLockedText : undefined}
                                >
                                    <div className="ikon-checkbox">
                                        {isIkonSelected(ikon.id) && <Icon name="check" label={language === 'it' ? 'Sì' : 'Yes'} />}
                                    </div>
                                    <div className="ikon-info">
                                        <div className="ikon-header-row">
                                            <span className="ikon-icon"><Icon name={getIkonIcon(ikon)} /></span>
                                            <span className="ikon-name">{getIkonName(ikon, language)}</span>
                                            <span
                                                className="ikon-type-badge"
                                                style={{ backgroundColor: getIkonTypeColor(ikon.type) }}
                                            >
                                                {getIkonTypeLabel(ikon.type)}
                                            </span>
                                        </div>
                                        <div className="ikon-item-type">{itemTypeLabel(ikon.itemType)}</div>
                                        <p className="ikon-immanence">
                                            <strong>{language === 'it' ? 'Immanenza' : 'Immanence'}:</strong> {getIkonImmanence(ikon, language)}
                                        </p>
                                        <p className="ikon-transcendence">
                                            <strong>{language === 'it' ? 'Trascendenza' : 'Transcendence'}:</strong> {getIkonTranscendence(ikon, language)}
                                        </p>
                                        {locked && <div id={reasonId} className="ikon-locked-reason">{ikonLockedText}</div>}
                                    </div>
                                </div>
                                );
                            })}
                        </div>

                        {filteredIkons.length === 0 && (
                            <p className="no-results">
                                {language === 'it'
                                    ? 'Nessun ikon disponibile con i filtri correnti.'
                                    : 'No ikons available with the current filters.'}
                            </p>
                        )}
                    </div>
                )}

                {/* Divine Spark Tab */}
                {activeTab === 'spark' && (
                    <div className="spark-management">
                        <h3 className="subsection-title">
                            {language === 'it' ? 'Scintilla Divina' : 'Divine Spark'}
                        </h3>
                        <p className="spark-description">
                            {language === 'it'
                                ? 'La Scintilla Divina è il potere divino che abita nei tuoi ikon. Quando risiede in un ikon, conferisce l\'effetto passivo di Immanenza. Puoi usare l\'abilità attiva di Trascendenza del tuo ikon attivo, ma questo espelle la Scintilla dall\'ikon. Usa l\'azione Spostare l\'Immanenza per spostare la Scintilla tra i tuoi ikon.'
                                : 'The Divine Spark is the divine power that dwells within your ikons. When residing in an ikon, it grants the passive Immanence effect. You can use the active Transcendence ability of your active ikon, but doing so casts the spark out of the ikon. Use the Shift Immanence action to shift your spark between your ikons.'
                            }
                        </p>

                        <div className="spark-status-card">
                            {/* Con la scintilla su un ikon non utilizzabile non c'e' un ikon attivo: niente titolo sopra il messaggio «non attiva» */}
                            {!(sparkIkon && !sparkIkonUsable) && (
                                <h4>{language === 'it' ? 'Ikon attivo' : 'Active Ikon'}</h4>
                            )}
                            {sparkIkon && !sparkIkonUsable && (
                                <p className="no-active-ikon">
                                    {getIkonName(sparkIkon, language)}: {sparkLockedText}.{' '}
                                    {t('exemplar.sparkKeptSaved')}
                                </p>
                            )}
                            {sparkIkon && sparkIkonUsable ? (
                                <div className="active-ikon-display">
                                    <span className="ikon-icon"><Icon name={getIkonIcon(sparkIkon)} /></span>
                                    <span className="active-ikon-name">{getIkonName(sparkIkon, language)}</span>
                                    <div className="active-ikon-details">
                                        <p><strong>{language === 'it' ? 'Tipo:' : 'Type:'}</strong> {getIkonTypeLabel(ikonsSummary.active?.type || 'weapon')}</p>
                                        <p><strong>{language === 'it' ? 'Oggetto:' : 'Item:'}</strong> {ikonsSummary.active?.itemType ? itemTypeLabel(ikonsSummary.active.itemType) : ''}</p>
                                    </div>
                                    <button
                                        className="btn-secondary"
                                        onClick={() => {
                                            const newActive = usableIkons.find(id => id !== ikonsSummary.active?.id);
                                            if (newActive) handleSetActiveIkon(newActive);
                                        }}
                                    >
                                        {language === 'it' ? 'Sposta Scintilla' : 'Shift Spark'}
                                    </button>
                                </div>
                            ) : !sparkIkon && (
                                <p className="no-active-ikon">
                                    {language === 'it' ? 'Nessun ikon selezionato.' : 'No ikon selected.'}
                                </p>
                            )}
                        </div>

                        <label className="spark-cast-out">
                            <input
                                type="checkbox"
                                checked={!!character.exemplarIkons?.sparkCastOut}
                                onChange={e => onCharacterUpdate(setSparkCastOut(character, e.target.checked))}
                            />{' '}
                            {language === 'it'
                                ? 'Scintilla espulsa dalla Trascendenza (nessuna immanenza finché non la rimetti)'
                                : 'Spark cast out by Transcendence (no immanence until you put it back)'}
                        </label>

                        <div className="spark-actions">
                            <h4>{language === 'it' ? 'Azioni della Scintilla' : 'Spark actions'}</h4>
                            <div className="spark-action-row">
                                <button
                                    className="btn-secondary"
                                    disabled={!sparkIkonUsable || !!character.exemplarIkons?.sparkCastOut}
                                    onClick={() => onCharacterUpdate(sparkTranscend(character))}
                                >
                                    {language === 'it' ? 'Scintilla della Trascendenza (espelle la scintilla)' : 'Spark Transcendence (casts the spark out)'}
                                </button>
                                <label>
                                    {language === 'it' ? 'Spostare l\'Immanenza' : 'Shift Immanence'}{' '}
                                    <select
                                        value=""
                                        onChange={e => e.target.value && onCharacterUpdate(shiftImmanence(character, e.target.value))}
                                    >
                                        <option value="">{language === 'it' ? '— metti la scintilla in… —' : '— put the spark in… —'}</option>
                                        {usableIkons.map(id => {
                                            const ik = getIkonById(id);
                                            return ik ? <option key={id} value={id}>{getIkonName(ik, language)}</option> : null;
                                        })}
                                    </select>
                                </label>
                            </div>
                            <p className="spark-immanence-state">
                                <strong>{language === 'it' ? 'Immanenza attiva:' : 'Active immanence:'}</strong>{' '}
                                {immanentIkonId
                                    ? getIkonName(getIkonById(immanentIkonId)!, language)
                                    : (language === 'it' ? 'nessuna (scintilla espulsa o non collocata)' : 'none (spark cast out or not placed)')}
                            </p>
                        </div>

                        {selectedIkons.some(id => getIkonById(id)?.choices) && (
                            <div className="spark-daily-choices">
                                <h4>{language === 'it' ? 'Scelte giornaliere degli ikon' : 'Daily ikon choices'}</h4>
                                {selectedIkons.map(id => getIkonById(id)).filter((ik): ik is ExemplarIkon => !!ik?.choices).map(ik => (
                                    <label key={ik.id} className="spark-daily-choice">
                                        {getIkonName(ik, language)} – {language === 'it' ? ik.choices!.nameIt : ik.choices!.name}{' '}
                                        <select
                                            value={character.exemplarIkons?.dailyChoices?.[ik.id] ?? ''}
                                            onChange={e => onCharacterUpdate(setIkonDailyChoice(character, ik.id, e.target.value))}
                                        >
                                            <option value="">{language === 'it' ? '— scegli —' : '— choose —'}</option>
                                            {ik.choices!.options.map(o => (
                                                <option key={o.value} value={o.value}>{language === 'it' && o.labelIt ? o.labelIt : o.label}</option>
                                            ))}
                                        </select>
                                    </label>
                                ))}
                            </div>
                        )}

                        {epithetEffects.length > 0 && (
                            <div className="spark-epithets">
                                <h4>
                                    {language === 'it' ? 'Epiteti: effetti dopo la Scintilla della Trascendenza' : 'Epithets: effects after Spark Transcendence'}
                                    {character.exemplarIkons?.epithetReady && <span className="active-indicator"> <Icon name="sparkles" /> {language === 'it' ? 'pronti' : 'ready'}</span>}
                                </h4>
                                {epithetEffects.map(eff => (
                                    <div key={eff.id} className="spark-epithet">
                                        <strong>{language === 'it' ? eff.nameIt : eff.name}:</strong>{' '}
                                        {language === 'it' ? eff.summaryIt : eff.summary}
                                        {eff.selfTempHp !== undefined && (
                                            <button
                                                className="btn-secondary"
                                                disabled={!character.exemplarIkons?.epithetReady}
                                                onClick={() => onCharacterUpdate(grantTimedTempHp(character, eff.selfTempHp!, 'exemplar-epithet', 'turn-start'))}
                                            >
                                                {language === 'it' ? `Applica ${eff.selfTempHp} PF temporanei` : `Apply ${eff.selfTempHp} temp HP`}
                                            </button>
                                        )}
                                        {eff.tenMinuteImmunity && (
                                            <label>
                                                {' '}<input
                                                    type="checkbox"
                                                    checked={!!character.exemplarIkons?.epithetUsed?.[eff.id]}
                                                    onChange={e => onCharacterUpdate(setEpithetUsed(character, eff.id, e.target.checked))}
                                                />{' '}
                                                {language === 'it' ? 'usato (bersaglio immune 10 min)' : 'used (target immune 10 min)'}
                                            </label>
                                        )}
                                    </div>
                                ))}
                                <button className="btn-secondary" onClick={() => onCharacterUpdate(clearEpithetUsed(character))}>
                                    {language === 'it' ? 'Azzera le spunte «usato»' : 'Clear the «used» ticks'}
                                </button>
                            </div>
                        )}

                        {dominionEnergizedOptions && (
                            <label className="spark-epithet-energized">
                                {language === 'it' ? `${featLabel('energized-spark')} dall'epiteto di dominio:` : 'Energized Spark from the dominion epithet:'}{' '}
                                <select
                                    value={character.exemplarEpithets?.energizedChoice ?? ''}
                                    onChange={e => onCharacterUpdate(setEpithetEnergizedChoice(character, e.target.value || undefined))}
                                >
                                    <option value="">{language === 'it' ? '— scegli —' : '— choose —'}</option>
                                    {dominionEnergizedOptions.map(tr => <option key={tr} value={tr}>{traitText(tr)}</option>)}
                                </select>
                            </label>
                        )}

                        {getEnergizedSparkTraits(character).length > 0 && (
                            <label className="spark-energized">
                                {language === 'it' ? `${featLabel('energized-spark')} attiva (danno spirituale):` : 'Active Energized Spark (spirit damage):'}{' '}
                                <select
                                    value={character.exemplarIkons?.energizedType ?? ''}
                                    onChange={e => onCharacterUpdate(setEnergizedType(character, e.target.value || undefined))}
                                >
                                    <option value="">{language === 'it' ? 'Spirito (nessuno)' : 'Spirit (none)'}</option>
                                    {getEnergizedSparkTraits(character).map(tr => (
                                        <option key={tr} value={tr}>{traitText(tr)}</option>
                                    ))}
                                </select>
                            </label>
                        )}

                        {getSanctifiedSoulTrait(character) && (
                            <p className="spark-sanctified">
                                {language === 'it'
                                    ? `${featLabel('sanctified-soul')}: il personaggio ha il tratto ${getSanctifiedSoulTrait(character) === 'holy' ? 'sacro' : 'sacrilego'}; i Colpi con ${getClassFeatureNameIt('Spirit Striking') ?? 'Spirit Striking'} e le abilità di Esemplare che infliggono danno spirituale sono «santificati»${getActiveEnergizedType(character) ? ` (sospeso: ${featLabel('energized-spark')} attiva)` : ''}.`
                                    : `Sanctified Soul: your character has the ${getSanctifiedSoulTrait(character)} trait; Spirit Striking Strikes and exemplar abilities dealing spirit damage are sanctified${getActiveEnergizedType(character) ? ' (suspended: Energized Spark active)' : ''}.`}
                            </p>
                        )}

                        {usableIkons.some(id => getIkonById(id)?.type === 'weapon') && (
                            <div className="spark-weapon-links">
                                <h4>{language === 'it' ? 'Arma legata agli ikon d’arma' : 'Weapon linked to weapon ikons'}</h4>
                                {usableIkons.filter(id => getIkonById(id)?.type === 'weapon').map(id => {
                                    // Una voce per ogni voce dello zaino che l'«Usage» dell'ikon ammette; un legame che non vale piu' resta scritto
                                    // Il Pugno non e' una voce dello zaino: si offre solo agli ikon che ammettono il suo Colpo senz'armi
                                    const options = [
                                        ...(ikonAdmitsFist(character, id) ? [{ value: FIST_WEAPON_ID, label: t('weapons.fist') }] : []),
                                        ...getGrantedUnarmedStrikes(character).filter(w => w.category === 'unarmed' && ikonAdmitsWeapon(id, w))
                                            .map(w => ({ value: w.id, label: language === 'it' ? w.nameIt || w.name : w.name })),
                                        ...getInventoryEntryOptions(getIkonWeaponOptions(character, id), language),
                                    ];
                                    const linked = character.exemplarIkons?.weaponItems?.[id] ?? '';
                                    const stale = linked && !options.some(o => o.value === linked) ? linked : '';
                                    const staleEntry = stale ? resolveDesignated(character, stale) : undefined;
                                    return (
                                        <label key={id} className="spark-weapon-link">
                                            {getIkonName(getIkonById(id)!, language)}{' '}
                                            <select
                                                value={linked}
                                                onChange={e => onCharacterUpdate(setIkonWeaponItem(character, id, e.target.value || undefined))}
                                            >
                                                <option value="">{language === 'it' ? '— nessuna —' : '— none —'}</option>
                                                {options.map(o => (
                                                    <option key={o.value} value={o.value}>{o.label}</option>
                                                ))}
                                                {stale && (
                                                    <option value={stale} disabled>
                                                        {stale === FIST_WEAPON_ID ? `${t('weapons.fist')} (${t('boundWeapon.notAllowed')})`
                                                            : staleEntry ? `${getInventoryItemName(staleEntry, language)} (${t('boundWeapon.notAllowed')})` : t('boundWeapon.gone')}
                                                    </option>
                                                )}
                                            </select>
                                            {/* A narrow screen cuts the closed menu: the copy number stays readable here */}
                                            {options.filter(o => o.value === linked && / · \d+$/.test(o.label)).map(o => <React.Fragment key={o.value}><br /><small>{o.label}</small></React.Fragment>)}
                                        </label>
                                    );
                                })}
                            </div>
                        )}

                        {ownedImbues.length > 0 && (
                            <div className="spark-imbues">
                                <h4>{language === 'it' ? 'Talenti impressi negli ikon' : 'Feats imbued in ikons'}</h4>
                                {ownedImbues.map(def => {
                                    const eligible = getEligibleImbueIkons(character, def);
                                    return (
                                        <label key={def.slug} className="spark-imbue">
                                            {featLabel(def.slug)}{' '}
                                            <select
                                                value={getImbuedIkonId(character, def) ?? ''}
                                                onChange={e => onCharacterUpdate(setImbue(character, def.slug, e.target.value || undefined))}
                                            >
                                                <option value="">{language === 'it' ? '— non impresso —' : '— not imbued —'}</option>
                                                {eligible.map(id => (
                                                    <option key={id} value={id}>{getIkonName(getIkonById(id)!, language)}</option>
                                                ))}
                                            </select>
                                        </label>
                                    );
                                })}
                                {ownedImbues.some(d => d.slug === 'twin-stars') && (
                                    <label className="spark-imbue">
                                        <input
                                            type="checkbox"
                                            checked={!!character.exemplarIkons?.twinSplit}
                                            onChange={e => onCharacterUpdate(setTwinSplit(character, e.target.checked))}
                                        />{' '}
                                        {featLabel('twin-stars')}: {language === 'it'
                                            ? 'ikon diviso in due copie gemelle (tratto Gemella; l’immanenza vale per entrambe)'
                                            : 'ikon split into two twin copies (twin trait; immanence applies to both)'}
                                    </label>
                                )}
                                {ownedImbues.some(d => d.slug === 'mated-birds-in-paired-flight') && (
                                    <label className="spark-imbue">
                                        {featLabel('mated-birds-in-paired-flight')} ({language === 'it' ? 'secondo ikon della coppia' : 'second ikon of the pair'}){' '}
                                        <select
                                            value={character.exemplarIkons?.imbues?.['mated-birds-in-paired-flight:2'] ?? ''}
                                            onChange={e => onCharacterUpdate(setImbue(character, 'mated-birds-in-paired-flight:2', e.target.value || undefined))}
                                        >
                                            <option value="">{language === 'it' ? '— nessuno —' : '— none —'}</option>
                                            {usableIkons.filter(id => getIkonById(id)?.type === 'weapon').map(id => (
                                                <option key={id} value={id}>{getIkonName(getIkonById(id)!, language)}</option>
                                            ))}
                                        </select>
                                    </label>
                                )}
                                {ownedImbues.some(d => d.slug === 'warped-by-rage') && (
                                    <label className="spark-warped-forgo">
                                        <input
                                            type="checkbox"
                                            checked={!!character.exemplarIkons?.warpedForgone}
                                            onChange={e => onCharacterUpdate({ ...character, exemplarIkons: { selectedIkons: [], ...character.exemplarIkons, warpedForgone: e.target.checked } })}
                                        />{' '}
                                        {language === 'it'
                                            ? 'Distorto dalla Furia: rinuncio all\'effetto di Ingrandire (ikon del corpo potenziato)'
                                            : 'Warped by Rage: forgo the Enlarge effect (body ikon empowered)'}
                                    </label>
                                )}
                                <p className="spark-imbue-active">
                                    <strong>{language === 'it' ? 'Immanenze impresse attive:' : 'Active imbued immanences:'}</strong>{' '}
                                    {activeImbues.length > 0
                                        ? activeImbues.map(a => featLabel(a.def.slug)).join(', ')
                                        : (language === 'it' ? 'nessuna' : 'none')}
                                </p>
                            </div>
                        )}

                        <div className="spark-all-ikons">
                            <h4>{language === 'it' ? 'Ikon selezionati' : 'Selected Ikons'}</h4>
                            {ikonsSummary.selected.map(ikon => {
                                const usable = usableIkons.includes(ikon.id);
                                const isActive = usable && ikon.id === sparkIkon?.id;
                                // Non `disabled` (fuori dal Tab, motivo non annunciato): resta focusabile, aria-disabled + motivo collegato
                                const reasonId = `exemplar-ikon-reason-${ikon.id}`;
                                return (
                                    <React.Fragment key={ikon.id}>
                                        <button
                                            className={`ikon-selectable ${isActive ? 'active' : ''}`}
                                            aria-disabled={usable ? undefined : true}
                                            aria-describedby={usable ? undefined : reasonId}
                                            title={usable ? undefined : ikonLockedText}
                                            onClick={() => { if (usable) handleSetActiveIkon(ikon.id); }}
                                        >
                                            <span className="ikon-icon"><Icon name={getIkonIcon(ikon)} /></span>
                                            <span className="ikon-name">{getIkonName(ikon, language)}</span>
                                            {isActive && (
                                                <span className="active-indicator"><Icon name="sparkles" label={language === 'it' ? 'Attiva' : 'Active'} /></span>
                                            )}
                                        </button>
                                        {!usable && <span id={reasonId} className="exemplar-sr-only">{ikonLockedText}</span>}
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Feats Tab */}
                {activeTab === 'feats' && (
                    <div className="feats-list">
                        {exemplarFeats.length > 0 ? (
                            exemplarFeats.map((featName, index) => (
                                <div key={index} className="feat-item">
                                    <span className="feat-name">{featName}</span>
                                </div>
                            ))
                        ) : (
                            <p className="no-feats">
                                {language === 'it'
                                    ? 'Nessun talento dell\'Esemplare selezionato.'
                                    : 'No Exemplar feats selected.'}
                            </p>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
