/**
 * Human-readable text for the Foundry predicate atoms shown next to optional roll modifiers
 * ("action:shove", "inflicts:fatigued", "item:trait:fear", "target:trait:fey", "self:effect:rage").
 */

import { formatDistance } from './formatDistance';
import { weaponSwitchActivationName } from './rollOptionToggleName';
import { rollAtomWordIt } from './rollAtomWordsIt';
import { pruneRollAtomTree, rollAtomTreeLeaves as leavesOf, type RollAtomTree, type RollAtomsJoin } from './rollAtomTree';
import { strikeTraitText } from './traitLabel';

export interface RollAtomContext {
    t: (key: string) => string;
    language: string;
    /** Localized name of a game entity, or undefined when unknown */
    entityName?: (kind: RollAtomEntity, slug: string) => string | undefined;
    /** The name the row shows next to the conditions: a condition that only repeats it is left out (formatRollAtoms) */
    shownName?: string;
    /** Selectors of the row: on defences `item:magical` is the effect to defend against, not an item of the character */
    selectors?: string[];
}

const DEFENSE_SELECTORS = new Set(['ac', 'saving-throw', 'all-saves', 'fortitude', 'reflex', 'will', 'fortitude-dc', 'reflex-dc', 'will-dc']);

/**
 * Kinds of game entity an atom can name. 'trait' always answers (prettified when unknown);
 * 'knownTrait' / 'feat' / 'weapon' / 'skill' answer only when the entity exists.
 */
export type RollAtomEntity = 'action' | 'condition' | 'trait' | 'knownTrait' | 'feat' | 'weapon' | 'skill' | 'choice' | 'actionQualifier' | 'featChoice'
    // A Thaumaturge implement ("lantern" -> "Lanterna")
    | 'implement'
    // Any named game entity (feat, heritage, library effect, action, class feature): answers only when it finds a name
    | 'named';

/** Unresolved Foundry reference (`{actor|signature}`, `{item|flags...}`): no readable text without a dictionary entry */
const UNRESOLVED_REF = /\{[A-Za-z]+\|[^}]*\}/;

export const prettifySlug = (slug: string): string =>
    slug.split(/[-_]/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

// `notKey`: the label of the negated atom, which replaces «non: <label>» («non: Effetto con tratto: Agile» read badly, QA n264 V3)
const KINDS: Array<{ prefix: string; key: string; notKey?: string; entity?: RollAtomEntity; dict?: string }> = [
    { prefix: 'action:', key: 'situational.atom.action', entity: 'action' },
    { prefix: 'inflicts:', key: 'situational.atom.inflicts', entity: 'condition' },
    { prefix: 'item:trait:', key: 'situational.atom.itemTrait', notKey: 'situational.atom.itemTraitNot', entity: 'trait' },
    { prefix: 'target:trait:', key: 'situational.atom.targetTrait', entity: 'trait' },
    { prefix: 'origin:trait:', key: 'situational.atom.originTrait', entity: 'trait' },
    { prefix: 'self:trait:', key: 'situational.atom.selfTrait', entity: 'trait' },
    // Miglioria dell'Automa («enhancement:arcane-propulsion»): è il talento omonimo, senza etichetta davanti.
    // `key` non esiste nei dizionari di proposito: `t(key)` ricade sulla chiave stessa e `formatRollAtom` mostra solo il nome.
    { prefix: 'enhancement:', key: 'situational.atom.enhancement', entity: 'feat' },
    { prefix: 'self:effect:', key: 'situational.atom.selfEffect', entity: 'named' },
    { prefix: 'target:effect:', key: 'situational.atom.targetEffect', entity: 'named' },
    { prefix: 'self:condition:', key: 'situational.atom.selfCondition', entity: 'condition' },
    { prefix: 'target:condition:', key: 'situational.atom.targetCondition', entity: 'condition' },
    { prefix: 'damage:type:', key: 'situational.atom.damageType', dict: 'damage.' },
    { prefix: 'item:group:', key: 'situational.atom.weaponGroup', dict: 'situational.weaponGroup.' },
    { prefix: 'item:base:', key: 'situational.atom.weaponBase', entity: 'weapon' },
    { prefix: 'terrain:', key: 'situational.atom.terrain', dict: 'situational.terrain.' },
    // La marca senza voce nel dizionario e' quella di un talento («precise-debilitations»): il suo nome
    { prefix: 'target:mark:', key: 'situational.atom.targetMark', dict: 'situational.mark.', entity: 'feat' },
    // La CA contro gli attacchi della preda (Astuzia Superiore, anche quello condiviso): l'attaccante e' la creatura marcata
    { prefix: 'origin:mark:', key: 'situational.atom.originMark', dict: 'situational.mark.', entity: 'feat' },
    { prefix: 'self:size:', key: 'situational.atom.selfSize', dict: 'situational.size.' },
    { prefix: 'target:size:', key: 'situational.atom.targetSize', dict: 'situational.size.' },
    { prefix: 'check:statistic:', key: 'situational.atom.checkStatistic', entity: 'skill' },
    { prefix: 'werecreature:', key: 'situational.atom.werecreature', dict: 'situational.werecreature.' },
    { prefix: 'devil-form:', key: 'situational.atom.devilForm', dict: 'situational.devilForm.' },
    { prefix: 'check:roll:total:natural:', key: 'situational.atom.naturalRoll' },
    { prefix: 'item:proficiency:rank:', key: 'situational.atom.itemProficiency', dict: 'situational.profRank.' },
];

const SPEED_WORDS = new Set(['climb', 'swim', 'fly', 'burrow']);

/** A movement type in a condition («solo se: Scalata»): the Speed noun («Scalata», «Nuoto», «Volo», «Scavo»), not the action of the same name («Scalare») */
const speedWord = (slug: string, ctx: RollAtomContext): string | undefined => {
    if (!SPEED_WORDS.has(slug)) return undefined;
    const key = `situational.speedType.${slug}`;
    const v = ctx.t(key);
    return v && v !== key ? v : undefined;
};

/**
 * The terrains of Terrain Expertise and the Ranger's favored terrain: the same names the feat's options show. The data write
 * «plain», the Ranger table «plains».
 */
const terrainName = (slug: string, ctx: RollAtomContext): string | undefined => {
    const key = `ranger.terrain.${slug === 'plain' ? 'plains' : slug}`;
    const name = ctx.t(key);
    return name && name !== key ? name : undefined;
};

/** Readable label for one predicate atom; unknown shapes fall back to a prettified last segment. */
export function formatRollAtom(rawAtom: string, ctx: RollAtomContext): string {
    const negated = rawAtom.startsWith('not:');
    const atom = negated ? rawAtom.slice(4) : rawAtom;
    // A negated condition with words of its own for the whole atom («not:item:trait:unarmed» = «non è un attacco senz'armi»)
    if (negated) {
        const wholeKey = `situational.situation.${rawAtom}`;
        const whole = ctx.t(wholeKey);
        if (whole && whole !== wholeKey) return whole;
    }
    // The label already says «not» (KINDS `notKey`)
    let negationSaid = false;
    const onDefense = atom === 'item:magical' && !!ctx.selectors?.length && ctx.selectors.every(s => DEFENSE_SELECTORS.has(s));
    const knownKey = onDefense ? 'situational.atom.magicalEffects' : `situational.situation.${atom}`;
    const known = ctx.t(knownKey);
    let text: string;
    // A switch of a weapon (Chimera Flail's Pouncing Whirl, Fire Poi lit...): the same name as its row in the situational panel, never a second one
    const weaponSwitch = weaponSwitchActivationName(atom, ctx.language);
    if (weaponSwitch) {
        const not = ctx.t('situational.atom.not');
        return negated ? `${not && not !== 'situational.atom.not' ? not : 'not'}: ${weaponSwitch}` : weaponSwitch;
    }
    // «target-conditions-2» (Crudeltà Sgargiante): il numero di condizioni del bersaglio
    const conditionsCount = /^target-conditions-(\d+)$/.exec(atom);
    const countKey = 'situational.atom.targetConditionsCount';
    // Distance roll option (Torch Goblin: «target:distance:5»): the exact distance in feet, shown in metres in Italian (1,5 m = 5 ft)
    const distance = atom.match(/^(target|origin):distance:(\d+)$/);
    // A Hit Point threshold (rollAtomTree `hpThresholdAtom`)
    const hpThreshold = /^hp-percent:(lt|lte|gt|gte):(\d+)$/.exec(atom);
    // «within N feet» (rollAtomTree, from an `lte` on the distance)
    const within = atom.match(/^(target|origin):within:(\d+)$/);
    // Thaumaturge: that implement is held («implement:lantern:equipped», «shield-implement:equipped», «weapon-implement:equipped»): which one,
    // not the word «Equipped»
    const implement = atom.match(/^(?:implement:([a-z]+)|([a-z]+)-implement):equipped$/);
    if (distance) {
        const key = distance[1] === 'target' ? 'situational.atom.targetDistance' : 'situational.atom.originDistance';
        const template = ctx.t(key);
        text = (template && template !== key ? template : distance[1] === 'target' ? 'Target at {distance}' : 'Origin at {distance}')
            .replace('{distance}', formatDistance(Number(distance[2]), ctx.language));
    } else if (hpThreshold) {
        const key = `situational.atom.hpPercent.${hpThreshold[1]}`;
        const template = ctx.t(key);
        text = (template && template !== key ? template : `Hit Points ${hpThreshold[1]} {n}%`).replace('{n}', hpThreshold[2]);
    } else if (within) {
        const key = within[1] === 'target' ? 'situational.atom.targetWithin' : 'situational.atom.originWithin';
        const template = ctx.t(key);
        text = (template && template !== key ? template : within[1] === 'target' ? 'Target within {distance}' : 'Origin within {distance}')
            .replace('{distance}', formatDistance(Number(within[2]), ctx.language));
    } else if (known && known !== knownKey) {
        text = known;
    } else if (implement) {
        const slug = implement[1] ?? implement[2];
        const key = 'situational.atom.implementEquipped';
        const label = ctx.t(key);
        text = `${label && label !== key ? label : 'Implement held'}: ${ctx.entityName?.('implement', slug) || prettifySlug(slug)}`;
    } else if (conditionsCount && ctx.t(countKey) && ctx.t(countKey) !== countKey) {
        text = ctx.t(countKey).replace('{n}', conditionsCount[1]);
    } else if (UNRESOLVED_REF.test(atom)) {
        // A reference to a choice/actor value that was not resolved: never shown raw (before KINDS, or «item:trait:{actor|…}» prints it)
        return '';
    } else {
        // Lotto 2G: the approved Italian words for this whole atom (rollAtomWordsIt.ts); an atom with a label keeps it in front
        const numbered = /^(?:dice:slug:)?(deadly-d\d+|volley-\d+|reload-\d+)$/.exec(atom);
        const approved = ctx.language !== 'it' ? undefined
            // «Letale d8», «Parabola 9 m», «Ricarica 0»: a weapon trait with its number, named as on the weapon cards
            : numbered ? strikeTraitText(numbered[1], 'it', ctx.t) : rollAtomWordIt(atom);
        const kind = KINDS.find(k => atom.startsWith(k.prefix));
        if (kind) {
            const slug = atom.slice(kind.prefix.length);
            const dictKey = kind.dict ? `${kind.dict}${slug}` : undefined;
            const fromDict = dictKey ? ctx.t(dictKey) : undefined;
            // "action:perform:acting": the action and its qualifier (a pick of the feat that grants the bonus), each named on its own
            const colon = kind.entity === 'action' && !/^perform:(acting|comedy|dance|keyboards|oratory|percussion|singing|strings|winds)$/.test(slug) ? slug.indexOf(':') : -1;
            // "action:trait:downtime": a trait of the action, not an action called "trait"
            const actionTrait = colon > 0 && slug.slice(0, colon) === 'trait';
            const actionPick = (): string => {
                const action = ctx.entityName?.('action', slug.slice(0, colon)) || prettifySlug(slug.slice(0, colon));
                // The qualifier is looked up first as "<action>:<qualifier>" (its meaning depends on the action), then as a plain pick
                const pick = ctx.entityName?.('actionQualifier', slug) || ctx.entityName?.('choice', slug.slice(colon + 1)) || prettifySlug(slug.slice(colon + 1));
                // In English «Perform: Singing» reads as a raw predicate (the EN audit's «perform» rule): the specialty goes in brackets
                return ctx.language !== 'it' && slug.slice(0, colon) === 'perform' ? `${action} (${pick})` : `${action}: ${pick}`;
            };
            const qualified = colon <= 0 ? undefined
                : actionTrait ? (ctx.entityName?.('trait', slug.slice(colon + 1)) || prettifySlug(slug.slice(colon + 1)))
                    : actionPick();
            // "enhancement:arcane-locomotion:increase": the feat is the first segment, the rest is its choice.
            // The choice is looked up first as "<feat>:<choice>" (its meaning depends on the feat), then as a plain pick.
            const featColon = kind.prefix === 'enhancement:' ? slug.indexOf(':') : -1;
            const featName = featColon <= 0 ? '' : (ctx.entityName?.('feat', slug.slice(0, featColon)) || prettifySlug(slug.slice(0, featColon)));
            const featChoice = featColon <= 0 ? '' : slug.slice(featColon + 1);
            // Empty choice ("enhancement:x:"): only the feat name, no dangling ": "
            const featWithChoice = featColon <= 0 ? undefined
                : !featChoice ? featName
                    : `${featName}: ${ctx.entityName?.('featChoice', slug) || ctx.entityName?.('choice', featChoice) || featChoice.split(':').map(prettifySlug).join(' ')}`;
            const name = approved || qualified || featWithChoice || (fromDict && fromDict !== dictKey ? fromDict : undefined)
                || (kind.prefix === 'terrain:' ? terrainName(slug, ctx) : undefined)
                || (kind.entity && ctx.entityName?.(kind.entity, slug)) || prettifySlug(slug);
            const notLabel = negated && kind.notKey ? ctx.t(kind.notKey) : undefined;
            negationSaid = !!notLabel && notLabel !== kind.notKey;
            const label = negationSaid ? notLabel : ctx.t(actionTrait ? 'situational.atom.actionTrait' : kind.key);
            text = label && label !== kind.key ? `${label}: ${name}` : name;
        } else if (approved) {
            text = approved;
        } else if (!atom.includes(':')) {
            // Bare roll option: a feat/action named by its slug, a trait ("necromancy"), else a prettified slug
            text = ctx.entityName?.('feat', atom) || ctx.entityName?.('skill', atom) || ctx.entityName?.('knownTrait', atom) || ctx.entityName?.('choice', atom) || speedWord(atom, ctx) || ctx.entityName?.('named', atom) || prettifySlug(atom);
        } else {
            // "chimeras-claw:dragon-head", "shawl-of-seasons:change-of-seasons:spring": the last segment is the pick of an item/feat choice
            const last = atom.split(':').pop() || atom;
            text = ctx.entityName?.('choice', last) || speedWord(last, ctx) || ctx.entityName?.('skill', last) || ctx.entityName?.('named', last) || prettifySlug(last);
        }
    }
    if (!text || !negated || negationSaid) return text;
    const not = ctx.t('situational.atom.not');
    return `${not && not !== 'situational.atom.not' ? not : 'not'}: ${text}`;
}

/** The category label a written condition starts with («Azione», «Tratto bersaglio»), when it comes from KINDS. A negation has none: «non A o B» would be ambiguous */
function labelHead(atom: string, text: string, ctx: RollAtomContext): string | undefined {
    const kind = KINDS.find(k => atom.startsWith(k.prefix));
    if (!kind) return undefined;
    const label = ctx.t(atom.startsWith('action:trait:') ? 'situational.atom.actionTrait' : kind.key);
    return text.startsWith(`${label}: `) ? label : undefined;
}

const plainSlug = (s: string): string => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Atoms that say nothing to the player when listed as a condition: the action cost used only to gate multi-action
 * effects ("action:cost") and the feature's own junction option ("junction:fire:impulse", already the effect source).
 */
const isTechnicalAtom = (rawAtom: string): boolean => {
    const atom = rawAtom.startsWith('not:') ? rawAtom.slice(4) : rawAtom;
    return /^(self:)?action:cost(:|$)/.test(atom) || atom.startsWith('junction:') || INTERNAL_LABELS.has(atom);
};

/**
 * The tag Deadly Grace writes on the weapons it gives deadly to (proposte-nomi-fix.md, 2c «Non sono nomi»): not something the player can
 * check, and the «Letale dN» conditions listed next to it already say which weapons count.
 */
const INTERNAL_LABELS = new Set(['deadly-from-deadly-grace', 'item:tag:deadly-from-deadly-grace']);

/**
 * Joins atom labels. Bare atoms equal to the slug of the feature itself (e.g. "youre-next" for You're Next)
 * are the feature's own roll option, not a condition, so they are dropped when `sourceName` is given.
 */
export function formatRollAtoms(atoms: string[], ctx: RollAtomContext, sourceName?: string, join?: RollAtomsJoin): string {
    const own = sourceName ? plainSlug(sourceName) : '';
    // "agile-hand-penalty" / "winged-warrior-dedication-fly-bonus" are options of the feature itself (its slug followed by a suffix)
    const isOwn = (a: string) => !!own && !a.includes(':') && (plainSlug(a) === own || a.startsWith(`${own}-`));
    const written = atoms
        .filter(a => !isOwn(a) && !isTechnicalAtom(a))
        .map(atom => ({ atom, label: formatRollAtom(atom, ctx) }))
        .filter(x => x.label);
    // A bare condition that is only the name of the row again («Scarecrow (only if: Scarecrow)») is written once, as the name. A prefixed one
    // says more than the name («target:concealable-tools» = which target, «spell-effect:tongues» = which spell is on you) and stays, as does
    // one alternative of an `or`: leaving any of these out would change the condition
    const same = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
    const shown = ctx.shownName ? same(ctx.shownName) : '';
    const repeatsName = (atom: string, label: string) => !!shown && !atom.includes(':') && same(label) === shown;
    // Atoms that come from one `or` are alternatives («A o B»), from one `and` all are needed («A e B»): a plain list reads as «all of them» (lotto R6)
    // Conditions of one group that share their category label are written under it once («Azione: Mentire o Intuire»)
    type Part = { text: string; head?: string };
    const listOf = (items: Part[], op: 'and' | 'or'): string => {
        let parts = items.map(i => i.text);
        const heads = [...new Set(items.flatMap(i => i.head ?? []))];
        if (items.filter(i => i.head).length > heads.length) {
            // What has no label goes first: after a label it would read as one more of its kind
            const ordered = [...items.filter(i => !i.head), ...heads.flatMap(h => items.filter(i => i.head === h))];
            parts = ordered.map((item, i) => item.head && item.head === ordered[i - 1]?.head ? item.text.slice(item.head.length + 2) : item.text);
        }
        return parts.length > 1
            ? `${parts.slice(0, -1).join(', ')} ${ctx.t(op === 'or' ? 'situational.joinOr' : 'situational.joinAnd')} ${parts[parts.length - 1]}`
            : parts.join('');
    };
    const partOf = (atom: string, label: string): Part => ({ text: label, head: labelHead(atom, label, ctx) });
    // A mix of the two: the tree of the predicate, each inner group between parentheses. Only when every listed atom has its place in it
    if (typeof join === 'object') {
        const labelOf = new Map(written.map(x => [x.atom, x.label]));
        const listed = pruneRollAtomTree(join, node => labelOf.has(node.atom));
        const inTree = new Set(leavesOf(listed));
        if (written.every(x => inTree.has(x.atom))) {
            // The name of the row is left out of an «and» only, as below
            const tree = pruneRollAtomTree(listed, (node, parent) => parent === 'or' || !repeatsName(node.atom, labelOf.get(node.atom)!));
            const write = (node: RollAtomTree, inner: boolean): Part => {
                if ('atom' in node) return partOf(node.atom, labelOf.get(node.atom)!);
                const text = listOf(node.children.map(c => write(c, true)), node.op);
                return { text: inner ? `(${text})` : text };
            };
            return tree ? write(tree, false).text : '';
        }
    }
    const single = typeof join === 'string' ? join : undefined;
    const listed = single === 'or' && written.length > 1 ? written : written.filter(x => !repeatsName(x.atom, x.label));
    return single ? listOf(listed.map(x => partOf(x.atom, x.label)), single) : listed.map(x => x.label).join(', ');
}
