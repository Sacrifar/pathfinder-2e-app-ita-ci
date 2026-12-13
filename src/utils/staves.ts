/**
 * Bastoni magici (GM Core, «Staves», pag. 278): gli incantesimi nella lista del bastone, le cariche, la preparazione giornaliera e il lancio.
 *
 * Regole implementate (frasi del manuale, `docs/report/fix-bastoni.md`):
 * - «A staff gains charges when someone prepares it for the day»; preparando «that staff gains a number of charges equal to the rank of your highest spell slot».
 *   Un solo bastone preparato al giorno; «If the charges aren't used within 24 hours, they're lost» (qui: il riposo, che è la preparazione giornaliera, le azzera).
 * - «You can Cast a Spell from a staff only if you have that spell on your spell list, are able to cast spells of the appropriate rank or higher, and expend a number of
 *   charges from the staff equal to the spell's rank»; «Use your spell attack modifier and spell DC».
 * - «You can cast a cantrip from a staff without expending any charges, heightened to the same rank as cantrips you cast.»
 * - Incantatori preparati: alla preparazione «they can expend a spell slot to add a number of charges equal to the rank of the spell» (uno solo al giorno).
 * - Incantatori spontanei: «expend 1 charge from the staff and one of their spell slots to cast a spell from the staff of the same rank (or lower) as the expended spell slot».
 *
 * Lo stato salvato è solo `EquippedItem.staff` (preparato, cariche spese, cariche dello slot speso e lo slot, per annullare): il massimo delle cariche si
 * deriva ogni volta dal rango del più alto slot (mai salvato, checklist 7). Come per le bacchette (H8) la scheda non blocca sull'impugnatura.
 * La lista e gli slot sono quelli del blocco di incantesimi principale: un incantesimo presente solo nella lista di una dedica non si lancia (riga disabilitata, motivo scritto).
 */
import type { Character, EquippedItem } from '../types/character';
import { getWeapons, getGear, getSpells, type LoadedGear, type LoadedSpell, type LoadedWeapon } from '../data/pf2e-loader';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { fixKnownStaffList } from '../data/errataSystem';
import { getSpellBySlug } from './spellSlug';
import { itemKey } from './equipmentInstance';
import { isSacredListSpell } from './sacredSpells';
import { activeEquipment } from './grantedItemsActive';
import { isPreparedCaster, castPreparedSlot, restorePreparedSlot } from './preparedSlots';
import { getTrickCheck, hasTrickMagicItem, recordItemTrickOutcome, endTrickTurn, trickTurnActive, clearTrickReady, type TrickCheck, type TrickOutcome } from './trickMagicItem';

// ── Elenco degli incantesimi di un bastone (dalla description Foundry) ───────────────────────────────────────────────────────

export interface StaffSpellRef {
    /** Nome come scritto nel `@UUID` (spesso il nome vecchio) */
    name: string;
    /** Etichetta `{...}` del `@UUID` (spesso il nome remaster) */
    label?: string;
    /** Nota in parentesi dopo l'incantesimo («snakes only») */
    qualifier?: string;
}

export interface StaffListGroup { rank: number; spells: StaffSpellRef[] }

const HEADER_RE = /<strong>\s*(Cantrips?|(\d{1,2})(?:st|nd|rd|th))\s*<\/strong>/gi;
const STOP_RE = /<\/li>|<\/p>|<hr|<strong>\s*(?:Cantrips?|\d+(?:st|nd|rd|th))\s*<\/strong>/i;
const UUID_RE = /@UUID\[Compendium\.pf2e\.([^.\]]+)\.Item\.([^\]]+)\](?:\{([^}]*)\})?(?:\s*\(([^)]*)\))?/g;

/** Testo semplice di una nota: i `@UUID` annidati diventano il loro nome */
const plain = (text: string) => text.replace(/@UUID\[[^\]]*?\.([^.\]]+)\](?:\{([^}]*)\})?/g, (_m, name: string, label?: string) => label ?? name).replace(/<[^>]+>/g, '').trim();

/**
 * Elenco di un bastone: le righe `<strong>Cantrip|1st…10th</strong> @UUID[…], @UUID[…]` della description (in `<li>` o in `<p>`, con o senza virgole),
 * un gruppo per rango (0 = trucchetti). Un `@UUID` non di incantesimo (un'abilità del famiglio) si salta; senza `@UUID` valgono i nomi in `<em>`.
 */
export function parseStaffList(raw: string): StaffListGroup[] {
    const groups = new Map<number, StaffSpellRef[]>();
    const heads = [...raw.matchAll(HEADER_RE)];
    for (const h of heads) {
        const rank = /^cantrip/i.test(h[1]) ? 0 : parseInt(h[2], 10);
        const rest = raw.slice((h.index ?? 0) + h[0].length);
        const stop = rest.search(STOP_RE);
        const seg = stop < 0 ? rest : rest.slice(0, stop);
        const refs: StaffSpellRef[] = [];
        for (const u of seg.matchAll(UUID_RE)) {
            if (u[1] !== 'spells-srd') continue;
            refs.push({ name: u[2], ...(u[3] ? { label: u[3] } : {}), ...(u[4] ? { qualifier: plain(u[4]) } : {}) });
        }
        if (refs.length === 0) for (const e of seg.matchAll(/<em>([^<]+)<\/em>/g)) refs.push({ name: e[1].trim() });
        if (refs.length === 0) continue;
        groups.set(rank, [...(groups.get(rank) ?? []), ...refs]);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([rank, spells]) => ({ rank, spells }));
}

/** Il bastone che questo oggetto «functions as» (Bounty's Light = Staff of Fire (Greater)): niente elenco proprio nei dati */
const FUNCTIONS_AS_RE = /functions as an? <em>@UUID\[[^\]]*?\.Item\.([^\]]+)\]/i;

/** Incantesimi di un bastone la cui description ha un elenco in una forma che il parser non legge (nessuno nel catalogo: lista chiusa in `staves.test.ts`) */
export const STAFF_LIST_EXCEPTIONS: readonly string[] = [];

export interface StaffSpell { spell: LoadedSpell; rank: number; qualifier?: string }
export interface StaffDefinition { itemId: string; name: string; /** Livello dell'oggetto: la CD di Trick Magic Item */ level: number; /** Tratti dell'oggetto: le tradizioni tra i tratti contano per la prova di Trick Magic Item */ traits: string[]; spells: StaffSpell[] }

function resolveRef(ref: StaffSpellRef): LoadedSpell | undefined {
    // L'etichetta è il nome remaster («Floating Disk» al posto di «Carryall»); una nota nell'etichetta («Illusory Creature (Dragons only)») non fa parte del nome
    const label = ref.label?.replace(/\s*\([^)]*\)\s*$/, '');
    return (label ? getSpellBySlug(label) : undefined) ?? getSpellBySlug(ref.name);
}

/** Un oggetto del catalogo col tratto `staff`: un'arma (Staff of Fire…) o un oggetto (i bastoni-strumento: Drums of War, Entertainer's Lute…) */
export type CatalogStaff = Pick<LoadedWeapon, 'id' | 'name' | 'traits' | 'description' | 'rawDescription' | 'level'>;

/** Senza il tratto `staff` ma «can be prepared with charges in the same method as a staff, and it counts as a staff»: Horn of Rust */
const STAVES_WITHOUT_THE_TRAIT = new Set(['4eC5wMw1vcDDgC4x']);

/** Tutti i bastoni del catalogo (armi e oggetti con il tratto `staff`, più il Corno della Ruggine) */
export function getCatalogStaves(): CatalogStaff[] {
    return [...getWeapons(), ...getGear()].filter(w => w.traits.includes('staff') || STAVES_WITHOUT_THE_TRAIT.has(w.id));
}

let cache: { weapons: LoadedWeapon[]; gear: LoadedGear[]; spells: LoadedSpell[]; byId: Map<string, CatalogStaff>; defs: Map<string, StaffDefinition | null> } | undefined;

function staffIndex() {
    const weapons = getWeapons();
    const gear = getGear();
    const spells = getSpells();
    if (cache?.weapons !== weapons || cache.gear !== gear || cache.spells !== spells) {
        cache = { weapons, gear, spells, byId: new Map(getCatalogStaves().map(w => [w.id, w])), defs: new Map() };
    }
    return cache;
}

function definitionOf(weapon: CatalogStaff, depth = 0): StaffDefinition | undefined {
    const raw = fixKnownStaffList(weapon.name, weapon.rawDescription || weapon.description || '');
    let groups = parseStaffList(raw);
    if (groups.length === 0 && depth < 2) {
        const target = FUNCTIONS_AS_RE.exec(raw)?.[1];
        const other = target ? getCatalogStaves().find(w => w.name === target) : undefined;
        if (other) return { ...(definitionOf(other, depth + 1) ?? { spells: [] }), itemId: weapon.id, name: weapon.name, level: weapon.level ?? 0, traits: weapon.traits ?? [] };
        groups = [];
    }
    const spells: StaffSpell[] = [];
    for (const g of groups) {
        for (const ref of g.spells) {
            const spell = resolveRef(ref);
            if (spell) spells.push({ spell, rank: g.rank, ...(ref.qualifier ? { qualifier: ref.qualifier } : {}) });
        }
    }
    return spells.length > 0 ? { itemId: weapon.id, name: weapon.name, level: weapon.level ?? 0, traits: weapon.traits ?? [], spells } : undefined;
}

/** Il bastone del catalogo (arma con il tratto `staff` e un elenco di incantesimi) con i suoi incantesimi risolti; `undefined` per ogni altro oggetto */
export function getStaffDefinition(itemId: string): StaffDefinition | undefined {
    const { byId, defs } = staffIndex();
    const hit = defs.get(itemId);
    if (hit !== undefined) return hit ?? undefined;
    const item = byId.get(itemId);
    const def = item ? definitionOf(item) : undefined;
    defs.set(itemId, def ?? null);
    return def;
}

/** Il bastone com'è portato: uno con il tratto `invested` (Corno della Ruggine) vale solo da investito (Player Core, «Invested Items») */
export function getUsableStaffDefinition(item: { id: string; invested?: boolean }): StaffDefinition | undefined {
    const def = getStaffDefinition(item.id);
    if (!def || item.invested) return def;
    return staffIndex().byId.get(item.id)!.traits.includes('invested') ? undefined : def;
}

// ── Note degli incantesimi (qualificatori) in italiano ───────────────────────────────────────────────────────────────────────

const QUALIFIERS_IT: Record<string, string> = {
    'air only': 'solo aria',
    'water only': 'solo acqua',
    'air or fire only': 'solo aria o fuoco',
    'electricity only': 'solo elettricità',
    'azatas only': 'solo azata',
    'fungus only': 'solo fungo',
    'giant mushroom only': 'solo fungo gigante',
    'snakes only': 'solo serpenti',
    'Hollow Serpent only': 'solo Serpente Cavo',
    'Dragons only': 'solo draghi',
    'creates what appears to be a large eye made of fire': 'crea quello che sembra un grande occhio di fuoco',
    'resembles giant mushroom, not a tree': 'somiglia a un fungo gigante, non a un albero',
    'resembles wall of fungus; deals poison damage': 'somiglia a un muro di funghi e infligge danni da veleno',
    'resemble giant fungus instead of plant, gain fungus trait instead of plant trait; arboreal type only': 'somigliano a funghi giganti anziché a piante e hanno il tratto fungo anziché pianta; solo tipo arboreo',
};

/** La nota di un incantesimo del bastone nella lingua della scheda (in italiano solo da questa tabella chiusa: `staves.test.ts` controlla che copra il catalogo) */
export function staffQualifierText(qualifier: string | undefined, language: 'en' | 'it'): string | undefined {
    if (!qualifier) return undefined;
    return language === 'it' ? QUALIFIERS_IT[qualifier] : qualifier;
}

export const STAFF_QUALIFIERS_IT_KEYS: readonly string[] = Object.keys(QUALIFIERS_IT);

// ── Chi lancia dal bastone ───────────────────────────────────────────────────────────────────────────────────────────────────

export interface StaffCaster {
    tradition: 'arcane' | 'divine' | 'occult' | 'primal';
    type: 'prepared' | 'spontaneous';
    /** Rango del più alto slot del blocco principale (0 = nessuno) */
    maxRank: number;
}

/** Il blocco di incantesimi principale (di classe o di una dedica che dà slot): la sua tradizione è la lista, i suoi slot il limite di rango. Senza slot non c'è nessun incantatore. */
export function getStaffCaster(character: Pick<Character, 'spellcasting' | 'classId'>): StaffCaster | undefined {
    const sc = character.spellcasting;
    if (!sc || !sc.tradition) return undefined;
    if (!((character.classId && isSpellcasterClass(character.classId)) || sc.archetypeCasting)) return undefined;
    const ranks = Object.entries(sc.spellSlots ?? {}).filter(([, s]) => s && s.max > 0).map(([r]) => Number(r));
    const maxRank = ranks.length ? Math.max(...ranks) : 0;
    return maxRank > 0 ? { tradition: sc.tradition, type: sc.spellcastingType, maxRank } : undefined;
}

const onList = (spell: LoadedSpell, caster: StaffCaster) => (spell.traditions ?? []).includes(caster.tradition);

// ── Stato e righe ────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type StaffRowStatus =
    | 'ok'
    | 'not-prepared' // il bastone non è stato preparato oggi
    | 'no-charges' // cariche insufficienti
    | 'not-on-list' // l'incantesimo non è nella lista del personaggio
    | 'rank-too-high' // il personaggio non lancia incantesimi di quel rango
    | 'no-caster' // nessun blocco di incantesimi con slot
    | 'external-no-trick' // preparato da un altro: senza Ingannare un Oggetto Magico (addestrato) lo usa solo il preparatore
    | 'trick-needed' // fuori lista o rango troppo alto, ma con Trick Magic Item: serve la prova
    | 'trick-failed' // la prova è fallita in questo turno
    | 'trick-locked'; // fallimento critico: niente fino alla prossima preparazione giornaliera

export interface StaffRow {
    spellId: string;
    spell: LoadedSpell;
    /** Rango a cui il bastone offre l'incantesimo (0 = trucchetto) */
    rank: number;
    /** Cariche del lancio normale (0 per un trucchetto) */
    cost: number;
    qualifier?: string;
    status: StaffRowStatus;
    canCast: boolean;
    /** Incantatore spontaneo: lancio con 1 carica + 1 slot (di rango ≥ `rank`, il più basso con usi liberi) */
    slotOption?: { slotRank: number; canCast: boolean };
    /** Trick Magic Item: la prova per lanciare questo incantesimo fuori lista (utils/trickMagicItem.ts) e se è già riuscita (`ready`) */
    trick?: TrickCheck & { ready: boolean };
}

export interface StaffView {
    itemId: string;
    castItemKey: string;
    name: string;
    nameIt?: string;
    prepared: boolean;
    /** Cariche massime di oggi (rango del più alto slot + cariche dello slot speso); 0 se non preparato */
    max: number;
    left: number;
    bonus: number;
    /** Trick Magic Item in corso su questo bastone (un successo da chiudere con «Fine turno», o un fallimento del turno) */
    trickActive: boolean;
    /** Cariche messe da un altro preparatore (inserite a mano; 0 = nessuno): `max` e `left` ne derivano, e ogni riga richiede Trick Magic Item */
    external: number;
    /** Perché non si può preparare (se non si può) */
    prepareBlocked?: 'no-caster' | 'no-list' | 'other-prepared' | 'external';
    /** Incantatore preparato: i ranghi con almeno uno slot preparato non speso, per aggiungere cariche alla preparazione */
    bonusRanks: number[];
    rows: StaffRow[];
}

const stateOf = (item: EquippedItem) => item.staff ?? {};

export function getStaffMaxCharges(item: EquippedItem, caster: StaffCaster | undefined): number {
    const s = stateOf(item);
    return s.prepared && caster ? caster.maxRank + (s.bonus ?? 0) : 0;
}

function freeSlotRank(character: Character, from: number): number | undefined {
    const slots = character.spellcasting?.spellSlots ?? {};
    for (const rank of Object.keys(slots).map(Number).sort((a, b) => a - b)) {
        if (rank < from || rank < 1) continue;
        const s = slots[rank];
        if (s && s.max > 0 && s.used < s.max) return rank;
    }
    return undefined;
}

/** Ranghi con almeno uno slot preparato (con un incantesimo) non ancora speso: quelli che il preparatore può spendere per aggiungere cariche */
function preparedBonusRanks(character: Character): number[] {
    if (!isPreparedCaster(character)) return [];
    const slots = character.spellcasting?.preparedSlots ?? {};
    return Object.keys(slots).map(Number).filter(rank => {
        const max = character.spellcasting?.spellSlots?.[rank]?.max ?? 0;
        return rank >= 1 && (slots[rank] ?? []).slice(0, max).some(s => s.spellId && !s.expended);
    }).sort((a, b) => a - b);
}

/** I bastoni del personaggio con cariche, motivi e righe di incantesimi (una riga per incantesimo e rango) */
export function getStaffViews(character: Character, itemName: (name: string) => string | undefined = () => undefined): StaffView[] {
    const equipment = activeEquipment(character.equipment).filter(i => !i.custom);
    const caster = getStaffCaster(character);
    const anyPrepared = equipment.some(i => i.staff?.prepared && getStaffDefinition(i.id));
    const out: StaffView[] = [];
    for (const item of equipment) {
        const def = getUsableStaffDefinition(item);
        if (!def) continue;
        const s = stateOf(item);
        const prepared = !!s.prepared;
        // «Preparato da un altro»: le cariche messe dal preparatore le inserisce a mano chi lo usa (utils/staves.ts, report fix-bacchette-pergamene). Un bastone ha un solo preparatore al giorno: o lo prepari tu o l'ha preparato un altro
        const external = !prepared ? (s.external?.max ?? 0) : 0;
        const max = external > 0 ? external : getStaffMaxCharges(item, caster);
        const left = Math.max(0, max - (s.spent ?? 0));
        // Sacred Spells: nella propria lista qualunque sia la tradizione
        const onOwnList = (spell: LoadedSpell) => !!caster && (onList(spell, caster) || isSacredListSpell(character, spell.id));
        const anyOnList = def.spells.some(sp => onOwnList(sp.spell));
        const prepareBlocked: StaffView['prepareBlocked'] = external > 0 ? 'external' : !caster ? 'no-caster' : !anyOnList ? 'no-list' : (anyPrepared && !prepared) ? 'other-prepared' : undefined;
        const rows: StaffRow[] = def.spells.map(sp => {
            const cost = sp.rank === 0 ? 0 : sp.rank;
            let status: StaffRowStatus = 'ok';
            let trick: StaffRow['trick'];
            // Trick Magic Item: «activate the item as if you could normally use it»: la prova e il suo stato di turno (`EquippedItem.trick`)
            // Il successo vale per tutto l'oggetto fino a «Fine turno» («you can spend actions to activate the item as if you could normally use it»): una sola prova, anche per un trucchetto o per un
            // incantesimo di un'altra tradizione; vale solo con il talento e con l'oggetto in uso (preparato da te o con le cariche di un altro)
            const itemReady = !!item.trick?.ready && hasTrickMagicItem(character) && (prepared || external > 0);
            const readyStatus: StaffRowStatus = left < cost ? 'no-charges' : 'ok';
            const tricked = (check: TrickCheck): { status: StaffRowStatus; trick: NonNullable<StaffRow['trick']> } => ({
                trick: { ...check, ready: itemReady },
                status: itemReady ? readyStatus : 'trick-needed',
            });
            if (external > 0) {
                // Un bastone preparato da un altro lo usa solo chi lo ingannerebbe («only the preparer can use the staff», 16702): ogni riga, anche se in lista, vuole la prova
                const check = getTrickCheck(character, sp.spell, def.level, def.traits);
                if (check) ({ status, trick } = tricked(check));
                else status = itemReady ? readyStatus : 'external-no-trick';
            }
            else if (!caster) status = 'no-caster';
            else if (!onOwnList(sp.spell) || sp.rank > caster.maxRank) {
                const gate: StaffRowStatus = !onOwnList(sp.spell) ? 'not-on-list' : 'rank-too-high';
                // La lista e il limite di rango si ingannano, la preparazione no: solo su un bastone preparato
                const check = prepared ? getTrickCheck(character, sp.spell, def.level, def.traits) : undefined;
                if (check) ({ status, trick } = tricked(check));
                else status = itemReady ? readyStatus : gate;
            }
            else if (!prepared) status = 'not-prepared';
            else if (left < cost) status = 'no-charges';
            const slotRank = caster?.type === 'spontaneous' && sp.rank > 0 ? freeSlotRank(character, sp.rank) : undefined;
            // Una prova fallita nel turno o fallita in modo critico vale per l'OGGETTO: «You can't use the item» (Player Core, Failure / Critical Failure): nessuna riga si lancia, trucchetti e incantesimi della propria lista compresi
            const blocked: StaffRowStatus | undefined = item.trick?.locked ? 'trick-locked' : item.trick?.failed ? 'trick-failed' : undefined;
            const slotOption = slotRank !== undefined && caster && !trick && (status === 'ok' || status === 'not-prepared' || status === 'no-charges')
                ? { slotRank, canCast: prepared && left >= 1 && !blocked } : undefined;
            if (blocked && (status === 'ok' || status === 'trick-needed' || status === 'no-charges')) status = blocked;
            return {
                spellId: sp.spell.id, spell: sp.spell, rank: sp.rank, cost, ...(sp.qualifier ? { qualifier: sp.qualifier } : {}),
                status, canCast: status === 'ok', ...(slotOption ? { slotOption } : {}), ...(trick ? { trick } : {}),
            };
        });
        out.push({
            itemId: item.id, castItemKey: itemKey(item), name: item.name, nameIt: itemName(item.name),
            prepared, max, left, bonus: s.bonus ?? 0, trickActive: trickTurnActive(item), external, ...(prepareBlocked ? { prepareBlocked } : {}),
            bonusRanks: prepared ? [] : preparedBonusRanks(character),
            rows,
        });
    }
    return out;
}

// ── Cambiare lo stato ────────────────────────────────────────────────────────────────────────────────────────────────────────

function mapItem(character: Character, castItemKey: string, change: (item: EquippedItem) => EquippedItem): Character {
    return { ...character, equipment: character.equipment.map(i => itemKey(i) === castItemKey ? change(i) : i) };
}

/**
 * «Prepara» il bastone per la giornata: cariche pari al rango del più alto slot. Un incantatore preparato può spendere uno slot preparato (`bonusRank`):
 * quelle cariche si aggiungono e lo slot risulta speso. Un solo bastone al giorno, e solo se un suo incantesimo è nella lista: altrimenti non cambia nulla.
 */
export function prepareStaff(character: Character, castItemKey: string, bonusRank?: number): Character {
    const view = getStaffViews(character).find(v => v.castItemKey === castItemKey);
    if (!view || view.prepared || view.prepareBlocked) return character;
    let next = character;
    let slot: { rank: number; index: number } | undefined;
    if (bonusRank !== undefined) {
        if (!view.bonusRanks.includes(bonusRank)) return character;
        const max = character.spellcasting?.spellSlots?.[bonusRank]?.max ?? 0;
        const index = (character.spellcasting?.preparedSlots?.[bonusRank] ?? []).slice(0, max).findIndex(s => s.spellId && !s.expended);
        next = castPreparedSlot(character, bonusRank, index);
        if (next === character) return character;
        slot = { rank: bonusRank, index };
    }
    return mapItem(next, castItemKey, i => ({ ...i, staff: { prepared: true, spent: 0, ...(slot ? { bonus: slot.rank, slot } : {}) } }));
}

/** Annulla la preparazione (un errore al tavolo): le cariche spariscono e lo slot speso per le cariche extra torna libero */
export function unprepareStaff(character: Character, castItemKey: string): Character {
    const item = character.equipment.find(i => itemKey(i) === castItemKey);
    const slot = item?.staff?.slot;
    let next = slot ? restorePreparedSlot(character, slot.rank, slot.index) : character;
    next = mapItem(next, castItemKey, ({ staff: _staff, ...rest }) => rest);
    return next;
}

/**
 * «Cariche (preparato da un altro)»: il bastone l'ha preparato un compagno e chi lo usa scrive a mano le cariche che ha messo (0 = tolte). GM Core: «the preparer, and only the preparer, can use the
 * staff» (16702); con Trick Magic Item (Player Core, 20387-20411) chi lo usa lo «inganna» e lo attiva «as if you could normally use it»: ogni riga vuole la prova e consuma le cariche del bastone.
 * Non si può su un bastone che hai preparato tu («nor can a staff be prepared by more than one person per day», 16710). Cambiare il numero riparte da zero cariche spese; il riposo lungo le toglie.
 */
export function setStaffExternalCharges(character: Character, castItemKey: string, charges: number): Character {
    const item = character.equipment.find(i => itemKey(i) === castItemKey);
    if (!item || !getUsableStaffDefinition(item) || item.staff?.prepared) return character;
    const max = Math.min(99, Math.max(0, Math.floor(Number.isFinite(charges) ? charges : 0)));
    if (max === (item.staff?.external?.max ?? 0)) return character;
    // A 0 cariche il bastone non è più in uso: il successo di Trick Magic Item del turno decade («Fine turno» sparisce; il fallimento resta)
    return mapItem(character, castItemKey, ({ staff: _staff, ...rest }) => max > 0 ? { ...rest, staff: { spent: 0, external: { max } } } : clearTrickReady(rest));
}

const ROW_REASON_STATUSES: readonly StaffRowStatus[] = ['not-on-list', 'rank-too-high', 'no-charges', 'trick-failed', 'trick-locked', 'external-no-trick'];

/**
 * Chiave del motivo scritto accanto a una riga che non si lancia. Un bastone a 0 cariche (né preparato da te né con le cariche di un altro)
 * dice «nessuna carica» su ogni riga: prima le righe di chi non incanta restavano spente senza motivo (QA ondata 3 giro 2).
 */
export function staffRowReasonKey(view: Pick<StaffView, 'prepared' | 'external' | 'left'>, row: Pick<StaffRow, 'status'>): string | undefined {
    if (row.status === 'ok') return undefined;
    if (ROW_REASON_STATUSES.includes(row.status)) return `staff.status.${row.status}`;
    if (view.prepared || view.external > 0 || view.left > 0) return undefined;
    // Chi incanta può preparare il bastone: il motivo vero è quello; chi non incanta ha solo 0 cariche (o quelle che scrive di un altro)
    if (row.status === 'not-prepared') return 'staff.status.not-prepared';
    if (row.status === 'no-caster') return 'staff.status.zero-charges';
    return undefined;
}

/**
 * Il risultato della prova di Trick Magic Item per `spellId` (tirata dal giocatore): successo → si può lanciare quell'incantesimo per il resto del turno (fino a «Fine turno»);
 * fallimento → niente di nuovo finché non finisce il turno; fallimento critico → niente fino alla prossima preparazione giornaliera. Senza una riga che richieda l'inganno non cambia nulla.
 */
export function recordStaffTrick(character: Character, castItemKey: string, spellId: string, outcome: TrickOutcome): Character {
    const view = getStaffViews(character).find(v => v.castItemKey === castItemKey);
    if (!view || !view.rows.some(r => r.spellId === spellId && r.status === 'trick-needed')) return character;
    return recordItemTrickOutcome(character, castItemKey, outcome);
}

/** «Fine turno»: lo stato è quello generico di `EquippedItem.trick` (stesso per bacchette e pergamene); questo nome resta per i bastoni */
export const endStaffTurn = endTrickTurn;

/**
 * Un lancio dal bastone. `mode: 'charges'`: R cariche (0 per un trucchetto). `mode: 'slot'` (incantatori spontanei): 1 carica e 1 uso dello slot di rango `slotRank` (≥ R).
 * Senza i requisiti (non preparato, cariche, lista, rango) non cambia nulla: un lancio rifiutato non spende niente.
 */
export function spendStaffCast(character: Character, castItemKey: string, spellId: string, rank: number, mode: 'charges' | 'slot' = 'charges'): Character {
    const view = getStaffViews(character).find(v => v.castItemKey === castItemKey);
    const row = view?.rows.find(r => r.spellId === spellId && r.rank === rank);
    if (!view || !row) return character;
    if (mode === 'charges') {
        if (!row.canCast) return character;
        if (row.cost === 0) return character;
        return mapItem(character, castItemKey, i => ({ ...i, staff: { ...i.staff, spent: (i.staff?.spent ?? 0) + row.cost } }));
    }
    const opt = row.slotOption;
    if (!opt || !opt.canCast) return character;
    const sc = character.spellcasting!;
    const slot = sc.spellSlots[opt.slotRank];
    const spentCharge = mapItem(character, castItemKey, i => ({ ...i, staff: { ...i.staff, spent: (i.staff?.spent ?? 0) + 1 } }));
    return { ...spentCharge, spellcasting: { ...sc, spellSlots: { ...sc.spellSlots, [opt.slotRank]: { ...slot, used: slot.used + 1 } } } };
}
