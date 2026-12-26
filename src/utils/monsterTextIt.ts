/**
 * Resa italiana (non ufficiale) dei testi composti di uno statblock creatura: danno dei Colpi con effetti
 * («1d6+2 piercing plus knockdown»), sensi, immunita'/debolezze/resistenze, linguaggi e abilita'.
 *
 * Solo funzioni pure di VISUALIZZAZIONE: la creatura salvata (e il GM che la modifica) resta in inglese, perche' altre parti
 * dello statblock leggono quelle stringhe in inglese (`parseAttackEffects`, `attackDamageRolls`, `parseMonsterSkills`).
 * Chi mostra il testo (`GMMonsterStatBlock`) applica queste funzioni solo con la lingua italiana; in inglese il testo e' quello salvato.
 * Voce sconosciuta = resta com'e' (mai una frase mezza tradotta che perda informazione); distanze in metri.
 * Termini: Afferrare / Sgambettare / Spingere / Tirare dal glossario dei mostri; tipi di danno come le chiavi `gm.damageType.*` di it.ts
 * e GLOSSARIO-IT.md (freddo, spirituale), per gli altri la tabella degli incantesimi (spellText.ts, che ora dice lo stesso per cold e spirit).
 */
import abilitiesIt from '../data/i18n/creatures-summon-abilities.json';
import { LANGUAGE_NAMES_BY_ENGLISH_IT, resolveExternalLanguage } from '../data/languages';
import { parseAttackEffects } from '../data/monsterAbilityGlossary';
import { damageIt, damageTypeIt, getDamageType, persistentDamageIt } from '../data/damageTypes';
import { skills as skillDefs } from '../data/skills';
import { getConditionNameIt, getLoreNameIt } from '../data/translations';
import { it as itStrings } from '../i18n/it';
import { convertFeetInItalianText } from './formatDistance';
import { localizeSpellDamage } from './spellText';
import { localizeDefenseType } from './defenseTypeLabel';
import { traitNameIt } from './traitLabel';
import {
    conditionPhraseIt, DEFENSE_EXTRA_IT, knownNameIt, LANGUAGE_NOTES_EXTRA_IT, LORE_NOTES_IT, mapListPieces, nameOrSame, phraseKey, sameCase, SAVE_AGAINST_EXTRA_IT, SENSE_BOUND_PLACES_IT,
    SENSE_NAMES_IT, SENSE_NOTES_IT, SKILL_NAMES_EXTRA_IT, SKILL_NOTES_IT, SPEED_DETAILS_IT, SPELL_ONLY_IT, flattenParentheses, unwrapWholeParentheses, type OwnAbility,
} from './monsterRowsIt';

const senseNames: Readonly<Record<string, string>> = abilitiesIt.senses;

/** Termini di immunita'/debolezza/resistenza che non sono tipi di danno ne' condizioni (slug con spazi, come nei dati). */
const DEFENSE_TERMS_IT: Readonly<Record<string, string>> = {
    'death effects': 'effetti di morte', 'area damage': 'danni ad area', 'splash damage': 'danni da spargimento',
    'critical hits': 'colpi critici', 'precision damage': 'danni di precisione', 'persistent damage': 'danni persistenti',
    'nonlethal attacks': 'attacchi non letali', 'sneak attack': 'Attacco Furtivo', 'fear effects': 'effetti di paura',
    'mental effects': 'effetti mentali', 'visual effects': 'effetti visivi', 'auditory effects': 'effetti uditivi',
    'olfactory effects': 'effetti olfattivi', 'sleep effects': 'effetti di sonno', 'emotion effects': 'effetti di emozione',
    'illusions': 'illusioni', 'polymorph': 'metamorfosi', 'curse': 'maledizione', 'curses': 'maledizioni',
    'disease': 'malattia', 'nonmagical': 'non magico', 'magical': 'magico', 'physical': 'fisico',
    'unarmed attacks': 'attacchi senza armi', 'bleed': 'sanguinamento', 'cold iron': 'ferro freddo', 'silver': 'argento',
    'adamantine': 'adamantio', 'axes': 'asce', 'swords': 'spade', 'fire': 'fuoco',
    'all damage': 'tutti i danni', 'ghost touch': 'Tocco Fantasma', 'ghost-touch': 'Tocco Fantasma',
    'non magical': 'non magico', 'non-magical': 'non magico', 'non magical attacks': 'attacchi non magici',
    'haunt': 'infestazione', 'haunts': 'infestazioni',
};

/**
 * Tipi di danno: le chiavi `gm.damageType.*` di it.ts (glossario: freddo, spirituale) hanno la precedenza; per gli altri
 * (contundente, perforante, positivo…) si usa la tabella degli incantesimi (spellText.ts: cold «freddo» e spirit «spirituale», come il glossario).
 */
function damageTypeWordIt(word: string): string {
    return damageTypeIt(word) ?? itStrings[`gm.damageType.${word.toLowerCase()}`] ?? localizeSpellDamage(word, 'it');
}

/** Un testo di danno (anche con piu' parole): ogni parola passa per damageTypeWordIt, dadi e numeri restano; `null` se anche una sola parola resta inglese («fire spells» non diventa «fuoco spells»). */
function damageWordsCompleteIt(text: string): string | null {
    let complete = true;
    const translated = text.replace(/[A-Za-z]+/g, word => {
        if (/^\d*d\d+$/i.test(word)) return word;
        const result = damageTypeWordIt(word);
        if (result.toLowerCase() === word.toLowerCase()) complete = false;
        return result;
    });
    return complete ? translated : null;
}

/**
 * «[types] damage from [origins]» («void and spirit damage from haunt/spirit/undead», «damage from haunts»): la resa della scheda del
 * giocatore (`localizeDefenseType`), iniziale minuscola come le altre voci. Solo se ogni tipo e ogni origine ha una resa italiana.
 */
function damageFromPhraseIt(key: string): string | undefined {
    const match = /^(?:(.+?)\s+)?damage from\s+(.+)$/.exec(key);
    if (!match) return undefined;
    const words = (list: string) => list.split(/\s*(?:\/|\band\b|\bor\b)\s*/).filter(Boolean);
    // «haunts», «spirits»: il nome del tratto è al singolare
    const origins = words(match[2]).map(origin => (!traitNameIt(origin) && traitNameIt(origin.replace(/s$/, '')) ? origin.replace(/s$/, '') : origin));
    const types = match[1] && match[1] !== 'all' ? words(match[1]) : [];
    if (!origins.every(origin => traitNameIt(origin)) || !types.every(type => itStrings[`defense.adj.${type}`])) return undefined;
    const phrase = `${types.length ? `${types.join('/')} ` : ''}damage from ${origins.join('/')}`;
    const text = localizeDefenseType(phrase, k => itStrings[k] ?? k, 'it');
    return text.charAt(0).toLowerCase() + text.slice(1);
}

/** Materiali che fermano una rigenerazione o una resistenza, come nelle capacità delle evocazioni («orichalcum» = «oricalco»). */
const DEFENSE_MATERIALS_IT: Readonly<Record<string, string>> = Object.fromEntries(
    Object.entries(abilitiesIt.regenerationBreakers).map(([en, it]) => [en.toLowerCase(), it]),
);

/**
 * Un termine di difesa: tabella propria, frase «damage from», tipo di danno, condizione; poi (creature N4) la forma «X effects» della
 * tabella («visual» = «effetti visivi», «sleep» = «effetti di sonno»), i materiali delle capacità, il nome di una capacità
 * («swarm mind» = «mente di sciame») e il tratto («light» = «luce», «earth» = «terra»).
 * Senza voce (o con una traduzione solo parziale) resta com'e'.
 */
function defenseTermIt(term: string, abilities: readonly OwnAbility[] = []): string {
    const key = term.trim().toLowerCase();
    if (!key) return term;
    const own = DEFENSE_TERMS_IT[key];
    if (own) return own;
    const phrase = damageFromPhraseIt(key);
    if (phrase) return phrase;
    // Una frase «damage from» non riconosciuta non si traduce a pezzi
    if (/\bdamage from\b/.test(key)) return term;
    const damage = damageWordsCompleteIt(key);
    if (damage !== null && damage !== key) return damage;
    const condition = getConditionNameIt(key.replace(/\s+/g, '-'));
    // Le condizioni di gioco hanno la maiuscola anche negli elenchi (QA n253): «Immunità: Paralizzato»
    if (condition) return condition;
    const effects = DEFENSE_TERMS_IT[`${key} effects`] ?? DEFENSE_MATERIALS_IT[key] ?? DEFENSE_EXTRA_IT[key];
    if (effects) return effects;
    const ability = knownNameIt(key, ['ability'], abilities);
    if (ability) return ability.toLowerCase();
    return traitNameIt(key.replace(/\s+/g, '-'))?.toLowerCase() ?? term;
}

/** Divide su una virgola o un separatore solo fuori dalle parentesi. */
function splitTopLevel(text: string, separator: RegExp): string[] {
    const pieces: string[] = [];
    let depth = 0;
    let start = 0;
    const source = new RegExp(separator.source, 'y');
    for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (ch === '(') depth += 1;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        else if (depth === 0) {
            source.lastIndex = i;
            const match = source.exec(text);
            if (match && match[0].length > 0) {
                pieces.push(text.slice(start, i));
                i += match[0].length - 1;
                start = i + 1;
            }
        }
    }
    pieces.push(text.slice(start));
    return pieces;
}

/** Forme d'area come nel glossario (GLOSSARIO-IT.md: emanazione / esplosione / cono / linea; spellText.ts usa gli stessi termini). */
const AREA_SHAPES_IT: Readonly<Record<string, string>> = { line: 'linea', cone: 'cono', emanation: 'emanazione', burst: 'esplosione' };

/** «30-foot line» / «30 feet cone» -> «linea di 30 ft» (la conversione in metri la fa convertFeetInItalianText subito dopo). */
function areaShapesIt(text: string): string {
    return text.replace(/(\d+)[-\s]*(?:ft|feet|foot)\s+(line|cone|emanation|burst)\b/gi,
        (_m, n: string, shape: string) => `${AREA_SHAPES_IT[shape.toLowerCase()]} di ${n} ft`);
}

/** Effetti extra del Colpo (testo salvato in minuscolo, «plus fleas») fuori dal glossario di Afferrare/Sgambettare/Spingere/Tirare. */
const ATTACK_EXTRA_EFFECTS_IT: Readonly<Record<string, string>> = {
    fleas: 'pulci',
    // Creature N4 (tabella C3, approvata dall'utente 2026-12-03)
    'mutilating bite': 'Morso Mutilante', 'fire jackal saliva': 'Saliva di Sciacallo di Fuoco', rock: 'masso', bolts: 'dardi',
};

/** Capacità della creatura con il nome già reso (`nameIt`), per gli effetti del Colpo che ne portano il nome. */
export type StrikeEffectAbility = { name: string; nameIt?: string };

/** «stunning-shock», «Stunning Shock» e «stunning shock» sono lo stesso effetto. */
const effectKey = (text: string): string => text.toLowerCase().replace(/[-\s]+/g, ' ').trim();

/** Danno del Colpo: «1d6+2 piercing plus 3d6 persistent bleed plus Push 10 feet» -> «1d6+2 perforante più 3d6 danni persistenti da sanguinamento più Spingere 3 m». */
export function monsterDamageTextIt(damage: string, abilities: readonly StrikeEffectAbility[] = []): string {
    return damage ? translateDamage(damage, abilities) : damage;
}

function translateDamage(damage: string, abilities: readonly StrikeEffectAbility[]): string {
    // Separatori originali conservati: « plus » diventa « più », la virgola resta virgola.
    // Le virgole dentro le parentesi («Grab (DC 20, 10-foot)») non separano voci: restano nel pezzo (segnaposto, ripristinato alla fine).
    const PAREN_COMMA = '\u0001';
    let depth = 0;
    const guarded = Array.from(damage, ch => {
        if (ch === '(') depth += 1;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        return ch === ',' && depth > 0 ? PAREN_COMMA : ch;
    }).join('');
    const tokens = guarded.split(/(\s+(?:plus|più)\s+|,(?!\d)\s*)/i);
    return tokens.map(token => {
        if (/^\s+(?:plus|più)\s+$/i.test(token)) return ' più ';
        if (/^,\s*$/.test(token)) return token;
        const piece = token.trim();
        if (!piece) return token;
        // Parte di danno: dadi o numero davanti («1d6+2 piercing», «3d6 persistent bleed», «1d4 splash fire»)
        const dmg = /^(\d[\dd+\-\s]*?)\s+(?:(persistent|splash)\s+)?([a-z][a-z\s-]*)$/i.exec(piece);
        if (dmg) {
            // Un tipo di danno a più parole si traduce solo per intero («persistent bleed» → «sanguinamento persistente»):
            // se anche una parola resta inglese, la voce intera resta com'è (niente «1d6 foo sanguinamento»).
            const type = damageWordsCompleteIt(dmg[3].trim().toLowerCase());
            if (type === null) return token;
            // Persistente: la stessa forma del parser delle descrizioni («3d6 danni persistenti da sanguinamento»)
            if (dmg[2]?.toLowerCase() === 'persistent') return persistentDamageIt(dmg[1].trim(), [type]);
            return `${dmg[1]} ${type}${dmg[2] ? ' a spargimento' : ''}`;
        }
        const effect = parseAttackEffects(piece)[0];
        if (effect?.entry.strike) {
            if (piece.toLowerCase().startsWith(effect.entry.strike.nameIt.toLowerCase())) return token;
            // «improved grab» e «improved-grab» (con il trattino) sono lo stesso effetto.
            // «push or pull 10 feet» sono due effetti alternativi con la stessa distanza: «Spingere o Tirare 3 m».
            // Vale per tutte e quattro le basi del glossario (push, pull, grab, knockdown): «push or grab» -> «Spingere o Afferrare».
            // Ognuno dei due può avere il prefisso «improved» («improved grab or knockdown» -> «Afferrare Migliorato o Sgambettare»).
            const either = /^((?:improved[\s-]+)?(?:push|pull|grab|knockdown))\s+or\s+((?:improved[\s-]+)?(?:push|pull|grab|knockdown))\b/i.exec(piece);
            const eitherName = either
                ? [either[1], either[2]].map(word => parseAttackEffects(word)[0]?.entry.strike?.nameIt).filter(Boolean).join(' o ')
                : '';
            const matched = either && eitherName ? either : /^(?:improved[\s-]+)?[a-z]+/i.exec(piece);
            const tail = matched ? piece.slice(matched[0].length) : '';
            const strikeName = either && eitherName ? eitherName : effect.entry.strike.nameIt;
            // La distanza dell'effetto sta subito dopo il nome: «10 feet», «10 ft» e «10-foot» (con il trattino) valgono tutti.
            const feet = /^\s*\d+[-\s]*(?:ft|feet|foot)\b/i.exec(tail);
            // Il testo dopo il nome (e dopo la distanza) si conserva: «grab (DC 20)» -> «Afferrare (CD 20)» (CD = Classe Difficoltà).
            // Una distanza dentro il resto («Grab (DC 20, 10-foot)») si converte in metri al suo posto, senza duplicarsi in testa.
            // La forma dopo la distanza si traduce con la distanza: «30-foot line» -> «linea di 9 m» (come «emanazione di 3 m» nel glossario).
            const rest = convertFeetInItalianText(areaShapesIt((feet ? tail.slice(feet[0].length) : tail).replace(/\bDC\b/g, 'CD')));
            return `${strikeName}${feet ? ` ${convertFeetInItalianText(feet[0].trim())}` : ''}${rest}`;
        }
        // Effetto extra senza voce nel glossario: quelli in tabella («fleas» = «pulci», come la capacità «Pulci»), poi quelli che portano
        // il nome di una capacità della stessa creatura (veleni, malattie, effetti propri) con il suo nome italiano; gli altri restano com'è.
        const extra = ATTACK_EXTRA_EFFECTS_IT[piece.toLowerCase()];
        if (extra) return token.replace(piece, extra);
        const own = abilities.find(ability => ability.nameIt && ability.nameIt !== ability.name && effectKey(ability.name) === effectKey(piece));
        if (own?.nameIt) return token.replace(piece, own.nameIt);
        // Creature N4: lo stesso nome già tradotto altrove (capacità di un'altra creatura, azione), senza badare a maiuscole e apostrofi
        // («shepherds touch» = «Tocco del Pastore», «disarm» = «Disarmare»). Solo voci senza numeri: un nome, mai una frase con una durata.
        const known = /^[a-z][a-z' -]*$/i.test(piece) ? knownNameIt(piece, ['ability', 'action', 'equipment']) : undefined;
        if (known) return token.replace(piece, known);
        // Il nome della creatura davanti al nome della capacità («vampire nosferatu drink blood», «lich siphon life»): la capacità della creatura
        const suffix = abilities.find(ability => ability.nameIt && ability.nameIt !== ability.name && effectKey(piece).endsWith(` ${effectKey(ability.name)}`));
        if (suffix?.nameIt) return token.replace(piece, suffix.nameIt);
        // Una condizione con la durata: «off-Guard for 1 round» -> «impreparato per 1 round»
        const timed = /^([a-z][a-z-]*) for (\d+ rounds?)$/i.exec(piece);
        const condition = timed ? getConditionNameIt(timed[1].toLowerCase()) : undefined;
        if (condition) return token.replace(piece, `${condition.toLowerCase()} per ${timed![2].replace(/rounds?$/, 'round')}`);
        return token;
    }).join('').split(PAREN_COMMA).join(',');
}

/** Un tipo nel frammento di danno dell'anteprima: aggettivo plurale («contundenti») o «da <tipo>» («da fuoco»), come `damageIt`. */
function fragmentTypeIt(word: string): string | undefined {
    const slug = word.toLowerCase();
    if (!getDamageType(slug)) return undefined;
    // `damageIt('2', slug)` = «2 danni contundenti» / «2 danni da fuoco»: la parte dopo «danni»
    return damageIt('2', slug).replace(/^2 danni /, '');
}

/**
 * Frammento dell'anteprima Élite/Debole di un testo di capacità (`adjustActionText`: «1d6+4 bludgeoning damage», «DC 22») in italiano
 * (QA n241 FL10): «1d6+4 danni contundenti», «2d6 danni da fuoco», «1d4+2 danni aggiuntivi», «2d6 danni perforanti o taglienti», «CD 22».
 * Tutto o niente: una parola che non è un tipo di danno noto lascia il frammento com'è.
 */
export function adjustmentFragmentIt(fragment: string): string {
    const dc = /^DC (\d+)$/i.exec(fragment.trim());
    if (dc) return `CD ${dc[1]}`;
    const m = /^(\d+d\d+(?:[+-]\d+)?)\s+(.+?)\s+damage$/i.exec(fragment.trim());
    if (!m) return fragment;
    const words = m[2].toLowerCase();
    if (words === 'additional') return `${m[1]} danni aggiuntivi`;
    if (words === 'extra') return `${m[1]} danni extra`;
    const pair = /^([a-z]+)(?:\s+(or|and)\s+([a-z]+))?$/.exec(words);
    if (!pair) return fragment;
    if (!pair[2]) return getDamageType(pair[1]) ? damageIt(m[1], pair[1]) : fragment;
    const first = fragmentTypeIt(pair[1]);
    const second = fragmentTypeIt(pair[3]);
    return first && second ? `${m[1]} danni ${first} ${pair[2] === 'or' ? 'o' : 'e'} ${second}` : fragment;
}

const ACUITY_IT: Readonly<Record<string, string>> = { imprecise: 'impreciso', vague: 'vago', precise: 'preciso' };

/** Nome di un senso: chiavi `senses.*`, tabella dei sensi delle evocazioni, poi capacità e incantesimi già tradotti (creature N4). */
function senseNameIt(name: string, own: readonly OwnAbility[]): string | undefined {
    const slug = name.trim().toLowerCase().replace(/\s+/g, '-');
    const known = itStrings[`senses.${slug}`] ?? senseNames[name.trim().replace(/\b\w/g, ch => ch.toUpperCase())] ?? knownNameIt(name, ['ability', 'spell'], own)
        ?? SENSE_NAMES_IT[phraseKey(name)];
    return known?.toLowerCase();
}

/**
 * Un senso con distanza e acutezza: «scent 30 ft (imprecise)» -> «fiuto 9 m (impreciso)»; anche nell'ordine dei dettagli
 * («entropy sense (imprecise) 30 feet» -> «percezione dell'entropia (impreciso) 9 m») e «(+25 to Sense Motive)». Voce ignota invariata.
 */
function senseEntryIt(raw: string, own: readonly OwnAbility[]): string {
    const piece = raw.trim();
    // «scent 30 ft (imprecise)» (riga dei sensi) oppure «entropy sense (imprecise) 30 feet» (dettagli): l'ordine dei dati resta
    const match = /^([a-z][a-z\s'-]*?)(?:\s+(\d+\s*(?:ft|feet|miles?)))?(?:\s+\((imprecise|vague|precise)\))?(?:\s+(\d+\s*(?:ft|feet|miles?)))?$/i.exec(piece);
    if (!match) {
        // «(+25 to Sense Motive)»: il bonus come lo rende la regola delle capacità («+25 a Intuire»)
        // Anche senza parentesi («+10 to find traps» dopo il «;» della riga dei sensi)
        const bonus = /^(\()?([+–-]\d+) (.+?)\)?$/.exec(piece);
        const open = bonus?.[1] ? '(' : '';
        const close = bonus?.[1] ? ')' : '';
        const note = bonus ? SENSE_NOTES_IT[phraseKey(bonus[3])] : undefined;
        if (note) return `${open}${bonus![2]} ${note}${close}`;
        const it = bonus ? knownNameIt(`${bonus[2]} ${bonus[3]}`, ['ability'], own) : undefined;
        if (it) return `${open}${it}${close}`;
        // «tremorsense (imprecise) within their entire bound home» (tabella B2)
        // «detect alignment (good only)» (QA n252): il senso, poi «(solo …)»
        const sensOnly = /^(.+?) \((.+?) only\)$/i.exec(piece);
        const onlyWho = sensOnly ? SPELL_ONLY_IT[phraseKey(sensOnly[2])] : undefined;
        const onlySense = sensOnly && onlyWho ? senseNameIt(sensOnly[1], own) : undefined;
        if (onlySense) return `${onlySense} (solo ${onlyWho})`;
        const bound = /^(.+?) \((imprecise|vague|precise)\) within their entire bound (.+)$/i.exec(piece);
        const place = bound ? SENSE_BOUND_PLACES_IT[phraseKey(bound[3])] : undefined;
        const sense = bound && place ? senseNameIt(bound[1], own) : undefined;
        return sense ? `${sense} (${ACUITY_IT[bound![2].toLowerCase()]}) ${place}` : piece;
    }
    const known = senseNameIt(match[1], own);
    if (!known) return piece;
    const acuity = match[3] ? ` (${ACUITY_IT[match[3].toLowerCase()]})` : '';
    const distance = (feet: string | undefined) => (feet ? ` ${convertFeetInItalianText(feet.replace(/\s*feet$/i, ' ft'))}` : '');
    return `${known}${distance(match[2])}${acuity}${distance(match[4])}`;
}

/**
 * Sensi: «darkvision, scent 30 ft (imprecise)» -> «scurovisione, fiuto 9 m (impreciso)». Il testo e' «<sensi>; <dettagli>»
 * (perception.details, es. «darkvision; fog vision»): ogni parte tra virgole e tra «;» si traduce e il separatore resta. Voci ignote invariate.
 * `abilities`: le capacità della creatura (i sensi speciali portano spesso il loro nome: «web sense», «blood scent»).
 */
export function monsterSensesTextIt(senses: string, abilities: readonly OwnAbility[] = []): string {
    if (!senses) return senses;
    // Le distanze (anche le miglia nelle parentesi dei dettagli) in metri e chilometri
    const out = splitTopLevel(senses, /;\s*/).map(part => splitTopLevel(part, /,\s*/).map(entry => senseEntryIt(entry, abilities)).join(', ')).join('; ');
    // Solo se ci sono miglia: le voci ignote con i piedi restano com'è, le converte chi mostra il testo
    return /\d\s*miles?\b/i.test(out) ? convertFeetInItalianText(out) : out;
}

/** Tipi di Velocità (parole dei dati) con il nome usato dall'app, lo stesso dei compagni: non il verbo dell'azione («Nuotare», «Volare»). */
const SPEED_KINDS_IT: Readonly<Record<string, string>> = { swim: 'nuoto', climb: 'scalata', fly: 'volo', burrow: 'scavo' };

/**
 * Riga delle velocita' («25 ft, swim 25 ft, climb 20 ft (details)»): le parole swim/climb/fly/burrow diventano nuoto/scalata/volo/scavo.
 * Le distanze le converte chi mostra il testo (`convertFeetInItalianText`); i dettagli tra parentesi e i tipi ignoti restano invariati.
 */
export function monsterSpeedsTextIt(speeds: string, abilities: readonly OwnAbility[] = []): string {
    if (!speeds) return speeds;
    return splitTopLevel(speeds, /,\s*/).map(part => speedPartIt(part, abilities)).join(', ');
}

/** Sostituisce il contenuto di ogni parentesi di primo livello (anche con parentesi dentro) con `inner(contenuto)`. */
function mapTopLevelParens(text: string, inner: (content: string) => string): string {
    let out = '';
    let depth = 0;
    let start = -1;
    for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (ch === '(') {
            if (depth === 0) start = i;
            depth += 1;
        } else if (ch === ')' && depth > 0) {
            depth -= 1;
            if (depth === 0) { out += `(${inner(text.slice(start + 1, i))})`; start = -1; }
        } else if (depth === 0) out += ch;
    }
    // Una parentesi non chiusa resta com'è
    return start >= 0 ? out + text.slice(start) : out;
}

/** Una velocità con i suoi dettagli tra parentesi: «burrow 15 feet (while not Inhabiting a Centaur Body)» → «scavo 15 feet (mentre non …)». */
function speedPartIt(part: string, abilities: readonly OwnAbility[]): string {
    const withDetails = mapTopLevelParens(part, inner => mapListPieces(inner, /,\s*/, piece => speedDetailIt(piece, abilities)));
    const match = /^(swim|climb|fly|burrow)\b(.*)$/i.exec(withDetails.trim());
    if (match) return `${SPEED_KINDS_IT[match[1].toLowerCase()]}${match[2]}`;
    // Una velocità con il nome di un incantesimo o di una capacità («Air Walk 25 ft»)
    const named = /^([A-Za-z][A-Za-z' -]*?)(\s+\d.*)$/.exec(withDetails.trim());
    return named ? `${nameOrSame(named[1], ['ability', 'spell'], abilities)}${named[2]}` : withDetails;
}

/**
 * Una voce dei dettagli di una velocità: nomi di capacità o incantesimi («(earth glide)» → «(scivolare nella terra)», creature N4), le frasi della
 * tabella B3 («(ice climb only)», «(15 while waterlogged)»: un numero senza unità è in piedi), le note «while/when» (QA n241 FL8: «(while Inhabiting
 * a Centaur Body)» → «(mentre abita un corpo di centauro)»), anche dopo una distanza o un nome, e un'altra velocità dentro i dettagli (Vermlek
 * Centauro: «40 feet (while …), 25 feet, burrow 15 feet (while not …)»).
 */
function speedDetailIt(piece: string, abilities: readonly OwnAbility[]): string {
    // Parentesi doppie dei dati: «((25 feet when not attached to the throne))»
    const wrapped = /^\((.*)\)$/.exec(piece);
    if (wrapped) return `(${mapListPieces(wrapped[1], /,\s*/, inner => speedDetailIt(inner, abilities))})`;
    const own = SPEED_DETAILS_IT[phraseKey(piece)];
    if (own) return own;
    const waterlogged = /^(\d+) while waterlogged$/i.exec(piece);
    if (waterlogged) return `${waterlogged[1]} ft quando è zuppo d'acqua`;
    const condition = conditionPhraseIt(piece);
    if (condition) return condition;
    // «25 feet when not attached to the throne», «unfettered movement while in the forest»
    const split = /^(.+?) ((?:while|when) .+)$/i.exec(piece);
    const tail = split ? conditionPhraseIt(split[2]) : undefined;
    if (split && tail) {
        if (/^\d+\s*(?:ft|feet)$/i.test(split[1])) return `${split[1]} ${tail}`;
        const name = knownNameIt(split[1], ['ability', 'spell'], abilities);
        if (name) return `${sameCase(split[1], name)} ${tail}`;
    }
    // Un'altra velocità dentro i dettagli. Il testo dopo la distanza (fuori dalle parentesi, che si traducono da sole) si traduce intero
    // («fly 30 feet in dim light» → «volo 30 feet in luce fioca»), altrimenti la voce resta tutta inglese: mai mezza tradotta (revisione #488)
    const nested = /^((?:(?:swim|climb|fly|burrow)\s+)?\d+\s*(?:ft|feet))\b\s*(.*)$/i.exec(piece);
    if (nested) {
        const tail = nested[2].trim();
        if (!tail || /^\(.*\)$/.test(tail)) return speedPartIt(piece, abilities);
        const tailIt = SPEED_TAILS_IT[phraseKey(tail)] ?? conditionPhraseIt(tail);
        return tailIt ? `${speedPartIt(nested[1], abilities)} ${tailIt}` : piece;
    }
    return nameOrSame(piece, ['ability', 'spell'], abilities);
}

/** Dove vale una velocità scritta dentro i dettagli di un'altra («fly 30 feet in dim light», Shadowforged Guardian). */
const SPEED_TAILS_IT: Readonly<Record<string, string>> = { 'in dim light': 'in luce fioca' };

/** Un elemento di immunita'/debolezza/resistenza con valore e parentesi: «unholy 10», «physical 5 (except silver; double vs. magic)». */
function defenseEntryIt(entry: string, abilities: readonly OwnAbility[]): string {
    const match = /^(.+?)(?:\s+(\d+))?(?:\s*\((.*)\))?$/.exec(entry.trim());
    if (!match) return entry;
    const [, term, value, extras] = match;
    const terms = (list: string) => list.split(/,\s*/).map(word => defenseTermIt(word, abilities)).join(', ');
    const translatedExtras = extras
        ? ` (${extras.split(/;\s*/).map(part => {
            const except = /^except\s+(.+)$/i.exec(part);
            if (except) return `eccetto ${terms(except[1])}`;
            const double = /^double vs\.?\s+(.+)$/i.exec(part);
            if (double) return `doppio contro ${terms(double[1])}`;
            return part;
        }).join('; ')})`
        : '';
    return `${defenseTermIt(term, abilities)}${value ? ` ${value}` : ''}${translatedExtras}`;
}

/** Elenco di immunita', debolezze o resistenze; `abilities` = capacità della creatura («swarm mind», «protean anatomy»). */
export function monsterDefenseTextIt(text: string, abilities: readonly OwnAbility[] = []): string {
    if (!text) return text;
    // Ogni voce una volta sola: anche le creature salvate prima che il convertitore togliesse i doppioni dei dati (Banshee, Lythazossa)
    return [...new Set(splitTopLevel(text, /,\s*/).map(entry => defenseEntryIt(entry, abilities)))].join(', ');
}

/** Contro cosa vale il bonus della nota dei tiri salvezza («vs. magic»): termine inglese esatto → italiano. */
const SAVE_NOTE_AGAINST_IT: Readonly<Record<string, string>> = {
    'magic': 'la magia', 'poison': 'il veleno', 'death effects': 'gli effetti di morte', 'disease': 'le malattie',
    'fear': 'la paura', 'mental': 'gli effetti mentali', 'emotion': 'gli effetti di emozione',
};
const SAVE_NOTE_TYPE_IT: Readonly<Record<string, string>> = { status: 'di status', circumstance: 'di circostanza', item: 'di oggetto' };
const SAVE_NAMES_IT: Readonly<Record<string, string>> = { fortitude: 'Tempra', reflex: 'Riflessi', will: 'Volontà' };
/** Grafie brevi dei dati («Fort», «Ref») → nome del tiro salvezza. */
const SAVE_NAME_ALIASES: Readonly<Record<string, string>> = { fort: 'fortitude', ref: 'reflex' };
/** Contro cosa vale il bonus nelle note dei TS scritte in forma libera («+2 status vs. fear», «+1 Reflex vs. traps»): termine inglese → italiano con articolo. */
const SAVE_AGAINST_FREE_IT: Readonly<Record<string, string>> = {
    poison: 'il veleno', poisons: 'i veleni', disease: 'le malattie', diseases: 'le malattie', 'disease and poison': 'le malattie e il veleno',
    'diseases and poisons': 'le malattie e i veleni', traps: 'le trappole', fear: 'la paura', 'emotion effects': 'gli effetti di emozione',
    'damaging effects': 'gli effetti dannosi', bleed: 'il sanguinamento', divination: 'la divinazione', enchantments: 'gli ammaliamenti',
    'enchantment and illusion effects': 'gli effetti di ammaliamento e illusione', 'mental effects': 'gli effetti mentali',
    'magical effects': 'gli effetti magici', 'magic effects': 'gli effetti magici', magic: 'la magia', spells: 'gli incantesimi', 'earth effects': 'gli effetti di terra',
    earth: 'gli effetti di terra', 'incapacitation effects': 'gli effetti di incapacitazione', 'linguistic effects': 'gli effetti linguistici',
    'mind-affecting effects': 'gli effetti che influenzano la mente', mental: 'gli effetti mentali', occult: 'la magia occulta', emotion: 'gli effetti di emozione',
    'death effects': 'gli effetti di morte', 'evocation and necromancy': "l'evocazione e la negromanzia",
    // QA n252: PNG con bonus contro una sola cosa
    'grapple or shove': 'Lottare o Spingere', disarm: 'Disarmare', 'shove and trip': 'Spingere e Sbilanciare', 'aboleth effects': 'gli effetti degli aboleth',
    controlled: 'Controllato', 'attempts to grapple or shove': 'i tentativi di Lottare o Spingere',
    'higher-ranking members of the cult': 'i membri di rango superiore del culto', 'higher ranked cultists': 'i cultisti di rango superiore',
    // QA n252 (revisione #573): condizioni (nomi del glossario) e le altre voci degli elenchi «X, Y, and Z»
    doomed: 'Condannato', drained: 'Risucchiato', enfeebled: 'Indebolito', fatigued: 'Affaticato', paralyzed: 'Paralizzato', sickened: 'Nauseato',
    radiation: 'le radiazioni', 'effects that render him clumsy': 'gli effetti che lo rendono Maldestro',
    'evil and necromancy spells and effects': 'gli incantesimi e gli effetti malvagi e di negromanzia',
};

/** Frasi intere che compaiono nella nota dei TS (di solito tra parentesi dopo un bonus): testo inglese in minuscolo → italiano. */
const SAVE_PHRASES_IT: Readonly<Record<string, string>> = {
    'if heartstone is lost': 'se la pietracuore va perduta',
    'critical failures become failures against diseases': 'i fallimenti critici contro le malattie diventano fallimenti',
};

/** «bleed, death effects, disease, and sickened» → «il sanguinamento, gli effetti di morte, le malattie e Nauseato»: ogni voce deve stare nella tabella. */
function saveAgainstFreeIt(target: string): string | undefined {
    const whole = SAVE_AGAINST_FREE_IT[target.trim().toLowerCase()];
    if (whole) return whole;
    const items = target.trim().toLowerCase().split(/\s*,\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+/).filter(Boolean);
    if (items.length < 2) return undefined;
    const names = items.map(item => SAVE_AGAINST_FREE_IT[item]);
    if (names.some(name => !name)) return undefined;
    return `${names.slice(0, -1).join(', ')} ${/\bor\s+[^,]+$/i.test(target) ? 'o' : 'e'} ${names[names.length - 1]}`;
}

/** Nota dei tiri salvezza dello statblock: «+1 status to all saves vs. magic» → «+1 di stato a tutti i tiri salvezza contro la magia».
 *  Ogni parte separata da «;» o «,» che non segue lo schema resta com'è. */
export function monsterSaveNoteIt(note: string, abilities: readonly OwnAbility[] = []): string {
    if (!note) return note;
    const byTable = (text: string) => text.replace(/([+-]\d+) (?:(status|circumstance|item) )?(?:bonus )?to all saves vs\.? ([a-z ]+?)(?=$|[;)])/gi, (whole, n: string, type: string | undefined, against: string) => {
        const it = SAVE_NOTE_AGAINST_IT[against.trim().toLowerCase()];
        return it ? `${n}${type ? ` ${SAVE_NOTE_TYPE_IT[type.toLowerCase()]}` : ''} a tutti i tiri salvezza contro ${it}` : whole;
    });
    // Creature N4: ogni voce si prova anche con le regole delle capacità («+2 status to all saves vs. divine» = «… contro la magia divina»,
    // «hidden mind» = «mente celata»). Tutto o niente per parte tra «;»: «vs. Grapple, Reposition, or Shove» non si spezza in voci.
    const piece = (raw: string): string | undefined => {
        // Una voce tra parentesi («(+11 Reflex vs. traps)», «(or +2 vs. higher-ranking members of the cult)»): la parte interna, poi di nuovo le parentesi
        const wrapped = /^\(([^()]*)\)$/.exec(raw);
        if (wrapped) {
            const inner = wrapped[1].trim();
            const alt = /^or\s+(.+)$/i.exec(inner);
            const innerIt = alt ? piece(alt[1]) : piece(inner);
            return innerIt === undefined || innerIt === inner || (alt && innerIt === alt[1]) ? undefined : `(${alt ? 'o ' : ''}${innerIt})`;
        }
        // «or +2 vs. higher-ranking members of the cult»: la voce senza «or», poi «o»
        const orPiece = /^or\s+([+–-]\d.*)$/i.exec(raw);
        if (orPiece) {
            const rest = piece(orPiece[1]);
            return rest === undefined || rest === orPiece[1] ? undefined : `o ${rest}`;
        }
        // «mythic resilience (Fort and Ref)» → «Resilienza Mitica (Tempra e Riflessi)» (glossario: Mythic = Mitico/a)
        const mythic = /^mythic resilience \((.+)\)$/i.exec(raw);
        if (mythic) {
            const saves = mythic[1].split(/\s*(?:,|\band\b)\s*/i).map(name => /^all saves$/i.test(name) ? 'tutti i tiri salvezza' : SAVE_NAMES_IT[SAVE_NAME_ALIASES[name.toLowerCase()] ?? name.toLowerCase()]);
            if (saves.every(Boolean)) return `Resilienza Mitica (${saves.join(' e ')})`;
        }
        // Un bonus con una parentesi in fondo («+1 status to all saves vs. spells (+4 status vs. earth)»): si traducono la testa e, se si può, la parentesi
        const trailing = /^([+–-]\d.*?) \(([^()]+)\)$/.exec(raw);
        if (trailing) {
            const head = piece(trailing[1]);
            const inner = piece(trailing[2]);
            if (head !== undefined && head !== trailing[1]) return `${head} (${inner ?? trailing[2]})`;
        }
        // Frasi fisse dei PNG (QA n252, ricontrollo #573); «heartstone» = «pietracuore» (glossario, megera notturna e Aslynn)
        const phrase = SAVE_PHRASES_IT[raw.toLowerCase()];
        if (phrase) return phrase;
        const heartstone = /^([+–-]\d+) to all saves if (.+?) doesn't have her heartstone$/i.exec(raw);
        if (heartstone) return `${heartstone[1]} a tutti i tiri salvezza se ${heartstone[2]} non ha la sua pietracuore`;
        const nonPrimal = /^([+–-]\d+) (?:(status|circumstance|item) )?to all non-primal emotion effects$/i.exec(raw);
        if (nonPrimal) return `${nonPrimal[1]}${nonPrimal[2] ? ` ${SAVE_NOTE_TYPE_IT[nonPrimal[2].toLowerCase()]}` : ''} a tutti i tiri salvezza contro gli effetti di emozione non primevi`;
        const flat = /^([+–-]\d+) to all saves$/i.exec(raw);
        if (flat) return `${flat[1]} a tutti i tiri salvezza`;
        const edge = /^([+–-]\d+) to Grab an Edge$/i.exec(raw);
        if (edge) return `${edge[1]} ad Afferrare un Bordo`;
        const table = byTable(raw);
        if (table !== raw) return table;
        // Grafie dei dati: «vs primal», «to Will vs.», «foritude»
        const tidy = raw.replace(/\bvs\s/i, 'vs. ').replace(/\bforitude\b/i, 'fortitude').replace(/\bto (will|fortitude|reflex) vs\./i, 'to $1 saves vs.')
            .replace(/vs\. magical$/i, 'vs. magical effects');
        // Contro chi non sta nelle tabelle dei TS (tabella B7: «vs. evil», «vs. Grapple, Reposition, or Shove»)
        const extra = /^([+-]\d+) (?:(status|circumstance|item) )?to (all|will|fortitude|reflex) saves vs\. (.+)$/i.exec(tidy);
        const against = extra ? SAVE_AGAINST_EXTRA_IT[phraseKey(extra[4])] : undefined;
        if (against) {
            const scope = /^all$/i.test(extra![3]) ? 'a tutti i tiri salvezza' : `ai tiri salvezza su ${SAVE_NAMES_IT[extra![3].toLowerCase()]}`;
            return `${extra![1]}${extra![2] ? ` ${SAVE_NOTE_TYPE_IT[extra![2].toLowerCase()]}` : ''} ${scope} contro ${against}`;
        }
        // Un bonus che vale in uno stato (QA n241 FL9): «+4 to all saves while piloting Solar Jian II» → «+4 a tutti i tiri salvezza mentre pilota
        // Solar Jian II», «+6 status to all defenses while driving» → «+6 di stato a tutte le difese mentre guida»
        const during = /^([+-]\d+) (?:(status|circumstance|item) )?to all (saves|defenses) ((?:while|when) .+)$/i.exec(tidy);
        const state = during ? conditionPhraseIt(during[4]) : undefined;
        if (during && state) {
            const scope = /^saves$/i.test(during[3]) ? 'a tutti i tiri salvezza' : 'a tutte le difese';
            return `${during[1]}${during[2] ? ` ${SAVE_NOTE_TYPE_IT[during[2].toLowerCase()]}` : ''} ${scope} ${state}`;
        }
        // Forma libera (residui creature 2026-12-06): «+2 status on all saves vs. poison», «+1 Reflex vs. traps», «+1 status vs. fear»,
        // «+1 status bonus to saves versus magic». Solo se il bersaglio sta nella tabella: altrimenti la voce resta com'è.
        const free = /^([+–-]\d+)\s+(?:(status|circumstance|item)\s+)?(?:bonus\s+)?(?:(?:to|on)\s+)?(?:(all|will|fortitude|fort|reflex|ref)\s+)?(?:saves?\s+)?(?:vs\.?|versus|against)\s+(.+)$/i.exec(tidy);
        const freeAgainst = free ? saveAgainstFreeIt(free[4]) : undefined;
        if (free && freeAgainst) {
            const named = free[3] && !/^all$/i.test(free[3]) ? SAVE_NAMES_IT[SAVE_NAME_ALIASES[free[3].toLowerCase()] ?? free[3].toLowerCase()] : undefined;
            const scope = /^all$/i.test(free[3] ?? '') ? 'a tutti i tiri salvezza' : named ? `ai tiri salvezza su ${named}` : 'ai tiri salvezza';
            return `${free[1]}${free[2] ? ` ${SAVE_NOTE_TYPE_IT[free[2].toLowerCase()]}` : ''} ${scope} contro ${freeAgainst}`;
        }
        // Senza tipo di bonus («+2 to will saves vs. emotion»): la stessa regola, senza «di stato»
        const untyped = /^([+-]\d+) to /i.exec(tidy);
        if (untyped) {
            const it = knownNameIt(tidy.replace(/^([+-]\d+) to /i, '$1 status to '), ['ability'], abilities);
            return it?.includes(' di status ') ? it.replace(' di status ', ' ') : undefined;
        }
        const it = knownNameIt(tidy, ['ability', 'spell'], abilities);
        // Il nome del tiro salvezza in testa («Reflex +16 …») resta maiuscolo: «Riflessi +16 …»
        if (it && /^(?:fortitude|reflex|will)\b/i.test(raw)) return it.replace(/^(\S+)(\s.*)$/, (_, name: string, rest: string) => `${name}${rest.toLowerCase()}`);
        return it && /^[a-z]/i.test(raw) ? it.toLowerCase() : it;
    };
    // Nota intera avvolta in una sola coppia di parentesi («(Reflex +16 against damaging effects)»): senza, come le altre
    return flattenParentheses(splitTopLevel(unwrapWholeParentheses(note), /;\s*/).map(part => {
        // Etichetta del tiro salvezza davanti al dettaglio («Will: (+1 status to all saves vs. magic)» → «Volontà: (+1 di stato …)»)
        const labelled = /^(Fortitude|Reflex|Will):\s*(.*)$/i.exec(part.trim());
        if (labelled) {
            const rest = labelled[2];
            const inner = /^\((.*)\)$/.exec(rest);
            return `${SAVE_NAMES_IT[labelled[1].toLowerCase()]}:${rest ? ' ' : ''}${inner ? `(${monsterSaveNoteIt(inner[1], abilities)})` : monsterSaveNoteIt(rest, abilities)}`;
        }
        const pieces = splitTopLevel(part, /,\s*/).map(raw => raw.trim());
        const translated = pieces.map(raw => (raw ? piece(raw) : raw));
        if (translated.every(text => text !== undefined)) return translated.join(', ');
        // Un elenco dentro la voce («vs. Grapple, Reposition, or Shove»): la parte intera
        const whole = part.trim() ? piece(part.trim()) : undefined;
        if (whole !== undefined) return part.replace(part.trim(), whole);
        // Più bonus nella stessa parte («+1 … vs. magic, +2 item to saves vs. fear, doomed, or fatigued»): una clausola per bonus; quelle che non si
        // riconoscono (dati rotti) restano com'erano
        const clauses = splitTopLevel(part, /,\s*(?=(?:or\s+)?[+–-]\d)/).map(clause => clause.trim());
        const clausesIt = clauses.map(clause => piece(clause));
        if (clauses.length > 1 && clausesIt.some(text => text !== undefined)) return clausesIt.map((text, i) => text ?? clauses[i]).join(', ');
        return byTable(part);
    }).join('; '));
}

/** Note fisse delle lingue (QA giro 2, Shade): testo inglese esatto, senza maiuscole, → italiano. */
const LANGUAGE_NOTES_IT: ReadonlyArray<readonly [RegExp, string]> = [
    [/any one spoken in life \(such as common\)/gi, 'una lingua parlata in vita (come il Comune)'],
];

/**
 * Voci della nota dei linguaggi che sono nomi di incantesimi o capacità («Speak with Plants» = «Parlare con i Vegetali», «Truespeech»):
 * voce per voce, tra virgole e «;» fuori dalle parentesi; una parentesi interna resta com'è (creature N4).
 */
function languageNoteNamesIt(note: string, abilities: readonly OwnAbility[]): string {
    const inner = /^\((.*)\)$/.exec(note.trim());
    if (!inner) return note;
    return `(${mapListPieces(inner[1], /;\s*|,\s*/, piece => languageNotePieceIt(piece, abilities))})`;
}

const LANGUAGE_COUNT_IT: Readonly<Record<string, string>> = { two: 'due', three: 'tre', four: 'quattro', five: 'cinque', six: 'sei', seven: 'sette', eight: 'otto' };
/** Aggettivi delle lingue nelle note («one planar language», «two other common or uncommon languages»): [singolare, plurale]. */
const LANGUAGE_ADJECTIVES_IT: Readonly<Record<string, readonly [string, string]>> = {
    common: ['comune', 'comuni'], uncommon: ['non comune', 'non comuni'], rare: ['rara', 'rare'], humanoid: ['umanoide', 'umanoidi'],
    mortal: ['mortale', 'mortali'], regional: ['regionale', 'regionali'], ancient: ['antica', 'antiche'], elemental: ['elementale', 'elementali'],
    planar: ['planare', 'planari'], dead: ['morta', 'morte'],
};

/**
 * «Plus five additional languages», «up to 3 other languages», «one planar language», «two other common or uncommon languages»:
 * numero + (additional|other) + aggettivi noti + «language(s)». Un aggettivo ignoto (o qualsiasi altra coda) lascia la voce com'è.
 */
function languageCountPhraseIt(piece: string): string | undefined {
    const m = /^(?:(plus|and)\s+)?(?:(up to)\s+)?(an?|one|two|three|four|five|six|seven|eight|\d+)\s+(?:(additional|other)\s+)?((?:[a-z]+\s+)*?)languages?$/i.exec(piece.trim());
    if (!m) return undefined;
    const adjectives = m[5].trim() ? m[5].trim().split(/\s+/).filter(word => !/^(?:or|and)$/i.test(word)).map(word => LANGUAGE_ADJECTIVES_IT[word.toLowerCase()]) : [];
    if (adjectives.some(adjective => !adjective)) return undefined;
    const joiner = /\band\b/i.test(m[5]) ? ' e ' : ' o ';
    const word = m[3].toLowerCase();
    const one = word === 'a' || word === 'an' || word === 'one';
    if (one && m[2]) return undefined;
    const adjective = adjectives.map(entry => entry![one ? 0 : 1]).join(joiner);
    const count = one ? '' : LANGUAGE_COUNT_IT[word] ?? word;
    const lead = m[1] ? (m[1].toLowerCase() === 'plus' ? 'più ' : 'e ') : '';
    const up = m[2] ? 'fino a ' : '';
    if (m[4]) return one ? `${lead}un'altra lingua${adjective ? ` ${adjective}` : ''}` : `${lead}${up ? `${up}${count} altre lingue` : `altre ${count} lingue`}${adjective ? ` ${adjective}` : ''}`;
    return one ? `${lead}una lingua${adjective ? ` ${adjective}` : ''}` : `${lead}${up}${count} lingue${adjective ? ` ${adjective}` : ''}`;
}

/** Una voce della nota dei linguaggi: frase della tabella B8, «N additional languages», parentesi interna, nome di incantesimo o capacità. */
function languageNotePieceIt(piece: string, abilities: readonly OwnAbility[]): string {
    const phrase = LANGUAGE_NOTES_EXTRA_IT[phraseKey(piece)];
    if (phrase) return phrase;
    const wrapped = /^\((.*)\)$/.exec(piece);
    if (wrapped) return `(${mapListPieces(wrapped[1], /;\s*|,\s*/, inner => languageNotePieceIt(inner, abilities))})`;
    const additional = /^(\d+) additional languages$/i.exec(piece);
    if (additional) return `altre ${additional[1]} lingue`;
    const counted = languageCountPhraseIt(piece);
    if (counted) return counted;
    // Elenco di nomi di lingua con i nomi pre-Remaster in minuscolo («aquan auran ignan or terran»): tutti i nomi devono essere noti
    const words = piece.trim().split(/\s*,\s*|\s+/).filter(word => word && !/^(?:or|and)$/i.test(word));
    const listed = words.length > 1 && /\b(?:or|and)\b/i.test(piece) ? words.map(word => resolveExternalLanguage(word)?.nameIt) : [];
    if (listed.length > 1 && listed.every(Boolean)) return `${listed.slice(0, -1).join(', ')}${/\band\b/i.test(piece) ? ' e ' : ' o '}${listed[listed.length - 1]}`;
    // Nome di lingua con grafia diversa dal registro, con parola davanti («typically ancient languages» no; «or terran», «typically common», «and goblin»)
    const withLead = /^(typically|usually|or|and)\s+([a-z' -]+)$/i.exec(piece.trim());
    const leadLanguage = withLead ? resolveExternalLanguage(withLead[2])?.nameIt : undefined;
    if (withLead && leadLanguage) {
        const word = withLead[1].toLowerCase();
        return word === 'typically' || word === 'usually' ? `di solito ${/^[aeiouàèéìòù]/i.test(leadLanguage) ? "l'" : /^(?:s[^aeiouàèéìòù]|z|gn|ps|x|y)/i.test(leadLanguage) ? 'lo ' : 'il '}${leadLanguage}` : `${word === 'or' ? 'o' : 'e'} ${leadLanguage}`;
    }
    const bareLanguage = resolveExternalLanguage(piece)?.nameIt;
    if (bareLanguage) return bareLanguage;
    // «Fiendish telepathy 100 feet» = «telepatia nefanda 30 m»; «Telepathy touch only» = «Telepatia solo contatto»
    const fiendish = /^fiendish telepathy\b(.*)$/i.exec(piece);
    if (fiendish) return `telepatia nefanda${fiendish[1]}`;
    // «insects only», «weeds only» (QA n252): chi o cosa, dalla tabella delle note degli incantesimi
    const only = /^(.+?) only$/i.exec(piece.trim());
    if (only && SPELL_ONLY_IT[phraseKey(only[1])]) return `solo ${SPELL_ONLY_IT[phraseKey(only[1])]}`;
    // «Telepathy 30 feet fungi only» (senza parentesi): la distanza resta, chi poi è «solo …»
    const telepathyOnly = /^(telepathy\s+\d+\s*(?:ft|feet))\s+(.+?) only$/i.exec(piece.trim());
    if (telepathyOnly && SPELL_ONLY_IT[phraseKey(telepathyOnly[2])]) return `${telepathyOnly[1]} solo ${SPELL_ONLY_IT[phraseKey(telepathyOnly[2])]}`;
    const head = /^([^()]+?)(\s*\((.*)\))?$/.exec(piece);
    if (!head) return piece;
    const tail = head[3] !== undefined ? ` (${languageNotePieceIt(head[3], abilities)})` : '';
    const headCounted = head[3] !== undefined ? languageCountPhraseIt(head[1]) : undefined;
    if (headCounted) return `${headCounted}${tail}`;
    if (/^telepathy\b/i.test(head[1])) {
        const touch = /^(telepathy) touch only$/i.exec(head[1]);
        return `${touch ? `${touch[1]} solo contatto` : head[1]}${tail}`;
    }
    return `${LANGUAGE_NOTES_EXTRA_IT[phraseKey(head[1])] ?? nameOrSame(head[1], ['spell', 'ability'], abilities)}${tail}`;
}

/** Linguaggi: nomi dall'elenco dei linguaggi dell'app; la nota tra parentesi cambia «Telepathy» e le note fisse. Distanze in metri. */
export function monsterLanguagesTextIt(languages: string, abilities: readonly OwnAbility[] = []): string {
    if (!languages) return languages;
    const open = languages.indexOf('(');
    const list = open === -1 ? languages : languages.slice(0, open);
    const note = open === -1 ? '' : languageNoteNamesIt(LANGUAGE_NOTES_IT.reduce((s, [re, it]) => s.replace(re, it), languages.slice(open)), abilities);
    const names = list.split(/,\s*/).map(name => {
        const trimmed = name.trim();
        // Nomi con grafia diversa dal registro («Taldane», «auran», «arcadian», «Wildsong»): stessa risoluzione dell'importazione
        return LANGUAGE_NAMES_BY_ENGLISH_IT[trimmed] ?? resolveExternalLanguage(trimmed)?.nameIt ?? trimmed;
    }).filter(Boolean).join(', ');
    const spacer = names && note ? ' ' : '';
    // «telepathy» minuscola nei dati resta minuscola («telepatia 30 m»)
    const telepathy = note.replace(/\b(T|t)elepathy\b/g, (_m, initial: string) => (initial === 'T' ? 'Telepatia' : 'telepatia'));
    return flattenParentheses(convertFeetInItalianText(`${names}${spacer}${telepathy}`.replace(/(\d+)\s*feet\b/g, '$1 ft')));
}

/** Nome di un'abilita' dello statblock: «Athletics» -> «Atletica», «Arcana Lore» -> «Sapienza (Arcana)»; ignota = invariata. */
export function monsterSkillNameIt(name: string): string {
    const trimmed = name.trim();
    const def = skillDefs.find(skill => skill.name.toLowerCase() === trimmed.toLowerCase());
    if (def) return def.nameIt;
    return loreWithNoteIt(trimmed) ?? SKILL_NAMES_EXTRA_IT[phraseKey(trimmed)] ?? getLoreNameIt(trimmed) ?? trimmed;
}

/** Le azioni di movimento nominate dalla nota di un'abilità («+4 to Climb or Swim»): Scalare / Nuotare (N1, approvato dall'utente 2026-12-02). */
const SKILL_NOTE_ACTIONS_IT: Readonly<Record<string, string>> = { climb: 'Scalare', swim: 'Nuotare' };

/**
 * «(+N to <azioni>)» con i nomi delle azioni già tradotti (creature N4): «(+2 to Disarm or Grapple)» -> «(+2 a Disarmare o Lottare)»,
 * «(+1 to Climb, High Jump, Long Jump, and Swim)» -> «(+1 a Scalare, Salto in Alto, Salto in Lungo e Nuotare)». «ad» davanti alla «A»,
 * come le abilità del bestiario («ad Atletica»). Tutto o niente: un'azione ignota lascia la nota com'è.
 */
function skillNoteActionsIt(bonus: string, list: string): string | undefined {
    const parts = list.split(/(,?\s+(?:and|or)\s+|,\s*)/);
    const out: string[] = [];
    for (let i = 0; i < parts.length; i += 1) {
        if (i % 2 === 1) {
            out.push(/\bor\b/.test(parts[i]) ? ' o ' : /\band\b/.test(parts[i]) ? ' e ' : ', ');
            continue;
        }
        const name = SKILL_NOTE_ACTIONS_IT[parts[i].trim().toLowerCase()] ?? knownNameIt(parts[i], ['action']);
        if (!name) return undefined;
        out.push(name);
    }
    const text = out.join('');
    return `(${bonus} ${/^A/.test(text) ? 'ad' : 'a'} ${text})`;
}

/** La nota dopo il bonus, senza il bonus: tabella B1, poi «to <azioni>» («a Saltare»); `undefined` se ignota. */
function skillNotePhraseIt(note: string): string | undefined {
    const phrase = SKILL_NOTES_IT[phraseKey(note)];
    if (phrase) return phrase;
    const to = /^to (.+)$/i.exec(note);
    return to ? skillNoteActionsIt('+0', to[1])?.slice(4, -1) : undefined;
}

/**
 * Una voce «+N <nota>» dentro le parentesi di un'abilità: tabella B1, azioni già tradotte, le note «while/when» (QA n241 FL7:
 * «+19 when posing as a mundane wooden statue» → «+19 quando finge di essere una comune statua di legno»), anche dopo un'altra nota
 * («in dungeons while wearing camouflage suit», «to Leap while …»); `undefined` se ignota.
 */
function skillNoteEntryIt(entry: string): string | undefined {
    const m = /^([+–-]\d+) (.+)$/.exec(entry.trim());
    if (!m) return undefined;
    const phrase = skillNotePhraseIt(m[2]) ?? conditionPhraseIt(m[2]);
    if (phrase) return `${m[1]} ${phrase}`;
    const split = /^(.+?) ((?:while|when) .+)$/i.exec(m[2]);
    const head = split ? skillNotePhraseIt(split[1]) : undefined;
    const condition = split ? conditionPhraseIt(split[2]) : undefined;
    return head && condition ? `${m[1]} ${head} ${condition}` : undefined;
}

/**
 * «(+4 to Climb or Swim)» -> «(+4 a Scalare o Nuotare)», le altre azioni già tradotte e le note della tabella B1 («(+2 in water)» ->
 * «(+2 in acqua)», anche due voci: «(+2 in icy areas, +4 in snowy areas)»). Tutto o niente per parentesi; le altre restano.
 */
function skillNoteIt(rest: string): string {
    return rest.replace(/\(([^()]+)\)/g, (whole, inner: string) => {
        const entries = inner.split(/,\s*(?=[+–-]\d)/).map(skillNoteEntryIt);
        return entries.every(Boolean) ? `(${entries.join(', ')})` : whole;
    });
}

/** Parentesi del nome di una Sapienza («Lore (any one subcategory)», «Dwelling Lore (applies only to…)»): tabella B1. */
function loreWithNoteIt(name: string): string | undefined {
    const m = /^(.*\bLore)\s*\((.+)\)$/i.exec(name);
    const note = m ? LORE_NOTES_IT[phraseKey(m[2])] : undefined;
    const lore = m ? getLoreNameIt(m[1]) : undefined;
    return note && lore ? `${lore} (${note})` : undefined;
}

/** Abilita': «Acrobatics +14, Arcana Lore +5» -> «Acrobazia +14, Sapienza (Arcana) +5». Le varianti tra parentesi restano, salvo «(+4 to Climb or Swim)». */
export function monsterSkillsTextIt(skillsText: string): string {
    if (!skillsText) return skillsText;
    return splitTopLevel(skillsText, /,\s*/).map(raw => {
        const match = /^(.+?)\s+([+-]\d+.*)$/.exec(raw.trim());
        return match ? `${monsterSkillNameIt(match[1])} ${skillNoteIt(match[2])}` : raw.trim();
    }).join(', ');
}
