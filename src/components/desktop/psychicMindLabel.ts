import { getPsychicSubconsciousMind } from '../../utils/characterChoices';
import { abilityShortLabel } from '../../utils/customPackLabels';

/** Both class pickers need the key attribute in the visible part of a closed select. */
export function psychicMindLabel(id: string, language: string, t: (key: string) => string) {
    const mind = getPsychicSubconsciousMind({ psychicSubconsciousMind: id });
    if (!mind) return undefined;
    return `${abilityShortLabel(t, mind.keyAbility)} · ${language === 'it' ? mind.nameIt : mind.name}`;
}
