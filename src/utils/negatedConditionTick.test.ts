/**
 * Una condizione NEGATA dalla regola («not off-guard against it») non si accende nella scheda di prova che decide la spunta (difetti 4g1b, punto 4):
 * con l'interruttore acceso Tagliare in Volo e Deviare Proiettili offrono +4 di circostanza alla CA, come Tutti a Terra! (+2) e Arco di Distruzione (+4 di stato).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getConditions, getFeats, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { collectSituationalEffects, getOptionalRollModifiers } from './situationalEffects';
import { getAC } from './sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const OFF_GUARD = [{ id: getConditions().find(c => c.name === 'Off-Guard')!.id }] as Character['conditions'];

const CASES = [
    { name: 'Cut From the Air', cls: 'Fighter', level: 10, toggle: 'cut-from-the-air', bonus: 4, bonusType: 'circumstance' },
    { name: 'Deflect Projectile', cls: 'Monk', level: 4, toggle: 'deflect-projectile', bonus: 4, bonusType: 'circumstance' },
    { name: 'Hit the Dirt!', cls: 'Gunslinger', level: 1, toggle: 'hit-the-dirt', bonus: 2, bonusType: 'circumstance' },
    { name: 'Arc of Destruction', cls: 'Fighter', level: 8, toggle: 'arc-of-destruction', bonus: 4, bonusType: 'status' },
] as const;
const NOT_WHILE_OFF_GUARD = CASES.filter(c => c.name === 'Cut From the Air' || c.name === 'Deflect Projectile');

const sheet = (c: (typeof CASES)[number], featId: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'negated', classId: getClassIdByName(c.cls), level: c.level,
    feats: [{ featId, level: feat(c.name).level, source: 'class' }], ...extra,
} as Character);
const ticks = (c: Character, name: string) => getOptionalRollModifiers(c, 'ac').filter(m => m.name === name).map(m => ({ bonus: m.bonus, bonusType: m.bonusType }));
const ac = (c: Character) => getAC(c, calculateConditionPenalties(getEffectiveConditions(c)));

it('Tagliare in Volo con due mani occupate richiede un’arma da mischia, anche nel pannello', () => {
    const c = CASES[0];
    for (const name of ['Longbow', 'Greatsword']) {
        const def = getWeapons().find(w => w.name === name)!;
        const pg = sheet(c, feat(c.name).id, { activeToggles: [c.toggle], equipment: [{ id: def.id, name, bulk: 2, worn: true, wielded: { hands: 2 } }] } as Partial<Character>);
        expect.soft(ticks(pg, c.name).length).toBe(Number(name === 'Greatsword'));
        expect.soft(collectSituationalEffects(pg).groups.some(g => g.toggle === c.toggle)).toBe(name === 'Greatsword');
    }
});

describe.each(CASES)('$name: con l\'interruttore acceso il bonus alla CA è una spunta', c => {
    const wanted = [{ bonus: c.bonus, bonusType: c.bonusType }];
    const ids = [feat(c.name).id, feat(c.name).rawId!];

    it.each(ids)('acceso la offre, spento no, e la CA di sempre non cambia (%s)', id => {
        const off = sheet(c, id);
        const on = sheet(c, id, { activeToggles: [c.toggle] });
        expect(ticks(off, c.name)).toEqual([]);
        expect(ticks(on, c.name)).toEqual(wanted);
        expect(ac(on)).toBe(ac(off));
        expect(ticks(recalculateCharacter({ ...on, activeToggles: [] }), c.name)).toEqual([]);
    });

    it.each(ids)('regge alla riapertura e alla discesa al 1° livello e ritorno (%s)', id => {
        const on = sheet(c, id, { activeToggles: [c.toggle] });
        expect(ticks(prepareStoredCharacter(JSON.parse(JSON.stringify(on)) as Character), c.name)).toEqual(wanted);
        const low = recalculateCharacter({ ...on, level: 1 });
        expect(ticks(low, c.name)).toEqual(feat(c.name).level > 1 ? [] : wanted);
        expect(low.feats).toHaveLength(on.feats.length);
        expect(ticks(recalculateCharacter({ ...low, level: c.level, activeToggles: [c.toggle] }), c.name)).toEqual(wanted);
    });
});

describe.each(NOT_WHILE_OFF_GUARD)('$name: «not off-guard against it»', c => {
    it.each([feat(c.name).id, feat(c.name).rawId!])('da Impreparato la spunta non c\'è, tolta la condizione torna (%s)', id => {
        const exposed = sheet(c, id, { activeToggles: [c.toggle], conditions: OFF_GUARD });
        expect(ticks(exposed, c.name)).toEqual([]);
        expect(ticks(recalculateCharacter({ ...exposed, conditions: [], activeToggles: [c.toggle] }), c.name)).toEqual([{ bonus: 4, bonusType: 'circumstance' }]);
    });
});

it('Deflect Projectile chiede una mano libera: con un\'arma a due mani la spunta non c\'è', () => {
    const c = CASES[1];
    const staff = getWeapons().find(w => w.name === 'Greatsword')!;
    const armed = sheet(c, feat(c.name).id, { activeToggles: [c.toggle], equipment: [{ id: staff.id, name: staff.name, bulk: 2, worn: true, wielded: { hands: 2 } }] } as Partial<Character>);
    expect(ticks(armed, c.name)).toEqual([]);
});
