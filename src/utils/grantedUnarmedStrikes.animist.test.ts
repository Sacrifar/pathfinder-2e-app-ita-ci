import { describe, it, expect } from 'vitest';
import { STANCE_STRIKES, getStanceStrikes } from './grantedUnarmedStrikes';
import { getFeats } from '../data/pf2e-loader';
import type { Character } from '../types/character';

describe("Animist: Forest's Heart stance", () => {
    it('è definita con le radici 4d8 contundenti (brawling, finesse, grapple, reach 30)', () => {
        const def = STANCE_STRIKES.find(s => s.toggle === 'stance:forests-heart');
        expect(def?.strike).toMatchObject({ damage: '4d8', damageType: 'bludgeoning', group: 'brawling' });
        expect(def?.strike.traits).toEqual(expect.arrayContaining(['finesse', 'grapple', 'reach-30']));
        expect(getFeats().some(f => f.name === def?.grantedBy)).toBe(true);
    });

    it('dà lo Strike solo con la feat e il toggle attivi', () => {
        const feat = getFeats().find(f => f.name === "Forest's Heart")!;
        const ch = { level: 16, activeToggles: ['stance:forests-heart'], feats: [{ featId: feat.rawId || feat.id, level: 16 }] } as unknown as Character;
        expect(getStanceStrikes(ch).map(w => w.damage)).toEqual(['4d8']);
        expect(getStanceStrikes({ ...ch, activeToggles: [] } as Character)).toEqual([]);
    });
});

import { calculateDamageBreakdown } from './damageBreakdown';
describe("Forest's Heart: nessuna runa striking", () => {
    it('le radici non ricevono dadi dalle striking del handwraps', () => {
        const feat = getFeats().find(f => f.name === "Forest's Heart")!;
        const ch = { level: 16, abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, activeToggles: ['stance:forests-heart'], feats: [{ featId: feat.rawId || feat.id, level: 16 }], variantRules: { automaticBonusProgression: true } } as unknown as Character;
        const w = getStanceStrikes(ch)[0];
        const bd = calculateDamageBreakdown(ch, w, false, { id: w.id, name: w.name, bulk: 0 } as never, []);
        expect(bd.runes.filter(r => r.type === 'rune-striking')).toEqual([]);
    });
});
