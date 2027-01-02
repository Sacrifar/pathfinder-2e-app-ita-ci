import React, { useState } from 'react';
import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { planMultipliedRoll } from '../../utils/diceFormula';
import { DamageTypeIcon } from '../common/DamageFormula';
import { getRageBlasts, setRageBlastUsed, type RageBlast } from '../../utils/barbarianRageBlasts';

interface Props {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
}

/** "4d8+3" -> "4d8+3 ×2": critical hit / critical failure rolls the same dice once and multiplies the total */
function doubled(expr: string, factor: 2 | 3 = 2): string {
    return `${expr} ×${factor}`;
}

const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/**
 * Rolling cards of the Barbarian feats that are actions with their own numbers: Spirit's Wrath (wisp attack with its
 * own damage), Dragon's Rage Breath and Elemental Explosion (area damage; the target's Reflex save decides the multiplier).
 */
export const BarbarianBlastCards: React.FC<Props> = ({ character, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const [map, setMap] = useState(0); // multiple attack penalty of the wisp attack (shared with the character's own Strikes)
    const blasts = getRageBlasts(character);

    const rollDamage = (b: RageBlast, mode: 'normal' | 'crit' | 'triple' | 'half') => {
        const isMult = mode === 'crit' || mode === 'triple';
        const key = mode === 'crit' ? 'barbarian.blastCritDamage' : mode === 'triple' ? 'barbarian.blastTripleDamage' : mode === 'half' ? 'barbarian.blastHalfDamage' : 'barbarian.blastDamage';
        const label = `${t(`barbarian.blast.${b.id}`)} — ${t(key)}`;
        const plan = isMult ? planMultipliedRoll(b.damage, mode === 'triple' ? 3 : 2) : undefined;
        rollDice(plan ? plan.formula : b.damage, label, { element: b.damageType || undefined, halved: mode === 'half', isCrit: isMult, ...(plan ? { multiply: plan } : {}), labelParts: [{ k: `barbarian.blast.${b.id}` }, { s: ' — ' }, { k: key }] });
    };

    const rollAttack = (b: RageBlast) => {
        const bonus = (b.attackBonus ?? 0) + map;
        rollDice(`1d20${signed(bonus)}`, `${t('barbarian.blast.spirits-wrath')} — ${t('barbarian.blastAttack')}`, { labelParts: [{ k: 'barbarian.blast.spirits-wrath' }, { s: ' — ' }, { k: 'barbarian.blastAttack' }], deckAttack: { hit: 'bombSpell', fumble: 'ranged' } });
    };

    if (blasts.length === 0) return <p className="rage-instinct-hint">{t('barbarian.blastNone')}</p>;

    return (
        <div className="barbarian-blast-cards">
            {blasts.map(b => (
                <div key={b.id} className="rage-instinct-choice">
                    <h4 className="subsection-title">{t(`barbarian.blast.${b.id}`)}</h4>
                    <p>
                        <strong>{b.damage}</strong> <DamageTypeIcon type={b.damageType} language={language} /> · {language === 'it' ? b.areaIt : b.area}
                        {b.kind === 'save'
                            ? ` · ${t('barbarian.blastSave')} ${b.dc ?? '?'}`
                            : ` · ${t('barbarian.blastAttack')} ${signed(b.attackBonus ?? 0)}`}
                    </p>
                    <p className="rage-instinct-hint">{t(`barbarian.blastHint.${b.id}`)}</p>

                    {b.kind === 'attack' && (
                        <label className="rage-instinct-field">
                            <span>{t('barbarian.blastMap')}</span>
                            <select value={map} onChange={e => setMap(parseInt(e.target.value, 10))}>
                                <option value={0}>{t('barbarian.blastMap1')}</option>
                                <option value={-5}>{t('barbarian.blastMap2')}</option>
                                <option value={-10}>{t('barbarian.blastMap3')}</option>
                            </select>
                        </label>
                    )}

                    <div className="rage-buttons">
                        {b.kind === 'attack' && (
                            <button className="btn-primary" disabled={!b.available} onClick={() => rollAttack(b)}>
                                {t('barbarian.blastRollAttack')} ({signed((b.attackBonus ?? 0) + map)})
                            </button>
                        )}
                        <button className="btn-secondary" disabled={!b.available} onClick={() => rollDamage(b, 'normal')}>
                            {b.kind === 'save' ? t('barbarian.blastRollFail') : t('barbarian.blastRollHit')} ({b.damage})
                        </button>
                        <button className="btn-secondary" disabled={!b.available} onClick={() => rollDamage(b, 'crit')}>
                            {b.kind === 'save' ? t('barbarian.blastRollCritFail') : t('barbarian.blastRollCrit')} ({doubled(b.damage)})
                        </button>
                        {/* Triplo: solo per i colpi critici con tiro per colpire, non per il fallimento critico di un tiro salvezza */}
                        {b.kind === 'attack' && (
                            <button className="btn-secondary" disabled={!b.available} onClick={() => rollDamage(b, 'triple')}>
                                {t('barbarian.blastRollTriple')} ({doubled(b.damage, 3)})
                            </button>
                        )}
                        {b.kind === 'save' && (
                            <button className="btn-secondary" disabled={!b.available} onClick={() => rollDamage(b, 'half')}>
                                {t('barbarian.blastRollSuccess')}
                            </button>
                        )}
                        {b.id !== 'spirits-wrath' && (
                            <button className="btn-secondary" disabled={!b.available && !b.used}
                                onClick={() => onCharacterUpdate(setRageBlastUsed(character, b.id, !b.used))}>
                                {b.used ? t('barbarian.blastRestore') : t('barbarian.blastUse')}
                            </button>
                        )}
                    </div>
                    {!b.available && <p className="rage-instinct-hint">{t('barbarian.blastNeedsRage')}</p>}
                </div>
            ))}
        </div>
    );
};
