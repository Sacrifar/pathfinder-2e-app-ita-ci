import { useLanguage } from '../../hooks/useLanguage';
import { summarizeObservers, type StealthObserver, type StealthOutcome } from '../../services/gmStealthDetection';

/** GM-only note under a combatant that rolled Stealth for initiative: who does not notice it (total >= their Perception DC) and who does. */
export function StealthDetectionInfo({ outcome }: { outcome: StealthOutcome }) {
    const { t } = useLanguage();
    const list = (observers: StealthObserver[]) => summarizeObservers(observers).map(o => (
        `${o.name}${o.count > 1 ? ` ×${o.count}` : ''} (${t('gm.stealthDc')} ${o.dc})`
    )).join(', ');
    if (outcome.undetectedBy.length + outcome.detectedBy.length + outcome.unknownDc.length === 0) return null;
    return (
        <div className="gm-stealth-info" title={t('gm.stealthInfoTitle')} data-testid="stealth-info">
            {outcome.undetectedBy.length > 0 && <p className="undetected">{t('gm.stealthUndetectedBy')}: {list(outcome.undetectedBy)}</p>}
            {outcome.detectedBy.length > 0 && <p className="detected">{t('gm.stealthDetectedBy')}: {list(outcome.detectedBy)}</p>}
            {outcome.unknownDc.length > 0 && <p className="unknown">{t('gm.stealthUnknownDc')}: {summarizeObservers(outcome.unknownDc).map(o => `${o.name}${o.count > 1 ? ` ×${o.count}` : ''}`).join(', ')}</p>}
        </div>
    );
}
