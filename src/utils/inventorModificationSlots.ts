/**
 * Che cosa offre uno slot di modifica dell'Inventore. Lo leggono la finestra dell'Inventore e la casella di Manifold Modifications
 * (slot 8), che salvano nello stesso posto: `character.inventorModifications`.
 */
import type { Character } from '../types/character';
import { getInventorModificationOptions, modSlug, type InventorModificationOption } from '../data/classFeatures';
import { alterWeapon } from './inventorWeaponAlterations';
import { getInventorInnovation } from './inventorInnovation';
import { LIGHT_MORTAR_MODIFICATIONS } from '../data/inventorLightMortarMods';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getArmor, getFeats, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { filesNamed, getClassFeatureFiles } from '../data/classFeatureFiles';

/** La ChoiceSet di uno slot: l'innovazione (1°), Innovazione Radicale (7°), Rivoluzionaria (15°), il talento Manifold Modifications (slot 8) */
export function getInventorSlotChoices(kind: string, slotLevel: number): Array<{ value: string; predicate?: unknown }> | undefined {
    const [file, flag] = slotLevel === 7 ? ['breakthrough-innovation.json', 'breakthroughModification']
        : slotLevel === 15 ? ['revolutionary-innovation.json', 'revolutionaryModification']
        : [`${kind}-innovation.json`, 'initialModification'];
    type Rules = Array<{ key?: string; flag?: string; choices?: unknown }>;
    const rules: Rules | undefined = slotLevel === 8
        ? getFeats().find(f => f.id === 'manifold-modifications')?.rules as Rules
        : Object.values(getClassFeatureFiles<{ system: { rules: Rules } }>('getInventorSlotChoices', filesNamed(file), file))[0]?.default.system.rules;
    const choices = rules?.find(r => r.key === 'ChoiceSet' && r.flag === (slotLevel === 8 ? 'modification' : flag))?.choices;
    // A filter (the armor's initial modification) is not a list: the tags already say it (getInventorModificationOptions)
    if (!Array.isArray(choices)) return undefined;
    const list = choices as Array<{ value: string; predicate?: unknown }>;
    if (slotLevel !== 15) return list;
    // Rivoluzionaria: «You can also choose an initial or breakthrough modification of the same type instead» (revolutionary-innovation). La
    // lista del dato ha due refusi, corretti con la voce del 7°: Speed Boosters due volte (la seconda al posto di Hyper Boosters, la sua
    // esclusione è `not hyper-boosters`) e Tangle Line che chiede `feature:tangle-line` (di averla già) invece di escluderla
    const breakthrough = (name: string) => (getInventorSlotChoices(kind, 7) ?? []).filter(c => modificationName(c.value) === name);
    return [
        ...list.flatMap(c => modificationName(c.value) === 'Tangle Line' ? breakthrough('Tangle Line') : [c]),
        ...(list.some(c => modificationName(c.value) === 'Hyper Boosters') ? [] : breakthrough('Hyper Boosters')),
    ];
}

/** Il nome del privilegio dentro il riferimento di compendio di una voce */
export const modificationName = (value: string) => value.slice(value.lastIndexOf('.') + 1);

/** `weapon-innovation:<…>` sull'arma scelta; `undefined` = non si sa (nessuna arma) */
function weaponAtom(weapon: LoadedWeapon | undefined, atom: string): boolean | undefined {
    if (!weapon) return undefined;
    const [what, value, extra] = atom.split(':');
    if (what === 'ranged') return weapon.range != null;
    if (what === 'melee') return weapon.range == null;
    if (what === 'thrown') return weapon.traits.some(t => t === 'thrown' || t.startsWith('thrown-'));
    if (what === 'category') return weapon.category === value;
    // «the two-hand trait»: le armi hanno `two-hand-d8`, `two-hand-d12`…
    if (what === 'trait') return weapon.traits.includes(value) || (value === 'two-handed' && weapon.traits.some(t => t.startsWith('two-hand-')));
    // «1+ mani» (gli archi) per il dato è `usage:hands:1+`, un altro atomo
    if (what === 'usage' && value === 'hands') return weapon.hands === Number(extra) && weapon.usage !== 'held-in-one-plus-hands';
    return undefined;
}

/** Tre esiti: vero, falso, non si sa (arma o tuta non ancora scelta): una voce si toglie solo con un «falso» */
function holds(predicate: unknown, atom: (a: string) => boolean | undefined): boolean | undefined {
    const every = (results: Array<boolean | undefined>) => results.includes(false) ? false : results.includes(undefined) ? undefined : true;
    const some = (results: Array<boolean | undefined>) => results.includes(true) ? true : results.includes(undefined) ? undefined : false;
    const not = (result: boolean | undefined) => result === undefined ? undefined : !result;
    const of = (list: unknown[]) => list.map(p => holds(p, atom));
    if (!predicate) return true;
    if (typeof predicate === 'string') return atom(predicate);
    if (Array.isArray(predicate)) return every(of(predicate));
    // One object can carry several operators (Blunt Shot: `nor` and `not`): all must hold
    const p = predicate as { and?: unknown[]; or?: unknown[]; not?: unknown; nor?: unknown[] };
    return every([
        p.and ? every(of(p.and)) : true,
        p.or ? some(of(p.or)) : true,
        p.not !== undefined ? not(holds(p.not, atom)) : true,
        p.nor ? not(some(of(p.nor))) : true,
    ]);
}

type SlotModification = { name: string; level: number };
type InnovationKind = NonNullable<ReturnType<typeof getInventorInnovation>>['id'];

const allOptions = (kind: InnovationKind): InventorModificationOption[] => kind === 'light-mortar'
    ? LIGHT_MORTAR_MODIFICATIONS.map(m => ({ name: m.name, level: m.level, suit: null }))
    : getInventorModificationOptions(kind, 15);

/** Dice se una voce si può prendere nello slot, date le modifiche attive più in basso (`lower`) e quelle già prese (`taken`) */
function slotTest(character: Character, kind: InnovationKind, slotLevel: number, lower: SlotModification[], taken: SlotModification[]) {
    const armor = kind === 'armor' && character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
    const suit = armor?.name === 'Power Suit' ? 'power' : armor?.name === 'Subterfuge Suit' ? 'subterfuge' : undefined;
    const takenSlugs = new Set(taken.map(m => modSlug(m.name)));
    const lowerSlugs = new Set(lower.map(m => modSlug(m.name)));
    // Costrutto e mortaio non hanno ChoiceSet: restano le liste dell'app
    const choices = kind === 'armor' || kind === 'weapon' ? getInventorSlotChoices(kind, slotLevel) : undefined;
    const listed = choices && new Map(choices.map(c => [modSlug(modificationName(c.value)), c.predicate]));
    const item = (character.equipment || []).find(e => e.innovation === 'weapon');
    const base = item && getWeapons().find(w => w.id === item.id);
    // I tratti contano sull'arma già modificata dagli slot più bassi (Dynamic Weighting dà two-hand, e Integrated Gauntlet non lo vuole)
    const weapon = base && { ...base, traits: alterWeapon(character, base, lower.map(m => m.name)).traits };
    const atom = (a: string): boolean | undefined => {
        if (a.startsWith('weapon-innovation:')) return weaponAtom(weapon, a.slice('weapon-innovation:'.length));
        if (a.startsWith('armor-innovation:')) return suit ? a === `armor-innovation:${suit}-suit` : undefined;
        if (a === 'feature:weapon-innovation' || a === 'feature:armor-innovation') return a === `feature:${kind}-innovation`;
        return a.startsWith('feature:') ? lowerSlugs.has(a.slice('feature:'.length)) : undefined;
    };
    return (o: InventorModificationOption) => fitsSlotLevel(o, slotLevel)
        && !takenSlugs.has(modSlug(o.name))
        && (!o.requires || o.requires.some(r => lowerSlugs.has(r)))
        && (!o.suit || !suit || o.suit === suit)
        && (!listed || (listed.has(modSlug(o.name)) && holds(listed.get(modSlug(o.name)), atom) !== false));
}

/** Lo slot 8 (Manifold Modifications) è una modifica iniziale in più */
const fitsSlotLevel = (o: InventorModificationOption, slotLevel: number) => slotLevel === 8 ? o.level === 1 : o.level <= slotLevel;

/** Le modifiche salvate in uno slot arrivato al livello dato (lo slot 8 con il talento) */
function reached(character: Character, level: number): SlotModification[] {
    const manifold = characterHasEffectiveFeatId({ ...character, level }, 'manifold-modifications');
    return (character.inventorModifications || []).filter(m => m.level <= level && (m.level !== 8 || manifold));
}

/**
 * Le modifiche che hanno effetto al livello dato. Una che oggi non si potrebbe prendere nel suo slot (cambiata arma, tuta o innovazione,
 * prerequisito spento, già presa più in basso) resta salvata e non conta, finché non torna adatta.
 */
export function getActiveInventorModifications(character: Character, level: number = character.level || 1): SlotModification[] {
    const saved = reached(character, level);
    const kind = saved.length ? getInventorInnovation(character)?.id : undefined;
    // Senza innovazione scelta non c'è nulla contro cui giudicare
    if (!kind) return saved;
    const all = allOptions(kind);
    const active: SlotModification[] = [];
    for (const m of [...saved].sort((a, b) => a.level - b.level)) {
        const option = all.find(o => o.name === m.name);
        // Il rango deve stare nello slot (lo slot 8, Manifold Modifications, vuole una modifica iniziale). Arma, tuta e prerequisiti si
        // giudicano poi con la lista del rango della modifica: al 15° vale anche una di rango più basso
        if (option && fitsSlotLevel(option, m.level) && slotTest(character, kind, option.level, active, active)(option)) active.push(m);
    }
    return active;
}

/** Le voci della ChoiceSet dello slot (con gli atomi letti), non già prese in un altro slot, più quella già salvata nello slot */
export function getInventorSlotOptions(character: Character, slotLevel: number): InventorModificationOption[] {
    const kind = getInventorInnovation(character)?.id;
    if (!kind) return [];
    const current = (character.inventorModifications || []).find(m => m.level === slotLevel)?.name || '';
    // Contano solo gli slot arrivati a questo livello (o a quello del personaggio): uno rimasto più in alto, o lo slot 8 senza il talento,
    // non blocca. Prerequisiti e atomi `feature:` guardano solo le modifiche attive più in basso
    const reach = Math.max(character.level || 1, slotLevel);
    const taken = reached(character, reach).filter(m => m.level !== slotLevel);
    const lower = getActiveInventorModifications(character, reach).filter(m => m.level < slotLevel);
    const test = slotTest(character, kind, slotLevel, lower, taken);
    return allOptions(kind).filter(o => o.name === current ? fitsSlotLevel(o, slotLevel) : test(o));
}

/** La modifica salvata nello slot che non ha effetto (vedi `getActiveInventorModifications`): la si segnala */
export function getUnfitModification(character: Character, slotLevel: number): string | undefined {
    const saved = (character.inventorModifications || []).find(m => m.level === slotLevel)?.name;
    if (!saved) return undefined;
    const reach = Math.max(character.level || 1, slotLevel);
    // Uno slot 8 senza il talento non è fra quelli raggiunti: non è la modifica a non valere
    if (!reached(character, reach).some(m => m.level === slotLevel)) return undefined;
    return getActiveInventorModifications(character, reach).some(m => m.level === slotLevel) ? undefined : saved;
}

/** Scrive (o svuota, con '') la modifica dello slot */
export function withInventorModification(character: Character, slotLevel: number, name: string): Character {
    const others = (character.inventorModifications || []).filter(m => m.level !== slotLevel);
    return { ...character, inventorModifications: name ? [...others, { name, level: slotLevel }] : others };
}
