import { useMemo } from 'react';
import type { Character } from '../../types';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getFeatPlanChoicesCached } from '../../utils/featPlanCache';
import { getFeatById } from '../../data/pf2e-loader';
import { useWarmPlanCharacter } from '../../hooks/useWarmPlanCharacter';
import { notChosenKey, summaryPromptLabel } from '../../utils/planChoiceSummaryLabel';

/** Read-only view of permanent choices in a detail modal; the plan owns their editors. */
export function PlanChoiceSummary({ character, ids = [], featSlugs = [] }: { character: Character; ids?: string[]; featSlugs?: string[] }) {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    // The feat plan costs hundreds of ms: after a level change it is computed in slices on the side while the previous one stays
    const planCharacter = useWarmPlanCharacter(character, { t, language, getName }, featSlugs.length > 0);
    const slots = useMemo(() => {
        const labels = { t, language, getName };
        return [...getFeaturePlanChoices(planCharacter, labels), ...(featSlugs.length ? getFeatPlanChoicesCached(planCharacter, labels) : [])]
            .filter(slot => ids.some(id => slot.id.startsWith(id)) || slot.parentId.startsWith('feat-') && featSlugs.includes(getFeatById(planCharacter.feats[Number(slot.parentId.slice(5))]?.featId || '')?.id || ''));
    }, [planCharacter, t, language, getName, ids, featSlugs]);
    return <div className="plan-choice-summary">
        {slots.map(slot => {
            const label = summaryPromptLabel(slot, t('builder.choice'));
            return <p key={slot.id}><strong>{label}: </strong>{slot.options.find(o => o.value === slot.value)?.label || slot.value || t(notChosenKey(label))}</p>;
        })}
        {slots.length > 0 && <p>{t('builder.choicesInPlan')}</p>}
    </div>;
}
