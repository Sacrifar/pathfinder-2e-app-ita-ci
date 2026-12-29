import { PlanChoiceSummary } from './PlanChoiceSummary';
/**
 * Animal companion tab shared by the Ranger and Druid modals.
 * All numbers come from the rule engine (data/pets.ts) through utils/animalCompanion.ts.
 */

import React, { useMemo } from 'react';
import type { AnimalCompanionData, Character, PetAbility } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { DamageFormula, DamageTypeIcon } from '../common/DamageFormula';
import { PetAttackRolls } from '../common/PetAttackRolls';
import { PetAreaDamageRolls } from '../common/PetAreaDamageRolls';
import { PetHealingRoll } from '../common/PetHealingRoll';
import { petStrikeKey } from '../../utils/petStrikeTicks';
import { petAttackerName } from '../../utils/petAttackerName';
import { getPetPreyView } from '../../utils/rangerFeatEffects';
import { formatDistance } from '../../utils/formatDistance';
import { localizeTrait, strikeTraitText } from '../../utils/traitLabel';
import { customTraitLabel } from '../../utils/customTerms';
import { localizeDefenseType } from '../../utils/defenseTypeLabel';
import {
    fullRestoreCompanion,
    hasCompanionFeat,
    healCompanion,
    resolveCompanion,
    toggleClassCompanionSpecialization,
    updateClassCompanion,
    type CompanionSource,
} from '../../utils/animalCompanion';
import { classCompanionPets } from '../../utils/classCompanionPets';
import { CompanionSpecializations } from './pets/CompanionSpecializations';
import { CompanionMountChoices, CompanionMountEvents } from './pets/CompanionMountControls';
import { MinionEffects } from './MinionEffects';
import { getMinionNumbers, getPetNature } from '../../utils/minionModifiers';
import { companionView } from '../../utils/minionView';
import { defenseText, mergeDefenses, parseOwnResistance, type MinionDefense } from '../../utils/minionDefenses';
import { formatEidolonResistance } from '../../utils/eidolonResistances';

interface ClassCompanionPanelProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    source: CompanionSource;
}

const signed = (value: number): string => (value >= 0 ? `+${value}` : `${value}`);

export const ClassCompanionPanel: React.FC<ClassCompanionPanelProps> = ({ character, onCharacterUpdate, source }) => {
    const { language, t } = useLanguage();
    const isIt = language === 'it';
    const companion = useMemo(() => resolveCompanion(character, source), [character, source]);
    const hasFeat = hasCompanionFeat(character, source);
    const apply = (changes: Partial<Character>) => onCharacterUpdate({ ...character, ...changes });

    const localized = (item: { name: string; nameIt?: string }) => (isIt && item.nameIt ? item.nameIt : item.name);
    const describe = (ability: PetAbility) => (isIt && ability.descriptionIt ? ability.descriptionIt : ability.description);

    if (!hasFeat) {
        return <p className="no-companion">{t('companion.noFeat')}</p>;
    }

    const typePicker = <PlanChoiceSummary character={character} ids={[`companion-${source}-`]} />;

    const card = classCompanionPets(character).find(pet => pet.id === `class-companion-${source}`);
    if (!companion || !card) return <div className="companion-tab">{typePicker}</div>;

    const { template, hitPoints } = companion;
    // Effects, conditions and auras on the companion, as in the Pets tab
    const minionId = `class-companion-${source}`;
    const nature = getPetNature(character, card);
    const numbers = getMinionNumbers(character, minionId, nature);
    const combat = companionView(companion.combat, numbers);
    const gainedText = (d: MinionDefense) => defenseText(d, t, language);
    const defenses = [
        ...mergeDefenses((combat.weaknesses ?? []).map(w => ({ type: w.type, value: w.value, text: `${localizeDefenseType(w.type, t, language)} ${w.value}` })), numbers.defenses.weaknesses, gainedText)
            .map(text => [t('defense.weakness'), text]),
        ...mergeDefenses((combat.resistances ?? []).map(r => parseOwnResistance(r, formatEidolonResistance(r, t, language))), numbers.defenses.resistances, gainedText)
            .map(text => [t('buff.resistanceLabel'), text]),
        ...mergeDefenses([], numbers.defenses.immunities, gainedText).map(text => [t('pets.familiar.immunities'), text]),
    ];
    const abilities = combat.attributes;
    // The Ranger's companion: Hunt Prey and the hunter's edge against the prey (Flurry attacks, Precision dice), from its own ranks, as in the Pets tab
    const prey = source === 'ranger' ? getPetPreyView(character, combat) : undefined;
    const speeds = (['land', 'fly', 'swim', 'climb', 'burrow'] as const)
        .filter(kind => (combat.speed[kind] ?? 0) > 0)
        .map(kind => (kind === 'land' ? formatDistance(combat.speed.land, language) : `${t(`pets.speed.${kind}`)} ${formatDistance(combat.speed[kind] as number, language)}`))
        .join(', ');
    const senses = companion.abilities.filter(ability => ability.kind === 'sense');
    const otherAbilities = companion.abilities.filter(ability => ability.kind !== 'sense');
    const stageLabel = t(`companion.stage.${companion.stage}`) + (companion.specialized ? ` + ${t('companion.stage.specialized')}` : '');

    return (
        <div className="companion-tab">
            <MinionEffects character={character} onCharacterUpdate={onCharacterUpdate} minionId={minionId} nature={nature} name={card.name || localized(template)} />
            <div className="companion-stats">
                <h4 className="subsection-title">
                    {localized(template)}
                    {template.uncommon ? ` (${t('companion.uncommon')})` : ''}
                </h4>
                <div className="stats-grid">
                    <div className="stat-item">
                        <span className="stat-label">{t('companion.stage')}</span>
                        <span className="stat-value">{stageLabel}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">{t('companion.level')}</span>
                        <span className="stat-value">{combat.level}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">{t('pets.animal.size')}</span>
                        <span className="stat-value">{t(`pets.size.${combat.size}`)}</span>
                    </div>
                    {combat.addedTraits && (
                        <div className="stat-item">
                            <span className="stat-label">{t('ui.traits')}</span>
                            <span className="stat-value">{combat.addedTraits.map(trait => localizeTrait(trait, language, t)).join(', ')}</span>
                        </div>
                    )}
                    {defenses.map(([label, value]) => (
                        <div className="stat-item" key={`${label}:${value}`}>
                            <span className="stat-label">{label}</span>
                            <span className="stat-value">{value}</span>
                        </div>
                    ))}
                    <div className="stat-item">
                        <span className="stat-label">{t('pets.hp')}</span>
                        <span className="stat-value">{hitPoints.current} / {hitPoints.max}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">{t('pets.ac')}</span>
                        <span className="stat-value">{combat.armorClass}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">{t('pets.perception')}</span>
                        <span className="stat-value">{signed(combat.perception.modifier)} ({t(`companion.rank.${combat.perception.rank}`)})</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">{t('pets.saves')}</span>
                        <span className="stat-value">
                            {t('companion.save.fortitude')} {signed(combat.saves.fortitude.modifier)},{' '}
                            {t('companion.save.reflex')} {signed(combat.saves.reflex.modifier)},{' '}
                            {t('companion.save.will')} {signed(combat.saves.will.modifier)}
                        </span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">{t('pets.speed')}</span>
                        <span className="stat-value">{speeds}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">{t('companion.attributes')}</span>
                        <span className="stat-value">
                            {t('companion.attr.str')} {signed(abilities.str)}, {t('companion.attr.dex')} {signed(abilities.dex)},{' '}
                            {t('companion.attr.con')} {signed(abilities.con)}, {t('companion.attr.int')} {signed(abilities.int)},{' '}
                            {t('companion.attr.wis')} {signed(abilities.wis)}, {t('companion.attr.cha')} {signed(abilities.cha)}
                        </span>
                    </div>
                </div>

                <CompanionSpecializations
                    pet={card}
                    character={character}
                    companionStats={combat}
                    onChoice={(_id, choice) => apply(updateClassCompanion(character, source, choice))}
                    onToggle={(_pet, id) => apply(toggleClassCompanionSpecialization(character, source, id))}
                />

                <CompanionMountChoices
                    data={card.data as AnimalCompanionData}
                    character={character}
                    maneuver={!!combat.nightTerrorManeuver}
                    onChange={choice => apply(updateClassCompanion(character, source, choice))}
                />

                <div className="companion-hp-controls">
                    <button className="btn-secondary" onClick={() => apply(healCompanion(character, source, -1))}>-1 {t('pets.hp')}</button>
                    <button className="btn-secondary" onClick={() => apply(healCompanion(character, source, 1))}>+1 {t('pets.hp')}</button>
                    <button className="btn-secondary" onClick={() => apply(fullRestoreCompanion(character, source))}>{t('companion.fullRestore')}</button>
                </div>

                <CompanionMountEvents pet={card} character={character} onCharacterUpdate={onCharacterUpdate} />

                <div className="companion-attacks">
                    <h5>{t('pets.attacks')}</h5>
                    {combat.attacks.map(attack => (
                        <div key={attack.name} className="attack-item">
                            {localized(attack)} {signed(attack.attackBonus)}
                            {attack.traits && attack.traits.length > 0 ? ` (${attack.traits.map(trait => customTraitLabel(trait, language, t, template.id, strikeTraitText)).join(', ')})` : ''}
                            {': '}<DamageFormula text={attack.damage} language={language} />{' '}
                            <DamageTypeIcon type={attack.damageType} language={language} />
                            <PetAttackRolls pet={petAttackerName(card.name, template)} attack={attack} level={character.level}
                                flurry={prey?.flurry} preyPrecision={prey?.precision}
                                companion={{ key: petStrikeKey(character.id, card.id), abilities: companion.abilities, stage: companion.stage }} />
                        </div>
                    ))}
                </div>

                <PetAreaDamageRolls character={character} pet={card} stats={{ ...combat, hitPoints, attributes: combat.attributes, abilities: companion.abilities }}
                    attacker={petAttackerName(card.name, template)} />
                <PetHealingRoll abilities={companion.abilities} level={character.level} attacker={petAttackerName(card.name, template)} />

                <div className="companion-abilities">
                    <h5>{t('companion.skills')}</h5>
                    {(combat.skills ?? []).map(skill => (
                        <div key={skill.id} className="ability-badge">
                            {localized(skill)} {signed(skill.modifier)} ({t(`companion.rank.${skill.rank}`)}){skill.condition ? ` ${t(skill.condition)}` : ''}
                        </div>
                    ))}
                </div>

                {senses.length > 0 && (
                    <div className="companion-abilities">
                        <h5>{t('companion.senses')}</h5>
                        {senses.map(ability => (
                            <div key={ability.id} className="ability-badge" title={describe(ability)}>{localized(ability)}</div>
                        ))}
                    </div>
                )}

                <div className="companion-abilities">
                    <h5>{t('pets.abilities')}</h5>
                    {otherAbilities.map(ability => (
                        <div key={ability.id} className="ability-badge" title={describe(ability)}>{localized(ability)}</div>
                    ))}
                </div>
            </div>
            {typePicker}
        </div>
    );
};
