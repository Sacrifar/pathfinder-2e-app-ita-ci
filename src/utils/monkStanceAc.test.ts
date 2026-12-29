import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAC } from './sheetStats';
import { getAllStances, getStanceById, getStanceInfoForUI, getAvailableStances, isStanceUsable } from './monkStances';
import { setStrikeStance } from './grantedUnarmedStrikes';

const monk = classes.find(c => c.name === 'Monk')!;
const none = calculateConditionPenalties([]);
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
/** Monk L10 with the stance feat; `dexBoosts` = how many of the five boost slots go to Dexterity. */
const build = (featName: string | null, stanceId?: string, dexBoosts = 5): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: monk.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id, level: 10,
        feats: featName ? [feat(featName, 1)] : [],
        abilityBoosts: {
            ancestry: dexBoosts > 0 ? ['dex'] : [], background: dexBoosts > 1 ? ['dex'] : [], class: dexBoosts > 2 ? 'dex' : 'str', free: dexBoosts > 3 ? ['dex'] : [],
            levelUp: dexBoosts > 4 ? { 5: ['dex'], 10: ['dex'] } : {},
        },
        ...(stanceId ? { activeMonkStance: { stanceId, stanceName: stanceId } } : {}),
    } as unknown as Character);
const dexMod = (c: Character) => Math.floor((c.abilityScores.dex - 10) / 2);

describe('CA delle posture del Monk attivate dal modale (activeMonkStance) dopo recalculateCharacter', () => {
    it('Crane Stance: +1 circostanza alla CA, solo a postura accesa', () => {
        const off = getAC(build('Crane Stance'), none);
        expect(getAC(build('Crane Stance', 'crane-stance'), none)).toBe(off + 1);
    });

    it('Crane Stance dal modale e dal toggle stance:* danno la stessa CA', () => {
        const viaModal = getAC(build('Crane Stance', 'crane-stance'), none);
        const viaToggle = getAC(setStrikeStance(build('Crane Stance'), 'stance:crane-stance', true), none);
        expect(viaModal).toBe(viaToggle);
    });

    it('Mountain Stance: +4 oggetto, Dex cap +0 (si perde il bonus di Destrezza oltre 0)', () => {
        for (const dexBoosts of [2, 5]) {
            const off = build('Mountain Stance', undefined, dexBoosts);
            const on = build('Mountain Stance', 'mountain-stance', dexBoosts);
            expect(dexMod(on)).toBeGreaterThan(0);
            expect(getAC(on, none)).toBe(getAC(off, none) + 4 - dexMod(off));
        }
    });

    it('Mountain Stance: Velocita -5 ft', () => {
        expect(build('Mountain Stance').speed.land - build('Mountain Stance', 'mountain-stance').speed.land).toBe(5);
    });

    it('Rain of Embers Stance: +1 stato alla CA', () => {
        expect(getAC(build('Rain of Embers Stance', 'rain-of-embers-stance'), none)).toBe(getAC(build('Rain of Embers Stance'), none) + 1);
    });

    it('le posture senza bonus CA ufficiale non cambiano la CA', () => {
        for (const name of ['Reflective Ripple Stance', 'Twisting Petal Stance', 'Stumbling Stance']) {
            const id = name.toLowerCase().replace(/ /g, '-');
            expect(getAC(build(name, id), none)).toBe(getAC(build(name), none));
        }
    });

    it('senza il talento la postura non si puo scegliere dal modale', () => {
        const ch = build(null);
        const crane = getStanceById('crane-stance')!;
        expect(isStanceUsable(ch, crane)).toBe(false);
        expect(getAvailableStances(ch).map(s => s.id)).not.toContain('crane-stance');
        expect(isStanceUsable(build('Crane Stance'), crane)).toBe(true);
    });
});

describe('valori mostrati dal modale Monk = dati usati dal calcolo', () => {
    const byId = (id: string) => getAllStances().find(s => s.id === id)!;

    it('Mountain: +4 oggetto, Dex cap 0, Velocita -5', () => {
        expect(byId('mountain-stance')).toMatchObject({ acBonus: 4, acBonusType: 'item', dexCap: 0, speedPenalty: 5 });
        const ui = getStanceInfoForUI(build('Mountain Stance', 'mountain-stance'));
        expect(ui).toMatchObject({ acBonus: 4, acBonusType: 'item', dexCap: 0, speedPenalty: 5 });
    });

    it('Crane +1 circostanza, Rain of Embers +1 status', () => {
        expect(byId('crane-stance')).toMatchObject({ acBonus: 1, acBonusType: 'circumstance' });
        expect(byId('rain-of-embers-stance')).toMatchObject({ acBonus: 1, acBonusType: 'status' });
    });

    it('Reflective Ripple, Twisting Petal e Stumbling non hanno bonus ne penalita alla CA', () => {
        for (const id of ['reflective-ripple-stance', 'twisting-petal-stance', 'stumbling-stance']) {
            expect(byId(id).acBonus).toBeUndefined();
            expect(byId(id).acPenalty).toBeUndefined();
        }
        expect(getStanceInfoForUI(build('Stumbling Stance', 'stumbling-stance')).acBonus).toBe(0);
    });
});
