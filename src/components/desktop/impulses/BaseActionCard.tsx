import React from 'react';
import { Icon } from '../../common/Icon';
import { ActionIcon } from '../../../utils/actionIcons';
import { localizeTrait } from '../../../utils/traitLabel';
import { useLanguage, useLocalizedName } from '../../../hooks/useLanguage';
import type { LoadedAction } from '../../../data/pf2e-loader';

/** Card di un'azione base del Cinetista (Base Kinesis, Channel Elements, Pacifying Infusion) */
export const BaseActionCard: React.FC<{ action: LoadedAction; onOpen: () => void }> = ({ action, onOpen }) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const traitText = (slug: string): string => localizeTrait(slug, language, t);
    return (
        <div
            className="impulse-card clickable"
            style={{
                borderLeft: `4px solid #666`
            }}
            onClick={onOpen}
        >
            <div className="impulse-header">
                <span className="impulse-element-icon" aria-hidden="true"><Icon name="lightning" /></span>
                <span className="impulse-name">
                    {ln(action)}
                </span>
            <div className="impulse-cost">
                <ActionIcon cost={action.cost} />
            </div>
            </div>

            <div className="impulse-traits">
                {action.traits.slice(0, 4).map(trait => (
                    <span key={trait} className={`trait-badge trait-${trait.toLowerCase()}`}>
                        {traitText(trait)}
                    </span>
                ))}
                {action.traits.length > 4 && (
                    <span className="trait-badge">
                        +{action.traits.length - 4}
                    </span>
                )}
            </div>
        </div>
    );
};
