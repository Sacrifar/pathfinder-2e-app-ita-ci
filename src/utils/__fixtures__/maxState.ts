/**
 * Fixture "stato massimo" (controllo K8 / lotto L9): tre personaggi (Campione, Mago, Guerriero con scudo) con
 * OGNI campo di stato consumabile valorizzato a un valore diverso dal default (PF attuali e temporanei, condizioni,
 * effetti attivi, riserva focus spesa, slot spesi, usi degli innati, scudo danneggiato e alzato, munizioni, risorse
 * di classe usate...). Servono a `stateRoundTrip.test.ts`: dopo JSON + migrateCharacter + ricalcolo + scesa/risalita
 * di livello lo stato non deve cambiare, salvo i campi dichiarati in `RESET_BY_RULE`.
 *
 * Ogni fixture contiene anche lo stato di meccaniche di ALTRE classi (dedizioni di multiclasse o cambio classe in
 * builder): nella modalita` builder nulla si cancella da solo, quindi anche quello deve sopravvivere. Cosi ognuna
 * contiene tutti i campi dell'elenco di ANALISI-BUCHI-AUDIT-2 §3 (`SECTION3_FIELD_NAMES`).
 *
 * Niente stato di modulo: ogni `makeMaxState*()` costruisce un oggetto nuovo (vitest gira con `isolate: false`).
 */
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { ancestries, backgrounds } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { getDeities } from '../../data/deities';
import { getFeats, getShields, getWeapons, getConditions, getGear, getSpells } from '../../data/pf2e-loader';
import { getEffectByName } from '../../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../effectInstances';
import { recalculateCharacter } from '../characterRecalculator';
import { initializeSpellcastingForClass } from '../spellcastingInitializer';
import { createCustomEquippedItem, emptyCustomActivation, emptyCustomItemForm, spendCustomItemSpell } from '../customItems';

export type MaxStateFixtureId = 'champion' | 'champion-no-deity' | 'wizard' | 'fighter-shield';

/** Un campo di stato: dove sta nel personaggio e come si legge (valore confrontato prima/dopo). */
export interface StateField {
    id: string;
    label: string;
    get: (c: Character) => unknown;
    /** Fixture in cui il campo deve essere valorizzato (default: tutte). */
    appliesTo?: MaxStateFixtureId[];
    /** Il valore 0 / false e` stato valido (es. riserva focus spesa = 0). */
    zeroIsState?: boolean;
}

/** Nomi di campo dell'elenco di ANALISI-BUCHI-AUDIT-2 §3 (indizio "Campi di stato non citati in `migrateCharacter`"). */
export const SECTION3_FIELD_NAMES = [
    'ammunitionRemaining', 'spellUses', 'focusPointsSpent', 'dailyScrollsUsed', 'dailyTalismansUsed',
    'reactionUsesThisRound', 'durationRemaining', 'charges', 'maxCharges', 'currentFormId',
    'activeFighterStance', 'tempHP', 'toughToKillUsed', 'guardianEverReadyUsed',
] as const;

const byName = <T extends { name: string }>(list: T[], name: string): T => {
    const found = list.find(x => x.name === name);
    if (!found) throw new Error(`fixture: dato non trovato: ${name}`);
    return found;
};
const condId = (name: string) => byName(getConditions(), name).id;
const featEntry = (name: string, level: number, extra: Record<string, unknown> = {}) => {
    const f = byName(getFeats(), name);
    return { featId: f.rawId || f.id, level, source: 'class', ...extra };
};

/** Stato comune ai personaggi: soldi, condizioni, effetti attivi, buff in pausa, risorse personalizzate... */
function commonState(): Partial<Character> {
    const heroism = getEffectByName('Heroism');
    if (!heroism) throw new Error('fixture: effetto Heroism non trovato');
    return {
        id: 'max-state',
        ancestryId: byName(ancestries, 'Human').id,
        backgroundId: backgrounds[0].id,
        abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 },
        heroPoints: 2,
        currency: { cp: 3, sp: 7, gp: 41, pp: 1 },
        conditions: [
            { id: condId('Frightened'), value: 2 },
            { id: condId('Sickened'), value: 1, duration: 3 },
            { id: condId('Off-Guard') },
        ],
        activeEffects: [createActiveEffect(heroism, 'max-state-effect', { rank: defaultEffectRank(heroism), choices: defaultEffectChoices(heroism) })],
        customResources: [{ id: 'max-state-res', name: 'Risorsa della prova', max: 4, current: 1, frequency: 'daily' }],
        dailyFeatUses: { 'max-state-daily-feat': { used: true, lastUsed: '2026-11-13T09:00:00.000Z' } },
        pausedBuffs: [{ id: 'paused-1', name: 'Bonus in pausa', bonus: 1, type: 'item', selector: 'attack', enabled: true } as never],
        activeToggles: ['self:effect:max-state-toggle'],
    } as unknown as Partial<Character>;
}

/** Stato di meccaniche di classi diverse dalla classe del personaggio (dedizioni, cambio classe in builder). */
function otherClassState(): Partial<Character> {
    return {
        activeRage: { roundsRemaining: 7, maxRounds: 10, damageBonus: 2, tempHP: 6, acPenalty: 1, startedAt: '2026-11-13T10:00:00.000Z' },
        barbarianBreathUsed: true,
        rageTempHpLock: { roundsRemaining: 4 },
        stealDeathUses: 2,
        activeMutagen: {
            mutagenType: 'lesser', abilityBoost: 'str', abilityDrawback: 'dex', boostValue: 2, drawbackValue: -1,
            itemBonus: 1, durationRemaining: 42, startedAt: '2026-11-13T10:00:00.000Z',
        },
        thaumaturgeEsoterica: { dailyTalismansUsed: 2, dailyScrollsUsed: 1 },
        psychicAmpTracking: { focusPointsSpent: 1 },
        druidWildShape: { isActive: true, currentFormId: 'wild-shape-form-x', durationRemaining: 30, extendedDuration: false },
        immortalTechniquesUsed: true,
        championData: { auraActive: true, reactionUsesThisRound: 1, lastReactionRound: 3 },
        toughToKillUsed: true,
        guardianEverReadyUsed: true,
        activeFighterStance: 'max-state-stance',
        fighterReactionsUsed: 1,
        wizardStaffNexus: { charges: 2, maxCharges: 4 },
        wizardBondConservation: true,
    } as unknown as Partial<Character>;
}

/** Oggetti con stato consumato che hanno tutti i personaggi: arco con munizioni, zaino con lanci spesi, anello personalizzato. */
function sharedEquipment(withRing = true): EquippedItem[] {
    const backpack = byName(getGear(), 'Backpack');
    const shortbow = byName(getWeapons(), 'Shortbow');
    const heal = byName(getSpells(), 'Heal');
    // Anello personalizzato (indossato) che concede Heal 2/giorno e ha un'attivazione: ne spendiamo un uso di entrambi.
    const ringForm = {
        ...emptyCustomItemForm(), name: 'Anello della prova', investable: true,
        activations: [{ ...emptyCustomActivation(), id: 'max-state-activation', name: 'Scintilla', freqMax: 2, freqPer: 'day' as const }],
        grantedSpells: [{ spellId: heal.id, rank: 3, frequency: 'twice-per-day' as const, tradition: 'divine' as const }],
    };
    return [
        ...(withRing ? [{ ...createCustomEquippedItem(ringForm), instanceId: 'max-ring', worn: true, invested: true }] : []),
        { id: backpack.id, instanceId: 'max-pack', name: backpack.name, bulk: 0, grantedSpellCasts: { 'max-state-spell': 1 }, affixedTo: 'max-bow' },
        { id: shortbow.id, instanceId: 'max-bow', name: shortbow.name, bulk: 1, customization: { ammunitionRemaining: 7 } },
    ];
}

/** Costruisce il personaggio come lo vedrebbe l'app (initializer + ricalcolo), poi consuma l'anello e applica lo stato di classe. */
function build(base: Character, finish: (settled: Character) => Partial<Character>): Character {
    const settled = recalculateCharacter(initializeSpellcastingForClass(base));
    if (!base.equipment.some(i => i.instanceId === 'max-ring')) return { ...settled, ...finish(settled) } as Character;
    const ringGrant = settled.spellcasting?.innateSpells?.find(s => s.itemGrantKey)?.itemGrantKey;
    if (!ringGrant) throw new Error('fixture: l\'anello non ha generato l\'incantesimo innato');
    const spent = spendCustomItemSpell(settled, ringGrant);
    const equipment = spent.equipment.map(i => i.instanceId === 'max-ring'
        ? { ...i, customState: { ...i.customState, uses: { 'max-state-activation': 1 }, lastReset: 1760000000000 } } : i);
    return { ...spent, equipment, ...finish({ ...spent, equipment }) } as Character;
}

/** Campione con riserva focus spesa, aura, reazioni usate, scudo ferito e alzato. Senza divinita` = caso B002. */
export function makeMaxStateChampion(withDeity = true): Character {
    // Senza divinita` l'unico incantesimo di devozione e` Scudi dello Spirito, da scegliere: il punto nasce con l'incantesimo (Player Core 2).
    const deity = withDeity ? getDeities().find(d => d.font === 'heal') : undefined;
    if (withDeity && !deity) throw new Error('fixture: nessuna divinita` con font heal');
    const shield = byName(getShields(), 'Steel Shield');
    const longsword = byName(getWeapons(), 'Longsword');
    const base = {
        ...createEmptyCharacter(), ...commonState(), ...otherClassState(),
        classId: getClassIdByName('Champion'), level: 6, ...(deity ? { deityId: deity.id } : { championDevotionChoice: 'shields' as const }),
        equipment: [
            { id: longsword.id, instanceId: 'max-champion-sword', name: longsword.name, bulk: 1, wielded: { hands: 1 } },
            { id: shield.id, instanceId: 'max-champion-shield', name: shield.name, bulk: 1, customization: { currentHP: 11 } },
            // Senza anello (e quindi senza incantesimo innato) il blocco spellcasting ha solo la devozione e la riserva: caso B002.
            ...sharedEquipment(withDeity),
        ] as EquippedItem[],
        equippedShield: shield.id, equippedShieldInstanceId: 'max-champion-shield',
        feats: [],
    } as Character;
    return build(base, settled => ({
        hitPoints: { ...settled.hitPoints, current: 23, temporary: 5 },
        shieldState: { currentHp: 11, raised: true },
        spellcasting: { ...settled.spellcasting!, focusPool: { current: 0, max: settled.spellcasting?.focusPool?.max || 1 } },
        championData: { ...(settled.championData ?? {}), auraActive: true, reactionUsesThisRound: 1, lastReactionRound: 3 },
    }));
}

/** Mago (scuola di Magia da Battaglia) con slot spesi, riserva focus spesa e incantesimi preparati gia` lanciati. */
export function makeMaxStateWizard(): Character {
    const forceBarrage = byName(getSpells(), 'Force Barrage');
    const base = {
        ...createEmptyCharacter(), ...commonState(), ...otherClassState(),
        classId: getClassIdByName('Wizard'), level: 6, classSpecializationId: 'E4GZDMn4DYk6qSEV',
        abilityScores: { str: 10, dex: 12, con: 14, int: 18, wis: 12, cha: 10 },
        equipment: sharedEquipment(),
        feats: [],
    } as Character;
    return build(base, settled => {
        const slots = Object.fromEntries(Object.entries(settled.spellcasting?.spellSlots ?? {})
            .map(([rank, slot]) => [rank, { max: slot.max, used: Math.min(slot.max, 1) }]));
        return {
            hitPoints: { ...settled.hitPoints, current: 19, temporary: 4 },
            spellcasting: {
                ...settled.spellcasting!, spellSlots: slots,
                focusPool: { current: 0, max: settled.spellcasting?.focusPool?.max || 1 },
                preparedSlots: { 1: [{ spellId: forceBarrage.id, expended: true }, { spellId: forceBarrage.id }] },
            },
        } as Partial<Character>;
    });
}

/**
 * Guerriero con scudo ferito e alzato, arco con munizioni consumate, posizione attiva e reazioni usate.
 * Bright Lion Dedication + Blessing of the Sun Gods (livello 4) danno la riserva focus: scendendo sotto il livello 4
 * il massimo va a 0 e i punti spesi devono essere ricordati (B001).
 */
export function makeMaxStateFighterShield(): Character {
    const shield = byName(getShields(), 'Steel Shield');
    const longbow = byName(getWeapons(), 'Longbow');
    const base = {
        ...createEmptyCharacter(), ...commonState(), ...otherClassState(),
        classId: getClassIdByName('Fighter'), level: 6,
        equipment: [
            { id: shield.id, instanceId: 'max-fighter-shield', name: shield.name, bulk: 1, customization: { currentHP: 9 } },
            { id: longbow.id, instanceId: 'max-fighter-bow', name: longbow.name, bulk: 2, wielded: { hands: 1 }, customization: { ammunitionRemaining: 7 } },
            ...sharedEquipment(),
        ] as EquippedItem[],
        equippedShield: shield.id, equippedShieldInstanceId: 'max-fighter-shield',
        feats: [
            featEntry('Shield Block', 1),
            featEntry('Bright Lion Dedication', 2),
            featEntry('Blessing of the Sun Gods', 4, { choiceMap: { sunGodsDomain: 'fire' } }),
        ],
    } as Character;
    return build(base, settled => ({
        hitPoints: { ...settled.hitPoints, current: 31, temporary: 8 },
        shieldState: { currentHp: 9, raised: true },
        spellcasting: { ...settled.spellcasting!, focusPool: { current: 0, max: settled.spellcasting?.focusPool?.max || 1 } },
    }));
}

export const MAX_STATE_FIXTURES: Record<MaxStateFixtureId, () => Character> = {
    champion: () => makeMaxStateChampion(true),
    'champion-no-deity': () => makeMaxStateChampion(false),
    wizard: makeMaxStateWizard,
    'fighter-shield': makeMaxStateFighterShield,
};

const slotsUsed = (c: Character) => Object.fromEntries(Object.entries(c.spellcasting?.spellSlots ?? {}).map(([rank, s]) => [rank, s.used]));
const WITH_SHIELD: MaxStateFixtureId[] = ['champion', 'champion-no-deity', 'fighter-shield'];
const WITH_SLOTS: MaxStateFixtureId[] = ['wizard'];
/** 'champion-no-deity' e` la variante B002: niente anello, quindi niente innato ne` usi di oggetti personalizzati. */
export const FULL_FIXTURES: MaxStateFixtureId[] = ['champion', 'wizard', 'fighter-shield'];
const customItems = (c: Character) => (c.equipment ?? []).filter(i => i.custom);

/**
 * L'elenco dei campi di stato che il round trip deve conservare. Ogni voce si legge con `get` sul personaggio.
 * Sono volutamente SOLO stato consumato/attivo (non derivato): il ricalcolo li deve lasciare intatti.
 */
export const STATE_FIELDS: StateField[] = [
    { id: 'hp.current', label: 'PF attuali', get: c => c.hitPoints.current },
    { id: 'hp.temporary', label: 'PF temporanei', get: c => c.hitPoints.temporary },
    { id: 'heroPoints', label: 'Punti eroe', get: c => c.heroPoints },
    { id: 'currency', label: 'Monete', get: c => c.currency },
    { id: 'conditions', label: 'Condizioni attive (id, valore, durata)', get: c => c.conditions.map(x => ({ id: x.id, value: x.value, duration: x.duration })) },
    { id: 'activeEffects', label: 'Effetti attivi dalla libreria', get: c => (c.activeEffects ?? []).map(e => ({ id: e.id, effectId: e.effectId, rank: e.rank, choices: e.choices })) },
    { id: 'pausedBuffs', label: 'Buff in pausa', get: c => c.pausedBuffs },
    { id: 'activeToggles', label: 'Interruttori situazionali', get: c => c.activeToggles },
    { id: 'customResources', label: 'Risorse personalizzate (corrente)', get: c => c.customResources },
    { id: 'dailyFeatUses', label: 'Talenti con usi giornalieri', get: c => c.dailyFeatUses },
    { id: 'focus.current', label: 'Riserva focus: punti attuali', zeroIsState: true, appliesTo: ['champion', 'champion-no-deity', 'wizard', 'fighter-shield'], get: c => c.spellcasting?.focusPool?.current },
    { id: 'spellSlots.used', label: 'Slot incantesimo spesi', appliesTo: WITH_SLOTS, get: c => slotsUsed(c) },
    { id: 'preparedSlots.expended', label: 'Slot preparati gia` lanciati (expended)', appliesTo: WITH_SLOTS, get: c => Object.fromEntries(Object.entries(c.spellcasting?.preparedSlots ?? {}).map(([rank, list]) => [rank, list.map(s => !!s.expended)])) },
    { id: 'innate.uses', label: 'Usi rimasti degli incantesimi innati (anello)', appliesTo: FULL_FIXTURES, get: c => (c.spellcasting?.innateSpells ?? []).filter(s => s.itemGrantKey).map(s => ({ id: s.spellId, uses: s.uses })) },
    { id: 'shield.currentHp', label: 'PF attuali dello scudo', appliesTo: WITH_SHIELD, get: c => c.shieldState?.currentHp },
    { id: 'shield.raised', label: 'Scudo alzato', appliesTo: WITH_SHIELD, get: c => c.shieldState?.raised },
    { id: 'shield.item.currentHP', label: 'PF salvati nell\'oggetto scudo', appliesTo: WITH_SHIELD, get: c => (c.equipment ?? []).filter(i => i.id === c.equippedShield).map(i => (i.customization as { currentHP?: number } | undefined)?.currentHP) },
    { id: 'ammunitionRemaining', label: 'Munizioni rimaste', get: c => (c.equipment ?? []).map(i => (i.customization as { ammunitionRemaining?: number } | undefined)?.ammunitionRemaining).filter(v => v !== undefined) },
    { id: 'customState', label: 'Usi spesi degli oggetti personalizzati (uses, spellUses)', appliesTo: FULL_FIXTURES, get: c => customItems(c).map(i => i.customState) },
    { id: 'grantedSpellCasts', label: 'Lanci spesi degli incantesimi di oggetto', get: c => (c.equipment ?? []).map(i => i.grantedSpellCasts).filter(Boolean) },
    { id: 'affixedTo', label: 'Cuore incantato applicato a un oggetto', get: c => (c.equipment ?? []).map(i => i.affixedTo).filter(Boolean) },
    { id: 'champion.auraActive', label: 'Campione: aura attiva', get: c => c.championData?.auraActive },
    { id: 'champion.reactionUsesThisRound', label: 'Campione: reazioni usate nel round', get: c => c.championData?.reactionUsesThisRound },
    { id: 'champion.lastReactionRound', label: 'Campione: round dell\'ultima reazione', get: c => c.championData?.lastReactionRound },
    { id: 'toughToKillUsed', label: 'Guardiano: Duro a Morire usato', get: c => c.toughToKillUsed },
    { id: 'guardianEverReadyUsed', label: 'Guardiano: sempre pronto usato', get: c => c.guardianEverReadyUsed },
    { id: 'activeFighterStance', label: 'Guerriero: posizione attiva', get: c => c.activeFighterStance },
    { id: 'fighterReactionsUsed', label: 'Guerriero: reazioni usate', get: c => c.fighterReactionsUsed },
    { id: 'wizardStaffNexus', label: 'Mago: cariche del bastone', get: c => c.wizardStaffNexus && { charges: c.wizardStaffNexus.charges, maxCharges: c.wizardStaffNexus.maxCharges } },
    { id: 'wizardBondConservation', label: 'Mago: uso extra di Drain Bonded Item', get: c => c.wizardBondConservation },
    { id: 'activeRage', label: 'Furia attiva (durata, PF temporanei)', get: c => c.activeRage && { roundsRemaining: c.activeRage.roundsRemaining, tempHP: c.activeRage.tempHP } },
    { id: 'barbarianBreathUsed', label: 'Soffio del drago usato', get: c => c.barbarianBreathUsed },
    { id: 'rageTempHpLock', label: 'Furia: attesa dei PF temporanei', get: c => c.rageTempHpLock },
    { id: 'stealDeathUses', label: 'Rubare la Morte: usi nel minuto in corso', get: c => c.stealDeathUses },
    { id: 'activeMutagen', label: 'Mutageno attivo (durata)', get: c => c.activeMutagen && { type: c.activeMutagen.mutagenType, durationRemaining: c.activeMutagen.durationRemaining } },
    { id: 'thaumaturgeEsoterica', label: 'Esoterica: talismani e pergamene usati', get: c => c.thaumaturgeEsoterica && { dailyTalismansUsed: c.thaumaturgeEsoterica.dailyTalismansUsed, dailyScrollsUsed: c.thaumaturgeEsoterica.dailyScrollsUsed } },
    { id: 'psychicAmpTracking', label: 'Psichico: punti focus spesi sugli amp', get: c => c.psychicAmpTracking?.focusPointsSpent },
    { id: 'druidWildShape', label: 'Druido: forma selvatica (id forma, durata)', get: c => c.druidWildShape && { currentFormId: c.druidWildShape.currentFormId, durationRemaining: c.druidWildShape.durationRemaining } },
    { id: 'immortalTechniquesUsed', label: 'Monaco: Tecniche Immortali usate', get: c => c.immortalTechniquesUsed },
];

/** Una differenza tra "prima" e "dopo" che il ricalcolo puo` LEGITTIMAMENTE produrre. Il percorso e` quello di `diffPaths`. */
export interface ResetRule {
    path: RegExp;
    reason: string;
    /** 'always' (default): ammesso in ogni passaggio; 'deep-descent': solo scendendo fino a un livello molto basso (es. 1) e risalendo. */
    scope?: 'always' | 'deep-descent';
    /** Campo di `STATE_FIELDS` che questa regola copre (escluso dal confronto "lente" nello stesso ambito). */
    fieldId?: string;
}

/**
 * "Azzerato per regola": percorsi che il caricamento o il ricalcolo possono cambiare senza perdere stato, con il motivo.
 * Un percorso che cambia e non e` qui (ne` assente nel salvataggio, vedi `diffPaths`) e` un bug.
 */
export const RESET_BY_RULE: ResetRule[] = [
    { path: /^\.feats\.\d+\.featId$/, reason: 'migrateFeatIds riscrive ogni _id Foundry nello slug del talento (AGENTS.md, "Feat / item identifiers")' },
    { path: /^\.feats\.\d+\.slotType$/, reason: 'il caricamento assegna lo slot ai talenti salvati senza slotType' },
];

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

/**
 * Percorsi (`.a.b.0.c`) in cui `after` differisce da `before`. Un campo ASSENTE in `before` (undefined) che il
 * caricamento riempie con il default non conta: non c'era stato da perdere.
 */
export function diffPaths(before: unknown, after: unknown, path = '', out: string[] = []): string[] {
    if (JSON.stringify(before) === JSON.stringify(after)) return out;
    if (before === undefined) return out;
    if (isObject(before) && isObject(after) && Array.isArray(before) === Array.isArray(after)) {
        for (const key of Object.keys(before)) diffPaths(before[key], after[key], `${path}.${key}`, out);
        return out;
    }
    out.push(path);
    return out;
}
