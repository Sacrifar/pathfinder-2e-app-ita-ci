import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import { formatBulk } from '../../../utils/bulk';

interface BulkTrackerProps {
    currentBulk: number;
    maxBulk: number;
    encumberedBulk: number;
    totalBulkReduction: number;
    isEncumbered: boolean;
    isOverloaded: boolean;
}

export const BulkTracker: React.FC<BulkTrackerProps> = ({
    currentBulk, maxBulk, encumberedBulk, totalBulkReduction, isEncumbered, isOverloaded,
}) => {
    const { t } = useLanguage();
    return (
        <div className="bulk-tracker">
            <div className="bulk-header">
                <span className="bulk-label">{t('stats.bulk') || 'Bulk'}</span>
                <span className={`bulk-value ${isOverloaded ? 'overloaded' : isEncumbered ? 'encumbered' : ''}`}>
                    {formatBulk(currentBulk, '0')} / {maxBulk}
                    {totalBulkReduction > 0 && (
                        <span className="bulk-reduction" title={t('gear.containerReduction')}>
                            (-{formatBulk(totalBulkReduction, '0')})
                        </span>
                    )}
                </span>
            </div>
            <div className="bulk-bar">
                <div
                    className={`bulk-fill ${isOverloaded ? 'overloaded' : isEncumbered ? 'encumbered' : ''}`}
                    style={{ width: `${Math.min((currentBulk / maxBulk) * 100, 100)}%` }}
                />
                <div
                    className="bulk-encumbered-marker"
                    style={{ left: `${(encumberedBulk / maxBulk) * 100}%` }}
                />
            </div>
            {isEncumbered && !isOverloaded && (
                <span className="bulk-warning">{t('status.encumbered') || 'Encumbered'}</span>
            )}
            {isOverloaded && (
                <span className="bulk-danger">{t('status.overloaded') || 'Overloaded'}</span>
            )}
        </div>
    );
};
