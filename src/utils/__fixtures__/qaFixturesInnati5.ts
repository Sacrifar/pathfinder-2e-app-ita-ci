/**
 * Fixture QA del lotto «innati, quinto giro» (docs/report/fix-innati-5.md).
 */
import { expect } from 'vitest';
import type { Character } from '../../types/character';
import type { QaSpec } from './qaFixtureBuilder';
import { getEffectByName } from '../../data/effectLibrary';
import { getWeapons } from '../../data/pf2e-loader';
import { getSuggestedEffects } from '../effectSuggestions';
import { activateLibraryEffect } from '../compositionDuration';
import { createActiveEffect, defaultEffectChoices } from '../effectInstances';
import { getEquippedStrikeItems, getStrikeLine } from '../strikeData';
import { setSituationToggle } from '../situationalToggles';
import { recalculateCharacter } from '../characterRecalculator';

const switchOn = (c: Character, name: string): Character => {
    const def = getEffectByName(name)!;
    return recalculateCharacter(activateLibraryEffect(c, createActiveEffect(def, `qa-${def.id}`, { choices: defaultEffectChoices(def) })));
};

export const QA_SPECS_INNATI5: QaSpec[] = [
    {
        file: 'I5a-guerriero-invocatore-L16', no: 940, name: 'Invocatore QA L16', cls: 'Fighter', level: 16,
        note: 'Rivethun Invoker: le tre Invocazioni e Uno con gli Spiriti dalla libreria effetti, con pugnale e arco lungo',
        feats: [
            { feat: 'Rivethun Invoker Dedication', level: 2 },
            { feat: 'Invoke Offense', level: 4 },
            { feat: 'Invoke Defense', level: 8 },
            { feat: 'Invoke Movement', level: 12 },
            { feat: 'One with the Spirits', level: 16 },
        ],
        effective: ['Rivethun Invoker Dedication', 'Invoke Offense', 'Invoke Defense', 'Invoke Movement', 'One with the Spirits'],
        items: [{ name: 'Dagger', kind: 'weapon', hands: 1 }, { name: 'Longbow', kind: 'weapon', hands: 1 }],
        check: c => {
            expect(getSuggestedEffects(c).map(s => s.def.name)).toEqual(expect.arrayContaining(['Enter Spirit Trance', 'Invoke Offense', 'Invoke Defense', 'Invoke Movement', 'One with the Spirits']));
            const on = ['Enter Spirit Trance', 'Invoke Offense', 'Invoke Defense', 'Invoke Movement', 'One with the Spirits'].reduce(switchOn, c);
            const lines = (sheet: Character) => getEquippedStrikeItems(sheet, getWeapons()).map(i => `${(i as { weaponData: { name: string } }).weaponData.name}: ${getStrikeLine(sheet, i, { language: 'en', t: (k: string) => k }).damageText}`);
            // i numeri delle ricette «Da ricontrollare nel browser»
            expect(lines(on)).toEqual(['Fist: 1d4+11 bludgeoning +1 spirit', 'Invoke Offense: 3d8+12 spirit', 'Dagger: 1d4+11 piercing +1 spirit', 'Longbow: 1d8+6 piercing']);
            expect(lines(recalculateCharacter(setSituationToggle(on, 'one-with-the-spirits-damage', true)))).toEqual(['Fist: 1d4+12 spirit', 'Invoke Offense: 3d8+12 spirit', 'Dagger: 1d4+12 spirit', 'Longbow: 1d8+6 spirit']);
            expect(on.resistances?.map(r => [r.type, r.value])).toEqual([['bludgeoning', 8]]);
            expect([on.speed.land, (on.speed as unknown as Record<string, number>).burrow, on.hitPoints.temporary]).toEqual([25, 12, 20]);
            expect(on.activeEffects?.map(e => e.roundsRemaining)).toEqual([10, 10, 10, 10, 10]);
        },
    },
    {
        file: 'I5b-oracolo-celerita-L4', no: 941, name: 'Oracolo Celerità QA L4', cls: 'Oracle', level: 4,
        note: 'Trance of Celerity con Cursebound 2: Velocità +10 piedi dalla libreria; sul personaggio si provano anche gli esiti di Expel Maelstrom',
        feats: [{ feat: 'Trance of Celerity', level: 1 }],
        effective: ['Trance of Celerity'],
        patch: c => ({ oracleCurse: { ...c.oracleCurse, curseboundValue: 2, maxCurseboundValue: 4 } as typeof c.oracleCurse }),
        check: c => {
            expect(getSuggestedEffects(c).map(s => s.def.name)).toContain('Trance of Celerity');
            expect([c.speed.land, switchOn(c, 'Trance of Celerity').speed.land]).toEqual([25, 35]);
        },
    },
];
