/**
 * Readable text for Foundry roll formulas found in descriptions: `(ceil(@item.level/2))d6`,
 * `max(2, @actor.level)`, `ternary(gte(@actor.skills.athletics.rank,3),2,1)`, `5*@item.level`...
 *
 * The rank / level / modifiers are not known when a description is displayed, so the formula is described in words
 * ("half the spell's rank (rounded up)") instead of being computed. Pure functions, no game data imported.
 */

export type FormulaLanguage = 'en' | 'it';

// ---------------------------------------------------------------------------------------------------------------------
// AST + parser
// ---------------------------------------------------------------------------------------------------------------------

type Node =
    | { t: 'num'; v: string }
    | { t: 'var'; path: string }
    | { t: 'neg'; a: Node }
    | { t: 'bin'; op: '+' | '-' | '*' | '/'; a: Node; b: Node }
    | { t: 'dice'; count: Node; faces: string }
    | { t: 'fn'; name: string; args: Node[] };

type Token =
    | { k: 'num'; v: string }
    | { k: 'dice'; v: string }
    | { k: 'var'; v: string }
    | { k: 'fn'; v: string }
    | { k: 'op'; v: string };

function tokenize(source: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;
    while (i < source.length) {
        const ch = source[i];
        if (/\s/.test(ch)) { i++; continue; }
        const numeric = /^\d+(?:\.\d+)?/.exec(source.slice(i));
        if (numeric) { tokens.push({ k: 'num', v: numeric[0] }); i += numeric[0].length; continue; }
        const dice = /^d(\d+)/i.exec(source.slice(i));
        if (dice) {
            const prev = tokens[tokens.length - 1];
            if (!prev || !(prev.k === 'num' || prev.k === 'var' || (prev.k === 'op' && prev.v === ')'))) throw new Error('dice without count');
            tokens.push({ k: 'dice', v: dice[1] }); i += dice[0].length; continue;
        }
        const path = /^@[A-Za-z_][\w.]*/.exec(source.slice(i));
        if (path) { tokens.push({ k: 'var', v: path[0].slice(1) }); i += path[0].length; continue; }
        const fn = /^([A-Za-z]+)\s*\(/.exec(source.slice(i));
        if (fn) { tokens.push({ k: 'fn', v: fn[1].toLowerCase() }); i += fn[0].length; continue; }
        if ('+-*/(),'.includes(ch)) { tokens.push({ k: 'op', v: ch }); i++; continue; }
        throw new Error(`unexpected character ${ch}`);
    }
    return tokens;
}

function parse(source: string): Node {
    const tokens = tokenize(source);
    let pos = 0;
    const peek = () => tokens[pos];
    const isOp = (value: string) => peek()?.k === 'op' && (peek() as { v: string }).v === value;

    const parseExpr = (): Node => {
        let left = parseTerm();
        while (isOp('+') || isOp('-')) {
            const op = (tokens[pos++] as { v: string }).v as '+' | '-';
            left = { t: 'bin', op, a: left, b: parseTerm() };
        }
        return left;
    };
    const parseTerm = (): Node => {
        let left = parseUnary();
        while (isOp('*') || isOp('/')) {
            const op = (tokens[pos++] as { v: string }).v as '*' | '/';
            left = { t: 'bin', op, a: left, b: parseUnary() };
        }
        return left;
    };
    const parseUnary = (): Node => {
        if (isOp('-')) { pos++; return { t: 'neg', a: parseUnary() }; }
        if (isOp('+')) { pos++; return parseUnary(); }
        return withDice(parsePrimary());
    };
    const withDice = (node: Node): Node => {
        const next = peek();
        if (next?.k === 'dice') { pos++; return { t: 'dice', count: node, faces: next.v }; }
        return node;
    };
    const parsePrimary = (): Node => {
        const token = tokens[pos++];
        if (!token) throw new Error('unexpected end');
        if (token.k === 'num') return { t: 'num', v: token.v };
        if (token.k === 'var') return { t: 'var', path: token.v };
        if (token.k === 'op' && token.v === '(') {
            const inner = parseExpr();
            if (!isOp(')')) throw new Error('missing )');
            pos++;
            return inner;
        }
        if (token.k === 'fn') {
            const args: Node[] = [];
            if (!isOp(')')) {
                args.push(parseExpr());
                while (isOp(',')) { pos++; args.push(parseExpr()); }
            }
            if (!isOp(')')) throw new Error('missing )');
            pos++;
            return { t: 'fn', name: token.v, args };
        }
        throw new Error('unexpected token');
    };

    const node = parseExpr();
    if (pos < tokens.length) throw new Error('trailing tokens');
    return node;
}

// ---------------------------------------------------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------------------------------------------------

const ABILITIES: Record<string, [string, string]> = {
    str: ['Strength', 'Forza'], dex: ['Dexterity', 'Destrezza'], con: ['Constitution', 'Costituzione'],
    int: ['Intelligence', 'Intelligenza'], wis: ['Wisdom', 'Saggezza'], cha: ['Charisma', 'Carisma'],
};
const SKILLS: Record<string, [string, string]> = {
    acrobatics: ['Acrobatics', 'Acrobazia'], arcana: ['Arcana', 'Arcano'], athletics: ['Athletics', 'Atletica'],
    crafting: ['Crafting', 'Artigianato'], deception: ['Deception', 'Inganno'], diplomacy: ['Diplomacy', 'Diplomazia'],
    intimidation: ['Intimidation', 'Intimidazione'], medicine: ['Medicine', 'Medicina'], nature: ['Nature', 'Natura'],
    occultism: ['Occultism', 'Occultismo'], performance: ['Performance', 'Esibizione'], religion: ['Religion', 'Religione'],
    society: ['Society', 'Società'], stealth: ['Stealth', 'Furtività'], survival: ['Survival', 'Sopravvivenza'], thievery: ['Thievery', 'Furto'],
};
const RANK_NAMES: Record<string, [string, string]> = {
    '1': ['Trained', 'Addestrato'], '2': ['Expert', 'Esperto'], '3': ['Master', 'Maestro'], '4': ['Legendary', 'Leggendario'],
};
const FRACTIONS: Record<string, [string, string]> = {
    '2': ['half', 'metà'], '3': ['one third', 'un terzo'], '4': ['one quarter', 'un quarto'], '5': ['one fifth', 'un quinto'], '6': ['one sixth', 'un sesto'],
};

interface VarInfo {
    text: string;
    /** 'skillrank' variables are compared with proficiency ranks (1-4) */
    skill?: string;
    kind?: 'level' | 'rank' | 'skillrank';
}

function camelWords(segment: string): string {
    return segment.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
}

/** Describes a Foundry data path (`actor.abilities.str.mod`, `item.level`...). */
function describeVariable(rawPath: string, language: FormulaLanguage): VarInfo {
    const it = language === 'it';
    const path = rawPath.split('.').filter(segment => segment !== 'system');
    const [root, ...rest] = path;
    const tail = rest.join('.');
    if (root === 'item' && /^(?:level|rank)(?:\.value)?$/.test(tail)) return { text: it ? "il rango dell'incantesimo" : "the spell's rank", kind: 'rank' };
    if (root === 'actor' && (/^level(?:\.value)?$/.test(tail) || tail === 'details.level.value')) return { text: it ? 'il tuo livello' : 'your level', kind: 'level' };
    const ability = /^abilities\.(str|dex|con|int|wis|cha)\.mod$/.exec(tail);
    if (root === 'actor' && ability) return { text: it ? `il tuo modificatore di ${ABILITIES[ability[1]][1]}` : `your ${ABILITIES[ability[1]][0]} modifier` };
    const skill = /^skills\.([a-z]+)\.rank$/.exec(tail);
    if (root === 'actor' && skill) {
        const name = SKILLS[skill[1]]?.[it ? 1 : 0] ?? skill[1];
        return { text: it ? `il tuo grado di competenza in ${name}` : `your ${name} proficiency rank`, skill: name, kind: 'skillrank' };
    }
    if (root === 'actor' && tail === 'resources.focus.max') return { text: it ? 'il tuo massimo di Punti Focalizzazione' : 'your maximum Focus Points' };
    if (root === 'actor' && /^attributes\.classOrSpellDC\.value$/.test(tail)) return { text: it ? 'la tua CD di classe o di incantesimo (la più alta)' : 'your class DC or spell DC (whichever is higher)' };
    if (root === 'actor' && /^attributes\.classDC\.value$/.test(tail)) return { text: it ? 'la tua CD di classe' : 'your class DC' };
    if (rest[0] === 'flags') {
        if (/sneakAttack/i.test(tail)) return { text: it ? 'il tuo numero di dadi di Attacco Furtivo' : 'your number of sneak attack dice' };
        if (/damage|energy|realm|thermal|explode|rulesSelections|elemental|type/i.test(tail)) return { text: it ? '(tipo scelto)' : '(chosen type)' };
        return { text: it ? '(valore scelto)' : '(chosen value)' };
    }
    const words = camelWords(rest.slice(-2).join(' ')).replace(/\./g, ' ');
    return { text: root === 'actor' ? (it ? `il tuo valore di ${words}` : `your ${words}`) : (it ? `il valore di ${words}` : `the ${words}`) };
}

function genitiveIt(text: string): string {
    if (text.startsWith('il ')) return `del ${text.slice(3)}`;
    if (text.startsWith('la ')) return `della ${text.slice(3)}`;
    if (text.startsWith('lo ')) return `dello ${text.slice(3)}`;
    if (text.startsWith("l'")) return `dell'${text.slice(2)}`;
    return `di ${text}`;
}

// ---------------------------------------------------------------------------------------------------------------------
// Renderer. prec: 0 atom, 1 product, 2 sum, 3 phrase ("half X (rounded up)", "A if B, otherwise C")
// ---------------------------------------------------------------------------------------------------------------------

interface Rendered { s: string; prec: 0 | 1 | 2 | 3; info?: VarInfo; num?: string }

/**
 * IT: «(5 + floor((@actor.level - 4)/2))d6» → «5d6 (+1d6 ogni 2 livelli oltre il 4°)», come lo dicono i manuali, al posto di
 * «(5 + metà di (il tuo livello - 4) (arrotondato per difetto))d6». Solo questa forma; l'inglese è chiave dei testi creatura.
 */
function levelStepsIt(count: Node, faces: string): string | null {
    if (count.t !== 'bin' || count.op !== '+' || count.a.t !== 'num') return null;
    const floor = count.b;
    if (floor.t !== 'fn' || floor.name !== 'floor') return null;
    const division = floor.args[0];
    if (division?.t !== 'bin' || division.op !== '/' || division.b.t !== 'num') return null;
    const offset = division.a;
    if (offset.t !== 'bin' || offset.op !== '-' || offset.a.t !== 'var' || offset.a.path !== 'actor.level' || offset.b.t !== 'num') return null;
    // Essence Overflow, the only item with this shape, is a 6th-level feat: the manual starts at 6d6, +1d6 at 8th
    if (count.a.v === '5' && offset.b.v === '4' && division.b.v === '2' && faces === '6') return '6d6 (+1d6 all’8° e poi ogni 2 livelli)';
    const article =/^(?:8|11)$/.test(offset.b.v) ? 'l’' : 'il ';
    return `${count.a.v}d${faces} (+1d${faces} ogni ${division.b.v} livelli oltre ${article}${offset.b.v}°)`;
}

class Renderer {
    private readonly it: boolean;
    constructor(private readonly language: FormulaLanguage) { this.it = language === 'it'; }

    private wrap(rendered: Rendered, max: 0 | 1 | 2 | 3): string {
        return rendered.prec > max ? `(${rendered.s})` : rendered.s;
    }

    private rounding(name: string): string {
        if (name === 'ceil') return this.it ? ' (arrotondato per eccesso)' : ' (rounded up)';
        if (name === 'floor') return this.it ? ' (arrotondato per difetto)' : ' (rounded down)';
        return '';
    }

    /** "half X" / "metà di X" (genitive form for Italian) */
    private fraction(numerator: Rendered, divisor: string): Rendered | null {
        const word = FRACTIONS[divisor]?.[this.it ? 1 : 0];
        if (!word) return null;
        const atomVar = numerator.info && numerator.prec === 0;
        let of: string;
        if (this.it) of = atomVar ? genitiveIt(numerator.s) : `di ${numerator.prec === 0 ? numerator.s : `(${numerator.s})`}`;
        else of = atomVar ? numerator.s : `of ${numerator.prec === 0 ? numerator.s : `(${numerator.s})`}`;
        return { s: `${word} ${of}`, prec: 3 };
    }

    private condition(node: Node): string {
        if (node.t === 'fn') {
            const [a, b] = node.args;
            const name = node.name;
            if (['gte', 'gt', 'lte', 'lt', 'eq', 'neq'].includes(name) && a && b) {
                const left = this.render(a);
                const right = this.render(b);
                if (left.info?.kind === 'skillrank' && right.num && RANK_NAMES[right.num]) {
                    const rank = RANK_NAMES[right.num][this.it ? 1 : 0];
                    const skill = left.info.skill ?? '';
                    if (name === 'gte') return this.it ? `sei almeno ${rank} in ${skill}` : `you are at least ${rank} in ${skill}`;
                    if (name === 'eq') return this.it ? `sei ${rank} in ${skill}` : `you are ${rank} in ${skill}`;
                    if (name === 'gt') return this.it ? `sei più che ${rank} in ${skill}` : `you are better than ${rank} in ${skill}`;
                    if (name === 'lt') return this.it ? `non sei ${rank} in ${skill}` : `you are below ${rank} in ${skill}`;
                    if (name === 'lte') return this.it ? `sei al massimo ${rank} in ${skill}` : `you are at most ${rank} in ${skill}`;
                }
                const l = this.wrap(left, 2);
                const r = this.wrap(right, 2);
                if (this.it) {
                    return { gte: `${l} è ${r} o superiore`, gt: `${l} è superiore a ${r}`, lte: `${l} è ${r} o inferiore`, lt: `${l} è inferiore a ${r}`, eq: `${l} è ${r}`, neq: `${l} non è ${r}` }[name] as string;
                }
                return { gte: `${l} is ${r} or higher`, gt: `${l} is higher than ${r}`, lte: `${l} is ${r} or lower`, lt: `${l} is lower than ${r}`, eq: `${l} is ${r}`, neq: `${l} is not ${r}` }[name] as string;
            }
            if ((name === 'and' || name === 'or') && node.args.length) {
                return node.args.map(arg => this.condition(arg)).join(name === 'and' ? (this.it ? ' e ' : ' and ') : (this.it ? ' o ' : ' or '));
            }
            if (name === 'not' && a) return `${this.it ? 'non: ' : 'not: '}${this.condition(a)}`;
        }
        return this.wrap(this.render(node), 2);
    }

    render(node: Node): Rendered {
        switch (node.t) {
            case 'num': return { s: node.v, prec: 0, num: node.v };
            case 'var': {
                const info = describeVariable(node.path, this.language);
                return { s: info.text, prec: 0, info };
            }
            case 'neg': return { s: `-${this.wrap(this.render(node.a), 0)}`, prec: 1 };
            case 'dice': {
                const steps = this.it ? levelStepsIt(node.count, node.faces) : null;
                if (steps) return { s: steps, prec: 2 };
                const count = this.render(node.count);
                return { s: `${count.num ? count.s : `(${count.s})`}d${node.faces}`, prec: 0 };
            }
            case 'bin': {
                let a = this.render(node.a);
                let b = this.render(node.b);
                if (node.op === '+') return { s: `${this.wrap(a, 3)} + ${this.wrap(b, 3)}`, prec: 2 };
                if (node.op === '-') return { s: `${this.wrap(a, 3)} - ${this.wrap(b, 1)}`, prec: 2 };
                if (node.op === '*') {
                    if (b.num && !a.num) [a, b] = [b, a];
                    return { s: `${this.wrap(a, 1)} × ${this.wrap(b, 1)}`, prec: 1 };
                }
                if (b.num) {
                    const fraction = this.fraction(a, b.num);
                    if (fraction) return fraction;
                }
                return { s: `${this.wrap(a, 1)} ÷ ${this.wrap(b, 0)}`, prec: 1 };
            }
            case 'fn': {
                const [first, second] = node.args;
                switch (node.name) {
                    case 'ceil': case 'floor': case 'round': {
                        if (!first) break;
                        const inner = this.render(first);
                        if (first.t === 'bin' && first.op === '/') {
                            const numerator = this.render(first.a);
                            const divisor = this.render(first.b);
                            const fraction = divisor.num ? this.fraction(numerator, divisor.num) : null;
                            if (fraction) return { s: `${fraction.s}${this.rounding(node.name)}`, prec: 3 };
                        }
                        const suffix = this.rounding(node.name);
                        return suffix ? { s: `${this.wrap(inner, 2)}${suffix}`, prec: 3 } : inner;
                    }
                    case 'resolve': case 'abs': if (first) return this.render(first); break;
                    case 'max': case 'min': {
                        if (!first) break;
                        const args = node.args.map(arg => this.render(arg));
                        const numberArg = args.find(arg => arg.num);
                        if (args.length === 2 && numberArg) {
                            const other = args.find(arg => arg !== numberArg)!;
                            const word = node.name === 'max' ? (this.it ? 'minimo' : 'minimum') : (this.it ? 'massimo' : 'maximum');
                            return { s: `${this.wrap(other, 3)} (${word} ${numberArg.s})`, prec: 3 };
                        }
                        const list = args.map(arg => this.wrap(arg, 2));
                        const head = list.slice(0, -1).join(', ');
                        const joined = `${head}${this.it ? ' e ' : ' and '}${list[list.length - 1]}`;
                        return { s: node.name === 'max' ? (this.it ? `il maggiore tra ${joined}` : `the higher of ${joined}`) : (this.it ? `il minore tra ${joined}` : `the lower of ${joined}`), prec: 3 };
                    }
                    case 'ternary': {
                        if (node.args.length < 3) break;
                        const yes = this.wrap(this.render(node.args[1]), 2);
                        const no = this.wrap(this.render(node.args[2]), 2);
                        const text = this.it ? `${yes} se ${this.condition(first)}, altrimenti ${no}` : `${yes} if ${this.condition(first)}, otherwise ${no}`;
                        return { s: text, prec: 3 };
                    }
                    default: break;
                }
                void second;
                throw new Error(`unsupported function ${node.name}`);
            }
        }
        throw new Error('unrenderable node');
    }
}

/** Last resort for formulas the parser cannot handle: rename the variables and drop the function names. */
function fallbackText(formula: string, language: FormulaLanguage): string {
    return formula.trim()
        .replace(/@[A-Za-z_][\w.]*/g, path => describeVariable(path.slice(1), language).text)
        .replace(/\b(?:ceil|floor|max|min|ternary|resolve|abs|round|gte|gt|lte|lt|eq|neq|and|or|not)\s*\(/g, '(')
        .replace(/\s+/g, ' ');
}

/**
 * Describes a roll formula in words. Never throws: when the formula is not parseable the variables are renamed
 * and function names dropped, so no raw `ceil(` / `@actor.` is left in the visible text.
 */
export function humanizeFoundryFormula(formula: string, language: FormulaLanguage = 'en'): string {
    try {
        return new Renderer(language).render(parse(formula)).s;
    } catch {
        return fallbackText(formula, language);
    }
}

/** True when the text still contains Foundry formula syntax. */
export const RAW_FORMULA_PATTERN = /@(?:actor|item)\.|\b(?:ceil|floor|max|min|ternary|resolve|gte|gt|lte|lt)\s*\(/;

const OPERAND = /(?:\d+(?:\.\d+)?|@[A-Za-z_][\w.]*)/;

/** Index just after the parenthesis matching the one opened at `open`, or -1. */
function matchParen(text: string, open: number): number {
    let depth = 0;
    for (let i = open; i < text.length; i++) {
        if (text[i] === '(') depth++;
        else if (text[i] === ')') { depth--; if (depth === 0) return i + 1; }
    }
    return -1;
}

/** End index of one operand (number, @path, fn(...), (group)) starting at `start` (after whitespace), or -1. */
function operandEnd(text: string, start: number): number {
    const rest = text.slice(start);
    const fn = /^[A-Za-z]+\s*\(/.exec(rest);
    if (fn) return matchParen(text, start + fn[0].length - 1);
    if (rest[0] === '(') return matchParen(text, start);
    const operand = new RegExp(`^${OPERAND.source}`).exec(rest);
    return operand ? start + operand[0].length : -1;
}

/**
 * Cleans formulas written inline in free text (not inside an annotation): "Hardness @item.level*2 or lower",
 * "takes 5*@item.level damage". Each formula span (including adjacent arithmetic) is replaced by its description.
 */
export function humanizeResidualFormulas(text: string, language: FormulaLanguage = 'en'): string {
    if (!RAW_FORMULA_PATTERN.test(text)) return text;
    const starts = /@(?:actor|item)\.[\w.]+|\b(?:ceil|floor|max|min|ternary|resolve|gte|gt|lte|lt)\s*\(/g;
    const spans: Array<[number, number]> = [];
    let match: RegExpExecArray | null;
    while ((match = starts.exec(text))) {
        let begin = match.index;
        let end = match[0].endsWith('(') ? matchParen(text, match.index + match[0].length - 1) : match.index + match[0].length;
        if (end < 0) end = text.length;
        // trailing arithmetic: * / + - operand
        for (;;) {
            const next = /^\s*([*/+-])\s*/.exec(text.slice(end));
            if (!next) break;
            const operandStart = end + next[0].length;
            const after = operandEnd(text, operandStart);
            if (after < 0) break;
            end = after;
        }
        // leading arithmetic: operand * / + (a "-" only when glued, to keep dashes in prose out)
        for (;;) {
            const before = /(?:(\d+(?:\.\d+)?)\s*[*/+]\s*|(\d+(?:\.\d+)?)-)$/.exec(text.slice(0, begin));
            if (!before) break;
            begin -= before[0].length;
        }
        // dice suffix directly after the span ("...)d6")
        const dice = /^d\d+/.exec(text.slice(end));
        if (dice) end += dice[0].length;
        spans.push([begin, end]);
        starts.lastIndex = Math.max(starts.lastIndex, end);
    }
    let result = text;
    for (const [begin, end] of spans.reverse()) {
        result = result.slice(0, begin) + humanizeFoundryFormula(result.slice(begin, end), language) + result.slice(end);
    }
    return result;
}
