import React, { useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { Character } from '../../types';
import type { LoadedFeat } from '../../data/pf2e-loader';
import {
    getHeritageFeatChoices,
    getHeritageFeatOptions,
    getHeritagePickFeat,
} from '../../utils/heritageFeatChoices';
import { FeatBrowser } from './FeatBrowser';

export interface HeritageFeatPick {
    feat: LoadedFeat;
    choices?: Record<string, string>;
    grantedItems?: Array<{ uuid: string; type: string }>;
}

interface HeritageFeatModalProps {
    isOpen: boolean;
    heritageId: string;
    character: Character;
    onClose: () => void;
    onApply: (featId: string, pick?: HeritageFeatPick) => void;
}

/**
 * Picker for the feat a heritage grants through a ChoiceSet (Versatile Human general feat, Ancient Elf
 * multiclass dedication). It is the regular feat browser limited to the heritage's options, so the feat's own
 * ChoiceSets (Additional Lore, Druid order, Oracle mystery/curse...) are offered and saved like in a normal slot.
 */
export const HeritageFeatModal: React.FC<HeritageFeatModalProps> = ({
    isOpen,
    heritageId,
    character,
    onClose,
    onApply,
}) => {
    const { t } = useLanguage();

    const allowedFeatIds = useMemo(() => {
        const choices = getHeritageFeatChoices(heritageId);
        if (choices.length === 0) return [];
        return getHeritageFeatOptions(choices[0], character).map(f => f.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [heritageId, character.classId]);

    /**
     * Only a ChoiceSet without an `item:level` filter waives the feat's level prerequisite (Ancient Elf: "even though
     * you don't meet its level prerequisite"). Versatile Human (level 1 general feat) and Nascent kashrishi (level 1
     * ancestry feat) filter on level 1, so the character's level still applies to them.
     */
    const ignoreLevelPrerequisite = useMemo(() => {
        const choices = getHeritageFeatChoices(heritageId);
        return choices.length > 0 && choices[0].filter.level === undefined;
    }, [heritageId]);

    const current = getHeritagePickFeat(character);

    if (!isOpen || allowedFeatIds.length === 0) return null;

    return (
        <FeatBrowser
            onClose={onClose}
            onSelect={(feat, _source, choices, grantedItems) => {
                onApply(feat.id, { feat, choices, grantedItems });
                onClose();
            }}
            characterLevel={20}
            character={character}
            allowedFeatIds={allowedFeatIds}
            ignoreFeatLevelPrerequisite={ignoreLevelPrerequisite}
            preSelectedFeatId={current?.featId ?? null}
            replacingFeatId={current?.featId}
            title={t('builder.chooseHeritageFeat') || 'Choose Your Heritage Feat'}
        />
    );
};

export default HeritageFeatModal;
