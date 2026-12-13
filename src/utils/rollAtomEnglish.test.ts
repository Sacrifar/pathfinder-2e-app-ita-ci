/**
 * QA n264: tre condizioni «solo se: …» restavano in inglese («Equipped», «To Avoid Danger») e nessun controllo le vedeva.
 * Qui si rende in italiano ogni condizione che una regola può mostrare (dati di gioco e regole scritte nel codice) con gli stessi
 * resolver della scheda: quando il testo è il pezzo di slug messo in maiuscole (il ripiego di `formatRollAtom`), è inglese rimasto.
 * L'elenco noto sta in rollAtomEnglish.known.ts e si può solo accorciare: una condizione nuova non tradotta fa rosso, e anche una
 * tradotta che resta nell'elenco.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { data } from '../data/generated/pf2e-data.generated.js';
import { loadContentTranslations } from '../data/i18n';
import { it as itDict } from '../i18n/it';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { formatRollAtoms, prettifySlug } from './rollAtomLabel';
import { collectRollAtoms } from './rollAtomTree';
import { THAUMATURGE_IMPLEMENTS } from './thaumaturgeImplement';
import { SAME_WORDS, UNTRANSLATED_ATOMS } from './rollAtomEnglish.known';

/** I tipi di regola che il pannello e le spunte leggono (EFFECT_KEYS di situationalEffects.ts) */
const RULE_KEYS = new Set(['Sense', 'BaseSpeed', 'Resistance', 'Weakness', 'Immunity', 'FastHealing', 'CreatureSize', 'FlatModifier', 'DamageDice', 'MultipleAttackPenalty', 'AdjustDegreeOfSuccess', 'DamageAlteration', 'RollTwice', 'AdjustStrike']);

/** atomo (senza «not:») -> nomi delle voci che lo scrivono */
const atoms = new Map<string, Set<string>>();
/** gli atomi che qualche regola scrive negati: si prova anche quella forma, che ha testi suoi («non: …», `notKey`) */
const negatedAtoms = new Set<string>();
const add = (atom: string, source: string) => {
    const bare = atom.replace(/^not:/, '');
    if (bare !== atom) negatedAtoms.add(bare);
    (atoms.get(bare) ?? atoms.set(bare, new Set()).get(bare)!).add(source);
};

/** Le regole dei dati di gioco */
function fromData(value: unknown, name: string): void {
    if (Array.isArray(value)) { value.forEach(v => fromData(v, name)); return; }
    if (!value || typeof value !== 'object') return;
    const o = value as Record<string, unknown>;
    const here = typeof o.name === 'string' ? o.name : name;
    if (typeof o.key === 'string' && RULE_KEYS.has(o.key) && o.predicate !== undefined) collectRollAtoms(o.predicate).forEach(a => add(a, here));
    Object.values(o).forEach(v => fromData(v, here));
}

/** Le regole scritte a mano nel codice: le stringhe fra parentesi quadre dopo `predicate:` */
function fromCode(dir: string): void {
    for (const file of readdirSync(dir).filter(f => /\.tsx?$/.test(f) && !/\.(test|known)\.|\.audit\./.test(f))) {
        const source = readFileSync(join(dir, file), 'utf8');
        for (const match of source.matchAll(/predicate:\s*\[/g)) {
            let depth = 1;
            let end = match.index + match[0].length;
            for (; end < source.length && depth > 0; end++) depth += source[end] === '[' ? 1 : source[end] === ']' ? -1 : 0;
            for (const [, , text] of source.slice(match.index, end).matchAll(/(['"])([a-z0-9][a-z0-9:-]*)\1/g)) {
                collectRollAtoms(text).forEach(a => add(a, ''));
            }
        }
    }
}

const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;

/** I numeri e le parole di SAME_WORDS si scrivono così anche in italiano */
const sameInItalian = (word: string): boolean => /^\d+$/.test(word) || SAME_WORDS.has(word);

/** L'etichetta italiana della condizione (`atom` anche negato, «not:…»), se è il ripiego dallo slug inglese */
function englishLeft(atom: string, sources: Set<string>): boolean {
    const parts = atom.replace(/^not:/, '').split(':');
    const fallbacks = new Set([prettifySlug(parts.join(':'))]);
    // I pezzi iniziali messi in maiuscole: davanti a una parola uguale nelle due lingue dicono che il resto è ancora inglese
    const prefixes = new Set<string>();
    for (let i = 1; i < parts.length; i++) {
        fallbacks.add(prettifySlug(parts.slice(i).join(':')));
        fallbacks.add(parts.slice(i).map(prettifySlug).join(' '));
        prefixes.add(prettifySlug(parts.slice(0, i).join(':')));
        prefixes.add(parts.slice(0, i).map(prettifySlug).join(' '));
        prefixes.add(prettifySlug(parts[i - 1]));
    }
    // Con il nome di ogni voce che la scrive: un'opzione che ripete la voce stessa non si mostra come condizione
    return [...sources].some(source => {
        // «non: X» di una condizione negata si giudica come «X»
        const shown = formatRollAtoms([atom], { t, language: 'it', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'it', t) }, source || undefined)
            ?.replace(/^non: /, '');
        return !!shown && [...fallbacks].some(word => {
            if (!word) return false;
            // Da sola: un nome resta un nome, un numero rimasto senza il suo «cosa» no («1», «17»)
            if (shown === word) return !SAME_WORDS.has(word);
            if (!shown.endsWith(`: ${word}`)) return false;
            // «Terreno: Arena», «d20 naturale: 19» sono a posto; «Fully Flighted: 2» no, perché lo è già ciò che precede
            return !sameInItalian(word) || prefixes.has(shown.slice(0, -(word.length + 2)));
        });
    });
}

beforeAll(async () => {
    await loadContentTranslations();
    atoms.clear();
    negatedAtoms.clear();
    Object.entries(data as Record<string, unknown>).forEach(([category, value]) => fromData(value, category));
    fromCode(join(process.cwd(), 'src', 'utils'));
    fromCode(join(process.cwd(), 'src', 'data'));
    // Scritte con un modello (`implement:${id}:equipped`): la scansione del testo non le vede
    THAUMATURGE_IMPLEMENTS.forEach(i => add(`implement:${i.id}:equipped`, ''));
});

describe('condizioni «solo se» rimaste in inglese', () => {
    it('la scansione legge i dati e il codice', () => {
        expect(atoms.size).toBeGreaterThan(1500);
        for (const atom of ['to-avoid-danger', 'implement:lantern:equipped', 'implement:regalia:equipped', 'target:trait:undead']) expect(atoms.has(atom), atom).toBe(true);
    });

    it('numeri, parole uguali e nomi lasciati in originale non contano come inglese', () => {
        const any = new Set(['']);
        for (const atom of ['check:roll:total:natural:19', 'action:perform:opera', 'terrain:arena', 'self:trait:monitor', 'target:trait:strix', 'angel-form:balisse', 'agile']) {
            expect(englishLeft(atom, any), atom).toBe(false);
        }
        // il numero non salva ciò che lo precede
        for (const atom of ['fully-flighted:2', 'dance-of-intercession:1']) expect(englishLeft(atom, any), atom).toBe(true);
    });

    it('prova anche la forma negata', () => {
        expect(negatedAtoms.has('item:trait:unarmed')).toBe(true);
        expect(englishLeft('not:playing', new Set(['']))).toBe(true);
    });

    it('nessuna condizione nuova in inglese; quelle tradotte si tolgono dall\'elenco', () => {
        const found = [...atoms]
            .filter(([atom, sources]) => englishLeft(atom, sources) || (negatedAtoms.has(atom) && englishLeft(`not:${atom}`, sources)))
            .map(([atom]) => atom).sort();
        expect(found).toEqual([...UNTRANSLATED_ATOMS].sort());
    });
});
