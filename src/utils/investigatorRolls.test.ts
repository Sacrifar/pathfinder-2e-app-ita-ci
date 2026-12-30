import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character, type EquippedItem } from '../types';
import { getFeatById, getWeapons } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getStrikeRows } from './printStrikes';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { applyArmedModifiers, armedStrikeDamage, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { listOptionalRollModifiers, collectSituationalEffects, groupsForPanel, modifierAppliesToRoll } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { resetArmedTickSync, syncArmedTicks } from './armedTickSync';
import { beginStrike, beginWeaponWindow, markStrikeAttackRolled, endAllStrikes } from './optionalRollStore';
import { applyTurnStartEffects, applyEncounterEndEffects } from './turnEffects';
import { endEncounterStatesOnRest } from './longRest';

function investigator(level: number, ids: string[], raw: boolean) {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, classId: getClassIdByName('Investigator')!, level,
        abilityBoosts: { ...c.abilityBoosts, class: 'int' },
        classSpecializationId: ids.includes('palatine-strike') ? 'method_esoterica' : 'method_empiricism',
        feats: ids.map(id => {
            const feat = getFeatById(id)!;
            return { featId: raw ? feat.rawId! : id, level: feat.level, source: 'class' as const };
        }),
    });
}

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const item = (name: string, striking = false): EquippedItem => ({
    name, id: weapon(name).id, instanceId: name, bulk: 1, wielded: { hands: 1 },
    ...(striking ? { runes: { potencyRune: 1, strikingRune: 'striking' as const } } : {}),
});
const strike = (c: Character, name: string, striking = false, two = false) =>
    buildWeaponStrikeView(c, weapon(name), item(name, striking), two, () => '').view;
const damage = (name: string, base: string) =>
    armedStrikeDamage('damage', base, [], name, 1, () => true, true, 'piercing').formula.replace(/\s/g, '');
afterEach(() => { clearArmedModifiers(); resetArmedTickSync(); });

describe('Investigatore al tiro', () => {
    it('R3 solo il danno del Colpo dichiarato riceve la precisione, anche dopo un mancato', () => {
        const c = investigator(10, ['palatine-strike', 'ongoing-strategy'], false);
        const attack = () => {
            beginStrike('Rapier');
            applyArmedModifiers('attack', 10, [], 'Rapier');
            markStrikeAttackRolled('Rapier');
        };
        for (const striking of [false, true]) {
            const view = strike(c, 'Rapier', striking);
            const base = view.damage.replace(/\s/g, '');
            for (const [source, extra] of [['Strategic Strike', '+3d6'], ['Palatine Strike', '+5d6'], ['Ongoing Strategy', '+3']]) {
                const tick = view.optionalModifiers!.find(m => m.source === source)!;
                for (const next of ['hit', 'miss', 'close']) {
                    beginWeaponWindow('Rapier', view.optionalModifiers!);
                    setArmedModifier(tick, true, 'Rapier');
                    attack();
                    if (next === 'miss') attack();
                    if (next === 'close') endAllStrikes();
                    expect.soft(damage('Rapier', base), source + next).toBe(base + (next === 'hit' ? extra : ''));
                    endAllStrikes();
                }
            }
        }
    });

    it('R4 una spunta non usata scade al turno successivo, a fine incontro e al riposo', () => {
        const c = { ...investigator(9, ['known-weaknesses', 'athletic-strategist'], true), equipment: [item('Rapier'), item('Dagger')] };
        for (const step of [applyTurnStartEffects, applyEncounterEndEffects, endEncounterStatesOnRest]) {
            syncArmedTicks(c);
            const opts = listOptionalRollModifiers(c);
            for (const source of ['Skill Stratagem', 'Athletic Strategist']) {
                const m = opts.find(t => t.source === source)!;
                expect(m).toBeDefined();
                setArmedModifier(m, true);
            }
            for (const name of ['Rapier', 'Dagger']) {
                for (const source of ['Devise a Stratagem (Int)', 'Known Weaknesses', 'Strategic Strike']) {
                    const m = strike(c, name).optionalModifiers!.find(t => t.source === source)!;
                    expect(m).toBeDefined();
                    setArmedModifier(m, true, name);
                }
            }
            syncArmedTicks(recalculateCharacter(step(c)));
            for (const skill of ['skill-arcana', 'skill-athletics']) expect.soft(applyArmedModifiers(skill, 10).used).toHaveLength(0);
            for (const name of ['Rapier', 'Dagger']) {
                expect.soft(applyArmedModifiers('attack', 10, [], name).used).toHaveLength(0);
                expect.soft(damage(name, '1d6')).toBe('1d6');
            }
        }
    });

    it('I5 e I6 aggiornano anche le spunte già armate quando cambia la pista', () => {
        for (const source of ['Skill Stratagem', 'Lie Detector']) {
            const c = investigator(9, ['lie-detector'], false);
            syncArmedTicks(c);
            const tick = listOptionalRollModifiers(c).find(m => m.source === source && m.selectors.includes('perception'))!;
            setArmedModifier(tick, true);
            const on = recalculateCharacter(setSituationToggle(c, 'self:effect:pursue-a-lead', true));
            syncArmedTicks(on);
            expect.soft(applyArmedModifiers('perception', 2, on.buffs).modifier).toBe(3);
        }
    });
    it('I5 Stratagemma di Abilità sulla prossima prova mentale o di Percezione', () => {
        for (const level of [1, 8, 9]) for (const on of [false, true]) {
            const c = recalculateCharacter(setSituationToggle(investigator(level, [], false), 'self:effect:pursue-a-lead', on));
            const base = on ? (level === 9 ? 2 : 1) : 0;
            const tick = listOptionalRollModifiers(c).find(m => m.source === 'Skill Stratagem');
            expect.soft(tick?.bonus).toBe(base + 1);
            for (const selector of ['perception', 'skill-arcana', 'skill-medicine', 'skill-diplomacy', 'skill-sailing-lore']) {
                if (tick) setArmedModifier(tick, true);
                expect.soft(applyArmedModifiers('skill-athletics', 0, c.buffs).modifier).toBe(0);
                expect.soft(applyArmedModifiers('skill-stealth', 0, c.buffs).modifier).toBe(0);
                expect.soft(applyArmedModifiers(selector, base, c.buffs).modifier).toBe(base + 1);
                expect(applyArmedModifiers(selector, base, c.buffs).modifier).toBe(base);
            }
        }
        for (const name of ['Fighter', 'Rogue']) {
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(name)! });
            expect(listOptionalRollModifiers(c).some(m => m.source === 'Skill Stratagem')).toBe(false);
        }
    });

    it('I6 Rilevatore di Bugie aumenta la pista una volta su Intuire e contro il bugiardo', () => {
        for (const [level, raw] of [[4, true], [9, false]] as const) for (const on of [false, true]) {
            const c = recalculateCharacter(setSituationToggle(investigator(level, ['lie-detector'], raw), 'self:effect:pursue-a-lead', on));
            const base = on ? (level === 9 ? 2 : 1) : 0;
            const modifiers = listOptionalRollModifiers(c);
            for (const selector of ['perception', 'skill-deception', 'skill-diplomacy', 'skill-intimidation', 'skill-performance'] as const) {
                const lies = modifiers.filter(m => m.source === 'Lie Detector' && modifierAppliesToRoll(m, [selector]));
                expect(lies).toHaveLength(1);
                setArmedModifier(lies[0], true);
                expect.soft(applyArmedModifiers(selector, base, c.buffs).modifier).toBe(base + 1);
                setArmedModifier(lies[0], true);
                expect(applyArmedModifiers(selector, 4, [{ type: 'circumstance', selector, bonus: 4 }]).modifier).toBe(4);
                setArmedModifier(lies[0], true);
                const skill = modifiers.find(m => m.source === 'Skill Stratagem');
                if (skill) setArmedModifier(skill, true);
                expect.soft(applyArmedModifiers(selector, base, c.buffs).modifier).toBe(on ? base + 2 : 1);
            }
        }
    });

    it('I3 una sola Strategia Continua, alternativa ai dadi, per arma', () => {
        for (const raw of [false, true]) {
            const c = { ...investigator(10, ['ongoing-strategy'], raw), equipment: [item('Rapier'), item('Javelin')] };
            expect.soft(listOptionalRollModifiers(c).filter(m => m.source === 'Ongoing Strategy')).toHaveLength(0);
            expect.soft(strike(c, 'Javelin').optionalModifiers!.filter(m => m.source === 'Ongoing Strategy')).toHaveLength(0);
            for (const name of ['Rapier', 'Shortbow']) {
                const v = strike(c, name);
                const flat = v.optionalModifiers!.filter(m => m.source === 'Ongoing Strategy');
                const dice = v.optionalModifiers!.find(m => m.source === 'Strategic Strike')!;
                expect.soft(flat).toHaveLength(1);
                const base = v.damage.replace(/\s/g, '');
                expect(base).toBe('1d6+2');
                for (const m of [...flat, dice]) setArmedModifier(m, true, name);
                expect.soft(damage(name, v.damage)).toBe(base + '+3d6');
                for (const m of [dice, ...flat]) setArmedModifier(m, true, name);
                expect.soft(damage(name, v.damage)).toBe(base + '+3');
            }
            for (const language of ['it', 'en'] as const) {
                const rows = getStrikeRows(c, { language });
                expect(rows.find(r => r.key === 'Rapier')?.damage.replace(/\s/g, '')).toMatch(/^1d6\+2[^+]*$/);
            }
            const low = recalculateCharacter({ ...c, level: 7 });
            expect(strike(low, 'Rapier').optionalModifiers!.some(m => m.source === 'Ongoing Strategy')).toBe(false);
            expect(strike(recalculateCharacter({ ...low, level: 10 }), 'Rapier').optionalModifiers!.some(m => m.source === 'Ongoing Strategy')).toBe(true);
        }
    });

    it('I7 cambia presa sul bastone, senza perdere il Colpo non letale', () => {
        for (const raw of [false, true]) {
            const c = investigator(1, ['takedown-expert'], raw);
            // A weapon requiring two hands cannot become a one-handed club via a missing grip.
            expect.soft(strike(c, 'Greatclub').optionalModifiers!.some(m => m.source === 'Strategic Strike')).toBe(false);
            for (const two of [false, true, false]) {
                const v = strike(c, 'Staff', false, two);
                expect(v.damage).toContain(two ? 'd8' : 'd4');
                expect.soft(v.optionalModifiers!.some(m => m.source === 'Strategic Strike')).toBe(!two);
                expect.soft(v.optionalModifiers!.some(m => m.source === 'Devise a Stratagem (Int)')).toBe(!two);
                expect(v.optionalModifiers!.some(m => m.source === 'Takedown Expert')).toBe(true);
            }
        }
    });

    it('A2 Colpo Palatino sostituisce i dadi ordinari anche con poderosa e dopo riapertura', () => {
        for (const raw of [false, true]) {
            const c = investigator(8, ['palatine-strike'], raw);
            expect.soft(groupsForPanel(collectSituationalEffects(c).groups).some(g => g.toggle === 'palatine-strike')).toBe(false);
            const low = recalculateCharacter({ ...c, level: 7 });
            expect(strike(low, 'Rapier').optionalModifiers!.some(m => m.source === 'Palatine Strike')).toBe(false);
            for (const striking of [false, true]) {
                const v = strike(recalculateCharacter({ ...migrateCharacter(JSON.parse(JSON.stringify(low))), level: 8 }), 'Rapier', striking);
                const regular = v.optionalModifiers!.find(m => m.source === 'Strategic Strike')!;
                const extra = v.optionalModifiers!.find(m => m.source === 'Palatine Strike');
                expect(regular.dice).toBe('2d6');
                for (const m of [regular, extra]) if (m) setArmedModifier(m, true, 'Rapier');
                expect.soft(damage('Rapier', v.damage)).toBe((striking ? '2' : '1') + 'd6+2+4d6');
            }
        }
    });

    it('I3 cambio d’arma e di livello con spunte selezionate in entrambe le mani', () => {
        const c = { ...investigator(10, ['ongoing-strategy'], true), equipment: [item('Rapier'), item('Dagger')] };
        syncArmedTicks(c);
        for (const name of ['Rapier', 'Dagger']) {
            const m = strike(c, name).optionalModifiers!.find(t => t.source === 'Ongoing Strategy')!;
            setArmedModifier(m, true, name);
        }
        const swapped = { ...c, equipment: [item('Rapier'), item('Javelin')] };
        syncArmedTicks(swapped);
        expect(damage('Dagger', '1d4')).toBe('1d4');
        expect(damage('Javelin', '1d6')).toBe('1d6');
        expect(damage('Rapier', '1d6')).toBe('1d6+3');
        const flat = strike(c, 'Rapier').optionalModifiers!.find(t => t.source === 'Ongoing Strategy')!;
        setArmedModifier(flat, true, 'Rapier');
        syncArmedTicks(recalculateCharacter({ ...swapped, level: 7 }));
        syncArmedTicks(swapped);
        expect(damage('Rapier', '1d6')).toBe('1d6');
    });

    it('I9 Debolezze Note solo su richiesta, sul prossimo tiro e senza cumulo', () => {
        for (const raw of [false, true]) {
            const v = strike(investigator(1, ['known-weaknesses'], raw), 'Rapier');
            const m = v.optionalModifiers!.find(t => t.source === 'Known Weaknesses');
            if (m) setArmedModifier(m, true, 'Rapier');
            expect.soft(applyArmedModifiers('attack', 3, [], 'Rapier').modifier).toBe(4);
            expect(applyArmedModifiers('attack', 3, [], 'Rapier').modifier).toBe(3);
            if (m) setArmedModifier(m, true, 'Rapier');
            expect(applyArmedModifiers('attack', 5, [{ type: 'circumstance', selector: 'attack', bonus: 2 }], 'Rapier').modifier).toBe(5);
        }
    });
});
