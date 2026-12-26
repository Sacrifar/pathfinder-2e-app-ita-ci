/**
 * Soffio del Draghetto (Dragonet Breath, talento di ascendenza 1) e Inspira, Espira! (Inhale, Exhale!, talento 5).
 * Regole (Lost Omens 21 Draconic Codex, «Dragonet Breath»): «the DC is your class DC or spell DC, whichever is higher»; «After you use
 * Dragonet Breath, you can't use it again for 1d4 rounds»; danno «At 3rd level and every 2 levels thereafter, the damage increases by 1d4»
 * (formula Foundry `(ceil(@actor.level/2))d4`). La scheda dà dado, CD e forma e traccia la sola spunta di Inspira, Espira!: tiro salvezza,
 * bersagli e tempo di ricarica (promemoria, nessuno stato) si giocano al tavolo (stesso schema del Soffio dell'Ira del Barbaro).
 */
import type { Character } from '../types/character';
import { getHeritageById } from '../data/pf2e-loader';
import { getInvalidAncestryFeats, recalculateCharacter } from './characterRecalculator';
import { getHigherClassOrSpellDC } from './classOrSpellDc';
import { getEffectiveFeats } from './featSlotUsage';
import { isToggleOn, setSituationToggle } from './situationalToggles';

export type DragonetHeritage = 'fey-dragonet' | 'homing-drake' | 'house-drake' | 'pearl-dragonet' | 'tidepool-dragonet';

/** Spunta di personaggio di Inspira, Espira!: l'azione che si prepara prima del Soffio, una volta. */
export const INHALE_EXHALE_TOGGLE = 'self:effect:inhale-exhale';
/** Dopo l'uso il Soffio non si riusa per 1d4 round. */
export const DRAGONET_BREATH_RECHARGE = '1d4';

/** Flag della ChoiceSet del talento (`actorFlag`): l'eredità scelta quando quella del personaggio non è da draghetto. */
const HERITAGE_CHOICE_FLAG = 'dragonetHeritage';
const BREATH_IDS =['dragonet-breath', 'RaqjaXp2miOq4Bis'];
const INHALE_IDS = ['inhale,-exhale!', 'FrHsGqUvq6GrugC4']; // slug from the name «Inhale, Exhale!» (featSlugConstants audit)
/** Id Foundry delle cinque eredità (le salvataggi possono avere lo slug o l'`_id`). */
const HERITAGE_BY_ID: Record<string, DragonetHeritage> = {
    Y1cG8cw4qoHR145y: 'fey-dragonet', EG0zqAipDIMGBAKz: 'homing-drake', '8oqAuez98yqAgteo': 'house-drake',
    Rz0hZM6CFvX5LnXg: 'pearl-dragonet', Qr1foFh24dkTqe1s: 'tidepool-dragonet',
};
const SLUGS = new Set<string>(Object.values(HERITAGE_BY_ID));

export interface DragonetBreath {
    heritage: DragonetHeritage;
    /** Dadi e tipo del danno (assente per Fey e Pearl, che non fanno danno) */
    damage?: { dice: string; type: 'acid' | 'mental' | 'fire' };
    save: { stat: 'fortitude' | 'reflex' | 'will'; /** tiro salvezza base (danno dimezzato / doppio) */ basic: boolean };
    /** CD: la più alta tra CD di classe e CD degli incantesimi */
    dc: number;
    shape: 'cone' | 'line';
    lengthFt: number;
    /** Tidepool sott'acqua: il danno resta fuoco, il Soffio prende il tratto acqua e diventa un cono */
    underwater?: { shape: 'cone'; lengthFt: number; trait: 'water' };
    /** Effetto senza danno (Fey: Sbigottito 1 per 1 round; Pearl: fortuna o sfortuna) */
    effect?: 'fey' | 'pearl';
    /** House Drake: «it counts as silver for the purpose of weaknesses» */
    countsAsSilver?: boolean;
    /** Inspira, Espira! è accesa: +5 ft e +1 dado già nei numeri sopra */
    inhaled: boolean;
}

interface Base {
    type?: 'acid' | 'mental' | 'fire';
    stat: 'fortitude' | 'reflex' | 'will';
    basic: boolean;
    shape: 'cone' | 'line';
    lengthFt: number;
    underwater?: { shape: 'cone'; lengthFt: number; trait: 'water' };
    effect?: 'fey' | 'pearl';
    countsAsSilver?: boolean;
}
/** Draconic Codex, Dragonet Breath: House Drake «basic Will save» (il dato Foundry non marca `basic`: vale il libro). */
const BASE: Record<DragonetHeritage, Base> = {
    'fey-dragonet': { stat: 'fortitude', basic: false, shape: 'cone', lengthFt: 15, effect: 'fey' },
    'homing-drake': { type: 'acid', stat: 'reflex', basic: true, shape: 'line', lengthFt: 30 },
    'house-drake': { type: 'mental', stat: 'will', basic: true, shape: 'cone', lengthFt: 15, countsAsSilver: true },
    'pearl-dragonet': { stat: 'will', basic: false, shape: 'cone', lengthFt: 15, effect: 'pearl' },
    'tidepool-dragonet': { type: 'fire', stat: 'reflex', basic: true, shape: 'line', lengthFt: 15, underwater: { shape: 'cone', lengthFt: 20, trait: 'water' } },
};

/** Le voci del talento che contano ora: sotto il livello, non di un'ascendenza sbagliata (un draghetto che passa a Umano non ha più il Soffio), attive. */
function activeEntries(character: Character, ids: string[]) {
    const invalid = new Set<unknown>(getInvalidAncestryFeats(character));
    return getEffectiveFeats(character).filter(f => ids.includes(f.featId) && !invalid.has(f));
}

export const hasDragonetBreath = (character: Character): boolean => activeEntries(character, BREATH_IDS).length > 0;
export const hasInhaleExhale = (character: Character): boolean => activeEntries(character, INHALE_IDS).length > 0;

/** Slug o `_id` di un'eredità da draghetto → la sua forma, se è una delle cinque. */
function asDragonetHeritage(value: string | undefined): DragonetHeritage | undefined {
    if (!value) return undefined;
    if (HERITAGE_BY_ID[value]) return HERITAGE_BY_ID[value];
    const slug = (getHeritageById(value)?.name ?? value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return SLUGS.has(slug) ? (slug as DragonetHeritage) : undefined;
}

/**
 * L'eredità da draghetto del personaggio. Vale prima `heritageId`, se è una delle cinque eredità (impostano la roll option
 * `dragonet-heritage`, e la ChoiceSet del talento ha `nor: [dragonet-heritage, …]`: non viene nemmeno chiesta); solo in alternativa la
 * scelta del talento stesso (`dragonetHeritage`, salvata in `choiceMap`: serve a chi ha un'eredità versatile; Ascended Dragonet Heritage
 * legge la stessa scelta).
 */
export function getDragonetHeritage(character: Character): DragonetHeritage | undefined {
    const own = asDragonetHeritage(character.heritageId || undefined);
    if (own) return own;
    return activeEntries(character, BREATH_IDS).map(f => asDragonetHeritage(f.choiceMap?.[HERITAGE_CHOICE_FLAG])).find(Boolean);
}

/** CD del Soffio: «your class DC or spell DC, whichever is higher» (classOrSpellDc.ts). */
export const getDragonetBreathDC = (character: Character): number => getHigherClassOrSpellDC(character);

/** Il Soffio del personaggio, o null senza il talento o senza un'eredità da draghetto. */
export function getDragonetBreath(character: Character): DragonetBreath | null {
    const heritage = getDragonetHeritage(character);
    if (!heritage || !hasDragonetBreath(character)) return null;
    const base = BASE[heritage];
    const inhaled = hasInhaleExhale(character) && isToggleOn(character, INHALE_EXHALE_TOGGLE);
    // «At 3rd level and every 2 levels thereafter, the damage increases by 1d4»: ceil(livello/2) dadi; Inspira, Espira!: un dado in più
    const dice = Math.ceil(Math.max(1, character.level || 1) / 2) + (inhaled ? 1 : 0);
    const extraFt = inhaled ? 5 : 0;
    return {
        heritage,
        ...(base.type ? { damage: { dice: `${dice}d4`, type: base.type } } : {}),
        save: { stat: base.stat, basic: base.basic },
        dc: getDragonetBreathDC(character),
        shape: base.shape,
        lengthFt: base.lengthFt + extraFt,
        ...(base.underwater ? { underwater: { ...base.underwater, lengthFt: base.underwater.lengthFt + extraFt } } : {}),
        ...(base.effect ? { effect: base.effect } : {}),
        ...(base.countsAsSilver ? { countsAsSilver: true } : {}),
        inhaled,
    };
}

/**
 * Inspira, Espira! è un'azione che si prepara prima del Soffio e vale per quel Soffio, qualunque sia il numero di bersagli: si spegne a Soffio finito (tasto «Soffio usato» della carta), non ai singoli tiri di danno.
 * Null se non c'è nulla da spendere (spenta o senza il talento).
 */
export function spendInhaleExhale(character: Character): Character | null {
    if (!hasInhaleExhale(character) || !isToggleOn(character, INHALE_EXHALE_TOGGLE)) return null;
    return recalculateCharacter(setSituationToggle(character, INHALE_EXHALE_TOGGLE, false));
}
