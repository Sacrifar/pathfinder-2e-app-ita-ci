import { formatMessage } from '../../utils/formatMessage';
import { Icon } from '../common/Icon';
import React, { useMemo, useState, useSyncExternalStore } from 'react';
import type { Character } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { useRollAtomFormatter } from '../../hooks/useRollAtomFormatter';
import { localizeSourceByKind } from '../../utils/sourceNameLabel';
import { conditionNameTranslations, getContentNameIt, getLoreNameFromId, getLoreNameIt } from '../../data/translations';
import { skills as skillsData } from '../../data';
import { formatSelectors } from '../../utils/selectorLabel';
import { strikeTraitText } from '../../utils/traitLabel';
import { situationalRowName, titleCase } from './situationalRowName';
import { heldCrossbows } from '../../utils/crossbowCrackShot';
import { CROSSBOW_CRACK_SHOT_TOGGLE } from '../../utils/rangeToggles';
import { formatDistance } from '../../utils/formatDistance';
import { FUNDAMENTAL_RUNES, PROPERTY_RUNES } from '../../data/weaponRunes';
import { strikeRuneId } from '../../utils/strikePropertyRules';
import { situationalTypeText } from '../../utils/situationalTypeText';
import { describeSpeedEffect, signedModifierValue } from '../../utils/speedLabel';
import { collectSituationalEffects, groupsForPanel, isDefenseDCOnlyEffect, listOptionalRollModifiers, type SituationalEffect } from '../../utils/situationalEffects';
import { setSituationToggle } from '../../utils/situationalToggles';
import { getRageBlocker, hasRageControls } from '../../utils/barbarianRage';
import { rageEntry } from './rageEntry';
import { describeDegreeWhen } from '../../utils/degreeOfSuccess';
import { rollTwiceNote } from '../../utils/rollTwice';
import { listFeatDailyPicks, setFeatDailyPick } from '../../utils/featDailyPicks';
import { dailyPickOptions } from '../../utils/dailyPickOptionLabel';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getArmedModifiers, setArmedModifier, subscribeArmedModifiers } from '../../utils/optionalRollStore';
import { generalPanelModifiers } from '../../utils/weaponOptionalModifiers';
import { isManualBattleFormRowOn, setManualBattleForm, showManualBattleFormToggle } from '../../utils/inventorArmor';
import { describeActiveEffect } from '../../utils/effectDescribe';
import { acceptAllyOffer, findAllyEffect } from '../../utils/allyEffects';
import type { ReceivedOffer } from '../../utils/allyOffers';
import { getAllyBuffEntry } from '../../data/allyBuffCatalog';
import { AllyEffectDescription } from './AllyEffectDescription';
import { useAllyOffers } from '../../hooks/useAllyOffers';
import { countLabel } from '../../utils/gmEnclibLabels';
import { MyAllyOffersSection, buildMyAllyOffersView, hasMyAllyOffers } from './MyAllyOffersSection';
import { useSessionCharacterRole } from '../../hooks/useSessionCharacterRole';
import '../../styles/situational-effects.css';

const NO_OFFERS: readonly ReceivedOffer[] = [];

function renderRollRows(rows: { caption: string; row: React.ReactNode }[], groupBySource: boolean) {
    if (!groupBySource) return rows.map(({ row }) => row);
    const groups = new Map<string, React.ReactNode[]>();
    for (const { caption, row } of rows) {
        const group = groups.get(caption);
        if (group) group.push(row);
        else groups.set(caption, [row]);
    }
    return Array.from(groups, ([caption, ticks]) => (
        <fieldset className="phone-roll-source" key={caption}>
            <legend>{caption}</legend>
            {ticks}
        </fieldset>
    ));
}

interface Props {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /** When the sheet has no separate AC ticks, show them here, grouped by source with the rolls. */
    acModifiers?: ReturnType<typeof listOptionalRollModifiers>;
}

/**
 * Offerte degli alleati ancora da accettare: chiave nel catalogo e accettazione che cambia davvero la scheda
 * (niente spunte inerti: voce con regole scritte a mano senza definizione, (concedente, chiave) gia' accettata).
 * `onCharacterUpdate` riceve il personaggio non ricalcolato: la pagina scheda ricalcola a ogni aggiornamento.
 */
export function pendingAllyOffers(character: Character, offers: readonly ReceivedOffer[]): ReceivedOffer[] {
    return offers.filter(o => !!getAllyBuffEntry(o.key) && acceptAllyOffer(character, o) !== character);
}

/** Sezione blu «Dagli alleati» (fase 7, L5): una riga per offerta; spuntare = «sono nel raggio, la accetto». Assente senza offerte. */
export const AllyOffersSection: React.FC<{ character: Character; offers: readonly ReceivedOffer[]; onAccept: (offer: ReceivedOffer) => void }> = ({ character, offers, onAccept }) => {
    const { t, language } = useLanguage();
    const pending = useMemo(() => pendingAllyOffers(character, offers), [character, offers]);
    // Riassunto = cosa farebbe l'effetto sulla scheda se accettato (nessuna modifica: si legge solo la copia)
    const rows = useMemo(() => pending.map(offer => {
        const entry = getAllyBuffEntry(offer.key)!;
        const accepted = acceptAllyOffer(character, offer);
        const effect = findAllyEffect(accepted, offer.fromUid, offer.key);
        return { offer, entry, effectId: effect?.effectId, lines: effect ? describeActiveEffect(accepted, effect, t, language) : [] };
    }), [pending, character, t, language]);
    if (rows.length === 0) return null;
    return (
        <div className="situational-group situational-ally">
            <strong>{t('situational.fromAllies')}</strong>
            <div className="situational-hint">{t('situational.fromAlliesHint')}</div>
            {rows.map(({ offer, entry, effectId, lines }) => {
                const name = language === 'it' ? entry.nameIt : entry.name;
                const line = formatMessage(t('situational.allyOfferLine'), {
                    name,
                    ally: offer.fromName || t('character.player'),
                    range: language === 'it' ? entry.rangeIt : entry.range,
                });
                return (
                    <div key={`${offer.fromUid}:${offer.key}`} className="situational-ally-offer">
                        <label className="situational-toggle" title={formatMessage(t('situational.allyOfferAccept'), { name, ally: offer.fromName || t('character.player') })}>
                            <input type="checkbox" checked={false} onChange={() => onAccept(offer)} />
                            <span>{line}</span>
                        </label>
                        {lines.length > 0 && <ul>{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
                        {effectId && <AllyEffectDescription effectId={effectId} />}
                    </div>
                );
            })}
        </div>
    );
};

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Quick panel: situations whose effects the player can switch on, plus optional modifiers for one roll. */
export const SituationalEffectsPanel: React.FC<Props> = ({ character, onCharacterUpdate, acModifiers }) => {
    const { t, language } = useLanguage();
    const fmtAtoms = useRollAtomFormatter();
    const [open, setOpen] = useState(true);
    // In a player session the sheet also gives to the allies (auras): some switches change something only there
    const sessionRole = useSessionCharacterRole(character);
    const inPlayerSession = sessionRole === 'self';
    const effects = useMemo(() => {
        const e = collectSituationalEffects(character, { inPlayerSession });
        // The Actions tab owns the switch. Keep all effects (including the dedication's AC penalty) in the calculation.
        const groups = groupsForPanel(e.groups).filter(g => g.toggle !== 'self:effect:rage' || !hasRageControls(character));
        return { ...e, groups, unresolved: e.unresolved.filter(u => !isDefenseDCOnlyEffect(u)) };
    }, [character, inPlayerSession]);
    const optional = useMemo(() => {
        const general = generalPanelModifiers(listOptionalRollModifiers(character));
        if (!acModifiers?.length) return general;
        // A single modifier can target both AC and a check. Keep its one shared tick.
        return [...new Map([...acModifiers, ...general].map(mod => [mod.id, mod])).values()];
    }, [character, acModifiers]);
    const optionalIds = useMemo(() => new Set(optional.map(m => m.id)), [optional]);
    const armed = useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers);
    const picks = useMemo(() => listFeatDailyPicks(character), [character]);
    const rageBlocker = getRageBlocker(character);

    const showBattleForm = showManualBattleFormToggle(character);

    // Buff degli alleati: ritiro / «non confermato» degli effetti gia' accettati e offerte nuove da accettare
    // N2: in una sessione da giocatore solo il personaggio con cui si e' entrati parla con gli alleati; sulle altre schede niente offerte
    const { offers: receivedOffers } = useAllyOffers();
    const allyOffers = sessionRole === 'none' || sessionRole === 'self' ? receivedOffers : NO_OFFERS;
    const pendingOfferCount = useMemo(() => pendingAllyOffers(character, allyOffers).length, [character, allyOffers]);
    const hasAllyOffers = pendingOfferCount > 0;

    // «Le mie offerte» (L6b): solo in una sessione da giocatore e solo se c'e' qualcosa da fare (aura, offerta attiva, voce offribile)
    const myOffers = useMemo(() => (inPlayerSession ? buildMyAllyOffersView(character) : null), [inPlayerSession, character]);
    const hasMyOffers = !!myOffers && hasMyAllyOffers(myOffers);

    if (effects.groups.length === 0 && optional.length === 0 && picks.length === 0 && effects.unresolved.length === 0 && !showBattleForm && !hasAllyOffers && !hasMyOffers) return null;

    const skillName = (slug: string): string | undefined => {
        const def = skillsData.find(s => slugOf(s.name) === slug);
        if (def) return language === 'it' && def.nameIt ? def.nameIt : def.name;
        // Lore skills have no definition of their own ("warfare-lore" -> "Sapienza (Guerra)")
        return language === 'it' && slug.endsWith('-lore') ? getLoreNameIt(getLoreNameFromId(slug)) : undefined;
    };
    const selectorsText = (selectors: readonly string[]) => formatSelectors(selectors, { t, skillName });
    // Name of the feat / heritage / background that grants an effect, in the UI language
    const sourceName = (kind: string, name: string): string => localizeSourceByKind(kind, name, language);
    const bonusTypeText = (type?: string) => {
        if (!type) return '';
        const key = `buff.type.${type}`;
        const v = t(key);
        return v === key ? type : v;
    };

    const label = (key: string, fallback: string) => { const v = t(key); return v === key ? fallback : v; };

    // Resistance / weakness / immunity / damage-alteration type: a damage type ("slashing"), a tradition or other trait ("arcane"), else prettified
    const typeText = (type: string): string => situationalTypeText(type, t, language);
    const damageTypeText = (type: string) => {
        const key = `damage.${type.toLowerCase()}`;
        const v = t(key);
        return v === key ? titleCase(type) : v;
    };

    const typeVaries = (e: SituationalEffect) => (e.typeVaries ? ` (${label('situational.damageTypeVaries', 'damage type varies')})` : '');
    const speedTypeText = (type?: string) => label(`situational.speedType.${type ?? ''}`, titleCase(type || ''));
    const senseTypeText = (type?: string) => label(`situational.senseType.${type ?? ''}`, titleCase(type || ''));

    const describeEffect = (e: SituationalEffect): string => {
        const kind = e.kind === 'damage-alteration' && e.alterationProperty === 'dice-faces'
            ? label('situational.kind.damage-alteration-dice-faces', 'Damage dice one step larger')
            : e.kind === 'damage-alteration' && e.alterationProperty === 'dice-number'
                ? label('situational.kind.damage-alteration-dice-number', 'Number of damage dice becomes')
                : e.kind === 'damage-alteration' && e.alterationProperty === 'dice-number-add'
                    ? label('situational.kind.damage-alteration-dice-number-add', 'Number of damage dice increases by')
                    : label(`situational.kind.${e.kind}`, e.kind);
        // Agile Shield Grip: a fixed rewrite of the shield boss / spikes Strike, no number to show
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'shield-grip') {
            return label('situational.kind.damage-alteration-shield-grip', 'Shield boss and shield spikes: damage die d4, agile trait');
        }
        // Commander Dedication: the banner's aura serves the tactics only (fixed text, with the radius)
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'banner-tactics-aura') {
            return label('situational.kind.damage-alteration-banner-tactics-aura', '30-foot aura for your tactics, without the banner bonus against fear');
        }
        // Overwhelming Harm, Folding Drums: the area of the spell grows (the rows of the spells show it: spellAreaRules.ts)
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'spell-area') {
            return label('situational.kind.damage-alteration-spell-area', 'Wider area for the spells it applies to (shown in the Area column)');
        }
        // Champion's aura: the radius of the emanation (15 feet; 30 with Expand Aura)
        if (e.kind === 'damage-alteration' && e.alterationProperty?.startsWith('champion-aura')) {
            return label(`situational.kind.damage-alteration-${e.alterationProperty}`, 'Emanation of {radius} around you')
                .replace('{radius}', formatDistance(15, language)).replace('{expanded}', formatDistance(30, language));
        }
        // Scalding Spit: the Strike the feat gives while the situation holds (the toggle is the confirmation)
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'strike-grant') {
            return label('situational.kind.damage-alteration-strike-grant', 'Gives the Strike of this ability');
        }
        // Exemplar transcendence actions (Rejoin in Flight, Burn out of Time, Heaven Rains an Ending): the Strikes of the ikon's weapon take the dice / penalty while it is on
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'ikon-action') {
            return label('situational.kind.damage-alteration-ikon-action', 'Strikes of the ikon\'s weapon take the extra dice or penalty of this action');
        }
        // Bomb Launcher: the bombs loaded in it have a range increment of 60 ft (read by the weapon window's range choice): fixed text
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'range-increment:bomb-launcher') {
            return label('situational.kind.damage-alteration-range-increment-bomb-launcher', 'Bombs fired with the launcher: range increment 60 feet');
        }
        // Range effects (weaponRange.ts reads the toggles): fixed text per effect; Featherlight Fletching names the weapon it is on
        if (e.kind === 'damage-alteration' && e.alterationProperty?.startsWith('range-increment:featherlight:')) {
            const weaponName = e.alterationProperty.slice('range-increment:featherlight:'.length);
            return label('situational.kind.damage-alteration-range-increment-featherlight', 'Range increment doubled for 1 minute on:') + ` ${language === 'it' ? getContentNameIt('equipment', weaponName) || weaponName : weaponName}`;
        }
        if (e.kind === 'damage-alteration' && e.alterationProperty?.startsWith('range-increment:')) {
            const key = e.alterationProperty.replace(':', '-');
            return label(`situational.kind.damage-alteration-${key}`, 'Changes the range increment');
        }
        // One with the Spirits: the toggle is the choice «Strikes deal spirit damage»
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'strike-damage-type' && e.type) {
            return label('situational.kind.damage-alteration-strike-damage-type', 'Strikes deal {type} damage instead of their own').replace('{type}', damageTypeText(e.type).toLowerCase());
        }
        // Follow-Up Assault, Toppling Dance: traits the toggle gives to melee Strikes (fixed text per feat)
        if (e.kind === 'damage-alteration' && e.alterationProperty?.startsWith('strike-traits:')) {
            return label(`situational.kind.damage-alteration-${e.alterationProperty.replace(':', '-')}`, 'Melee Strikes gain traits');
        }
        // ItemAlteration behind a toggle (Grasping Reach, Fighter's Fork): what the toggle gives, what it takes away, and the step of the weapon's damage die
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'strike-trait') {
            const traitName = (slug: string) => strikeTraitText(slug, language, t);
            const parts: string[] = [];
            if (e.strikeProperties?.length) parts.push(label('situational.kind.strike-property', 'Strikes that meet the rule gain: {list}').replace('{list}', e.strikeProperties.map(p => traitName(p.value)).join(', ')));
            if (e.strikeRemoved?.length) parts.push(label('situational.strikeLose', 'loses: {list}').replace('{list}', e.strikeRemoved.map(traitName).join(', ')));
            if (e.strikeDieStep) parts.push(label(e.strikeDieStep < 0 ? 'situational.strikeDieDown' : 'situational.strikeDieUp', e.strikeDieStep < 0 ? 'damage die one step smaller' : 'damage die one step larger'));
            return parts.join('; ');
        }
        // ItemAlteration runes behind a toggle (Gloom Blade, Frost Fair Yanyuedao, lotto H6): the potency and striking runes the weapon acts as if it carried while the toggle is on
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'strike-runes' && e.strikeRunes) {
            const pick = (r: { name: string; nameIt: string } | undefined) => (language === 'it' ? r?.nameIt : r?.name) ?? '';
            const runes = [
                e.strikeRunes.potency > 0 ? pick(FUNDAMENTAL_RUNES.potency.find(r => r.value === e.strikeRunes!.potency)) : '',
                e.strikeRunes.striking > 0 ? pick(FUNDAMENTAL_RUNES.striking[e.strikeRunes.striking - 1]) : '',
            ].filter(Boolean);
            return label('situational.kind.strike-runes', 'The weapon acts as if it carried: {list}').replace('{list}', runes.join(', '));
        }
        // The item's own toggle that changes its numbers (Sapling Shield expanded, Walking Cauldron walking): the numbers it gives, as the sheet applies them
        if (e.kind === 'damage-alteration' && e.alterationProperty === 'item-stats' && e.itemStats) {
            const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
            const parts: string[] = [];
            if (e.itemStats.acBonus !== undefined) parts.push(label('situational.itemStat.acBonus', 'raised shield: AC bonus {n}').replace('{n}', signed(e.itemStats.acBonus)));
            if (e.itemStats.hardness !== undefined) parts.push(label('situational.itemStat.hardness', 'Hardness {n}').replace('{n}', signed(e.itemStats.hardness)));
            if (e.itemStats.bulk !== undefined) parts.push(label('situational.itemStat.bulk', 'Bulk {n}').replace('{n}', String(e.itemStats.bulk)));
            return parts.join('; ');
        }
        // AdjustStrike: the trait / material / property rune the confirmed rule gives to the Strikes that meet it (their badges show it)
        if (e.kind === 'damage-alteration' && e.strikeProperties?.length) {
            const items = e.strikeProperties.map(({ kind: k, value: slug }) => {
                const name = k === 'trait'
                    ? strikeTraitText(slug, language, t)
                    : k === 'material'
                        ? label(`materials.${slug === 'cold-iron' ? 'coldIron' : slug}`, titleCase(slug))
                        : (language === 'it' ? PROPERTY_RUNES[strikeRuneId(slug) ?? '']?.nameIt : undefined) ?? PROPERTY_RUNES[strikeRuneId(slug) ?? '']?.name ?? titleCase(slug);
                return label(`situational.strikeProperty.${k}`, '{name}').replace('{name}', name);
            });
            return label('situational.kind.strike-property', 'Strikes that meet the rule gain: {list}').replace('{list}', items.join(', '));
        }
        switch (e.kind) {
            case 'modifier': {
                const sel = selectorsText(e.selectors || []);
                if (e.valueFromCondition && e.value === undefined) {
                    const cond = (language === 'it' && conditionNameTranslations[e.valueFromCondition]) || titleCase(e.valueFromCondition);
                    return `${kind} ${label('situational.valueOfCondition', '+ {condition}').replace('{condition}', cond)} ${bonusTypeText(e.bonusType)} – ${sel}`.replace(/\s+/g, ' ');
                }
                // Flat splash damage (Bolt of War): «+10 piercing splash damage, rolled apart», never «+10 to the damage» (it is not in the total)
                if (e.splash && e.type && e.value !== undefined) {
                    return label('situational.splashDamageApart', '+{n} {type} splash damage, rolled apart').replace('{n}', String(e.value)).replace('{type}', damageTypeText(e.type).toLowerCase());
                }
                // An untyped modifier of a damage type (Torch Goblin: +1 fire to Strike damage) reads «+1 Fuoco – Danni dei Colpi»: neither «Modificatore» nor «Senza tipo» says anything more (D15)
                if (e.type && (!e.bonusType || e.bonusType === 'untyped')) {
                    const amount = e.value !== undefined
                        ? `${signedModifierValue(e.value, e.selectors || [], language)} ${damageTypeText(e.type)}`
                        : label('situational.extraTypedDamage', 'Extra {type} damage').replace('{type}', damageTypeText(e.type).toLowerCase());
                    return `${amount}${typeVaries(e)} – ${sel}`.replace(/\s+/g, ' ');
                }
                return `${kind} ${e.value !== undefined ? signedModifierValue(e.value, e.selectors || [], language) : ''} ${bonusTypeText(e.bonusType)}${e.type ? ` ${damageTypeText(e.type)}` : ''}${typeVaries(e)} – ${sel}`.replace(/\s+/g, ' ');
            }
            case 'degree': {
                const sel = selectorsText(e.selectors || []);
                const steps = (e.degreeAdjustments || []).map(([from, to]) => `${label(`situational.degree.${from}`, titleCase(from))} → ${label(`situational.degree.${to}`, titleCase(to))}`).join(', ');
                // Condition on the roll itself (natural d20, distance from the DC): read by the roll, shown here so the row says when it applies
                const when = describeDegreeWhen(e.degreeWhen, language === 'it' ? 'it' : 'en');
                return `${kind}: ${steps} – ${sel}${when ? ` (${when})` : ''}`.replace(/\s+/g, ' ');
            }
            // Fortune / misfortune: the same text as the tick on the roll, with the rolls it covers
            case 'roll-twice': return e.rollTwice ? `${rollTwiceNote(e.rollTwice, language === 'it' ? 'it' : 'en')} – ${selectorsText(e.selectors || [])}`.replace(/\s+/g, ' ') : kind;
            case 'map': return `${kind} ${e.value !== undefined ? Math.abs(e.value) : ''}`.trim();
            case 'damage-dice': return `${kind} +${(e.dice || '').replace('d(arma)', label('situational.weaponDie', 'd(arma)'))}${e.type ? ` ${damageTypeText(e.type)}` : e.bonusType === 'precision' ? ` ${damageTypeText('precision')}` : ''}${typeVaries(e)}`.trim();
            case 'sense': return `${kind}: ${senseTypeText(e.type)}`;
            case 'size': return `${kind}: ${label(`situational.size.${(e.type || '').toLowerCase()}`, titleCase(e.type || ''))}`;
            case 'speed': return e.value !== undefined ? describeSpeedEffect(e.type ?? '', e.value, t, language, { prefix: kind }) : `${kind} ${speedTypeText(e.type)}`;
            // A fast healing rule can carry its own kind as the type ("fast-healing"): the row already says it
            default: return `${kind}${e.type && e.type !== e.kind ? ` ${typeText(e.type)}` : ''}${e.value ? ` ${e.value}` : ''}`.trim();
        }
    };

    const activeCount = effects.groups.filter(g => g.on).length + (isManualBattleFormRowOn(character) ? 1 : 0);

    return (
        <div className={`situational-panel${activeCount > 0 ? ' has-active' : ''}`}>
            <button type="button" className="situational-header" onClick={() => setOpen(o => !o)} aria-expanded={open}>
                <span>{t('situational.title')}</span>
                <span className="situational-header-end">
                    {pendingOfferCount > 0 && (
                        <span
                            className="situational-offers-badge"
                            role="img"
                            title={countLabel(t, 'situational.offersFromAllies', pendingOfferCount)}
                            aria-label={countLabel(t, 'situational.offersFromAllies', pendingOfferCount)}
                        >
                            {pendingOfferCount}
                        </span>
                    )}
                    {activeCount > 0 && <span className="situational-badge" title={t('situational.activeMarker')}>{activeCount}</span>}
                    <span className={`situational-chevron${open ? ' open' : ''}`} aria-hidden="true"><Icon name="chevron-down" /></span>
                </span>
            </button>
            {open && (
                <div className="situational-body">
                    {showBattleForm && (
                        <div className={`situational-group${character.manualBattleForm ? ' on' : ''}`}>
                            <label className="situational-toggle" title={t('situational.battleFormHint')}>
                                <input
                                    type="checkbox"
                                    checked={!!character.manualBattleForm}
                                    onChange={ev => onCharacterUpdate(setManualBattleForm(character, ev.target.checked))}
                                />
                                <strong>{t('situational.battleForm')}</strong>
                                <span className="situational-state">{character.manualBattleForm ? t('situational.on') : t('situational.off')}</span>
                            </label>
                        </div>
                    )}
                    <AllyOffersSection character={character} offers={allyOffers} onAccept={offer => onCharacterUpdate(acceptAllyOffer(character, offer))} />
                    {myOffers && <MyAllyOffersSection character={character} view={myOffers} onCharacterUpdate={onCharacterUpdate} />}
                    {effects.groups.map(g => (
                        <div key={g.toggle} className={`situational-group${g.on ? ' on' : ''}`}>
                            <label className="situational-toggle">
                                <input
                                    type="checkbox"
                                    checked={g.on}
                                    disabled={g.toggle === 'self:effect:rage' && !g.on && !!rageBlocker}
                                    onChange={() => onCharacterUpdate(setSituationToggle(character, g.toggle, !g.on,
                                        g.toggle === 'self:effect:rage' && !g.on ? rageEntry(character, t) : undefined))}
                                />
                                <strong>{situationalRowName(g.toggle, language, t)}
                                    {g.toggle === 'self:effect:pursue-a-lead' && character.investigatorPursueALead?.activeInvestigation
                                        && <> · <bdi>{character.investigatorPursueALead.activeInvestigation}</bdi></>}
                                </strong>
                                <span className="situational-state">{g.on ? t('situational.on') : t('situational.off')}</span>
                                {g.linked && <span className="situational-linked" title={t('situational.managedHere')}><Icon name="swap" label={t('situational.managedHere')} /></span>}
                            </label>
                            {g.on && g.toggle === CROSSBOW_CRACK_SHOT_TOGGLE && (() => {
                                const choices = heldCrossbows(character);
                                if (!choices.length) return null;
                                const target = character.crackShotInstanceId ?? choices[0].key;
                                const missing = !choices.some(c => c.key === target);
                                return <select aria-label={situationalRowName(g.toggle, language, t)} value={missing ? '' : target}
                                    onChange={event => onCharacterUpdate({ ...character, crackShotInstanceId: event.target.value })}>
                                    {missing && <option value="" disabled>—</option>}
                                    {choices.map(({ key, weapon, item }, i) => <option key={key} value={key}>
                                        {i + 1} · {item.customization?.customName || (language === 'it' && weapon.nameIt) || weapon.name}
                                    </option>)}
                                </select>;
                            })()}
                            {g.toggle === 'self:effect:rage' && !g.on && rageBlocker && <div className="situational-hint">{t(rageBlocker)}</div>}
                            {/* B728: con la spunta accesa un effetto «serve un tiro» ha gia' la sua riga opzionale piu' sotto: qui non si ripete (spenta resta, dice cosa darebbe); se non resta nulla niente lista vuota.
                                Con la spunta accesa non si elenca nemmeno cio' che aspetta un'altra spunta (awaitsToggle: implemento impugnato + Intensificare) */}
                            {g.effects.some(e => !(g.on && (optionalIds.has(e.id) || e.awaitsToggle))) && (
                                <ul>
                                    {g.effects.filter(e => !(g.on && (optionalIds.has(e.id) || e.awaitsToggle))).map(e => (
                                        <li key={e.id}>
                                            {describeEffect(e)} <em>({sourceName(e.source.kind, e.source.name)}{e.needsRoll ? `, ${t('situational.needsRoll')}` : ''})</em>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}
                    {(['daily', 'option'] as const).map(kind => ({ kind, list: picks.filter(p => (p.kind ?? 'daily') === kind) })).filter(g => g.list.length > 0).map(({ kind, list }) => (
                        <div key={kind} className="situational-group situational-roll">
                            <strong>{t(kind === 'daily' ? 'situational.dailyPicks' : 'situational.optionPicks')}</strong>
                            <div className="situational-hint">{t(kind === 'daily' ? 'situational.dailyPicksHint' : 'situational.optionPicksHint')}</div>
                            {list.map(p => (
                                <label key={`${p.featId}:${p.flag}`} className="situational-toggle">
                                    <span>{sourceName('feat', p.featName)}{p.slotLabel ? ` (${language === 'it' ? p.slotLabel.it : p.slotLabel.en})` : ''}</span>
                                    <select
                                        value={p.value?.toLowerCase() ?? ''}
                                        onChange={ev => onCharacterUpdate(recalculateCharacter(setFeatDailyPick(character, p.featId, p.flag, ev.target.value)))}
                                    >
                                        {!p.noPickIsDefault && <option value="">{t('situational.noPick')}</option>}
                                        {dailyPickOptions(p, language, t, skillName).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                </label>
                            ))}
                        </div>
                    ))}
                    {effects.unresolved.length > 0 && (
                        <div className="situational-group situational-roll situational-unresolved">
                            <strong>{t('situational.unresolved')}</strong>
                            <div className="situational-hint">{t('situational.unresolvedHint')}</div>
                            {effects.unresolved.map(e => {
                                const from = sourceName(e.source.kind, e.source.name);
                                const when = fmtAtoms(e.rollAtoms, e.source.name, e.rollAtomsJoin, from, e.selectors);
                                const text = (
                                    <>
                                        {describeEffect(e)} <em>({from}{when ? `; ${t('situational.onlyIf')}: ${when}` : ''}{e.needsChoice ? `; ${t('situational.needsChoice')}` : ''})</em>
                                    </>
                                );
                                return e.needsChoice || !e.manualKey ? (
                                    <div key={e.id} className="situational-toggle" title={t('situational.needsChoiceHint')}>{text}</div>
                                ) : (
                                    <label key={e.id} className="situational-toggle">
                                        <input
                                            type="checkbox"
                                            checked={!!e.confirmed}
                                            onChange={ev => onCharacterUpdate(setSituationToggle(character, e.manualKey!, ev.target.checked))}
                                        />
                                        <span>{text}</span>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                    {optional.length > 0 && (
                        <div className="situational-group situational-roll">
                            <strong>{t('situational.rollTitle')}</strong>
                            <div className="situational-hint">{t('situational.rollHint')}</div>
                            {renderRollRows(optional.map(m => {
                                const shownName = language === 'it' && m.sourceIt ? m.sourceIt : sourceName('feat', m.source);
                                const conditions = fmtAtoms(m.conditions, m.source, m.conditionsJoin, shownName, m.selectors);
                                const caption = shownName + (conditions ? `; ${t('situational.onlyIf')}: ${conditions}` : '');
                                const body = (
                                    <>
                                        <span>{m.degreeNote ? (language === 'it' && m.degreeNoteIt ? m.degreeNoteIt : m.degreeNote) : m.dice ? `+${m.dice}` : m.bonus === 0 ? bonusTypeText(m.bonusType) : `${signedModifierValue(m.bonus, m.selectors, language)} ${bonusTypeText(m.bonusType)}`} – {selectorsText(m.selectors)}</span>
                                        {!acModifiers && <em>({shownName}{conditions ? `; ${t('situational.onlyIf')}: ${conditions}` : ''})</em>}
                                    </>
                                );
                                // Weapon-group dice (generalPanelModifiers drops them) are armed from the weapon card only
                                const isArmed = armed.some(a => a.id === m.id);
                                // Same reminders as the ticks of the dice window (OptionalModifierTicks), shown while the tick is armed (Ascended Celestial: once per hour)
                                const row = (
                                    <React.Fragment key={m.id}>
                                        <label className="situational-toggle">
                                            <input
                                                type="checkbox"
                                                checked={isArmed}
                                                onChange={ev => setArmedModifier(m, ev.target.checked)}
                                            />
                                            {body}
                                        </label>
                                        {isArmed && m.reminderKey && <span className="optional-tick-reminder" role="note">{t(m.reminderKey)}</span>}
                                        {isArmed && m.reminderText && <span className="optional-tick-reminder" role="note">{language === 'it' && m.reminderTextIt ? m.reminderTextIt : m.reminderText}</span>}
                                    </React.Fragment>
                                );
                                return { caption, row };
                            }), !!acModifiers)}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default SituationalEffectsPanel;
