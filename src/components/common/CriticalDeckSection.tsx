/**
 * Critical Hit / Fumble Deck in the dice window (table option `variantRules.criticalDeck`; no sheet host = nothing is shown).
 *
 * - On the latest attack roll of the window a highlighted button draws the card of a deck ONLY on the natural die kept (table decision of the
 *   user, 2026-12-02; deckCardForRoll): critical hit on a natural 20, or 19 when that Strike makes a 19 critical (Keen rune, Keen Flair,
 *   Savage Critical: `critOnNatural`); critical fumble on a natural 1. With the AC typed the degree must agree too (a Keen 19 that misses,
 *   a 20 that is only a success: no card). A critical by 10 over the AC without the natural die still doubles the damage, but offers no card.
 *   With «roll twice» the kept die counts. «Deadly Variant» (table option, `host.deadly`): any critical / critical fumble offers the card.
 *   GM: a monster's critical hit or fumble offers the card only when the monster is at least the level of every PC at the table (`host.targetLevels`).
 * - Two small buttons always draw by hand: physical dice, or a card the table wants anyway.
 * - The drawn card shows the row of the attack (the others on request) and stays while the damage is rolled; a new attack roll puts it
 *   away, «last card» brings it back (effects «until healed» must not get lost).
 * - In a session the card comes from the deck of the table (utils/criticalDeckTable.ts); if the table does not answer it comes from the
 *   deck of the host (sheet or GM device), and the card says so.
 * The saves of a card (hit or fumble) show the DC of the attacker (card «The Rules»): the class DC of the sheet's character, the hard DC for
 * the level of a monster / summon / companion (`deckAttacker.dc`; a companion's level is the character's); a creature with no level known stays without one.
 * The card is read, not applied: damage (normal, ×2, ×3) and conditions stay with the usual buttons.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { CriticalDeckState } from '../../types/character';
import type { DiceRoll, ImpulseRollData, SpellRollData, WeaponRollData } from '../../types/dice';
import { useLanguage } from '../../hooks/useLanguage';
import { armedDamageType } from '../../utils/optionalRollStore';
import { parsePF2EAnnotations } from '../../utils/pf2eAnnotationParser';
import { formatDistance } from '../../utils/formatDistance';
import type { RollLabelPart } from '../../utils/rollLabel';
import {
    cardRolls, cardTextForDisplay, cardTextWithDc, deckCardForRoll, deckColumns, drawCard, getDeckCard, getDeckCardIt, impulseColumns, loadCriticalDeckIt,
    remainingCards, spellColumns, weaponColumns, type AttackColumns, type CardRoll, type DeckColumn, type DeckKind, type DeckRow,
} from '../../utils/criticalDeck';
import { getCriticalDeckHost, getCriticalDeckVersion, subscribeCriticalDeck, type CriticalDeckHost } from '../../utils/criticalDeckHost';
import { drawFromTable, hasTableSession } from '../../utils/criticalDeckTable';
import { RichDescription } from './RichDescription';
import '../../styles/critical-deck.css';

/** The data of what the window is about (the latest roll's, else what it was opened with) */
export interface DeckWindowData {
    weapon?: WeaponRollData | null;
    impulse?: ImpulseRollData | null;
    spell?: SpellRollData | null;
}

export interface CriticalDeckSectionProps {
    /** Slot next to the result of the roll: the highlighted button and the drawn card go there (the rest stays where the section is) */
    resultSlot: HTMLElement | null;
    /** Rolls of the window, oldest first */
    rolls: DiceRoll[];
    /** What the action buttons of the window are about; the weapon already resolved for the chosen range increment */
    windowData: DeckWindowData;
    /** The dice of the latest roll are still in the air: its outcome is not shown yet */
    isRolling: boolean;
    onRoll: (formula: string, label: string, options: { labelParts: RollLabelPart[]; element?: string }) => void;
}

function columnsOf(data: DeckWindowData): AttackColumns | undefined {
    const { weapon, impulse, spell } = data;
    if (weapon) {
        return weaponColumns({ damageType: armedDamageType(weapon.scopeKey) ?? weapon.damageType, bomb: weapon.bomb, unarmed: weapon.unarmed, isRanged: weapon.isRanged });
    }
    if (impulse) {
        return impulse.impulseType === 'damage' ? undefined : impulseColumns({ damageType: impulse.damageType ?? '', isMelee: impulse.isMelee });
    }
    return spell?.requiresAttackRoll ? spellColumns() : undefined;
}

const isD20Formula = (formula: string) => /^[12]d20(?!\d)/.test(formula.replace(/\s+/g, ''));

/** An attack roll of the character: a d20 of a Strike / attack impulse (rolled against the AC), of a spell with an attack roll, or one that says it is (`deckAttack`) */
function isAttackRoll(roll: DiceRoll): boolean {
    if (!isD20Formula(roll.formula)) return false;
    if (roll.deckAttack) return true;
    if ((roll.weaponData || roll.impulseData) && roll.degreeRoll?.dcLabel === 'ac') return true;
    return !!roll.spellData?.requiresAttackRoll;
}

interface ShownCard {
    kind: DeckKind;
    number: number;
    column?: DeckColumn;
    reshuffled?: boolean;
    /** From the deck of the session; `left` = cards left in it after this draw (unknown when the card is reopened) */
    table?: boolean;
    left?: number;
    /** The session was there but the card came from the host's own deck */
    notice?: 'closed' | 'unreachable';
    /** Id of the attack roll the card belongs to ('' = drawn before any attack roll): another attack roll puts it away */
    attackKey: string;
}

export function CriticalDeckSection({ resultSlot, rolls, windowData, isRolling, onRoll }: CriticalDeckSectionProps) {
    const { t, language } = useLanguage();
    useSyncExternalStore(subscribeCriticalDeck, getCriticalDeckVersion, getCriticalDeckVersion);
    const host = getCriticalDeckHost();
    const [shown, setShown] = useState<ShownCard | null>(null);
    const [allRows, setAllRows] = useState(false);
    const [, setItalianReady] = useState(0);
    // The Italian cards could not be fetched (no network, never loaded before): the card is shown in English, with a note
    const [italianFailed, setItalianFailed] = useState(false);
    // A draw from the table takes a moment: until it answers no other card is drawn
    const [waiting, setWaiting] = useState(false);
    const busy = useRef(false);

    const needsItalian = !!host && language === 'it';
    useEffect(() => {
        if (!needsItalian) return;
        let alive = true;
        setItalianFailed(false);
        loadCriticalDeckIt()
            .then(() => { if (alive) setItalianReady(n => n + 1); })
            .catch(error => { console.error('Critical deck translation failed to load', error); if (alive) setItalianFailed(true); });
        return () => { alive = false; };
        // a new card tries again
    }, [needsItalian, shown]);

    const attack = [...rolls].reverse().find(isAttackRoll);
    const columns = attack?.deckAttack
        ?? columnsOf(attack ? { weapon: attack.weaponData, impulse: attack.impulseData, spell: attack.spellData } : windowData) ?? columnsOf(windowData);
    // A window that makes no attack roll (a saving-throw spell, a healing impulse) has no deck. An attack rolled straight from the sheet has no
    // window data: it counts while it is the latest d20 of the window (a check rolled afterwards is about something else)
    const sheetAttack = !!attack?.deckAttack && [...rolls].reverse().find(roll => isD20Formula(roll.formula)) === attack;
    if (!host || !columns || !(columnsOf(windowData) || sheetAttack)) return null;

    const attackKey = attack?.id ?? '';
    const card = shown && shown.attackKey === attackKey ? shown : null;
    const deck: CriticalDeckState | undefined = host.read();
    // Only on the natural die kept (20, or 19 with a widened threshold; 1), and with the AC typed only when the degree agrees (deckCardForRoll,
    // table decision of the user 2026-12-02): a critical by 10 over the AC keeps its banner and ×2, not the card. Hidden while the dice are in the air.
    const hidden = isRolling && !!attack && attack === rolls[rolls.length - 1];
    const suggested: DeckKind | undefined = attack && !hidden ? deckCardForRoll(attack, { deadly: host.deadly, pcLevels: host.targetLevels?.() }) : undefined;
    const showSuggestion = !!suggested && !(card && card.kind === suggested);

    const show = (view: Omit<ShownCard, 'attackKey'>) => {
        setAllRows(false);
        setShown({ ...view, attackKey });
    };
    const drawOwn = (own: CriticalDeckHost, kind: DeckKind, notice?: ShownCard['notice']) => {
        const column = columns[kind];
        const result = drawCard(own.read(), kind, Math.random, column);
        own.write(result.state);
        show({ kind, number: result.number, column, reshuffled: result.reshuffled, notice });
    };
    const draw = (kind: DeckKind) => {
        if (!hasTableSession()) { drawOwn(host, kind); return; }
        if (busy.current) return;
        busy.current = true;
        setWaiting(true);
        void drawFromTable(kind).then(result => {
            // read again: the saved deck may have changed while waiting, or another sheet may be open now
            const own = getCriticalDeckHost();
            if (!own || own.characterId !== host.characterId) return;
            if (result.status !== 'drawn') { drawOwn(own, kind, result.status === 'none' ? undefined : result.status); return; }
            const column = columns[kind];
            // only the last card is saved here: the cards out of the table deck are the session's
            own.write({ ...(own.read() ?? {}), last: { kind, number: result.number, ...(column ? { column } : {}), table: true } });
            show({ kind, number: result.number, column, reshuffled: result.reshuffled, table: true, left: remainingCards(result.deck, kind) });
        }).finally(() => { busy.current = false; setWaiting(false); });
    };
    const reopenLast = () => {
        const last = deck?.last;
        if (!last) return;
        show({ kind: last.kind, number: last.number, column: deckColumns(last.kind).find(c => c === last.column), table: last.table });
    };

    const columnLabel = (column: DeckColumn) => t(`criticalDeck.column.${column}`);

    const rollButton = (roll: CardRoll, titleEn: string, titleIt: string, index: number) => {
        const damage = [roll.persistent ? 'persistent' : '', roll.damageType ?? ''].filter(Boolean).join(' ');
        const formula = damage ? `${roll.formula} ${damage}` : roll.formula;
        // The words of the card text itself: «1d8 poison» / «1d8 danni da veleno»
        const wordsIn = (lang: 'en' | 'it') => (damage ? parsePF2EAnnotations(`@Damage[${roll.formula}[${damage.replace(' ', ',')}]]`, lang) : roll.formula);
        const noteIn = (lang: 'en' | 'it') => (damage ? ` (${wordsIn(lang)})` : '');
        const title = language === 'it' ? titleIt : titleEn;
        return (
            <button
                key={`${formula}-${index}`}
                type="button"
                className="weapon-action-btn damage-btn critical-deck-roll"
                onClick={() => onRoll(formula, `${t('criticalDeck.rollLabel')}: ${title}${noteIn(language)}`, {
                    labelParts: [{ k: 'criticalDeck.rollLabel' }, { s: ': ' }, { en: titleEn, it: titleIt }, { en: noteIn('en'), it: noteIn('it') }],
                    ...(roll.damageType ? { element: roll.damageType } : {}),
                })}
            >
                {t('criticalDeck.roll')} {wordsIn(language)}{roll.times ? ` (× ${formatDistance(roll.times, language)})` : ''}
            </button>
        );
    };

    const cardView = (view: ShownCard) => {
        const english = getDeckCard(view.kind, view.number);
        const untranslated = language === 'it' && italianFailed && !getDeckCardIt(view.kind, view.number);
        const textLanguage = untranslated ? 'en' : language;
        const translated = textLanguage === 'it' ? getDeckCardIt(view.kind, view.number) : english;
        if (!english || !translated) return <div className="critical-deck-card" aria-live="polite">{t('criticalDeck.loading')}</div>;
        // DC of the effects of the card, hit and fumble alike (card «The Rules»; user decision 2026-12-02 for the fumbles' saves): a creature's
        // attack carries its own (hard DC for its level, or none known), the sheet's attack uses the character's class DC
        const dc = attack?.deckAttacker ? attack.deckAttacker.dc : host.attackerDc?.();
        const expanded = !view.column || allRows;
        const visible = translated.map((row, index) => ({ row, en: english[index] })).filter(({ row }) => expanded || row.column === view.column);
        const rowView = ({ row, en }: { row: DeckRow; en: DeckRow }) => {
            const own = row.column === view.column;
            return (
                <div key={row.column} className={`critical-deck-row${own ? ' is-own' : ''}`}>
                    <div className="critical-deck-row-head">
                        <strong className="critical-deck-row-title">{row.title}</strong>
                        <span className="critical-deck-row-column">{columnLabel(row.column)}</span>
                    </div>
                    <RichDescription html={`<p>${cardTextForDisplay(cardTextWithDc(row.body, dc))}</p>`} language={textLanguage} />
                    {cardRolls(en.body).length > 0 && (
                        <div className="critical-deck-rolls">
                            {cardRolls(en.body).map((roll, index) => rollButton(roll, en.title, textLanguage === 'it' ? row.title : en.title, index))}
                        </div>
                    )}
                </div>
            );
        };
        const left = view.table ? view.left : remainingCards(deck, view.kind);
        return (
            <div className={`critical-deck-card is-${view.kind}`} aria-live="polite">
                <div className="critical-deck-card-head">
                    {t(`criticalDeck.deck.${view.kind}`)} · {t('criticalDeck.cardNumber').replace('{n}', String(view.number))}
                    {view.table && <> · {t('criticalDeck.fromTable')}</>}
                </div>
                {view.notice && <div className="critical-deck-note" role="status">{t(view.notice === 'closed' ? 'criticalDeck.closedDraw' : 'criticalDeck.unreachableDraw')}</div>}
                {view.reshuffled && <div className="critical-deck-note">{t('criticalDeck.reshuffled')}</div>}
                {untranslated && <div className="critical-deck-note">{t('criticalDeck.untranslated')}</div>}
                {!view.column && <div className="critical-deck-note">{t('criticalDeck.noRow')}</div>}
                {visible.map(rowView)}
                <div className="critical-deck-card-foot">
                    {view.column && (
                        <button type="button" className="critical-deck-link critical-deck-all-rows" aria-expanded={allRows} onClick={() => setAllRows(open => !open)}>
                            {t(allRows ? 'criticalDeck.hideOtherRows' : 'criticalDeck.showOtherRows')}
                        </button>
                    )}
                    {left !== undefined && <span className="critical-deck-note">{left > 0 ? t('criticalDeck.cardsLeft').replace('{n}', String(left)) : t('criticalDeck.deckEmpty')}</span>}
                </div>
            </div>
        );
    };

    const result = (showSuggestion || card || waiting) && (
        <div className="critical-deck-result">
            {showSuggestion && (
                <button type="button" className={`weapon-action-btn critical-deck-suggest is-${suggested}`} disabled={waiting} onClick={() => draw(suggested)}>
                    {t(suggested === 'hit' ? 'criticalDeck.drawHit' : 'criticalDeck.drawFumble')}
                </button>
            )}
            {waiting && <div className="critical-deck-note" role="status">{t('criticalDeck.drawing')}</div>}
            {card && cardView(card)}
        </div>
    );

    // At rest only the one-line manual draw, below the action buttons (it must not push them down)
    return (
        <>
            {result && resultSlot && createPortal(result, resultSlot)}
            <div className="critical-deck-section">
                <div className="critical-deck-manual">
                    <span className="critical-deck-manual-label">{t('criticalDeck.manualLabel')}</span>
                    <button type="button" className="critical-deck-link critical-deck-manual-hit" title={t('criticalDeck.drawHit')} disabled={waiting} onClick={() => draw('hit')}>
                        {t('criticalDeck.manualHit')}
                    </button>
                    <button type="button" className="critical-deck-link critical-deck-manual-fumble" title={t('criticalDeck.drawFumble')} disabled={waiting} onClick={() => draw('fumble')}>
                        {t('criticalDeck.manualFumble')}
                    </button>
                    {!card && deck?.last && (
                        <button type="button" className="critical-deck-link critical-deck-last" onClick={reopenLast}>
                            {t('criticalDeck.lastCard')}
                        </button>
                    )}
                </div>
            </div>
        </>
    );
}
