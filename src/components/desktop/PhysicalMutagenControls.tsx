import React from 'react';
import type { Character } from '../../types/character';
import { useMutagenAction } from '../../hooks/useMutagenAction';
import { mutagenControls } from '../../utils/mutagenActions';
import { physicalMutagenKey } from '../../utils/mutagenRules';
import type { PhysicalMutagen } from '../../utils/alchemistPhysicalMutagens';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { MutagenControls } from './MutagenControls';

interface Props {
    character: Character;
    mutagen: PhysicalMutagen;
    /** L'attesa dei PF temporanei è una sola: il suo pulsante sta sotto il primo mutageno acceso */
    first: boolean;
    onCharacterUpdate: (character: Character) => void;
}

/** I controlli sotto un mutageno fisico acceso nel modale dell'Alchimista */
export const PhysicalMutagenControls: React.FC<Props> = ({ character, mutagen, first, onCharacterUpdate }) => {
    const run = useMutagenAction(character, next => onCharacterUpdate(recalculateCharacter(next)));
    const key = physicalMutagenKey(mutagen);
    const controls = mutagenControls(character, key).filter(c => first || c.action !== 'temphp-unlock');
    return <MutagenControls controls={controls} onAction={(action, checked) => run(key, action, checked)} />;
};
