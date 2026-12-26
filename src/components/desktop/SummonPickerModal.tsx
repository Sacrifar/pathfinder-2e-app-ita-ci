import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../common/Icon';
import { useBackToClose } from '../../hooks/useBackToClose';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { useCreatureTexts } from '../../hooks/useCreatureTexts';
import { getSpells } from '../../data';
import { getCreatureIndex, loadCreature, type CreatureIndexEntry } from '../../data/creatureIndex';
import type { GMMonster } from '../../data/gmMonsters';
import type { Character } from '../../types/character';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { localizeTrait } from '../../utils/traitLabel';
import { visibleCreatureTraits } from '../../utils/monsterDisplay';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { creatureNameMatches, localizedCreatureName, localizeMonsterForDisplay, sortByShownName } from '../../utils/summonLocalization';
import {
    SUMMON_ELEMENTS, SUMMON_SPELL_RULES, defaultSummonRank, filterSummonCandidates, getSummonSpellRule, hideBeginnerBoxTwins, maxSummonLevel, summonSpellSlug,
    type SummonElement, type SummonSpellRule,
} from '../../utils/summonRules';
import {
    composePickerSpellSources, getExtraSummonSources, getSourceCandidates, getSummonSourceElements, getSummonSourceNameIt, getSummonSourceRanks, getSummonSourceSlugs, getSummonSourceTraits, getSummonSpellSources,
    type SummonExtraSource, type SummonSpellSource,
} from '../../utils/summonSources';
import { GMMonsterStatBlock } from './GMMonsterStatBlock';
import { confirmSummonIfOpen, lockedSummaryText, lockedSummonReasons, summonConfirmFailure, summonConfirmLabelKey, type SummonPickChoice, type SummonRowCheck } from './summonPickerLogic';
import '../../styles/summon-picker.css';

export interface SummonSpellOption {
    slug: string;
    rule: SummonSpellRule;
    /** Incantesimo dell'archivio (per il nome localizzato); assente se i dati non lo contengono. */
    spell?: { name: string; nameIt?: string };
}

/**
 * Fonti non-incantesimo del personaggio (oggetti, Fearsome Familiar) con i soli talenti ATTIVI: con Archetipo Gratuito spento
 * un talento in slot d'archetipo non offre nulla (getEffectiveFeats).
 */
export function getActiveExtraSummonSources(character: Pick<Character, 'equipment' | 'feats' | 'level' | 'variantRules'> & Partial<Character>): SummonExtraSource[] {
    // Il personaggio intero: l'armatura indossata serve ai cuori incantati applicati, la classe e gli incantesimi a chi può leggere una pergamena
    return getExtraSummonSources({ ...character, feats: getEffectiveFeats(character) });
}

/** Gli incantesimi summon che scelgono una creatura, nell'ordine della tabella delle regole. */
function getSummonSpellOptions(): SummonSpellOption[] {
    const spells = getSpells();
    return Object.values(SUMMON_SPELL_RULES).map(rule => ({
        slug: rule.slug,
        rule,
        spell: spells.find(s => summonSpellSlug(s.name) === rule.slug),
    }));
}

export interface SummonPickerContentProps {
    /** Indice delle creature; `null` finche' si carica. */
    entries: readonly CreatureIndexEntry[] | null;
    loadFailed?: boolean;
    initialSpellSlug?: string;
    initialRank?: number;
    /** Fonti-incantesimo del personaggio: il selettore offre solo quegli incantesimi, ranghi ed elementi. Senza (solo nei test) la tabella delle regole e' libera; con elenco vuoto non si evoca nessun incantesimo. */
    spellSources?: readonly SummonSpellSource[];
    /** Fonti non-incantesimo del personaggio (oggetti, Fearsome Familiar): con almeno una compare il menu «Fonte». */
    extraSources?: readonly SummonExtraSource[];
    /** Chiave della fonte di partenza (`SummonExtraSource.key`); senza, si parte dagli incantesimi. */
    initialSourceKey?: string;
    /** Partenza dello stato interno (per i test di rendering statico, che non possono cliccare). */
    initialSelectedId?: string;
    initialSearch?: string;
    /** Elemento fissato dalla fonte (Summon <Elemento> Elemental): parte scelto e non si cambia. */
    fixedElement?: SummonElement;
    /** Il rango e' fissato dalla fonte innata: il menu e' disabilitato. */
    lockRank?: boolean;
    /** L'incantesimo e' fissato dalla riga innata da cui si e' aperto: il menu e' disabilitato. */
    lockSpell?: boolean;
    busy?: boolean;
    /** «Evoca» non è andato: creatura non caricata, o l'oggetto della fonte non c'è più. */
    confirmFailed?: boolean | 'item-gone';
    onConfirm: (choice: SummonPickChoice) => void;
    onClose: () => void;
}

const NOTE_KEYS = { sanctification: 'summonPicker.note.sanctification', tradition: 'summonPicker.note.tradition', alignment: 'summonPicker.note.alignment', servitorAnimal: 'summonPicker.note.servitorAnimal' } as const;

/** Anteprima della creatura scelta: e' del giocatore, quindi `ownerRoll` (tiri del giocatore, mai «Secret GM Roll»). */
export function SummonPreviewStatBlock({ monster, language }: { monster: GMMonster; language: string }) {
    useCreatureTexts();
    return <GMMonsterStatBlock monster={localizeMonsterForDisplay(monster, language)} ownerRoll />;
}

type Preview = { status: 'idle' } | { status: 'loading'; id: string } | { status: 'error'; id: string } | { status: 'ready'; id: string; monster: GMMonster };

/** Corpo del selettore: incantesimo, rango, (elemento), elenco filtrato e anteprima dello statblock. Non conosce il personaggio. */
export function SummonPickerContent({ entries, loadFailed, initialSpellSlug, initialRank, spellSources, extraSources = [], initialSourceKey, initialSelectedId, initialSearch, fixedElement, lockRank, lockSpell, busy, confirmFailed, onConfirm, onClose }: SummonPickerContentProps) {
    const { t, language } = useLanguage();
    useCreatureTexts(); // the Italian texts of abilities and descriptions load on demand: draw again when they arrive
    const getName = useLocalizedName();
    const sourceName = (source: SummonExtraSource) => (language === 'it' ? getSummonSourceNameIt(source) : source.name);
    // With `spellSources` the picker offers only what the character can actually summon; without it (direct use in tests) the whole rules table is free.
    const restricted = spellSources !== undefined;
    const allOptions = useMemo(getSummonSpellOptions, []);
    const options = useMemo(() => {
        if (!spellSources) return allOptions;
        const wanted = new Set(getSummonSourceSlugs(spellSources));
        return allOptions.filter(o => wanted.has(o.slug));
    }, [allOptions, spellSources]);
    const noSpells = restricted && options.length === 0;
    const [sourceKey, setSourceKey] = useState<string | null>(
        initialSourceKey && extraSources.some(s => s.key === initialSourceKey) ? initialSourceKey : (noSpells ? extraSources[0]?.key ?? null : null),
    );
    // The chosen source can disappear (item used up, character changed): fall back to the spell list instead of an empty picker.
    const source = extraSources.find(s => s.key === sourceKey) ?? (noSpells ? extraSources[0] ?? null : null);
    const nothingToSummon = noSpells && !source;
    const traitLabel = (slug: string) => localizeTrait(slug, language, t, true);
    const id = useId();
    const startSlug = initialSpellSlug && options.some(o => o.slug === initialSpellSlug) ? initialSpellSlug : (options[0]?.slug ?? (initialSpellSlug && getSummonSpellRule(initialSpellSlug) ? initialSpellSlug : 'summon-animal'));
    const [slugState, setSlug] = useState(startSlug);
    const slug = options.some(o => o.slug === slugState) ? slugState : startSlug;
    const rule = getSummonSpellRule(slug)!;
    const allowedRanks = spellSources ? getSummonSourceRanks(spellSources, slug) : null;
    const [rankState, setRank] = useState(initialRank ?? rule.minRank);
    const clampedRank = Math.min(10, Math.max(rule.minRank, Math.floor(rankState) || rule.minRank));
    // Allowed ranks come from the character's sources: a rank they do not give moves to the closest lower one (else the lowest allowed)
    const rank = allowedRanks && allowedRanks.length > 0 && !allowedRanks.includes(clampedRank)
        ? ([...allowedRanks].reverse().find(r => r <= clampedRank) ?? allowedRanks[0])
        : clampedRank;
    const allowedElements = spellSources && rule.notes.includes('elementChoice') ? getSummonSourceElements(spellSources, slug, rank) : null;
    const [elementState, setElement] = useState<SummonElement | ''>(fixedElement ?? '');
    const sourceFixedElement = fixedElement ?? (allowedElements && allowedElements.length === 1 ? allowedElements[0] : undefined);
    const element = sourceFixedElement ?? (allowedElements ? (elementState && allowedElements.includes(elementState) ? elementState : allowedElements[0]) : elementState);
    const [search, setSearch] = useState(initialSearch ?? '');
    const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
    const [preview, setPreview] = useState<Preview>({ status: 'idle' });

    // Traits every source of this spell and rank imposes on the creature (Devil Allies: devils only)
    const traitsKey = (spellSources && !source ? getSummonSourceTraits(spellSources, slug, rank) : undefined)?.join(',') ?? '';
    const requiredTraits = useMemo(() => (traitsKey ? traitsKey.split(',') : []), [traitsKey]);

    // A consumable or scroll casts the spell itself: that spell's notes and element choice apply, as in the spell list
    const sourceRule = source?.spell ? getSummonSpellRule(source.sourceId) : undefined;
    const sourceElementChoice = !!sourceRule?.notes.includes('elementChoice') && !source?.spell?.element;

    const candidates = useMemo(() => {
        if (!entries || nothingToSummon) return [];
        if (source) {
            const narrowed = sourceElementChoice && elementState ? { ...source, spell: { ...source.spell!, element: elementState } } : source;
            return hideBeginnerBoxTwins(getSourceCandidates(narrowed, entries));
        }
        return hideBeginnerBoxTwins(filterSummonCandidates(entries, slug, rank, { requiredTraits, ...(element && rule.notes.includes('elementChoice') ? { element } : {}) }));
    }, [entries, slug, rank, element, elementState, sourceElementChoice, rule, source, nothingToSummon, requiredTraits]);
    const variantOf = (creatureId: string) => source?.creatures?.find(c => c.creatureId === creatureId)?.variant;
    const needle = search.trim().toLowerCase();
    // The search matches the English and the Italian name, whatever the language
    const matching = needle ? candidates.filter(entry => creatureNameMatches(entry.name, needle)) : candidates;
    const visible = sortByShownName(matching, language);
    // The chosen creature counts only while it is in the visible rows: a search that hides it disables the confirm button.
    const selected = visible.find(entry => entry.id === selectedId) ?? null;
    const option = options.find(o => o.slug === slug);
    const spellName = option?.spell ? getName(option.spell) : slug;
    // Creature dello stesso incantesimo che oggi il personaggio non puo' evocare (rango troppo basso): restano visibili in grigio, con il motivo.
    const locked = useMemo(() => {
        if (!restricted || !entries || source || nothingToSummon) return null;
        const elementOpts = { requiredTraits, ...(element && rule.notes.includes('elementChoice') ? { element } : {}) };
        const highest = allowedRanks && allowedRanks.length > 0 ? Math.max(...allowedRanks) : rank;
        // Il nome cercato filtra PRIMA del taglio a 12 righe: anche una creatura bloccata oltre la dodicesima si trova cercandola
        const matches = (entry: CreatureIndexEntry) => !needle || creatureNameMatches(entry.name, needle);
        return lockedSummonReasons(entries, slug, candidates, highest, elementOpts, rows => sortByShownName(rows, language), matches);
    }, [restricted, entries, source, nothingToSummon, element, rule, candidates, slug, allowedRanks, rank, language, needle, requiredTraits]);
    const lockedVisible = locked?.rows ?? [];
    // Righe di riepilogo: le altre che servono un rango piu' alto, e quelle il cui livello supera ogni rango dell'incantesimo
    const lockedHidden = locked?.hidden ?? 0;
    const lockedTooHigh = locked?.tooHigh ?? 0;

    useEffect(() => {
        if (!selected) { setPreview({ status: 'idle' }); return; }
        let alive = true;
        setPreview({ status: 'loading', id: selected.id });
        loadCreature(selected.id).then(
            creature => {
                if (!alive) return;
                setPreview(creature
                    ? { status: 'ready', id: selected.id, monster: foundryCreatureToGMMonster(creature, { id: `db:${selected.id}` }) }
                    : { status: 'error', id: selected.id });
            },
            () => { if (alive) setPreview({ status: 'error', id: selected.id }); },
        );
        return () => { alive = false; };
    }, [selected]);

    const rankOptions: number[] = allowedRanks ?? [];
    if (!allowedRanks) for (let r = rule.minRank; r <= 10; r++) rankOptions.push(r);
    const sourceChoices = (noSpells ? 0 : 1) + extraSources.length;

    return (
        <div className="selection-modal summon-picker-modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
                <h2 id={`${id}-title`}>{t('summonPicker.title')}</h2>
                <button type="button" className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
            </div>
            <div className="browser-filters summon-picker-filters">
                {extraSources.length > 0 && (
                    <label className="summon-picker-field">
                        <span>{t('summonPicker.source')}</span>
                        <select value={source?.key ?? ''} disabled={sourceChoices <= 1} onChange={e => { setSourceKey(e.target.value || null); setSelectedId(null); setElement(fixedElement ?? ''); }}>
                            {!noSpells && <option value="">{t('summonPicker.source.spells')}</option>}
                            {extraSources.map(s => <option key={s.key} value={s.key}>{sourceName(s)}</option>)}
                        </select>
                    </label>
                )}
                {!source && !nothingToSummon && (
                    <label className="summon-picker-field">
                        <span>{t('summonPicker.spell')}</span>
                        <select value={slug} disabled={lockSpell || (restricted && options.length <= 1)} onChange={e => { setSlug(e.target.value); setSelectedId(null); setElement(''); }}>
                            {options.map(o => <option key={o.slug} value={o.slug}>{o.spell ? getName(o.spell) : o.slug}</option>)}
                        </select>
                    </label>
                )}
                {!source && !nothingToSummon && (
                    <label className="summon-picker-field">
                        <span>{t('summonPicker.rank')}</span>
                        <select value={rank} disabled={lockRank || (restricted && rankOptions.length <= 1)} onChange={e => { setRank(Number(e.target.value)); setSelectedId(null); }}>
                            {rankOptions.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </label>
                )}
                {!nothingToSummon && (source ? sourceElementChoice : rule.notes.includes('elementChoice')) && (
                    <label className="summon-picker-field">
                        <span>{t('summonPicker.element')}</span>
                        <select value={source ? elementState : element} disabled={!source && !!sourceFixedElement} onChange={e => { setElement(e.target.value as SummonElement | ''); setSelectedId(null); }}>
                            {(source || !allowedElements) && <option value="">{t('summonPicker.elementAny')}</option>}
                            {((source ? null : allowedElements) ?? SUMMON_ELEMENTS).map(el => <option key={el} value={el}>{t(`summonPicker.element.${el}`)}</option>)}
                        </select>
                    </label>
                )}
                <input
                    type="search" className="summon-picker-search" value={search} onChange={e => setSearch(e.target.value)}
                    placeholder={t('summonPicker.search')} aria-label={t('summonPicker.search')}
                />
                {nothingToSummon && <p className="summon-picker-note">{t('summonPicker.noSources')}</p>}
                {!nothingToSummon && <p className="summon-picker-count">
                    {source && source.maxLevel === undefined
                        ? t('summonPicker.countFixed').replace('{count}', String(visible.length))
                        : t('summonPicker.count').replace('{count}', String(visible.length)).replace('{level}', String(source?.maxLevel ?? maxSummonLevel(rule.levelRankCap ? Math.min(rank, rule.levelRankCap) : rank)))}
                </p>}
                {!nothingToSummon && requiredTraits.map(trait => (
                    <p key={trait} className="summon-picker-note">{t('summonPicker.note.requiredTrait').replace('{trait}', traitLabel(trait))}</p>
                ))}
                {!nothingToSummon && [
                    ...(source?.noteKeys ?? []),
                    ...((source ? sourceRule?.notes : rule.notes) ?? []).filter((n): n is keyof typeof NOTE_KEYS => n in NOTE_KEYS).map(n => NOTE_KEYS[n]),
                ].map(key => <p key={key} className="summon-picker-note">{t(key)}</p>)}
            </div>
            <div className="summon-picker-body">
                <div className="modal-content summon-picker-list" role="listbox" aria-label={t('summonPicker.title')}>
                    {entries === null && <p className="summon-picker-empty">{loadFailed ? t('summonPicker.error') : t('summonPicker.loading')}</p>}
                    {entries !== null && visible.length === 0 && lockedVisible.length === 0 && <p className="summon-picker-empty">{t('summonPicker.none')}</p>}
                    {visible.map(entry => (
                        <button
                            type="button" key={entry.id} role="option" aria-selected={entry.id === selectedId}
                            className={`browser-item summon-picker-item${entry.id === selectedId ? ' selected' : ''}`}
                            onClick={() => setSelectedId(entry.id)}
                        >
                            <span className="item-name">{localizedCreatureName(entry.name, language)}</span>
                            <span className="item-meta">{t('summonPicker.level').replace('{level}', String(entry.level))}{variantOf(entry.id) ? ` · ${t(`summonPicker.variant.${variantOf(entry.id)}`)}` : ''} · {visibleCreatureTraits(entry.traits).filter(tr => tr !== 'summoned').slice(0, 3).map(traitLabel).join(', ')}</span>
                        </button>
                    ))}
                    {lockedVisible.map(({ entry, needed }) => (
                        <div
                            key={entry.id} role="option" aria-selected={false} aria-disabled="true"
                            className="browser-item summon-picker-locked"
                        >
                            <span className="item-name">{localizedCreatureName(entry.name, language)}</span>
                            <span className="item-meta">{t('summonPicker.level').replace('{level}', String(entry.level))} · {t('summonPicker.unavailable').replace('{spell}', spellName).replace('{rank}', String(needed))}</span>
                        </div>
                    ))}
                    {lockedHidden > 0 && <p className="summon-picker-locked-more">{lockedSummaryText(t, 'more', lockedHidden)}</p>}
                    {lockedTooHigh > 0 && <p className="summon-picker-locked-more">{lockedSummaryText(t, 'tooHigh', lockedTooHigh)}</p>}
                </div>
                <div className="summon-picker-preview">
                    {preview.status === 'idle' && <p className="summon-picker-empty">{t('summonPicker.pick')}</p>}
                    {preview.status === 'loading' && <p className="summon-picker-empty">{t('summonPicker.loading')}</p>}
                    {preview.status === 'error' && <p className="summon-picker-empty">{t('summonPicker.error')}</p>}
                    {preview.status === 'ready' && <SummonPreviewStatBlock monster={preview.monster} language={language} />}
                </div>
            </div>
            <div className="modal-footer">
                {confirmFailed && <span className="summon-picker-error" role="alert">{t(confirmFailed === 'item-gone' ? 'summonPicker.itemGone' : 'summonPicker.error')}</span>}
                <button type="button" className="modal-btn modal-btn-secondary" onClick={onClose}>{t('actions.cancel')}</button>
                <button
                    type="button" className="modal-btn modal-btn-primary" disabled={!selected || busy} aria-busy={busy || undefined}
                    onClick={() => selected && onConfirm(source
                        ? { entry: selected, slug: source.sourceId, spellName: source.spell?.name ?? source.name, rank: source.castRank, source }
                        : { entry: selected, slug, spellName: option?.spell?.name ?? spellName, rank })}
                >
                    {t(summonConfirmLabelKey(busy))}
                </button>
            </div>
        </div>
    );
}

export interface SummonPickerModalProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    onClose: () => void;
    /** Incantesimo di partenza (slug); senza, Summon Animal. */
    initialSpellSlug?: string;
    /** Rango di partenza; senza, il rango piu' alto lanciabile dal personaggio. */
    initialRank?: number;
    /** Fonte non-incantesimo di partenza (`SummonExtraSource.key`); senza, gli incantesimi. */
    initialSourceKey?: string;
    /** Aperto da una riga innata: elemento e rango fissati dalla fonte, incantesimo bloccato. */
    fixedElement?: SummonElement;
    lockRank?: boolean;
    lockSpell?: boolean;
    /** Aperto da una riga innata che limita le creature (Devil Allies: devil). */
    requiredTraits?: string[];
    /** Aperto dalla riga di un oggetto (bastone, oggetto personalizzato): se al momento di aggiungere la creatura la riga non c'è più, niente. */
    sourceStillThere?: SummonRowCheck;
}

/** Selettore delle evocazioni: carica l'indice, mostra il corpo e alla conferma aggiunge un Pet `summon` al personaggio. */
export function SummonPickerModal({ character, onCharacterUpdate, onClose, initialSpellSlug, initialRank, initialSourceKey, fixedElement, lockRank, lockSpell, requiredTraits, sourceStillThere }: SummonPickerModalProps) {
    const [entries, setEntries] = useState<readonly CreatureIndexEntry[] | null>(null);
    const [loadFailed, setLoadFailed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [confirmFailed, setConfirmFailed] = useState<boolean | 'item-gone'>(false);
    // Chiudendo il selettore mentre la creatura si carica non si aggiunge nulla (ne' al personaggio corrente ne' a uno congelato).
    const openRef = useRef(true);
    useEffect(() => {
        openRef.current = true;
        return () => { openRef.current = false; };
    }, []);
    const closeModal = () => { openRef.current = false; onClose(); };
    useBackToClose(true, closeModal);

    useEffect(() => {
        let alive = true;
        getCreatureIndex().then(list => { if (alive) setEntries(list); }, () => { if (alive) setLoadFailed(true); });
        return () => { alive = false; };
    }, []);

    const slug = initialSpellSlug && getSummonSpellRule(initialSpellSlug) ? initialSpellSlug : 'summon-animal';
    const rank = initialRank ?? defaultSummonRank(character, slug);

    // Il personaggio puo' cambiare mentre la creatura si carica: l'evocazione va sul personaggio corrente, non su quello del clic.
    const characterRef = useRef(character);
    characterRef.current = character;
    // Oggetti con creatura fissa, consumabili, pergamene e Fearsome Familiar del personaggio corrente.
    // Fearsome Familiar solo se il talento e' attivo (Archetipo Gratuito spento: i talenti in slot d'archetipo non contano)
    const extraSources = useMemo(() => getActiveExtraSummonSources(character), [character]);

    // Incantesimi evocabili davvero: innati, preparati, nel repertorio, focus. Da una riga si parte da quella fonte; da una riga innata (lockSpell) c'e' solo quella.
    const computedSpellSources = useMemo(() => getSummonSpellSources(character), [character]);
    const spellSources = useMemo<SummonSpellSource[]>(
        () => composePickerSpellSources(computedSpellSources, initialSpellSlug ? { slug: initialSpellSlug, rank, lockSpell, lockRank, element: fixedElement, requiredTraits } : undefined),
        [computedSpellSources, initialSpellSlug, rank, lockSpell, lockRank, fixedElement, requiredTraits],
    );

    const handleConfirm = async (choice: SummonPickChoice) => {
        setBusy(true);
        setConfirmFailed(false);
        try {
            // Da una riga (lockSpell) la fonte è quella sola riga: senza un suo controllo (innato proprio) non c'è un oggetto che possa sparire
            const rowStillThere = lockSpell ? sourceStillThere ?? (() => true) : undefined;
            if (await confirmSummonIfOpen(() => characterRef.current, choice, () => openRef.current, onCharacterUpdate, rowStillThere)) onClose();
        } catch (error) {
            if (openRef.current) { setConfirmFailed(summonConfirmFailure(error)); setBusy(false); }
        }
    };

    return createPortal(
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) closeModal(); }}>
            <SummonPickerContent
                entries={entries} loadFailed={loadFailed} initialSpellSlug={slug} initialRank={rank}
                spellSources={spellSources} extraSources={extraSources} initialSourceKey={initialSourceKey}
                fixedElement={fixedElement} lockRank={lockRank} lockSpell={lockSpell}
                busy={busy} confirmFailed={confirmFailed} onConfirm={handleConfirm} onClose={closeModal}
            />
        </div>,
        document.body,
    );
}
