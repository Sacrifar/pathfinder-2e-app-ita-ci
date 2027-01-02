/**
 * Stato e trasformazioni pure del pannello Incantesimi (lotto C5, estratte da SpellsPanel.tsx senza cambiare il comportamento).
 * Nessuno stato di modulo: ogni funzione riceve il personaggio (o lo storage) e restituisce il nuovo valore.
 * Il componente tiene l'evento (`stopPropagation`), gli avvisi e la chiamata a `onCharacterUpdate`, nello stesso ordine di prima.
 */

import type { Character } from '../types';
import type { ArchetypeSpellcastingEntry } from '../types/character';
import { setItemNoRetry } from './safeStorage';
import { applySpellshapesOnCast, consumeArmedSpellshape } from './spellshapeBar';
import { getPreparableSpellIds, getPreparationSource, castMiraculousSlot, prepareAltSpellInSlot, prepareSpellInSlot, isSpellInPreparationBook, repeatLastPreparation } from './preparedSlots';
import { hasCurriculumSlot, isCurriculumSpell } from './wizardCurriculumSlot';
import { getSecondSpellMode } from './wizardBond';
import { getDeityClericSpellNames } from './classSpellExtras';
import { getAvailableWizardSpellshapes, getWizardSpellshapeResistances, hasIrresistibleMagic } from './wizardSpellshape';
import { getSignatureRefusal } from './signatureSpellRules';
import { getSpells, type LoadedSpell } from '../data/pf2e-loader';
import { dirgeCantrips, keepReadyCantrips, updateArchetypeEntryOf, getSpellsKnownLimits, getValidKnownSpellIds, repertoireView } from './spellListData';
import { hasDeepLore, reservedDeepLoreSlot, versionsAfterLearningBase } from './deepLore';
import { getSpellByStoredId } from './spellSlug';
import { getFacelessTricksterSpells } from './facelessTrickster';
import { sorcererGiftRanks } from './sorcererCrossblood';
import { getMaxCastRank, getMaxSlotRank, getSpontaneousHeightenedSpells } from './spellHeightening';

/**
 * Ranghi comprimibili del repertorio (S11, D6). Si ricorda solo ciò che l'utente ha scelto (aperto/chiuso per rango, per personaggio);
 * senza scelta vale il predefinito: tutto aperto fino al livello 10, dal livello 11 solo il rango più alto (a L20 ogni rango
 * ripete tutte le versioni potenziate). Solo stato di interfaccia: slot, contatore, lancio e potenziamenti non dipendono da qui.
 * Scrittura con setItemNoRetry: non lancia e non alza l'avviso «salvataggio fallito» (è una comodità, come la barra laterale).
 */
export const RANK_OPEN_KEY = 'pf2e-spell-rank-open';
export type RankOpenChoices = Record<string, boolean>;
export const RANK_COMPRESS_FROM_LEVEL = 11;

export function readAllRankChoices(): Record<string, unknown> {
    try {
        const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(RANK_OPEN_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
    } catch {
        return {};
    }
}

export function readRankChoices(characterId: string): RankOpenChoices {
    const mine = readAllRankChoices()[characterId];
    if (!mine || typeof mine !== 'object' || Array.isArray(mine)) return {};
    return Object.fromEntries(Object.entries(mine as Record<string, unknown>).filter(([, v]) => typeof v === 'boolean')) as RankOpenChoices;
}

export function writeRankChoices(characterId: string, choices: RankOpenChoices): void {
    if (!characterId) return;
    try {
        setItemNoRetry(RANK_OPEN_KEY, JSON.stringify({ ...readAllRankChoices(), [characterId]: choices }));
    } catch {
        // la scelta vale per questa visita
    }
}

/**
 * Azioni scelte per incantesimo (Guarire, Ferire, Raffica di Forza: 1-3 azioni, QA giro H riga 10). Su mobile il pannello Incantesimi si smonta
 * cambiando tab: senza memoria la scelta «3 az.» tornava a 1. Per personaggio, come le altre scelte di interfaccia (stessa scrittura senza avviso).
 */
export const VARIANT_ACTIONS_KEY = 'pf2e-spell-variant-actions';
export type VariantActions = Record<string, number>;

function readAllVariantActions(): Record<string, unknown> {
    try {
        const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(VARIANT_ACTIONS_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
    } catch {
        return {};
    }
}

export function readVariantActions(characterId: string): VariantActions {
    const mine = readAllVariantActions()[characterId];
    if (!mine || typeof mine !== 'object' || Array.isArray(mine)) return {};
    return Object.fromEntries(Object.entries(mine as Record<string, unknown>).filter(([, v]) => v === 1 || v === 2 || v === 3)) as VariantActions;
}

export function writeVariantActions(characterId: string, actions: VariantActions): void {
    if (!characterId) return;
    try {
        setItemNoRetry(VARIANT_ACTIONS_KEY, JSON.stringify({ ...readAllVariantActions(), [characterId]: actions }));
    } catch {
        // la scelta vale per questa visita
    }
}

export function defaultRankOpen(rank: number, level: number, highestRank: number): boolean {
    // Dal livello 11 si apre il rango più alto; se è il 10 (lanciatori completi L19-20, un solo slot) si apre anche il 9
    return rank === 0 || level < RANK_COMPRESS_FROM_LEVEL || rank >= highestRank || (highestRank === 10 && rank === 9);
}

export function findArchetypeEntry(character: Character, slug: string | null): ArchetypeSpellcastingEntry | undefined {
    const sc = character.spellcasting;
    const all = [sc?.archetypeEntry, ...(sc?.archetypeEntries ?? [])].filter((e): e is ArchetypeSpellcastingEntry => !!e);
    return all.find(e => e.archetypeSlug === slug) ?? all[0];
}

export { updateArchetypeEntryOf };

/** La barra del Mago compare per un plasmaggio disponibile, una resistenza attiva, un promemoria o Magia Irresistibile: UNA condizione, letta anche dal titolo della barra generica */
export const wizardBarShown = (character: Character): boolean => getAvailableWizardSpellshapes(character).length > 0 || getWizardSpellshapeResistances(character).length > 0
    || !!character.wizardSpellshapeReminder || hasIrresistibleMagic(character);

// ── Incantesimi firma e versioni potenziate ───────────────────────────────

/** Un distintivo per rango, più quelli di Signature Spell Expansion (`signatureSpellRules`) */
export function canMakeSignatureSpell(character: Character, spellId: string): boolean {
    return getSignatureRefusal(character, spellId) === null;
}

/** Il personaggio con l'incantesimo firma attivato o tolto; `undefined` se va aggiunto ma il limite non lo permette (nessun cambiamento) */
export function toggleSignatureSpellOf(character: Character, spellId: string): Character | undefined {
    const current = character.spellcasting?.signatureSpells || [];
    let updated: string[];
    if (current.includes(spellId)) {
        updated = current.filter(id => id !== spellId);
    } else {
        if (!canMakeSignatureSpell(character, spellId)) return undefined;
        updated = [...current, spellId];
    }
    return { ...character, spellcasting: { ...character.spellcasting!, signatureSpells: updated } };
}

/**
 * Caselle vuote del gruppo di un rango: il limite meno i noti del rango e meno le versioni potenziate che occupano un posto del
 * repertorio (per un preparato tutte le voci aggiunte; senza blocco incantesimi si conta come un preparato).
 */
export function getEmptySpellCount(
    character: Character,
    rank: number,
    limit: number,
    knownCount: number,
    extraSpells: ReadonlyArray<{ id: string }> = [],
): number {
    const spellcasting = character.spellcasting;
    const repertoireExtras = extraSpells.filter(s => !spellcasting || spellcasting.spellcastingType === 'prepared'
        || spellcasting.heightenedSpells?.some(h => h.spellId === s.id && h.heightenedLevel === rank)).length;
    return Math.max(0, limit - knownCount - repertoireExtras - reservedDeepLoreSlot(character, rank));
}

/** Both pickers spend the same ordinary places. Count only learned versions
 * still shown by the panel, never a signature's free ranks or orphaned saves. */
export function fullDeepLoreRanks(character: Character): Set<number> {
    const full = new Set<number>();
    const sc = character.spellcasting;
    if (sc?.spellcastingType !== 'spontaneous' || sc.archetypeCasting || !hasDeepLore(character)) return full;
    const spells = getSpells();
    const ids = getValidKnownSpellIds(character, spells);
    const known = ids.map(getSpellByStoredId).filter((s): s is LoadedSpell => !!s);
    const limits = getSpellsKnownLimits(character, spells);
    const view = repertoireView(character, ids, limits);
    for (const [key, limit] of Object.entries(limits)) {
        const rank = Number(key);
        if (rank <= 0) continue;
        const versions = sc.heightenedSpells?.some(h => h.heightenedLevel === rank)
            ? getSpontaneousHeightenedSpells(view, known, rank) : [];
        if (!getEmptySpellCount(view, rank, limit, known.filter(s => (sc.spellRanks?.[s.id] ?? s.rank) === rank).length, versions)) full.add(rank);
    }
    return full;
}

/** Il personaggio con la versione potenziata aggiunta; `undefined` se già nota o senza posto. */
export function addHeightenedVersionOf(character: Character, spellId: string, heightenedLevel: number): Character | undefined {
    const current = character.spellcasting?.heightenedSpells || [];
    if (fullDeepLoreRanks(character).has(heightenedLevel)) return undefined;
    if (current.some(h => h.spellId === spellId && h.heightenedLevel === heightenedLevel)) return undefined;
    return { ...character, spellcasting: { ...character.spellcasting!, heightenedSpells: [...current, { spellId, heightenedLevel }] } };
}

/** Only the placed rank is being swapped. Other learned ranks have their own cost. */
export function withoutRepertoireBase(character: Character, spellId: string) {
    const sc = character.spellcasting!;
    const placed = sc.spellRanks?.[spellId];
    const versions = sc.heightenedSpells?.filter(h => h.spellId !== spellId || h.heightenedLevel !== placed);
    const next = versions?.filter(h => h.spellId === spellId && !h._esotericPolymath)
        .sort((a, b) => a.heightenedLevel - b.heightenedLevel)[0];
    if (!next) return withoutDedicationSpell(sc, spellId, sorcererGiftRanks(character).has(spellId));
    return {
        spellRanks: { ...sc.spellRanks, [spellId]: next.heightenedLevel },
        heightenedSpells: versions?.filter(h => h !== next),
    };
}

export function removeHeightenedVersionOf(character: Character, spellId: string, heightenedLevel: number): Character {
    const current = character.spellcasting?.heightenedSpells || [];
    return {
        ...character,
        spellcasting: { ...character.spellcasting!, heightenedSpells: current.filter(h => !(h.spellId === spellId && h.heightenedLevel === heightenedLevel)) },
    };
}

// ── Browser degli incantesimi: cosa fa «Impara / Prepara / Lancia» ──────────

/** Dove finisce l'incantesimo scelto nel browser: dipende dalla tab, dal bersaglio (classe/archetipo) e dallo slot in preparazione */
export interface BrowserAddContext {
    activeSubTab: string;
    browserTarget: 'class' | 'archetype';
    browserArchetypeSlug: string | null;
    /** Un lanciatore preparato riempie uno slot dal browser */
    slotMode: boolean;
    browserMiraculous: boolean;
    browserSlotRank: number | null;
    browserSlotIndex: number | null;
    browserSlotAlt: boolean;
    /** Modalita' del secondo incantesimo dello slot (`getSecondSpellMode`), se c'e' */
    altMode: string | null;
}

export function spellNameSlug(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Lowercased ids/slugs of the spells a book caster can prepare from (known spells + wizard spellbook) */
export function getRepertoireKeys(character: Character): Set<string> {
    return new Set(getPreparableSpellIds(character).map(x => x.toLowerCase()));
}

type BrowserSpell = Pick<LoadedSpell, 'id' | 'name' | 'rank' | 'isRitual'>;

/** Player Core, Learned Spells: un libro può registrare una formula in anticipo.
 * Un repertorio spontaneo riceve solo incantesimi della progressione della sua voce. */
export function repertoireFilter(character: Character, target: 'class' | 'archetype', slug: string | null) {
    const entry = target === 'archetype' ? findArchetypeEntry(character, slug) : undefined;
    const caster = entry ?? character.spellcasting;
    const max = getMaxSlotRank(entry ? { spellcasting: entry } : character);
    const dirge = dirgeCantrips(character, entry);
    const fullBook = dirge && dirge.bookLimit > 0 && dirge.known.length >= dirge.bookLimit;
    // Also protect the general Add button, which can bypass an empty row.
    const fullRanks = entry ? new Set<number>() : fullDeepLoreRanks(character);
    const forms = entry || character.spellcasting?.archetypeCasting ? getFacelessTricksterSpells(character, entry) : [];
    return (spell: BrowserSpell | LoadedSpell) => !spell.isRitual && !(fullBook && spell.rank === 0)
        && !forms.some(s => s.id === spell.id)
        && !fullRanks.has(spell.rank) && (caster?.spellcastingType !== 'spontaneous'
        || spell.rank <= max || (!entry && 'traits' in spell && spell.rank <= getMaxCastRank(character, spell)));
}

/** Il personaggio dopo aver aggiunto `spell` dal browser nel posto giusto (rituali, archetipo, lancio miracoloso, slot preparato o incantesimi noti) */
export function addBrowserSpellTo(character: Character, spell: BrowserSpell, ctx: BrowserAddContext): Character {
    if (ctx.activeSubTab === 'rituals') {
        const currentRituals = character.spellcasting?.rituals || [];
        const updatedRituals = currentRituals.includes(spell.id) ? currentRituals : [...currentRituals, spell.id];
        return { ...character, spellcasting: { ...character.spellcasting!, rituals: updatedRituals } };
    }
    const loaded = getSpellByStoredId(spell.id);
    const target = ctx.browserTarget === 'archetype' ? findArchetypeEntry(character, ctx.browserArchetypeSlug) : undefined;
    if (!ctx.slotMode && loaded?.rank === 0 && dirgeCantrips(character, target)?.known.some(s => s.id === loaded.id)) return character;
    if (!repertoireFilter(character, ctx.browserTarget, ctx.browserArchetypeSlug)(loaded ?? spell)) return character;
    if (target) {
        return updateArchetypeEntryOf(character, target.archetypeSlug, e => ({
            ...e,
            knownSpells: e.knownSpells.includes(spell.id) ? e.knownSpells : [...e.knownSpells, spell.id],
        }));
    }
    if (ctx.slotMode && ctx.browserMiraculous) {
        // Miraculous Possibility: cast the chosen spell from the designated slot
        return castMiraculousSlot(character, ctx.browserSlotRank!, ctx.browserSlotIndex!, spell.id, spell.rank, getDeityClericSpellNames);
    }
    if (ctx.slotMode) {
        // Prepare in the chosen slot; a spell from outside the repertoire (full list) is also learned into it
        const next = ctx.browserSlotAlt
            ? prepareAltSpellInSlot(character, ctx.browserSlotRank!, ctx.browserSlotIndex!, spell.id, spell.rank, ctx.altMode === 'combination', getSecondSpellMode)
            : prepareSpellInSlot(character, ctx.browserSlotRank!, ctx.browserSlotIndex!, spell.id, spell.rank);
        if (next === character) return character;
        const keys = getRepertoireKeys(character);
        const inRepertoire = keys.has(spell.id.toLowerCase()) || keys.has(spellNameSlug(spell.name));
        if (getPreparationSource(character) === 'book' && !inRepertoire) {
            return { ...next, spellcasting: { ...next.spellcasting!, knownSpells: [...next.spellcasting!.knownSpells, spell.id] } };
        }
        return next;
    }
    // Add to knownSpells; never learn the same spell twice (cantrips included)
    const currentKnown = character.spellcasting?.knownSpells || [];
    const updatedKnownSpells = currentKnown.includes(spell.id) ? currentKnown : [...currentKnown, spell.id];
    // Learning a spell already supplied by an item makes it independent of the item.
    const items = character.spellcasting?.itemGrantedSpells;
    // Keep a newly learned base rank when the higher gift goes dormant. The gift itself is derived.
    const grants = character.spellcasting?.grantedSpells;
    const gifts = grants?.includes(spell.id) && sorcererGiftRanks(character).get(spell.id);
    const { [spell.id]: placed, ...spellRanks } = character.spellcasting?.spellRanks ?? {};
    const relearn = placed > spell.rank && currentKnown.includes(spell.id) && !grants?.includes(spell.id)
        && character.spellcasting?.spellcastingType === 'spontaneous';
    const versions = versionsAfterLearningBase(character, spell.id);
    const restoreVersion = relearn && !versions?.some(h => h.spellId === spell.id && h.heightenedLevel === placed);
    const heightenedSpells = restoreVersion ? [...(versions ?? []), { spellId: spell.id, heightenedLevel: placed }] : versions;
    const next = { ...character, spellcasting: {
        ...character.spellcasting!, knownSpells: updatedKnownSpells,
        ...(items?.includes(spell.id) && { itemGrantedSpells: items.filter(id => id !== spell.id) }),
        ...(gifts && gifts.every(rank => rank > spell.rank) && { grantedSpells: grants?.filter(id => id !== spell.id) }),
        ...(heightenedSpells && { heightenedSpells }),
        ...(relearn && { spellRanks }),
    } };
    return loaded?.rank === 0 ? keepReadyCantrips(character, next) : next;
}

// ── Preparazione giornaliera ───────────────────────────────────────────────

/**
 * «Ripeti ultima preparazione»: riapplica la preparazione salvata e dice cosa non si e' potuto ripristinare («nome (rango)»).
 * `getSpellFromSlug` risolve id o slug nell'incantesimo; per i lanciatori da libro conta solo cio' che e' nel libro.
 */
export function repeatPreparationOf(
    character: Character,
    getSpellFromSlug: (id: string) => LoadedSpell | undefined,
    language: string,
): { character: Character; names: string[] } {
    const book = getPreparationSource(character) === 'book';
    const isAvailable = (id: string) => {
        const spell = getSpellFromSlug(id);
        return !!spell && (!book || isSpellInPreparationBook(character, spell));
    };
    const { character: next, skipped } = repeatLastPreparation(character, isAvailable, {
        hasCurriculumSlot: rank => hasCurriculumSlot(character, rank),
        isCurriculumSpell: id => isCurriculumSpell(character, id),
    });
    const names = skipped.map(s => {
        const spell = getSpellFromSlug(s.spellId);
        return `${(language === 'it' ? spell?.nameIt : undefined) || spell?.name || s.spellId} (${s.rank})`;
    });
    return { character: next, names };
}

// ── Slot ristretti (Fonte Divina del Chierico, Conjurer of Corpses) ────────

/** Uno slot ristretto in meno (e il suo rango); `undefined` se non c'è nulla da spendere */
function spendRestrictedSlot(character: Character, index: number): { character: Character; rank: number } | undefined {
    const spellcasting = character.spellcasting!;
    const list = spellcasting.restrictedSlots || [];
    const slot = list[index];
    if (!slot || slot.used >= slot.max) return undefined;
    const next = list.map((sl, i) => i === index ? { ...sl, used: sl.used + 1 } : sl);
    return { character: { ...character, spellcasting: { ...spellcasting, restrictedSlots: next } }, rank: slot.rank };
}

/** Il personaggio con uno slot ristretto speso (e lo spellshape generico armato consumato); `undefined` se non c'è nulla da spendere */
export function consumeRestrictedSlotOf(character: Character, index: number): Character | undefined {
    // Uno slot ristretto si spende solo lanciando da esso: lo spellshape generico armato si consuma (ripristinare non riarma nulla)
    const spent = spendRestrictedSlot(character, index);
    return spent && consumeArmedSpellshape(spent.character);
}

/** «Lancia» dalla riga di un incantesimo dello slot ristretto: come sopra, ma gli spellshape sanno quale incantesimo e a che rango */
export function castRestrictedSlotOf(character: Character, index: number, spell: LoadedSpell): Character | undefined {
    const spent = spendRestrictedSlot(character, index);
    return spent && applySpellshapesOnCast(spent.character, spell, spent.rank);
}

export function restoreRestrictedSlotOf(character: Character, index: number): Character | undefined {
    const spellcasting = character.spellcasting!;
    const list = spellcasting.restrictedSlots || [];
    const slot = list[index];
    if (!slot || slot.used <= 0) return undefined;
    const next = list.map((sl, i) => i === index ? { ...sl, used: sl.used - 1 } : sl);
    return { ...character, spellcasting: { ...spellcasting, restrictedSlots: next } };
}

// ── Incantesimi d'archetipo ─────────────────────────────────────────────────

/** Icona libera: spende uno slot; usata: ne ripristina uno. Spendere consuma lo spellshape generico armato, ripristinare mai. `undefined` se il rango non ha slot */
export function toggleArchetypeSlotOf(character: Character, entry: ArchetypeSpellcastingEntry, rank: number, free: boolean): Character | undefined {
    const slot = entry.spellSlots[rank];
    if (!slot) return undefined;
    const used = free ? Math.min(slot.max, slot.used + 1) : Math.max(0, slot.used - 1);
    const updated = updateArchetypeEntryOf(character, entry.archetypeSlug, e => ({ ...e, spellSlots: { ...e.spellSlots, [rank]: { ...slot, used } } }));
    return free && slot.used < slot.max ? consumeArmedSpellshape(updated) : updated;
}

/** Removing the last learned rank also clears the signature unless a bloodline still grants the spell. */
export function withoutDedicationSpell(entry: ArchetypeSpellcastingEntry | NonNullable<Character['spellcasting']>, spellId: string, hasGift = false) {
    const matches = (id: string) => id === spellId || getSpellByStoredId(id)?.id === spellId;
    const { [spellId]: _gone, ...spellRanks } = entry.spellRanks ?? {};
    return {
        knownSpells: entry.knownSpells.filter(id => !matches(id)),
        ...(entry.spellRanks && { spellRanks }),
        ...(entry.signatureSpells && !hasGift && { signatureSpells: entry.signatureSpells.filter(id => !matches(id)) }),
        ...(entry.heightenedSpells && { heightenedSpells: entry.heightenedSpells.filter(h => !matches(h.spellId)) }),
    };
}

export function removeArchetypeSpellOf(character: Character, entry: ArchetypeSpellcastingEntry, spellId: string): Character {
    return updateArchetypeEntryOf(character, entry.archetypeSlug, e => {
        const saved = e.preparedSlots?.[0];
        const matches = (id: string | null) => id === spellId || getSpellByStoredId(id)?.id === spellId;
        const daily = !saved?.length && dirgeCantrips(character, e);
        const prepared = daily && daily.prepared.some(s => matches(s.id))
            ? daily.slots.map(s => ({ spellId: s?.id ?? null })) : saved;
        return { ...e, ...withoutDedicationSpell(e, spellId),
            ...(prepared && { preparedSlots: { ...e.preparedSlots, 0: prepared.map(s => matches(s.spellId) ? { spellId: null } : s) } }) };
    });
}

/** Mette un incantesimo noto a un rango più alto (potenziato); il rango base toglie l'override */
export function setArchetypeSpellRankOf(character: Character, entry: ArchetypeSpellcastingEntry, spell: Pick<LoadedSpell, 'id' | 'rank'>, rank: number): Character {
    return updateArchetypeEntryOf(character, entry.archetypeSlug, e => {
        const { [spell.id]: _old, ...rest } = e.spellRanks ?? {};
        return { ...e, spellRanks: rank > spell.rank ? { ...rest, [spell.id]: rank } : rest };
    });
}
