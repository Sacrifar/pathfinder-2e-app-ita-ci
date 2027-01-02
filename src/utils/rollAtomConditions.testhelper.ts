/**
 * Le condizioni «solo se» che una regola può mostrare: quelle dei dati di gioco e delle regole scritte nel codice. Per i test
 * (rollAtomEnglish.test.ts, situationalRowNames.test.ts): l'app non lo importa.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { data } from '../data/generated/pf2e-data.generated.js';
import { collectRollAtoms } from './rollAtomTree';
import { THAUMATURGE_IMPLEMENTS } from './thaumaturgeImplement';

/** I tipi di regola che il pannello e le spunte leggono (EFFECT_KEYS di situationalEffects.ts) */
const RULE_KEYS = new Set(['Sense', 'BaseSpeed', 'Resistance', 'Weakness', 'Immunity', 'FastHealing', 'CreatureSize', 'FlatModifier', 'DamageDice', 'MultipleAttackPenalty', 'AdjustDegreeOfSuccess', 'DamageAlteration', 'RollTwice', 'AdjustStrike']);

export interface RollConditions {
    /** atomo (senza «not:») -> nomi delle voci che lo scrivono */
    atoms: Map<string, Set<string>>;
    /** gli atomi che qualche regola scrive negati: hanno testi loro («non: …», `notKey`) */
    negatedAtoms: Set<string>;
}

export function collectRollConditions(): RollConditions {
    const atoms = new Map<string, Set<string>>();
    const negatedAtoms = new Set<string>();
    const add = (atom: string, source: string) => {
        const bare = atom.replace(/^not:/, '');
        if (bare !== atom) negatedAtoms.add(bare);
        (atoms.get(bare) ?? atoms.set(bare, new Set()).get(bare)!).add(source);
    };

    /** Le regole dei dati di gioco */
    const fromData = (value: unknown, name: string): void => {
        if (Array.isArray(value)) { value.forEach(v => fromData(v, name)); return; }
        if (!value || typeof value !== 'object') return;
        const o = value as Record<string, unknown>;
        const here = typeof o.name === 'string' ? o.name : name;
        if (typeof o.key === 'string' && RULE_KEYS.has(o.key) && o.predicate !== undefined) collectRollAtoms(o.predicate).forEach(a => add(a, here));
        Object.values(o).forEach(v => fromData(v, here));
    };

    /** Le regole scritte a mano nel codice: le stringhe fra parentesi quadre dopo `predicate:` */
    const fromCode = (dir: string): void => {
        for (const file of readdirSync(dir).filter(f => /\.tsx?$/.test(f) && !/\.(test|known|testhelper)\.|\.audit\./.test(f))) {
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
    };

    Object.entries(data as Record<string, unknown>).forEach(([category, value]) => fromData(value, category));
    fromCode(join(process.cwd(), 'src', 'utils'));
    fromCode(join(process.cwd(), 'src', 'data'));
    // Scritte con un modello (`implement:${id}:equipped`): la scansione del testo non le vede
    THAUMATURGE_IMPLEMENTS.forEach(i => add(`implement:${i.id}:equipped`, ''));
    return { atoms, negatedAtoms };
}
