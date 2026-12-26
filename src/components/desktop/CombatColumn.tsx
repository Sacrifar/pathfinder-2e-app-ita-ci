import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useMemo, useState } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { classes } from '../../data';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import type { Character } from '../../types/character';
import { InitiativeSkillSelector } from '../common/InitiativeSkillSelector';
import { useInitiativeRoll } from '../../hooks/useInitiativeRoll';
import type { SkillDisplay } from '../../types/skill';
import { applyArmedModifiers, type ExistingBonuses } from '../../utils/optionalRollStore';
import { buildCheckRollDegree, staticCheckDegreeRules } from '../../utils/checkRollDegree';
import { getSkillConditionExisting } from '../../utils/conditionModifiers';
import { isMythicCharacter } from '../../utils/mythic';
import { getSkillNameEn } from '../../data/translations';

interface ClassDCDisplay {
    classType: string;
    value: number;
}

interface CombatColumnProps {
    heroPoints: number;
    classDC?: number | ClassDCDisplay[];
    perception: number;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    skills: SkillDisplay[];
    phoneSkills?: boolean;
    initiativeSkills?: SkillDisplay[];
    /** Character buffs already counted in the displayed skill and perception values */
    buffs?: ExistingBonuses;
    onSkillClick?: (skillName: string) => void;
    onHeroPointChange?: (newHeroPoints: number) => void;
}

const HERO_POINT_MAX = 3;

/**
 * I tre pallini dei Punti Eroe: ciascuno e' un `button` con nome accessibile («Punto eroe 1 di 3») e `aria-pressed`.
 * L'area di tocco e' piu' grande del pallino (`.hero-point-icon::after` in desktop.css; 44 px sul telefono, mobile-character-sheet.css).
 */
export const HeroPointDots: React.FC<{
    heroPoints: number;
    onClick: (index: number) => void;
    interactive: boolean;
    t: (key: string) => string;
    /** Mythic Points take the place of Hero Points (utils/mythic.ts): same counter, other name */
    mythic?: boolean;
}> = ({ heroPoints, onClick, interactive, t, mythic }) => (
    <div className="hero-points-icons">
        {Array.from({ length: HERO_POINT_MAX }, (_unused, i) => (
            <button
                key={i}
                type="button"
                className={`hero-point-icon ${i < heroPoints ? 'filled' : 'empty'} ${interactive ? 'clickable' : ''}`}
                aria-label={t(mythic ? 'stats.mythicPointN' : 'stats.heroPointN').replace('{n}', String(i + 1)).replace('{max}', String(HERO_POINT_MAX))}
                aria-pressed={i < heroPoints}
                disabled={!interactive}
                onClick={() => onClick(i)}
            />
        ))}
    </div>
);

const getLocalizedSkillName =(skill: SkillDisplay, language: string): string =>
    language === 'it' && skill.nameIt ? skill.nameIt : getSkillNameEn(skill.name);

// Componente memoizzato per render singolo skill
const SkillItem = React.memo<{
    skill: SkillDisplay;
    phoneSkills: boolean;
    t: (key: string) => string;
    language: string;
    formatModifier: (val: number) => string;
    getProficiencyIcon: (prof: string) => string;
    getProficiencyColor: (prof: string) => string;
    onSkillClick?: (skillName: string) => void;
    onSkillRoll?: (skill: SkillDisplay) => void;
}>(({ skill, phoneSkills, t, language, formatModifier, getProficiencyIcon, getProficiencyColor, onSkillClick, onSkillRoll }) => {
    const displayName = getLocalizedSkillName(skill, language);
    return (
        <div className="skill-item-wrapper">
            <div
                className={`skill-item ${onSkillClick ? 'clickable' : ''}`}
                onClick={onSkillClick && (() => onSkillClick(skill.name))}
            >
                {phoneSkills && onSkillClick ? <button className="skill-name" type="button" aria-haspopup="dialog">
                    {displayName}
                    {skill.assurance !== undefined &&
                        <small className="mobile-assurance">{t('mobileSheet.assurance')} {skill.assurance}</small>}
                </button> : <span className="skill-name">{displayName}</span>}
                <div className="skill-modifier-container">
                    <span
                        className="skill-proficiency"
                        style={{ color: getProficiencyColor(skill.proficiency) }}
                    >
                        {getProficiencyIcon(skill.proficiency)}
                    </span>
                    <span className="skill-modifier">{formatModifier(skill.modifier)}</span>
                </div>
            </div>
            {onSkillRoll && (
                <button
                    className="skill-dice-btn"
                    onClick={() => onSkillRoll(skill)}
                    title={`${t('dice.roll')} ${displayName}`}
                    aria-label={`${t('dice.roll')} ${displayName}`}
                >
                    <Icon name="dice-d20" size={18} />
                </button>
            )}
        </div>
    );
});

SkillItem.displayName = 'SkillItem';

export const CombatColumn: React.FC<CombatColumnProps> = React.memo(({
    heroPoints,
    classDC,
    perception,
    character,
    onCharacterUpdate,
    skills,
    phoneSkills = false,
    initiativeSkills = skills,
    buffs = [],
    onSkillClick,
    onHeroPointChange,
}) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const traditionName = (type: string) => {
        const label = t(`traditions.${type.toLowerCase()}`);
        if (!label.startsWith('traditions.')) return label;
        const cls = classes.find(c => c.name.toLowerCase() === type.toLowerCase());
        return cls ? getName(cls) : type.charAt(0).toUpperCase() + type.slice(1);
    };
    const { rollDice } = useDiceRoller();
    const mythic = useMemo(() => isMythicCharacter(character), [character]);

    const initiativeRoll = useInitiativeRoll(character, perception, initiativeSkills, onCharacterUpdate);
    const [showManualModal, setShowManualModal] = useState(false);
    useBackToClose(showManualModal, () => setShowManualModal(false));

    const [manualD20, setManualD20] = useState('');
    const [manualTotal, setManualTotal] = useState('');

    const formatModifier = useMemo(() => (value: number) => {
        return value >= 0 ? `+${value}` : `${value}`;
    }, []);

    // Handle dice rolls for perception and initiative
    const handlePerceptionRoll = () => {
        const armed = applyArmedModifiers('perception', perception, buffs); // perception already includes the buffs
        const formula = `1d20${armed.modifier >= 0 ? '+' : ''}${armed.modifier}`;
        // The dice window shows the outcome against a typed DC, with the armed degree ticks (Disillusionment...) applied
        rollDice(formula, `${t('dice.perceptionCheck') || 'Perception Check'}${armed.labelSuffix}`, { labelParts: [{ k: 'dice.perceptionCheck' }, { s: armed.labelSuffix }], degreeRoll: buildCheckRollDegree(armed.used, 'dc', staticCheckDegreeRules(character, 'perception')) });
    };

    const handleInitiativeRoll = initiativeRoll.roll;
    const armedInitMod = initiativeRoll.modifier;

    const handleManualD20Change = (v: string) => {
        setManualD20(v);
        const num = Number(v);
        if (v.trim() && Number.isInteger(num)) {
            setManualTotal(String(num + armedInitMod));
        } else {
            setManualTotal('');
        }
    };

    const handleManualTotalChange = (v: string) => {
        setManualTotal(v);
        const num = Number(v);
        if (v.trim() && Number.isInteger(num)) {
            setManualD20(String(num - armedInitMod));
        } else {
            setManualD20('');
        }
    };

    const handleConfirmManualRoll = () => {
        const tot = Number(manualTotal);
        const actualD20 = Number(manualD20);
        if (!manualTotal.trim() || !Number.isInteger(tot) || !Number.isInteger(actualD20)
            || actualD20 < 1 || actualD20 > 20 || tot !== actualD20 + armedInitMod || !initiativeRoll.canRoll) return;
        initiativeRoll.record(tot, actualD20);
        setShowManualModal(false);
    };

    // Handle skill roll
    const handleSkillRoll = (skill: SkillDisplay) => {
        const rollSelector = `skill-${skill.name.toLowerCase().replace(/\s+/g, '-')}`;
        const armed = applyArmedModifiers(rollSelector, skill.modifier, [...buffs, ...getSkillConditionExisting(character, skill.ability)]);
        const formula = `1d20${armed.modifier >= 0 ? '+' : ''}${armed.modifier}`;
        const skillName = getLocalizedSkillName(skill, language);
        // Italian puts the skill after the noun ("Prova di Acrobazia"): bilingual parts with an empty side keep the order per viewer
        const label = language === 'it' ? `Prova di ${skillName}` : `${skillName} Check`;
        rollDice(formula, `${label}${armed.labelSuffix}`, { labelParts: [{ en: '', it: 'Prova di ' }, { en: getSkillNameEn(skill.name), it: skill.nameIt || getLocalizedSkillName(skill, 'it') }, { en: ' Check', it: '' }, { s: armed.labelSuffix }], degreeRoll: buildCheckRollDegree(armed.used, 'dc', staticCheckDegreeRules(character, rollSelector)) });
    };

    const getProficiencyIcon = useMemo(() => (proficiency: string) => {
        switch (proficiency) {
            case 'untrained': return t('prof.short.untrained');
            case 'trained': return t('prof.short.trained');
            case 'expert': return t('prof.short.expert');
            case 'master': return t('prof.short.master');
            case 'legendary': return t('prof.short.legendary');
            default: return t('prof.short.untrained');
        }
    }, [t]);

    const getProficiencyColor = useMemo(() => (proficiency: string) => {
        switch (proficiency) {
            case 'untrained': return 'var(--prof-untrained)';
            case 'trained': return 'var(--prof-trained)';
            case 'expert': return 'var(--prof-expert)';
            case 'master': return 'var(--prof-master)';
            case 'legendary': return 'var(--prof-legendary)';
            default: return 'var(--prof-untrained)';
        }
    }, []);

    // Handle hero point click with cascade behavior
    const handleHeroPointClick = (clickedIndex: number) => {
        if (!onHeroPointChange) return;

        // If clicking on a filled dot, empty it and all dots after it (cascade off)
        // If clicking on an empty dot, fill it and all dots before it (cascade on)
        if (clickedIndex < heroPoints) {
            // Clicking a filled dot - cascade off (empty this and all after)
            onHeroPointChange(clickedIndex);
        } else {
            // Clicking an empty dot - cascade on (fill this and all before)
            onHeroPointChange(clickedIndex + 1);
        }
    };

    return (
        <div className="combat-column">
            {/* Status & DCs */}
            <div className="status-box">
                <div className="hero-points-display">
                    <span className="status-label">{t(mythic ? 'stats.mythicPoints' : 'stats.heroPoints') || 'HP'}</span>
                    <HeroPointDots heroPoints={heroPoints} onClick={handleHeroPointClick} interactive={Boolean(onHeroPointChange)} t={t} mythic={mythic} />
                </div>
                {classDC && (
                    <>
                        {typeof classDC === 'number' ? (
                            <div className="class-dc-display">
                                <span className="status-label">{t('stats.classDC') || 'Class DC'}</span>
                                <span className="dc-value">{classDC}</span>
                            </div>
                        ) : (
                            classDC.map((dc) => (
                                <div key={dc.classType} className="class-dc-display">
                                    <span className="status-label">
                                        {t('ui.classDCOf').replace('{name}', traditionName(dc.classType))}
                                    </span>
                                    <span className="dc-value">{dc.value}</span>
                                </div>
                            ))
                        )}
                    </>
                )}
                <div
                    className="perception-display rollable"
                    onClick={handlePerceptionRoll}
                    title={t('ui.rollPerception')}
                    style={{ cursor: 'pointer' }}
                >
                    <span className="status-label">{t('stats.perception')}</span>
                    <span className="perception-value">{formatModifier(perception)}</span>
                </div>
                <InitiativeSkillSelector character={character} onCharacterUpdate={onCharacterUpdate} />
                <div
                    className="initiative-display rollable"
                    onClick={handleInitiativeRoll}
                    title={initiativeRoll.label}
                    aria-disabled={!initiativeRoll.canRoll}
                    style={{ cursor: 'pointer' }}
                >
                    <span className="status-label">{initiativeRoll.label}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="initiative-value">{initiativeRoll.displayValue}</span>
                        <button
                            type="button"
                            className="initiative-manual-icon-btn"
                            disabled={!initiativeRoll.canRoll || initiativeRoll.fixed}
                            title={t('gm.enterManualInitiative') || 'Inserisci dado fisico a mano'}
                            onClick={(e) => {
                                e.stopPropagation();
                                setManualD20('');
                                setManualTotal('');
                                setShowManualModal(true);
                            }}
                            aria-label={t('gm.enterManualInitiative') || 'Inserisci dado fisico a mano'}
                        >
                            <Icon name="edit" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Skills List */}
            <div className="skills-list-box">
                <h4 className="skills-title">{t('combat.skills')}</h4>
                <div className="skills-list">
                    {skills.map((skill, index) => (
                        <SkillItem
                            key={index}
                            skill={skill}
                            phoneSkills={phoneSkills}
                            t={t}
                            formatModifier={formatModifier}
                            getProficiencyIcon={getProficiencyIcon}
                            getProficiencyColor={getProficiencyColor}
                            onSkillClick={onSkillClick}
                            onSkillRoll={handleSkillRoll}
                            language={language}
                        />
                    ))}
                </div>
            </div>

            {showManualModal && (
                <div className="modal-overlay" onClick={() => setShowManualModal(false)}>
                    <div className="selection-modal" style={{ maxWidth: '420px' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#f6c968' }}><Icon name="edit" /> {initiativeRoll.label}</h3>
                            <button type="button" className="close-btn" onClick={() => setShowManualModal(false)} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                        </div>
                        <div className="modal-content" style={{ padding: '20px' }}>
                            <p style={{ margin: '0 0 16px 0', fontSize: '0.9rem', color: '#9ca3af', lineHeight: 1.4 }}>
                                {t('gm.manualInitiativeHint')}
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', margin: '20px 0', flexWrap: 'wrap' }}>
                                <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#9ca3af' }}>
                                    <span>{t('gm.physicalD20')}</span>
                                    <input
                                        type="number"
                                        min="1"
                                        max="20"
                                        placeholder="d20"
                                        value={manualD20}
                                        onChange={e => handleManualD20Change(e.target.value)}
                                        onKeyDown={e => { if (e.key === 'Enter') handleConfirmManualRoll(); }}
                                        style={{ width: '65px', padding: '8px', fontSize: '1.1rem', textAlign: 'center', borderRadius: '6px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff' }}
                                        autoFocus
                                    />
                                </label>
                                <span style={{ fontSize: '1.2rem', color: '#9ca3af', fontWeight: 'bold' }}>+</span>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#9ca3af' }}>
                                    <span>{t('l10n.modShort')}</span>
                                    <div style={{ padding: '8px 12px', fontSize: '1.1rem', fontWeight: 'bold', borderRadius: '6px', background: 'rgba(212, 154, 55, 0.15)', border: '1px solid rgba(212, 154, 55, 0.3)', color: '#f6c968' }}>
                                        {armedInitMod >= 0 ? `+${armedInitMod}` : armedInitMod}
                                    </div>
                                </div>
                                <span style={{ fontSize: '1.2rem', color: '#9ca3af', fontWeight: 'bold' }}>=</span>
                                <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#9ca3af' }}>
                                    <span>{t('gm.initiativeTotal')}</span>
                                    <input
                                        type="number"
                                        placeholder={t('l10n.totalShort')}
                                        value={manualTotal}
                                        onChange={e => handleManualTotalChange(e.target.value)}
                                        onKeyDown={e => { if (e.key === 'Enter') handleConfirmManualRoll(); }}
                                        style={{ width: '65px', padding: '8px', fontSize: '1.1rem', textAlign: 'center', fontWeight: 'bold', borderRadius: '6px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(212, 154, 55, 0.4)', color: '#f6c968' }}
                                    />
                                </label>
                            </div>
                        </div>
                        <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                            <button type="button" className="btn btn-ghost" onClick={() => setShowManualModal(false)}>
                                {t('actions.cancel')}
                            </button>
                            <button
                                type="button"
                                className="btn btn-primary"
                                disabled={!manualTotal.trim() || !Number.isInteger(Number(manualD20)) || Number(manualD20) < 1 || Number(manualD20) > 20 || !initiativeRoll.canRoll}
                                onClick={handleConfirmManualRoll}
                            >
                                <Icon name="check" /> {t('gm.submitInitiative')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});

CombatColumn.displayName = 'CombatColumn';

export default CombatColumn;
