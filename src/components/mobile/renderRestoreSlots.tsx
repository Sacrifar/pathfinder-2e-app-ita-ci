import type { Character } from '../../types';
import { restoreSheetSpellSlots } from '../../utils/mobileSheetUpdates';
import { showActionNotice } from '../../utils/actionNotice';

interface Props {
    character: Character;
    onCharacterUpdate: (next: Character) => void;
}

export function renderRestoreSlots({ character, onCharacterUpdate }: Props, t: (key: string) => string) {
    return <button type="button" className="mobile-wide-button" onClick={() => {
        onCharacterUpdate(restoreSheetSpellSlots(character));
        showActionNotice(t('spells.slotsRestored'));
    }}>{t('mobileSheet.restoreSlots')}</button>;
}
