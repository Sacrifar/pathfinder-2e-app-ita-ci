/**
 * Conversione di una creatura Foundry (archivio, fase 6 L8a) in uno statblock `GMMonster` leggibile.
 *
 * - Solo funzioni pure: il JSON arriva da `loadCreature(id)` (creatureIndex.ts), mai modificato.
 * - Il contenuto (nomi, descrizioni, abilita') resta in inglese: non esiste una traduzione italiana dei mostri.
 *   Le etichette di struttura sono dello statblock (`GMMonsterStatBlock`), non di questo modulo.
 * - Le distanze restano in piedi nei dati ("25 ft"); la conversione in metri e' solo della resa italiana.
 * - Incantesimi (spellcastingEntry/spell, lotto L8b): `spellcasting` strutturato (vedi `convertSpellcasting`); `spells` (testo libero
 *   del GM) resta vuoto. Le abilita' speciali complesse (Change Shape...) restano azioni di testo.
 */
import type { FoundryCreature } from '../data/creatureIndex';
import {
    monsterActionCosts, monsterRarities, monsterSizes,
    createGMMonster,
    monsterSpellcastingKinds,
    type GMMonster, type MonsterAction, type MonsterAttack,
    type MonsterSpellEntry, type MonsterSpellGroup, type MonsterSpellcasting,
} from '../data/gmMonsters';
import { cleanAndParseDescription } from './pf2eAnnotationParser';
import { getAutoHeightenRank } from './spellRanks';
import { formatTraitLabel } from './traitLabel';

type Rec = Record<string, unknown>;
const isRec = (value: unknown): value is Rec => typeof value === 'object' && value !== null;
const num = (value: unknown, fallback = 0): number => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const arr = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export interface ConvertOptions {
    /** Id della `GMMonster` risultante. Predefinito `db:<id Foundry>`; l'archivio passa `db:<slug dell'indice>`. */
    id?: string;
}

const SIZE_MAP: Record<string, GMMonster['size']> = {
    tiny: 'tiny', sm: 'small', small: 'small', med: 'medium', medium: 'medium', lg: 'large', large: 'large',
    huge: 'huge', grg: 'gargantuan', gargantuan: 'gargantuan',
};

/** "area-damage" -> "area damage". */
const words = (slug: string): string => slug.replace(/[-_]+/g, ' ').trim();
const capitalized = (text: string): string => text.replace(/(^|[\s(-])([a-z])/g, (_m, lead: string, ch: string) => lead + ch.toUpperCase());
const signed = (value: number): string => (value >= 0 ? `+${value}` : String(value));
const feet = (value: number): string => `${value} ft`;

/** Testo Foundry (HTML + annotazioni) -> testo semplice. Mai il letterale "null"/"undefined". */
export function cleanCreatureText(html: unknown): string {
    const source = str(html);
    if (!source) return '';
    // L'uscita è la chiave dei testi italiani: la resa della guarigione resta quella di sempre
    return cleanAndParseDescription(source, 'en', undefined, undefined, { keepHealingType: true })
        // Segnaposto non risolti che il parser delle annotazioni lascerebbe: meglio il solo contenuto leggibile.
        .replace(/\{item\|([^}]*)\}/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();
}

/** Resti di annotazioni Foundry in un testo finale. Vuoto = pulito (guardia dei test, e controllo per altri lotti). */
export function findLeaks(text: string): string[] {
    const checks: Array<[string, RegExp]> = [
        ['@UUID', /@UUID/], ['@Check', /@Check/], ['@Damage', /@Damage/], ['@Template', /@Template/],
        ['@Localize', /@Localize/], ['@Embed', /@Embed/], ['@item', /@(?:item|actor)\b/],
        ['null', /\bnull\b/], ['undefined', /\bundefined\b/], ['NaN', /\bNaN\b/],
        ['{item|', /\{item\|/], ['[[', /\[\[/], ['<tag>', /<\/?(?:p|strong|em|b|i|u|ul|ol|li|br|hr|span|a|div|h[1-6]|table|tr|td|th|sup|sub)\b[^>]*>/i],
    ];
    return checks.filter(([, pattern]) => pattern.test(text)).map(([label]) => label);
}

function resistanceText(entry: Rec, withValue: boolean): string {
    const type = words(str(entry.type));
    const value = withValue && typeof entry.value === 'number' ? ` ${entry.value}` : '';
    const exceptions = arr(entry.exceptions).map(item => words(typeof item === 'string' ? item : str((item as Rec)?.label ?? (item as Rec)?.type))).filter(Boolean);
    const doubleVs = arr(entry.doubleVs).map(item => words(typeof item === 'string' ? item : str((item as Rec)?.label ?? (item as Rec)?.type))).filter(Boolean);
    const extras = [
        exceptions.length ? `except ${exceptions.join(', ')}` : '',
        doubleVs.length ? `double vs. ${doubleVs.join(', ')}` : '',
    ].filter(Boolean);
    return `${type}${value}${extras.length ? ` (${extras.join('; ')})` : ''}`.trim();
}

/** Riga di immunità, debolezze o resistenze: ogni voce una volta sola. Alcuni dati Foundry ripetono la stessa voce
 *  (Banshee: «paralyzed» due volte; Lythazossa: «sleep» due volte). */
function defenseList(list: unknown, withValue: boolean): string {
    return [...new Set(arr(list).filter(isRec).map(entry => resistanceText(entry, withValue)).filter(Boolean))].join(', ');
}

function speedsText(attributes: Rec): string {
    const speed = isRec(attributes.speed) ? attributes.speed : {};
    const parts: string[] = [];
    if (typeof speed.value === 'number') parts.push(feet(speed.value));
    for (const other of arr(speed.otherSpeeds)) {
        if (!isRec(other) || typeof other.value !== 'number') continue;
        parts.push(`${words(str(other.type))} ${feet(other.value)}`.trim());
    }
    const details = str(speed.details).trim();
    return `${parts.join(', ')}${details ? ` (${details})` : ''}`;
}

function sensesText(perception: Rec): string {
    const parts = arr(perception.senses).flatMap(sense => {
        if (!isRec(sense)) return [];
        const name = words(str(sense.type));
        if (!name) return [];
        const range = typeof sense.range === 'number' ? ` ${feet(sense.range)}` : '';
        const acuity = str(sense.acuity) && sense.acuity !== 'precise' ? ` (${str(sense.acuity)})` : '';
        return [`${name}${range}${acuity}`];
    });
    const details = str(perception.details).trim();
    return `${parts.join(', ')}${details ? `${parts.length ? '; ' : ''}${details}` : ''}`;
}

function languagesText(details: Rec): string {
    const langs = isRec(details.languages) ? details.languages : {};
    const names = arr(langs.value).map(slug => capitalized(words(str(slug)))).filter(Boolean);
    const extra = str(langs.details).trim();
    return `${names.join(', ')}${extra ? `${names.length ? ' ' : ''}(${extra})` : ''}`;
}

function skillsText(system: Rec, items: FoundryCreature['items']): string {
    const skills = isRec(system.skills) ? system.skills : {};
    const parts: string[] = [];
    for (const [key, raw] of Object.entries(skills)) {
        if (!isRec(raw) || typeof raw.base !== 'number') continue;
        // Chiavi sporche nei dati (es. "+38", "high jump"): non sono abilita'.
        if (!/^[a-z-]+$/.test(key)) continue;
        // Varianti condizionali: "Stealth +12 (+15 in snow)"
        const specials = arr(raw.special).filter(isRec)
            .filter(special => typeof special.base === 'number')
            .map(special => `${signed(special.base as number)}${str(special.label) ? ` ${str(special.label)}` : ''}`);
        parts.push(`${capitalized(words(key))} ${signed(raw.base)}${specials.length ? ` (${specials.join(', ')})` : ''}`);
    }
    for (const item of items) {
        if (item.type !== 'lore') continue;
        const mod = isRec(item.system.mod) ? item.system.mod.value : undefined;
        if (typeof mod === 'number') parts.push(`${item.name} ${signed(mod)}`);
    }
    return parts.join(', ');
}

/**
 * Danno base prima degli aggiuntivi, come nei manuali («3d12+11 piercing plus 2d6 fire»): alcuni JSON hanno l'aggiuntivo per primo.
 * Tra i pezzi del colpo iniziale (non persistenti né splash), se il primo non ha modificatore fisso e UN SOLO pezzo successivo ce l'ha,
 * quello è la base e va in testa; negli altri casi (nessuno o più pezzi con il modificatore) l'ordine dei dati resta.
 * Serve anche all'Élite/Debole, che somma ±2 al primo pezzo (`adjustAttackDamage`).
 */
function baseDamageFirst(parts: Array<{ text: string; initial: boolean }>): Array<{ text: string; initial: boolean }> {
    const hasFlat = (text: string) => /^\d+d\d+\s*[+-]\s*\d+\b/.test(text);
    const initial = parts.filter(part => part.initial);
    if (initial.length < 2 || hasFlat(initial[0].text)) return parts;
    const withFlat = initial.filter(part => hasFlat(part.text));
    if (withFlat.length !== 1) return parts;
    return [withFlat[0], ...parts.filter(part => part !== withFlat[0])];
}

function damageText(item: FoundryCreature['items'][number]): string {
    const rolls = isRec(item.system.damageRolls) ? Object.values(item.system.damageRolls) : [];
    const parts = baseDamageFirst(rolls.flatMap(roll => {
        if (!isRec(roll) || !str(roll.damage)) return [];
        const type = str(roll.damageType);
        // "persistent" e "splash" non sono parte del colpo iniziale: restano nel testo con la loro etichetta
        const category = str(roll.category) === 'persistent' || str(roll.category) === 'splash' ? ` ${str(roll.category)}` : '';
        return [{ text: `${str(roll.damage)}${category}${type ? ` ${words(type)}` : ''}`, initial: !category }];
    })).map(part => part.text);
    const effects = isRec(item.system.attackEffects) ? arr(item.system.attackEffects.value) : [];
    const custom = isRec(item.system.attackEffects) ? str(item.system.attackEffects.custom).trim() : '';
    const extras = [...effects.map(effect => words(str(effect))), custom].filter(Boolean).map(text => text.replace(/^./, ch => ch.toLowerCase()));
    return `${parts.join(' plus ')}${extras.length ? `${parts.length ? ' plus ' : ''}${extras.join(', ')}` : ''}`;
}

function convertAttack(item: FoundryCreature['items'][number]): MonsterAttack {
    // Tratti come slug ("reach-10", "range-increment-30"): si traducono e si convertono in metri alla resa (monsterTraitLabel)
    const traits = isRec(item.system.traits) ? arr(item.system.traits.value).map(str).filter(Boolean) : [];
    const range = isRec(item.system.range) ? item.system.range : null;
    if (range && typeof range.increment === 'number') traits.push(`range-increment-${range.increment}`);
    else if (range && typeof range.max === 'number') traits.push(`range-${range.max}`);
    const bonus = isRec(item.system.bonus) ? num(item.system.bonus.value) : 0;
    return { name: item.name, bonus, damage: damageText(item), traits: traits.join(', ') };
}

function actionCost(system: Rec): MonsterAction['cost'] {
    const type = isRec(system.actionType) ? str(system.actionType.value) : '';
    if (type === 'passive') return 'passive';
    if (type === 'reaction') return 'reaction';
    if (type === 'free') return 'free';
    const count = isRec(system.actions) ? num(system.actions.value, 1) : 1;
    const cost = count >= 3 ? 'three' : count === 2 ? 'two' : 'one';
    return monsterActionCosts.includes(cost) ? cost : 'one';
}

function convertAction(item: FoundryCreature['items'][number]): MonsterAction {
    const description = isRec(item.system.description) ? cleanCreatureText(item.system.description.value) : '';
    const slugs = isRec(item.system.traits) ? arr(item.system.traits.value).map(str).filter(Boolean) : [];
    const traits = slugs.length ? `(${slugs.map(slug => formatTraitLabel(slug)).join(', ')}) ` : '';
    return { name: item.name, cost: actionCost(item.system), text: `${traits}${description}`.trim() };
}

type FoundryItem = FoundryCreature['items'][number];

/** "Truespeech (Constant)" -> nome "Truespeech", frequenza constant; "Heal (At Will, Self Only)" -> atWill + nota "Self Only". */
function parseSpellName(raw: string): { name: string; frequency: 'constant' | 'atWill' | null; note?: string } {
    let name = raw.trim();
    let frequency: 'constant' | 'atWill' | null = null;
    const rest: string[] = [];
    // Piu' parentesi in coda ("Create Water (At Will) (See Desert Thirst)"): si tolgono dall'ultima
    for (let match = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(name); match && match[1]; match = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(name)) {
        name = match[1].trim();
        const pieces: string[] = [];
        for (const piece of match[2].split(/[,;]/).map(part => part.trim()).filter(Boolean)) {
            if (/^constant$/i.test(piece)) frequency = 'constant';
            else if (/^at[- ]will$/i.test(piece)) frequency = frequency ?? 'atWill';
            else pieces.push(piece);
        }
        rest.unshift(...pieces);
    }
    return { name, frequency, note: rest.length ? rest.join(', ') : undefined };
}

function spellEntryFrom(rawName: string): { entry: MonsterSpellEntry; frequency: 'constant' | 'atWill' | null } {
    const parsed = parseSpellName(rawName);
    const entry: MonsterSpellEntry = { name: parsed.name };
    if (parsed.note) entry.note = parsed.note;
    return { entry, frequency: parsed.frequency };
}

const isCantrip = (item: FoundryItem): boolean => isRec(item.system.traits) && arr(item.system.traits.value).includes('cantrip');
const baseRank = (item: FoundryItem): number => (isRec(item.system.level) ? num(item.system.level.value, 1) : 1);
/** Rango a cui l'incantesimo e' lanciato: quello potenziato dell'item, altrimenti il suo rango base. */
const castRank = (item: FoundryItem): number => {
    const location = isRec(item.system.location) ? item.system.location : {};
    return typeof location.heightenedLevel === 'number' && location.heightenedLevel > 0 ? location.heightenedLevel : baseRank(item);
};

/** Aggiunge uno spell al gruppo (kind, rank) creandolo se serve; lo stesso nome nello stesso gruppo somma le copie. */
function addToGroup(groups: MonsterSpellGroup[], kind: MonsterSpellGroup['kind'], rank: number, entry: MonsterSpellEntry): void {
    let group = groups.find(candidate => candidate.kind === kind && candidate.rank === rank);
    if (!group) { group = { kind, rank, spells: [] }; groups.push(group); }
    const same = group.spells.find(spell => spell.name === entry.name && spell.note === entry.note);
    if (same) same.times = (same.times ?? 1) + (entry.times ?? 1);
    else group.spells.push(entry);
}

const groupOrder = (group: MonsterSpellGroup): number => {
    if (group.kind === 'rank') return 1000 - group.rank;       // ranghi dal piu' alto
    if (group.kind === 'cantrip') return 2000;
    if (group.kind === 'atWill') return 3000 - group.rank;
    return 4000 - group.rank;                                   // costanti
};

/**
 * Voci di lancio (spellcastingEntry + spell) -> `MonsterSpellcasting[]`. Funzione pura.
 * - preparati: gli incantesimi stanno negli slot dell'item (`slots.slotN.prepared[].id`), il rango e' quello dello slot; copie ripetute = "xN"
 * - spontanei / innati / focus: gli item `spell` puntano alla voce con `location.value`; rango = `heightenedLevel` o rango base
 * - trucchetti: rango = potenziamento dell'item, poi `autoHeightenLevel` della voce, poi meta' del livello della creatura (arrotondata per eccesso)
 * - "(Constant)" / "(At Will)" nel nome -> gruppi a parte; altre parentesi ("Self Only") diventano `note`
 * - CD e attacco sono quelli del JSON (`spelldc.dc` / `spelldc.value`); un valore 0 o assente non si mostra
 */
export function convertSpellcasting(items: FoundryItem[], creatureLevel: number, focusPoints = 0): MonsterSpellcasting[] {
    const spellItems = items.filter(item => item.type === 'spell');
    const result: MonsterSpellcasting[] = [];
    for (const entryItem of items.filter(item => item.type === 'spellcastingEntry')) {
        const system = entryItem.system;
        const prepared = isRec(system.prepared) ? str(system.prepared.value) : '';
        const kind = (monsterSpellcastingKinds as readonly string[]).includes(prepared) ? prepared as MonsterSpellcasting['kind'] : null;
        if (!kind) continue;
        const slots = isRec(system.slots) ? system.slots : {};
        const autoHeighten = isRec(system.autoHeightenLevel) ? system.autoHeightenLevel.value : undefined;
        const cantripRank = (item?: FoundryItem): number => {
            const own = item && isRec(item.system.location) && typeof item.system.location.heightenedLevel === 'number' ? item.system.location.heightenedLevel : 0;
            if (own > 0) return own;
            if (typeof autoHeighten === 'number' && autoHeighten > 0) return autoHeighten;
            return Math.min(10, getAutoHeightenRank(creatureLevel));   // un trucchetto non supera il 10° rango (creature di livello 21+)
        };
        const groups: MonsterSpellGroup[] = [];

        if (kind === 'prepared') {
            for (const [slotKey, rawSlot] of Object.entries(slots)) {
                const match = /^slot(\d+)$/.exec(slotKey);
                if (!match || !isRec(rawSlot)) continue;
                const slotRank = Number(match[1]);
                for (const ref of arr(rawSlot.prepared)) {
                    if (!isRec(ref)) continue;
                    const item = spellItems.find(spell => spell._id === ref.id);
                    const rawName = item ? item.name : str(ref.name);
                    // «Empty Slot (drag spell here)»: segnaposto di Foundry rimasto nei dati, non è un incantesimo
                    if (!rawName || /^empty slot\b/i.test(rawName)) continue;
                    const { entry } = spellEntryFrom(rawName);
                    if (slotRank === 0) addToGroup(groups, 'cantrip', cantripRank(item), entry);
                    else addToGroup(groups, 'rank', slotRank, entry);
                }
            }
        } else {
            for (const item of spellItems.filter(spell => isRec(spell.system.location) && spell.system.location.value === entryItem._id && !/^empty slot\b/i.test(spell.name))) {
                const { entry, frequency } = spellEntryFrom(item.name);
                const uses = isRec(item.system.location) && isRec(item.system.location.uses) ? num(item.system.location.uses.max) : 0;
                if (kind === 'innate' && uses > 1) entry.times = uses;
                // La frequenza (Constant / At Will) vince sul tratto cantrip: «Detect Magic (Constant)» e' un incantesimo costante
                if (frequency === 'constant') addToGroup(groups, 'constant', isCantrip(item) ? cantripRank(item) : castRank(item), entry);
                else if (frequency === 'atWill') addToGroup(groups, 'atWill', isCantrip(item) ? cantripRank(item) : castRank(item), entry);
                else if (isCantrip(item)) addToGroup(groups, 'cantrip', cantripRank(item), entry);
                // Gli incantesimi di focalizzazione si potenziano al rango automatico della voce, come i trucchetti
                else if (kind === 'focus') addToGroup(groups, 'rank', Math.max(baseRank(item), cantripRank(item)), entry);
                else addToGroup(groups, 'rank', castRank(item), entry);
            }
            if (kind === 'spontaneous') {
                for (const group of groups) {
                    const slot = group.kind === 'rank' && isRec(slots[`slot${group.rank}`]) ? (slots[`slot${group.rank}`] as Rec) : null;
                    if (slot && num(slot.max) > 0) group.slots = num(slot.max);
                }
            }
        }
        if (groups.length === 0) continue;
        groups.sort((a, b) => groupOrder(a) - groupOrder(b));
        const dcData = isRec(system.spelldc) ? system.spelldc : {};
        const dc = num(dcData.dc);
        const attack = num(dcData.value);
        const casting: MonsterSpellcasting = {
            tradition: isRec(system.tradition) ? str(system.tradition.value) : '',
            kind, groups,
        };
        if (dc > 0) casting.dc = dc;
        if (attack !== 0) casting.attack = attack;
        if (kind === 'focus' && focusPoints > 0) casting.focusPoints = focusPoints;
        if (/\bcoven\b/i.test(str(entryItem.name))) casting.coven = true;
        result.push(casting);
    }
    // Rituali: item `spell` con `system.ritual` che non stanno in nessuna voce di lancio (location nulla). Gruppo a parte, in coda.
    const entryIds = new Set(items.filter(item => item.type === 'spellcastingEntry').map(item => item._id));
    const ritualGroups: MonsterSpellGroup[] = [];
    for (const item of spellItems) {
        const location = isRec(item.system.location) ? item.system.location : {};
        if (!isRec(item.system.ritual) || entryIds.has(str(location.value))) continue;
        addToGroup(ritualGroups, 'rank', baseRank(item), spellEntryFrom(item.name).entry);
    }
    if (ritualGroups.length > 0) {
        ritualGroups.sort((a, b) => groupOrder(a) - groupOrder(b));
        result.push({ tradition: '', kind: 'ritual', groups: ritualGroups });
    }
    return result;
}

/**
 * Converte il JSON Foundry di una creatura in uno statblock. Non modifica l'ingresso.
 * Ogni campo mancante o malformato ripiega su un valore neutro (mai `null`/`undefined` nel testo).
 */
export function foundryCreatureToGMMonster(creature: FoundryCreature, options: ConvertOptions = {}): GMMonster {
    const system = creature.system as Rec;
    const attributes = isRec(system.attributes) ? system.attributes : {};
    const details = isRec(system.details) ? system.details : {};
    const abilities = isRec(system.abilities) ? system.abilities : {};
    const saves = isRec(system.saves) ? system.saves : {};
    const perception = isRec(system.perception) ? system.perception : {};
    const traits = isRec(system.traits) ? system.traits : {};
    const items = arr(creature.items).filter((item): item is FoundryCreature['items'][number] => isRec(item) && isRec(item.system));

    const base = createGMMonster();
    const ability = (key: string) => (isRec(abilities[key]) ? num((abilities[key] as Rec).mod) : 0);
    const save = (key: string) => (isRec(saves[key]) ? num((saves[key] as Rec).value) : 0);
    const size = SIZE_MAP[str(isRec(traits.size) ? traits.size.value : '')] ?? 'medium';
    const rarity = str(traits.rarity);

    const noteSaves = [
        ...(['fortitude', 'reflex', 'will'] as const).map(key => {
            const detail = isRec(saves[key]) ? str((saves[key] as Rec).saveDetail).trim() : '';
            return detail ? `${capitalized(key)}: ${detail}` : '';
        }),
        isRec(attributes.allSaves) ? str(attributes.allSaves.value).trim() : '',
    ].filter(Boolean).join('; ');

    const hp = isRec(attributes.hp) ? attributes.hp : {};
    const ac = isRec(attributes.ac) ? attributes.ac : {};
    const publication = isRec(details.publication) ? details.publication : {};
    const resources = isRec(system.resources) ? system.resources : {};
    const focus = isRec(resources.focus) ? resources.focus : {};
    const focusPoints = Math.max(num(focus.max), num(focus.value));
    const publicNotes = cleanCreatureText(details.publicNotes);
    const blurb = cleanCreatureText(details.blurb);

    const monster: GMMonster = {
        ...base,
        id: options.id ?? `db:${creature._id}`,
        name: str(creature.name),
        nameIt: '',
        level: num(isRec(details.level) ? details.level.value : 0),
        // Slug, non etichette: la lingua si applica alla resa (la copia nel bestiario non resta bloccata in una lingua)
        traits: arr(traits.value).map(str).filter(Boolean).join(', '),
        size: monsterSizes.includes(size) ? size : 'medium',
        rarity: (monsterRarities as readonly string[]).includes(rarity) ? rarity as GMMonster['rarity'] : 'common',
        perception: num(perception.mod),
        fortitude: save('fortitude'), reflex: save('reflex'), will: save('will'),
        ac: num(ac.value, 10), hp: Math.max(1, num(hp.max, 1)), hardness: num(attributes.hardness),
        // Senza velocita' nei dati: mai il "25 ft" predefinito dello statblock, che direbbe una cosa falsa.
        speeds: speedsText(attributes) || '—',
        str: ability('str'), dex: ability('dex'), con: ability('con'), int: ability('int'), wis: ability('wis'), cha: ability('cha'),
        skills: skillsText(system, items),
        languages: languagesText(details),
        senses: sensesText(perception),
        immunities: defenseList(attributes.immunities, false),
        weaknesses: defenseList(attributes.weaknesses, true),
        resistances: defenseList(attributes.resistances, true),
        attacks: items.filter(item => item.type === 'melee').map(convertAttack),
        actions: items.filter(item => item.type === 'action').map(convertAction),
        spells: '',
        description: [blurb, publicNotes].filter(Boolean).join(' '),
        descriptionIt: '',
        source: str(publication.title),
        acNote: str(ac.details).trim() || undefined,
        hpNote: str(hp.details).trim() || undefined,
        saveNote: noteSaves || undefined,
        spellcasting: convertSpellcasting(items, num(isRec(details.level) ? details.level.value : 0), focusPoints),
    };
    // Campi opzionali assenti: non scriverli come `undefined` (il JSON salvato resta pulito).
    for (const key of ['source', 'acNote', 'hpNote', 'saveNote'] as const) if (!monster[key]) delete monster[key];
    if (!monster.spellcasting || monster.spellcasting.length === 0) delete monster.spellcasting;
    return monster;
}
