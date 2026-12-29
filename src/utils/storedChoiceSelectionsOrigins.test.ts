/**
 * Lotto 2S: `storedChoiceSelections` also accepts the pick of a weapon list built by the app. Every other heritage and background
 * ChoiceSet reads as before: only a value it offers counts.
 */
import { describe, expect, it } from 'vitest';
import { getBackgrounds, getHeritages } from '../data/pf2e-loader';
import { isWeaponChoiceSet, storedChoiceSelections, type FoundryRuleElement } from './activeRules';
import { defaultChoiceFlag } from './choiceFlag';

const origins = () => [...getBackgrounds(), ...getHeritages()];
const choiceSets = () => origins().flatMap(origin => ((origin.rules ?? []) as FoundryRuleElement[])
    .filter(rule => rule.key === 'ChoiceSet')
    .map(rule => ({ origin: origin.name, rule, flag: typeof rule.flag === 'string' ? rule.flag : defaultChoiceFlag(origin.name) })));

describe('storedChoiceSelections: scelte di eredità e background', () => {
    it('la lista di armi riguarda solo Studente di Tiro con l’Arco', () => {
        expect(choiceSets().filter(s => isWeaponChoiceSet(s.rule)).map(s => s.origin)).toEqual(['Student of Archery']);
    });

    it('le altre accettano ogni voce della propria lista, con lo stesso valore, e scartano un valore estraneo', () => {
        let accepted = 0;
        let rejected = 0;
        for (const { origin, rule, flag } of choiceSets().filter(s => !isWeaponChoiceSet(s.rule))) {
            // the set alone, without the predicate that opens a nested box
            const alone = [{ ...rule, flag, predicate: undefined }];
            const read = (value: string) => storedChoiceSelections(alone, { [flag]: value }, origin).selections[flag];
            expect(read('valore-estraneo'), `${origin} ${flag}`).toBeUndefined();
            rejected++;
            for (const option of Array.isArray(rule.choices) ? rule.choices as Array<{ value?: unknown }> : []) {
                if (option.value === undefined || option.value === null) continue;
                const stored = typeof option.value === 'string' ? option.value : JSON.stringify(option.value);
                if (typeof option.value !== 'string' && typeof option.value !== 'object') continue;
                expect(read(stored), `${origin} ${flag} ${stored}`).toEqual(option.value);
                accepted++;
            }
        }
        expect(accepted).toBeGreaterThan(200);
        expect(rejected).toBeGreaterThan(50);
    });

    it('la lista di armi accetta lo slug salvato, niente se manca', () => {
        const rules = getBackgrounds().find(b => b.name === 'Student of Archery')!.rules;
        expect(storedChoiceSelections(rules, { weapon: 'longbow' }).selections).toEqual({ weapon: 'longbow' });
        expect(storedChoiceSelections(rules, { weapon: '' }).selections).toEqual({});
        expect(storedChoiceSelections(rules, undefined).selections).toEqual({});
    });
});
