/** The apocalypse mount's controls, shared by the Companions card (CompanionView) and the class windows (ClassCompanionPanel) */
import React from 'react';
import type { AnimalCompanionData, Character, Pet } from '../../../types/character';
import { CompanionApocalypseAttack } from './CompanionApocalypseAttack';
import { CompanionNightTerrorSwitches } from './CompanionNightTerrorSwitches';
import { SoulVesselControl } from './SoulVesselControl';
import { StealDeathControl } from './StealDeathControl';

interface CompanionMountChoicesProps {
    data: AnimalCompanionData;
    character: Character;
    /** The mount already had a fly Speed (Night Terror's +2 to Maneuver in Flight) */
    maneuver: boolean;
    onChange: (choice: Partial<Pick<AnimalCompanionData, 'apocalypseAttack' | 'inDarkness' | 'maneuveringInFlight'>>) => void;
}

/** The bigger damage die of the Dedication and the two switches of Night Terror */
export const CompanionMountChoices: React.FC<CompanionMountChoicesProps> = ({ data, character, maneuver, onChange }) => (
    <>
        <CompanionApocalypseAttack data={data} character={character} onChange={attack => onChange({ apocalypseAttack: attack })} />
        <CompanionNightTerrorSwitches data={data} character={character} maneuver={maneuver} onChange={onChange} />
    </>
);

interface CompanionMountEventsProps {
    pet: Pet;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

/** What happens during an encounter: the consumed soul and Steal Death */
export const CompanionMountEvents: React.FC<CompanionMountEventsProps> = ({ pet, character, onCharacterUpdate }) => (
    <>
        <SoulVesselControl pet={pet} character={character} onCharacterUpdate={onCharacterUpdate} />
        <StealDeathControl pet={pet} character={character} onCharacterUpdate={onCharacterUpdate} />
    </>
);
