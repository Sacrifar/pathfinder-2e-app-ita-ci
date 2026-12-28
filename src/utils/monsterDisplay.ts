/**
 * Resa dello statblock GM (fase 6 L8a): funzioni pure e leggere, usate da GMMonsterStatBlock.
 * Stanno qui e non nel convertitore per non portare il parser delle annotazioni nel bundle della pagina principale.
 */
import { formatMessage as fill } from './formatMessage';
import type { MonsterSpellcasting } from '../data/gmMonsters';
import { localizeTrait } from './traitLabel';
import { convertFeetInItalianText, formatDistance } from './formatDistance';
import { DAMAGE_TYPES, OTHER_DAMAGE_TYPE_IT, TYPED_DAMAGE_WORDS } from '../data/damageTypes';

const damageNames = [...DAMAGE_TYPES.flatMap(type => [type.en, type.it]), ...['holy', 'unholy'].flatMap(slug => [slug, OTHER_DAMAGE_TYPE_IT[slug]])];
const FLAT_DAMAGE = new RegExp('^(\\d+)\\s+(?:' + damageNames.join('|') + ')(?=\\s|$|[,.(])', 'i');
const CONJUNCTION = 'and(?:\\s+an\\s+additional)?|ed?(?:\\s+altri)?|con|with';
const NEXT_DAMAGE = new RegExp('(?:,\\s*|\\s+(?:' + CONJUNCTION + ')\\s+)(?=\\d+(?:d\\d+\\b|\\s+(?:'
    + damageNames.join('|') + '|persistent[ei]?|splash|spargimento|dann[oi]\\s+(?:persistent[ei]?|da spargimento))(?=\\s|$|[,.(])))', 'gi');
const typeSlugs = new Map(DAMAGE_TYPES.filter(type => type.icon && type.slug !== 'untyped' && type.slug !== 'precision')
    .flatMap(type => [[type.en, type.slug], [type.it, type.slug]] as const));
const TYPE_WORD = new RegExp('\\b(' + [...typeSlugs.keys()].join('|') + ')(?!\\p{L})', 'iu');

const TERM_START = new RegExp('(?:^|,|\\s(?:plus|più|\\+|' + CONJUNCTION + '))\\s*$', 'i');
const PERSISTENT = /\b(?:persistent[ei]?|bleed|sanguinamento)\b/i;
const SPLASH = /\b(?:splash|spargimento)\b/i;
// Include Italian plurals such as «danni spirituali persistenti».
const labelTypes = new Set(TYPED_DAMAGE_WORDS.filter(([, slug]) => damageNames.includes(slug)).map(([word]) => word));
const DAMAGE_WORD = '(?:' + [...labelTypes].join('|') + '|damage|dann[oi]|persistent[ei]?|splash|spargimento|a|da|di)';
const DAMAGE_LABEL = new RegExp('^' + DAMAGE_WORD + '(?:\\s+' + DAMAGE_WORD + ')*$', 'i');

function damagePieces(text: string): string[] {
    // Keep a spaced modifier with its die before splitting « + » between damage types.
    const compact = text.replace(/(\b\d+d\d+)\s*([+-])\s*(\d+)\b/gi, '$1$2$3')
        .replace(/\b\d+d\d+(?:[+-]\d+)?\s+(?:rounds?|turn[soi]?|minutes?|minut[oi]|hours?|or[ae])\b/gi, '')
        .replace(NEXT_DAMAGE, ' plus ');
    return compact.split(/\s+(?:plus|più|\+)\s+/i).map(piece => piece.trim()).filter(Boolean);
}

function hasDamage(piece: string): boolean {
    return /\b\d+d\d+\b/i.test(piece) || FLAT_DAMAGE.test(piece);
}

function parenthesizedDamage(part: string, before: string): string {
    const die = part.match(/^\d+d\d+(?:\s*[+-]\s*\d+)?\b/)?.[0] ?? '';
    if (die && !TERM_START.test(before)) return '';
    const label = part.slice(die.length).trim().replace(/\s+(?:CD|DC)\s*\d+$/i, '');
    if (/[()]|\d+d\d+/i.test(label)) return '';
    if (die) {
        // A roll of its own must not be a distance, an alternative or a conditional note.
        if (/\b(?:or|oppure|o|feet|ft|metri|m|if|se|quando|when|only|solo|critical|critico|failure|fallimento|success|successo)\b/i.test(label)) return '';
        const category = label.match(PERSISTENT) ?? label.match(SPLASH);
        if (category) return die + ' ' + category[0];
        return !label || DAMAGE_LABEL.test(label) ? part : '';
    }

    // Only a complete damage label can change the preceding roll. Other clauses are notes.
    // A bare bleed note cannot replace the first hit's explicit type.
    // On a separate damage term it still marks the additional die as persistent.
    if (/^(?:bleed|sanguinamento)$/i.test(label)) {
        const hits = damagePieces(before).filter(hasDamage);
        if (hits.length === 1 && TYPE_WORD.test(hits[0])) return '';
    }
    const clauses = label.split(/[,;]/).map(value => value.trim()).filter(Boolean);
    const labels = clauses.filter(value => {
        if (!DAMAGE_LABEL.test(value)) return false;
        // «(magical, bleed)» is ambiguous on the first hit. «(bleed)» alone is a type.
        if (clauses.length > 1 && /^(?:bleed|sanguinamento)$/i.test(value)) {
            return damagePieces(before).filter(hasDamage).length > 1;
        }
        return true;
    });
    return labels.find(value => PERSISTENT.test(value)) ?? labels.find(value => SPLASH.test(value))
        ?? (DAMAGE_LABEL.test(label) ? label : '');
}

// Only unwrap a damage label or a die at the beginning of a damage term.
// Other parentheses can contain distances, conditions and alternative dice.
function outsideNotes(text: string): string {
    let depth = 0;
    let start = 0;
    let result = '';
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '(') {
            if (depth++ === 0) start = i + 1;
        } else if (ch === ')' && depth) {
            if (--depth) continue;
            const part = text.slice(start, i).trim();
            const term = parenthesizedDamage(part, result);
            if (term) result += ' ' + term + ' ';
        } else if (!depth) result += ch;
    }
    return result;
}

/**
 * Formule di tiro di un danno d'attacco ("3d12+14 piercing plus 3d6 persistent bleed"): il colpo iniziale NON somma
 * il danno persistente ne' lo splash, che hanno un tiro a parte. Stringa vuota = nessun dado da tirare.
 */
export function attackDamageRolls(damage: string): { initial: string; persistent: string; splash: string } {
    return attackDamage(damage).rolls;
}

/** The label and the dice must come from the same part of the Strike. */
export function attackDamage(damage: string) {
    const dice = (pieces: string[]) => {
        const matches = pieces.join(' ').match(/\b\d+d\d+(?:[+-]\d+)?\b/g);
        return matches && matches.length > 0 ? matches.join('+') : '';
    };
    const pieces = damagePieces(outsideNotes(damage));
    const persistent = pieces.filter(piece => PERSISTENT.test(piece));
    const splash = pieces.filter(piece => SPLASH.test(piece) && !persistent.includes(piece));
    const initial = pieces.filter(piece => !persistent.includes(piece) && !splash.includes(piece));
    // A flat damage beside the dice of the first hit («1d8 piercing plus 1 spirit») is rolled with them: a term of its own at the end
    const rolled = dice(initial);
    // Only with a damage type after the number: a GM writes free text («plus 2 rounds of slowed» is not damage)
    const flat = rolled ? initial.map(piece => FLAT_DAMAGE.exec(piece)?.[1]).filter(Boolean).map(value => `+${value}`).join('') : '';
    const rolls = { initial: rolled + flat, persistent: dice(persistent), splash: dice(splash) };
    const hit = initial.filter(hasDamage);
    const type = hit.join(' ').match(TYPE_WORD)?.[1];
    return { rolls, typeSlug: type ? typeSlugs.get(type.toLowerCase()) : undefined };
}

/** Rango incantesimo: "4th" in inglese, "4°" in italiano. */
export function spellRankLabel(rank: number, language: string): string {
    if (language === 'it') return `${rank}°`;
    const tens = rank % 100;
    const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[rank % 10] ?? 'th';
    return `${rank}${suffix}`;
}

export interface SpellcastingView {
    /** "Arcane Spontaneous Spells" / "Incantesimi arcani spontanei". */
    title: string;
    /** "DC 26, attack +18" / "CD 26, attacco +18", e i punti focus; vuota se i dati non hanno ne' CD ne' attacco. */
    stats: string;
    groups: Array<{
        key: string;
        label: string;
        rank: number;
        /** Cantrip / costante / a volonta' non hanno slot ne' rango "pieno": il rango e' nell'etichetta. */
        spells: Array<{ name: string; suffix: string }>;
    }>;
}

/**
 * Testi di una voce di lancio per la resa dello statblock (il nome inglese dell'incantesimo resta com'e', il link al
 * dettaglio lo decide il componente). `t` risolve le chiavi `gm.spellcasting.*`.
 */
export function describeSpellcasting(
    casting: MonsterSpellcasting, language: string, t: (key: string) => string,
    /** Resa della nota di un incantesimo («Self Only» = «solo su sé stesso», creature N4): la passa chi mostra lo statblock. */
    spellNote: (note: string) => string = note => note,
): SpellcastingView {
    const tradition = casting.tradition ? t(`gm.spellcasting.tradition.${casting.tradition}`) : '';
    const stats = [
        casting.dc !== undefined ? fill(t('gm.spellcasting.dc'), { n: casting.dc }) : '',
        casting.attack !== undefined ? fill(t('gm.spellcasting.attack'), { n: casting.attack >= 0 ? `+${casting.attack}` : casting.attack }) : '',
        casting.focusPoints ? fill(t('gm.spellcasting.focusPoints'), { n: casting.focusPoints }) : '',
    ].filter(Boolean).join(', ');
    return {
        title: casting.kind === 'ritual'
            ? t('gm.spellcasting.rituals')
            : `${fill(t('gm.spellcasting.title'), { tradition, kind: t(`gm.spellcasting.kind.${casting.kind}`) }).replace(/\s{2,}/g, ' ').trim()}${casting.coven ? ` (${t('gm.spellcasting.coven')})` : ''}`,
        stats,
        // «Empty Slot (drag spell here)»: segnaposto di Foundry rimasto nei mostri salvati prima del filtro del convertitore. Si toglie
        // solo da quello che si mostra (i dati salvati e nel cloud restano com'erano)
        groups: casting.groups.map(group => ({ ...group, spells: group.spells.filter(spell => !/^empty slot\b/i.test(spell.name)) }))
            .filter(group => group.spells.length > 0)
            .map((group, index) => {
            const rank = spellRankLabel(group.rank, language);
            const label = group.kind === 'rank'
                ? `${rank}${group.slots ? ` (${fill(t('gm.spellcasting.slots'), { n: group.slots })})` : ''}`
                : `${t(`gm.spellcasting.${group.kind}`)} (${rank})`;
            return {
                key: `${group.kind}-${group.rank}-${index}`,
                label,
                rank: group.rank,
                spells: group.spells.map(spell => ({
                    name: spell.name,
                    suffix: `${spell.times && spell.times > 1 ? ` ×${spell.times}` : ''}${spell.note ? ` (${spellNote(spell.note)})` : ''}`,
                })),
            };
        }),
    };
}

const DISTANCE_TRAIT =/^(reach|thrown|range-increment|volley|range)-(\d+)$/;
/** Tratto con dadi multipli ("deadly-2d8"): il suffisso "d10" lo gestisce gia' `formatTraitLabel`, "2d8" no. */
const DICE_TRAIT = /^([a-z]+(?:-[a-z]+)*)-(\d+d\d+)$/;

/**
 * Note accanto a CA/PF/TS: nei dati Foundry capita che la stessa etichetta si ripeta ("Thresholds 210 (4 segments);
 * Thresholds 140 (3 segments)"). Le voci consecutive con la stessa etichetta si fondono in una sola, separate da virgola.
 * Con `maxHp` una soglia uguale ai PF massimi non e' una soglia (e' il valore pieno, gia' mostrato accanto) e si scarta
 * insieme al suo "(k segments)"; se non resta nessuna soglia sparisce l'intera voce.
 */
export function tidyStatNote(note: string, maxHp?: number): string {
    const segments = note.split(/\s*;\s*/);
    const out: string[] = [];
    let previousLabel = '';
    for (const segment of segments) {
        const match = /^([A-Za-z][A-Za-z']*)\s+(?=\d)/.exec(segment);
        const label = match ? match[1].toLowerCase() : '';
        if (label && label === previousLabel && out.length > 0) out[out.length - 1] += `, ${segment.slice(match![0].length)}`;
        else out.push(segment);
        previousLabel = label;
    }
    if (maxHp === undefined) return out.join('; ');
    return out.map(segment => {
        const thresholds = /^(Thresholds?)\s+(\d.*)$/i.exec(segment);
        if (!thresholds) return segment;
        const kept = thresholds[2].split(/,\s+(?=\d)/).filter(entry => Number.parseInt(entry, 10) !== maxHp);
        return kept.length > 0 ? `${thresholds[1]} ${kept.join(', ')}` : '';
    }).filter(Boolean).join('; ');
}

/**
 * Tratti di allineamento dei dati Pre-Remaster (buono, malvagio, legale, caotico): nel Remaster l'allineamento non c'è (QA n241 FL5, FL11).
 * Restano nei dati delle creature (e nei tratti di qualche Colpo), ma non si mostrano: Foundry stesso li tiene solo per compatibilità.
 * Sacro ed empio (holy, unholy) sono i tratti Remaster e restano.
 */
export const ALIGNMENT_TRAITS: ReadonlySet<string> = new Set(['good', 'evil', 'lawful', 'chaotic']);

/** True per un tratto di allineamento («evil», « Lawful »). */
export const isAlignmentTrait = (raw: string): boolean => ALIGNMENT_TRAITS.has(raw.trim().toLowerCase());

/**
 * I tratti di una creatura o di un Colpo da mostrare: l'elenco salvato («demon, evil, fiend» o un array), senza voci vuote e senza i tratti
 * di allineamento. Solo resa: chi calcola (agile, critico, colonne del mazzo) legge l'elenco salvato com'è.
 */
export function visibleCreatureTraits(traits: string | readonly string[] | undefined): string[] {
    const list = typeof traits === 'string' ? traits.split(',') : traits ?? [];
    return list.map(trait => trait.trim()).filter(trait => trait && !isAlignmentTrait(trait));
}

/** Etichette dei tratti di una creatura o di un Colpo, nell'ordine dei dati e senza i tratti di allineamento (`visibleCreatureTraits`). */
export function monsterTraitLabels(traits: string | readonly string[] | undefined, language: string, t: (key: string) => string): string[] {
    return visibleCreatureTraits(traits).map(trait => monsterTraitLabel(trait, language, t));
}

const TRAIT_LIST_IN_TEXT = /\(([^()<>@]*)\)( ?)/g;
const TRAIT_LABEL_WORD = /^[A-Z][A-Za-z' -]*$/;

/**
 * Testo inglese di una capacità da mostrare (QA n243 FL4, Bone Ship «(Divine, Evil) The bone ship…»): via i tratti di allineamento
 * dalle liste di tratti fra parentesi. Una lista è tale se ogni voce è un'etichetta di tratto («Aura», «Divine»); una voce sola
 * («(Evil) …») solo in testa, dove `convertAction` mette i tratti, così «Manipulate Luck (Good)» resta com'è. Solo resa: il testo salvato
 * resta quello, perché fa da chiave dei testi italiani (`creatureTextKey`).
 */
export function withoutEnglishAlignmentTraits(text: string): string {
    return text.replace(TRAIT_LIST_IN_TEXT, (match: string, inner: string, space: string, offset: number) => {
        const items = inner.split(',').map(item => item.trim());
        if (!items.every(item => TRAIT_LABEL_WORD.test(item))) return match;
        const kept = items.filter(item => !isAlignmentTrait(item));
        if (kept.length === items.length || (items.length === 1 && offset !== 0)) return match;
        return kept.length ? `(${kept.join(', ')})${space}` : '';
    });
}

/**
 * Etichetta di un tratto per la resa. Gli slug ("reach-10", "range-increment-30", "serpentfolk") si traducono e le
 * distanze passano da piedi a metri in italiano ("Portata 3 m", "Reach 10 ft"); il testo libero scritto dal GM resta com'e'.
 */
export function monsterTraitLabel(raw: string, language: string, t: (key: string) => string): string {
    const text = raw.trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text)) return language === 'it' ? convertFeetInItalianText(text) : text;
    const distance = DISTANCE_TRAIT.exec(text);
    if (distance) {
        const label = distance[1] === 'range-increment'
            ? t('gm.rangeIncrement')
            : distance[1] === 'range' ? t('gm.rangeTrait') : localizeTrait(distance[1], language, t, true);
        return `${label} ${formatDistance(Number(distance[2]), language)}`;
    }
    const diceTrait = DICE_TRAIT.exec(text);
    if (diceTrait) return `${localizeTrait(diceTrait[1], language, t, true)} ${diceTrait[2]}`;
    return localizeTrait(text, language, t, true);
}
