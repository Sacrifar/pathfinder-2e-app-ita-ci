/**
 * Costruttore delle fixture QA di `scripts/qa/fixtures/Q*.json` (lista QA «Seguiti finali 2»).
 *
 * Ogni personaggio e' una SPECIFICA (dati, in `qaFixtures*.ts`): classe, stirpe, talenti, oggetti, stato di classe. `buildQaFixture` la trasforma in un
 * `Character` come lo costruirebbe l'app (initializer degli incantatori + `recalculateCharacter`), con id, date e `instanceId` fissi: lo stesso input
 * da' sempre lo stesso JSON, quindi il test puo' confrontare «file salvato = file rigenerato». Un PG seminato nel browser NON viene ricalcolato
 * all'apertura (QA-PLAYBOOK): il file deve gia' essere assestato, ed e' quello che il test verifica.
 *
 * `featId` e' lo SLUG (come le altre fixture e `derive-fixture`); `idForm: 'raw'` salva l'`_id` Foundry (famiglia «salvataggio con _id»).
 * Un talento in slot 'archetype' e' attivo solo con Archetipo Gratuito acceso: la specifica dichiara `freeArchetype` e il test controlla entrambi gli stati.
 *
 * Niente stato di modulo (vitest gira con `isolate: false`): ogni chiamata ricostruisce tutto.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEmptyCharacter, migrateCharacter } from '../../types';
import type { AbilityName, Character, CharacterFeat, EquippedItem } from '../../types';
import { ancestries, backgrounds, getHeritagesForAncestry } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../../data/classSpecializations';
import { getArmor, getFeats, getGear, getShields, getSpells, getWeapons } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from '../spellcastingInitializer';
import { applyGrantedFeats } from '../featSelection';
import { parseGrantedItems } from '../featChoiceParsing';
import { createCustomEquippedItem, emptyCustomItemForm } from '../customItems';
import { equipAndInvestArmor } from '../../components/desktop/InvestToggleLogic';
import { equipShieldFromInventory } from '../defenseEquip';
import { setSpellheartAffix } from '../spellheartAffix';
import { itemKey } from '../equipmentInstance';
import { scrollInfo } from '../scrolls';

export type QaSlot = 'class' | 'ancestry' | 'general' | 'skill' | 'archetype' | 'heritage' | 'impulse';

export interface QaFeatSpec {
    /** Nome inglese del talento (come nei dati Foundry) */
    feat: string;
    /** Livello dello slot in cui il talento e' preso. Senza: il livello del talento (alzato al primo slot libero dello stesso tipo, ai livelli pari per i talenti di classe) */
    level?: number;
    /** Slot: default 'class'. 'heritage' = talento di stirpe concesso dal retaggio (livello 1) */
    slot?: QaSlot;
    /** Independent pick, e.g. a fixture exercising only an innate spell. */
    customSlot?: boolean;
    choices?: string[];
    choiceMap?: Record<string, string>;
    grantedBy?: string;
    /** 'raw': salva l'`_id` Foundry (famiglia ID) invece dello slug */
    idForm?: 'slug' | 'raw';
}

export interface QaItemSpec {
    name: string;
    kind: 'weapon' | 'armor' | 'shield' | 'gear' | 'custom';
    /** Solo `kind: 'custom'`: oggetto personalizzato che concede incantesimi (innati, indossato e investito); `spell` = nome inglese */
    grants?: Array<{ spell: string; rank?: number; frequency: 'at-will' | 'once-per-day' | 'twice-per-day' | 'three-per-day' | 'once-per-week' | 'twice-per-week' | 'once-per-hour' | 'constant'; tradition?: 'arcane' | 'divine' | 'occult' | 'primal' }>;
    /** Armi: mani (1 o 2). Senza: riposta */
    hands?: 1 | 2;
    /** Armatura/scudo: equipaggiati. Oggetti: indossato + investito */
    equip?: boolean;
    quantity?: number;
    runes?: Record<string, unknown>;
    /** Solo `kind: 'gear'`: l'incantesimo scelto sull'oggetto (nome inglese): bacchetta generica (`wand.spellId`) o pergamena generica (`scroll.spellId`) */
    heldSpell?: string;
    /** Solo `kind: 'gear'`: la scelta fatta sull'oggetto che concede incantesimi (`spellGrant.selectedChoice`) */
    grantChoice?: string;
    /** Cuore incantato: il nome della voce di `items` (armatura o arma) a cui è applicato, come fa il menu dell'oggetto */
    affixTo?: string;
}

export interface QaSpec {
    /** Nome del file in `scripts/qa/fixtures` (senza estensione) */
    file: string;
    /** Numero progressivo dell'id: `qa<serie>-0000-4000-8000-0000000000<nn>` */
    no: number;
    name: string;
    cls: string;
    level: number;
    ancestry?: string;
    heritage?: string;
    background?: string;
    /** `classSpecializationId` (stirpe, dottrina, ordine...) */
    specialization?: string;
    /** Quattro aumenti liberi + ai livelli 5/10/15/20 (default: for, des, cos, sag) */
    boosts?: AbilityName[];
    classKey?: AbilityName;
    feats?: QaFeatSpec[];
    items?: QaItemSpec[];
    /** `variantRules.freeArchetype` come salvato (default: false) */
    freeArchetype?: boolean;
    /** Incantesimi: noti/repertorio e preparati per rango (nomi inglesi) */
    spells?: { known?: string[]; prepared?: Record<number, string[]> };
    /** Parte da un altro file di `scripts/qa/fixtures` (es. Cineta/Automa di Taren): classe, ascendenza, scelte del piano restano; `feats`/`items` si AGGIUNGONO */
    base?: string;
    /** Con `base`: talenti (slug) da togliere dalla base */
    removeFeats?: string[];
    /** Campi in piu' (stato di classe, divinita', scelte): applicati dopo la costruzione di base, prima dell'ultimo ricalcolo */
    patch?: Partial<Character> | ((c: Character) => Partial<Character>);
    /** `skillIncreases` (livello -> abilita') */
    skillIncreases?: Record<number, string>;
    /** Talenti (nomi) che devono essere EFFETTIVI cosi' come salvati */
    effective?: string[];
    /** Talenti (nomi) che devono essere NON effettivi come salvati (archetipo senza FA, sopra il livello): il test controlla poi lo stato che li accende */
    inactive?: string[];
    /** Numeri chiave (expect) presi dai report/dalla lista QA, valutati sul file salvato */
    check?: (c: Character) => void;
    /** La fixture e' INGOMBRATA per peso (Maldestro 1, −3 m) di proposito: senza questo il test controlla che `encumberedByBulk` sia falso */
    encumbered?: boolean;
    /** Testo breve per il README: righe della lista QA che il PG copre */
    note?: string;
}

const FIXED_DATE = '2026-11-19T12:00:00.000Z';
const DEFAULT_BOOSTS: AbilityName[] = ['str', 'dex', 'con', 'wis'];

function byName<T extends { name: string }>(list: T[], name: string, what: string): T {
    const found = list.find(x => x.name === name);
    if (!found) {
        const word = name.split(/[\s,'-]+/).filter(w => w.length > 3)[0]?.toLowerCase() ?? name.toLowerCase();
        const similar = list.filter(x => x.name.toLowerCase().includes(word)).slice(0, 8).map(x => x.name);
        const near = what === 'retaggio' || what === 'ascendenza' ? list.map(x => x.name).slice(0, 25) : similar;
        throw new Error(`qaFixture: ${what} «${name}» non trovato (simili: ${near.join(', ') || 'nessuno'})`);
    }
    return found;
}

export function qaFeat(name: string) {
    return byName(getFeats(), name, 'talento');
}

/** La voce di talento e' quel talento (slug o `_id` Foundry: il file salva l'uno o l'altro) */
export function qaFeatIs(entry: { featId: string }, name: string): boolean {
    const feat = qaFeat(name);
    return entry.featId === feat.id || entry.featId === feat.rawId;
}

/** Slot disponibili per tipo (livelli): classe 1 e pari, stirpe 1/5/9/13/17, generale 3/7/11/15/19, abilita' pari */
function slotLevels(slot: QaSlot, characterLevel: number): number[] {
    const all = Array.from({ length: characterLevel }, (_, i) => i + 1);
    if (slot === 'ancestry' || slot === 'heritage') return all.filter(l => l === 1 || (l - 1) % 4 === 0);
    if (slot === 'general') return all.filter(l => l >= 3 && (l - 3) % 4 === 0);
    if (slot === 'skill') return all.filter(l => l % 2 === 0);
    if (slot === 'impulse') return all; // gli impulsi del Cinetista stanno al livello del talento
    return all.filter(l => l === 1 || l % 2 === 0); // class, archetype
}

/** Livello dello slot per un talento senza livello esplicito: il primo slot libero dello stesso tipo non sotto il livello del talento */
function resolveLevels(specs: QaFeatSpec[], characterLevel: number): number[] {
    const used = new Map<string, Set<number>>();
    return specs.map(spec => {
        if (spec.level !== undefined) return spec.level;
        const slot = spec.slot ?? 'class';
        const key = slot === 'heritage' ? 'ancestry' : slot;
        const taken = used.get(key) ?? new Set<number>();
        used.set(key, taken);
        const min = Number(qaFeat(spec.feat).level) || 1;
        const slots = slotLevels(slot, Math.max(characterLevel, min + 20));
        const level = slots.find(l => l >= min && !taken.has(l)) ?? min;
        taken.add(level);
        return level;
    });
}

/** Id di un incantesimo dal nome inglese (per `choices: ['spell:Fireball']` e per i libri degli incantatori) */
export function qaSpellId(name: string): string {
    return byName(getSpells(), name, 'incantesimo').id;
}

const resolveChoice = (ch: string) => (ch.startsWith('spell:') ? qaSpellId(ch.slice(6)) : ch);

function featEntry(spec: QaFeatSpec, level: number): CharacterFeat {
    const feat = qaFeat(spec.feat);
    const slot = spec.slot ?? 'class';
    const sourceBySlot: Record<QaSlot, CharacterFeat['source']> = { class: 'class', ancestry: 'ancestry', general: 'general', skill: 'skill', archetype: 'class', heritage: 'heritage', impulse: 'class' };
    return {
        featId: spec.idForm === 'raw' ? (feat.rawId || feat.id) : feat.id,
        level,
        source: spec.grantedBy ? 'bonus' : sourceBySlot[slot], // un figlio concesso da un'altra voce e' `source: 'bonus'` + `grantedBy` (come lo scrive l'app)
        slotType: slot === 'heritage' ? 'ancestry' : slot,
        ...(spec.customSlot ? { customSlot: true } : {}),
        ...(spec.choices ? { choices: spec.choices.map(resolveChoice) } : {}),
        ...(spec.choiceMap ? { choiceMap: spec.choiceMap } : {}),
        ...(spec.grantedBy ? { grantedBy: spec.grantedBy } : {}),
    } as CharacterFeat;
}

/**
 * Lista dei talenti della specifica + i figli che l'app concede quando si sceglie un talento (GrantItem: Titan Wrestler dal Lottatore,
 * Additional Lore dal Cavaliere Aquila...): stesso `applyGrantedFeats` della selezione (featSelection.ts). Una voce con `grantedBy` esplicito
 * nella specifica e' un figlio scritto a mano e non ne concede altri.
 */
function featList(character: Character, start: CharacterFeat[], specs: QaFeatSpec[], levels: number[]): CharacterFeat[] {
    let feats = [...start];
    specs.forEach((s, i) => {
        const entry = featEntry(s, levels[i]);
        feats = [...feats, entry];
        if (s.grantedBy) return;
        const loaded = qaFeat(s.feat);
        feats = applyGrantedFeats({ ...character, feats }, feats, loaded, parseGrantedItems(loaded), s.choiceMap, levels[i], entry.slotType, undefined);
    });
    return feats;
}

function itemEntry(spec: QaItemSpec, index: number, character: Character): EquippedItem {
    const instanceId = `qa-${index}`;
    if (spec.kind === 'custom') {
        // Come lo crea l'app (createCustomEquippedItem), con id fissi per il confronto «file salvato = rigenerato»
        const made = createCustomEquippedItem({
            ...emptyCustomItemForm(), name: spec.name, investable: true,
            grantedSpells: (spec.grants ?? []).map(g => ({ spellId: qaSpellId(g.spell), frequency: g.frequency, ...(g.rank !== undefined ? { rank: g.rank } : {}), ...(g.tradition ? { tradition: g.tradition } : {}) })),
        });
        return { ...made, id: `custom-qa-${index}`, instanceId, worn: true, invested: true };
    }
    const base = (loaded: { id: string; name: string; bulk?: unknown }): EquippedItem => ({
        id: loaded.id, instanceId, name: loaded.name,
        bulk: typeof loaded.bulk === 'number' ? loaded.bulk : (loaded.bulk === 'L' ? 0.1 : Number(loaded.bulk) || 0),
        ...(spec.quantity ? { quantity: spec.quantity } : {}),
        ...(spec.runes ? { runes: spec.runes as never } : {}),
    });
    if (spec.kind === 'weapon') {
        const w = byName(getWeapons(), spec.name, 'arma');
        return { ...base(w), ...(spec.hands ? { wielded: { hands: spec.hands } } : {}) };
    }
    // Armatura e scudo entrano in inventario; equipaggiamento, investitura e armorClass li fa `equipQaItems` con le funzioni dell'app
    if (spec.kind === 'armor') return base(byName(getArmor(), spec.name, 'armatura'));
    if (spec.kind === 'shield') return base(byName(getShields(), spec.name, 'scudo'));
    const g = byName(getGear(), spec.name, 'oggetto');
    // L'incantesimo scelto sull'oggetto, come lo salva l'app: la pergamena generica in `scroll`, la bacchetta generica in `wand`
    const held = spec.heldSpell ? { spellId: qaSpellId(spec.heldSpell) } : undefined;
    const heldState = held ? (scrollInfo(g.name) ? { scroll: held } : { wand: held }) : {};
    const choice = spec.grantChoice ? { spellGrant: { selectedChoice: spec.grantChoice } as EquippedItem['spellGrant'] } : {};
    return { ...base(g), ...heldState, ...choice, ...(spec.equip ? { worn: true, invested: true } : {}), ...(character ? {} : {}) };
}

/**
 * Equipaggia armatura e scudo delle `items` con le STESSE funzioni dell'app: `equipAndInvestArmor` (equipaggia dall'inventario, scrive armorClass con bonus e Des max
 * dell'armatura e la investe se investibile e nel limite) ed `equipShieldFromInventory` (PF e stato dello scudo; gli scudi NON si investono da soli, come nell'app).
 * `first` = indice della prima voce delle `items` nell'inventario.
 */
function equipQaItems(character: Character, spec: QaSpec, first: number): Character {
    let c = character;
    (spec.items ?? []).forEach((item, i) => {
        if (!item.equip) return;
        const entry = c.equipment[first + i];
        if (item.kind === 'armor') {
            const a = byName(getArmor(), item.name, 'armatura');
            c = equipAndInvestArmor(c, a, itemKey(entry)).character;
        } else if (item.kind === 'shield') {
            c = equipShieldFromInventory(c, byName(getShields(), item.name, 'scudo'), itemKey(entry));
        }
    });
    (spec.items ?? []).forEach((item, i) => {
        if (!item.affixTo) return;
        const host = (spec.items ?? []).findIndex(other => other.name === item.affixTo);
        c = setSpellheartAffix(c, itemKey(c.equipment[first + i]), itemKey(c.equipment[first + host]));
    });
    return c;
}

/** Variante di un altro file di fixture (stessa idea di `derive-fixture`, ma ricalcolata e con le stesse verifiche) */
function buildFromBase(spec: QaSpec): Character {
    const parsed = JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', spec.base!), 'utf8'));
    const base = migrateCharacter(Array.isArray(parsed) ? parsed[0] : parsed);
    const remove = new Set(spec.removeFeats ?? []);
    const specs = spec.feats ?? [];
    const levels = resolveLevels(specs, spec.level);
    const existing = (base.equipment ?? []).length;
    let c: Character = {
        ...base,
        id: `qa${String(spec.no).padStart(6, '0')}-0000-4000-8000-${String(spec.no).padStart(12, '0')}`,
        name: spec.name,
        level: spec.level,
        feats: featList(base, (base.feats ?? []).filter(f => !remove.has(f.featId)), specs, levels),
        equipment: [...(base.equipment ?? []), ...(spec.items ?? []).map((item, i) => itemEntry(item, existing + i, base))],
        ...(spec.freeArchetype !== undefined ? { variantRules: { ...base.variantRules, freeArchetype: spec.freeArchetype } } : {}),
        createdAt: FIXED_DATE,
        updatedAt: FIXED_DATE,
    } as Character;
    c = equipQaItems(c, spec, existing);
    if (spec.patch) c = { ...c, ...(typeof spec.patch === 'function' ? spec.patch(c) : spec.patch) };
    c = recalculateCharacter(migrateCharacter(c));
    return { ...c, createdAt: FIXED_DATE, updatedAt: FIXED_DATE };
}

/** `classSpecializationId` da id oppure da nome inglese (stirpe, dottrina, causa, elemento...) tra le opzioni della classe */
function resolveSpecialization(cls: string, ref: string): string {
    const options = (CLASS_SPECIALIZATIONS_BY_NAME[cls] ?? []).flatMap(group => group.options ?? []);
    const found = options.find(o => o.id === ref) ?? options.find(o => o.name === ref);
    if (!found) throw new Error(`qaFixture: specializzazione «${ref}» di ${cls} non trovata (opzioni: ${options.map(o => `${o.name}=${o.id}`).slice(0, 14).join(', ')})`);
    return found.id;
}

const ALL_ABILITIES: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

/**
 * Aumenti di caratteristica del 1° livello spesi in modo legale (Player Core): gli aumenti LIBERI della stirpe (2 per l'umano, 1 per le stirpi con aumenti
 * fissi, mai su un'altra caratteristica gia' aumentata o con difetto dalla stirpe, tutti diversi) e quelli del background (il primo tra le due
 * opzioni del background, il secondo libero e diverso). Quelli fissi e i difetti della stirpe li applica il ricalcolo dai dati.
 */
function legalStartingBoosts(spec: QaSpec, ancestry: { abilityBoosts?: readonly string[]; abilityFlaws?: readonly string[] }, background: { abilityBoosts?: readonly string[] }): { ancestry: AbilityName[]; background: AbilityName[] } {
    const key = spec.classKey ?? 'str';
    const preferred = [key, ...(spec.boosts ?? DEFAULT_BOOSTS), ...ALL_ABILITIES];
    const fixed = (ancestry.abilityBoosts ?? []).filter(b => b !== 'free') as AbilityName[];
    const flaws = (ancestry.abilityFlaws ?? []) as AbilityName[];
    const freeSlots = (ancestry.abilityBoosts ?? []).length - fixed.length;
    const free: AbilityName[] = [];
    for (const a of preferred) if (free.length < freeSlots && !free.includes(a) && !fixed.includes(a) && !flaws.includes(a)) free.push(a);
    const options = (background.abilityBoosts ?? []).filter(b => b !== 'free') as AbilityName[];
    const first = options.length > 0 ? (options.includes(key) ? key : options[0]) : preferred[0];
    const second = preferred.find(a => a !== first) as AbilityName;
    return { ancestry: free, background: [first, second] };
}

/** Costruisce la fixture: stato base, poi (con `patch`) stato di classe, ricalcolo finale. Puro e deterministico. */
export function buildQaFixture(spec: QaSpec): Character {
    if (spec.base) return buildFromBase(spec);
    const ancestry = byName(ancestries, spec.ancestry ?? 'Human', 'ascendenza');
    const heritage = spec.heritage ? byName(getHeritagesForAncestry(ancestry.id), spec.heritage, 'lignaggio') : undefined;
    const background = byName(backgrounds, spec.background ?? 'Acolyte', 'background');
    const classId = getClassIdByName(spec.cls);
    if (!classId) throw new Error(`qaFixture: classe «${spec.cls}» non trovata`);
    const boosts = spec.boosts ?? DEFAULT_BOOSTS;
    const levelUp: Record<number, AbilityName[]> = {};
    for (const lvl of [5, 10, 15, 20]) if (spec.level >= lvl) levelUp[lvl] = boosts;
    const empty = createEmptyCharacter();
    let c: Character = {
        ...empty,
        id: `qa${String(spec.no).padStart(6, '0')}-0000-4000-8000-${String(spec.no).padStart(12, '0')}`,
        name: spec.name,
        ancestryId: ancestry.id,
        ...(heritage ? { heritageId: heritage.id } : {}),
        backgroundId: background.id,
        classId,
        level: spec.level,
        ...(spec.specialization ? { classSpecializationId: resolveSpecialization(spec.cls, spec.specialization) } : {}),
        abilityBoosts: { ...legalStartingBoosts(spec, ancestry, background), class: spec.classKey ?? 'str', free: boosts, levelUp },
        skillIncreases: spec.skillIncreases ?? {},
        feats: [],
        variantRules: { ...empty.variantRules, freeArchetype: !!spec.freeArchetype },
        createdAt: FIXED_DATE,
        updatedAt: FIXED_DATE,
    } as Character;
    // le concessioni dei talenti si calcolano sul PG gia' con classe, stirpe, background e livello (come nell'app), non su uno vuoto
    { const specs = spec.feats ?? []; c = { ...c, feats: featList(c, [], specs, resolveLevels(specs, spec.level)) }; }
    c = { ...c, equipment: (spec.items ?? []).map((item, i) => itemEntry(item, i, c)) };
    c = equipQaItems(c, spec, 0);
    c = recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass(c)));
    if (spec.spells && c.spellcasting) {
        const id = (n: string) => byName(getSpells(), n, 'incantesimo').id;
        const prepared = spec.spells.prepared ? Object.fromEntries(Object.entries(spec.spells.prepared).map(([rank, names]) => [rank, names.map(n => ({ spellId: id(n) }))])) : undefined;
        c = {
            ...c,
            spellcasting: {
                ...c.spellcasting,
                ...(spec.spells.known ? { knownSpells: spec.spells.known.map(id) } : {}),
                ...(prepared ? { preparedSlots: prepared as never } : {}),
            },
        };
    }
    if (spec.patch) c = { ...c, ...(typeof spec.patch === 'function' ? spec.patch(c) : spec.patch) };
    // Come lo salva l'app: caricamento (migrateCharacter) e poi ricalcolo; un PG seminato non viene ricalcolato all'apertura
    c = recalculateCharacter(migrateCharacter(c));
    return { ...c, createdAt: FIXED_DATE, updatedAt: FIXED_DATE };
}
