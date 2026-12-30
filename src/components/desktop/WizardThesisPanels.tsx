/**
 * Pannelli delle tesi arcane del Mago giocabili da tavolo: Spell Blending (scambi di slot), Staff Nexus (cariche),
 * Experimental Spellshaping (talento giornaliero) e l'uso extra di Bond Conservation.
 */
import React, { useState } from 'react';
import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { getStaffPreparationCapacity } from '../../utils/wizardArcaneThesis';
import {
    hasSpellBlending, setSpellBlending, MAX_BLENDING_RANK, hasStaffNexus, getStaffCharges, prepareStaff, spendStaffCharge,
    hasExperimentalSpellshaping, getDailySpellshapeOptions, setDailySpellshape,
} from '../../utils/wizardThesisTools';
import { resolveBondConservation } from '../../utils/wizardBond';
import { getMaxSlotRank } from '../../utils/spellRanks';
import { Icon } from '../common/Icon';

interface Props { character: Character; onCharacterUpdate: (c: Character) => void }

export const BondConservationNotice: React.FC<Props> = ({ character, onCharacterUpdate }) => {
    const { language } = useLanguage();
    if (!character.wizardBondConservation) return null;
    const it = language === 'it';
    return (
        <p className="tab-description" data-testid="bond-conservation-notice">
            {it
                ? 'Conservazione del Legame: hai un uso extra di Scaricare Oggetto Legato per un incantesimo di almeno 2 gradi inferiori al precedente; va usato entro la fine del tuo prossimo turno.'
                : 'Bond Conservation: you have an extra use of Drain Bonded Item for a spell at least 2 ranks lower than the previous one; use it before the end of your next turn.'}{' '}
            <button type="button" className="btn-secondary" onClick={() => onCharacterUpdate(resolveBondConservation(character))}>
                {it ? 'Usato / scaduto' : 'Used / expired'}
            </button>
        </p>
    );
};

export const WizardThesisPanels: React.FC<Props> = ({ character, onCharacterUpdate }) => {
    const { language } = useLanguage();
    const it = language === 'it';
    const top = getMaxSlotRank(character);
    const ranks = Array.from({ length: top }, (_, i) => i + 1);
    const blendRanks = ranks.filter(r => r <= MAX_BLENDING_RANK);
    const [trade, setTrade] = useState({ from: 1, to: 2 });
    const [staffRanks, setStaffRanks] = useState<number[]>([1]);

    const saved = character.wizardSpellBlending;
    const blending = saved && {
        trades: (saved.trades ?? []).filter(tr => tr.to <= MAX_BLENDING_RANK && tr.from <= MAX_BLENDING_RANK),
        cantripTradeRank: saved.cantripTradeRank && saved.cantripTradeRank <= MAX_BLENDING_RANK ? saved.cantripTradeRank : undefined,
    };
    const staffCap = getStaffPreparationCapacity(character);
    const dailyOptions = getDailySpellshapeOptions(character);

    return (
        <div className="thesis-abilities" data-testid="wizard-thesis-panels">
            {hasSpellBlending(character) && (
                <div className="ability-item">
                    <div className="ability-name">{it ? 'Fusione di Incantesimi: scambi di oggi' : 'Spell Blending: trades of the day'}</div>
                    <div className="ability-description">
                        {it
                            ? 'Due slot dello stesso grado diventano uno slot bonus fino a 2 gradi sopra (un solo bonus per grado); oppure uno slot diventa due trucchetti extra (un solo scambio). Gli slot si aggiornano subito.'
                            : 'Two slots of the same rank become a bonus slot up to 2 ranks higher (one bonus per rank); or one slot becomes two extra cantrips (one trade only). Slots update immediately.'}
                    </div>
                    <div>
                        {(blending?.trades || []).map((tr, i) => (
                            <span key={i} style={{ marginRight: 8 }}>
                                2×{tr.from} → 1×{tr.to}{' '}
                                <button type="button" className="spell-remove-btn" onClick={() => onCharacterUpdate(setSpellBlending(character, { ...blending!, trades: blending!.trades.filter((_, j) => j !== i) }))} aria-label={it ? 'Rimuovi' : 'Remove'}><Icon name="close" /></button>
                            </span>
                        ))}
                        {blending?.cantripTradeRank ? (
                            <span>
                                1×{blending.cantripTradeRank} → {it ? '2 trucchetti' : '2 cantrips'}{' '}
                                <button type="button" className="spell-remove-btn" onClick={() => onCharacterUpdate(setSpellBlending(character, { trades: blending.trades }))} aria-label={it ? 'Rimuovi' : 'Remove'}><Icon name="close" /></button>
                            </span>
                        ) : null}
                    </div>
                    <div className="wizard-bond-actions">
                        <select value={trade.from} onChange={e => setTrade({ from: Number(e.target.value), to: Math.min(Number(e.target.value) + 1, top) })}>
                            {blendRanks.slice(0, -1).map(r => <option key={r} value={r}>{it ? `2 slot di grado ${r}` : `2 rank-${r} slots`}</option>)}
                        </select>
                        <select value={trade.to} onChange={e => setTrade({ ...trade, to: Number(e.target.value) })}>
                            {blendRanks.filter(r => r > trade.from && r <= trade.from + 2).map(r => <option key={r} value={r}>{it ? `→ 1 slot di grado ${r}` : `→ 1 rank-${r} slot`}</option>)}
                        </select>
                        <button type="button" className="btn-secondary" onClick={() => onCharacterUpdate(setSpellBlending(character, { ...blending, trades: [...(blending?.trades || []), trade] }))}>
                            {it ? 'Scambia' : 'Trade'}
                        </button>
                        <select value={blending?.cantripTradeRank || ''} onChange={e => onCharacterUpdate(setSpellBlending(character, { trades: blending?.trades || [], cantripTradeRank: e.target.value ? Number(e.target.value) : undefined }))}>
                            <option value="">{it ? 'Nessuno slot → trucchetti' : 'No slot → cantrips'}</option>
                            {blendRanks.map(r => <option key={r} value={r}>{it ? `1 slot di grado ${r} → 2 trucchetti` : `1 rank-${r} slot → 2 cantrips`}</option>)}
                        </select>
                    </div>
                </div>
            )}
            {hasStaffNexus(character) && (
                <div className="ability-item">
                    <div className="ability-name">{it ? 'Legame del Bastone: cariche' : 'Staff Nexus: charges'}</div>
                    <div className="ability-description">
                        {it
                            ? `Alla preparazione spendi fino a ${staffCap} incantesimo/i: le cariche sono la somma dei loro gradi e svaniscono dopo 24 ore. L'incantesimo di 1° grado del bastone costa 1 carica, il trucchetto nessuna.`
                            : `At daily preparation expend up to ${staffCap} spell(s): charges equal the sum of their ranks and dissipate after 24 hours. The staff's 1st-rank spell costs 1 charge, the cantrip none.`}
                    </div>
                    <div className="wizard-bond-actions" data-testid="staff-nexus-controls">
                        {staffRanks.map((r, i) => (
                            <select key={i} value={r} onChange={e => setStaffRanks(staffRanks.map((x, j) => (j === i ? Number(e.target.value) : x)))}>
                                {ranks.map(k => <option key={k} value={k}>{it ? `grado ${k}` : `rank ${k}`}</option>)}
                            </select>
                        ))}
                        {staffRanks.length < staffCap && <button type="button" className="btn-secondary" onClick={() => setStaffRanks([...staffRanks, 1])}>+</button>}
                        <button type="button" className="btn-secondary" onClick={() => onCharacterUpdate(prepareStaff(character, staffRanks.slice(0, staffCap)))}>
                            {it ? 'Prepara bastone' : 'Prepare staff'}
                        </button>
                        <strong>{it ? 'Cariche' : 'Charges'}: {getStaffCharges(character)}</strong>
                        <button type="button" className="btn-secondary" disabled={getStaffCharges(character) < 1} onClick={() => onCharacterUpdate(spendStaffCharge(character))}>−1</button>
                    </div>
                </div>
            )}
            {hasExperimentalSpellshaping(character) && dailyOptions.length > 0 && (
                <div className="ability-item">
                    <div className="ability-name">{it ? 'Magimorfico giornaliero' : 'Daily spellshape'}</div>
                    <div className="ability-description">
                        {it ? 'Talento magimorfico da mago fino a metà del tuo livello, valido fino alla prossima preparazione giornaliera. Compare nella barra Magimorfico della scheda incantesimi.' : 'A wizard spellshape feat up to half your level, usable until the next daily preparations. It shows in the Spellshape bar of the spells tab.'}
                    </div>
                    <select value={character.wizardDailySpellshape?.selectedFeatId || ''} onChange={e => onCharacterUpdate(setDailySpellshape(character, e.target.value || undefined))}>
                        <option value="">{it ? '— nessuno —' : '— none —'}</option>
                        {dailyOptions.map(f => <option key={f.id} value={f.rawId || f.id}>{language === 'it' ? f.nameIt || f.name : f.name}</option>)}
                    </select>
                </div>
            )}
        </div>
    );
};
