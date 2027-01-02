import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import { formatEidolonSense } from '../../utils/eidolonSenses';
import { formatEidolonResistance } from '../../utils/eidolonResistances';
import { Character, Pet, PetAbility, PetType, Proficiency, Speed, FamiliarData, AnimalCompanionData, CompanionSpecialization, EidolonData, EidolonAttribute } from '../../types/character';
import {
    createFamiliar,
    createAnimalCompanion,
    createEidolon,
    getFamiliarAbilities,
    getEidolonById,
    getAnimalCompanionById,
    EIDOLON_BOOSTS_PER_LEVEL,
    type PetCheck,
} from '../../data/pets';
import { customTraitLabel } from '../../utils/customTerms';
import { strikeTraitText } from '../../utils/traitLabel';
import { localizeDefenseType } from '../../utils/defenseTypeLabel';
import { getLoreNameIt } from '../../data/translations';
import { DegreeOfSuccessText } from '../common/DegreeOfSuccessText';
import { getPetPreyView, type PetPreyView } from '../../utils/rangerFeatEffects';
import { PetPreyBlock, petPreyAttackNote } from './PetPreyBenefits';
import { skills as skillDefinitions } from '../../data/skills';
import {
    calculateFamiliarStats,
    calculateCompanionStats,
    calculateEidolonStats,
    changeFamiliarHp,
    isFamiliarPet,
    isAnimalCompanionPet,
    isEidolonPet,
    type PetCombatStats,
} from '../../utils/petStats';
import {
    toggleCompanionSpecialization,
} from '../../utils/companionStage';
import { chooseIncredibleAdvancement, companionHealingConditions, healCompanion, updateClassCompanion } from '../../utils/animalCompanion';
import { classCompanionPets, markCompanionsSeparate } from '../../utils/classCompanionPets';
import { getFamiliarAbilityLimit, getFixedFamiliarAbilities } from '../../utils/runesmithFamiliar';
import { FamiliarSheetLines, FamiliarUnrecognized } from './pets/FamiliarSheetLines';
import { getCustomFamiliarTraits } from '../../utils/customPets';
import { familiarSkillLabel } from './pets/familiarLabels';
import { activeFamiliarAbilityIds } from '../../utils/familiarEffects';
import { formatMessage } from '../../utils/formatMessage';
import { canToggleAbility } from '../../utils/leshyFamiliar';

// Combined view of all pet data shapes (fields are read according to pet.type)
import { consumeArmedOnManifest, clearArrivalOnUnmanifest } from '../../utils/spellshapeBar';import { getEidolonAbilityStats } from '../../utils/eidolonFeats';
import { getMagusSpellstrikeDC } from '../../utils/magusSpellstrikeStrike';
import { PetAreaDamageRolls } from '../common/PetAreaDamageRolls';
import { PetHealingRoll } from '../common/PetHealingRoll';
import { getEidolonType } from '../../utils/summonerEidolon';
import { getSummons, removeSummon, updateSummon } from '../../utils/summonedCreatures';
import { removeMinionState } from '../../utils/minionStates';
import { getMinionNumbers, getPetNature } from '../../utils/minionModifiers';
import { defenseText, mergeDefenses, noDefenses, parseOwnResistance, type MinionDefense, type MinionDefenses } from '../../utils/minionDefenses';
import { companionView, familiarView } from '../../utils/minionView';
import { MinionEffects } from './MinionEffects';
import { getSummonSpellSources, getVisiblePets } from '../../utils/summonSources';
import { SummonCard } from './SummonCard';
import { getBondedUndeadSummons, sustainBondedUndead } from '../../utils/reanimatorBonds';
import { PetAddModal } from './pets/PetAddModal';
import { EidolonView } from './pets/EidolonView';
import { CompanionView } from './pets/CompanionView';
import { FamiliarAbilitiesModal } from './pets/FamiliarAbilitiesModal';
import { getActiveExtraSummonSources, SummonPickerModal } from './SummonPickerModal';
import { DamageFormula, DamageTypeIcon, TypedExtras } from '../common/DamageFormula';
import { petStrikeExtras } from '../../utils/petStrikeOptions';
import { PetAttackRolls } from '../common/PetAttackRolls';
import { petStrikeKey } from '../../utils/petStrikeTicks';
import { petAttackerName, type BilingualName } from '../../utils/petAttackerName';
import '../../styles/class-companion.css';

type PetDataView = FamiliarData & AnimalCompanionData & EidolonData;

const EIDOLON_ATTRIBUTES: EidolonAttribute[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const FAMILIAR_HP_STEPS = [-5, -1, 1, 5];

interface PetsPanelProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

export const PetsPanel: React.FC<PetsPanelProps> = ({
    character,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const [showAddModal, setShowAddModal] = useState(false);
    const [showSummonPicker, setShowSummonPicker] = useState(false);
    // «Aggiungi evocazione» compare solo se il personaggio ha qualcosa che evoca (incantesimo, talento, oggetto): il selettore offre solo quelle fonti
    const canSummon = getSummonSpellSources(character).length > 0 || getActiveExtraSummonSources(character).length > 0;
    const [selectedPetType, setSelectedPetType] = useState<PetType | null>(null);
    const [editingPet, setEditingPet] = useState<Pet | null>(null);
    useBackToClose(showAddModal, () => setShowAddModal(false));
    useBackToClose(editingPet?.type === 'familiar', () => setEditingPet(null));

    const [newPetName, setNewPetName] = useState('');
    const [selectedTemplateId, setSelectedTemplateId] = useState('');
    const [newKeyAttribute, setNewKeyAttribute] = useState<'str' | 'dex'>('str');
    const [selectedAbilities, setSelectedAbilities] = useState<string[]>([]);
    const [abilityChoices, setAbilityChoices] = useState<Record<string, string[]>>({});
    const [customFamiliarId, setCustomFamiliarId] = useState('');
    const familiarLimit = getFamiliarAbilityLimit(character);

    const pets = character.pets || [];
    // The class companions come first (the Ranger's is the one Hunt Prey reads); they are derived from the class fields, not saved in pets[]
    const classCards = classCompanionPets(character);
    const visiblePets = [...classCards, ...getVisiblePets(character)];
    const classSourceOf = (petId: string) => (classCards.find(p => p.id === petId)?.data as AnimalCompanionData | undefined)?.classSource;

    // Helper functions at component level
    const getLocalizedSize = (size: string) => {
        return t(`pets.size.${size}`) || size;
    };

    const getLocalizedProficiency = (prof: Proficiency) => {
        return t(`pets.proficiency.${prof}`) || prof;
    };

    const handleAddPet = () => {
        setShowAddModal(true);
        setSelectedPetType(null);
        setNewPetName('');
        // The eidolon type chosen with the class is preselected
        setSelectedTemplateId(getEidolonType(character)?.id ?? '');
        setNewKeyAttribute('str');
        setSelectedAbilities([]);
        setAbilityChoices({});
    };

    const handleDeletePet = (petId: string) => {
        const updatedPets = pets.filter(p => p.id !== petId);
        console.log('Deleting pet:', petId, 'Remaining pets:', updatedPets.length);
        onCharacterUpdate(removeMinionState({
            ...character,
            pets: updatedPets,
        }, petId));
    };

    const handleEditPet = (pet: Pet) => {
        setEditingPet(pet);
        if (pet.type === 'familiar') {
            const data = pet.data as PetDataView;
            setSelectedAbilities(data.selectedAbilities || []);
            setAbilityChoices((pet.data as FamiliarData).abilityChoices ?? {});
        }
    };

    const handlePetHPChange = (petId: string, change: number) => {
        const source = classSourceOf(petId);
        if (source) {
            onCharacterUpdate({ ...character, ...healCompanion(character, source, change) });
            return;
        }
        const pet = pets.find(p => p.id === petId);
        // The eidolon shares the summoner's HP pool.
        if (!pet || (!isFamiliarPet(pet) && !isAnimalCompanionPet(pet))) return;
        let updated;
        if (isFamiliarPet(pet)) {
            updated = changeFamiliarHp(pet, character, change);
        } else {
            const { current, max } = calculateCompanionStats(pet, character)?.hitPoints ?? pet.data.hitPoints;
            const hitPoints = { ...pet.data.hitPoints, current: Math.max(0, Math.min(max, current + change)), max };
            updated = { ...pet, data: { ...pet.data, hitPoints } };
        }
        const hp = updated.data.hitPoints;
        onCharacterUpdate({
            ...character,
            pets: pets.map(p => p === pet ? updated : p),
            ...(change > 0 && hp && companionHealingConditions(character, petId, pet.data.hitPoints?.current ?? hp.max, hp.current)),
        });
    };

    // Nimble or savage (once an incredible companion feat is taken) and young size chosen by the
    // player; stats are derived from them
    const handleCompanionChoice = (petId: string, choice: Partial<Pick<AnimalCompanionData, 'stage' | 'baseSize' | 'specializations' | 'racerSpeed' | 'auspiceTrait' | 'megafauna' | 'trainedAnimal' | 'performanceInsteadOfMature' | 'performanceInsteadOfSpecialization' | 'apocalypseAttack' | 'inDarkness' | 'maneuveringInFlight'>>) => {
        const source = classSourceOf(petId);
        if (source) {
            // The card derived from the class field: its picks are saved there
            const { stage, ...picks } = choice;
            const changes = stage === 'nimble' || stage === 'savage'
                ? chooseIncredibleAdvancement(character, source, stage)
                : updateClassCompanion(character, source, picks as Parameters<typeof updateClassCompanion>[2]);
            onCharacterUpdate({ ...character, ...changes });
            return;
        }
        const updatedPets = pets.map(p =>
            isAnimalCompanionPet(p) && p.id === petId ? { ...p, data: { ...p.data, ...choice } } : p
        );
        onCharacterUpdate({ ...character, pets: updatedPets });
    };

    // Specializations granted by the feats; picks beyond them (from a higher level) are kept after the applied ones
    const handleSpecializationToggle = (pet: Pet, id: CompanionSpecialization) => {
        if (!isAnimalCompanionPet(pet)) return;
        const next = toggleCompanionSpecialization(character, pet.data.specializations, id, pet.data);
        if (next) handleCompanionChoice(pet.id, { specializations: next });
    };

    // Four different attributes at each boost level
    const handleEidolonBoostToggle = (petId: string, boostLevel: number, attribute: EidolonAttribute) => {
        const updatedPets = pets.map(p => {
            if (!isEidolonPet(p) || p.id !== petId) return p;
            const boosts = p.data.abilityBoosts ?? {};
            const current = boosts[boostLevel] ?? [];
            let next: EidolonAttribute[];
            if (current.includes(attribute)) {
                next = current.filter(a => a !== attribute);
            } else if (current.length < EIDOLON_BOOSTS_PER_LEVEL) {
                next = [...current, attribute];
            } else {
                return p;
            }
            return { ...p, data: { ...p.data, abilityBoosts: { ...boosts, [boostLevel]: next } } };
        });
        onCharacterUpdate({ ...character, pets: updatedPets });
    };

    const handleEidolonChange = (petId: string, patch: Partial<EidolonData>) => {
        const updatedPets = pets.map(p => (isEidolonPet(p) && p.id === petId ? { ...p, data: { ...p.data, ...patch } } : p));
        const updated = { ...character, pets: updatedPets };
        // Manifesting the eidolon (3-action activity) is the action Ostentatious Arrival waits for: it is consumed when armed
        // Un-ticking «manifested» takes back the chip and the reminder that Manifest left (not those of a summon cast)
        onCharacterUpdate(patch.manifested === true ? consumeArmedOnManifest(updated) : patch.manifested === false ? clearArrivalOnUnmanifest(updated) : updated);
    };

    const handleConfirmAddPet = () => {
        if (!selectedPetType || !newPetName.trim()) return;

        let newPet: Pet;

        try {
            switch (selectedPetType) {
                case 'familiar':
                    newPet = createFamiliar(newPetName.trim(), selectedAbilities, customFamiliarId || undefined, abilityChoices);
                    break;
                case 'animal-companion':
                    if (!selectedTemplateId) return;
                    newPet = createAnimalCompanion(newPetName.trim(), selectedTemplateId, character.level, character.variantRules?.proficiencyWithoutLevel);
                    break;
                case 'eidolon':
                    if (!selectedTemplateId) return;
                    newPet = createEidolon(newPetName.trim(), selectedTemplateId, character.level, newKeyAttribute, character.variantRules?.proficiencyWithoutLevel);
                    break;
                default:
                    return;
            }

            // A second animal companion added on purpose: it must not be merged into the class one at the next load
            onCharacterUpdate({
                ...(newPet.type === 'animal-companion' ? markCompanionsSeparate(character) : character),
                pets: [...pets, newPet],
            });

            setShowAddModal(false);
            setNewPetName('');
            setSelectedPetType(null);
            setSelectedTemplateId('');
            setSelectedAbilities([]);
            setCustomFamiliarId('');
        } catch (error) {
            console.error('Error creating pet:', error);
        }
    };

    const handleAddFamiliarAbility = (abilityId: string) => {
        if (selectedAbilities.includes(abilityId)) {
            setSelectedAbilities(selectedAbilities.filter(id => id !== abilityId));
        } else if (canToggleAbility(character, selectedAbilities, abilityId, familiarLimit, abilityChoices)) {
            setAbilityChoices({ ...abilityChoices, [abilityId]: [] });
            setSelectedAbilities([...selectedAbilities, abilityId]);
        }
    };

    const handleRemoveUnrecognized = (petId: string) => {
        onCharacterUpdate({
            ...character,
            pets: pets.map(p => (p.id === petId && isFamiliarPet(p) ? { ...p, data: { ...p.data, unrecognizedAbilities: undefined } } : p)),
        });
    };

    const handleSaveFamiliarAbilities = () => {
        if (!editingPet || editingPet.type !== 'familiar') return;

        const updatedPets = pets.map(p => {
            if (p.id !== editingPet.id) return p;

            const data = p.data as PetDataView;
            return {
                ...p,
                data: {
                    ...data,
                    selectedAbilities,
                    abilityChoices,
                },
            };
        });

        onCharacterUpdate({ ...character, pets: updatedPets });
        setEditingPet(null);
    };

    const formatModifier = (value: number) => (value >= 0 ? `+${value}` : `${value}`);


    const formatCheck = (check: PetCheck) =>
        `${formatModifier(check.modifier)} (${getLocalizedProficiency(check.rank)})`;

    const formatSpeed = (speed: Speed) => {
        const others = (['fly', 'swim', 'climb', 'burrow'] as const)
            .filter(type => speed[type])
            .map(type => `${t(`pets.speed.${type}`)} ${formatDistance(speed[type] as number, language)}`);
        return [...(speed.land > 0 ? [formatDistance(speed.land, language)] : []), ...others].join(', ');
    };

    const renderAbilities = (abilities: PetAbility[]) => (
        <div style={{ marginTop: '12px' }}>
            <h4 style={{
                margin: '0 0 8px 0',
                fontSize: '14px',
                color: 'var(--text-secondary, #888)',
            }}>
                {t('pets.abilities')}
            </h4>
            {abilities.map(ability => (
                <div
                    key={ability.id}
                    style={{
                        background: 'var(--bg-secondary, #2a2a2a)',
                        border: '1px solid var(--border-primary, #333)',
                        borderRadius: '6px',
                        padding: '8px 12px',
                        marginBottom: '6px',
                        fontSize: '13px',
                    }}
                >
                    <div style={{ color: 'var(--text-primary, #fff)', fontWeight: 'bold' }}>
                        {language === 'it' && ability.nameIt ? ability.nameIt : ability.name} {ability.actionCost ? `[${ability.actionCost}]` : ''}
                        {(() => {
                            // The same DC as the area damage buttons below (the summoner's conditions included)
                            const stat = getEidolonAbilityStats(ability.id, character.level || 1, getMagusSpellstrikeDC(character) ?? null, t('ui.dcShort'));
                            return stat ? <span style={{ marginLeft: '8px', color: 'var(--color-primary, #3b82f6)', fontWeight: 'normal' }}>{stat}</span> : null;
                        })()}
                    </div>
                    <div style={{ color: 'var(--text-secondary, #888)', fontSize: '12px', lineHeight: '1.4' }}>
                        <DegreeOfSuccessText text={language === 'it' && ability.descriptionIt ? ability.descriptionIt : ability.description} targetRolls />
                    </div>
                </div>
            ))}
        </div>
    );

    // Size, Perception, saves, speed and attacks computed from the template (utils/petStats)
    const preySkillName = (id: string): string => {
        const definition = skillDefinitions.find(d => d.id === id);
        return definition ? (language === 'it' ? definition.nameIt : definition.name) : id;
    };

    // `prey`: Hunt Prey and the hunter's edge of the Ranger's animal companion, against the prey only (PetPreyBenefits.tsx)
    // `attacker`: who signs the Strike rolls (utils/petAttackerName.ts: the given name, else the kind)
    // `petKey`: the pet's id, under which the ticks of its abilities on the roll are kept (utils/petStrikeTicks.ts)
    const renderCombatDetails = (attacker: BilingualName | undefined, pet: Pet, stats: PetCombatStats, showAC: boolean, prey?: PetPreyView, gained: MinionDefenses = noDefenses()) => {
        const petKey = pet.id;
        const template = isAnimalCompanionPet(pet) ? pet.data.companionType : isEidolonPet(pet) ? pet.data.type : undefined;
        // What the effects give joins the companion's own: for the same type the highest
        const gainedText = (d: MinionDefense) => defenseText(d, t, language);
        const weaknesses = mergeDefenses((stats.weaknesses ?? []).map(w => ({ type: w.type, value: w.value, text: `${localizeDefenseType(w.type, t, language)} ${w.value}` })), gained.weaknesses, gainedText);
        const resistances = mergeDefenses((stats.resistances ?? []).map(r => parseOwnResistance(r, formatEidolonResistance(r, t, language))), gained.resistances, gainedText);
        const immunities = mergeDefenses([], gained.immunities, gainedText);
        return (
        <>
            {/* Stats */}
            <div style={{
                background: 'var(--bg-secondary, #2a2a2a)',
                border: '1px solid var(--border-primary, #333)',
                borderRadius: '8px',
                padding: '12px',
                marginBottom: '12px',
            }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '8px',
                    fontSize: '12px',
                }}>
                    <div className="pet-stat-line">
                        {t('pets.animal.size')}: {getLocalizedSize(stats.size)}
                    </div>
                    {stats.addedTraits && (
                        <div className="pet-stat-line pet-stat-wide">
                            {t('ui.traits')}: {stats.addedTraits.map(trait => customTraitLabel(trait, language, t, template)).join(', ')}
                        </div>
                    )}
                    {weaknesses.map(weakness => (
                        <div className="pet-stat-line pet-stat-wide" key={weakness}>
                            {t('defense.weakness')} {weakness}
                        </div>
                    ))}
                    {showAC && (
                        <div className="pet-stat-line">
                            {t('pets.ac')}: {stats.armorClass}
                        </div>
                    )}
                    <div className="pet-stat-line">
                        {t('pets.perception')}: {formatCheck(stats.perception)}
                    </div>
                    <div className="pet-stat-line">
                        {t('pets.fortitude')}: {formatCheck(stats.saves.fortitude)}
                    </div>
                    <div className="pet-stat-line">
                        {t('pets.reflex')}: {formatCheck(stats.saves.reflex)}
                    </div>
                    <div className="pet-stat-line">
                        {t('pets.will')}: {formatCheck(stats.saves.will)}
                    </div>
                    <div className="pet-stat-line pet-stat-wide">
                        {t('pets.speed')}: {formatSpeed(stats.speed)}
                    </div>
                    <div className="pet-stat-line pet-stat-wide">
                        {EIDOLON_ATTRIBUTES
                            .filter(attribute => stats.attributes[attribute] !== undefined)
                            .map(attribute => `${t(`stats.${attribute}`)} ${formatModifier(stats.attributes[attribute] ?? 0)}`)
                            .join(', ')}
                    </div>
                    {stats.reach !== undefined && (
                        <div className="pet-stat-line pet-stat-wide">
                            {t('eidolon.reach')}: {formatDistance(stats.reach, language)}
                        </div>
                    )}
                    {stats.senses && stats.senses.length > 0 && (
                        <div className="pet-stat-line pet-stat-wide">
                            {t('eidolon.senses')}: {stats.senses.map(s => formatEidolonSense(s, t, language)).join(', ')}
                        </div>
                    )}
                    {resistances.length > 0 && (
                        <div className="pet-stat-line pet-stat-wide">
                            {t('eidolon.resistances')}: {resistances.join(', ')}
                        </div>
                    )}
                    {immunities.length > 0 && (
                        <div className="pet-stat-line pet-stat-wide">
                            {t('pets.familiar.immunities')}: {immunities.join(', ')}
                        </div>
                    )}
                    {stats.notes && stats.notes.length > 0 && (
                        <div className="pet-stat-line pet-stat-wide pet-stat-note">
                            {stats.notes.map(note => <div key={note}>• {t(note)}</div>)}
                        </div>
                    )}
                    {stats.skills && stats.skills.length > 0 && (
                        <div className="pet-stat-line pet-stat-wide">
                            {t('pets.skills')}: {stats.skills.map(skill => {
                                const definition = skillDefinitions.find(d => d.id === skill.id);
                                // Lore skills: 'warfare-lore' -> "Warfare Lore" / "Sapienza (Guerra)"
                                const loreName = skill.id.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
                                const name = definition
                                    ? (language === 'it' ? definition.nameIt : definition.name)
                                    : (language === 'it' ? getLoreNameIt(loreName) ?? loreName : loreName);
                                return `${name} ${formatCheck(skill)}${skill.condition ? ` ${t(skill.condition)}` : ''}`;
                            }).join(', ')}
                        </div>
                    )}
                </div>
            </div>

            {prey && <PetPreyBlock view={prey} stats={stats} t={t} skillName={preySkillName} />}

            {/* Attacks */}
            <div>
                <h4 style={{
                    margin: '0 0 8px 0',
                    fontSize: '14px',
                    color: 'var(--text-secondary, #888)',
                }}>
                    {t('pets.attacks')}
                </h4>
                {stats.attacks.map((attack, idx: number) => (
                    <div
                        key={idx}
                        style={{
                            background: 'var(--bg-secondary, #2a2a2a)',
                            border: '1px solid var(--border-primary, #333)',
                            borderRadius: '6px',
                            padding: '8px 12px',
                            marginBottom: '6px',
                            fontSize: '13px',
                        }}
                    >
                        <div style={{ color: 'var(--text-primary, #fff)', fontWeight: 'bold' }}>
                            {language === 'it' && attack.nameIt ? attack.nameIt : attack.name} {attack.actionCost ? `[${attack.actionCost}]` : ''}
                        </div>
                        <div style={{ color: 'var(--text-secondary, #888)', fontSize: '12px' }}>
                            {formatModifier(attack.attackBonus)} • <DamageFormula text={attack.damage} language={language} /> <DamageTypeIcon type={attack.damageType} language={language} label={t(`damage.${attack.damageType}`)} />
                            {/* A rule that always adds damage of another type (fire elemental: +1 fire), as the roll does */}
                            {petStrikeExtras({ abilities: stats.abilities, notes: stats.notes, level: character.level }, attack).always.map(rule => (
                                <span key={rule.id} className="pet-attack-always-damage"><TypedExtras extras={[rule]} language={language} /></span>
                            ))}
                            {attack.traits && attack.traits.length > 0 && (
                                <> • {attack.traits.map(trait => customTraitLabel(trait, language, t, template, strikeTraitText)).join(', ')}</>
                            )}
                        </div>
                        {petPreyAttackNote(prey, attack, t) && (
                            <div className="pet-prey-attack-note" style={{ color: 'var(--text-secondary, #888)', fontSize: '11px', marginTop: '2px' }}>
                                {petPreyAttackNote(prey, attack, t)}
                            </div>
                        )}
                        <PetAttackRolls pet={attacker} attack={attack} flurry={prey?.flurry} preyPrecision={prey?.precision} level={character.level}
                            companion={{ key: petStrikeKey(character.id, petKey), abilities: stats.abilities, notes: stats.notes, stage: stats.stage }} />
                    </div>
                ))}
            </div>

            {/* Breaths, bursts and tramplings: saving throw, DC and damage buttons (utils/petAreaDamage.ts) */}
            {visiblePets.filter(p => p.id === petKey).map(p => (
                <PetAreaDamageRolls key={p.id} character={character} pet={p} stats={stats} attacker={attacker}
                    onBreathChange={p.type === 'eidolon' ? change => handleEidolonChange(p.id, change) : undefined} />
            ))}
            <PetHealingRoll abilities={stats.abilities} level={character.level} attacker={attacker} />

            {stats.abilities.length > 0 && renderAbilities(stats.abilities)}
        </>
        );
    };

    const eidolonTypeName = (typeId: string): string | undefined => {
        const template = getEidolonById(typeId);
        return template ? (language === 'it' ? template.nameIt || template.name : template.name) : undefined;
    };

    const renderPetCard = (pet: Pet) => {
        const isFamiliar = pet.type === 'familiar';
        const isAnimalCompanion = pet.type === 'animal-companion';
        const isEidolon = pet.type === 'eidolon';

        // Effects, conditions and auras on the minion (not the eidolon, which is not one): the numbers shown include them
        const nature = isEidolon ? undefined : getPetNature(character, pet);
        const minionNumbers = nature ? getMinionNumbers(character, pet.id, nature) : undefined;

        // Calculate stats dynamically based on master's stats
        const baseFamiliarStats = isFamiliarPet(pet) ? calculateFamiliarStats(pet, character) : null;
        const activeAbilities = isFamiliarPet(pet) ? activeFamiliarAbilityIds(pet.data, character) : undefined;
        const familiarStats = baseFamiliarStats && minionNumbers ? familiarView(baseFamiliarStats, minionNumbers) : baseFamiliarStats;

        const baseCompanionStats = isAnimalCompanionPet(pet) ? calculateCompanionStats(pet, character) : null;
        const companionStats = baseCompanionStats && minionNumbers ? companionView(baseCompanionStats, minionNumbers) : baseCompanionStats;
        // The Ranger's animal companion (the first animal companion of the sheet): Hunt Prey and the hunter's edge against the prey, from its own ranks
        const preyView = companionStats && visiblePets.find(p => p.type === 'animal-companion')?.id === pet.id ? getPetPreyView(character, companionStats) : undefined;
        const classSource = classSourceOf(pet.id);
        // Without a name the class card shows the type, in the language of the interface
        const typeTemplate = classSource ? getAnimalCompanionById((pet.data as AnimalCompanionData).companionType) : undefined;
        const typeName = (language === 'it' ? typeTemplate?.nameIt : undefined) ?? typeTemplate?.name ?? '';

        const eidolonStats = isEidolonPet(pet) ? calculateEidolonStats(pet, character) : null;
        // Without a name the Strike rolls are signed by the kind, as in the class windows (FL-D1)
        const attacker = petAttackerName(pet.name,
            isAnimalCompanionPet(pet) ? getAnimalCompanionById(pet.data.companionType) : isEidolonPet(pet) ? getEidolonById(pet.data.type) : undefined);

        return (
            <div
                key={pet.id}
                className="card pet-card"
                style={{
                    background: 'var(--bg-elevated, #1a1a1a)',
                    border: '1px solid var(--border-primary, #333)',
                    borderRadius: '12px',
                    padding: '16px',
                    marginBottom: '16px',
                }}
            >
                {/* Pet Header */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px',
                    paddingBottom: '12px',
                    borderBottom: '1px solid var(--border-primary, #333)',
                }}>
                    <div>
                        <h3 style={{
                            margin: 0,
                            fontSize: '18px',
                            color: 'var(--text-primary, #fff)',
                        }}>
                            {classSource ? (
                                <input
                                    className="pet-class-name"
                                    value={pet.name}
                                    placeholder={typeName}
                                    aria-label={t('pets.enterName')}
                                    onChange={e => onCharacterUpdate({ ...character, ...updateClassCompanion(character, classSource, { name: e.target.value }) })}
                                />
                            ) : pet.name}
                        </h3>
                        <div style={{
                            fontSize: '13px',
                            color: 'var(--text-secondary, #888)',
                            marginTop: '4px',
                        }}>
                            {pet.type === 'familiar' && (t('pets.familiar') || 'Familiar')}
                            {pet.type === 'animal-companion' && (t('pets.animalCompanion') || 'Animal Companion')}
                            {isEidolonPet(pet) && [t('pets.eidolon') || 'Eidolon', eidolonTypeName(pet.data.type)].filter(Boolean).join(' · ')}
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        {/* L'editor (le abilità giornaliere) esiste solo per i famigli: compagno animale ed eidolon hanno le loro scelte dentro la propria vista, niente matita che non apre nulla */}
                        {pet.type === 'familiar' && <button
                            className="btn-icon"
                            onClick={() => handleEditPet(pet)}
                            title={t('pets.edit') || 'Edit'}
                            aria-label={t('pets.edit') || 'Edit'}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--text-secondary, #888)',
                                cursor: 'pointer',
                                padding: '4px 8px',
                            }}
                        >
                            <Icon name="edit" />
                        </button>}
                        {/* The class companion is chosen and removed with its class feat, not from here */}
                        {!classSource && <button
                            type="button"
                            className="btn-icon"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                e.nativeEvent.stopImmediatePropagation();
                                console.log('Delete button clicked for pet:', pet.id);
                                handleDeletePet(pet.id);
                            }}
                            title={t('pets.delete') || 'Delete'}
                            aria-label={t('pets.delete') || 'Delete'}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--color-danger, #dc2626)',
                                cursor: 'pointer',
                                padding: '4px 8px',
                                fontSize: '20px',
                                lineHeight: '1',
                                pointerEvents: 'auto',
                            }}
                        >
                            <Icon name="trash" />
                        </button>}
                    </div>
                </div>

                {nature && (
                    <MinionEffects character={character} onCharacterUpdate={onCharacterUpdate} minionId={pet.id} nature={nature}
                        name={pet.name || typeName || (pet.type === 'familiar' ? t('pets.familiar') : t('pets.animalCompanion'))} />
                )}

                {/* Familiar View */}
                {isFamiliar && familiarStats && (
                    <div className="familiar-view">
                        <div style={{ marginBottom: '12px' }}>
                            <h4 style={{
                                margin: '0 0 8px 0',
                                fontSize: '14px',
                                color: 'var(--text-secondary, #888)',
                            }}>
                                {t('pets.familiar.abilities') || 'Familiar Abilities'}
                            </h4>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {(pet.data as PetDataView).selectedAbilities.map((abilityId: string) => {
                                    const ability = getFamiliarAbilities().find(a => a.id === abilityId)
                                        ?? (pet.data as FamiliarData).abilities?.find(a => a.id === abilityId);
                                    if (!ability) return null;
                                    const name = language === 'it' && ability.nameIt ? ability.nameIt : ability.name;
                                    return (
                                        <span
                                            key={abilityId}
                                            style={{
                                                background: 'var(--bg-secondary, #2a2a2a)',
                                                border: '1px solid var(--border-primary, #333)',
                                                borderRadius: '6px',
                                                padding: '6px 12px',
                                                fontSize: '13px',
                                                color: 'var(--text-primary, #fff)',
                                            }}
                                        >
                                            {activeAbilities?.has(abilityId) ? name : formatMessage(t('featChoice.inactivePick'), { name })}
                                        </span>
                                    );
                                })}
                                {getFixedFamiliarAbilities(character).map(ability => (
                                    <span
                                        key={ability.id}
                                        title={language === 'it' ? ability.descriptionIt || ability.description : ability.description}
                                        style={{
                                            background: 'var(--bg-secondary, #2a2a2a)',
                                            border: '1px dashed var(--border-primary, #333)',
                                            borderRadius: '6px',
                                            padding: '6px 12px',
                                            fontSize: '13px',
                                            color: 'var(--text-primary, #fff)',
                                        }}
                                    >
                                        {language === 'it' ? ability.nameIt || ability.name : ability.name}
                                    </span>
                                ))}
                            </div>
                            <FamiliarUnrecognized data={pet.data as FamiliarData} onRemove={() => handleRemoveUnrecognized(pet.id)} />
                        </div>
                        <div style={{
                            fontSize: '12px',
                            color: 'var(--text-secondary, #888)',
                            lineHeight: '1.5',
                        }}>
                            {(() => {
                                // Traits typed for a Custom Pack familiar (the others have none to show)
                                const traits = getCustomFamiliarTraits((pet.data as FamiliarData).customFamiliarId);
                                return traits.length > 0 && <div>{t('ui.traits')}: {traits.map(trait => customTraitLabel(trait, language, t)).join(', ')}</div>;
                            })()}
                            <div><Icon name="target" /> {t('pets.perception') || 'Perception'}: {familiarStats.perception}</div>
                            <div><Icon name="shield" /> {t('pets.ac') || 'AC'}: {familiarStats.ac}</div>
                            <div className="familiar-hp">
                                <span><Icon name="heart" /> {t('pets.hp') || 'HP'}: {familiarStats.hitPoints.current} / {familiarStats.hitPoints.max}</span>
                                {FAMILIAR_HP_STEPS.map(step => (
                                    <button
                                        key={step}
                                        type="button"
                                        data-testid={step === -1 ? 'familiar-hp-minus' : step === 1 ? 'familiar-hp-plus' : undefined}
                                        aria-label={`${formatModifier(step)} ${t('pets.hp')}`}
                                        onClick={() => handlePetHPChange(pet.id, step)}
                                    >
                                        {formatModifier(step)}
                                    </button>
                                ))}
                            </div>
                            <div><Icon name="strength" /> {t('pets.fortitude') || 'Fortitude'}: {familiarStats.saves.fortitude}</div>
                            <div><Icon name="lightning" /> {t('pets.reflex') || 'Reflex'}: {familiarStats.saves.reflex}</div>
                            <div><Icon name="brain" /> {t('pets.will') || 'Will'}: {familiarStats.saves.will}</div>
                            <div><Icon name="eye" /> {t('pets.stealth') || 'Stealth'}: {familiarStats.stealth}</div>
                            <div><Icon name="run" /> {familiarSkillLabel('acrobatics', language)}: {familiarStats.acrobatics}</div>
                            <div><Icon name="target" /> {t('pets.familiar.otherSkills')}: {formatModifier(familiarStats.otherSkills)}</div>
                            <FamiliarSheetLines data={pet.data as FamiliarData} master={character} numbers={minionNumbers} />
                        </div>
                    </div>
                )}

                {(isAnimalCompanion && !companionStats || isEidolon && !eidolonStats) && (
                    <p className="pet-missing-definition" role="alert" style={{ color: 'var(--color-warning)', margin: '8px 0' }}>
                        {t('customPetUi.missingDefinition')}
                    </p>
                )}

                {/* Animal Companion View */}
                {isAnimalCompanion && companionStats && (
                    <CompanionView
                        pet={pet}
                        character={character}
                        companionStats={companionStats}
                        preyView={preyView}
                        renderCombatDetails={(stats, showAC, prey) => renderCombatDetails(attacker, pet, stats, showAC, prey, minionNumbers?.defenses)}
                        onHpChange={handlePetHPChange}
                        onChoice={handleCompanionChoice}
                        onSpecializationToggle={handleSpecializationToggle}
                        onCharacterUpdate={onCharacterUpdate}
                    />
                )}

                {/* Eidolon View */}
                {isEidolon && eidolonStats && (
                    <EidolonView
                        pet={pet}
                        character={character}
                        eidolonStats={eidolonStats}
                        renderCombatDetails={(stats, showAC) => renderCombatDetails(attacker, pet, stats, showAC)}
                        onEidolonChange={handleEidolonChange}
                        onBoostToggle={handleEidolonBoostToggle}
                    />
                )}
            </div>
        );
    };

    return (
        <div className="pets-panel">
            <div className="panel-header">
                <h3>{t('pets.title') || 'Pets & Companions'}</h3>
                <button data-testid="add-pet" className="btn btn-primary btn-sm" onClick={handleAddPet}>
                    + {t('pets.add') || 'Add Pet'}
                </button>
                {canSummon && (
                    <button className="btn btn-secondary btn-sm" onClick={() => setShowSummonPicker(true)}>
                        + {t('summon.add')}
                    </button>
                )}
            </div>

            {/* Summoned creatures (type 'summon') have their own card (lot E4): this card renders the other pet types only */}
            {pets.length === 0 && classCards.length === 0 ? (
                <div className="empty-state-small">
                    <p>{t('pets.empty') || 'No pets or companions yet.'}</p>
                </div>
            ) : visiblePets.length > 0 && (
                // The familiar is hidden while a Fearsome Familiar summon is active (E5): it comes back when the summon is dismissed
                <div className="pets-list">
                    {visiblePets.map(renderPetCard)}
                </div>
            )}

            {/* Summoned creatures: one card each (stat block, HP, rounds left, Sustain, Dismiss) */}
            {getSummons(character).length > 0 && (
                <section className="summoned-cards" aria-label={t('summon.active.title')}>
                    <h4 className="summoned-cards-title">{t('summon.active.title')}</h4>
                    {/* Bonds of Death: i due Evoca Non Morto si sostengono con una sola azione */}
                    {getBondedUndeadSummons(character).length > 0 && (
                        <div className="reanimator-bonds">
                            <button type="button" className="btn btn-secondary btn-sm" data-testid="reanimator-bonds"
                                onClick={() => onCharacterUpdate(sustainBondedUndead(character))}>
                                {t('reanimator.bonds.button')}
                            </button>
                            <span className="reanimator-bonds-hint">{t('reanimator.bonds.hint')}</span>
                        </div>
                    )}
                    {getSummons(character).map(summon => (
                        <SummonCard
                            key={summon.id}
                            pet={summon}
                            character={character}
                            owner={{ character, onCharacterUpdate }}
                            onChange={update => onCharacterUpdate(updateSummon(character, summon.id, update))}
                            onDismiss={() => onCharacterUpdate(removeSummon(character, summon.id))}
                        />
                    ))}
                </section>
            )}

            {/* If the sources disappear while the picker is open it stays open and says so (summonPicker.noSources) */}
            {showSummonPicker && (
                <SummonPickerModal
                    character={character}
                    onCharacterUpdate={onCharacterUpdate}
                    onClose={() => setShowSummonPicker(false)}
                />
            )}

            {/* Add Pet Modal */}
            {showAddModal && (
                <PetAddModal
                    character={character}
                    familiarLimit={familiarLimit}
                    onClose={() => setShowAddModal(false)}
                    onConfirm={handleConfirmAddPet}
                    selectedPetType={selectedPetType}
                    onSelectPetType={setSelectedPetType}
                    newPetName={newPetName}
                    onNameChange={setNewPetName}
                    selectedTemplateId={selectedTemplateId}
                    onTemplateChange={setSelectedTemplateId}
                    newKeyAttribute={newKeyAttribute}
                    onKeyAttributeChange={setNewKeyAttribute}
                    selectedAbilities={selectedAbilities}
                    onSelectedAbilitiesChange={setSelectedAbilities}
                    onToggleAbility={handleAddFamiliarAbility}
                    abilityChoices={abilityChoices}
                    onAbilityChoicesChange={setAbilityChoices}
                    customFamiliarId={customFamiliarId}
                    onCustomFamiliarChange={setCustomFamiliarId}
                />
            )}

            {/* Edit Pet Modal */}
            {editingPet && editingPet.type === 'familiar' && (
                <FamiliarAbilitiesModal
                    character={character}
                    pet={editingPet}
                    familiarLimit={familiarLimit}
                    selectedAbilities={selectedAbilities}
                    onSelectedAbilitiesChange={setSelectedAbilities}
                    abilityChoices={abilityChoices}
                    onAbilityChoicesChange={setAbilityChoices}
                    onClose={() => setEditingPet(null)}
                    onSave={handleSaveFamiliarAbilities}
                />
            )}
        </div>
    );
};

export default PetsPanel;
