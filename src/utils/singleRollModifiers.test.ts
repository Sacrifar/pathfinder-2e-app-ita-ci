/**
 * Bonus da UN tiro solo (FlatModifier con `removeAfterRoll` di un effetto acceso: Aid, Mythic Allies, Hand Chords...): decisione utente
 * «Sì, si spengono da soli». Non sono più sommati ai numeri della scheda: sono una spunta sul tiro con gli stessi numeri di prima e con
 * `endsEffect` (il tiro che la consuma spegne l'effetto, spentEffects.ts; il percorso dell'hook è in useSpentEffects.dom.test.tsx).
 * Una statistica che non si tira (la CA di Cutting Eye) resta un bonus della scheda.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { effectNameIt, getEffectByName } from '../data/effectLibrary';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { localizeSourceByKind, localizeSourceName } from './sourceNameLabel';
import { createActiveEffect, defaultEffectRank } from './effectInstances';
import { recalculateCharacter } from './characterRecalculator';
import { listOptionalRollModifiers, type OptionalRollModifier } from './situationalEffects';
import { filterOptionalModifiers } from './optionalRollStore';
import { generalPanelModifiers, getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { describeActiveEffect } from './effectDescribe';

type Choices = Record<string, string>;

await loadContentTranslations();

const effect = (name: string) => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effetto mancante: ${name}`);
    return def;
};

function build(effects: Array<[string, Choices?]> = [], extra: Partial<Character> = {}): Character {
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10,
        activeEffects: effects.map(([name, choices]) => {
            const def = effect(name);
            return createActiveEffect(def, `inst-${name}`, { rank: defaultEffectRank(def), ...(choices ? { choices } : {}) });
        }),
        ...extra,
    } as Character);
}

const effectBuffs = (c: Character) => (c.buffs ?? []).filter(b => b.source?.startsWith('effect:')).map(b => `${b.selector} ${b.bonus} ${b.type}`).sort();
const ticksOf = (c: Character, name: string) => listOptionalRollModifiers(c).filter(m => m.source === name);
const shape = (m: OptionalRollModifier) => ({ bonus: m.bonus, type: m.bonusType, selectors: [...m.selectors].sort(), ends: m.endsEffect, from: m.fromEffect });
const tick = (name: string, bonus: number, type: string, selectors: string[]) => ({ bonus, type, selectors: [...selectors].sort(), ends: `inst-${name}`, from: `inst-${name}` });

/** [effetto, scelte, spunte attese]: i numeri e i tipi sono quelli dei buff (o delle spunte) di prima del fix */
const PARITY: Array<[string, Choices | undefined, Array<[number, string, string[]]>]> = [
    ['Aid', { aidBonus: '-1' }, [[-1, 'circumstance', ['attack', 'skill-*']]]],
    ['Aid', { aidBonus: '1' }, [[1, 'circumstance', ['attack', 'skill-*']]]],
    ['Aid', { aidBonus: '2' }, [[2, 'circumstance', ['attack', 'skill-*']]]],
    ['Aid', { aidBonus: '3' }, [[3, 'circumstance', ['attack', 'skill-*']]]],
    ['Aid', { aidBonus: '4' }, [[4, 'circumstance', ['attack', 'skill-*']]]],
    ['Tempt Fate', undefined, [[1, 'status', ['all-saves']]]],
    ['Treat Poison', { bonus: '4' }, [[4, 'circumstance', ['all-saves']]]],
    ['Treat Poison', { bonus: '-2' }, [[-2, 'circumstance', ['all-saves']]]],
    ['Treat Disease', { bonus: '2' }, [[2, 'circumstance', ['all-saves']]]],
    ['Scout', undefined, [[1, 'circumstance', ['initiative']]]],
    ['Cutting Eye', { defense: 'fortitude' }, [[2, 'circumstance', ['fortitude']]]],
    ['Cutting Eye', { defense: 'reflex' }, [[2, 'circumstance', ['reflex']]]],
    ['Cutting Eye', { defense: 'will' }, [[2, 'circumstance', ['will']]]],
    ['Vision of Weakness', undefined, [[2, 'status', ['skill-*']], [2, 'status', ['attack']]]],
    ['Mythic Allies (Circumstance Bonus)', undefined, [[4, 'circumstance', ['attack']]]],
    ['Saoc Astrology', undefined, [[-1, 'circumstance', ['skill-*']]]],
    ["You're an Embarrassment", undefined, [[1, 'circumstance', ['will']]]],
    ['Hand Chords', undefined, [[1, 'status', ['attack', 'perception', 'all-saves', 'skill-*']]]],
    ['Ride Them Down!', undefined, [[1, 'circumstance', ['attack']]]],
    ["Vanguard's Shield", undefined, [[2, 'circumstance', ['all-saves']]]],
];

describe('bonus da un tiro: spunta con spegnimento, non più bonus della scheda', () => {
    it.each(PARITY)('%s %j: nessun buff, spunte con gli stessi numeri e con endsEffect', (name, choices, expected) => {
        const c = build([[name, choices]]);
        expect(effectBuffs(c)).toEqual([]);
        expect(ticksOf(c, name).map(shape)).toEqual(expected.map(([bonus, type, selectors]) => tick(name, bonus, type, selectors)));
    });

    it('Tempt Fate lanciato al rango 8: la spunta vale +2', () => {
        const c = recalculateCharacter({ ...build(), activeEffects: [createActiveEffect(effect('Tempt Fate'), 'inst-Tempt Fate', { rank: 8 })] });
        expect(ticksOf(c, 'Tempt Fate').map(shape)).toEqual([tick('Tempt Fate', 2, 'status', ['all-saves'])]);
    });

    it('Cutting Eye sulla CA: la CA non si tira, resta un bonus della scheda senza spunta', () => {
        const c = build([['Cutting Eye', { defense: 'ac' }]]);
        expect(effectBuffs(c)).toEqual(['ac 2 circumstance']);
        expect(ticksOf(c, 'Cutting Eye')).toEqual([]);
    });

    it('le condizioni del dato restano sulla spunta (Treat Poison: veleno; Ride Them Down!: il bersaglio)', () => {
        expect(ticksOf(build([['Treat Poison', { bonus: '2' }]]), 'Treat Poison')[0].conditions).toEqual(['item:trait:poison']);
        expect(ticksOf(build([['Ride Them Down!']]), 'Ride Them Down!')[0].conditions).toEqual(['target:mark:ride-them-down']);
    });

    it('un effetto che dura (Heroism) resta un bonus della scheda, senza spunta che lo spegne', () => {
        const c = build([['Heroism']]);
        expect(effectBuffs(c).length).toBeGreaterThan(0);
        expect(listOptionalRollModifiers(c).filter(m => m.endsEffect)).toEqual([]);
    });

    it('Scout con Dedizione dell\'Esploratore: la spunta vale +2 come il bonus di prima (AdjustModifier)', () => {
        const def = getFeats().find(f => f.name === 'Scout Dedication')!;
        const feats = [{ featId: def.rawId || def.id, level: 2, source: 'class', slotType: 'class' }] as Character['feats'];
        expect(ticksOf(build([['Scout']], { feats }), 'Scout').map(m => m.bonus)).toEqual([2]);
    });

    it('due Aid accesi insieme: due spunte, ognuna spegne il suo', () => {
        const def = effect('Aid');
        const c = recalculateCharacter({ ...build(), activeEffects: ['a', 'b'].map(id => createActiveEffect(def, id, { choices: { aidBonus: '2' } })) });
        expect(ticksOf(c, 'Aid').map(m => m.endsEffect).sort()).toEqual(['a', 'b']);
    });
});

describe('bonus da un tiro: la scheda e le finestre dei tiri', () => {
    const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
    const armed = (names: Array<[string, Choices?]>) => {
        const w = longsword();
        return build(names, { equipment: [{ id: w.id, instanceId: 'sword', name: w.name, bulk: 1, quantity: 1, wielded: { hands: 1 } }] as Character['equipment'] });
    };
    const column = (c: Character) => getEquippedStrikeItems(c, getWeapons()).map(item => {
        const line = getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
        return [line.baseAttackBonus, line.attackWithMAP];
    });

    it('la colonna dell\'attacco non somma più Aid, Mythic Allies, Hand Chords', () => {
        const plain = column(armed([]));
        // la spada lunga e il Colpo senz'armi
        expect(plain).toHaveLength(2);
        expect(column(armed([['Aid', { aidBonus: '2' }], ['Mythic Allies (Circumstance Bonus)'], ['Hand Chords']]))).toEqual(plain);
    });

    it('la scheda del Colpo offre la spunta, che tiene endsEffect', () => {
        const c = armed([['Aid', { aidBonus: '2' }]]);
        const mods = getWeaponOptionalModifiers(c, longsword(), undefined, undefined, 'sword').filter(m => m.source === 'Aid');
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 2, endsEffect: 'inst-Aid' });
    });

    it('il pannello generale la elenca (è un numero: non è solo della scheda dell\'arma)', () => {
        const c = build([['Mythic Allies (Circumstance Bonus)']]);
        expect(generalPanelModifiers(listOptionalRollModifiers(c)).map(m => m.source)).toContain('Mythic Allies (Circumstance Bonus)');
    });

    it.each([['Aid', { aidBonus: '2' }], ['Mythic Allies (Circumstance Bonus)', undefined], ['Hand Chords', undefined], ['Vision of Weakness', undefined], ['Ride Them Down!', undefined]] as Array<[string, Choices?]>)(
        // Aid, Mythic Allies, Hand Chords: ci arrivava il vecchio bonus. Vision of Weakness e Ride Them Down! erano già spunte dei soli Colpi: qui si allargano
        '%s («attack roll»): la spunta arriva anche agli attacchi con incantesimo e d\'impulso', (name, choices) => {
            const mods = listOptionalRollModifiers(build([[name, choices]])).filter(m => m.source === name);
            for (const roll of ['spell-attack', 'impulse-attack']) expect(filterOptionalModifiers(mods, [roll]), roll).toHaveLength(1);
        });

    it('un bonus ai soli tiri salvezza non arriva agli attacchi', () => {
        const mods = listOptionalRollModifiers(build([["Vanguard's Shield"]]));
        expect(filterOptionalModifiers(mods, ['spell-attack']).filter(m => m.source === "Vanguard's Shield")).toEqual([]);
    });

    // La spunta prende il posto della riga dell'effetto sul tiro: porta lo stesso nome italiano dell'elenco degli effetti (pannello, finestra dei dadi, registro dei tiri)
    it('in italiano ogni spunta ha il nome che l\'effetto ha nella libreria', () => {
        const wrong = PARITY.flatMap(([name, choices]) => ticksOf(build([[name, choices]]), name).flatMap(m => {
            const expected = effectNameIt(effect(name)) ?? name;
            const shown = [m.sourceIt ?? localizeSourceByKind('feat', m.source, 'it'), m.sourceIt ?? localizeSourceName(m.source, 'it'), m.nameIt ?? localizeSourceName(m.name, 'it')];
            return shown.every(s => s === expected) ? [] : [`${name}: ${shown.join(' / ')} invece di ${expected}`];
        }));
        expect(wrong).toEqual([]);
    });

    it('le righe dell\'effetto acceso dicono che vale per un solo tiro', () => {
        const c = build([['Aid', { aidBonus: '2' }]]);
        const lines = describeActiveEffect(c, c.activeEffects![0], key => key, 'en');
        expect(lines.length).toBeGreaterThan(0);
        for (const line of lines) expect(line).toContain('(effects.rollTwiceOneRoll)');
    });

    it('la riga della CA di Cutting Eye non lo dice (non c\'è un tiro che la spenga)', () => {
        const c = build([['Cutting Eye', { defense: 'ac' }]]);
        const lines = describeActiveEffect(c, c.activeEffects![0], key => key, 'en');
        expect(lines.join(' ')).not.toContain('effects.rollTwiceOneRoll');
    });
});
