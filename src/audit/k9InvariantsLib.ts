/**
 * Audit K9, estensione G2: il registro CHIUSO delle scelte che indicano un'arma, i loro soggetti e l'impronta di una carta.
 *
 * L'impronta e' tutto quello che di un Colpo conta per chi gioca (numeri, tratti, critico, spunte offerte), senza i nomi: la si confronta per VOCE
 * dello zaino (instanceId), perche' rinominando o copiando un'arma il nome non la identifica piu'. Nessun risolutore delle scelte fa da oracolo:
 * il bonus e' «quello che cambia sulla scheda quando la scelta c'e'».
 */
import { createElement, type ReactElement } from 'react';
import type { Character, EquippedItem, WeaponCustomization, WeaponRunes } from '../types';
import { createEmptyCharacter } from '../types/character';
import { classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from '../utils/strikeData';
import { buildWeaponStrikeViews } from '../utils/weaponStrikeView';
import { activeElementalDice } from '../utils/conditionalDamage';
import { itemKey } from '../utils/equipmentInstance';
import { getEquippedWeaponDisplayName } from '../utils/weaponName';
import { getChoiceOptions } from '../utils/featChoiceOptions';
import { parseFeatChoices } from '../utils/featChoiceParsing';
import { listFeatDailyPicks, setFeatDailyPick } from '../utils/featDailyPicks';
import { TENGU_SWORD_FLAG } from '../utils/designatedItems';
import { EXEMPLAR_IKONS } from '../utils/exemplarIkons';
import { setIkonWeaponItem } from '../utils/exemplarSpark';
import { getBlessedArmamentRuneOptions } from '../utils/championBlessingSystem';
import { InventorModal } from '../components/desktop/InventorModal';
import { ChampionModal } from '../components/desktop/ChampionModal';
import { ExemplarModal } from '../components/desktop/ExemplarModal';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import type { StrikeView } from '../types/dice';
import { canonicalType, parseTypedDamageText, typedText } from './k9ParityLib';

export const translate = (language: 'en' | 'it') => (key: string): string => ((language === 'it' ? itDict : en) as Record<string, string>)[key] || key;

// ─────────────────────────────────────────── inventario di prova ───────────────────────────────────────────

export function weaponByName(name: string) {
    const found = getWeapons().find(w => w.name === name);
    if (!found) throw new Error(`K9 invarianti: arma assente dai dati: ${name}`);
    return found;
}

export function weaponEntry(name: string, key: string, wielded = true): EquippedItem {
    const w = weaponByName(name);
    // potenza 1: c'e' un posto per la runa di proprieta' delle trasformazioni senza toccare i numeri di partenza
    return {
        id: w.id, instanceId: key, name: w.name, bulk: 1, invested: false, worn: false,
        runes: { potencyRune: 1, strikingRune: 'striking', propertyRunes: [] },
        ...(wielded ? { wielded: { hands: 1 } } : {}),
    } as unknown as EquippedItem;
}

/** Due copie della stessa arma da mischia, un'arma agile e una a distanza */
export const inventory = (): EquippedItem[] => [weaponEntry('Longsword', 'a'), weaponEntry('Longsword', 'b'), weaponEntry('Dagger', 'c'), weaponEntry('Shortbow', 'd')];

function sheet(className: string, level: number, extra: Partial<Character> = {}): Character {
    const cls = classes.find(c => c.name === className);
    if (!cls) throw new Error(`K9 invarianti: classe assente: ${className}`);
    return recalculateCharacter({
        ...createEmptyCharacter(), id: `k9-inv-${className}`, name: `K9 ${className}`, classId: cls.id, level,
        // For alta: una copia in piu' non deve far diventare Ingombrato
        abilityBaseScores: { str: 16, dex: 14, con: 12, int: 12, wis: 12, cha: 12 },
        equipment: inventory(),
        ...extra,
    } as Character);
}

function featByName(name: string) {
    const feat = getFeats().find(f => f.name === name);
    if (!feat) throw new Error(`K9 invarianti: talento assente: ${name}`);
    return feat;
}

const featEntry = (name: string, level: number) => {
    const feat = featByName(name);
    return { featId: feat.rawId || feat.id, level: Math.max(level, feat.level), source: 'class' as const };
};

function withChoice(c: Character, featName: string, flag: string, value: string | undefined): Character {
    const id = featByName(featName);
    let touched = 0;
    const feats = (c.feats ?? []).map(f => {
        if (f.featId !== (id.rawId || id.id)) return f;
        touched++;
        return { ...f, choiceMap: value ? { [flag]: value } : {}, choices: value ? [value] : [] };
    });
    if (touched !== 1) throw new Error(`K9 invarianti: talento «${featName}» non sulla scheda`);
    return recalculateCharacter({ ...c, feats });
}

// ─────────────────────────────────────────── registro delle scelte ───────────────────────────────────────────

/** Dove l'app mostra le voci di una scelta: una finestra da montare (con il selettore della tendina) o la funzione che la finestra dei talenti chiama */
export type OptionSource =
    | { kind: 'finestra'; element: (c: Character, update: (next: Character) => void) => ReactElement; select: string }
    | { kind: 'funzione'; options: (c: Character) => string[]; why: string };

export interface Designation {
    id: string;
    label: string;
    /** Che cosa SALVA l'app, solo per abbinare una voce offerta alle voci dello zaino: `voce` = la voce; `catalogo` = l'identificativo dell'arma */
    saves: 'voce' | 'catalogo';
    /** Che cosa indica la REGOLA, e da cui soltanto viene l'atteso: `voce` = quell'oggetto; `tipo` = ogni arma di quel tipo */
    unit: 'voce' | 'tipo';
    /** La frase del testo (descrizione nei dati) che dice l'unita' */
    unitPhrase: string;
    /**
     * Le voci dello zaino di prova che la regola AMMETTE, scritte a mano dalla frase (non calcolate con gittata, gruppo o filtri dell'app).
     * `null` con il motivo: il testo non pone vincoli sulle armi
     */
    admits: { phrase: string; entries: string[] } | { phrase: string; entries: null };
    base: () => Character;
    set: (c: Character, value: string | undefined) => Character;
    source: OptionSource;
    /**
     * Il valore dello stato di confronto, quando «nessuna scelta» non e' neutro: l'Esemplare senza arma legata offre le spunte dell'ikon su ogni
     * Colpo, quindi il confronto e' con l'ikon legato a un'arma che nello zaino non c'e'
     */
    elsewhere?: string;
}

const modal = (component: unknown, props: Record<string, unknown>) => (c: Character, update: (next: Character) => void) =>
    createElement(component as (p: Record<string, unknown>) => ReactElement, { isOpen: true, onClose: () => { /* niente */ }, character: c, onCharacterUpdate: update, ...props });

const barrowsEdge = (): string => {
    const ikon = EXEMPLAR_IKONS.find(i => i.name === "Barrow's Edge");
    if (!ikon) throw new Error('K9 invarianti: ikon assente: Barrow\'s Edge');
    return ikon.id;
};

const armorInnovation = (): string => getClassFeatureByName('Armor Innovation')!.id;

/** Il talento con la Dedizione che richiede (senza, non ha effetto); la casata della Dedizione resta da scegliere */
const aristocraticFeats = () => [featEntry('Chelaxian Scion Dedication', 2), featEntry('Aristocratic Arms', 4)];

/**
 * Armi Aristocratiche, la parte comune dei due soggetti. Il testo da' il TIPO («familiarity with either one martial weapon of your choice»; «If you're at
 * least an expert in one of the selected weapons»; le liste delle casate sono per tratti e gruppi). D8 del coordinatore (2026-11-22,
 * docs/report/lotto-d8-designata.md) l'aveva modellata per voce: superata il 2026-11-28, vale il manuale.
 * Senza casata c'e' solo la prima scelta: un'arma marziale (Spade d'Arme e Arco Corto; il Pugnale e' semplice).
 */
const ARISTOCRATIC = {
    saves: 'voce' as const,
    unit: 'tipo' as const,
    unitPhrase: 'You have familiarity with either one martial weapon of your choice',
    admits: { phrase: 'either one martial weapon of your choice (senza casata)', entries: ['a', 'b', 'd'] },
    set: (c: Character, value: string | undefined) => withChoice(c, 'Aristocratic Arms', 'arms1', value),
    source: { kind: 'funzione' as const, why: 'getChoiceOptions, la funzione della finestra delle scelte del talento', options: (c: Character) => getChoiceOptions(parseFeatChoices(featByName('Aristocratic Arms')).find(x => x.flag === 'arms1')!, c, {}) },
};

export const DESIGNATIONS: Designation[] = [
    {
        id: 'potenziamento-offensivo', label: 'Inventore, innovazione d\'armatura: arma del Potenziamento Offensivo', saves: 'voce',
        unit: 'voce', unitPhrase: 'your melee Strikes with one weapon you choose during daily preparations',
        admits: { phrase: 'your melee Strikes with one weapon you choose', entries: ['a', 'b', 'c'] },
        base: () => sheet('Inventor', 10, { classSpecializationId: armorInnovation(), inventorWeaponChoices: { offensiveBoost: 'fire' } } as Partial<Character>),
        set: (c, value) => recalculateCharacter({ ...c, inventorWeaponChoices: { ...c.inventorWeaponChoices, armorBoostWeapon: value } }),
        source: { kind: 'finestra', element: modal(InventorModal, { initialTab: 'innovation' }), select: 'select.inventor-armor-boost-weapon' },
    },
    {
        id: 'arma-distintiva', label: 'Arma Distintiva (Signature Weapon)', saves: 'voce',
        unit: 'voce', unitPhrase: 'Pick a weapon and give it a name; this weapon gains the unique trait … If your signature weapon is destroyed … saturating a new weapon',
        admits: { phrase: 'Pick a weapon (nessun vincolo)', entries: null },
        // talento d'ascendenza di 5°: su un Mago, che non ha specializzazioni critiche proprie
        base: () => sheet('Wizard', 5, { feats: [featEntry('Signature Weapon', 5)] }),
        set: (c, value) => withChoice(c, 'Signature Weapon', signatureFlag(), value),
        source: { kind: 'funzione', why: 'getChoiceOptions, la funzione della finestra delle scelte del talento', options: c => getChoiceOptions(signatureChoice(), c, {}) },
    },
    {
        // il Guerriero e' gia' addestrato alla pari in armi semplici e marziali: qui si vede la specializzazione critica (esperto)
        id: 'armi-aristocratiche', label: 'Armi Aristocratiche, prima arma: critico (Guerriero)', ...ARISTOCRATIC,
        base: () => sheet('Fighter', 4, { feats: aristocraticFeats() }),
    },
    {
        // il Mago e' addestrato nelle armi semplici e non nelle marziali: qui si vede la familiarita' (l'attacco sale); non e' esperto, niente critico
        id: 'armi-aristocratiche-familiarita', label: 'Armi Aristocratiche, prima arma: familiarita\' (Mago)', ...ARISTOCRATIC,
        base: () => sheet('Wizard', 5, { feats: aristocraticFeats() }),
    },
    {
        id: 'spada-dei-tengu', label: 'Familiarita\' con le armi dei Tengu: la spada esercitata', saves: 'voce',
        // voce: decisione del coordinatore 2026-11-28 (in your possession… until you practice with a different sword; Foundry item:id)
        unit: 'voce', unitPhrase: 'practice with a weapon from the sword group that\'s in your possession … This lasts until you practice with a different sword',
        admits: { phrase: 'a weapon from the sword group that\'s in your possession', entries: ['a', 'b'] },
        base: () => sheet('Wizard', 5, { feats: [featEntry('Tengu Weapon Familiarity', 1)] }),
        set: (c, value) => {
            const feat = c.feats[0].featId;
            return value ? recalculateCharacter(setFeatDailyPick(c, feat, TENGU_SWORD_FLAG, value)) : c;
        },
        source: { kind: 'funzione', why: 'listFeatDailyPicks, le righe delle scelte giornaliere del pannello', options: c => listFeatDailyPicks(c).find(p => p.flag === TENGU_SWORD_FLAG)?.options ?? [] },
    },
    {
        id: 'ikon-esemplare', label: 'Esemplare: arma legata a un ikon d\'arma (immanenza accesa)', saves: 'voce',
        unit: 'voce', unitPhrase: 'Ikons are items or bodily features intrinsically linked to you',
        admits: { phrase: 'Margine del Tumulo: melee weapon that deals slashing or piercing damage', entries: ['a', 'b', 'c'] },
        // la Mazza (`e`) e' da mischia e contundente: senza, la meta' «slashing or piercing» del vincolo non potrebbe mai fallire
        base: () => sheet('Exemplar', 5, { equipment: [...inventory(), weaponEntry('Mace', 'e')], exemplarIkons: { selectedIkons: [barrowsEdge()], activeIkon: barrowsEdge() } }),
        set: (c, value) => recalculateCharacter(setIkonWeaponItem(c, barrowsEdge(), value)),
        source: { kind: 'finestra', element: modal(ExemplarModal, {}), select: '.spark-weapon-link select' },
        elsewhere: 'k9-arma-che-non-c-e',
    },
    {
        id: 'armamento-benedetto', label: 'Campione: arma dell\'Armamento Benedetto', saves: 'voce',
        unit: 'voce', unitPhrase: 'Select one weapon or handwraps of mighty blows … change the spirit to inhabit a different armament',
        admits: { phrase: 'one weapon or handwraps of mighty blows (nessun vincolo fra le armi)', entries: null },
        base: () => sheet('Champion', 5, { championData: { blessingSelections: ['blessed-armament'] } }),
        set: (c, value) => {
            const rune = getBlessedArmamentRuneOptions(c)[0];
            if (!rune) throw new Error('K9 invarianti: nessuna runa per l\'Armamento Benedetto');
            return recalculateCharacter({ ...c, championData: { ...c.championData, blessedArmament: value ? { itemId: value, rune } : undefined } });
        },
        source: { kind: 'finestra', element: modal(ChampionModal, {}), select: '.blessing-armament-picker select' },
    },
];

function signatureChoice() {
    const choice = parseFeatChoices(featByName('Signature Weapon')).find(x => x.optionsSource === 'designatedWeapon');
    if (!choice) throw new Error('K9 invarianti: Arma Distintiva senza la scelta dell\'arma');
    return choice;
}
const signatureFlag = (): string => signatureChoice().flag;

/** Scelte che indicano un TIPO d'arma e non un oggetto: fuori dal registro, col motivo */
export const NOT_AN_OBJECT: ReadonlyArray<{ what: string; why: string }> = [
    { what: 'scelte `ownedWeapons` dei talenti', why: 'il valore e\' lo slug del nome dell\'arma: vale per ogni arma di quel tipo' },
    { what: 'gruppo d\'armi (Fighter, Advanced Weapon Training) e armi di base (`baseWeaponTypes`)', why: 'scelgono un gruppo o un tipo' },
    { what: 'innovazione d\'arma dell\'Inventore', why: 'non e\' una scelta che punta a una voce: e\' un segno sulla voce stessa (`innovation`)' },
];

// ─────────────────────────────────────────── impronta di una carta ───────────────────────────────────────────

const typeOf = (type: string | undefined): string => (type ? canonicalType(type) : '');

function viewNumbers(view: StrikeView | undefined) {
    if (!view) return undefined;
    return {
        attacco: view.attackBonus,
        danno: view.damage,
        tipiDadi: (view.diceGroupTypes ?? []).map(typeOf),
        dadiTipizzati: (view.extraTypedDice ?? []).map(d => `${d.dice} ${typeOf(d.damageType)}`).sort(),
        piattiTipizzati: (view.extraTypedDamage ?? []).map(d => `${d.value} ${typeOf(d.damageType)}`).sort(),
        piattiInEtichetta: (view.labelTypedDamage ?? []).map(d => `${d.value} ${typeOf(d.damageType)}`).sort(),
        bonusGiaDentro: view.existingBonuses,
        spunte: (view.optionalModifiers ?? []).map(m => `${m.id}|${m.bonus}|${m.dice ?? ''}|${m.selectors.join(',')}`).sort(),
        critico: [view.critOnNatural, view.criticalDice, view.fatalDie, (view.degreeStatics ?? []).length],
    };
}

export type Fingerprint = Record<string, string>;

/** Chiave della voce → impronta, campo per campo (ogni campo e' un testo, per dire quali cambiano) */
export function cards(character: Character, language: 'en' | 'it' = 'en'): Map<string, Fingerprint> {
    const out = new Map<string, Fingerprint>();
    for (const item of getEquippedStrikeItems(character, getWeapons())) {
        const entry = item as unknown as EquippedItem;
        if (!entry.instanceId) continue;
        const line = getStrikeLine(character, item, { language, t: translate(language) });
        const views = buildWeaponStrikeViews(character, item.weaponData, entry, item.isTwoHanded, r => activeElementalDice(r, character.activeConditionalDamage, itemKey(entry)));
        const fields: Record<string, unknown> = {
            attacco: line.attackWithMAP,
            danno: typedText(parseTypedDamageText(line.damageText)),
            tratti: [...line.strikeTraits].sort(),
            distintivi: line.traitBadges.map(b => b.key).sort(),
            effettoCritico: !!line.critSpecEffect,
            criticoAcceso: line.critSpecEnabled,
            portata: line.reachFt,
            ...Object.fromEntries(Object.entries(viewNumbers(views.view) ?? {}).map(([k, v]) => [`tiro.${k}`, v])),
            lancio: viewNumbers(views.thrown),
        };
        out.set(itemKey(entry), Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, JSON.stringify(v) ?? 'undefined'])));
    }
    return out;
}

/** L'impronta di una carta senza la chiave della sua voce (sta negli identificativi delle spunte): per confrontare due voci diverse */
export const withoutOwnKey = (card: Fingerprint | undefined, key: string): Fingerprint | undefined =>
    card && Object.fromEntries(Object.entries(card).map(([field, value]) => [field, value.split(`weapon:${key}|`).join('weapon:*|')]));

/** I campi diversi fra due impronte, scritti «campo: prima → dopo» */
export function changed(before: Fingerprint | undefined, after: Fingerprint | undefined): string[] {
    if (!before || !after) return [`carta ${before ? 'sparita' : 'comparsa'}`];
    return Object.keys({ ...before, ...after }).filter(k => before[k] !== after[k]).map(k => `${k}: ${before[k]} → ${after[k]}`);
}

// ─────────────────────────────────────────── trasformazioni che non devono cambiare niente ───────────────────────────────────────────

type WeaponData = ReturnType<typeof getWeapons>[number];

function onWeapons(c: Character, change: (e: EquippedItem, w: WeaponData) => EquippedItem): Character {
    const weapons = new Map(getWeapons().map(w => [w.id, w]));
    return { ...c, equipment: c.equipment.map(e => { const w = weapons.get(e.id); return w ? change(e, w) : e; }) };
}

export const savedName = (e: EquippedItem, w: WeaponData, language: 'en' | 'it'): string =>
    getEquippedWeaponDisplayName(e, language === 'it' ? (w.nameIt ?? w.name) : w.name, { language });

export interface Transformation {
    id: string;
    apply: (c: Character) => Character;
    /** La trasformazione e' davvero sulla scheda (dopo il salvataggio e il ricalcolo) */
    landed: (before: Character, after: Character) => boolean;
    /** Voci aggiunte dalla trasformazione: la scelta non le deve raggiungere */
    added?: string[];
}

const namesChanged = (before: Character, after: Character) => before.equipment.every(e => after.equipment.find(x => itemKey(x) === itemKey(e))?.name !== e.name);
const copyOf = (c: Character, source: string, key: string, wielded: boolean): Character => {
    const entry = c.equipment.find(e => itemKey(e) === source);
    if (!entry) throw new Error(`K9 invarianti: voce da copiare assente: ${source}`);
    const { wielded: _held, ...rest } = entry;
    return { ...c, equipment: [...c.equipment, { ...rest, instanceId: key, ...(wielded ? { wielded: { hands: 1 as const } } : {}) }] };
};

export const TRANSFORMATIONS: Transformation[] = [
    // come lo scrive l'app quando salva le opzioni o compra una runa, nella lingua dell'interfaccia
    { id: 'nome salvato in italiano', apply: c => onWeapons(c, (e, w) => ({ ...e, name: savedName(e, w, 'it') })), landed: namesChanged },
    { id: 'nome salvato da una versione di prima', apply: c => onWeapons(c, (e, w) => ({ ...e, name: `+1 Colpitore Maggiore ${w.nameIt ?? w.name}` })), landed: namesChanged },
    {
        id: 'nome scelto a mano',
        apply: c => onWeapons(c, e => ({ ...e, name: `Zanna ${itemKey(e)}`, customization: { ...(e.customization as WeaponCustomization | undefined), customName: `Zanna ${itemKey(e)}` } as EquippedItem['customization'] })),
        landed: namesChanged,
    },
    {
        id: 'runa di proprieta\' senza effetti sui numeri',
        apply: c => onWeapons(c, (e, w) => {
            const runes = (e.runes ?? {}) as WeaponRunes;
            const next = { ...e, runes: { ...runes, propertyRunes: [...(runes.propertyRunes ?? []), 'returning'] } as EquippedItem['runes'] };
            return { ...next, name: savedName(next, w, 'it') };
        }),
        landed: (_before, after) => after.equipment.every(e => (e.runes as WeaponRunes | undefined)?.propertyRunes?.includes('returning' as never)),
    },
    { id: 'seconda copia riposta', apply: c => copyOf(c, 'a', 'copia-riposta', false), landed: (before, after) => after.equipment.length === before.equipment.length + 1 },
    { id: 'seconda copia impugnata', apply: c => copyOf(c, 'a', 'copia-in-mano', true), landed: (before, after) => after.equipment.length === before.equipment.length + 1, added: ['copia-in-mano'] },
];
