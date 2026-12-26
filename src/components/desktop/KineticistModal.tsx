/**
 * Kineticist Class Management Modal
 * Shows the gate(s), Gate's Threshold choices (junctions), kinetic aura and the impulses the character knows.
 */

import React, { useMemo, useState } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import '../../styles/kineticist-modal.css';
import { DetailModal } from './DetailModal';
import { Character } from '../../types/character';
import { getKineticistElements } from '../../utils/kineticistElements';
import { getActiveFeats } from '../../utils/featSlotUsage';
import { getKineticistPlanChoices } from '../../utils/kineticistPlanChoices';
import { migrateKineticistPlanChoices } from '../../utils/kineticistPlanMigration';
import { getFeats } from '../../data/pf2e-loader';
import { calculateClassDCWithConditions, normalizeKeyAbilityOptions } from '../../utils/classProficiency';
import { getFeatDisplayName } from '../../utils/featDisplayName';
import { getKineticistReminders } from '../../utils/kineticistReminders';

interface KineticistModalProps {
    isOpen: boolean;
    onClose: () => void;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

type ModalTab = 'overview' | 'impulses';

export const KineticistModal: React.FC<KineticistModalProps> = ({ isOpen, onClose, character }) => {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');
    const migrated = useMemo(() => migrateKineticistPlanChoices(character), [character]);
    const gateElements = useMemo(() => getKineticistElements(character), [character]);
    const thresholds = useMemo(() => getKineticistPlanChoices(character, { t, language, getName })
        .filter(slot => slot.id.startsWith('kinetic-threshold-') && slot.level <= character.level), [character, t, language, getName]);

    const impulses = useMemo(() => {
        const all = getFeats();
        const level = character.level || 1;
        // Solo i talenti attivi: con Archetipo Gratuito spento un impulso in uno slot d'archetipo non si conosce
        return getActiveFeats(character)
            .filter(f => f.level <= level)
            .map(f => all.find(d => d.id === f.featId || d.rawId === f.featId))
            .filter((d): d is NonNullable<typeof d> => !!d && d.traits.includes('impulse'));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- getActiveFeats legge solo feats e variantRules
    }, [character.feats, character.variantRules, character.level]);

    const reminders = useMemo(() => getKineticistReminders(character), [character]);

    const classDC = useMemo(() => calculateClassDCWithConditions(character, normalizeKeyAbilityOptions(['con'])), [character]);

    if (!isOpen) return null;

    const elementLabel = (el: string) => t(`traits.${el}`);
    const gateKind = migrated.kineticistGateMode === 'dual' ? t('kineticistModal.dualGate') : t('kineticistModal.singleGate');

    return (
        <DetailModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('kineticistModal.title')}
            subtitle={activeTab === 'overview' ? t('kineticistModal.overview') : t('kineticistModal.impulses')}
            actions={<div className="modal-actions"><button className="btn-primary" onClick={onClose}>{t('actions.close') || 'Close'}</button></div>}
        >
            <div className="kineticist-modal-content">
                <div className="kineticist-tabs">
                    <button className={`kineticist-tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
                        {t('kineticistModal.overview')}
                    </button>
                    <button className={`kineticist-tab ${activeTab === 'impulses' ? 'active' : ''}`} onClick={() => setActiveTab('impulses')}>
                        {t('kineticistModal.impulses')} <span className="badge">({impulses.length})</span>
                    </button>
                </div>

                {activeTab === 'overview' && (
                    <div className="kineticist-overview">
                        <h3>{t('kineticistModal.gate')}: {gateElements.length > 0 ? gateKind : t('kineticistModal.notSelected')}</h3>
                        {gateElements.length > 0 && (
                            <div className="kineticist-elements">
                                {gateElements.map(el => <span key={el} className="kineticist-element">{elementLabel(el)}</span>)}
                            </div>
                        )}
                        {(migrated.kineticistJunctions?.baseJunctions || []).map(id => <p key={id}><strong>{t('kineticist.impulseJunction')}: </strong>{elementLabel(id.split('_')[0])}</p>)}
                        {thresholds.length > 0 && (
                            <>
                                <h4>{t('kineticistModal.threshold')}</h4>
                                <ul>
                                    {thresholds.map(slot => <li key={slot.id}>{t('kineticistModal.lvAbbr')} {slot.level} — {slot.prompt}: {slot.options.find(o => o.value === slot.value)?.label || slot.valueLabel || slot.value || t('choice.notChosen')}</li>)}
                                </ul>
                            </>
                        )}
                        <p>{t('builder.choicesInPlan')}</p>
                        <h4>{t('kineticistModal.aura')}</h4>
                        <p>
                            {t('kineticistModal.auraText')}
                        </p>
                        {classDC && (
                            <p>
                                <strong>{t('kineticistModal.classDC')}:</strong> {classDC.value}
                            </p>
                        )}
                        {reminders.length > 0 && (
                            <>
                                <h4>{t('kineticistModal.remindersTitle')}</h4>
                                <p><em>{t('kineticistModal.remindersHint')}</em></p>
                                <ul>
                                    {reminders.map(r => (
                                        <li key={r.id}>
                                            {t(`kineticistReminder.${r.id}`)}
                                            {r.value !== undefined && ` ${r.id === 'elementalFamiliar' && r.value >= 0 ? '+' : ''}${r.value}`}
                                            {r.id === 'elementalApotheosis' && r.elements && r.elements.length > 0 && ` ${r.elements.map(elementLabel).join(', ')}`}
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </div>
                )}

                {activeTab === 'impulses' && (
                    <div className="kineticist-impulses">
                        {impulses.length === 0 ? (
                            <p>{t('kineticistModal.noImpulses')}</p>
                        ) : (
                            <ul>
                                {impulses.map(f => (
                                    <li key={f.id}>
                                        <strong>{getFeatDisplayName(f.id, language)}</strong>
                                        <span className="kineticist-impulse-level"> {t('kineticistModal.lvAbbr')} {f.level}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        </DetailModal>
    );
};
