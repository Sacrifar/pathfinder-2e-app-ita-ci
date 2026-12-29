import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../hooks/useLanguage';
import type { DiceRoll } from '../../types/dice';
import { DEGREE_KEYS, degreeName, effectiveApplied, type DegreeIndex } from '../../utils/degreeOfSuccess';
import { checkRollOutcome } from '../../utils/checkRollDegree';
import { saveRollOutcome, saveSourceLabel } from '../../utils/saveRollDegree';
import { localizeSourceName } from '../../utils/sourceNameLabel';

/**
 * Outcome of a saving throw, skill check or Perception check in the dice window: the player types the DC (from the GM, the spell or the
 * situation) and sees the degree of success with the character's adjustments applied (Juggernaut, Emotionless or Sure Feet confirmed on
 * the tick...). Without a DC there is no outcome. Rendered with `key={roll.id}` so every new roll starts with an empty DC.
 */
export function RollOutcome({ roll, onOutcome, notesHost }: {
    roll: DiceRoll;
    /** Told the degree each time it changes (null while no DC is typed): the critical banner follows it */
    onOutcome?: (rollId: string, degree: DegreeIndex | null) => void;
    /** The aria-live list that lives in the dice window from before the roll (null while it is not mounted yet): the notes go into it. Omitted: own list. */
    notesHost?: HTMLElement | null;
}) {
    const { t, language } = useLanguage();
    const [dcText, setDcText] = useState('');
    const { saveRoll, degreeRoll } = roll;
    const dc = dcText.trim() === '' ? null : Number(dcText);
    const d20 = roll.rolls.length === 1 && roll.rolls[0].sides === 20 && roll.rolls[0].count === 1 ? roll.rolls[0].results[0] : undefined;
    const outcome = saveRoll
        ? saveRollOutcome({ total: roll.total, d20, saveRoll }, dc)
        : degreeRoll ? checkRollOutcome({ total: roll.total, d20 }, degreeRoll, dc) : null;
    const degree = outcome ? outcome.degree : null;
    useEffect(() => {
        if (roll.id) onOutcome?.(roll.id, degree);
    }, [onOutcome, roll.id, degree]);
    if (!saveRoll && !degreeRoll) return null;
    const applied = outcome ? effectiveApplied(outcome) : null;
    const text = outcome ? degreeName(outcome.degree, language === 'it' ? 'it' : 'en') : '';
    const dcLabel = t(degreeRoll?.dcLabel === 'ac' ? 'dice.attackAc' : 'dice.saveDc');
    // Notes of the outcome (Retreating Finisher: a free Step on a failure): with the DC typed only the ones of the computed degree, without it a compact list
    // that says for each one the outcome it is for
    // A note with `insteadOn` is also offered on those outcomes as a choice («You can instead: …»: a finisher that succeeds can apply its failure effect instead)
    const degreeKey = outcome ? DEGREE_KEYS[outcome.degree] : undefined;
    const notes = (degreeRoll?.notes ?? []).filter(n => !degreeKey || n.outcomes.includes(degreeKey) || !!n.insteadOn?.includes(degreeKey));
    const noteSource = (n: { source: string; sourceIt?: string }) => (language === 'it' ? n.sourceIt ?? localizeSourceName(n.source, language) : n.source);
    const noteItems = notes.map((n, i) => (
        <li key={i}>
            {!degreeKey && <strong>{n.outcomes.map(o => t(`dice.outcomeNote.${o}`)).join(' / ')}: </strong>}
            {degreeKey && !n.outcomes.includes(degreeKey) && <strong>{t('dice.outcomeNote.instead')}: </strong>}
            {language === 'it' ? n.textIt : n.text} <em>({noteSource(n)})</em>
            {!degreeKey && n.insteadOn && <em> · {t('dice.outcomeNote.insteadHint')}</em>}
        </li>
    ));
    return (
        <div className="save-outcome">
            <label className="save-outcome-dc">
                <span>{dcLabel}</span>
                <input
                    type="number"
                    inputMode="numeric"
                    value={dcText}
                    onChange={e => setDcText(e.target.value)}
                    placeholder="—"
                    aria-label={dcLabel}
                />
            </label>
            {outcome && (
                <span className={`save-outcome-result degree-${outcome.degree}`} role="status">
                    {t('dice.saveOutcome')}: <strong>{text.charAt(0).toUpperCase() + text.slice(1)}</strong>
                    {applied && <em> ({saveSourceLabel(applied.label, language)})</em>}
                </span>
            )}
            {/* The live region stays mounted and in the accessibility tree (empty when there is no note, so it takes no room) so a note that appears after the DC is typed is announced.
                With `notesHost` (the dice window) the region already exists BEFORE the roll, outside this component, and the notes are rendered into it: a region mounted together with its first content is not announced */}
            {notesHost === undefined ? <ul className="save-outcome-notes" aria-live="polite">{noteItems}</ul> : notesHost && createPortal(noteItems, notesHost)}
        </div>
    );
}
