import React, { useState } from 'react';
import type { Character } from '../../types/character';
import type { LoadedTactic } from '../../data/tactics';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { BALLISTA_MAX_ASSISTING, getTacticRolls, type TacticRoll } from '../../utils/tacticRolls';
import { bannerStopsTactic } from '../../utils/tacticBannerAura';
import { getTacticLines } from '../../utils/tacticDC';
import { TACTIC_USE, isTacticUsed, restoreTactic, spendTactic } from '../../utils/tacticUse';
import { SIGNAL_TACTIC_IDS } from '../../utils/tacticSignal';
import { useSessionCharacterRole } from '../../hooks/useSessionCharacterRole';
import { sendTacticSignal } from '../../services/gmSession';
import { showActionNotice } from '../../utils/actionNotice';
import { CryHavocCard } from './CryHavocCard';

interface Props {
    character: Character;
    tactic: LoadedTactic;
    /** Without it the uses can be seen but not marked */
    onCharacterUpdate?: (character: Character) => void;
}

/** A parte: il tiro dei dadi serve solo alle tattiche che ne hanno uno */
const TacticRollButtons: React.FC<{ rolls: TacticRoll[]; disabled: boolean }> = ({ rolls, disabled }) => {
    const { t } = useLanguage();
    const { rollDice } = useDiceRoller();
    return (
        <div className="tactic-use-rolls">
            {rolls.map(roll => (
                <button
                    key={roll.key}
                    type="button"
                    className="tactic-use-button"
                    disabled={disabled}
                    // keys, not translated text: the roll history follows the language of whoever reads it
                    onClick={() => rollDice(roll.formula, t(roll.key), { labelParts: [{ k: roll.key }] })}
                >
                    {t(roll.key)} {roll.shown}
                </button>
            ))}
        </div>
    );
};

/** Sulla carta di una tattica preparata: la CD che il nemico affronta, i numeri che dipendono dal livello e l'uso limitato */
export const TacticUseBlock: React.FC<Props> = ({ character, tactic, onCharacterUpdate }) => {
    const { t } = useLanguage();
    // Quanti compagni aiutano vale per il tiro di adesso: non si salva sul personaggio
    const [assisting, setAssisting] = useState(1);
    const getName = useLocalizedName();
    // L'avviso agli alleati ha senso solo per il personaggio con cui si e' in sessione
    const role = useSessionCharacterRole(character);
    const use = TACTIC_USE[tactic.name];
    const lines = getTacticLines(character, tactic.name, t);
    const rolls = getTacticRolls(character, tactic.name, assisting);
    // Segnalare una tattica a uso limitato la spende: senza modo di salvarlo il tasto non c'e'
    const canSignal = role === 'self' && SIGNAL_TACTIC_IDS.has(tactic.id) && (!use?.frequency || !!onCharacterUpdate);
    if (!use && lines.length === 0 && rolls.length === 0 && !canSignal) return null;

    const used = isTacticUsed(character, tactic.id);
    const stopped = bannerStopsTactic(character, tactic);
    const signal = () => {
        sendTacticSignal(tactic.id);
        if (use?.frequency) onCharacterUpdate?.(spendTactic(character, tactic.id));
        showActionNotice(t('tactics.use.signalSent').replace('{tactic}', () => getName(tactic)));
    };

    return (
        // The card opens its detail window on click: what is done here stays here
        <div className="tactic-use" onClick={e => e.stopPropagation()}>
            {lines.map(line => <p key={line} className="tactic-use-line">{line}</p>)}
            {tactic.name === 'Cry Havoc!' && <CryHavocCard character={character} onCharacterUpdate={onCharacterUpdate} />}
            {tactic.name === 'Insta-Ballista' && (
                <label className="tactic-use-assisting">
                    <span>{t('tactics.use.assisting')}</span>
                    <select value={assisting} onChange={e => setAssisting(Number(e.target.value))}>
                        {Array.from({ length: BALLISTA_MAX_ASSISTING }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                </label>
            )}
            {rolls.length > 0 && <TacticRollButtons rolls={rolls} disabled={stopped} />}
            {canSignal && (
                <div className="tactic-use-rolls">
                    <button type="button" className="tactic-use-button" disabled={stopped || (!!use?.frequency && used)} onClick={signal}>
                        {t('tactics.use.signal')}
                    </button>
                </div>
            )}
            {use?.frequency && (
                <div className="tactic-use-frequency">
                    <span className={used ? 'tactic-use-spent' : undefined}>
                        {used ? `${t('tactics.use.used')} · ` : ''}{t(`tactics.use.per.${use.frequency}`)}
                    </span>
                    {onCharacterUpdate && (
                        <button
                            type="button"
                            className="tactic-use-button"
                            disabled={!used && stopped}
                            onClick={() => onCharacterUpdate(used ? restoreTactic(character, tactic.id) : spendTactic(character, tactic.id))}
                        >
                            {t(used ? 'tactics.use.restore' : 'tactics.use.spend')}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default TacticUseBlock;
