import { formatMessage } from '../../utils/formatMessage';
import React, { useEffect, useMemo, useState } from 'react';
import type { Character } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import type { EffectChoice, EffectDef } from '../../data/effectLibrary';
import { ALLY_BUFF_CATALOG, buildAllyRulesEffectDef, getAllyBuffEntry } from '../../data/allyBuffCatalog';
import { getFeatById } from '../../data/pf2e-loader';
import { getContentNameIt } from '../../data/translations';
import { getPreparedTacticByName } from '../../utils/commanderTactics';
import { bannerStopsTactic } from '../../utils/tacticBannerAura';
import { getClassFeatureNameIt } from '../../data/classFeatureNamesIt';
import { addManualAllyOffer, getAllyOffers, meetsOfferRequirements, maxOfferRoundsFor, normalizeManualAllyOffer, removeManualAllyOffer, toggleSuspendedAura, type AllyAuraGrant, type AllyBuffEntry, type PublishedOffer } from '../../utils/allyOffers';
import { getSuggestedEffects, ownedSpellNames, type EffectSourceType } from '../../utils/effectSuggestions';
import { selfHeighteningEffectRank } from '../../utils/effectPickerRank';
import { keepsPreviousCompositions } from '../../utils/compositionLimit';
import { normalizeEffectChoices, visibleEffectChoices } from '../../utils/effectInstances';
import { allyDurationLabel } from '../../utils/allyDurationLabel';
import { effectChoiceOptions, effectChoiceTitle } from '../../utils/effectChoiceLabels';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { getAutoHeightenRank } from '../../utils/spellRanks';

/** Voce di catalogo (non aura) che il personaggio puo' davvero offrire, con la fonte che possiede */
export interface OfferableAllyBuff {
    entry: AllyBuffEntry;
    def: EffectDef;
    sourceType: EffectSourceType | 'tactic';
    /** Nomi inglesi della fonte posseduta (incantesimo, talento, privilegio) */
    sourceNames: string[];
}

/**
 * Voci non-aura del catalogo il cui effetto in libreria ha una fonte posseduta dal personaggio. Nessuna regola nuova:
 * `getSuggestedEffects` decide il possesso (incantesimi noti, preparati, nel repertorio, innati, focus, concessi; talenti e
 * privilegi al livello raggiunto). Le voci con regole scritte a mano non hanno una fonte verificabile: non compaiono.
 */
export function getOfferableAllyBuffs(character: Character): OfferableAllyBuff[] {
    const owned = new Map(getSuggestedEffects(character).map(s => [s.def.id, s]));
    const spells = ownedSpellNames(character);
    const out: OfferableAllyBuff[] = [];
    for (const entry of ALLY_BUFF_CATALOG) {
        if (entry.category === 'aura' || !meetsOfferRequirements(character, entry)) continue;
        // Il concedente deve poter davvero lanciare la voce (livello sufficiente per il grado minimo)
        if (normalizeManualAllyOffer(character, entry, {}) === undefined) continue;
        if (entry.source.type === 'library') {
            const suggestion = owned.get(entry.source.effectId);
            if (suggestion) out.push({ entry, def: suggestion.def, sourceType: suggestion.sourceType, sourceNames: suggestion.sourceNames });
            continue;
        }
        const from = entry.ownedBy;
        const def = buildAllyRulesEffectDef(entry);
        if (!from || !def) continue;
        if ('tactic' in from) {
            // Preparata (lo chiede gia' meetsOfferRequirements); il segnale parte dallo stendardo: ad aura spenta non si offre
            const tactic = getPreparedTacticByName(character, from.tactic);
            if (tactic && !bannerStopsTactic(character, tactic)) out.push({ entry, def, sourceType: 'tactic', sourceNames: [from.tactic] });
            continue;
        }
        if ('spell' in from) {
            if (spells.has(normalizeName(from.spell))) out.push({ entry, def, sourceType: 'spell', sourceNames: [from.spell] });
            continue;
        }
        // Piu' talenti possono dare la stessa voce (Condividi Cacciatore: Shared Prey, Warden's Boon, Triple Threat): basta averne uno
        const grants: readonly AllyAuraGrant[] = 'featSlug' in from ? [from] : from;
        const held = grants.filter(g => getEffectiveFeats(character).some(f => (f.featId === g.featSlug || f.featId === g.featRawId) && f.level <= character.level));
        if (held.length > 0) out.push({ entry, def, sourceType: 'feat', sourceNames: held.map(g => (getFeatById(g.featRawId) ?? getFeatById(g.featSlug))?.name ?? entry.name) });
    }
    return out;
}

const normalizeName = (name: string): string => name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘`]/g, "'").toLowerCase().trim();

export interface MyAllyOffersView {
    /** Aure che il personaggio possiede (offerte per default), con lo stato di sospensione */
    auras: { entry: AllyBuffEntry; suspended: boolean; /** scelta pubblicata (Giuramento del Difensore, Aura di Fede: il tratto) */ choices?: Record<string, string> }[];
    /** Offerte manuali attive, come le pubblicherebbe la sessione (rank/round gia' normalizzati) */
    manual: { entry: AllyBuffEntry; offer: PublishedOffer }[];
    offerable: OfferableAllyBuff[];
}

export function buildMyAllyOffersView(character: Character): MyAllyOffersView {
    // Le aure possedute si vedono togliendo le sospensioni: getAllyOffers e' l'unica fonte del possesso
    const owned = new Map(getAllyOffers({ ...character, suspendedAuras: undefined }).filter(o => o.kind === 'aura').map(o => [o.key, o] as const));
    const suspended = new Set(character.suspendedAuras ?? []);
    const auras = ALLY_BUFF_CATALOG.filter(e => e.category === 'aura' && owned.has(e.key)).map(entry => {
        const choices = owned.get(entry.key)?.choices;
        return { entry, suspended: suspended.has(entry.key), ...(choices ? { choices } : {}) };
    });
    const manual = getAllyOffers(character)
        .filter(o => o.kind !== 'aura')
        .map(offer => ({ entry: getAllyBuffEntry(offer.key)!, offer }));
    return { auras, manual, offerable: getOfferableAllyBuffs(character) };
}

export const hasMyAllyOffers = (view: MyAllyOffersView): boolean => view.auras.length > 0 || view.manual.length > 0 || view.offerable.length > 0;

/**
 * Gradi offerti per una voce scalabile: gli stessi limiti di `normalizeManualAllyOffer`. Vuoto se la voce non scala, se il
 * concedente non arriva al grado minimo e per le composizioni (il grado e' imposto: si mostra come testo).
 */
export function allyOfferRanks(entry: AllyBuffEntry, level: number): number[] {
    // Composizioni, voci a livello (`rankIsLevel`) e col bonus dello scudo: il numero e' imposto (grado del trucchetto, livello del concedente, scudo in mano), non si sceglie
    if (entry.maxRank === undefined || entry.category === 'composition' || entry.rankIsLevel || entry.rankFrom === 'shield-bonus') return [];
    const lowest = entry.minRank ?? 1;
    const highest = Math.min(entry.maxRank, getAutoHeightenRank(level));
    if (highest < lowest) return [];
    return Array.from({ length: highest - lowest + 1 }, (_, i) => lowest + i);
}

/** Scelte della voce che il giocatore decide: quelle fissate dal catalogo non si chiedono */
function askedChoices(entry: AllyBuffEntry, def: EffectDef, choices: Record<string, string>): EffectChoice[] {
    const fixed = entry.fixedChoices ?? {};
    return visibleEffectChoices(def, { ...choices, ...fixed }).filter(c => !(c.flag in fixed));
}

interface Props {
    character: Character;
    view: MyAllyOffersView;
    onCharacterUpdate: (character: Character) => void;
}

/** Sezione blu «Le mie offerte» (fase 7, L6b): cosa offre chi concede ai compagni di sessione. Solo da giocatore, solo se c'e' qualcosa da fare. */
export const MyAllyOffersSection: React.FC<Props> = ({ character, view, onCharacterUpdate }) => {
    const { t, language } = useLanguage();
    const [composing, setComposing] = useState(false);
    const [key, setKey] = useState('');
    const [rank, setRank] = useState<number | undefined>(undefined);
    const [choices, setChoices] = useState<Record<string, string>>({});
    const [lingerRounds, setLingerRounds] = useState(1);

    const nameOf = (entry: AllyBuffEntry) => (language === 'it' ? entry.nameIt : entry.name);
    const selected = useMemo(() => view.offerable.find(o => o.entry.key === key), [view.offerable, key]);
    const ranks = useMemo(() => (selected ? allyOfferRanks(selected.entry, character.level) : []), [selected, character.level]);
    const asked = selected ? askedChoices(selected.entry, selected.def, choices) : [];
    // Composizione: una sola attiva per volta e grado imposto (vedi `addManualAllyOffer`)
    const composition = selected?.entry.category === 'composition' ? selected.entry : undefined;
    const replaced = composition && !keepsPreviousCompositions(character)
        ? view.manual.find(m => m.entry.category === 'composition' && m.entry.key !== composition.key)?.entry : undefined;
    const fixedRank = composition ? normalizeManualAllyOffer(character, composition, {})?.rank : undefined;
    // Lingering Composition (B466): il talento alza il tetto dei round delle composizioni da 1 a 4 (successo 3, successo critico 4)
    const lingerMax = selected ? maxOfferRoundsFor(character, selected.entry) : undefined;
    const canLinger = !!selected && selected.entry.lingers === true && lingerMax !== undefined && lingerMax > (selected.entry.rounds ?? 1);
    // Voce a livello: il numero e' il livello attuale del concedente; per aggiornarlo dopo un avanzamento di livello si rinnova l'offerta
    const fixedLevel = selected?.entry.rankIsLevel ? normalizeManualAllyOffer(character, selected.entry, {})?.rank : undefined;

    const fixedShieldBonus = selected?.entry.rankFrom === 'shield-bonus' ? normalizeManualAllyOffer(character, selected.entry, {})?.rank : undefined;

    // La voce scelta puo' sparire mentre il modulo e' aperto (livello o repertorio cambiati): il modulo si richiude
    useEffect(() => { if (composing && !selected) setComposing(false); }, [composing, selected]);

    if (!hasMyAllyOffers(view)) return null;

    const sourceText = (o: OfferableAllyBuff) => {
        // Nome della fonte in italiano come in `sourceName` del pannello (talento, privilegio, oggetto)
        const itName = (n: string) => (o.sourceType === 'spell' ? getContentNameIt('spell', n) : o.sourceType === 'tactic' ? getContentNameIt('action', n) : getContentNameIt('feat', n) || getContentNameIt('equipment', n) || getClassFeatureNameIt(n));
        const names = o.sourceNames.map(n => (language === 'it' ? itName(n) : undefined) || n).join(', ');
        return formatMessage(t('situational.offerSource'), { source: names, kind: t(`situational.offerSourceKind.${o.sourceType}`) });
    };

    const start = () => {
        const first = view.offerable[0];
        if (!first) return;
        pick(first.entry.key);
        setComposing(true);
    };
    const pick = (next: string) => {
        const target = view.offerable.find(o => o.entry.key === next);
        setKey(next);
        setLingerRounds(1);
        if (!target) return;
        // Start at the casting rank when the source heightens itself, within the offered range.
        const offered = allyOfferRanks(target.entry, character.level);
        const cast = selfHeighteningEffectRank(target.def, character);
        setRank(cast === undefined || !offered.length ? offered[0] : Math.max(offered[0], Math.min(cast, offered[offered.length - 1])));
        setChoices(normalizeEffectChoices(target.def, undefined));
    };
    const changeChoice = (flag: string, value: string) => {
        if (selected) setChoices(normalizeEffectChoices(selected.def, { ...choices, [flag]: value }));
    };
    const confirm = () => {
        if (!selected) return;
        const next = addManualAllyOffer(character, {
            key: selected.entry.key,
            ...(rank !== undefined && { rank }),
            ...(canLinger && { rounds: lingerRounds }),
            ...(Object.keys(choices).length > 0 && { choices: normalizeEffectChoices(selected.def, choices) }),
        });
        // Il personaggio invariato = offerta non accettata (es. grado minimo non raggiunto): niente aggiornamento a vuoto.
        // Una composizione gia' attiva puo' essere sostituita: la lista «offerte attive» si rilegge dal personaggio.
        if (next !== character) onCharacterUpdate(next);
        setComposing(false);
    };

    return (
        <div className="situational-group situational-ally situational-my-offers">
            <strong>{t('situational.myOffers')}</strong>
            <div className="situational-hint">{t('situational.myOffersHint')}</div>
            {view.auras.map(({ entry, suspended, choices: published }) => (
                <label key={entry.key} className="situational-toggle" title={formatMessage(t('situational.suspendAuraHint'), { name: nameOf(entry) })}>
                    <input type="checkbox" checked={suspended} onChange={() => onCharacterUpdate(toggleSuspendedAura(character, entry.key))} />
                    <span>{nameOf(entry)}{published?.trait && <> ({t('allyOffer.publishedTrait').replace('{trait}', t(`allyOffer.trait.${published.trait}`))})</>} — {t('situational.suspendAura')}</span>
                </label>
            ))}
            {view.manual.map(({ entry, offer }) => (
                <div key={entry.key} className="situational-my-offer">
                    <span className="situational-my-offer-text">
                        <strong>{nameOf(entry)}</strong>
                        {offer.rank !== undefined && <> · {t(entry.rankFrom === 'shield-bonus' ? 'effects.shieldBonusOption' : entry.rankIsLevel ? 'effects.levelOption' : 'effects.rankOption').replace('{rank}', String(offer.rank))}</>}
                        {offer.rounds !== undefined && <> · {allyDurationLabel(t, 'situational.offerRoundsLeft', offer.rounds, language)}</>}
                    </span>
                    <button type="button" className="situational-offer-btn" aria-label={formatMessage(t('situational.withdrawOfferHint'), { name: nameOf(entry) })} title={formatMessage(t('situational.withdrawOfferHint'), { name: nameOf(entry) })} onClick={() => onCharacterUpdate(removeManualAllyOffer(character, entry.key))}>
                        {t('situational.withdrawOffer')}
                    </button>
                </div>
            ))}
            {view.offerable.length > 0 && !composing && (
                <button type="button" className="situational-offer-btn situational-offer-start" onClick={start}>{t('situational.offerToAllies')}</button>
            )}
            {composing && selected && (
                <div className="situational-offer-form">
                    <label className="situational-offer-field">
                        <span>{t('situational.offerWhat')}</span>
                        <select value={key} onChange={e => pick(e.target.value)}>
                            {view.offerable.map(o => <option key={o.entry.key} value={o.entry.key}>{nameOf(o.entry)}</option>)}
                        </select>
                    </label>
                    <div className="situational-hint">{sourceText(selected)}</div>
                    {ranks.length > 0 && (
                        <label className="situational-offer-field">
                            <span>{t('effects.rank')}</span>
                            <select value={rank ?? ranks[0]} onChange={e => setRank(Number(e.target.value))}>
                                {ranks.map(r => <option key={r} value={r}>{t('effects.rankOption').replace('{rank}', String(r))}</option>)}
                            </select>
                        </label>
                    )}
                    {canLinger && (
                        <label className="situational-offer-field">
                            <span>{t('situational.offerLingeringRounds')}</span>
                            <select value={lingerRounds} onChange={e => setLingerRounds(Number(e.target.value))}>
                                {[1, 3, 4].map(r => <option key={r} value={r}>{allyDurationLabel(t, 'situational.offerDuration', r, language)}</option>)}
                            </select>
                        </label>
                    )}
                    {fixedRank !== undefined && <div className="situational-hint">{t('situational.offerFixedRank').replace('{rank}', String(fixedRank))}</div>}
                    {fixedLevel !== undefined && <div className="situational-hint">{t('situational.offerFixedLevel').replace('{level}', String(fixedLevel))}</div>}
                    {fixedShieldBonus !== undefined && <div className="situational-hint">{t('effects.shieldBonusOption').replace('{rank}', String(fixedShieldBonus))}</div>}
                    {replaced && <div className="situational-hint">{formatMessage(t('situational.offerReplaces'), { name: nameOf(replaced) })}</div>}
                    {asked.map(c => (
                        <label className="situational-offer-field" key={c.flag}>
                            <span>{effectChoiceTitle(c, t)}</span>
                            <select value={choices[c.flag] ?? ''} onChange={e => changeChoice(c.flag, e.target.value)}>
                                {effectChoiceOptions(c, t, language).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </label>
                    ))}
                    <div className="situational-hint">
                        {language === 'it' ? selected.entry.rangeIt : selected.entry.range}
                        {selected.entry.rounds !== undefined && <> · {allyDurationLabel(t, 'situational.offerDuration', canLinger ? lingerRounds : selected.entry.rounds, language)}</>}
                    </div>
                    <div className="situational-offer-actions">
                        <button type="button" className="situational-offer-btn situational-offer-confirm" onClick={confirm}>{t('situational.offerConfirm')}</button>
                        <button type="button" className="situational-offer-btn" onClick={() => setComposing(false)}>{t('situational.offerCancel')}</button>
                    </div>
                </div>
            )}
        </div>
    );
};
