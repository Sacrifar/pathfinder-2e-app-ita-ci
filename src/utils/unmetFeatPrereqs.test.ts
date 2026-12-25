import { describe, it, expect } from 'vitest';
import type { CharacterFeat } from '../types';
import { getFeatsWithMissingDedication, getRequiredDedications, type FeatFacts } from './unmetFeatPrereqs';

const DB: Record<string, FeatFacts> = {
    'druid-dedication': { name: 'Druid Dedication', traits: ['archetype', 'dedication'], prerequisites: [], ids: ['d1'] },
    'basic-wilding': { name: 'Basic Wilding', traits: ['archetype'], prerequisites: ['Druid Dedication'], ids: ['bw1'] },
    'basic-druid-spellcasting': { name: 'Basic Druid Spellcasting', traits: ['archetype'], prerequisites: ['Druid Dedication'] },
    'animal-companion': { name: 'Animal Companion', traits: ['druid'], prerequisites: [] },
    'double-slice': { name: 'Double Slice', traits: ['fighter'], prerequisites: [] },
    'multi': { name: 'Multi Feat', traits: ['archetype'], prerequisites: ['Wizard Dedication or Sorcerer Dedication'] },
    'sorcerer-dedication': { name: 'Sorcerer Dedication', traits: ['archetype', 'dedication'], prerequisites: [] },
};
const resolve = (id: string) => DB[id];
const f = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId, level: 2, source: 'class', ...extra });

describe('getRequiredDedications', () => {
    it('reads every dedication named in the prerequisites', () => {
        expect(getRequiredDedications(DB['multi'])).toEqual(['Wizard Dedication', 'Sorcerer Dedication']);
        expect(getRequiredDedications({ ...DB.multi, prerequisites: ['Acrobat, Celebrity, Dandy, or Gladiator Dedication'] }))
            .toEqual(['Acrobat Dedication', 'Celebrity Dedication', 'Dandy Dedication', 'Gladiator Dedication']);
        expect(getRequiredDedications({ ...DB.multi, prerequisites: ['Guardian or Sentinel Dedication'] }))
            .toEqual(['Guardian Dedication', 'Sentinel Dedication']);
        expect(getRequiredDedications(DB['double-slice'])).toEqual([]);
    });
});

describe('getFeatsWithMissingDedication', () => {
    it('flags archetype feats whose dedication is gone, and the feats they granted', () => {
        const feats = [f('basic-wilding'), f('basic-druid-spellcasting'), f('animal-companion', { source: 'bonus', grantedBy: 'basic-wilding' }), f('double-slice')];
        const out = getFeatsWithMissingDedication(feats, resolve);
        expect(out.map(u => u.feat.featId)).toEqual(['basic-wilding', 'basic-druid-spellcasting', 'animal-companion']);
        expect(out[0].missing).toEqual(['Druid Dedication']);
    });

    it('flags nothing while the dedication is owned, and matches grantedBy by Foundry id', () => {
        const owned = [f('druid-dedication'), f('basic-wilding')];
        expect(getFeatsWithMissingDedication(owned, resolve)).toEqual([]);
        const byId = [f('basic-wilding'), f('animal-companion', { source: 'bonus', grantedBy: 'bw1' })];
        expect(getFeatsWithMissingDedication(byId, resolve).map(u => u.feat.featId)).toEqual(['basic-wilding', 'animal-companion']);
    });

    it('accepts any one of several alternative dedications', () => {
        expect(getFeatsWithMissingDedication([f('multi'), f('sorcerer-dedication')], resolve)).toEqual([]);
        expect(getFeatsWithMissingDedication([f('multi')], resolve)).toHaveLength(1);
    });
});
