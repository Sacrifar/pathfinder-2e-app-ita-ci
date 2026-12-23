import { useEffect, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import {
    adjustedBudgets,
    creaturesFromTable,
    deriveParty,
    encounterTotal,
    hazardXp,
    MAX_HAZARD_LEVEL,
    MAX_PARTY_LEVEL,
    MIN_HAZARD_LEVEL,
    MIN_PARTY_LEVEL,
    validateBoundedInteger,
    visibleThreats,
    type TableEntry,
} from '../../utils/encounterBudget';
import {
    loadHazards,
    loadStoredParty,
    MAX_STORED_HAZARDS,
    saveHazards,
    saveStoredParty,
    type StoredHazard,
} from '../../services/gmSessionCharacterParty';
import { difficultySummary } from '../../utils/gmCombatStrip';

const MAX_PARTY_SIZE = 12;
const DEFAULT_PARTY_SIZE = 4;

/**
 * Campo numerico con correzione a mano: un valore valido si applica, il campo vuoto toglie la correzione, un valore non valido
 * NON cambia quello applicato (si segnala accanto al campo, il calcolo resta com'era).
 */
function useNumberField(initial: number | undefined, min: number, max: number) {
    const [text, setText] = useState(initial === undefined ? '' : String(initial));
    const [applied, setApplied] = useState<number | undefined>(initial);
    const [invalid, setInvalid] = useState(false);
    return {
        text,
        applied,
        invalid,
        change(next: string) {
            setText(next);
            const input = validateBoundedInteger(next, min, max);
            if (input.kind === 'valid') { setApplied(input.value); setInvalid(false); }
            else if (input.kind === 'empty') { setApplied(undefined); setInvalid(false); }
            else setInvalid(true);
        },
        reset() { setText(''); setApplied(undefined); setInvalid(false); },
    };
}

export interface GMEncounterDifficultyProps {
    /** I combattenti della tabella (giocatori inclusi: non contano come creature). */
    entries: readonly TableEntry[];
    /** Un elemento per PG collegato: il suo livello, o `undefined` se il membro e' stato pubblicato da una versione vecchia. */
    memberLevels: readonly (number | undefined)[];
    /** Livello di un mostro del bestiario. */
    levelOf: (monsterId: string) => number | undefined;
    /** Codice della sessione: i pericoli inseriti si salvano per sessione su questo dispositivo. Senza, restano solo nella schermata. */
    sessionCode?: string;
    /** F6 L16-4: il riassunto «Banale · 20 PE» per la striscia sopra il tracker (`null` = ancora niente da riassumere). Il riquadro resta montato anche a pannello chiuso. */
    onSummary?: (summary: string | null) => void;
    /** Il nome della riga nella lingua di chi legge (in italiano «Anguilla Elettrica 1» per «Electric Eel 1»): solo per gli avvisi; senza, il nome salvato. */
    shownName?: (entry: TableEntry) => string;
}

/**
 * Difficolta' dell'incontro (F6 L10): XP delle creature della tabella e dei pericoli inseriti contro il budget ufficiale del gruppo.
 * Livello e numero dei PG vengono dai PG collegati e si correggono a mano; la fascia e' sempre scritta in lettere.
 */
export function GMEncounterDifficulty({ entries, memberLevels, levelOf, sessionCode, onSummary, shownName }: GMEncounterDifficultyProps) {
    const { t } = useLanguage();
    const levelField = useNumberField(loadStoredParty().override.level, MIN_PARTY_LEVEL, MAX_PARTY_LEVEL);
    const sizeField = useNumberField(loadStoredParty().override.size, 1, MAX_PARTY_SIZE);
    const override = { level: levelField.applied, size: sizeField.applied };

    const auto = deriveParty(memberLevels);
    const party = deriveParty(memberLevels, override);

    // L'archivio creature legge da qui il livello per colorare la lista: l'ultimo derivato non si perde se i PG non ci sono piu'.
    const autoLevel = auto.level;
    useEffect(() => {
        const previous = loadStoredParty();
        const derivedLevel = autoLevel ?? previous.derivedLevel;
        saveStoredParty({
            override: { ...(override.level !== undefined ? { level: override.level } : {}), ...(override.size !== undefined ? { size: override.size } : {}) },
            ...(derivedLevel !== undefined ? { derivedLevel } : {}),
        });
    }, [autoLevel, override.level, override.size]);

    // Pericoli
    const [hazards, setHazards] = useState<StoredHazard[]>(() => (sessionCode ? loadHazards(sessionCode) : []));
    const [hazardLevelText, setHazardLevelText] = useState('');
    const [hazardComplex, setHazardComplex] = useState(false);
    const [hazardName, setHazardName] = useState('');
    const [hazardInvalid, setHazardInvalid] = useState(false);
    const updateHazards = (next: StoredHazard[]) => {
        setHazards(next);
        if (sessionCode) saveHazards(sessionCode, next);
    };
    const addHazard = () => {
        const input = validateBoundedInteger(hazardLevelText, MIN_HAZARD_LEVEL, MAX_HAZARD_LEVEL);
        if (hazards.length >= MAX_STORED_HAZARDS) return;
        if (input.kind !== 'valid') { setHazardInvalid(true); return; }
        const name = hazardName.trim().slice(0, 60);
        const id = `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        updateHazards([...hazards, { id, level: input.value, complex: hazardComplex, ...(name ? { name } : {}) }]);
        setHazardLevelText('');
        setHazardName('');
        setHazardInvalid(false);
    };

    // Il nome della creatura compare solo negli avvisi: si legge nella lingua di chi guarda (la tabella e la sessione tengono il nome salvato)
    const { creatures, untracked } = creaturesFromTable(shownName ? entries.map(entry => ({ ...entry, name: shownName(entry) })) : entries, levelOf);
    // Senza PG collegati ne' correzione, il manuale parte da un gruppo di 4
    const autoSize = auto.size >= 1 ? auto.size : DEFAULT_PARTY_SIZE;
    const partySize = party.size >= 1 ? party.size : DEFAULT_PARTY_SIZE;
    const hazardLabel = (hazard: StoredHazard) => hazard.name ?? t('gm.encounter.hazardDefaultName');
    const result = party.level !== null
        ? encounterTotal(party.level, partySize, creatures, hazards.map(hazard => ({ level: hazard.level, complex: hazard.complex, name: hazardLabel(hazard) })))
        : null;
    const budgets = adjustedBudgets(partySize);
    const threats = visibleThreats(partySize);
    const hasOverride = override.level !== undefined || override.size !== undefined;
    const levelLabel = (value: number | null) => (value === null ? t('gm.encounter.autoUnknown') : t('gm.encounter.auto').replace('{value}', String(value)));
    const threatLabel = (key: string) => t(`gm.encounter.threat.${key}`);
    const invalidText = (min: number, max: number, current: string) =>
        t('gm.encounter.invalidNumber').replace('{min}', String(min)).replace('{max}', String(max)).replace('{current}', current);
    const issueKeys = { 'too-strong': 'gm.encounter.tooStrong', 'too-weak': 'gm.encounter.tooWeak', invalid: 'gm.encounter.invalidLevel' } as const;

    const hasWork = !!result && (creatures.length > 0 || untracked > 0 || hazards.length > 0 || result.issues.length > 0);
    // Una voce oltre +4 livelli non entra nel totale: la fascia calcolata sul resto sarebbe falsa («Banale · 0 PE»)
    const offScale = !!result && result.issues.some(issue => issue.status === 'too-strong');
    const summary = !result ? '' : offScale ? t('gm.encounter.offScale')
        : t('gm.encounter.summary').replace('{threat}', threatLabel(result.threat)).replace('{xp}', String(result.xp));
    const currentIndex = result && !offScale ? threats.indexOf(result.threat) : -1;
    const stripSummary = !result || !hasWork ? null : offScale ? t('gm.encounter.offScale') : difficultySummary(t, threatLabel(result.threat), result.xp);
    useEffect(() => { onSummary?.(stripSummary); }, [onSummary, stripSummary]);

    return (
        <section className="gm-encounter" aria-label={t('gm.encounter.title')}>
            <div className="gm-encounter-head">
                <h4 className="gm-encounter-title">{t('gm.encounter.title')}</h4>
                <div className="gm-encounter-party">
                    <label className="gm-encounter-field">
                        {t('gm.encounter.partyLevel')}
                        <input
                            type="number"
                            inputMode="numeric"
                            min={MIN_PARTY_LEVEL}
                            max={MAX_PARTY_LEVEL}
                            value={levelField.text}
                            placeholder={auto.level === null ? '—' : String(auto.level)}
                            aria-invalid={levelField.invalid || undefined}
                            onChange={event => levelField.change(event.target.value)}
                        />
                        <span className="gm-encounter-auto">{levelLabel(auto.level)}</span>
                        {levelField.invalid && (
                            <span className="gm-encounter-invalid" role="alert">
                                {invalidText(MIN_PARTY_LEVEL, MAX_PARTY_LEVEL, party.level === null ? '—' : String(party.level))}
                            </span>
                        )}
                    </label>
                    <label className="gm-encounter-field">
                        {t('gm.encounter.partySize')}
                        <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={MAX_PARTY_SIZE}
                            value={sizeField.text}
                            placeholder={String(autoSize)}
                            aria-invalid={sizeField.invalid || undefined}
                            onChange={event => sizeField.change(event.target.value)}
                        />
                        <span className="gm-encounter-auto">{t('gm.encounter.auto').replace('{value}', String(autoSize))}</span>
                        {sizeField.invalid && (
                            <span className="gm-encounter-invalid" role="alert">{invalidText(1, MAX_PARTY_SIZE, String(partySize))}</span>
                        )}
                    </label>
                    {hasOverride && (
                        <button type="button" className="btn btn-ghost" onClick={() => { levelField.reset(); sizeField.reset(); }}>
                            {t('gm.encounter.backToAuto')}
                        </button>
                    )}
                </div>
            </div>
            <p className="gm-encounter-hint">{t('gm.encounter.autoHint')}</p>

            {party.level === null && <p className="gm-encounter-message" role="status">{t('gm.encounter.noLevel')}</p>}
            {party.level !== null && !hasWork && <p className="gm-encounter-message" role="status">{t('gm.encounter.noCreatures')}</p>}

            {result && hasWork && (
                <>
                    <p className="gm-encounter-result" data-threat={offScale ? 'extreme' : result.threat} role="status">{summary}</p>
                    {!offScale && <div
                        className="gm-encounter-meter"
                        role="meter"
                        aria-label={t('gm.encounter.meter')}
                        aria-valuemin={0}
                        aria-valuemax={budgets.extreme}
                        aria-valuenow={Math.min(result.xp, budgets.extreme)}
                        aria-valuetext={summary}
                    >
                        <ol className="gm-encounter-scale">
                            {threats.map((threat, index) => (
                                <li
                                    key={threat}
                                    className="gm-encounter-step"
                                    data-threat={threat}
                                    data-state={index === currentIndex ? 'current' : index < currentIndex ? 'reached' : 'idle'}
                                    aria-current={index === currentIndex ? 'step' : undefined}
                                >
                                    <span className="gm-encounter-step-name">{threatLabel(threat)}</span>
                                    <span className="gm-encounter-step-budget">{budgets[threat]}</span>
                                </li>
                            ))}
                        </ol>
                    </div>}
                    <p className="gm-encounter-hint">
                        {partySize === 1 ? t('gm.encounter.budgetsOne') : t('gm.encounter.budgets').replace('{size}', String(partySize))}
                        {threats.length < 5 && ` · ${t('gm.encounter.mergedTiers')}`}
                    </p>
                    {result.xp > budgets.extreme && <p className="gm-encounter-warning" role="status">{t('gm.encounter.overBudget').replace('{budget}', String(budgets.extreme))}</p>}
                    {result.issues.length > 0 && (
                        <ul className="gm-encounter-issues">
                            {result.issues.map(issue => (
                                <li key={`${issue.kind}-${issue.index}`} className="gm-encounter-warning" role="status">
                                    {t(issueKeys[issue.status])
                                        .replace('{name}', issue.name ?? '?')
                                        .replace('{level}', String(issue.level))}
                                </li>
                            ))}
                        </ul>
                    )}
                    {untracked > 0 && <p className="gm-encounter-hint">{t(untracked === 1 ? 'gm.encounter.untrackedOne' : 'gm.encounter.untracked').replace('{count}', String(untracked))}</p>}
                </>
            )}

            <div className="gm-encounter-hazards">
                <h5 className="gm-encounter-subtitle">{t('gm.encounter.hazards')}</h5>
                {hazards.length > 0 && (
                    <ul className="gm-encounter-hazard-list">
                        {hazards.map(hazard => {
                            const xp = party.level === null ? null : hazardXp(party.level, hazard.level, hazard.complex);
                            return (
                                <li key={hazard.id} className="gm-encounter-hazard">
                                    <span className="gm-encounter-hazard-name">{hazardLabel(hazard)}</span>
                                    <span className="gm-encounter-hazard-meta">
                                        {t('gm.level')} {hazard.level} · {t(hazard.complex ? 'gm.encounter.hazardComplex' : 'gm.encounter.hazardSimple')} · {xp === null ? '—' : t('gm.encounter.xpValue').replace('{xp}', String(xp))}
                                    </span>
                                    <button
                                        type="button"
                                        className="btn btn-ghost"
                                        aria-label={`${t('gm.encounter.hazardRemove')}: ${hazardLabel(hazard)}`}
                                        onClick={() => updateHazards(hazards.filter(item => item.id !== hazard.id))}
                                    >
                                        {t('gm.encounter.hazardRemove')}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
                <form
                    className="gm-encounter-hazard-form"
                    onSubmit={event => { event.preventDefault(); addHazard(); }}
                >
                    <label className="gm-encounter-field">
                        {t('gm.encounter.hazardLevel')}
                        <input
                            type="number"
                            inputMode="numeric"
                            min={MIN_HAZARD_LEVEL}
                            max={MAX_HAZARD_LEVEL}
                            value={hazardLevelText}
                            aria-invalid={hazardInvalid || undefined}
                            onChange={event => { setHazardLevelText(event.target.value); setHazardInvalid(false); }}
                        />
                    </label>
                    <label className="gm-encounter-field">
                        {t('gm.encounter.hazardType')}
                        <select value={hazardComplex ? 'complex' : 'simple'} onChange={event => setHazardComplex(event.target.value === 'complex')}>
                            <option value="simple">{t('gm.encounter.hazardSimple')}</option>
                            <option value="complex">{t('gm.encounter.hazardComplex')}</option>
                        </select>
                    </label>
                    <label className="gm-encounter-field gm-encounter-hazard-namefield">
                        {t('gm.encounter.hazardName')}
                        <input type="text" maxLength={60} value={hazardName} onChange={event => setHazardName(event.target.value)} />
                    </label>
                    <button type="submit" className="btn btn-secondary" disabled={hazards.length >= MAX_STORED_HAZARDS}>{t('gm.encounter.hazardAdd')}</button>
                </form>
                {hazardInvalid && (
                    <p className="gm-encounter-invalid" role="alert">
                        {t('gm.encounter.hazardInvalid').replace('{min}', String(MIN_HAZARD_LEVEL)).replace('{max}', String(MAX_HAZARD_LEVEL))}
                    </p>
                )}
                <p className="gm-encounter-hint">{t('gm.encounter.hazardsKept')}</p>
            </div>
        </section>
    );
}
