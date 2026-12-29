import { loadCreature, type CreatureIndexEntry } from '../../data/creatureIndex';
import { filterSummonCandidates, getSummonSpellRule, hideBeginnerBoxTwins, maxSummonLevel, type SummonElement } from '../../utils/summonRules';
import type { Character } from '../../types/character';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { addSummon, createSummonedPet, type SummonPet } from '../../utils/summonedCreatures';
import { consumeSummonSourceItem, getSummonItemSources, getSummonSpellSources, type SummonExtraSource } from '../../utils/summonSources';
import { getCustomItemInnateSpells } from '../../utils/customItems';
import { usesOnSheet } from '../../utils/innateRows';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { getStaffViews, type StaffRow } from '../../utils/staves';

export interface SummonPickChoice {
    entry: CreatureIndexEntry;
    slug: string;
    spellName: string;
    rank: number;
    /** Fonte non-incantesimo (oggetto, talento): durata, rango e consumo vengono da qui. Assente = incantesimo sostenuto di 1 minuto. */
    source?: SummonExtraSource;
}

/** Righe grigie al massimo mostrate nel selettore: le altre si riassumono in una sola riga «e altre N». */
export const MAX_LOCKED_SUMMON_ROWS = 12;

/** Summary line under the grey rows («…e altre N creature…»); with exactly one creature the singular key (`…One`) is used. */
export function lockedSummaryText(t: (key: string) => string, kind: 'more' | 'tooHigh', count: number): string {
    const base = kind === 'more' ? 'summonPicker.unavailableMore' : 'summonPicker.unavailableTooHigh';
    return t(count === 1 ? `${base}One` : base).replace('{count}', String(count));
}

export interface LockedSummonRow { entry: CreatureIndexEntry; needed: number }

/**
 * Creature dello stesso incantesimo che oggi non si possono evocare, con il rango minimo che servirebbe (motivo: «serve {spell} di rango N»).
 * Il filtro per nome (`matches`) si applica PRIMA del taglio: cercando si trovano anche le creature oltre la dodicesima riga.
 * `rows` = le prime `MAX_LOCKED_SUMMON_ROWS` che corrispondono (per nome mostrato), `hidden` = le altre che «servono un rango piu' alto»
 * (oltre il taglio o oltre i 2 ranghi sopra il massimo lanciabile, ma evocabili da un rango fino al 10),
 * `tooHigh` = creature con i tratti giusti ma di livello sopra il massimo del rango 10 (compreso il tetto `levelRankCap`): nessun rango le evoca.
 */
export function lockedSummonReasons(
    entries: readonly CreatureIndexEntry[],
    slug: string,
    available: readonly CreatureIndexEntry[],
    highestRank: number,
    elementOpts: { element?: SummonElement; requiredTraits?: readonly string[] },
    sortRows: (rows: readonly CreatureIndexEntry[]) => readonly CreatureIndexEntry[],
    matches: (entry: CreatureIndexEntry) => boolean = () => true,
): { rows: LockedSummonRow[]; hidden: number; tooHigh: number } {
    const rule = getSummonSpellRule(slug);
    if (!rule) return { rows: [], hidden: 0, tooHigh: 0 };
    const current = new Set(available.map(c => c.id));
    // Solo fino a 2 ranghi sopra il piu' alto che il personaggio puo' lanciare con questo incantesimo (non l'intera tabella)
    const ceiling = Math.min(10, highestRank + 2);
    const capped = (r: number) => (rule.levelRankCap ? Math.min(r, rule.levelRankCap) : r);
    const rows = hideBeginnerBoxTwins(filterSummonCandidates(entries, slug, ceiling, elementOpts)).filter(c => !current.has(c.id));
    const needed = (c: CreatureIndexEntry) => {
        let n = rule.minRank;
        while (n < ceiling && maxSummonLevel(capped(n)) < c.level) n++;
        return n;
    };
    const all = sortRows(rows.filter(matches)).map(entry => ({ entry, needed: needed(entry) }));
    // Evocabili da un rango piu' alto ancora (fino al 10), ma oltre le righe mostrate
    const rowIds = new Set(rows.map(r => r.id));
    const beyond = hideBeginnerBoxTwins(filterSummonCandidates(entries, slug, 10, elementOpts)).filter(c => !current.has(c.id) && !rowIds.has(c.id) && matches(c));
    // Nessun rango: stessi tratti ma livello sopra il massimo del rango 10 (livelli azzerati per far valere solo i tratti)
    const maxLevel = maxSummonLevel(capped(10));
    const tooHighPool = entries.filter(e => e.level > maxLevel && matches(e)).map(e => ({ ...e, level: -1 }));
    const tooHigh = hideBeginnerBoxTwins(filterSummonCandidates(tooHighPool, slug, 10, elementOpts)).length;
    return { rows: all.slice(0, MAX_LOCKED_SUMMON_ROWS), hidden: Math.max(0, all.length - MAX_LOCKED_SUMMON_ROWS) + beyond.length, tooHigh };
}

/**
 * Etichetta di «Evoca» (chiave i18n): mentre la creatura scelta si carica (`busy`) il pulsante e' spento e dice «Caricamento…»,
 * cosi' non sembra che il clic non abbia risposto.
 */
export function summonConfirmLabelKey(busy: boolean | undefined): 'summonPicker.loading' | 'summonPicker.confirm' {
    return busy ? 'summonPicker.loading' : 'summonPicker.confirm';
}

/** Carica la creatura scelta e ne fa il Pet `summon`. Rifiuta se la creatura non si carica. */
export async function loadSummonPetFromChoice(choice: SummonPickChoice): Promise<SummonPet> {
    const creature = await loadCreature(choice.entry.id);
    if (!creature) throw new Error('creature not found');
    const monster = foundryCreatureToGMMonster(creature, { id: `db:${choice.entry.id}` });
    // Un consumabile che lancia l'incantesimo a scelta libera dà la creatura dell'incantesimo (la fonte serve solo a consumarlo)
    const source = choice.source?.spell ? undefined : choice.source;
    return createSummonedPet(monster, {
        creatureId: choice.entry.id,
        sourceKind: source ? source.kind : 'spell',
        sourceId: choice.slug,
        sourceName: choice.spellName,
        castRank: choice.rank,
        ...(source ? { requiresSustain: source.requiresSustain, durationRounds: source.durationRounds } : {}),
    });
}

/** Evocazione aggiunta al personaggio, e consumato l'oggetto della fonte se serve (Viper Arrow). */
function applySummon(character: Character, pet: SummonPet, source?: SummonExtraSource): Character {
    const withPet = addSummon(character, pet);
    if (!source) return withPet;
    const paid = consumeSummonSourceItem(withPet, source);
    // L'oggetto da consumare (o la sua riga) non c'è più, usato o tolto nel frattempo: niente creatura
    if ((source.spend || source.consumes) && paid === withPet) throw new SummonItemGoneError();
    return paid;
}

class SummonItemGoneError extends Error {}

/** Che cosa dire se «Evoca» non va: l'oggetto non c'è più, oppure la creatura non si è caricata. */
export const summonConfirmFailure = (error: unknown): true | 'item-gone' => (error instanceof SummonItemGoneError ? 'item-gone' : true);

/** Nuovo personaggio con il Pet `summon` della scelta aggiunto; l'originale non viene modificato. Rifiuta se la creatura non si carica. */
export async function summonCharacterFromChoice(character: Character, choice: SummonPickChoice): Promise<Character> {
    return applySummon(character, await loadSummonPetFromChoice(choice), choice.source);
}

/** La riga da cui si è aperto il selettore c'è ancora sul personaggio dato. */
export type SummonRowCheck = (character: Character) => boolean;

/** Un bastone evoca da una riga che si lancia; a cariche finite resta («Lancia» prima, poi la creatura). */
export const isStaffRowSummonable = (row: Pick<StaffRow, 'status'>): boolean => row.status === 'ok' || row.status === 'no-charges';

export const staffRowStillThere = (castItemKey: string, spellId: string, rank: number): SummonRowCheck => character =>
    getStaffViews(character).some(view => view.castItemKey === castItemKey
        && view.rows.some(row => row.spellId === spellId && row.rank === rank && isStaffRowSummonable(row)));

/** Il pacchetto tiene la riga sulla scheda, le concessioni dirette sull'oggetto. */
export const customItemRowStillThere = (itemGrantKey: string): SummonRowCheck => character =>
    character.spellcasting?.innateSpells?.some(row => usesOnSheet(row) && row.itemGrantKey === itemGrantKey)
    || getCustomItemInnateSpells(character).some(row => row.itemGrantKey === itemGrantKey);

/** Le fonti-incantesimo che danno proprio quella scelta: incantesimo, rango, creatura. */
const spellGivers = (character: Character, { slug, rank, entry }: SummonPickChoice) => getSummonSpellSources(character).filter(source =>
    source.slug === slug && source.ranks.includes(rank)
    && (!source.element || entry.traits.includes(source.element))
    && (source.requiredTraits ?? []).every(trait => entry.traits.includes(trait)));

/** L'oggetto da cui si evoca non c'è più: tolto, spostato o non più utilizzabile mentre la creatura si caricava. */
function isItemSourceGone(atClick: Character, now: Character, choice: SummonPickChoice, rowStillThere?: SummonRowCheck): boolean {
    const { source } = choice;
    if (source) {
        // La stessa fonte, che offra ancora quella creatura (un sigillo spostato cambia animale); i talenti non sono oggetti
        return source.kind === 'item' && !getSummonItemSources({ ...now, feats: getEffectiveFeats(now) })
            .some(s => s.key === source.key && (!s.creatures || s.creatures.some(c => c.creatureId === choice.entry.id)));
    }
    if (rowStillThere) return !rowStillThere(now);
    // Tra gli «Incantesimi»: si blocca solo se al clic lo davano soltanto oggetti e ora non lo dà più nessuno
    const givers = spellGivers(atClick, choice);
    return givers.length > 0 && givers.every(s => s.origin === 'item' || s.fromItem) && spellGivers(now, choice).length === 0;
}

/**
 * Come `summonCharacterFromChoice`, ma il Pet va sul personaggio corrente al momento in cui il caricamento finisce
 * (`getCurrent`), non su quello letto prima dell'attesa: nel frattempo il personaggio puo' essere cambiato (PF, riposo, altre evocazioni).
 * Se l'oggetto della fonte nel frattempo è sparito, rifiuta. `rowStillThere` = selettore aperto da una riga, che è la sola fonte.
 */
export async function summonOntoCurrentCharacter(getCurrent: () => Character, choice: SummonPickChoice, rowStillThere?: SummonRowCheck): Promise<Character> {
    const atClick = getCurrent();
    const pet = await loadSummonPetFromChoice(choice);
    const now = getCurrent();
    if (isItemSourceGone(atClick, now, choice, rowStillThere)) throw new SummonItemGoneError();
    return applySummon(now, pet, choice.source);
}

/**
 * Conferma del selettore: se il selettore e' stato chiuso mentre la creatura si carica (`isOpen()` falso alla fine dell'attesa)
 * non si aggiunge nulla e `onUpdate` non viene chiamato. Ritorna `true` solo se l'evocazione e' stata aggiunta.
 */
export async function confirmSummonIfOpen(
    getCurrent: () => Character,
    choice: SummonPickChoice,
    isOpen: () => boolean,
    onUpdate: (character: Character) => void,
    rowStillThere?: SummonRowCheck,
): Promise<boolean> {
    const next = await summonOntoCurrentCharacter(getCurrent, choice, rowStillThere);
    if (!isOpen()) return false;
    onUpdate(next);
    return true;
}
