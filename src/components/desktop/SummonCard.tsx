import { useState } from 'react';
import { getSpells } from '../../data';
import { getContentNameIt } from '../../data/translations';
import { FEARSOME_FAMILIAR_ID } from '../../utils/summonSources';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { useCreatureTexts } from '../../hooks/useCreatureTexts';
import { localizedCreatureName, localizeMonsterForDisplay } from '../../utils/summonLocalization';
import { summonSpellSlug } from '../../utils/summonRules';
import {
    applySummonDamage, applySummonHealing, commitDraftNumber, getSummonStatus, setSummonHp, setSummonTempHp, toggleSummonSustained,
    type SummonPet,
} from '../../utils/summonedCreatures';
import type { Character } from '../../types/character';
import { GMMonsterStatBlock } from './GMMonsterStatBlock';
import { SummonModifiersPanel } from './SummonModifiersPanel';
import { MinionEffects } from './MinionEffects';
import { getMinionNumbers, getPetNature } from '../../utils/minionModifiers';
import { statblockView } from '../../utils/minionView';
import { getSummonModifiers } from '../../utils/summonModifiers';
import '../../styles/summon-card.css';

export interface SummonCardProps {
    pet: SummonPet;
    /** Applica una modifica pura alla creatura (il pannello la porta sul personaggio corrente). */
    onChange: (update: (pet: SummonPet) => SummonPet) => void;
    /** Interrompi: toglie la creatura dall'elenco. */
    onDismiss: () => void;
    /** Il personaggio che evoca: dalle sue fonti (oggetti, talenti) dipendono gli interruttori dei modificatori. Senza, nessun interruttore. */
    character?: Pick<Character, 'equipment' | 'feats' | 'level'>;
    /** Il padrone, per effetti e condizioni sulla creatura: senza, la scheda mostra lo statblock com'e' salvato */
    owner?: { character: Character; onCharacterUpdate: (character: Character) => void };
}

function parseAmount(text: string): number {
    const n = Number.parseInt(text, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
}

interface DraftNumberInputProps {
    id: string;
    value: number;
    min: number;
    max?: number;
    /** Chiamata con il numero scritto, solo su blur / Invio e solo se la bozza e' un numero (campo vuoto: nessuna modifica). */
    onCommit: (value: number) => void;
}

/** Campo numerico con bozza locale: si puo' svuotare e riscrivere senza passaggi intermedi sulla creatura; il valore si applica su blur / Invio. */
function DraftNumberInput({ id, value, min, max, onCommit }: DraftNumberInputProps) {
    const [draft, setDraft] = useState<string | null>(null);
    const commit = () => {
        if (draft === null) return;
        const n = commitDraftNumber(draft);
        setDraft(null);
        if (n !== null) onCommit(n);
    };
    return (
        <input
            id={id} className="summon-card-input" type="number" inputMode="numeric" min={min} max={max}
            value={draft ?? String(value)}
            onChange={e => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={e => {
                if (e.key === 'Enter') commit();
                else if (e.key === 'Escape') setDraft(null);
            }}
        />
    );
}

/** Incantesimo (dell'archivio) che ha evocato la creatura, trovato da `sourceId`: il nome si localizza a schermo, non si legge dal nome salvato. */
function findSourceSpell(data: SummonPet['data']) {
    if (data.sourceKind !== 'spell' || !data.sourceId) return undefined;
    return getSpells().find(s => summonSpellSlug(s.name) === data.sourceId);
}

/** Testo di regole proprio dell'oggetto quando differisce da quello generale dell'incantesimo sostenuto (Viper Arrow, Wand of the Ash Puppet). */
const ITEM_RULES_KEYS: Readonly<Record<string, string>> = {
    'viper-arrow': 'summon.card.rules.viperArrow',
    'wand-of-the-ash-puppet': 'summon.card.rules.ashPuppet',
};

/** Scheda di una creatura evocata (Pet `summon`): PF, round, Mantieni, regole del servitore e statblock completo. */
export function SummonCard({ pet, onChange, onDismiss, character, owner }: SummonCardProps) {
    const { t, language } = useLanguage();
    useCreatureTexts(); // the Italian texts of abilities and descriptions load on demand: draw again when they arrive
    const getName = useLocalizedName();
    const [amount, setAmount] = useState('');
    const { data } = pet;
    // The saved creature keeps its English name: the Italian one is applied at render time
    const shownName = localizedCreatureName(pet.name, language);
    const status = getSummonStatus(pet);
    const ended = status !== 'active';
    const amountValue = parseAmount(amount);
    const sourceSpell = findSourceSpell(data);
    // The creature is a minion: effects, conditions and the summoner's auras change the numbers shown, not the saved statblock
    const nature = owner ? getPetNature(owner.character, pet) : undefined;
    const statblock = owner && nature
        ? statblockView(data.statblock, getMinionNumbers(owner.character, pet.id, nature), !!getSummonModifiers(pet).remains)
        : data.statblock;
    // Item and feat sources keep the English name they were summoned with: the Italian one is read at render time (translations load late)
    const nameCategory = data.sourceKind === 'item' ? 'equipment' : data.sourceKind === 'feat' ? 'feat' : null;
    const sourceLabel = sourceSpell
        ? getName(sourceSpell)
        : (language === 'it' && nameCategory && data.sourceName ? getContentNameIt(nameCategory, data.sourceName) : undefined) ?? data.sourceName;
    const hidesFamiliar = data.sourceKind === 'feat' && data.sourceId === FEARSOME_FAMILIAR_ID.slug;
    const rulesKey = (data.sourceKind === 'item' && data.sourceId && ITEM_RULES_KEYS[data.sourceId]) || 'summon.card.rules';
    // castRank 0: the source is not a spell (impulse, item activation), so there is no rank to show
    const subtitle = sourceLabel && data.castRank <= 0
        ? sourceLabel
        : sourceLabel
        ? t('summon.card.source').replace('{spell}', sourceLabel).replace('{rank}', String(data.castRank))
        : t('summon.card.rankOnly').replace('{rank}', String(data.castRank));
    const commandLabel = data.requiresSustain ? t('summon.card.sustain') : t('summon.card.command');

    return (
        <article className={`summon-card${ended ? ' summon-card-ended' : ''}`} aria-label={shownName}>
            <header className="summon-card-header">
                <div className="summon-card-title">
                    <h4 className="summon-card-name">{shownName}</h4>
                    <span className="summon-card-sub">
                        {t('summon.card.level').replace('{level}', String(data.statblock.level))} · {subtitle}
                    </span>
                </div>
                <button type="button" className="btn btn-secondary btn-sm summon-card-dismiss" onClick={onDismiss}>
                    {t('summon.active.dismiss')}
                </button>
            </header>

            {ended && (
                <p className="summon-card-alert" role="status">
                    <strong>{t(`summon.status.${status}`)}.</strong> {t(`summon.card.hint.${status}`)}
                </p>
            )}

            <div className="summon-card-controls">
                <div className="summon-card-field">
                    <label className="summon-card-label" htmlFor={`summon-hp-${pet.id}`}>{t('summon.card.hp')}</label>
                    <span className="summon-card-hp">
                        <DraftNumberInput
                            id={`summon-hp-${pet.id}`} min={0} max={data.hp.max} value={data.hp.current}
                            onCommit={n => onChange(p => setSummonHp(p, n))}
                        />
                        <span className="summon-card-max">/ {data.hp.max}</span>
                    </span>
                </div>
                <div className="summon-card-field">
                    <label className="summon-card-label" htmlFor={`summon-temp-${pet.id}`}>{t('summon.card.tempHp')}</label>
                    <DraftNumberInput
                        id={`summon-temp-${pet.id}`} min={0} value={data.tempHp ?? 0}
                        onCommit={n => onChange(p => setSummonTempHp(p, n))}
                    />
                </div>
                <div className="summon-card-field summon-card-field-amount">
                    <label className="summon-card-label" htmlFor={`summon-amount-${pet.id}`}>{t('summon.card.amount')}</label>
                    <span className="summon-card-amount">
                        <input
                            id={`summon-amount-${pet.id}`} className="summon-card-input" type="number" inputMode="numeric"
                            min={0} value={amount} onChange={e => setAmount(e.target.value)}
                        />
                        <button
                            type="button" className="btn btn-secondary btn-sm summon-card-damage" disabled={amountValue === 0}
                            onClick={() => { onChange(p => applySummonDamage(p, amountValue)); setAmount(''); }}
                        >
                            {t('hp.damage')}
                        </button>
                        <button
                            type="button" className="btn btn-secondary btn-sm summon-card-heal" disabled={amountValue === 0}
                            onClick={() => { onChange(p => applySummonHealing(p, amountValue)); setAmount(''); }}
                        >
                            {t('hp.heal')}
                        </button>
                    </span>
                </div>
            </div>

            <div className="summon-card-turn">
                <span className="summon-card-stat">{t('summon.card.actionsReactions')}</span>
                <span className="summon-card-stat">
                    {data.roundsRemaining === undefined
                        ? t('summon.card.noLimit')
                        : t('summon.active.rounds').replace('{n}', String(data.roundsRemaining))}
                </span>
                <button
                    type="button" className={`btn btn-sm summon-card-sustain ${data.sustained && !ended ? 'btn-primary' : 'btn-secondary'}`}
                    aria-pressed={data.sustained && !ended} disabled={status === 'banished' || status === 'expired'}
                    onClick={() => onChange(toggleSummonSustained)}
                >
                    {commandLabel}
                </button>
                <span className="summon-card-stat summon-card-commanded">
                    {data.sustained && !ended ? t('summon.card.commanded') : t('summon.card.notCommanded')}
                </span>
            </div>

            {hidesFamiliar && <p className="summon-card-rules">{t('summon.card.hint.fearsomeFamiliar')}</p>}
            <p className="summon-card-rules">{t(rulesKey)}</p>

            {character && <SummonModifiersPanel pet={pet} character={character} onChange={onChange} />}
            {owner && nature && <MinionEffects character={owner.character} onCharacterUpdate={owner.onCharacterUpdate} minionId={pet.id} nature={nature} name={shownName} />}

            <details className="summon-card-statblock" open>
                <summary>{t('summon.card.statblock')}</summary>
                <GMMonsterStatBlock monster={localizeMonsterForDisplay(statblock, language)} ownerRoll />
            </details>
        </article>
    );
}
