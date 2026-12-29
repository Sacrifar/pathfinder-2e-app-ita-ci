/**
 * Dual Class (Gamemastery Guide p. 192): oracolo sul consumatore. Per ogni classe X le voci che la scheda mostra sul Colpo (spunte opzionali,
 * danno dei privilegi) e nel pannello situazionale con Mago + X sono quelle di X da solo unite a quelle del Mago da solo, nei due ordini: ogni
 * voce compare tante volte quante nel più alto dei due (né mancante né doppia).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getWeapons, getFeats } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { collectSituationalEffects } from './situationalEffects';

const LEVEL = 9;
const CLASSES = ['Fighter', 'Monk', 'Swashbuckler', 'Gunslinger', 'Exemplar', 'Guardian', 'Commander'];
const WEAPONS = ['Rapier', 'Longsword', 'Flintlock Musket', 'Shortbow'];

const specOptions = (className: string): Array<string | undefined> => {
    const options = getSpecializationsForClass(getClassIdByName(className)!)[0]?.options.map(o => o.id) ?? [];
    return options.length ? options : [undefined];
};

/** I talenti di classe di X fino al livello dell'oracolo, nello slot della sua classe (prima o seconda) */
function classFeatsOf(className: string, slotType: 'class' | 'secondClass'): CharacterFeat[] {
    const trait = className.toLowerCase();
    return getFeats().filter(f => f.category === 'class' && f.level <= LEVEL && f.traits.includes(trait) && !f.traits.includes('dedication'))
        .map(f => ({ featId: f.id, level: f.level, source: 'class' as const, slotType }));
}

interface State { spec?: string; feats?: boolean; toggles?: string[] }

/** X da solo (second undefined) o Mago + X / X + Mago, con la specializzazione, i talenti e le spunte di X */
function build(x: string, order: 'solo' | 'second' | 'first', s: State): Character {
    const c = createEmptyCharacter();
    const xId = getClassIdByName(x)!;
    const wizardId = getClassIdByName('Wizard')!;
    const xSecond = order === 'second';
    const base: Character = {
        ...c, id: `${x}-${order}`, level: LEVEL,
        classId: order === 'solo' || order === 'first' ? xId : wizardId,
        classSpecializationId: xSecond ? undefined : s.spec,
        secondaryClassId: order === 'solo' ? undefined : (xSecond ? xId : wizardId),
        secondaryClassSpecializationId: xSecond ? s.spec : undefined,
        abilityBoosts: { ...c.abilityBoosts, class: 'str', free: ['dex', 'con', 'wis', 'int'] },
        variantRules: { ...c.variantRules, dualClass: order !== 'solo' },
        feats: s.feats ? classFeatsOf(x, xSecond ? 'secondClass' : 'class') : [],
        activeToggles: s.toggles ?? [],
    };
    return recalculateCharacter(base);
}
const wizardSolo = (): Character => {
    const c = createEmptyCharacter();
    return recalculateCharacter({ ...c, id: 'wizard', level: LEVEL, classId: getClassIdByName('Wizard')!, abilityBoosts: { ...c.abilityBoosts, class: 'str', free: ['dex', 'con', 'wis', 'int'] } });
};

/** Le voci del consumatore, con gli indici di posizione tolti (cambiano con la lista combinata) */
function entries(c: Character): string[] {
    const out: string[] = [];
    for (const name of WEAPONS) {
        const weapon = getWeapons().find(w => w.name === name);
        if (!weapon) continue;
        for (const m of getWeaponOptionalModifiers(c, weapon, undefined, undefined, 'w1', {})) out.push(`tick:${name}:${m.id.replace(/^weapon:w1\|/, '').replace(/:\d+$/, '')}`);
        const d = getClassFeatureStrikeDamage(c, weapon);
        for (const f of d.flat) out.push(`flat:${name}:${f.name}:${f.value}`);
        for (const x of d.dice) out.push(`dice:${name}:${JSON.stringify(x)}`);
        for (const o of d.optional) out.push(`opt:${name}:${o.dice ?? ''}:${(o.conditions ?? []).join(',')}`);
    }
    for (const g of collectSituationalEffects(c).groups) for (const e of g.effects) out.push(`sit:${g.toggle}:${e.id.replace(/:\d+$/, '')}:${e.value ?? ''}:${e.dice ?? ''}`);
    return out;
}

const count = (list: string[]) => list.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>());

/** Differenze tra le voci di A + B e il massimo per voce di A e B da soli */
function diff(dual: string[], a: string[], b: string[]): string[] {
    const d = count(dual), ca = count(a), cb = count(b);
    const keys = new Set([...d.keys(), ...ca.keys(), ...cb.keys()]);
    const out: string[] = [];
    for (const k of keys) {
        const want = Math.max(ca.get(k) ?? 0, cb.get(k) ?? 0);
        const got = d.get(k) ?? 0;
        if (got !== want) out.push(`${k}: ${got} invece di ${want}`);
    }
    return out.sort();
}

describe('oracolo sul consumatore: Mago + X = Mago ∪ X (Colpo e pannello situazionale)', () => {
    for (const x of CLASSES) {
        it(`Mago + ${x} e ${x} + Mago al ${LEVEL}: ogni specializzazione, con i talenti di classe e le spunte accese`, () => {
            const wizard = entries(wizardSolo());
            const problems: string[] = [];
            for (const spec of specOptions(x)) {
                const withFeats: State = { spec, feats: true };
                // tutte le spunte situazionali che X da solo offre con quei talenti
                const toggles = collectSituationalEffects(build(x, 'solo', withFeats)).groups.map(g => g.toggle).filter((t): t is string => !!t);
                for (const s of [{ spec }, withFeats, { ...withFeats, toggles }] as State[]) {
                    const solo = entries(build(x, 'solo', s));
                    for (const order of ['second', 'first'] as const) {
                        for (const d of diff(entries(build(x, order, s)), wizard, solo)) problems.push(`${spec ?? '-'} ${s.feats ? '+talenti' : ''}${s.toggles ? '+spunte' : ''} ${order}: ${d}`);
                    }
                }
            }
            expect(problems).toEqual([]);
        });
    }
});
