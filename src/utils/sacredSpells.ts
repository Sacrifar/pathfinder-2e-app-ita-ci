/**
 * Sacred Spells (Hallowed Necromancer, liv 4; Book of the Dead, «SACRED SPELLS FEAT 4»).
 * - Sette incantesimi entrano nella lista del personaggio, qualunque sia la tradizione: si preparano o si imparano come i propri (anche bacchette,
 *   pergamene e bastoni). «Sono di necromanzia per te» non ha effetti nel Remaster, che non ha scuole.
 * - Preparato: in 10 minuti si sostituisce un incantesimo preparato con uno sacro dello stesso rango. La scheda lascia già ripreparare uno slot
 *   non speso: chi prepara da un libro trova quindi i sacri tra i preparabili anche senza averli nel libro.
 * - Spontaneo con il privilegio degli incantesimi firma (di classe, non di dedica): due sacri entrano nel repertorio, di firma oltre a quelli
 *   scelti. Le scelte stanno nel talento (choiceMap `sacredSpell0/1`) e tutto è derivato in lettura: niente da ripulire salendo o scendendo di
 *   livello, cambiando scelta o togliendo il talento.
 * - Doppia Classe con una classe che prepara e una spontanea: il giocatore sceglie il beneficio (choiceMap `sacredBenefit`).
 */
import type { Character } from '../types/character';
import { getSpells } from '../data/pf2e-loader';
import { getSpellcasterConfig, isSpellcasterClass } from '../data/spellSlotProgression';
import { getEffectiveFeats } from './featSlotUsage';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';

const SACRED_SPELLS_FEAT = { slug: 'sacred-spells', id: 'bJbWM6zcOeDvCOiZ' };
const SACRED_SPELL_NAMES = ['Void Warp', 'Vitality Lash', 'Infuse Vitality', 'Magic Stone', 'Holy Cascade', 'Death Ward', 'Sunburst'] as const;
export const SACRED_PICK_KEYS = ['sacredSpell0', 'sacredSpell1'] as const;

export interface SacredSpell { id: string; rank: number }

let cachedSource: unknown = null;
let cachedList: SacredSpell[] = [];

/** I sette incantesimi con id e rango dei dati caricati */
function sacredList(): SacredSpell[] {
    const all = getSpells();
    if (cachedSource !== all) {
        cachedSource = all;
        cachedList = SACRED_SPELL_NAMES.flatMap(name => {
            const spell = all.find(s => s.name === name);
            return spell ? [{ id: spell.id, rank: spell.rank }] : [];
        });
    }
    return cachedList;
}

function sacredFeat(character: Character) {
    return getEffectiveFeats(character).find(f => f.featId === SACRED_SPELLS_FEAT.slug || f.featId === SACRED_SPELLS_FEAT.id);
}

export const hasSacredSpells = (character: Character): boolean => !!sacredFeat(character);

/** Gli id che il talento aggiunge alla lista del personaggio ([] senza talento) */
export function getSacredListSpellIds(character: Character): string[] {
    return hasSacredSpells(character) ? sacredList().map(s => s.id) : [];
}

export const isSacredListSpell = (character: Character, spellId: string): boolean => getSacredListSpellIds(character).includes(spellId);

export const SACRED_BENEFIT_KEY = 'sacredBenefit';
export type SacredBenefit = 'prepared' | 'signature';

/**
 * «Choose one of these two benefits»: con una classe sola decide il tipo di incantatore; con Doppia Classe (una prepara, l'altra è spontanea)
 * decide il giocatore. La parte preparata può venire da una dedica della classe che non lancia; gli incantesimi distintivi solo da una classe.
 * Nella vista della seconda classe i due id sono scambiati: il controllo è simmetrico.
 */
export function needsSacredBenefitChoice(character: Character): boolean {
    const { classId, secondaryClassId, variantRules } = character;
    if (!variantRules?.dualClass || !classId || !secondaryClassId || !hasSacredSpells(character)) return false;
    const types = [getSpellcasterConfig(classId)?.type, getSpellcasterConfig(secondaryClassId)?.type];
    return types.includes('spontaneous')
        && (types.includes('prepared') || (types.includes(undefined) && getDedicationSpellcastingList(character).some(d => d.type === 'prepared')));
}

export const getSacredBenefitChoice = (character: Character): string | undefined => sacredFeat(character)?.choiceMap?.[SACRED_BENEFIT_KEY];

/** Se c'è da scegliere, finché non si sceglie non vale nessuno dei due (la lista allargata vale sempre) */
const benefitAllowed = (character: Character, benefit: SacredBenefit): boolean =>
    !needsSacredBenefitChoice(character) || getSacredBenefitChoice(character) === benefit;

/** Primo beneficio: i sacri preparabili anche fuori dal libro */
export const getSacredPreparableIds = (character: Character): string[] =>
    benefitAllowed(character, 'prepared') ? getSacredListSpellIds(character) : [];

/**
 * Dual Class: la scheda vista dalla seconda classe (secondaryClassView: il blocco della seconda è costruito per `classId`) quando anche la
 * prima è spontanea. I due scelti stanno in un solo repertorio, quello della prima.
 */
const firstClassTakesBenefit = (character: Character): boolean =>
    !!character.variantRules?.dualClass && character.secondarySpellcasting?.builtForClassId === character.classId
    && getSpellcasterConfig(character.secondaryClassId ?? '')?.type === 'spontaneous';

/** Il secondo beneficio: blocco spontaneo di classe (la dedica non dà il privilegio degli incantesimi firma) */
export function hasSacredSignatureBenefit(character: Character): boolean {
    const sc = character.spellcasting;
    return !!sc && sc.spellcastingType === 'spontaneous' && !sc.archetypeCasting && !!character.classId && isSpellcasterClass(character.classId)
        && !firstClassTakesBenefit(character) && hasSacredSpells(character) && benefitAllowed(character, 'signature');
}

const maxSlotRank = (character: Character): number =>
    Math.max(0, ...Object.entries(character.spellcasting?.spellSlots ?? {}).filter(([, s]) => s && s.max > 0).map(([rank]) => Number(rank)));

/** Tra cosa scegliere: i sacri di un rango che il personaggio lancia (i trucchetti sempre) */
export function getSacredPickOptions(character: Character): SacredSpell[] {
    if (!hasSacredSignatureBenefit(character)) return [];
    const max = maxSlotRank(character);
    return sacredList().filter(s => s.rank <= max);
}

/** I due scelti che valgono ora (senza doppioni; una scelta di rango non ancora lanciabile resta salvata ma non conta) */
export function getSacredPicks(character: Character): SacredSpell[] {
    const options = getSacredPickOptions(character);
    if (options.length === 0) return [];
    const map = sacredFeat(character)?.choiceMap;
    const out: SacredSpell[] = [];
    for (const key of SACRED_PICK_KEYS) {
        const spell = options.find(s => s.id === map?.[key]);
        if (spell && !out.includes(spell)) out.push(spell);
    }
    return out;
}

export const isSacredPick = (character: Character, spellId: string): boolean => getSacredPicks(character).some(s => s.id === spellId);

/** Di firma: i sacri scelti con un rango (un trucchetto si innalza già da sé) */
export const isSacredSignature = (character: Character, spellId: string): boolean =>
    getSacredPicks(character).some(s => s.id === spellId && s.rank > 0);
