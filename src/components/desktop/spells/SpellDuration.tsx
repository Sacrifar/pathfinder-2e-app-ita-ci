import { useLanguage } from '../../../hooks/useLanguage';
import { localizeSpellDuration } from '../../../utils/spellText';

/** The desktop column is narrow. Keep the whole localized value on hover and in the accessible name. */
export function SpellDuration({ duration }: { duration?: string | null }) {
    const { language, t } = useLanguage();
    const label = t('spell.duration');
    const text = localizeSpellDuration(duration, language) || '—';
    return <span className="spell-row-duration" data-label={label} role="group" title={text} aria-label={`${label}: ${text}`}>{text}</span>;
}
