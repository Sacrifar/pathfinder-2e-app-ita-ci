import { useLanguage } from '../../hooks/useLanguage';
import { isHealthBand, type HealthBand } from '../../services/gmCombatantStats';
import '../../styles/gm-session.css';

/** A glyph that differs in shape as well as in colour, so the band is never told by colour alone (the word is always written next to it). */
const GLYPH: Record<HealthBand, string> = { unhurt: '●', wounded: '◕', badly: '◑', critical: '◔', downed: '✕' };

interface CombatantHealthBadgeProps {
    /** `healthBand` of the public table entry, read defensively: anything that is not one of the five bands shows nothing */
    band: unknown;
}

/** F6 L3. State of health of a monster in words ("Wounded"): what the players see when the GM shows health. Never a number of hit points. */
export function CombatantHealthBadge({ band }: CombatantHealthBadgeProps) {
    const { t } = useLanguage();
    if (!isHealthBand(band)) return null;
    return (
        <span className={`gm-health-badge gm-health-${band}`} title={t('gm.healthLabel')}>
            <span aria-hidden="true">{GLYPH[band]}</span> {t(`gm.health.${band}`)}
        </span>
    );
}
