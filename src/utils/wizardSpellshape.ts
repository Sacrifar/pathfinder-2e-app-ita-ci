/**
 * Wizard spellshapes con resistenza: Elemental Defense e Energy Ablation.
 *
 * Il giocatore "arma" il plasmaggio prima di lanciare; quando preme Lancia su un incantesimo adatto la resistenza
 * viene calcolata dall'incantesimo effettivamente lanciato (rango e tratti) e aggiunta come resistenza manuale
 * (sopravvive al ricalcolo, si toglie con `endWizardSpellshape` o dal pannello Difese).
 * - Elemental Defense: incantesimo con tratto elementale (aria, terra, fuoco, metallo, acqua, legno) -> resistenza
 *   a quegli elementi pari a 2 x rango, fino all'inizio del tuo turno successivo.
 * - Energy Ablation: incantesimo che infligge danno energetico -> resistenza a un tipo di energia a scelta pari al
 *   rango, fino alla fine del tuo turno successivo (tipo iniziale = primo tratto energetico, cambiabile).
 * La durata non e tracciata (turni): il giocatore termina l'effetto a mano.
 */

import type { Character, Resistance } from '../types/character';
import { isWizardClass } from './wizardBond';
import { canSelectDailySpellshape } from './wizardArcaneThesis';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { getActiveFeats } from './featSlotUsage';
import { localizeSpellDamage } from './spellText';

export type WizardResistanceKind = 'elemental-defense' | 'energy-ablation';
/** Plasmaggi con effetto sul bersaglio/area: al lancio producono un promemoria (nessun modello di bersaglio al tavolo). */
export type WizardReminderKind = 'forcible-energy' | 'dizzying-spell' | 'secondary-detonation' | 'knockback-spell' | 'explosive-arrival';
export type WizardSpellshapeKind = WizardResistanceKind | WizardReminderKind;

/** Il promemoria dell'Arrivo Ostentato (Evocatore) usa lo stesso campo e lo stesso helper di quello dell'Arrivo Esplosivo, ma lo rende la barra Plasmaggio, non quella del Mago */
export const OSTENTATIOUS_REMINDER_KIND = 'ostentatious-arrival';
export interface WizardSpellshapeReminder { kind: WizardReminderKind | typeof OSTENTATIOUS_REMINDER_KIND; en: string; it: string; /** tipo di danno dell'esplosione (Arrivo Ostentato: lo mostra anche il chip) */ damageType?: string }

/** Dati dell'incantesimo lanciato usati per decidere se il plasmaggio si applica. */
export interface CastSpellInfo {
    /** the name of the spell (the generic spellshape bar binds its chip to the spell: spellshapeEffects.ts) */
    name?: string;
    traits?: string[];
    area?: string | null;
    duration?: string;
    damage?: string | null;
    save?: string | null;
}

export const WIZARD_SPELLSHAPE_FEAT_IDS: Record<WizardSpellshapeKind, string[]> = {
    'elemental-defense': ['elemental-defense', 'JWsX6ro1OTGDz4p3'],
    'energy-ablation': ['energy-ablation', 'iS4Vc2zv7vgL5mnX'],
    'forcible-energy': ['forcible-energy', 'UJafwv306v75Syy7'],
    'dizzying-spell': ['dizzying-spell', 'VVPPPT8kJRmeJ4sR'],
    'secondary-detonation': ['secondary-detonation-array', 'cFQKqLf6InMDzADv'],
    'knockback-spell': ['knockback-spell', 'ezFFYqOgmxzo8zKU'],
    'explosive-arrival': ['explosive-arrival', 'y9lH4EqTGTHvqbNr'],
};
const ALL_KINDS = Object.keys(WIZARD_SPELLSHAPE_FEAT_IDS) as WizardSpellshapeKind[];
const WEAKNESS_TYPES = ['acid', 'cold', 'electricity', 'fire', 'sonic'];
const IRRESISTIBLE_MAGIC_IDS = ['irresistible-magic', '52cygjzHfSD0YhEA'];
const ELEMENT_TRAITS = ['air', 'earth', 'fire', 'metal', 'water', 'wood'];
export const ENERGY_TYPES = ['acid', 'cold', 'electricity', 'fire', 'force', 'sonic', 'vitality', 'void'];
const ID_PREFIX = 'wizard:spellshape:';

export function hasWizardSpellshape(character: Character, kind: WizardSpellshapeKind): boolean {
    if (!isWizardClass(character)) return false;
    if (getActiveFeats(character).some(f => WIZARD_SPELLSHAPE_FEAT_IDS[kind].includes(f.featId) && (f.level ?? 0) <= (character.level || 1))) return true;
    // Experimental Spellshaping: the daily spellshape feat counts until the next daily preparations
    const daily = character.wizardDailySpellshape?.selectedFeatId;
    return !!daily && WIZARD_SPELLSHAPE_FEAT_IDS[kind].includes(daily) && canSelectDailySpellshape(character)
        && (getFeatById(daily)?.level ?? 99) <= Math.floor((character.level || 1) / 2);
}

export function getAvailableWizardSpellshapes(character: Character): WizardSpellshapeKind[] {
    return ALL_KINDS.filter(k => hasWizardSpellshape(character, k));
}

/** Irresistible Magic e' passivo: la barra mostra solo una riga fissa. */
export function hasIrresistibleMagic(character: Character): boolean {
    return isWizardClass(character)
        && getActiveFeats(character).some(f => IRRESISTIBLE_MAGIC_IDS.includes(f.featId) && (f.level ?? 0) <= (character.level || 1));
}

export function clearWizardSpellshapeReminder(character: Character): Character {
    if (!character.wizardSpellshapeReminder) return character;
    const { wizardSpellshapeReminder: _r, ...rest } = character;
    return rest as Character;
}

/**
 * Arms (or, with undefined, disarms) the spellshape of the next Cast a Spell. One spellshape at a time per character, across the bars: arming
 * this one disarms the generic bar's (`armedSpellshape`, spellshapeBar.ts; no import here: the generic module imports this one).
 */
export function armWizardSpellshape(character: Character, kind: WizardSpellshapeKind | undefined): Character {
    if (kind && !hasWizardSpellshape(character, kind)) return character;
    // The damage type pick (Ostentatious / Explosive Arrival) belongs to the spellshape armed before: it goes with it
    const { armedSpellshapeDamage: _damage, ...clean } = character;
    if (kind && clean.armedSpellshape) {
        const { armedSpellshape: _generic, ...rest } = clean;
        return { ...(rest as Character), wizardArmedSpellshape: kind };
    }
    return { ...(clean as Character), wizardArmedSpellshape: kind };
}

/** Explosive Arrival: damage types of the description (default fire); a choice of the moment made while armed, not a daily pick: it follows the summoned creature's traits */
export const EXPLOSIVE_ARRIVAL_DAMAGE_TYPES: readonly string[] = ['fire', 'acid', 'cold', 'electricity', 'sonic', 'spirit'];
export const getExplosiveArrivalType = (character: Character): string =>
    character.armedSpellshapeDamage && EXPLOSIVE_ARRIVAL_DAMAGE_TYPES.includes(character.armedSpellshapeDamage) ? character.armedSpellshapeDamage : 'fire';
/** Picks the type while Explosive Arrival is armed; otherwise (or an invalid type) nothing changes. Fire is the default: it clears the pick */
export function setExplosiveArrivalType(character: Character, type: string): Character {
    if (character.wizardArmedSpellshape !== 'explosive-arrival' || !EXPLOSIVE_ARRIVAL_DAMAGE_TYPES.includes(type)) return character;
    if (type === 'fire') {
        if (!character.armedSpellshapeDamage) return character;
        const { armedSpellshapeDamage: _d, ...rest } = character;
        return rest as Character;
    }
    return { ...character, armedSpellshapeDamage: type };
}

/** Active spellshape resistances (manual entries created on cast). */
export function getWizardSpellshapeResistances(character: Character): Resistance[] {
    return (character.resistances || []).filter(r => r.id.startsWith(ID_PREFIX));
}

export function endWizardSpellshape(character: Character): Character {
    const kept = (character.resistances || []).filter(r => !r.id.startsWith(ID_PREFIX));
    return kept.length === (character.resistances || []).length ? character : { ...character, resistances: kept };
}

/** Energy Ablation: pick the energy type of the active resistance. */
export function setEnergyAblationType(character: Character, type: string): Character {
    if (!ENERGY_TYPES.includes(type)) return character;
    return {
        ...character,
        resistances: (character.resistances || []).map(r => (r.id === `${ID_PREFIX}energy-ablation` ? { ...r, type } : r)),
    };
}

function sourceFor(kind: WizardResistanceKind) {
    return kind === 'elemental-defense'
        ? { kind: 'feat' as const, name: 'Elemental Defense', nameIt: 'Difesa Elementale' }
        : { kind: 'feat' as const, name: 'Energy Ablation', nameIt: 'Ablazione Energetica' };
}

/**
 * Called when a spell is cast. With an armed spellshape and a fitting spell it adds the resistance; the armed
 * state is always consumed (the feat applies to the very next Cast a Spell). `castRank` is the rank the spell is
 * cast at (cantrips and focus spells: their automatic heightened rank).
 */
export function applyWizardSpellshapeOnCast(character: Character, spell: CastSpellInfo, castRank: number): Character {
    const kind = character.wizardArmedSpellshape;
    if (!kind) return character;
    const arrivalType = getExplosiveArrivalType(character);
    const { wizardArmedSpellshape: _armed, armedSpellshapeDamage: _damage, ...rest } = character;
    const base = rest as Character;
    if (!hasWizardSpellshape(base, kind) || castRank < 1) return base;
    const traits = (spell.traits || []).map(t => t.toLowerCase());
    if (kind === 'elemental-defense' || kind === 'energy-ablation') {
        const others = (base.resistances || []).filter(r => !r.id.startsWith(`${ID_PREFIX}${kind}`));
        let added: Resistance[] = [];
        if (kind === 'elemental-defense') {
            added = ELEMENT_TRAITS.filter(e => traits.includes(e)).map(e => ({
                id: `${ID_PREFIX}${kind}:${e}`, type: e, value: castRank * 2, origin: 'manual' as const, source: sourceFor(kind),
            }));
        } else {
            const energy = ENERGY_TYPES.find(e => traits.includes(e));
            if (energy) added = [{ id: `${ID_PREFIX}${kind}`, type: energy, value: castRank, origin: 'manual' as const, source: sourceFor(kind) }];
        }
        if (!added.length) return base;
        return { ...base, resistances: [...others, ...added] };
    }
    const reminder = buildReminder(kind, spell, traits, castRank, arrivalType);
    return reminder ? { ...base, wizardSpellshapeReminder: reminder } : clearWizardSpellshapeReminder(base);
}

const damageTypesOf = (spell: CastSpellInfo, traits: string[]): string[] => {
    const words = (spell.damage || '').toLowerCase().split(/[^a-z]+/).filter(Boolean);
    const found = ENERGY_TYPES.filter(e => words.includes(e));
    return found.length ? found : ENERGY_TYPES.filter(e => traits.includes(e) && spell.damage);
};

/**
 * Dadi dell'esplosione presi dalla description del talento (testo pulito: «1d4 fire damage per spell rank», «1d4 damage per 2 levels»), mai scritti a mano.
 * `summon`: `count` dadi per rango dell'incantesimo; `manifest` (solo Arrivo Ostentato): `count` dadi ogni `perLevels` livelli. Senza corrispondenza restituisce undefined
 * (il promemoria lo dice a parole invece di inventare un valore; un test lega la regex ai dati).
 */
export function getArrivalDiceSpec(featSlug: string, source: 'summon' | 'manifest'): { count: number; faces: number; perLevels?: number } | undefined {
    const text = getFeats().find(f => f.id === featSlug)?.description ?? '';
    // The Manifest clause is the one that ends «…per 2 levels for Manifesting your Eidolon», anchored there (the first «, or» of the text is already in the opening sentence)
    const m = source === 'summon'
        ? /(\d+)d(\d+)[^.]*?\bper spell rank/i.exec(text)
        : /(\d+)d(\d+)(?:(?!\d+d\d+)[^.])*?\bper (\d+) levels?\s+for Manifesting/i.exec(text); // no other dice between the dice read and «per N levels»
    if (!m) return undefined;
    return { count: Number(m[1]), faces: Number(m[2]), ...(source === 'manifest' ? { perLevels: Number(m[3]) } : {}) };
}

/** I dadi totali: rango dell'incantesimo (summon) o livello del personaggio (Manifestare l'Eidolon, arrotondato per difetto) */
export function arrivalDiceText(featSlug: string, source: 'summon' | 'manifest', rankOrLevel: number): string | undefined {
    const spec = getArrivalDiceSpec(featSlug, source);
    if (!spec) return undefined;
    const n = source === 'summon' ? spec.count * rankOrLevel : spec.count * Math.floor(rankOrLevel / (spec.perLevels || 1));
    return `${Math.max(1, n)}d${spec.faces}`;
}

/** Il tipo di danno nella lingua della scheda: stessa fonte del select della barra (localizeSpellDamage, tabella dei tipi di spellText.ts) */
export const arrivalTypeLabel = (type: string, language: string): string => localizeSpellDamage(type, language);
const arrivalTypeIt = (type: string): string => arrivalTypeLabel(type, 'it');

/**
 * UN solo promemoria per i due Arrivi (Esplosivo del Mago, Ostentato dell'Evocatore). `rankOrLevel`: rango con cui si lancia (summon / incarnate) o livello del
 * personaggio (Manifestare l'Eidolon). Arrivo Esplosivo: solo summon, la creatura compresa. Arrivo Ostentato: «tranne te».
 */
export function buildArrivalReminder(featSlug: 'explosive-arrival' | 'ostentatious-arrival', source: 'summon' | 'manifest', type: string, rankOrLevel: number, instantManifestation = false): WizardSpellshapeReminder {
    const dice = arrivalDiceText(featSlug, source, rankOrLevel);
    const typeIt = arrivalTypeIt(type);
    if (featSlug === 'explosive-arrival') {
        return { kind: 'explosive-arrival',
            en: `Explosive Arrival: all creatures in a 10-foot emanation around the summoned creature take ${dice ?? 'the feat\'s dice'} ${type} damage.`,
            it: `Arrivo Esplosivo: tutte le creature in un'emanazione di 3 m attorno alla creatura evocata subiscono ${dice ?? 'i dadi del talento'} ${typeIt}.` };
    }
    // With the Summoner's Instant Manifestation (level 19; optional: the sheet cannot know whether the player uses it) Manifest is a 1-action activity: the feat only works with the 3-action one
    const instant = source === 'manifest' && instantManifestation;
    const what = source === 'manifest'
        ? { en: 'manifested', it: 'manifestata' }
        : { en: 'summoned', it: 'evocata' };
    return { kind: OSTENTATIOUS_REMINDER_KIND, damageType: type,
        en: `Ostentatious Arrival: all creatures in a 10-foot emanation around the ${what.en} creature, except you, take ${dice ?? 'the feat\'s dice'} ${type} damage.${instant ? ' Only if you Manifested with the 3-action activity (not with Instant Manifestation).' : ''}`,
        it: `Arrivo Ostentato: tutte le creature in un'emanazione di 3 m attorno alla creatura ${what.it}, tranne te, subiscono ${dice ?? 'i dadi del talento'} ${typeIt}.${instant ? ' Solo con Manifestare a 3 azioni (non con Manifestazione Istantanea).' : ''}` };
}

/** Toglie il promemoria dell'Arrivo Ostentato (non quello del Mago): nasce e muore col chip del plasmaggio */
export function dropOstentatiousReminder(character: Character): Character {
    if (!character.arrivalReminder) return character;
    const { arrivalReminder: _r, ...rest } = character;
    return rest as Character;
}

function buildReminder(kind: WizardReminderKind, spell: CastSpellInfo, traits: string[], rank: number, arrivalType = 'fire'): WizardSpellshapeReminder | null {
    const area = (spell.area || '').toLowerCase();
    const noDuration = !spell.duration || /^\s*$/.test(spell.duration);
    const save = (spell.save || '').toLowerCase();
    switch (kind) {
        case 'forcible-energy': {
            const types = damageTypesOf(spell, traits).filter(t => WEAKNESS_TYPES.includes(t));
            if (!types.length) return null;
            const list = types.join('/');
            return { kind,
                en: `Forcible Energy: one damaged target gains weakness 5 to ${list} (choose one type) until the end of your next turn (no effect on resistant or immune creatures).`,
                it: `Energia Forzata: un bersaglio danneggiato ottiene debolezza 5 a ${list} (scegli un tipo) fino alla fine del tuo prossimo turno (nessun effetto su creature resistenti o immuni).` };
        }
        case 'dizzying-spell':
            if (!save.includes('will') || area) return null;
            return { kind,
                en: 'Dizzying Spell: if the single target fails its Will save it is Stupefied 2 for 1 round (Stupefied 3 on a critical failure).',
                it: "Incantesimo Vertiginoso: se il bersaglio singolo fallisce il TS su Volontà è Stupefatto 2 per 1 round (Stupefatto 3 con fallimento critico)." };
        case 'secondary-detonation': {
            if (!spell.damage || !area || !noDuration) return null;
            const t = damageTypesOf(spell, traits);
            const type = t.length ? t.join('/') : 'force';
            return { kind,
                en: `Secondary Detonation Array: a 5-foot burst circle appears in the area; at the start of your next turn it detonates for ${rank}d6 ${type} damage (basic Reflex vs your spell DC).`,
                it: `Schiera di Detonazione Secondaria: nell'area compare un cerchio (esplosione 1,5 m); all'inizio del tuo prossimo turno detona infliggendo ${rank}d6 danni ${type} (Riflessi base contro la tua CD incantesimi).` };
        }
        case 'knockback-spell':
            if (!/(burst|cone|emanation|line)/.test(area) || !noDuration || !/(reflex|fortitude)/.test(save)) return null;
            return { kind,
                en: 'Knockback Spell: creatures that failed the save are pushed 5 feet (10 feet on a critical failure), away from you (cone/emanation/line) or from the burst center.',
                it: "Incantesimo Respingente: le creature che falliscono il TS sono spinte di 1,5 m (3 m con fallimento critico), lontano da te (cono/emanazione/linea) o dal centro dell'esplosione." };
        case 'explosive-arrival':
            if (!traits.includes('summon')) return null;
            return buildArrivalReminder('explosive-arrival', 'summon', arrivalType, rank);
    }
}
