/**
 * Barra «Plasmaggio» generica (lotto 1 di sf2-spellshape): i plasmaggi (spellshape) che nessuna barra di classe copriva.
 *
 * Un plasmaggio è un'azione che si compie PRIMA del Lancia e ne altera l'incantesimo (Player Core 2: «You must use a spellshape action directly
 * before Casting the Spell you want to alter»; con qualunque altra azione di mezzo il beneficio è sprecato). La scheda lo tratta come le barre del
 * Mago e del Druido: si ARMA (un solo plasmaggio alla volta per personaggio, anche tra le barre), al Lancia si CONSUMA e resta come chip con ✕ fino a
 * quando lo si chiude o il lancio successivo (con o senza un altro plasmaggio) lo toglie. È un promemoria al lancio, mai un effetto sempre attivo: i dati danno quasi
 * sempre solo un testo, e il testo è la descrizione del talento (in italiano, già tradotta).
 *
 * L'elenco è quello delle 41 righe «scelta al lancio (spellshape)» dell'audit toggle (situationalToggleCoverage.audit.test.ts) più Ostentatious Arrival (42; vedi OSTENTATIOUS_ARRIVAL: la sua riga
 * dell'audit esiste dal select del tipo di danno, prima lo copriva la scelta giornaliera): le righe dicono
 * «gestito altrove (src/utils/spellshapeBar.ts)»: un test lega le due liste. Restano fuori i plasmaggi con una barra o un promemoria di classe
 * (Mago: wizardSpellshape.ts; Druido: druidGaps.ts: test di non sovrapposizione sui loro elenchi; Chierico, Bardo, Oracolo… e le altre classi: le
 * righe «gestito altrove» dell'audit che puntano ai loro file, nessuna delle quali può essere tra le 42: stesso test).
 */

import type { Character } from '../types/character';
import { getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { isWizardClass } from './wizardBond';
import { canSelectDailySpellshape } from './wizardArcaneThesis';
import { applyWizardSpellshapeOnCast, buildArrivalReminder, dropOstentatiousReminder, type CastSpellInfo } from './wizardSpellshape';
import { hasInstantManifestation } from './summonerSimpleFeats';
import { armDruidSpellshape } from './druidGaps';
import { getSpellBySlug, spellNameSlug } from './spellSlug';

/** Slug dei talenti (`LoadedFeat.id`) dei 46 plasmaggi della barra (41 dell'audit + Ostentatious Arrival + i 4 del lotto H3): l'elenco sta nel modulo foglia spellshapeBarSlugs.ts */
export { SPELLSHAPE_BAR_SLUGS } from './spellshapeBarSlugs';
import { SPELLSHAPE_BAR_SLUGS } from './spellshapeBarSlugs';

/**
 * Frequenza dei plasmaggi della barra (lotto 3b): i 5 talenti con `system.frequency` nei dati («once per day» ×2, «once per hour» ×2, «once per 10 minutes»), che il
 * caricatore non porta nei `LoadedFeat`: tabella scritta a mano, legata ai dati da un test (tutti i 42 slug della barra, periodo compreso).
 * L'uso si conta al lancio che consuma il plasmaggio armato (`Character.spellshapeUses`), senza bloccare mai; il riposo lungo azzera tutti, il ripristino a mano
 * («Disponibile di nuovo») ne azzera uno: l'app non ha un orologio, quindi le ore e i 10 minuti non scadono da soli (come le attivazioni orarie degli oggetti,
 * che però il riposo lungo NON azzera: qui sì, un riposo di 8 ore supera sia un'ora sia 10 minuti).
 */
export type SpellshapeFrequency = 'day' | 'hour' | '10min';
export const SPELLSHAPE_FREQUENCY: Readonly<Record<string, SpellshapeFrequency>> = {
    'quickened-casting': 'day',
    'heraldic-proclamation': 'day',
    'seneschal-spell': 'hour',
    'spiritual-secret': 'hour',
    'grasping-spirits-spell': '10min',
};

export const getSpellshapeFrequency = (id: string): SpellshapeFrequency | undefined => SPELLSHAPE_FREQUENCY[id];

/** Quante volte il lancio ha consumato questo plasmaggio da quando gli usi sono stati azzerati */
export const getSpellshapeUses = (character: Character, id: string): number => character.spellshapeUses?.[id] ?? 0;

/** Il plasmaggio (con frequenza) è già stato usato: la scheda avvisa, non blocca */
export const isSpellshapeSpent = (character: Character, id: string): boolean => getSpellshapeUses(character, id) > 0;

/** «Disponibile di nuovo»: azzera l'uso di UN plasmaggio (a mano, o per annullare un errore); senza uso restituisce lo stesso oggetto; un record vuoto toglie il campo */
export function restoreSpellshapeUse(character: Character, id: string): Character {
    const uses = character.spellshapeUses;
    if (!uses || !(id in uses)) return character;
    const { [id]: _gone, ...rest } = uses;
    if (Object.keys(rest).length === 0) {
        const { spellshapeUses: _all, ...others } = character;
        return others as Character;
    }
    return { ...character, spellshapeUses: rest };
}

/**
 * Riposo lungo: tutti gli usi tornano (giornalieri, a ore e a 10 minuti) e il chip dell'ultimo lancio (con il suo legame all'incantesimo) si toglie: non è più «l'ultimo lancio».
 * Il plasmaggio ARMATO resta. Senza usi e senza chip restituisce lo stesso oggetto.
 */
export function resetSpellshapeUsesOnRest(character: Character): Character {
    if (!character.spellshapeUses && !character.castSpellshape && !character.castSpellshapeSpell && !character.arrivalReminder) return character;
    const { spellshapeUses: _all, castSpellshape: _c, castSpellshapeSpell: _s, ...others } = character;
    return dropOstentatiousReminder(others as Character);
}

export interface BarSpellshape {
    /** slug del talento */
    id: string;
    name: string;
    nameIt: string;
    /** descrizione del talento (testo semplice), nelle due lingue */
    description: string;
    descriptionIt: string;
}

let featBySlug: Map<string, LoadedFeat> | undefined;
function barFeats(): Map<string, LoadedFeat> {
    if (!featBySlug) {
        const wanted = new Set(SPELLSHAPE_BAR_SLUGS);
        featBySlug = new Map(getFeats().filter(f => wanted.has(f.id)).map(f => [f.id, f]));
    }
    return featBySlug;
}

const toBarSpellshape = (f: LoadedFeat): BarSpellshape => ({
    id: f.id, name: f.name, nameIt: f.nameIt || f.name, description: f.description, descriptionIt: f.descriptionIt || f.description,
});

/**
 * I plasmaggi che il personaggio ha: i talenti ATTIVI presi a un livello fino al suo (invariante del builder: un talento sopra il livello resta
 * nell'elenco ma non compare, e torna salendo), riconosciuti per `_id` Foundry o per slug; più il plasmaggio del giorno del Mago con
 * Experimental Spellshaping (stesse regole di `hasWizardSpellshape`).
 */
export function getAvailableBarSpellshapes(character: Character): BarSpellshape[] {
    const owned = new Set(getEffectiveFeats(character).map(f => f.featId));
    const daily = character.wizardDailySpellshape?.selectedFeatId;
    const dailyOk = !!daily && isWizardClass(character) && canSelectDailySpellshape(character);
    const out: BarSpellshape[] = [];
    for (const slug of SPELLSHAPE_BAR_SLUGS) {
        const feat = barFeats().get(slug);
        if (!feat) continue;
        const has = owned.has(feat.id) || (!!feat.rawId && owned.has(feat.rawId));
        const isDaily = dailyOk && (daily === feat.id || daily === feat.rawId) && (Number(feat.level) || 1) <= Math.floor((character.level || 1) / 2);
        if (has || isDaily) out.push(toBarSpellshape(feat));
    }
    return out;
}

/** Il plasmaggio armato, se il personaggio lo ha ancora */
export function getArmedBarSpellshape(character: Character): BarSpellshape | undefined {
    const id = character.armedSpellshape;
    return id ? getAvailableBarSpellshapes(character).find(s => s.id === id) : undefined;
}

/** Il plasmaggio dell'ultimo lancio (il chip), anche se nel frattempo il personaggio ha perso il talento */
export function getCastSpellshape(character: Character): BarSpellshape | undefined {
    const feat = character.castSpellshape ? barFeats().get(character.castSpellshape) : undefined;
    return feat ? toBarSpellshape(feat) : undefined;
}

/**
 * Arma (o, con `undefined` o lo stesso id, disarma) il plasmaggio del prossimo incantesimo. Uno alla volta per personaggio anche tra le barre:
 * armare qui disarma quello del Mago e quello del Druido (con i bonus opzionali di Current Spell). Un id che il personaggio non ha non cambia nulla.
 */
export function armBarSpellshape(character: Character, id: string | undefined): Character {
    if (!id || id === character.armedSpellshape) {
        if (!character.armedSpellshape) return character;
        const { armedSpellshape: _a, armedSpellshapeDamage: _d, ...rest } = character;
        return rest as Character;
    }
    if (!getAvailableBarSpellshapes(character).some(s => s.id === id)) return character;
    let next: Character = character;
    if (next.armedSpellshapeDamage) { const { armedSpellshapeDamage: _d, ...rest } = next; next = rest as Character; }
    if (next.wizardArmedSpellshape) { const { wizardArmedSpellshape: _w, ...rest } = next; next = rest as Character; }
    if (next.druidArmedSpellshape) next = armDruidSpellshape(next, undefined);
    return { ...next, armedSpellshape: id };
}

/**
 * Il Lancia consuma il plasmaggio armato: lo toglie e lo lascia come chip. Il chip è «l'ultimo lancio»: un Lancia SENZA plasmaggio armato lo toglie
 * (diventerebbe falso), e il lancio che ne consuma un altro lo sostituisce. Senza nulla di armato e senza chip restituisce lo STESSO oggetto (i punti
 * di lancio aggiornano il personaggio solo se è cambiato qualcosa). Un plasmaggio armato di cui il talento non c'è più si scarta senza chip.
 */
/** Da quale riga è stato lanciato l'incantesimo: classe (slot, repertorio, trucchetto), innato, oggetto. Il chip si lega a nome + origine (lotto 4): le altre righe non cambiano. */
export type SpellshapeOrigin = 'class' | 'innate' | 'item' | 'archetype';

/** La chiave del chip: slug del nome dell'incantesimo @ origine ("fireball@class") */
export const spellshapeBindingKey = (spellName: string, origin: SpellshapeOrigin): string => `${spellNameSlug(spellName)}@${origin}`;

export function consumeArmedSpellshape(character: Character, spell?: { name?: string }, origin: SpellshapeOrigin = 'class', castRank?: number): Character {
    // The Ostentatious Arrival reminder lives and dies with the chip: each branch below that drops or replaces the chip drops it too.
    // `castRank`: the rank the spell is cast at (the dice of the explosion); without it the spell's own rank (a direct cast from an item / innate row passes it)
    const id = character.armedSpellshape;
    // Ostentatious Arrival: «if the next action you take is…» a 3-action summon / incarnate spell (here) or Manifest Eidolon (consumeArmedOnManifest). A Cast of
    // another KNOWN spell is that next action: the benefit is lost, so it is disarmed with no chip (and the pick of the damage type goes). A Cast with no known spell
    // (an item, a restricted slot) says nothing about the action: it stays armed. The chip of an earlier cast, now false, goes as for a cast with nothing armed.
    if (id === OSTENTATIOUS_ARRIVAL && spell?.name && !isArrivalSpell(spell.name)) {
        const { armedSpellshape: _a, armedSpellshapeDamage: _d, castSpellshape: _c, castSpellshapeSpell: _s, ...lost } = character;
        return dropOstentatiousReminder(lost as Character);
    }
    const waits = id === OSTENTATIOUS_ARRIVAL && !spell?.name;
    if (!id || waits) {
        if (!character.castSpellshape) return character;
        const { castSpellshape: _c, castSpellshapeSpell: _s, ...rest } = character;
        return dropOstentatiousReminder(rest as Character);
    }
    const { armedSpellshape: _a, armedSpellshapeDamage: _d, castSpellshape: _c, castSpellshapeSpell: _s, ...rest } = character;
    const still = getAvailableBarSpellshapes(character).some(s => s.id === id);
    if (!still) return dropOstentatiousReminder(rest as Character);
    // Ostentatious Arrival consumed by its summon / incarnate spell: the reminder carries the dice (from the description of the feat) and the type picked on the bar
    // (the isArrivalSpell check above makes `spell` a known spell here: its own rank is the fallback when the caller passes none). Its own field (`arrivalReminder`):
    // it never overwrites the wizard's reminder (one reminder per bar)
    const arrival = id === OSTENTATIOUS_ARRIVAL && spell?.name
        ? buildArrivalReminder('ostentatious-arrival', 'summon', getArrivalDamageType(character), castRank ?? getSpellBySlug(spell.name)!.rank)
        : undefined;
    const base = dropOstentatiousReminder(rest as Character);
    const withArrival = arrival ? { ...base, arrivalReminder: arrival } : base;
    // Consecrate Spell: «you can expend a Focus Point»: the Cast that consumes it spends one (never below zero, never blocking: the player can have none and still cast)
    const withReminder = id === CONSECRATE_SPELL ? spendFocusPoint(withArrival as Character) : withArrival;
    // A spellshape with a frequency is counted as used by the Cast that consumes it (never blocking: a second one counts again)
    const used = SPELLSHAPE_FREQUENCY[id] ? { spellshapeUses: { ...(character.spellshapeUses ?? {}), [id]: getSpellshapeUses(character, id) + 1 } } : {};
    // The chip is bound to the spell of the Cast (lot 4: its traits, area and damage type show on that spell); a Cast with no known spell leaves the chip unbound
    const bound = spell?.name ? { castSpellshapeSpell: spellshapeBindingKey(spell.name, origin) } : {};
    return { ...withReminder, ...used, castSpellshape: id, ...bound };
}

/**
 * Consecrate Spell (Chierico, Oracolo, Stregone, 10°; lotto H3): costa 1 Punto Focalizzazione al Lancia e dà un danno extra spirituale o vitale pari al rango degli incantesimi
 * focus (la spunta sul tiro: spellFlatDamage.ts). Il tipo è la scelta del talento nel pannello situazionale (`consecrateSpellDamage`, featDailyPicks): un solo posto.
 */
export const CONSECRATE_SPELL = 'consecrate-spell';

/** Un Punto Focalizzazione in meno (mai sotto zero); senza riserva o con la riserva a 0 lo stesso personaggio */
function spendFocusPoint(character: Character): Character {
    const pool = character.spellcasting?.focusPool;
    if (!pool || pool.current < 1) return character;
    return { ...character, spellcasting: { ...character.spellcasting!, focusPool: { ...pool, current: pool.current - 1 } } };
}

/** Slug del talento Ostentatious Arrival (Evocatore): vale per il prossimo Manifestare l'Eidolon a 3 azioni o per un incantesimo summon / incarnate a 3 azioni */
export const OSTENTATIOUS_ARRIVAL = 'ostentatious-arrival';

/**
 * Tipi del danno dell'esplosione (descrizione del talento): il tipo segue i tratti della creatura (acido, freddo, elettricità, fuoco, sonoro; contundente per l'acqua);
 * è una scelta del momento, non giornaliera: si fa mentre il plasmaggio è armato. Senza scelta vale fuoco.
 */
export const ARRIVAL_DAMAGE_TYPES: readonly string[] = ['fire', 'acid', 'cold', 'electricity', 'sonic', 'bludgeoning'];
export const DEFAULT_ARRIVAL_DAMAGE = 'fire';

/** Il tipo scelto per l'esplosione armata (fuoco se non scelto) */
export const getArrivalDamageType = (character: Character): string =>
    character.armedSpellshapeDamage && ARRIVAL_DAMAGE_TYPES.includes(character.armedSpellshapeDamage) ? character.armedSpellshapeDamage : DEFAULT_ARRIVAL_DAMAGE;

/** Sceglie il tipo di danno dell'esplosione mentre Ostentatious Arrival è armato; altrimenti (o un tipo non valido) non cambia nulla */
export function setArrivalDamageType(character: Character, type: string): Character {
    if (character.armedSpellshape !== OSTENTATIOUS_ARRIVAL || !ARRIVAL_DAMAGE_TYPES.includes(type)) return character;
    if (type === DEFAULT_ARRIVAL_DAMAGE) {
        if (!character.armedSpellshapeDamage) return character;
        const { armedSpellshapeDamage: _d, ...rest } = character;
        return rest as Character;
    }
    return { ...character, armedSpellshapeDamage: type };
}

/** L'incantesimo è un summon / incarnate a 3 azioni (le uniche azioni dopo cui Ostentatious Arrival fa effetto); un incantesimo ignoto o non trovato non lo è */
export function isArrivalSpell(spellName: string | undefined): boolean {
    const spell = getSpellBySlug(spellName);
    if (!spell) return false;
    const traits = spell.traits.map(t => t.toLowerCase());
    return (traits.includes('summon') || traits.includes('incarnate')) && String(spell.castTime).trim() === '3';
}

/**
 * Manifestare l'Eidolon consuma Ostentatious Arrival armato, col chip. Dal 19° livello Instant Manifestation (facoltativa: l'app non sa se il giocatore la usa) lo rende un'azione
 * sola, ma il plasmaggio non resta mai armato: si consuma comunque. Senza il plasmaggio armato restituisce lo STESSO oggetto.
 */
export function consumeArmedOnManifest(character: Character): Character {
    if (character.armedSpellshape !== OSTENTATIOUS_ARRIVAL) return character;
    const { armedSpellshape: _a, armedSpellshapeDamage: _d, castSpellshape: _c, castSpellshapeSpell: _s, ...rest } = character;
    const base = dropOstentatiousReminder(rest as Character);
    if (!getAvailableBarSpellshapes(character).some(s => s.id === OSTENTATIOUS_ARRIVAL)) return base;
    // 3-action Manifest Eidolon: the dice are one per `perLevels` levels of the character (description of the feat)
    return { ...base, castSpellshape: OSTENTATIOUS_ARRIVAL, arrivalReminder: buildArrivalReminder('ostentatious-arrival', 'manifest', getArrivalDamageType(character), character.level || 1, hasInstantManifestation(character)) };
}

/**
 * Togliere la spunta «Eidolon manifested» (PetsPanel) ritira chip e promemoria lasciati da Manifestare: si riconoscono perché il chip di Manifestare non è legato a
 * nessun incantesimo (`castSpellshapeSpell` assente), quello di un summon sì. Altrimenti restituisce lo STESSO oggetto.
 */
export function clearArrivalOnUnmanifest(character: Character): Character {
    if (character.castSpellshape !== OSTENTATIOUS_ARRIVAL || character.castSpellshapeSpell || !character.arrivalReminder) return character;
    return clearCastSpellshape(character);
}

/** Il ✕ del chip (e il suo legame con l'incantesimo, e il promemoria dell'Arrivo Ostentato che nasce col chip) */
export function clearCastSpellshape(character: Character): Character {
    if (!character.castSpellshape) return character;
    const { castSpellshape: _c, castSpellshapeSpell: _s, ...rest } = character;
    return dropOstentatiousReminder(rest as Character);
}

/**
 * UN solo punto per ogni lancio del pannello: il plasmaggio del Mago fa il suo effetto sull'incantesimo lanciato (resistenza o promemoria) e quello
 * della barra generica si consuma. `spell` assente (un lancio senza incantesimo noto, p. es. il consumo di un oggetto): solo il consumo.
 */
export function applySpellshapesOnCast(character: Character, spell: CastSpellInfo | undefined, castRank: number, origin: SpellshapeOrigin = 'class'): Character {
    const afterWizard = spell && character.wizardArmedSpellshape ? applyWizardSpellshapeOnCast(character, spell, castRank) : character;
    return consumeArmedSpellshape(afterWizard, spell, origin, castRank);
}
