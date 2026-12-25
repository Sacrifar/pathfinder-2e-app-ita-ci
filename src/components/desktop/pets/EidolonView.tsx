import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { Character, EidolonAttribute, EidolonData, Pet, FamiliarData, AnimalCompanionData } from '../../../types/character';
import { getEidolonById, EIDOLON_BOOST_LEVELS, EIDOLON_BOOSTS_PER_LEVEL } from '../../../data/pets';
import { skills as skillDefinitions } from '../../../data/skills';
import { calculateEidolonStats, type PetCombatStats } from '../../../utils/petStats';
import { eidolonListedSkillsTrained } from '../../../utils/eidolonSkills';
import { getEidolonCardSkills, getEidolonCardTradition } from '../../../utils/summonerSpells';
import { EidolonOptions } from '../EidolonOptions';

type PetDataView = FamiliarData & AnimalCompanionData & EidolonData;

const EIDOLON_ATTRIBUTES: EidolonAttribute[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

interface EidolonViewProps {
    pet: Pet;
    character: Character;
    eidolonStats: NonNullable<ReturnType<typeof calculateEidolonStats>>;
    /** Il blocco «Statistiche / Attacchi» condiviso con le altre schede (resta nel pannello) */
    renderCombatDetails: (stats: PetCombatStats, showAC: boolean) => React.ReactNode;
    onEidolonChange: (petId: string, patch: Partial<EidolonData>) => void;
    onBoostToggle: (petId: string, boostLevel: number, attribute: EidolonAttribute) => void;
}

/** Corpo della scheda dell'eidolon di PetsPanel (lotto C5b, estratto senza cambiare il markup) */
export const EidolonView: React.FC<EidolonViewProps> = ({ pet, character, eidolonStats, renderCombatDetails, onEidolonChange, onBoostToggle }) => {
    const { t, language } = useLanguage();
    return (
        <div className="eidolon-view">
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
                gap: '12px',
                marginBottom: '12px',
            }}>
                <div style={{
                    background: 'var(--bg-secondary, #2a2a2a)',
                    border: '1px solid var(--border-primary, #333)',
                    borderRadius: '8px',
                    padding: '12px',
                    textAlign: 'center',
                }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #888)', marginBottom: '4px' }}>
                        {t('pets.level') || 'Level'}
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--text-primary, #fff)' }}>
                        {eidolonStats.level}
                    </div>
                </div>
                <div style={{
                    background: 'var(--bg-secondary, #2a2a2a)',
                    border: '1px solid var(--border-primary, #333)',
                    borderRadius: '8px',
                    padding: '12px',
                    textAlign: 'center',
                }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #888)', marginBottom: '4px' }}>
                        {t('pets.hp') || 'HP'}
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary, #fff)' }}>
                        {eidolonStats.hitPoints.current} / {eidolonStats.hitPoints.max}
                    </div>
                </div>
                <div style={{
                    background: 'var(--bg-secondary, #2a2a2a)',
                    border: '1px solid var(--border-primary, #333)',
                    borderRadius: '8px',
                    padding: '12px',
                    textAlign: 'center',
                }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #888)', marginBottom: '4px' }}>
                        {t('pets.ac') || 'AC'}
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--text-primary, #fff)' }}>
                        {eidolonStats.armorClass}
                    </div>
                </div>
            </div>

            {/* Shared HP pool: damage and healing go through the summoner's HP */}
            <div style={{
                marginBottom: '12px',
                padding: '12px',
                background: 'var(--bg-secondary, #2a2a2a)',
                border: '1px solid var(--border-primary, #333)',
                borderRadius: '8px',
                fontSize: '13px',
                color: 'var(--text-primary, #fff)',
            }}>
                {t('pets.eidolon.sharesHP') || 'Shares HP with Summoner'}
            </div>

            {(() => {
                // Tradition and the two skills the summoner is trained in (official and custom eidolons).
                // The skills are claimed only once the card's own ranks say so (QA n248: with the eidolon choice still
                // empty the summoner is not trained in them yet, and the card listed them «Untrained»)
                const template = getEidolonById((pet.data as EidolonData).type);
                if (!template) return null;
                const listed = getEidolonCardSkills(character, template.id); // the dragon adds the skill of its tradition
                const showSkills = eidolonListedSkillsTrained(listed, eidolonStats.skills);
                const tradition = getEidolonCardTradition(character, template.id);
                if (!tradition && !showSkills) return null;
                const skillLabel = (skill: string) => {
                    const def = skillDefinitions.find(d => d.id === skill.toLowerCase() || d.name.toLowerCase() === skill.toLowerCase());
                    return def ? (language === 'it' ? def.nameIt : def.name) : skill;
                };
                return (
                    <div className="eidolon-tradition-skills" style={{ fontSize: '12px', color: 'var(--text-secondary, #888)', marginBottom: '8px' }}>
                        {tradition && <span>{t('pets.eidolon.tradition')}: {t(`traditions.${tradition}`)}</span>}
                        {tradition && showSkills && ' · '}
                        {showSkills && <span>{t('pets.eidolon.trainedSkills')}: {listed.map(skillLabel).join(', ')}</span>}
                    </div>
                );
            })()}

            {renderCombatDetails(eidolonStats, false)}

            <EidolonOptions
                character={character}
                data={pet.data as EidolonData}
                shrinkSizes={eidolonStats.shrinkSizes ?? []}
                weightyEligible={eidolonStats.weightyEligible ?? []}
                templateId={(pet.data as EidolonData).type}
                onChange={patch => onEidolonChange(pet.id, patch)}
            />
            {/* The Ostentatious Arrival reminder left by Manifest: the same object the chip of the Spells tab reads (no second state) */}
            {character.arrivalReminder && !character.castSpellshapeSpell && (
                <p className="wizard-spellshape-reminder" data-testid="eidolon-arrival-reminder">
                    {language === 'it' ? character.arrivalReminder.it : character.arrivalReminder.en}
                </p>
            )}

            {/* Ability boosts at 5th, 10th, 15th and 20th level, up to the summoner's level */}
            {EIDOLON_BOOST_LEVELS.some(boostLevel => boostLevel <= eidolonStats.level) && (
                <div style={{ marginTop: '12px' }}>
                    <h4 style={{
                        margin: '0 0 8px 0',
                        fontSize: '14px',
                        color: 'var(--text-secondary, #888)',
                    }}>
                        {t('pets.eidolon.boosts')}
                    </h4>
                    {EIDOLON_BOOST_LEVELS.filter(boostLevel => boostLevel <= eidolonStats.level).map(boostLevel => {
                        const chosen = (pet.data as PetDataView).abilityBoosts?.[boostLevel] ?? [];
                        return (
                            <div key={boostLevel} style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary, #888)', minWidth: '90px' }}>
                                    {t('pets.level')} {boostLevel} ({chosen.length}/{EIDOLON_BOOSTS_PER_LEVEL})
                                </span>
                                {EIDOLON_ATTRIBUTES.map(attribute => {
                                    const selected = chosen.includes(attribute);
                                    const full = !selected && chosen.length >= EIDOLON_BOOSTS_PER_LEVEL;
                                    return (
                                        <button
                                            key={attribute}
                                            type="button"
                                            disabled={full}
                                            aria-pressed={selected}
                                            onClick={() => onBoostToggle(pet.id, boostLevel, attribute)}
                                            style={{
                                                padding: '4px 8px',
                                                fontSize: '12px',
                                                background: selected
                                                    ? 'var(--color-primary, #3b82f6)'
                                                    : 'var(--bg-secondary, #2a2a2a)',
                                                border: '1px solid var(--border-primary, #333)',
                                                borderRadius: '6px',
                                                color: selected ? 'white' : 'var(--text-primary, #fff)',
                                                cursor: full ? 'not-allowed' : 'pointer',
                                                opacity: full ? 0.5 : 1,
                                            }}
                                        >
                                            {t(`stats.${attribute}`)}
                                        </button>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
