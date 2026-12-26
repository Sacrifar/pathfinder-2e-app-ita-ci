/**
 * Buff degli alleati (fase 7, lotto L4): accettazione di un'offerta come `ActiveEffect` e riconciliazione col ritiro.
 *
 * Accettare = COPIA (decisione D2): l'offerta ricevuta diventa un normale effetto attivo con il marcatore `fromAlly`, cosi'
 * il ricalcolo resta puro e funziona offline. Le regole vengono sempre dal proprio catalogo (`resolveAllyBuff`), mai dalla rete:
 * dall'offerta si leggono solo chiave, grado, scelte e round. Il ritiro (D3) toglie l'effetto solo se il concedente e'
 * fresco e non elenca piu' la chiave; se non e' fresco l'effetto resta con `unconfirmed`.
 * Architettura: docs/buff-alleati/architettura.md (§4.3-4.4, §5 L4).
 */

import type { ActiveEffect, Character } from '../types';
import { getEffectById } from '../data/effectLibrary';
import { buildAllyRulesEffectDef, getAllyBuffEntry } from '../data/allyBuffCatalog';
import { activateEffect, effectTempHp } from './effectActivation';
import { claimTempHp, keepTempHpUntilTurnStart } from './tempHpFromEffect';
import { createActiveEffect, MAX_EFFECT_RANK, normalizeEffectChoices } from './effectInstances';
import { maxOfferRounds, resolveAllyBuff } from './allyOffers';
import type { AllyBuffEntry, ReceivedOffer } from './allyOffers';

/** Id deterministico dell'istanza: una sola per (concedente, chiave), da cui la doppia accettazione e' un no-op */
export function allyEffectId(uid: string, key: string): string {
    return `ally:${uid}:${key}`;
}

/** L'effetto attivo che viene dall'offerta (uid, key) di un alleato, se c'e' */
export function findAllyEffect(character: Character, uid: string, key: string): ActiveEffect | undefined {
    return (character.activeEffects ?? []).find(e => e.fromAlly?.uid === uid && e.fromAlly.key === key);
}

/**
 * Round di rete di sicurezza: default e tetto vengono dal catalogo (`entry.rounds`), l'offerta puo' solo accorciarli.
 * Voce senza durata = nessun `roundsRemaining`. Un valore non intero positivo dalla rete vale come assente (= default del catalogo).
 * Piu' `ROUNDS_MARGIN` di margine: il tick del ricevente non deve togliere la composizione rilanciata ogni turno prima che
 * il concedente la riconfermi (e' solo una rete di sicurezza, la verita' resta il ritiro dell'offerta).
 */
export const ROUNDS_MARGIN = 1;
function safetyRounds(entry: Pick<AllyBuffEntry, 'rounds' | 'lingers'> | undefined, offered: unknown): number | undefined {
    const entryRounds = entry?.rounds;
    if (entryRounds === undefined) return undefined;
    const valid = typeof offered === 'number' && Number.isInteger(offered) && offered > 0 ? offered : entryRounds;
    // Il tetto e' quello di rete (Lingering Composition fino a 4 round), il default resta la durata del catalogo
    return Math.min(valid, maxOfferRounds(entry!) ?? entryRounds) + ROUNDS_MARGIN;
}

/**
 * Il badge «grado N» non ha senso per un effetto ricevuto da un'aura o da una capacita' di classe (il grado e' solo il numero che serve a
 * `@item.level`: meta' livello, scaglione...). Il grado resta nell'effetto (le regole lo usano), si nasconde solo la dicitura.
 */
export function allyEffectHidesRank(effect: Pick<ActiveEffect, 'fromAlly'>): boolean {
    const entry = effect.fromAlly ? getAllyBuffEntry(effect.fromAlly.key) : undefined;
    // Un effetto d'impulso il cui numero e' il livello del concedente (`rankIsLevel`) lo mostra: «Livello 12» e' un dato vero, non un numero tecnico
    if (entry?.rankIsLevel) return false;
    return entry?.category === 'aura' || entry?.category === 'ability';
}

/** Se l'effetto e' ricevuto da un'offerta il cui catalogo dice che i PF temporanei si rinnovano a ogni turno (aura del Legno) */
export function allyEffectRenewsTempHp(effect: Pick<ActiveEffect, 'fromAlly'>): boolean {
    return !!effect.fromAlly && getAllyBuffEntry(effect.fromAlly.key)?.renewTempHpEachTurn === true;
}

/**
 * Rinnovo dei PF temporanei degli effetti ricevuti con `renewTempHpEachTurn` (Foundry `onTurnStart`): PF temporanei = max(attuali, valore
 * dell'effetto al grado corrente). Mai ridotti, mai sommati (i PF temporanei non si cumulano: vale il piu' alto); piu' effetti rinnovabili
 * danno il piu' alto di tutti. Stesso oggetto se non cambia nulla.
 * - `effectId`: rinnova solo quell'istanza (pulsante sulla carta dell'effetto); senza, tutte (inizio del turno del ricevente).
 * - `includeUnconfirmed`: di default un effetto `unconfirmed` (concedente non fresco: non si sa se l'aura c'e' ancora) NON rinnova;
 *   il pulsante lo passa a true, perche' li' decide il giocatore.
 */
export function renewAllyTempHp(character: Character, options: { effectId?: string; includeUnconfirmed?: boolean } = {}): Character {
    let best = character.hitPoints?.temporary ?? 0;
    let source: ActiveEffect | undefined;
    for (const effect of character.activeEffects ?? []) {
        if (options.effectId !== undefined && effect.id !== options.effectId) continue;
        if (!allyEffectRenewsTempHp(effect)) continue;
        if (effect.fromAlly?.unconfirmed && !options.includeUnconfirmed) continue;
        const value = effectTempHp(character, effect);
        if (value > best) {
            best = value;
            source = effect;
        }
    }
    // Every renewing aura says «until the start of its next turn»
    return source ? claimTempHp({ ...character, hitPoints: { ...character.hitPoints, temporary: best } }, source, 'turn-start') : character;
}

/** Il pulsante «Rinnova PF temporanei» serve solo se rinnovare cambierebbe qualcosa (i PF attuali sono sotto il valore dell'effetto) */
export function canRenewAllyTempHp(character: Character, effectId: string): boolean {
    return renewAllyTempHp(character, { effectId, includeUnconfirmed: true }) !== character;
}

/** Il grado di un'offerta nei limiti `minRank/maxRank` della voce (senza grado vale il livello base dell'effetto) */
function clampAllyRank(entry: AllyBuffEntry, baseLevel: number, offered: unknown): number {
    const requested = typeof offered === 'number' && Number.isFinite(offered) ? Math.trunc(offered) : baseLevel;
    return Math.max(entry.minRank ?? baseLevel, Math.min(entry.maxRank ?? MAX_EFFECT_RANK, requested));
}

/**
 * Il personaggio con l'offerta accettata come effetto attivo. Stesso oggetto se la chiave non e' nel catalogo, se la voce
 * non si risolve in una definizione di libreria o se la stessa (uid, key) e' gia' accettata.
 * Il grado e' limitato a `minRank/maxRank` della voce; le scelte passano da `normalizeEffectChoices` (solo opzioni valide),
 * dopo che le `fixedChoices` della voce hanno sovrascritto quelle dell'offerta.
 * `roundsRemaining` = `min(offer.rounds ?? entry.rounds, entry.rounds) + ROUNDS_MARGIN`; le voci senza durata (aure) non scadono da sole.
 */
export function acceptAllyOffer(character: Character, offer: ReceivedOffer): Character {
    const entry = getAllyBuffEntry(offer.key);
    return entry ? acceptAllyEntry(character, entry, offer) : character;
}

/**
 * Accettazione di una voce gia' risolta nel catalogo. Le voci `rules` (regole scritte a mano) diventano un effetto con nome e
 * descrizione della voce, solo se le loro regole passano `isValidAllyRules` (`resolveAllyBuff`); le regole vengono sempre dal catalogo locale.
 */
export function acceptAllyEntry(character: Character, entry: AllyBuffEntry, offer: ReceivedOffer): Character {
    if (!offer.fromUid) return character;
    if (findAllyEffect(character, offer.fromUid, offer.key)) return character;
    if (!resolveAllyBuff(entry)) return character;
    const def = entry.source.type === 'library' ? getEffectById(entry.source.effectId) : buildAllyRulesEffectDef(entry);
    if (!def) return character;
    const rank = clampAllyRank(entry, def.level, offer.rank);
    const effect: ActiveEffect = {
        ...createActiveEffect(def, allyEffectId(offer.fromUid, offer.key), { rank, choices: normalizeEffectChoices(def, { ...offer.choices, ...entry.fixedChoices }) }),
        fromAlly: { uid: offer.fromUid, name: offer.fromName, key: offer.key },
    };
    const rounds = safetyRounds(entry, offer.rounds);
    const accepted = activateEffect(character, rounds !== undefined ? { ...effect, roundsRemaining: rounds } : effect);
    return entry.renewTempHpEachTurn ? keepTempHpUntilTurnStart(accepted, effect.id) : accepted;
}

/**
 * Allinea gli effetti ricevuti con le offerte correnti dei concedenti.
 * - concedente fresco che elenca ancora la chiave: l'effetto resta, perde `unconfirmed` e rinnova `roundsRemaining`;
 * - concedente fresco che non la elenca piu': l'effetto viene tolto (ritiro);
 * - concedente non fresco: l'effetto resta con `unconfirmed: true` (un guasto di rete non toglie nulla).
 * - concedente fresco che riconferma con un grado diverso (il concedente e' salito o sceso di livello: aure di giunzione, effetti scalabili):
 *   il grado dell'effetto si aggiorna, con lo stesso limite `minRank/maxRank` dell'accettazione; un'offerta senza grado non lo tocca.
 * `offersByUid`: chiavi (con round e grado) offerte da ogni concedente; `freshUids`: concedenti di cui si hanno dati recenti. Stesso oggetto se non cambia nulla.
 */
export function reconcileAllyEffects(
    character: Character,
    offersByUid: Readonly<Record<string, readonly { key: string; rounds?: number; rank?: number; choices?: Record<string, string> }[] | undefined>>,
    freshUids: Iterable<string>,
): Character {
    const effects = character.activeEffects;
    if (!effects?.some(e => e.fromAlly)) return character;
    const fresh = new Set(freshUids);
    let changed = false;
    const next: ActiveEffect[] = [];
    for (const effect of effects) {
        const ally = effect.fromAlly;
        if (!ally) {
            next.push(effect);
            continue;
        }
        if (!fresh.has(ally.uid)) {
            if (ally.unconfirmed) next.push(effect);
            else {
                changed = true;
                next.push({ ...effect, fromAlly: { ...ally, unconfirmed: true } });
            }
            continue;
        }
        const offer = (offersByUid[ally.uid] ?? []).find(o => o.key === ally.key);
        if (!offer) {
            changed = true;
            continue;
        }
        // Offerta riconfermata: rinnova la rete di sicurezza (la composizione rilanciata ogni turno non scade sulla scheda di chi riceve)
        const entry = getAllyBuffEntry(ally.key);
        const renewed = safetyRounds(entry, offer.rounds);
        const roundsChanged = renewed !== undefined && effect.roundsRemaining !== renewed;
        // Solo un effetto scalabile (ha un grado) con un'offerta che ne porta uno
        let newRank: number | undefined;
        if (entry && effect.rank !== undefined && typeof offer.rank === 'number') {
            const base = entry.source.type === 'library' ? getEffectById(entry.source.effectId)?.level : buildAllyRulesEffectDef(entry)?.level;
            if (base !== undefined) {
                const clamped = clampAllyRank(entry, base, offer.rank);
                if (clamped !== effect.rank) newRank = clamped;
            }
        }
        // B729/B730: la scelta del concedente (tratto del giorno, santificazione, quanti compagni aiutano) puo' cambiare: l'effetto la segue (le sole scelte che l'offerta porta e la voce prevede)
        let newChoices: Record<string, string> | undefined;
        if ((entry?.offerChoicesFrom || entry?.choices) && offer.choices) {
            const def = buildAllyRulesEffectDef(entry);
            const normalized = def ? normalizeEffectChoices(def, offer.choices) : undefined;
            if (normalized && JSON.stringify(normalized) !== JSON.stringify(effect.choices ?? {})) newChoices = normalized;
        }
        if (ally.unconfirmed || roundsChanged || newRank !== undefined || newChoices !== undefined) {
            changed = true;
            const { unconfirmed: _unconfirmed, ...confirmed } = ally;
            next.push({
                ...effect,
                fromAlly: confirmed,
                ...(renewed !== undefined ? { roundsRemaining: renewed } : {}),
                ...(newRank !== undefined ? { rank: newRank } : {}),
                ...(newChoices !== undefined ? { choices: newChoices } : {}),
            });
        } else next.push(effect);
    }
    return changed ? { ...character, activeEffects: next } : character;
}
