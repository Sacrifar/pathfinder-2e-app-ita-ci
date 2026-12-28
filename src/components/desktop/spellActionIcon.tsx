import { ActionIcon } from '../../utils/actionIcons';
import { localizeCastTime } from '../../utils/spellText';

// Action icon mapping - returns the cost type for ActionIcon component
export const getSpellActionCost = (castTime: string): '1' | '2' | '3' | 'free' | 'reaction' | null => {
    const time = (castTime || '').toLowerCase().trim().replace(/-/g, ' ');
    if (time === '1' || time === 'single action' || time === 'one action' || time === '1 action') return '1';
    if (time === '2' || time === 'two actions' || time === '2 actions') return '2';
    if (time === '3' || time === 'three actions' || time === '3 actions') return '3';
    if (time === 'free' || time === 'free action') return 'free';
    if (time === 'reaction') return 'reaction';
    // For longer cast times like "1 minute", "10 minutes", etc. - return null to show text
    return null;
};

// Render spell action icon or text for non-standard cast times
export const renderSpellActionIcon = (castTime: string, language: string = 'en') => {
    const cost = getSpellActionCost(castTime);
    if (cost) {
        return <ActionIcon cost={cost} />;
    }
    // Longer cast times ("1 minute", "1 to 3"): localized text; "—" when missing
    return <span className="spell-cast-time-text">{localizeCastTime(castTime, language) || '—'}</span>;
};
