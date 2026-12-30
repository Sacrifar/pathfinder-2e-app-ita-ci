import { expect, it } from 'vitest';
import { personaggio, talento } from '../pages/personaggioTestUtils';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { setSituationToggle } from './situationalToggles';
import { getActiveStrikeStance, setStrikeStance } from './grantedUnarmedStrikes';

it('alla riapertura Artiglio e Rapace prevalgono su Affondo sopra livello e sulla prima spunta', () => {
    const pg = personaggio('Fighter', { level: 8, feats: [talento('Clawdancer Dedication', 2), talento('Lunging Stance', 12), talento('Crane Stance', 4)] });
    for (const toggle of ['stance:claw-stance', 'stance:talon-stance']) {
        const c = prepareStoredCharacter({ ...pg, activeFighterStance: 'lunging-stance', activeToggles: ['stance:crane-stance', toggle] });
        expect(getActiveStrikeStance(c)?.toggle).toBe(toggle);
        expect(c.activeFighterStance).toBeFalsy();
    }
});

for (const [name, slug] of [["Jester's Gambol", 'jesters-gambol'], ["Crowned in Tempest's Fury", 'crowned-in-tempests-fury']]) {
    it(name + ' e Gru si escludono nei due ordini, anche dopo la riapertura', () => {
        const pg = personaggio('Monk', { level: 20, feats: [talento(name, 18), talento('Crane Stance', 1)] });
        const effect = 'self:effect:' + slug;
        const crane = 'stance:crane-stance';
        const first = setSituationToggle(setStrikeStance(pg, crane, true), effect, true);
        const second = setStrikeStance(setSituationToggle(pg, effect, true), crane, true);
        for (const c of [first, prepareStoredCharacter(first)]) expect.soft(c.activeToggles).toEqual([effect]);
        for (const c of [second, prepareStoredCharacter(second)]) expect.soft(c.activeToggles).toEqual([crane]);
    });
}
