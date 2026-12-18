/**
 * Dual Class (Gamemastery Guide p. 192): oracolo sulla scheda ricalcolata. Con A + B ogni voce contabile della scheda (talenti, anche quelli
 * concessi, gradi di abilità, tiri salvezza, Percezione, competenze in armi e armature, CD di classe) è il massimo per voce fra A da solo e
 * B da solo: niente di mancante né di raddoppiato. Coppie Mago + X nei due ordini, e coppie di due classi marziali, dove tutte e due hanno contabilità.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName, getClassNameById } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';

const LEVEL = 9;
const RANKS = ['untrained', 'trained', 'expert', 'master', 'legendary'];

const specOptions = (className: string): Array<string | undefined> => {
    const options = getSpecializationsForClass(getClassIdByName(className)!)[0]?.options.map(o => o.id) ?? [];
    return options.length ? options : [undefined];
};

/** I talenti di classe della classe fino al livello dell'oracolo (senza Dediche), meno quelli già presi dall'altra classe */
function classFeatsOf(className: string, slotType: 'class' | 'secondClass', taken: Set<string> = new Set()): CharacterFeat[] {
    const trait = className.toLowerCase();
    return getFeats().filter(f => f.category === 'class' && f.level <= LEVEL && f.traits.includes(trait) && !f.traits.includes('dedication') && !taken.has(f.id))
        .map(f => ({ featId: f.id, level: f.level, source: 'class' as const, slotType }));
}

interface Side { name: string; spec?: string }

/** A da sola (b undefined) o A + B con la Classe Doppia; i talenti di classe di ciascuna nel proprio slot */
function build(a: Side, b?: Side): Character {
    const c = createEmptyCharacter();
    const aFeats = classFeatsOf(a.name, 'class');
    const bFeats = b ? classFeatsOf(b.name, 'secondClass', new Set(aFeats.map(f => f.featId))) : [];
    return recalculateCharacter({
        ...c, id: `${a.name}-${b?.name ?? 'solo'}`, level: LEVEL,
        classId: getClassIdByName(a.name)!, classSpecializationId: a.spec,
        secondaryClassId: b ? getClassIdByName(b.name)! : undefined, secondaryClassSpecializationId: b?.spec,
        abilityBoosts: { ...c.abilityBoosts, class: 'str', free: ['dex', 'con', 'wis', 'int'] },
        variantRules: { ...c.variantRules, dualClass: !!b },
        feats: [...aFeats, ...bFeats],
    });
}

/** Le voci contabili: ogni talento (per id, ripetuto quante volte compare) e ogni grado (ripetuto quanto il suo indice) */
function entries(c: Character): string[] {
    const out: string[] = [];
    const rank = (key: string, p: string | undefined) => { for (let i = 0; i < RANKS.indexOf(p ?? 'untrained'); i++) out.push(key); };
    for (const f of c.feats) out.push(`feat:${f.featId}`);
    for (const s of c.skills) rank(`skill:${s.name}`, s.proficiency);
    for (const [save, p] of Object.entries(c.saves)) rank(`save:${save}`, p);
    rank('perception', c.perception);
    for (const w of c.weaponProficiencies) rank(`weapon:${w.category}`, w.proficiency);
    for (const w of c.armorProficiencies) rank(`armor:${w.category}`, w.proficiency);
    // la CD della propria classe (classDCProficiency) e quelle delle altre (classDCs: per la Classe Doppia, la seconda classe)
    rank(`classDC:${(getClassNameById(c.classId) ?? '').toLowerCase()}`, c.classDCProficiency);
    for (const d of c.classDCs ?? []) rank(`classDC:${d.classType.toLowerCase()}`, d.proficiency);
    return out;
}

const count = (list: string[]) => list.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>());

/** Differenze tra le voci di A + B e il massimo per voce di A e B da soli (in difetto e in eccesso) */
function diff(dual: string[], a: string[], b: string[]): string[] {
    const d = count(dual), ca = count(a), cb = count(b);
    const out: string[] = [];
    for (const k of new Set([...d.keys(), ...ca.keys(), ...cb.keys()])) {
        const want = Math.max(ca.get(k) ?? 0, cb.get(k) ?? 0);
        const got = d.get(k) ?? 0;
        if (got !== want) out.push(`${k}: ${got} invece di ${want}`);
    }
    return out.sort();
}

function check(aName: string, bName: string, allSpecs: boolean): string[] {
    const problems: string[] = [];
    const aSpecs = allSpecs ? specOptions(aName) : specOptions(aName).slice(0, 1);
    const bSpecs = allSpecs ? specOptions(bName) : specOptions(bName).slice(0, 1);
    for (const aSpec of aSpecs) {
        for (const bSpec of bSpecs) {
            const a = { name: aName, spec: aSpec }, b = { name: bName, spec: bSpec };
            const soloA = entries(build(a)), soloB = entries(build(b));
            for (const d of diff(entries(build(a, b)), soloA, soloB)) problems.push(`${aName}(${aSpec ?? '-'}) + ${bName}(${bSpec ?? '-'}): ${d}`);
            for (const d of diff(entries(build(b, a)), soloA, soloB)) problems.push(`${bName}(${bSpec ?? '-'}) + ${aName}(${aSpec ?? '-'}): ${d}`);
        }
    }
    return problems;
}

describe('oracolo sulla scheda: A + B = massimo per voce di A e B da soli', () => {
    for (const x of ['Fighter', 'Monk', 'Swashbuckler', 'Gunslinger', 'Exemplar', 'Guardian', 'Commander']) {
        it(`Mago + ${x} nei due ordini, ogni specializzazione di ${x}`, () => {
            expect(check('Wizard', x, true)).toEqual([]);
        });
    }
    for (const [a, b] of [['Monk', 'Swashbuckler'], ['Fighter', 'Gunslinger'], ['Commander', 'Guardian'], ['Exemplar', 'Fighter']]) {
        it(`${a} + ${b} nei due ordini`, () => {
            expect(check(a, b, false)).toEqual([]);
        });
    }
});
