/**
 * Fonti di evocazione che non sono incantesimi (lotto E5): oggetti con creatura fissa (`data/summonItemSources.ts`) e il
 * talento Fearsome Familiar del Cineticista. Funzioni pure sul personaggio; la scelta e la creazione del Pet stanno nel selettore
 * (`components/desktop/SummonPickerModal`) e in `summonPickerLogic`.
 *
 * Fearsome Familiar (Rage of Elements, impulso di livello 6) - descrizione completa: «Your familiar trades places with an elemental
 * from its elemental plane. Summon a common creature that has the elemental trait and a level no greater than your level - 4. ...
 * A creature you summon with the Fearsome Familiar feat gains the summoned trait. You can Sustain this impulse up to 1 minute. ...
 * if you use this impulse on your familiar more than once per day, it dies as soon as it returns the second time.»
 * Il famiglio sparisce per tutta la durata (qui: nascosto finche' c'e' l'evocazione) e il rischio oltre il primo uso al giorno e'
 * solo un avviso: l'app non conta gli usi giornalieri.
 */
import type { CreatureIndexEntry } from '../data/creatureIndex';
import { getContentNameIt } from '../data/translations';
import { getFeatById, getSpells, type LoadedSpell } from '../data/pf2e-loader';
import { findSummonItemSource, type SummonItemCreature, type SummonItemSource } from '../data/summonItemSources';
import type { Character, EquippedItem, Pet } from '../types/character';
import { compareCreatures } from '../services/creatureSearch';
import { buildSpellSlugIndex, resolveSpellSlug, type SpellSlugIndex } from './spellListData';
import { getVisiblePreparedSlots } from './preparedSlots';
import { innateRowKey } from './innateRows';
import { getRestrictedSlotSpells } from './restrictedSlotSpells';
import { getItemGrantedSpellEntries, spendItemGrantedSpell, type ItemGrantedSpellEntry } from './itemGrantedSpellList';
import { consumeArmedSpellshape } from './spellshapeBar';
import { itemKey } from './equipmentInstance';
import { affixRuleOf, getAffix } from './spellheartAffix';
import { dedupeByName, filterSummonCandidates, getInnateSummonLaunch, getSummonRuleForSpell, getSummonSpellRule, isBaseCommon, maxSummonLevel, SUMMON_SPELL_RULES, type SummonElement } from './summonRules';
import { getSummonStatus, isSummonPet } from './summonedCreatures';
import { getEffectiveFeats } from './featSlotUsage';
import { archetypeRepertoire, bardView } from './esotericPolymath';
import { bloodragerCasting, spelldrinkerLoan } from './spelldrinker';
import { getAutoHeightenRank, getMaxSlotRank, getSummoningSlotRanks, repertoireSpellRanks } from './spellHeightening';
import { learnedSpellRank } from './spellRanks';
import { isReanimatorArchetypeSignature } from './reanimatorFeats';

/** Fearsome Familiar: slug (usato in `SummonData.sourceId`) e `_id` Foundry (`feats[].featId` puo' avere l'uno o l'altro). */
export const FEARSOME_FAMILIAR_ID = { slug: 'fearsome-familiar', rawId: 'PkQo8tb0Yby1pFU0' } as const;

/** Una fonte non-incantesimo offerta dal selettore. */
export interface SummonExtraSource {
    /** Chiave unica nell'elenco del personaggio (per il menu del selettore). */
    key: string;
    kind: 'item' | 'feat';
    /** Slug dell'oggetto o del talento (`SummonData.sourceId`). */
    sourceId: string;
    /** Nome inglese; la versione italiana si legge con `getSummonSourceNameIt`. */
    name: string;
    /** Nome italiano già composto (Frammento Elementale col suo elemento), che nelle traduzioni non c'è. */
    nameIt?: string;
    /** L'oggetto lancia l'incantesimo senza restringerne le creature: si scelgono quelle dell'incantesimo, e il Pet è quello dell'incantesimo. */
    spell?: { slug: string; name: string; element?: SummonElement };
    /** Categoria dei nomi tradotti. */
    nameCategory: 'equipment' | 'feat';
    /** Rango dell'incantesimo evocatore; 0 = nessun rango (impulso, oggetto non incantesimo). */
    castRank: number;
    requiresSustain: boolean;
    durationRounds: number;
    /** Elenco fisso di creature (oggetti). */
    creatures?: readonly SummonItemCreature[];
    /** Livello massimo per una scelta aperta: elementali (Fearsome Familiar) o il tratto `trait` (The Hollow Star). */
    maxLevel?: number;
    trait?: string;
    /** Oggetto che l'evocazione consuma (munizione). */
    consumes?: { itemId: string; instanceId?: string };
    /** La riga dell'oggetto che l'evocazione usa al posto del suo tasto (consumabili e pergamene). */
    spend?: { castItemKey: string; spellId: string; spellName: string };
    /** Chiavi i18n delle note mostrate nel selettore (regole che l'app non applica da sola). */
    noteKeys: string[];
    /** Mentre l'evocazione c'e' il famiglio del personaggio resta nascosto. */
    hidesFamiliar?: boolean;
}

/** Nome italiano della fonte (o l'inglese se manca); le traduzioni si caricano a parte, quindi si legge al momento del rendering. */
export function getSummonSourceNameIt(source: Pick<SummonExtraSource, 'name' | 'nameIt' | 'nameCategory'>): string {
    return source.nameIt ?? getContentNameIt(source.nameCategory, source.name) ?? source.name;
}

// ------------------------------------------------------------------ oggetti

function itemMatchSource(item: EquippedItem): SummonItemSource | undefined {
    if (item.custom || item.id.startsWith('custom-')) return undefined;
    return findSummonItemSource(item.id);
}

/**
 * A wand that broke (or was destroyed) on today's overcharge has already cast: for the picker it counts as sound until the rest, so the
 * creature of that casting can still be added. Any other broken or destroyed wand keeps its state and summons nothing.
 */
const asBeforeOvercharge = (equipment: EquippedItem[]): EquippedItem[] => equipment.map(item => item.wand?.overcharged && (item.wand.broken || item.wand.destroyed)
    ? { ...item, wand: { ...item.wand, broken: false, destroyed: false } } : item);

/**
 * Una fonte per ogni oggetto in inventario che evoca una creatura fissa o ristretta. Un cuore incantato (Beastmaster's Sigil) vale solo
 * applicato a un'armatura indossata o a un'arma impugnata, e offre l'animale di quell'ospite.
 */
export function getSummonItemSources(character: Pick<Character, 'equipment'> & Partial<Character>): SummonExtraSource[] {
    const out: SummonExtraSource[] = [];
    // Le righe degli oggetti: dicono che cosa spendere, e se questo personaggio può lanciare
    const equipment = asBeforeOvercharge(character.equipment ?? []);
    const entries = getItemGrantedSpellEntries({ ...character, equipment });
    const rows = entries.filter(entry => entry.useFromSummonPicker);
    equipment.forEach((item, position) => {
        const def = itemMatchSource(item);
        // A broken or destroyed wand casts nothing: it has no row of its own, and another copy's row is not its
        if (!def || item.wand?.broken || item.wand?.destroyed) return;
        const affix = affixRuleOf(def.itemId) ? getAffix(character, item) : undefined;
        if (affix && affix.status !== 'active') return;
        const creatures = def.creatures?.filter(c => !affix || !c.variant || c.variant === affix.host!.kind);
        const instanceId = item.instanceId;
        // Chi non può lanciare dall'oggetto (cuore incantato senza incantesimi di classe) non evoca nemmeno da qui
        // Conta la riga di questa copia; la seconda copia di un cuore incantato non ne ha una sua e segue quella dell'oggetto
        const own = entries.filter(entry => entry.castItemKey === itemKey(item));
        if ((own.length ? own : entries.filter(entry => entry.itemId === item.id)).some(entry => entry.access && !entry.access.canCast)) return;
        const row = def.consumes ? rows.find(entry => entry.castItemKey === itemKey(item)) : undefined;
        out.push({
            key: `item:${def.slug}:${instanceId ?? position}`,
            kind: 'item',
            sourceId: def.slug,
            name: item.name || def.name,
            nameCategory: 'equipment',
            castRank: def.castRank,
            requiresSustain: def.requiresSustain,
            durationRounds: def.durationRounds,
            ...(creatures ? { creatures } : {}),
            ...(def.trait ? { trait: def.trait, maxLevel: def.maxLevel } : {}),
            ...(def.consumes ?{ consumes: { itemId: item.id, ...(instanceId ? { instanceId } : {}) } } : {}),
            ...(row ? { spend: { castItemKey: row.castItemKey!, spellId: row.spellId, spellName: defaultSummonSpellLookup(row.spellId)?.name ?? '' } } : {}),
            noteKeys: [def.noteKey],
        });
    });
    return [...out, ...getConsumableSpellSources(rows)];
}

/**
 * Consumabili e pergamene che lanciano un incantesimo di evocazione a scelta libera (Frammenti Elementali, bulbi): una fonte per riga, che
 * l'evocazione consuma. Sono le righe senza il loro tasto (`useFromSummonPicker`), tolte quelle con le creature dell'oggetto (sopra) e
 * quelle che questo personaggio non può lanciare (pergamena fuori lista, senza il successo di Ingannare Oggetti Magici).
 */
function getConsumableSpellSources(rows: ItemGrantedSpellEntry[]): SummonExtraSource[] {
    return rows.flatMap(entry => {
        if (findSummonItemSource(entry.itemId) || (entry.access && !entry.access.canCast)) return [];
        const spell = defaultSummonSpellLookup(entry.spellId);
        const rule = spell ? getSummonRuleForSpell(spell) : undefined;
        if (!spell || !rule) return [];
        const rank = entry.rank ?? spell.rank;
        const key = entry.castItemKey!;
        // Due pergamene dello stesso rango hanno lo stesso nome: le distingue l'incantesimo
        const name = entry.scroll ? `${entry.itemName} (${spell.name})` : entry.itemName;
        const nameIt = entry.scroll ? `${entry.itemNameIt ?? entry.itemName} (${getContentNameIt('spell', spell.name) ?? spell.name})` : entry.itemNameIt;
        return [{
            key: `item:${rule.slug}:${key}`,
            kind: 'item' as const,
            sourceId: rule.slug,
            name,
            ...(nameIt ? { nameIt } : {}),
            nameCategory: 'equipment' as const,
            castRank: rank,
            requiresSustain: true,
            durationRounds: 10,
            spell: { slug: rule.slug, name: spell.name, ...(entry.summonElement ? { element: entry.summonElement } : {}) },
            maxLevel: maxSummonLevel(rule.levelRankCap ? Math.min(rank, rule.levelRankCap) : rank),
            consumes: { itemId: entry.itemId, ...(key !== entry.itemId ? { instanceId: key } : {}) },
            spend: { castItemKey: key, spellId: entry.spellId, spellName: spell.name },
            noteKeys: ['summonSource.note.consumable'],
        }];
    });
}

/**
 * Toglie una unita' dell'oggetto che la fonte consuma (Viper Arrow): quantita' - 1, o la voce se era l'ultima. Se l'oggetto non e' piu'
 * nell'inventario (rimosso nel frattempo) il personaggio resta com'e'. Fonti che non consumano: stesso oggetto.
 * Con `spend` fa quello che farebbe il tasto della riga: consuma l'oggetto (e il successo di Ingannare) e la modifica agli incantesimi armata.
 */
export function consumeSummonSourceItem(character: Character, source: Pick<SummonExtraSource, 'consumes' | 'spend' | 'castRank'>): Character {
    if (source.spend) {
        const { castItemKey, spellId, spellName } = source.spend;
        const spent = spendItemGrantedSpell(character, castItemKey, spellId);
        return spent === character ? character : consumeArmedSpellshape(spent, { name: spellName }, 'item', source.castRank);
    }
    const target = source.consumes;
    if (!target) return character;
    const equipment = character.equipment ?? [];
    const at = equipment.findIndex(e => (target.instanceId ? e.instanceId === target.instanceId : e.id === target.itemId));
    if (at < 0) return character;
    const item = equipment[at];
    const quantity = item.quantity ?? 1;
    const next = quantity > 1
        ? equipment.map((e, i) => (i === at ? { ...e, quantity: quantity - 1 } : e))
        : equipment.filter((_, i) => i !== at);
    return { ...character, equipment: next };
}

// ------------------------------------------------------------------ Fearsome Familiar

/** Livello massimo dell'elementale: livello del personaggio - 4. */
export function fearsomeFamiliarMaxLevel(characterLevel: number): number {
    return Math.floor(characterLevel) - 4;
}

/** Il personaggio ha Fearsome Familiar al suo livello (builder: un talento sopra il livello corrente non conta). */
export function hasFearsomeFamiliar(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): boolean {
    return getEffectiveFeats(character).some(f =>
        f.level <= character.level &&
        (f.featId === FEARSOME_FAMILIAR_ID.slug || f.featId === FEARSOME_FAMILIAR_ID.rawId || getFeatById(f.featId)?.id === FEARSOME_FAMILIAR_ID.slug),
    );
}

/** Elementali comuni (senza Weak/Elite, senza doppioni) di livello <= livello del PG - 4, per livello e poi nome. */
export function filterFearsomeFamiliarCandidates(entries: readonly CreatureIndexEntry[], characterLevel: number): CreatureIndexEntry[] {
    return commonWithTrait(entries, 'elemental', fearsomeFamiliarMaxLevel(characterLevel));
}

/** Creature comuni (senza Weak/Elite, senza doppioni) col tratto, di livello <= `maxLevel`, per livello e poi nome. */
function commonWithTrait(entries: readonly CreatureIndexEntry[], trait: string, maxLevel: number): CreatureIndexEntry[] {
    const matching = entries.filter(entry => isBaseCommon(entry) && entry.level <= maxLevel && entry.traits.includes(trait));
    return dedupeByName(matching).sort(compareCreatures);
}

export function getFearsomeFamiliarSource(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): SummonExtraSource | undefined {
    if (!hasFearsomeFamiliar(character)) return undefined;
    return {
        key: `feat:${FEARSOME_FAMILIAR_ID.slug}`,
        kind: 'feat',
        sourceId: FEARSOME_FAMILIAR_ID.slug,
        name: 'Fearsome Familiar',
        nameCategory: 'feat',
        castRank: 0,
        requiresSustain: true,
        durationRounds: 10,
        maxLevel: fearsomeFamiliarMaxLevel(character.level),
        noteKeys: ['summonSource.note.fearsomeFamiliar'],
        hidesFamiliar: true,
    };
}

// ------------------------------------------------------------------ elenco e candidati

/** Tutte le fonti non-incantesimo del personaggio: prima gli oggetti, poi i talenti. */
export function getExtraSummonSources(character: Pick<Character, 'equipment' | 'feats' | 'level'> & Partial<Character>): SummonExtraSource[] {
    const feat = getFearsomeFamiliarSource(character);
    return [...getSummonItemSources(character), ...(feat ? [feat] : [])];
}

/** Creature che la fonte permette di evocare, dall'indice dell'archivio: l'elenco fisso (nell'ordine dichiarato), il tratto ristretto o gli elementali ammessi. */
export function getSourceCandidates(source: SummonExtraSource, entries: readonly CreatureIndexEntry[]): CreatureIndexEntry[] {
    if (source.creatures) {
        const byId = new Map(entries.map(entry => [entry.id, entry]));
        return source.creatures.flatMap(c => { const entry = byId.get(c.creatureId); return entry ? [entry] : []; });
    }
    if (source.spell) return filterSummonCandidates(entries, source.spell.slug, source.castRank, source.spell.element ? { element: source.spell.element } : {});
    if (source.maxLevel !== undefined) return commonWithTrait(entries, source.trait ?? 'elemental', source.maxLevel);
    return [];
}

// ------------------------------------------------------------------ fonti incantesimo del personaggio

/**
 * Una fonte di evocazione che e' un incantesimo `summon` posseduto dal personaggio: cosa puo' evocare il selettore «Evoca…».
 * Regola (Player Core, tratto summon): l'evocazione e' un incantesimo come gli altri, si lancia solo se lo si ha (innato, nel repertorio,
 * preparato in uno slot, focus) e al rango a cui lo si ha.
 */
export interface SummonSpellSource {
    /** Chiave unica nell'elenco del personaggio. */
    key: string;
    /** Slug dell'incantesimo (`SUMMON_SPELL_RULES`). */
    slug: string;
    /** Ranghi ammessi da questa fonte (crescenti, ciascuno tra il minimo dell'incantesimo e 10): innato = uno solo; preparato = gli slot in cui e' preparato. */
    ranks: number[];
    /** Elemento fissato dalla fonte (talento «Summon <Elemento> Elemental»); assente = a scelta. */
    element?: SummonElement;
    /** Tratti che la fonte impone alle creature (Devil Allies: solo diavoli). */
    requiredTraits?: string[];
    origin: 'innate' | 'prepared' | 'repertoire' | 'focus' | 'archetype' | 'item' | 'row';
    /** Riga innata data da un oggetto del giocatore: sparisce con l'oggetto, come le fonti `item`. */
    fromItem?: true;
    /** Testo della fonte salvato nella riga innata (es. «Summon Air Elemental (…)»). */
    label?: string;
}

let spellIndex: SpellSlugIndex | null = null;
const defaultSummonSpellLookup = (spellId: string): LoadedSpell | undefined => {
    spellIndex ??= buildSpellSlugIndex(getSpells());
    return resolveSpellSlug(spellIndex, spellId);
};

const sortedUnique = (ranks: Iterable<number>): number[] => [...new Set(ranks)].sort((a, b) => a - b);

/**
 * Le fonti-incantesimo di evocazione del personaggio, nell'ordine: innati, preparati, repertorio spontaneo, focus, archetipo.
 * Un incantesimo ha una fonte per ogni origine (preparato nei ranghi 3 e 4 = una fonte con ranghi [3, 4]).
 * - innato: un solo rango (`heightenedRank` della riga, altrimenti quello dell'incantesimo) ed eventuale elemento fisso;
 * - preparato: i ranghi degli slot visibili in cui e' preparato (anche come secondo incantesimo dello slot del Mago);
 * - spontaneo: il rango a cui e' nel repertorio (anche le versioni potenziate); distintivo = ogni rango con slot da quello dell'incantesimo in su;
 * - focus: rango automatico = meta' del livello, arrotondata per eccesso.
 * Un rango senza slot al livello attuale non conta (come `hasSummonSpell`).
 */
export function getSummonSpellSources(character: Character, spellLookup: (spellId: string) => LoadedSpell | undefined = defaultSummonSpellLookup): SummonSpellSource[] {
    return [...getCastingSummonSources(character, spellLookup), ...getItemSummonSpellSources(character, spellLookup)];
}

/**
 * Il personaggio ha qualcosa da evocare dal selettore che non è un suo incantesimo (oggetto, Fearsome Familiar): la scheda Compagni c'è anche
 * solo per questo, perché da lì si usa l'oggetto.
 */
export function hasItemSummonSource(character: Character): boolean {
    return getItemSummonSpellSources(character, defaultSummonSpellLookup).length > 0
        || getExtraSummonSources(character).length > 0;
}

/**
 * Incantesimi summon concessi da oggetti (bacchette, bastoni, oggetti con incantesimo, copie personalizzate): una fonte per oggetto e incantesimo,
 * al rango a cui l'oggetto lo lancia (altrimenti quello dell'incantesimo). Stesse righe della sezione «Granted by invested items».
 */
function getItemSummonSpellSources(character: Character, spellLookup: (spellId: string) => LoadedSpell | undefined): SummonSpellSource[] {
    const innateKeys = new Set((character.spellcasting?.innateSpells ?? []).map(row => row.itemGrantKey).filter(Boolean));
    const out: SummonSpellSource[] = [];
    for (const entry of getItemGrantedSpellEntries({ ...character, equipment: asBeforeOvercharge(character.equipment ?? []) })) {
        // A custom item copy can already be an innate row (counted by the innate sources)
        if (entry.itemGrantKey && innateKeys.has(entry.itemGrantKey)) continue;
        // A consumable or scroll is offered as a source of its own, which uses it up (getSummonItemSources): never as a free spell
        if (entry.useFromSummonPicker) continue;
        // A wand the character cannot cast (not on their list, no Trick Magic Item success) summons nothing
        if (entry.access && !entry.access.canCast) continue;
        const spell = spellLookup(entry.spellId);
        const rule = spell ? getSummonRuleForSpell(spell) : undefined;
        if (!spell || !rule) continue;
        // The item restricts what comes (Bag of Cats, Beastmaster's Sigil): offered as a source of its own (getSummonItemSources), never as a free spell
        if (findSummonItemSource(entry.itemId)?.spellSlug === rule.slug) continue;
        const rank = Math.min(10, Math.max(rule.minRank, entry.rank && entry.rank > 0 ? entry.rank : spell.rank));
        const element = entry.summonElement;
        const key = `item:${entry.itemGrantKey ?? entry.itemId}:${rule.slug}${element ? `:${element}` : ''}`;
        if (out.some(s => s.key === key)) continue;
        out.push({ key, slug: rule.slug, ranks: [rank], ...(element ? { element } : {}), origin: 'item', label: entry.itemName });
    }
    return out;
}

/** Only the rank chosen for the current loan. The Pets tab uses the same eligibility as its picker. */
export function getSpelldrinkerSummon(character: Character) {
    const loan = spelldrinkerLoan(character);
    if (!loan) return;
    const rule = getSummonRuleForSpell(loan.spell);
    if (rule && loan.rank >= rule.minRank) return { rule, rank: loan.rank, spellId: loan.spell.id };
}

function getCastingSummonSources(character: Character, spellLookup: (spellId: string) => LoadedSpell | undefined): SummonSpellSource[] {
    const casting = character.spellcasting;
    if (!casting) return [];
    const out: SummonSpellSource[] = [];
    const rulesOf = (spellId: string | null | undefined) => {
        const spell = spellId ? spellLookup(spellId) : undefined;
        const rule = spell ? getSummonRuleForSpell(spell) : undefined;
        return spell && rule ? { spell, rule } : undefined;
    };
    const slotRanks = (spellSlots: Record<number, { max: number } | undefined> | undefined) =>
        Object.entries(spellSlots ?? {}).filter(([, slot]) => (slot?.max ?? 0) > 0).map(([rank]) => Number(rank));
    const mainSlotRanks = slotRanks(casting.spellSlots);
    /** Ranghi gia' raccolti per (origine, slug): uno stesso incantesimo da piu' righe resta una fonte. */
    const grouped = new Map<string, { slug: string; origin: SummonSpellSource['origin']; ranks: Set<number> }>();
    const add = (origin: SummonSpellSource['origin'], slug: string, rank: number, minRank: number) => {
        if (rank < minRank || rank > 10) return;
        const key = `${origin}:${slug}`;
        const group = grouped.get(key) ?? { slug, origin, ranks: new Set<number>() };
        group.ranks.add(rank);
        grouped.set(key, group);
    };

    // innati
    (casting.innateSpells ?? []).forEach(row => {
        const spell = spellLookup(row.spellId);
        const launch = spell && getInnateSummonLaunch({ spell, heightenedRank: row.heightenedRank, source: row.source });
        if (!launch) return;
        out.push({
            key: `innate:${innateRowKey(row)}`, slug: launch.rule.slug, ranks: [launch.rank],
            ...(launch.element ? { element: launch.element } : {}), ...(launch.requiredTraits ? { requiredTraits: launch.requiredTraits } : {}),
            origin: 'innate', label: row.source, ...(row.itemGrantKey ? { fromItem: true as const } : {}),
        });
    });

    // preparati: solo gli slot visibili (i primi `max` di ogni rango)
    if (casting.spellcastingType === 'prepared') {
        for (const rank of mainSlotRanks) {
            for (const slot of getVisiblePreparedSlots(character, rank)) {
                // Un incantesimo preparato si lancia una volta sola: lo slot speso non e' una fonte (Player Core, «Preparing spells»)
                if (slot.expended) continue;
                for (const id of [slot.spellId, slot.altSpellId]) {
                    const found = rulesOf(id);
                    if (found && !(casting.archetypeCasting && casting.knownSpells?.includes(found.spell.id))) {
                        add('prepared', found.rule.slug, rank, found.rule.minRank);
                    }
                }
            }
        }
    }

    // Repertorio spontaneo o Dedizione nel blocco principale.
    const addRepertoire = (character: Character) => {
        const casting = character.spellcasting;
        if (!casting || (casting.spellcastingType !== 'spontaneous' && !casting.archetypeCasting)) return;
        const maxSlotRank = getMaxSlotRank(character);
        // Gli incantesimi che un oggetto investito aggiunge a `knownSpells` contano solo come fonte-oggetto, al rango dell'oggetto
        const fromItems = new Set(casting.itemGrantedSpells ?? []);
        // Master / Legendary Summoner: gli slot d'evocazione valgono come slot del loro rango per i summon
        const summoningRanks = getSummoningSlotRanks(character);
        const castRanks = sortedUnique([...slotRanks(casting.spellSlots), ...summoningRanks]);
        for (const { spell, placed, learned, signature } of repertoireSpellRanks(character, id => rulesOf(id)?.spell).values()) {
            const rule = getSummonRuleForSpell(spell);
            if (!rule || fromItems.has(spell.id)) continue;
            if (casting.spellcastingType === 'prepared') {
                if (placed === undefined) continue;
                const slot = casting.spellSlots[placed];
                if (slot && slot.used < slot.max) add('prepared', rule.slug, placed, rule.minRank);
                continue;
            }
            const addRank = (rank: number) => add('repertoire', rule.slug, rank, rule.minRank);
            for (const rank of learned) if (rank <= maxSlotRank || summoningRanks.includes(rank)) addRank(rank);
            if (signature) castRanks.filter(r => r >= spell.rank).forEach(addRank);
            // Legendary Summoner: i suoi slot lanciano le evocazioni «heightened to 10th rank», anche senza firma
            if (summoningRanks.includes(10)) addRank(10);
        }
    };
    addRepertoire(character);
    const loan = getSpelldrinkerSummon(character);
    if (loan) add(bloodragerCasting(character) === casting ? 'repertoire' : 'archetype', loan.rule.slug, loan.rank, loan.rule.minRank);
    const bard = bardView(character);
    if (bard !== character) addRepertoire(bard);

    // slot ristretti (Primal Evolution, Conjurer of Corpses, Master Summoner...) finche' ne resta uno, al rango dello slot
    for (const slot of casting.restrictedSlots ?? []) {
        if (slot.used >= slot.max) continue;
        for (const spell of getRestrictedSlotSpells(character, slot, spellLookup)) {
            const rule = getSummonRuleForSpell(spell);
            if (rule) add(casting.spellcastingType === 'spontaneous' ? 'repertoire' : 'prepared', rule.slug, slot.rank, rule.minRank);
        }
    }

    // focus: si potenzia da sola al rango pari a meta' del livello
    const focusRank = getAutoHeightenRank(character.level);
    for (const id of casting.focusSpells ?? []) {
        const found = rulesOf(id);
        if (found) add('focus', found.rule.slug, focusRank, found.rule.minRank);
    }

    // incantatore da archetipo (Dedication): spontaneo = ranghi del repertorio (o `spellRanks`); preparato = ogni rango da quello dell'incantesimo in su con uno slot non speso
    // (la prima in `archetypeEntry`, le successive in `archetypeEntries`)
    const archetypes = [casting.archetypeEntry, ...(casting.archetypeEntries ?? [])].filter((e): e is NonNullable<typeof e> => !!e);
    for (const archetype of archetypes) {
        const ranks = slotRanks(archetype.spellSlots);
        const top = getMaxSlotRank({ spellcasting: archetype });
        const { ids, prep } = archetypeRepertoire(character, archetype);
        for (const id of ids) {
            const found = rulesOf(id);
            if (!found) continue;
            if (prep?.id === id) {
                for (const rank of ranks) if (rank === found.spell.rank || (prep.signature && rank > found.spell.rank)) {
                    add('archetype', found.rule.slug, rank, found.rule.minRank);
                }
                continue;
            }
            const base = learnedSpellRank(archetype, found.spell);
            if (archetype.spellcastingType === 'spontaneous' && !archetype.signature && !isReanimatorArchetypeSignature(character, archetype, id)) {
                if (base <= top) add('archetype', found.rule.slug, base, found.rule.minRank);
            } else {
                // Preparato: la preparazione per slot non e' tracciata (solo `used` per rango), quindi ogni rango con uno slot ancora libero;
                // un rango con tutti gli slot spesi non e' una fonte. Il distintivo spontaneo (Animist) resta com'era.
                const unspent = (r: number) => archetype.spellcastingType !== 'prepared' || (archetype.spellSlots?.[r]?.used ?? 0) < (archetype.spellSlots?.[r]?.max ?? 0);
                ranks.filter(r => r >= base && unspent(r)).forEach(r => add('archetype', found.rule.slug, r, found.rule.minRank));
            }
        }
    }

    const order = ['prepared', 'repertoire', 'focus', 'archetype'];
    [...grouped.values()]
        .sort((a, b) => order.indexOf(a.origin) - order.indexOf(b.origin))
        .forEach(g => out.push({ key: `${g.origin}:${g.slug}`, slug: g.slug, ranks: sortedUnique(g.ranks), origin: g.origin }));
    return out;
}

/** Incantesimi offerti dalle fonti, una volta ciascuno, nell'ordine della tabella delle regole (quello del menu del selettore). */
export function getSummonSourceSlugs(sources: readonly SummonSpellSource[]): string[] {
    const wanted = new Set(sources.map(s => s.slug));
    return Object.keys(SUMMON_SPELL_RULES).filter(slug => wanted.has(slug));
}

/** Ranghi a cui l'incantesimo si puo' evocare: l'unione dei ranghi delle sue fonti. */
export function getSummonSourceRanks(sources: readonly SummonSpellSource[], slug: string): number[] {
    return sortedUnique(sources.filter(s => s.slug === slug).flatMap(s => s.ranks));
}

/**
 * Elementi ammessi per incantesimo e rango: `null` = a scelta (almeno una fonte a quel rango non fissa l'elemento); altrimenti l'elenco
 * degli elementi fissati dalle fonti a quel rango (uno solo = fissato).
 */
export function getSummonSourceElements(sources: readonly SummonSpellSource[], slug: string, rank: number): SummonElement[] | null {
    const atRank = sources.filter(s => s.slug === slug && s.ranks.includes(rank));
    if (atRank.length === 0 || atRank.some(s => !s.element)) return null;
    return [...new Set(atRank.map(s => s.element!))];
}

/** Tratti imposti a un incantesimo lanciato a quel rango: solo se OGNI fonte di quel rango ne impone (una fonte libera li toglie). */
export function getSummonSourceTraits(sources: readonly SummonSpellSource[], slug: string, rank: number): string[] | undefined {
    const atRank = sources.filter(s => s.slug === slug && s.ranks.includes(rank));
    if (atRank.length === 0 || atRank.some(s => !s.requiredTraits?.length)) return undefined;
    return atRank[0].requiredTraits!.filter(trait => atRank.every(s => s.requiredTraits!.includes(trait)));
}

/** La riga di incantesimo da cui si apre il selettore (assente = dalla tab Pet). */
export interface SummonPickerRow {
    slug: string;
    rank: number;
    /** Riga innata: c'e' solo quell'incantesimo. */
    lockSpell?: boolean;
    /** Il rango e' fissato dalla riga. */
    lockRank?: boolean;
    element?: SummonElement;
    requiredTraits?: string[];
}

/**
 * Fonti che il selettore offre: dalla tab Pet (nessuna riga) tutte quelle del personaggio; da una riga innata solo quella riga
 * (rango ed elemento fissati dalla fonte); da una riga normale tutte le fonti del personaggio (la riga non ne crea una: un incantesimo
 * solo nel libro del mago, non preparato, non si evoca).
 */
export function composePickerSpellSources(sources: readonly SummonSpellSource[], row?: SummonPickerRow): SummonSpellSource[] {
    const rule = row ? getSummonSpellRule(row.slug) : undefined;
    if (!row || !rule) return [...sources];
    const rank = Math.min(10, Math.max(rule.minRank, Math.floor(row.rank) || rule.minRank));
    const rowSource = (ranks: number[]): SummonSpellSource => ({ key: 'row', slug: row.slug, ranks, ...(row.element ? { element: row.element } : {}), ...(row.requiredTraits ? { requiredTraits: row.requiredTraits } : {}), origin: 'row' });
    if (row.lockSpell) return [rowSource(row.lockRank ? [rank] : sortedUnique([...getSummonSourceRanks(sources, row.slug), rank]))];
    // Una riga normale non e' una fonte da sola: conta solo se l'incantesimo e' davvero lanciabile (preparato, nel repertorio, focus, da oggetto)
    return [...sources];
}

// ------------------------------------------------------------------ famiglio nascosto

/** Mentre l'evocazione di Fearsome Familiar e' attiva il famiglio e' scambiato con l'elementale: nascosto. Quando l'impulso finisce (bandita, scaduta, non sostenuta) il famiglio riappare, anche prima del congedo. */
export function isFamiliarHiddenBySummon(character: Pick<Character, 'pets'>): boolean {
    return (character.pets ?? []).some(pet => isSummonPet(pet) && pet.data.sourceKind === 'feat' && pet.data.sourceId === FEARSOME_FAMILIAR_ID.slug && getSummonStatus(pet) === 'active');
}

/** Pet da mostrare come schede "normali" (fuori dalle creature evocate): senza le evocazioni e senza il famiglio nascosto. */
export function getVisiblePets(character: Pick<Character, 'pets'>): Pet[] {
    const hideFamiliar = isFamiliarHiddenBySummon(character);
    return (character.pets ?? []).filter(pet => pet.type !== 'summon' && !(hideFamiliar && pet.type === 'familiar'));
}
