import type { Character } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { DetailModal } from './DetailModal';
import { PlanChoiceSummary } from './PlanChoiceSummary';

export function DeepLoreModal({ isOpen, onClose, character }: {
    isOpen: boolean; onClose: () => void; character: Character; onCharacterUpdate: (character: Character) => void;
}) {
    const { t } = useLanguage();
    return <DetailModal isOpen={isOpen} onClose={onClose} title={t('deepLore.title')}>
        <PlanChoiceSummary character={character} ids={['deep-lore-']} />
    </DetailModal>;
}
